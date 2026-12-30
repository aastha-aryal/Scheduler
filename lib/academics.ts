import { q } from "./db";
import { bsLabel } from "./nepali";
import { EXAMS, type ClassKey, type Sheet, type SheetType } from "./sheet";
import { listedStudents } from "./students";
import type { User } from "./types";

const KEY = "department = $1 AND semester = $2 AND section = $3 AND subject = $4";
const args = (c: ClassKey) => [c.department, c.semester, c.section, c.subject];

/** Teachers: classes they have periods for. Students: their class. HOD: the department. */
export async function classesFor(u: User): Promise<ClassKey[]> {
  const [where, p] = u.role === "teacher" ? ["teacher = $1", [u.username]]
    : u.role === "admin" ? ["department = $1", [u.department]]
    : ["department = $1 AND semester = $2 AND section = $3", [u.department, u.semester, u.section]];
  return await q(`SELECT DISTINCT department, semester, section, subject FROM slots
    WHERE ${where} AND subject <> 'Break' ORDER BY semester, section, subject`, p as unknown[]) as ClassKey[];
}
export async function getSheet(c: ClassKey, type: SheetType): Promise<Sheet | null> {
  const [r] = await q(`SELECT data FROM sheets WHERE ${KEY} AND type = $5`, [...args(c), type]);
  return r?.data ?? null;
}
/** Roll numbers and names for a new sheet: the college list, else an earlier sheet or signed-up students. */
export async function startRows(c: ClassKey) {
  const listed = listedStudents(c.department, c.semester, c.section);
  if (listed.length) return listed.map((s) => ({ roll: s.roll, name: s.name, values: {} }));
  const [old] = await q(`SELECT data FROM sheets WHERE department = $1 AND semester = $2 AND section = $3 LIMIT 1`, args(c).slice(0, 3));
  const known: { roll: string; name: string }[] = old ? old.data.rows : (await q(`SELECT name FROM users WHERE role = 'student'
    AND department = $1 AND semester = $2 AND section = $3 ORDER BY name`, args(c).slice(0, 3))).map((r) => ({ roll: "", name: r.name }));
  return Array.from({ length: Math.max(48, known.length) }, (_, i) => ({ roll: known[i]?.roll ?? "", name: known[i]?.name ?? "", values: {} }));
}
export const saveSheet = (c: ClassKey, type: SheetType, data: Sheet) =>
  q(`INSERT INTO sheets VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (department, semester, section, subject, type) DO UPDATE SET data = $6`, [...args(c), type, JSON.stringify(data)]);

/** "ADT1 of Big Data ..." lines for a student's class, newest exam first. */
export async function noticesFor(u: User) {
  const rows = await q(`SELECT subject, data FROM sheets WHERE type = 'marks' AND department = $1 AND semester = $2 AND section = $3`,
    [u.department, u.semester, u.section]);
  return rows.flatMap((r) => EXAMS.filter(([k]) => r.data.dates[k]).map(([k, label]) => ({
    day: r.data.dates[k] as string,
    text: `${label} marks of ${r.subject}: exam taken by ${r.data.by[k]} on ${bsLabel(r.data.dates[k])}`,
  }))).sort((a, b) => b.day.localeCompare(a.day)).map((n) => n.text);
}
