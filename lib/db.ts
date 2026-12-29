import { Pool } from "pg";
import type { Slot, User } from "./types";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let ready: Promise<unknown> | null = null;

// Tables are created automatically on the first query.
export async function q(sql: string, params: unknown[] = []) {
  ready ??= pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
      name TEXT NOT NULL, role TEXT NOT NULL, department TEXT NOT NULL,
      year INT, semester INT, section TEXT);
    CREATE TABLE IF NOT EXISTS slots (
      id SERIAL PRIMARY KEY, department TEXT NOT NULL, semester INT NOT NULL, section TEXT NOT NULL,
      day INT NOT NULL CHECK (day BETWEEN 0 AND 5), start_time TEXT NOT NULL, end_time TEXT NOT NULL,
      subject TEXT NOT NULL, teacher TEXT NOT NULL, room TEXT NOT NULL);
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;
    CREATE TABLE IF NOT EXISTS assessments (
      id SERIAL PRIMARY KEY, department TEXT NOT NULL, semester INT NOT NULL, section TEXT NOT NULL,
      subject TEXT NOT NULL, title TEXT NOT NULL, kind TEXT NOT NULL, full_marks NUMERIC NOT NULL,
      UNIQUE (department, semester, section, subject, title));
    CREATE TABLE IF NOT EXISTS marks (
      assessment_id INT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      student_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      score NUMERIC NOT NULL, PRIMARY KEY (assessment_id, student_id));
    CREATE TABLE IF NOT EXISTS attendance (
      department TEXT NOT NULL, semester INT NOT NULL, section TEXT NOT NULL, subject TEXT NOT NULL,
      day DATE NOT NULL, student_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      present BOOLEAN NOT NULL, PRIMARY KEY (student_id, subject, day));
  `).catch((e) => { ready = null; throw e; });
  await ready;
  return (await pool.query(sql, params)).rows;
}

const USER = `id::text, username, password_hash AS "passwordHash", name, role, department, year, semester, section`;
const SLOT = `id::text, department, semester, section, day, start_time AS start, end_time AS "end", subject, teacher, room`;
// Next.js can't send empty values to a page, so drop them.
const clean = (r: object) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null)) as unknown as User;

export async function getUserByUsername(username: string) {
  const [r] = await q(`SELECT ${USER} FROM users WHERE username = $1`, [username]);
  return r ? clean(r) : null;
}
export async function createUser(u: Omit<User, "id">) {
  const [r] = await q(
    `INSERT INTO users (username, password_hash, name, role, department, year, semester, section)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING ${USER}`,
    [u.username, u.passwordHash, u.name, u.role, u.department, u.year, u.semester, u.section]);
  return clean(r);
}
export const listTeachers = (department: string) =>
  q(`SELECT username, name FROM users WHERE role = 'teacher' AND department = $1 ORDER BY name`, [department]);
export async function nameMap(): Promise<Record<string, string>> {
  const rows = await q(`SELECT username, name FROM users`);
  return Object.fromEntries(rows.map((r) => [r.username, r.name]));
}

export async function listSlots(where: Partial<Slot> = {}): Promise<Slot[]> {
  const entries = Object.entries(where); // keys come from our own code only
  const cond = entries.map(([k], i) => `${k === "id" ? "id::text" : k} = $${i + 1}`).join(" AND ");
  return q(`SELECT ${SLOT} FROM slots ${cond && "WHERE " + cond} ORDER BY day, start_time`, entries.map(([, v]) => v));
}
export const slotsForUser = (u: User) =>
  listSlots(
    u.role === "student" ? { department: u.department, semester: u.semester, section: u.section }
    : u.role === "teacher" ? { teacher: u.username }
    : { department: u.department });

export async function findConflict(s: Omit<Slot, "id">, excludeId = "") {
  const rows: Slot[] = await q(
    `SELECT ${SLOT} FROM slots WHERE day = $1 AND start_time < $2 AND end_time > $3 AND id::text <> $4`,
    [s.day, s.end, s.start, excludeId]);
  for (const o of rows) {
    if (o.teacher === s.teacher) return "That teacher already has a class at this time.";
    if (o.room.toLowerCase() === s.room.toLowerCase()) return "That room is already booked at this time.";
    if (o.department === s.department && o.semester === s.semester && o.section === s.section)
      return "That class already has a period at this time.";
  }
  return null;
}
export async function addSlot(s: Omit<Slot, "id">) {
  const [r] = await q(
    `INSERT INTO slots (department, semester, section, day, start_time, end_time, subject, teacher, room)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${SLOT}`,
    [s.department, s.semester, s.section, s.day, s.start, s.end, s.subject, s.teacher, s.room]);
  return r;
}
export async function updateSlot(id: string, p: Partial<Slot>) {
  const [r] = await q(
    `UPDATE slots SET day = COALESCE($2, day), start_time = COALESCE($3, start_time), end_time = COALESCE($4, end_time),
     room = COALESCE($5, room), subject = COALESCE($6, subject) WHERE id::text = $1 RETURNING ${SLOT}`,
    [id, p.day, p.start, p.end, p.room, p.subject]);
  return r;
}
export const removeSlot = (id: string) => q(`DELETE FROM slots WHERE id::text = $1`, [id]);

export const setEmail = (id: string, email: string) =>
  q(`UPDATE users SET email = $2 WHERE id::text = $1`, [id, email]);

export async function findByEmail(email: string) {
  const [r] = await q(`SELECT username FROM users WHERE email = $1`, [email]);
  return r ? getUserByUsername(r.username) : null;
}

export async function replaceSlots(
  department: string, semesters: number[],
  slots: { semester: number; section: string; day: number; start: string; end: string; subject_name: string; teacher_id: string; room: string }[],
) {
  await q("SELECT 1"); // makes sure the tables exist
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("DELETE FROM slots WHERE department = $1 AND semester = ANY($2::int[])", [department, semesters]);
    for (const s of slots)
      await c.query(
        `INSERT INTO slots (department, semester, section, day, start_time, end_time, subject, teacher, room)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [department, s.semester, s.section, s.day, s.start, s.end, s.subject_name, s.teacher_id, s.room]);
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}