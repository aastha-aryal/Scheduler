import Link from "next/link";
import Head from "next/head";
import { userFromRequest } from "@/lib/auth";
import { homeFor } from "@/lib/types";
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps = async ({ req }) => {
  const user = await userFromRequest(req);
  if (user) return { redirect: { destination: homeFor(user.role), permanent: false } };
  return { props: {} };
};

export default function Home() {
  return (
    <>
      <Head>
        <title>Scheduler.ai | Smarter routines</title>
        <meta name="description" content="Smart academic routines for students, teachers and departments." />
      </Head>
      <main className="welcome">
        <div className="welcome-glow welcome-glow-one" aria-hidden="true" />
        <div className="welcome-glow welcome-glow-two" aria-hidden="true" />
        <section className="welcome-copy">
          <div className="welcome-glass">
            <div className="welcome-brand">Scheduler<span>.ai</span></div>
            <p className="welcome-tagline">ROUTINES FOR STUDENTS,<br />TEACHERS AND DEPARTMENTS.</p>
            <Link href="/login" className="welcome-cta">Sign in <span aria-hidden="true">→</span></Link>
            <p className="welcome-footnote">Plan better. Teach smarter. Stay in sync.</p>
          </div>
        </section>
        <section className="welcome-visual" aria-label="Scheduler workspace preview">
          <div className="welcome-photo" role="img" aria-label="Laptop displaying a digital workspace" />
          <div className="welcome-photo-shade" aria-hidden="true" />
          <div className="welcome-chip"><span className="welcome-chip-dot" /> Smart scheduling, made simple</div>
        </section>
      </main>
    </>
  );
}
