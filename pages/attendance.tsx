import type { GetServerSideProps } from "next";
import { useRouter } from "next/router";
import { useState } from "react";
import { ClassPicker, classLabel } from "@/components/ClassPicker";
import { Layout } from "@/components/Layout";
import { classAttendance, roster, studentAttendance, teacherClasses, type ClassKey, type Student } from "../lib/academics";
import { publicUser, userFromRequest } from "@/lib/auth";
import { bsLabel, todayISO } from "@/lib/nepali";
import type { PublicUser } from "@/lib/types";

interface Mine { semester: number; subject: string; total: number; present: number; missed: string[] }
type Row = Awaited<ReturnType<typeof classAttendance>>[number];
interface Props { user: PublicUser; mine: Mine[]; classes: ClassKey[]; index: number; students: Student[]; rows: Row[]; day: string; today: string }

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const user = await userFromRequest(ctx.req);
  if (!user || user.role === "admin") return { redirect: { destination: user ? "/admindash" : "/login", permanent: false } };
  const today = todayISO();
  const asked = String(ctx.query.day ?? "");
  const day = /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(Date.parse(asked)) && asked <= today ? asked : today;
  const base = { user: publicUser(user), mine: [], classes: [], index: 0, students: [], rows: [], day, today };
  if (user.role === "student") return { props: { ...base, mine: (await studentAttendance(user.id)) as Mine[] } };
  const classes = await teacherClasses(user.username);
  const index = classes[Number(ctx.query.c)] ? Number(ctx.query.c) : 0;
  const c = classes[index];
  return { props: { ...base, classes, index, students: c ? await roster(c) : [], rows: c ? await classAttendance(c, day) : [] } };
};

const percent = (present: number, total: number) => {
  const n = Math.round((present / total) * 100);
  return <span className={n < 75 ? "low" : ""}>{n}%</span>;
};

export default function Attendance(p: Props) {
  const c = p.classes[p.index];
  return (
    <Layout user={p.user}>
      <div className="page-head"><h1>Attendance</h1></div>
      {p.user.role === "student" ? (
        !p.mine.length ? <p className="empty">No attendance has been recorded for you yet.</p> : (
          <section className="panel tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Subject</th><th>Semester</th><th>Present</th><th>Attendance</th><th>Days missed</th></tr></thead>
              <tbody>
                {p.mine.map((m) => (
                  <tr key={m.semester + m.subject}><td>{m.subject}</td><td>{m.semester}</td><td className="num">{m.present} / {m.total}</td>
                    <td>{percent(m.present, m.total)}</td><td className="meta">{m.missed.map(bsLabel).join(", ") || "None"}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        )
      ) : !c ? <p className="empty">You have no periods assigned yet.</p> : (
        <>
          <ClassPicker classes={p.classes} index={p.index} />
          {!p.students.length ? <p className="empty">No students have signed up for this class yet.</p>
            : <Register key={classLabel(c) + p.day} {...p} c={c} />}
        </>
      )}
    </Layout>
  );
}

function Register({ c, index, students, rows, day, today }: Props & { c: ClassKey }) {
  const router = useRouter();
  const byId = new Map(rows.map((r) => [r.student_id, r]));
  const [values, setValues] = useState<Record<string, boolean>>(
    Object.fromEntries(students.map((s) => [s.id, byId.get(s.id)?.today ?? true])));
  const [msg, setMsg] = useState({ ok: true, text: "" });
  const [busy, setBusy] = useState(false);
  const saved = rows.some((r) => r.today !== null);
  const weekend = [0, 6].includes(new Date(day).getUTCDay());

  async function save() {
    setBusy(true);
    try {
      const res = await fetch("/api/records", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...c, type: "attendance", day, values }),
      });
      const data = await res.json();
      setMsg({ ok: res.ok, text: res.ok ? "Attendance saved." : data.error });
      if (res.ok) await router.replace(router.asPath, undefined, { scroll: false });
    } catch { setMsg({ ok: false, text: "Couldn't reach the server. Try again." }); }
    setBusy(false);
  }

  return (
    <section className="panel tbl-wrap">
      <div className="field" style={{ maxWidth: 220 }}>
        <label htmlFor="day">Date</label>
        <input id="day" type="date" className="input" max={today} value={day}
          onChange={(e) => e.target.value && router.push({ pathname: "/attendance", query: { c: index, day: e.target.value } })} />
      </div>
      <p>{bsLabel(day)} BS. {saved ? "Already saved, you can correct it." : "Not saved yet. Untick anyone who is absent."}</p>
      {weekend && <div className="alert">This date is a weekend holiday in the calendar.</div>}
      {msg.text && <div className={msg.ok ? "success" : "alert"} role="status">{msg.text}</div>}
      <table className="tbl">
        <thead><tr><th>Present</th><th>Student</th><th>Classes attended</th><th>Overall</th></tr></thead>
        <tbody>
          {students.map((s) => {
            const r = byId.get(s.id);
            return (
              <tr key={s.id}>
                <td><input type="checkbox" aria-label={`${s.name} present`} checked={values[s.id]}
                  onChange={(e) => setValues({ ...values, [s.id]: e.target.checked })} /></td>
                <td>{s.name}</td>
                <td className="num">{r ? `${r.present} / ${r.total}` : "–"}</td>
                <td>{r ? percent(r.present, r.total) : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button className="btn" style={{ marginTop: 12 }} onClick={save} disabled={busy}>{busy ? "Saving…" : "Save attendance"}</button>
    </section>
  );
}
