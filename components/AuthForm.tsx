import type { GetServerSideProps } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { Brand } from "./Brand";
import { DEPARTMENTS, SECTIONS, type Role } from "@/lib/types";

const ROLES: [Role, string][] = [["student", "Student"], ["teacher", "Teacher"], ["admin", "HOD / Admin"]];

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const signup = mode === "signup";
  const [role, setRole] = useState<Role>("student");
  const [year, setYear] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const registered = !signup && router.query.registered === "1";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(""); setBusy(true);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch(`/api/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signup ? { ...body, role } : body),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); setBusy(false); return; }
      if (signup) {
        setDone(true);
        setTimeout(() => router.push(data.redirect), 2000);
      } else window.location.assign(data.redirect);
    } catch {
      setError("The server didn't respond. Check the terminal and your DATABASE_URL.");
      setBusy(false);
    }
  }

  const select = (name: string, label: string, options: [string | number, string][], props = {}, key?: number) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <select key={key} id={name} name={name} className="input" {...props}>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </div>
  );
  const input = (name: string, label: string, type = "text", auto = "off") => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} autoComplete={auto} autoCapitalize="none" className="input" required />
    </div>
  );

  return (
    <div className="auth">
      {(done || registered) && (
        <div className="toast" role="status">
          {done ? "Registration completed. Taking you to sign in…" : "Registration completed. Sign in with your new account."}
        </div>
      )}
      <aside className="auth-side">
        <Brand />
        <div>
          <h1>Every class in its slot.</h1>
          <p>Routines for students, teachers and department heads across all eight semesters.</p>
        </div>
        <div className="mini-grid" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => <span key={i} className={`b${(i * 5) % 7}`} />)}
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <nav className="tabs">
            <Link href="/login" aria-current={signup ? undefined : "page"}>Sign in</Link>
            <Link href="/signup" aria-current={signup ? "page" : undefined}>Create account</Link>
          </nav>
          <h2>{signup ? "Create your account" : "Welcome back"}</h2>
          <form onSubmit={onSubmit}>
            {error && <div className="alert" role="alert">{error}</div>}
            {signup && (
              <>
                <div className="seg" role="radiogroup" aria-label="Role">
                  {ROLES.map(([v, t]) => (
                    <label key={v}>
                      <input type="radio" checked={role === v} onChange={() => setRole(v)} />
                      <span>{t}</span>
                    </label>
                  ))}
                </div>
                {input("name", "Full name", "text", "name")}
                {input("email", "Email", "email", "email")}
              </>
            )}
            {input("username", "Username", "text", "username")}
            <PasswordInput name="password" label={signup ? "Password (8 or more characters)" : "Password"} auto={signup ? "new-password" : "current-password"} />
            {!signup && <p><Link href="/auth?mode=forgot">Forgot password?</Link></p>}
            {signup && select("department", "Department", [["", "Select department"], ...DEPARTMENTS.map((d): [string, string] => [d, d])], { required: true })}
            {signup && role === "student" && (
              <div className="row3">
                {select("year", "Year", [1, 2, 3, 4].map((y): [number, string] => [y, `Year ${y}`]), { value: year, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setYear(Number(e.target.value)) })}
                {select("semester", "Semester", [year * 2 - 1, year * 2].map((s): [number, string] => [s, `Semester ${s}`]), {}, year)}
                {select("section", "Section", SECTIONS.map((s): [string, string] => [s, s]))}
              </div>
            )}
            {signup && role === "admin" && <PasswordInput name="adminCode" label="Admin access code" />}
            <button className="btn full" disabled={busy}>
              {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
export function PasswordInput({ name, label, auto = "off" }: { name: string; label: string; auto?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="pw">
        <input id={name} name={name} type={show ? "text" : "password"} autoComplete={auto} className="input" required />
        <button type="button" className="btn ghost small" onClick={() => setShow(!show)}>
          {show ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}