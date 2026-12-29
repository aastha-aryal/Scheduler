import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import type { PublicUser } from "@/lib/types";
import { Brand } from "./Brand";

const NAV = {
  student: [{ href: "/studentdash", label: "My routine" },{ href: "/studentsyllabus", label: "Syllabus" }, { href: "/attendance", label: "Attendance" }, { href: "/marks", label: "Assessment marks" }, { href: "/calendar", label: "Calendar" }],
  teacher: [{ href: "/teacherdash", label: "My periods" }, { href: "/attendance", label: "Attendance" }, { href: "/marks", label: "Assessment marks" }, { href: "/calendar", label: "Calendar" }],
  admin: [
    { href: "/admindash", label: "Department routine" },
    { href: "/adminschedule", label: "Create schedule" },
    { href: "/adminreschedule", label: "Reschedule" },
    { href: "/calendar", label: "Calendar" },
  ],
};
const ROLE_LABEL = { student: "Student", teacher: "Teacher", admin: "Year Coordinator" };

/** Sidebar + page area used by every dashboard. */
export function Layout({ user, children }: { user: PublicUser; children: React.ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    const res = await fetch("/api/logout", { method: "POST" });
    const data = await res.json();
    window.location.assign(data.redirect);
  }

  return (
    <div className="shell">
      <aside className="side">
        <Brand />
        <nav className="nav" aria-label="Main">
          {NAV[user.role].map((i) => (
            <Link key={i.href} href={i.href} aria-current={router.pathname === i.href ? "page" : undefined}>
              {i.label}
            </Link>
          ))}
          <Link href="/auth?mode=change" aria-current={router.pathname === "/auth" ? "page" : undefined}>
            Change password
          </Link>
        </nav>
        <div className="me">
          <div>
            <b>{user.name}</b>
            <small>{ROLE_LABEL[user.role]} · {user.department}</small>
          </div>
          <button className="btn ghost small" onClick={logout} disabled={busy}>
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
