import type { GetServerSideProps } from "next";
import Link from "next/link";
import { Layout } from "@/components/Layout";
import { WeekGrid } from "@/components/RoutineViews";
import { guardPage, publicUser } from "@/lib/auth";
import { nameMap, slotsForUser } from "@/lib/db";
import { SECTIONS, todayIndex, type PublicUser, type Slot } from "@/lib/types";

interface Props {
  user: PublicUser;
  slots: Slot[];
  total: number;
  names: Record<string, string>;
  today: number;
  sem: number;
  sec: string;
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const g = await guardPage(ctx, "admin");
  if (!("user" in g) || !g.user) {
    if ("redirect" in g) return g;
    return { redirect: { destination: "/login", permanent: false } };
  }

  const sem = Number(ctx.query.semester) || 0;
  const sec = typeof ctx.query.section === "string" ? ctx.query.section : "";
  const all = await slotsForUser(g.user); // the whole department
  const slots = all.filter((s) => (!sem || s.semester === sem) && (!sec || s.section === sec));

  return {
    props: { user: publicUser(g.user), slots, total: all.length, names: await nameMap(), today: todayIndex(), sem, sec },
  };
};

export default function AdminDash({ user, slots, total, names, today, sem, sec }: Props) {
  return (
    <Layout user={user}>
      <div className="page-head">
        <div>
          <h1>{user.department}</h1>
          <p>{total} periods scheduled across all semesters</p>
        </div>
        <Link href="/adminschedule" className="btn">Add a period</Link>
      </div>

      <form className="panel filters" method="get">
        <div className="field">
          <label htmlFor="semester">Semester</label>
          <select id="semester" name="semester" className="input" defaultValue={sem || ""}>
            <option value="">All</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>Semester {n}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="section">Section</label>
          <select id="section" name="section" className="input" defaultValue={sec}>
            <option value="">All</option>
            {SECTIONS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <button className="btn ghost">Apply</button>
      </form>

      <WeekGrid slots={slots} names={names} show="both" />
    </Layout>
  );
}
