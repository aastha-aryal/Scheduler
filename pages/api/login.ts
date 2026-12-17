import type { NextApiRequest, NextApiResponse } from "next";
import bcrypt from "bcryptjs";
import { getUserByUsername } from "@/lib/db";
import { startSession } from "@/lib/auth";
import { homeFor } from "@/lib/types";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

  const username = String(req.body?.username ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");

  const user = username ? await getUserByUsername(username) : null;
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !ok) return res.status(401).json({ error: "Username or password is incorrect." });

  await startSession(res, { uid: user.id, username: user.username, role: user.role });
  // The role comes from the database, never from the form, so this redirect is trustworthy.
  res.json({ redirect: homeFor(user.role) });
}
