import type { GetServerSideProps } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { PasswordInput } from "@/components/AuthForm";
import { Brand } from "@/components/Brand";
import { Layout } from "@/components/Layout";
import { publicUser, userFromRequest } from "@/lib/auth";
import type { PublicUser } from "@/lib/types";

export const getServerSideProps: GetServerSideProps<{ user: PublicUser | null }> = async (ctx) => {
  if (ctx.query.mode !== "change") return { props: { user: null } };
  const user = await userFromRequest(ctx.req);
  if (!user) return { redirect: { destination: "/login", permanent: false } };
  return { props: { user: publicUser(user) } };
};

export default function Auth({ user }: { user: PublicUser | null }) {
  const { query } = useRouter();
  const mode = String(query.mode ?? "forgot");
  const [msg, setMsg] = useState({ ok: false, text: "" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (body.password !== body.confirm) return setMsg({ ok: false, text: "The new passwords don't match." });
    setMsg({ ok: true, text: "Please wait…" });
    try {
      const res = await fetch("/api/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, mode, token: query.token }),
      });
      const data = await res.json();
      setMsg({ ok: res.ok, text: res.ok ? data.message : data.error });
    } catch {
      setMsg({ ok: false, text: "Something failed. Check the terminal." });
    }
  }

  const form = (
    <form onSubmit={onSubmit}>
      {msg.text && <div className={msg.ok ? "success" : "alert"} role="alert">{msg.text}</div>}
      {mode === "forgot" ? (
        <div className="field">
          <label htmlFor="email">Your email</label>
          <input id="email" name="email" type="email" className="input" required />
        </div>
      ) : (
        <>
          {mode === "change" && <PasswordInput name="current" label="Current password" />}
          <PasswordInput name="password" label="New password (8 or more characters)" auto="new-password" />
          <PasswordInput name="confirm" label="Confirm new password" auto="new-password" />
        </>
      )}
      <button className="btn full">{mode === "forgot" ? "Send reset link" : "Change password"}</button>
    </form>
  );

  if (user)
    return (
      <Layout user={user}>
        <h1>Change password</h1>
        <div className="panel" style={{ maxWidth: 460, marginTop: 16 }}>{form}</div>
      </Layout>
    );

  return (
    <main className="auth-main" style={{ minHeight: "100vh" }}>
      <div className="auth-card">
        <Brand />
        <h2>{mode === "reset" ? "Choose a new password" : "Forgot password"}</h2>
        {form}
        <p><Link href="/login">Back to sign in</Link></p>
      </div>
    </main>
  );
}