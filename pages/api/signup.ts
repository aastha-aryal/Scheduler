import type { NextApiRequest, NextApiResponse } from "next";
import bcrypt from "bcryptjs";
import { createUser, getUserByUsername,findByEmail, setEmail } from "@/lib/db";
import { DEPARTMENTS, SECTIONS, type Role } from "@/lib/types";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  const fail = (error: string, status = 400) => res.status(status).json({ error });

  const b = req.body ?? {};
  const username = String(b.username ?? "").trim().toLowerCase();
  const password = String(b.password ?? "");
  const name = String(b.name ?? "").trim();
  const role = b.role as Role;
  const department = String(b.department ?? "");

  if (!/^[a-z0-9._-]{3,24}$/.test(username))
    return fail("Username must be 3–24 characters: letters, numbers, dot, dash or underscore.");
  if (password.length < 8) return fail("Password must be at least 8 characters.");
  if (!name) return fail("Enter your full name.");
  if (!["student", "teacher", "admin"].includes(role)) return fail("Choose a role.");
  if (!DEPARTMENTS.includes(department)) return fail("Choose your department.");
  if (await getUserByUsername(username)) return fail("That username is taken.", 409);

  const email = String(b.email ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email.");
  if (await findByEmail(email)) return fail("That email is already registered.", 409);

  let year: number | undefined, semester: number | undefined, section: string | undefined;

  if (role === "student") {
    year = Number(b.year);
    semester = Number(b.semester);
    section = String(b.section ?? "");
    if (!(year >= 1 && year <= 4)) return fail("Choose your year (1–4).");
    if (semester !== year * 2 - 1 && semester !== year * 2) return fail("Semester doesn't match the selected year.");
    if (!SECTIONS.includes(section)) return fail("Choose your section.");
  }

  if (role === "admin") {
    const code = process.env.ADMIN_SIGNUP_CODE;
    if (!code || b.adminCode !== code) return fail("Invalid admin access code.", 403);
  }

  const user = await createUser({
    username, name, role, department, year, semester, section,
    passwordHash: await bcrypt.hash(password, 10),
  });
  await setEmail(user.id, email);

  res.status(201).json({ redirect: "/login?registered=1" });
}
