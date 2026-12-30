import { SignJWT, jwtVerify } from "jose";
import type { Role } from "./types";

export const COOKIE = "session";
export type Session = { uid: string; username: string; role: Role };

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is missing in .env.local");
  return new TextEncoder().encode(s);
}
export const signToken = (s: Session) =>
  new SignJWT(s).setProtectedHeader({ alg: "HS256" }).setExpirationTime("30d").sign(key());

export async function readToken(token?: string): Promise<Session | null> {
  if (!token) return null;
  try { return (await jwtVerify(token, key())).payload as unknown as Session; } catch { return null; }
}
