import type { GetServerSideProps } from "next";
import { useState } from "react";
import { Layout } from "@/components/Layout";
import { ScheduleManager } from "@/components/ScheduleManager";
import { WeekGrid } from "@/components/RoutineViews";
import { guardPage, publicUser } from "@/lib/auth";
import type { PublicUser, Slot } from "@/lib/types";

export const getServerSideProps: GetServerSideProps<{ user: PublicUser }> = async (ctx) => {
  const g = await guardPage(ctx, "admin");
  if ("redirect" in g && g.redirect) return { redirect: g.redirect };
  if (!("user" in g) || !g.user) return { redirect: { destination: "/", permanent: false } };
  return { props: { user: publicUser(g.user) } };
};

interface AiSlot {
  day: number; start: string; end: string; teacher_id: string; teacher_name: string;
  subject_name: string; semester: number; section: string; room: string;
}
interface Result { status: string; slots: AiSlot[]; problems: string[] }

export default function AdminSchedule({ user }: { user: PublicUser }) {
  const [sems, setSems] = useState<number[]>([1, 3, 5, 7]); // odd semesters are running now
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ ok: false, text: "" });
  const [result, setResult] = useState<Result | null>(null);
  const [view, setView] = useState("");

  const groups = result ? [...new Set(result.slots.map((s) => `${s.semester}-${s.section}`))].sort() : [];
  const names = Object.fromEntries((result?.slots ?? []).map((s) => [s.teacher_id, s.teacher_name]));
  const shown: Slot[] = (result?.slots ?? [])
    .filter((s) => `${s.semester}-${s.section}` === (view || groups[0]))
    .map((s, i) => ({ id: String(i), department: user.department, semester: s.semester, section: s.section,
      day: s.day, start: s.start, end: s.end, subject: s.subject_name, teacher: s.teacher_id, room: s.room }));

  async function generate() {
    if (!file) return setMsg({ ok: false, text: "Choose the Excel file first." });
    setBusy(true); setResult(null); setMsg({ ok: true, text: "The AI is building the routine. This can take up to 30 seconds…" });
    try {
      const res = await fetch(`/api/scheduler?action=upload&semesters=${sems.join(",")}`, { method: "POST", body: file });
      const data = await res.json();
      if (!res.ok) setMsg({ ok: false, text: data.error ?? data.detail ?? "Something went wrong." });
      else {
        setResult(data); setView("");
        setMsg(data.status === "INFEASIBLE"
          ? { ok: false, text: "No routine can satisfy every rule. See the reasons below." }
          : { ok: true, text: `Routine ready: ${data.slots.length} periods. Review it, then apply.` });
      }
    } catch {
      setMsg({ ok: false, text: "Couldn't reach the server." });
    }
    setBusy(false);
  }

  async function apply() {
    if (!result || !confirm(`This replaces the current routine of semesters ${sems.join(", ")}. Continue?`)) return;
    const res = await fetch("/api/scheduler?action=apply", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slots: result.slots }),
    });
    setMsg(res.ok ? { ok: true, text: "Routine saved. Students and teachers can see it now." } : { ok: false, text: "Saving failed." });
  }

  return (
    <Layout user={user}>
      <div className="page-head">
        <div>
          <h1>Generate routine with AI</h1>
          <p>Upload the Excel sheet, choose the running semesters, and the AI builds a clash-free routine for all of them at once.</p>
        </div>
      </div>

      <section className="panel">
        <h2>1. Excel data</h2>
        <div className="field">
          <input type="file" accept=".xlsx" className="input" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <span className="meta"><a href="/scheduler-template.xlsx" download>Download the Excel template</a></span>
        </div>
        <h2>2. Semesters to create</h2>
        <div className="filters" style={{ marginBottom: 16 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <label key={n}>
              <input type="checkbox" checked={sems.includes(n)}
                onChange={() => setSems(sems.includes(n) ? sems.filter((x) => x !== n) : [...sems, n].sort())} /> {n}
            </label>
          ))}
        </div>
        <button className="btn" onClick={generate} disabled={busy}>{busy ? "Generating…" : "Generate with AI"}</button>
        {msg.text && <div className={msg.ok ? "success" : "alert"} role="status" style={{ marginTop: 12 }}>{msg.text}</div>}
        {result?.problems.length ? <ul>{result.problems.map((p) => <li key={p}>{p}</li>)}</ul> : null}
      </section>

      {result && result.slots.length > 0 && (
        <section className="panel">
          <div className="page-head" style={{ marginBottom: 12 }}>
            <h2 style={{ margin: 0 }}>3. Review</h2>
            <div className="filters">
              <div className="field" style={{ margin: 0 }}>
                <label htmlFor="view">Semester and section</label>
                <select id="view" className="input" value={view || groups[0]} onChange={(e) => setView(e.target.value)}>
                  {groups.map((g) => <option key={g} value={g}>Semester {g.split("-")[0]} · Section {g.split("-")[1]}</option>)}
                </select>
              </div>
              <button className="btn" onClick={apply}>Apply this routine</button>
            </div>
          </div>
          <WeekGrid slots={shown} names={names} show="both" />
        </section>
      )}

      <details className="panel">
        <summary>Manual fix for a single period</summary>
        <ScheduleManager />
      </details>
    </Layout>
  );
}