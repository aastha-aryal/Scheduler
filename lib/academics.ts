import { q } from "./db";
import type { User } from "./types";

export interface ClassKey { department: string; semester: number; section: string; subject: string; }
export interface Student { id: number; username: string; name: string; }
export interface Assessment { id: number; title: string; kind: string; full: number; scores: Record<string, number>; }

const WHERE = "department = $1 AND semester = $2 AND section = $3 AND subject = $4";
const args = (c: ClassKey) => [c.department, c.semester, c.section, c.subject];

/** The class + subject pairs this teacher has periods for. This is the permission rule. */
export const teacherClasses = (username: string): Promise<ClassKey[]> =>
  q(`SELECT DISTINCT department, semester, section, subject FROM slots WHERE teacher = $1
     ORDER BY semester, section, subject`, [username]) as Promise<ClassKey[]>;

export async function teaches(u: User, c: ClassKey) {
  return (await teacherClasses(u.username)).some((x) =>
    x.department === c.department && x.semester === c.semester && x.section === c.section && x.subject === c.subject);
}
export const roster = (c: ClassKey): Promise<Student[]> =>
  q(`SELECT id, username, name FROM users WHERE role = 'student' AND department = $1 AND semester = $2 AND section = $3
     ORDER BY name`, args(c).slice(0, 3)) as Promise<Student[]>;

export async function classAssessments(c: ClassKey): Promise<Assessment[]> {
  const rows = await q(`SELECT a.id, a.title, a.kind, a.full_marks::float AS full,
    COALESCE(json_object_agg(m.student_id, m.score) FILTER (WHERE m.student_id IS NOT NULL), '{}') AS scores
    FROM assessments a LEFT JOIN marks m ON m.assessment_id = a.id WHERE ${WHERE} GROUP BY a.id ORDER BY a.id`, args(c));
  return rows as Assessment[];
}
/** Only the signed-in student's own marks. */
export const studentMarks = (id: string) =>
  q(`SELECT a.id, a.semester, a.subject, a.title, a.kind, a.full_marks::float AS full, m.score::float AS score
     FROM marks m JOIN assessments a ON a.id = m.assessment_id WHERE m.student_id = $1
     ORDER BY a.semester DESC, a.subject, a.id`, [id]);

export const studentAttendance = (id: string) =>
  q(`SELECT semester, subject, COUNT(*)::int AS total, COUNT(*) FILTER (WHERE present)::int AS present,
     COALESCE(array_agg(to_char(day, 'YYYY-MM-DD') ORDER BY day DESC) FILTER (WHERE NOT present), '{}') AS missed
     FROM attendance WHERE student_id = $1 GROUP BY semester, subject ORDER BY semester DESC, subject`, [id]);

export async function classAttendance(c: ClassKey, day: string) {
  const rows = await q(`SELECT student_id, COUNT(*)::int AS total, COUNT(*) FILTER (WHERE present)::int AS present,
    bool_or(present) FILTER (WHERE day = $5) AS today
    FROM attendance WHERE ${WHERE} GROUP BY student_id`, [...args(c), day]);
  return rows as { student_id: number; total: number; present: number; today: boolean | null }[];
}

// Each save is a single statement, so it either fully succeeds or changes nothing.
export async function saveAssessment(c: ClassKey, title: string, kind: string, full: number, scores: Record<string, number | null>) {
  const [a] = await q(`INSERT INTO assessments (department, semester, section, subject, title, kind, full_marks)
    VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (department, semester, section, subject, title)
    DO UPDATE SET kind = $6, full_marks = $7 RETURNING id`, [...args(c), title, kind, full]);
  const entries = Object.entries(scores);
  await q(`WITH gone AS (DELETE FROM marks WHERE assessment_id = $1 AND student_id = ANY($2::int[]))
    INSERT INTO marks SELECT $1, key::int, value::numeric FROM json_each_text($3) WHERE value IS NOT NULL`,
    [a.id, entries.filter(([, v]) => v === null).map(([k]) => k),
     JSON.stringify(Object.fromEntries(entries.filter(([, v]) => v !== null)))]);
}
export const removeAssessment = (c: ClassKey, id: number) =>
  q(`DELETE FROM assessments WHERE ${WHERE} AND id = $5`, [...args(c), id]);

export const saveAttendance = (c: ClassKey, day: string, present: Record<string, boolean>) =>
  q(`INSERT INTO attendance SELECT $1, $2, $3, $4, $5, key::int, value::boolean FROM json_each_text($6)
     ON CONFLICT (student_id, subject, day) DO UPDATE SET present = EXCLUDED.present`,
    [...args(c), day, JSON.stringify(present)]);
