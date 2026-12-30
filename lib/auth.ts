import type { GetServerSidePropsContext, NextApiRequest, NextApiResponse } from "next";
import type { IncomingMessage } from "http";
import { getUserByUsername } from "./db";
import { COOKIE, readToken, signToken, type Session } from "./token";
import { homeFor, type PublicUser, type Role, type User } from "./types";

const cookie = (value: string, age: number) =>
  `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;

export async function startSession(res: NextApiResponse, s: Session) {
  res.setHeader("Set-Cookie", cookie(await signToken(s), 60 * 60 * 24 * 30));
}
export const endSession = (res: NextApiResponse) => { res.setHeader("Set-Cookie", cookie("", 0)); };

export async function userFromRequest(req: IncomingMessage & { cookies: Partial<Record<string, string>> }) {
  const s = await readToken(req.cookies[COOKIE]);
  return s ? getUserByUsername(s.username) : null;
}
export const publicUser = ({ passwordHash, ...u }: User): PublicUser => u;

export async function guardPage(
  ctx: GetServerSidePropsContext,
  role: Role,
): Promise<{ redirect: { destination: string; permanent: boolean } } | { user: User }> {
  const user = await userFromRequest(ctx.req);
  if (!user || user.role !== role)
    return { redirect: { destination: user ? homeFor(user.role) : "/login", permanent: false } };
  return { user };
}
export async function apiUser(req: NextApiRequest, res: NextApiResponse, role?: Role) {
  const user = await userFromRequest(req);
  if (!user) { res.status(401).json({ error: "Please sign in." }); return null; }
  if (role && user.role !== role) { res.status(403).json({ error: "Not allowed." }); return null; }
  return user;
}

export const guestOnly: import("next").GetServerSideProps = async (ctx) => {
  const user = await userFromRequest(ctx.req);
  return user ? { redirect: { destination: homeFor(user.role), permanent: false } } : { props: {} };
};