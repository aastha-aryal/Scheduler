import type { GetServerSideProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { useState } from "react";
import { Brand } from "@/components/Brand";
import { Clock } from "@/components/Clock";
import { userFromRequest } from "@/lib/auth";
import { homeFor } from "@/lib/types";
import s from "@/styles/Landing.module.css";

export const getServerSideProps: GetServerSideProps = async ({ req }) => {
  const user = await userFromRequest(req);
  if (user) return { redirect: { destination: homeFor(user.role), permanent: false } };
  return { props: {} };
};

const DAYS = ["MON", "TUE", "WED", "THU", "FRI"];

function Timetable({ className }: { className: string }) {
  return (
    <div className={`${s.table} ${className}`} aria-hidden="true">
      {DAYS.map((d) => <b key={d}>{d}</b>)}
      {Array.from({ length: 30 }, (_, i) => <span key={i} className={s[`c${(i * 7) % 6}`]} />)}
    </div>
  );
}

export default function Home() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      });
      const data = await res.json();
      if (res.ok) return window.location.assign(data.redirect);
      setError(data.error);
    } catch {
      setError("The server didn't respond. Please try again.");
    }
    setBusy(false);
  }

  return (
    <>
      <Head>
        <link href="https://fonts.googleapis.com/css2?family=Della+Respira&family=Inter:wght@400;600&family=Italiana&family=Outfit:wght@700&display=swap" rel="stylesheet" />
      </Head>
      <main className={s.page}>
        <Timetable className={s.tableLeft} />
        <Timetable className={s.tableRight} />
        <Clock />

        <header className={s.header}>
          <Brand />
          <a href="#about" className={s.about}>About us</a>
        </header>

        <section className={s.hero}>
          <div>
            <p className={s.tag}>AI timetabling for schools and colleges</p>
            <h1 className={s.title}>Every class in<br />its slot.</h1>
            <p className={s.lead}>Builds routines for students, teachers and departments keeping them clash-free as the term changes.</p>
          </div>

          <form className={s.card} onSubmit={signIn}>
            <h2>Sign in</h2>
            <p>Use your account to open your workspace.</p>
            {error && <div className="alert" role="alert">{error}</div>}
            <label htmlFor="username">Username</label>
            <input id="username" name="username" autoComplete="username" autoCapitalize="none" placeholder="Enter your username" required />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required />
            <div className={s.links}>
              <Link href="/signup">Create account</Link>
              <Link href="/auth?mode=forgot">Forgot password?</Link>
            </div>
            <button disabled={busy}>{busy ? "Please wait…" : "Sign in"}</button>
          </form>
        </section>

        <section id="about" className={s.aboutText}>
          <h2>About us</h2>
          <p>Scheduler.ai is a class routine app for Kathmandu Engineering College.</p>
        </section>
      </main>
    </>
  );
}