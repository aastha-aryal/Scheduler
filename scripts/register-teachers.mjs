// Creates teacher logins and loads the current routine (semesters 1, 3, 5, 7) from lib/teaching.json.
//   node --env-file=.env.local scripts/register-teachers.mjs
// --replace  overwrite periods already saved for those semesters
// --reset    give every listed teacher a new password
import { randomInt } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import pg from "pg";

const { teachers } = JSON.parse(readFileSync("lib/teacher.json", "utf8"));
const { slots } = JSON.parse(readFileSync("lib/routine.json", "utf8"));
const flag = (f) => process.argv.includes(f);
const chars = "abcdefghjkmnpqrstuvwxyz23456789";
const dept = "Computer Engineering";
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const logins = ["name,username,password"];
const usernames = {};
await db.connect();
try {
  for (const teacher of teachers) {
  const wanted = teacher.id;
  const name = teacher.name;
    // Reuse the account of a teacher who already signed up under the same name.
    const found = (await db.query("SELECT username, role FROM users WHERE username=$1 OR (role='teacher' AND lower(name)=lower($2))",
      [wanted, name])).rows[0];
    if (found && found.role !== "teacher") { console.log(`Skipped ${name}: ${found.username} is not a teacher account.`); continue; }
    const username = (usernames[wanted] = found?.username ?? wanted);
    if (found && !flag("--reset")) continue;
    const password = Array.from({ length: 8 }, () => chars[randomInt(chars.length)]).join("");
    const hash = await bcrypt.hash(password, 10);
    if (found) await db.query("UPDATE users SET password_hash=$2 WHERE username=$1", [username, hash]);
    else await db.query("INSERT INTO users (username, name, password_hash, role, department) VALUES ($1,$2,$3,'teacher',$4)",
      [username, name, hash, dept]);
    logins.push(`"${name}",${username},${password}`);
  }

  await db.query("ALTER TABLE slots DROP CONSTRAINT IF EXISTS slots_day_check");
  const where = "department=$1 AND semester IN (1,3,5,7)";
  const existing = (await db.query(`SELECT COUNT(*)::int AS n FROM slots WHERE ${where}`, [dept])).rows[0].n;
  if (existing && !flag("--replace")) {
    console.log(`Routine NOT loaded: ${existing} periods already exist. Run again with --replace to overwrite them.`);
  } else {
    await db.query("BEGIN");
    await db.query(`DELETE FROM slots WHERE ${where}`, [dept]);
    for (const [semester, section, day, start, end, subject, teacher, room] of slots)
      await db.query(`INSERT INTO slots (department, semester, section, day, start_time, end_time, subject, teacher, room)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [dept, semester, section, day, start, end, subject, usernames[teacher] ?? teacher, room]);
    await db.query("COMMIT");
    console.log(`Loaded ${slots.length} routine rows.`);
  }
} finally {
  if (logins.length > 1) {
    const file = `teacher-logins-${Date.now()}.csv`;
    writeFileSync(file, logins.join("\r\n"));
    console.log(`Saved ${logins.length - 1} teacher logins to ${file}`);
  }
  await db.end();
}
