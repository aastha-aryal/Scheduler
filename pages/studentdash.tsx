import type { GetServerSideProps } from "next";
import { RoutineSheet } from "@/components/RoutineSheet";
import { routineFor } from "@/lib/routine";
import { Notices } from "@/components/Notices";
import { noticesFor } from "@/lib/academics";
import { Layout } from "@/components/Layout";
import { WeekGrid } from "@/components/RoutineViews";
import { guardPage, publicUser } from "@/lib/auth";
import { nameMap } from "@/lib/db";
import { useState } from "react";
import { SYLLABUS,SOURCES } from "@/lib/syllabus";
import { todayIndex, type PublicUser, type Slot } from "@/lib/types";

interface Props {
  user: PublicUser;
  slots: Slot[];
  demo: boolean;
  notices: string[];
  names: Record<string, string>;
  today: number;
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const g = await guardPage(ctx, "student");
  if ("redirect" in g && g.redirect) return { redirect: g.redirect };
  if (!("user" in g) || !g.user) return { redirect: { destination: "/", permanent: false } };
  return {
    props: {
      user: publicUser(g.user),
      ...(await routineFor(g.user)),
      notices: await noticesFor(g.user),
      names: await nameMap(),
      today: todayIndex(),
    },
  };
};

export default function StudentDash({ user, slots, demo, names, notices }: Props) {
  return (
    <Layout user={user}>
      <div className="page-head">
        <div>
          <h1>Hello, {user.name.split(" ")[0]}</h1>
          <p>Year {user.year} · Semester {user.semester} · Section {user.section} · {user.department}</p>
        </div>
      </div>

      <Notices notices={notices} />

      <RoutineSheet slots={slots} names={names} demo={demo} department={user.department} />

      <h2 style={{ marginBottom: 12, fontSize: "1.05rem" }}>This week</h2>
      <WeekGrid slots={slots.filter((s) => s.subject !== "Break" && s.section === user.section)} names={names} show="teacher" />
      <SyllabusPanel department={user.department} semester={user.semester ?? 1} />
    </Layout>
  );
}
function SyllabusPanel({ department, semester }: { department: string; semester: number }) {
  const [sem, setSem] = useState(semester);
  const subjects = SYLLABUS[department]?.[sem - 1];

  return (
    <section className="panel" style={{ marginTop: 24 }}>
      <div className="page-head" style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Syllabus</h2>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="syl-sem">Semester</label>
          <select id="syl-sem" className="input" value={sem} onChange={(e) => setSem(Number(e.target.value))}>
            {Array.from({ length: SYLLABUS[department]?.length ?? 8 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>Semester {n}{n === semester ? " (current)" : ""}</option>
            ))}
          </select>
        </div>
      </div>

      {!subjects ? (
        <p className="empty">The syllabus for {department} hasn't been added yet.</p>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr><th>Code</th><th>Subject</th><th>Credits</th><th>L-T-P</th><th>Marks</th><th /></tr>
            </thead>
            <tbody>
              {subjects.map((s) => (
                <tr key={s.code}>
                  <td className="num">{s.code}</td>
                  <td>{s.title}</td>
                  <td>{s.credits}</td>
                  <td className="num">{s.hours}</td>
                  <td>{s.marks}</td>
                  <td>
                    {s.pdf && <a className="btn ghost small" href={s.pdf} target="_blank" rel="noreferrer">Full syllabus</a>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="meta" style={{ marginTop: 12 }}>
            Total credits: <b>{subjects.reduce((sum, s) => sum + s.credits, 0)}</b> ·{" "}
            <a href={SOURCES[department]} target="_blank" rel="noreferrer">All syllabus PDFs are from the IOE website</a>
          </p>
        </div>
      )}
    </section>
  );
}