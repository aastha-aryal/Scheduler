// Creates a login for every student in lib/students.json.
// Normal run: only new accounts get a password.
// With --reset: every listed student gets a new password.
// Run from the Scheduler folder:  node --env-file=.env.local scripts/register-students.mjs --reset
import { randomInt } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import pg from "pg";

const { semesters, students } = JSON.parse(readFileSync("lib/students.json", "utf8"));
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const reset = process.argv.includes("--reset");
const chars = "abcdefghjkmnpqrstuvwxyz23456789";
const logins = ["name,roll,section,username,password"];

await db.connect();
try {
  for (const s of students) {
    const username = s.roll.toLowerCase();
    const semester = semesters[s.batch];
    const section = Number(s.roll.slice(-3)) <= 48 ? "A" : "B";
    const details = [username, s.name, Math.ceil(semester / 2), semester, section];

    const updated = await db.query("UPDATE users SET name=$2, year=$3, semester=$4, section=$5 WHERE username=$1", details);
    if (updated.rowCount && !reset) continue;

    const password = Array.from({ length: 8 }, () => chars[randomInt(chars.length)]).join("");
    const hash = await bcrypt.hash(password, 10);
    if (updated.rowCount) {
      await db.query("UPDATE users SET password_hash=$2 WHERE username=$1", [username, hash]);
    } else {
      await db.query(`INSERT INTO users (username, name, year, semester, section, password_hash, role, department)
        VALUES ($1,$2,$3,$4,$5,$6,'student','Computer Engineering')`, [...details, hash]);
    }
    logins.push(`"${s.name}",${s.roll},${section},${username},${password}`);
  }
} finally {
  // Written even if the run stops halfway, so no password is lost.
  if (logins.length > 1) {
    const file = `student-logins-${Date.now()}.csv`;
    writeFileSync(file, logins.join("\r\n"));
    console.log(`Saved ${logins.length - 1} logins to ${file}`);
  } else console.log("No new accounts were created.");
  await db.end();
}