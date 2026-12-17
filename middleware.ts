import { NextRequest, NextResponse } from "next/server";
import { COOKIE, readToken } from "@/lib/token";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await readToken(req.cookies.get(COOKIE)?.value);

  // Not signed in: keep people out of dashboards.
  if (!session && /^\/(student|teacher|admin)/.test(pathname)) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (session) {
    const home = `/${session.role}dash`;
    // Keep people out of other roles' pages.
    if (!pathname.startsWith(`/${session.role}`) && !["/login", "/signup"].includes(pathname)) {
      return NextResponse.redirect(new URL(home, req.url));
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/studentdash", "/teacherdash", "/admindash", "/adminschedule", "/login", "/signup"] };
