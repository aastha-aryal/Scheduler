import type { NextApiRequest, NextApiResponse } from "next";
import bcrypt from "bcryptjs";
import { SignJWT, decodeJwt, jwtVerify } from "jose";
import nodemailer from "nodemailer";
import { apiUser } from "@/lib/auth";
import { findByEmail, getUserByUsername } from "@/lib/db";

// Including the old password hash makes a link stop working once it's used.
const key = (hash: string) => new TextEncoder().encode(process.env.AUTH_SECRET + hash);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  const b = req.body ?? {};

  if (b.mode === "forgot") {
    const user = await findByEmail(String(b.email ?? "").trim().toLowerCase());
    if (user) {
      const token = await new SignJWT({ u: user.username })
        .setProtectedHeader({ alg: "HS256" }).setExpirationTime("15m").sign(key(user.passwordHash));
      const mail = nodemailer.createTransport({
        service: "gmail",
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      });
      await mail.sendMail({
        from: process.env.EMAIL_USER,
        to: String(b.email).trim(),
        subject: "Reset your Campus Routine password",
        text: `Username: ${user.username}\nReset your password within 15 minutes:\n${process.env.APP_URL}/auth?mode=reset&token=${token}`,
      });
    }
    return res.json({ message: "If that email is registered, a reset link has been sent." });
  }

  const password = String(b.password ?? "");
  if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });

  let user;
  if (b.mode === "reset") {
    try {
      const token = String(b.token);
      user = await getUserByUsername(String(decodeJwt(token).u));
      await jwtVerify(token, key(user!.passwordHash));
    } catch {
      return res.status(400).json({ error: "This link is invalid or has expired." });
    }
  } else {
    user = await apiUser(req, res);
    if (!user) return;
    if (!(await bcrypt.compare(String(b.current ?? ""), user.passwordHash)))
      return res.status(400).json({ error: "Current password is incorrect." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const db: any = await import("@/lib/db");
  if (typeof db.setPassword !== "function") {
    throw new Error("The database password update function is unavailable.");
  }
  await db.setPassword(user!.id, passwordHash);
  res.json({ message: "Password changed." });
}