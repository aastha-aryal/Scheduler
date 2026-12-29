import type { GetServerSideProps } from "next";
import { useRouter } from "next/router";
import { useState } from "react";
import { ClassPicker, classLabel } from "../components/ClassPicker";
import { Layout } from "@/components/Layout";
import { classAssessments, roster, studentMarks, teacherClasses, type Assessment, type ClassKey, type Student } from "../lib/academics";
import { publicUser, userFromRequest } from "@/lib/auth";
import type { PublicUser } from "@/lib/types";

interface Mine { id: number; semester: number; subject: string; title: string; kind: string; full: number; score: number }
interface Props { user: PublicUser; mine: Mine[]; classes: ClassKey[]; index: number; students: Student[]; list: Assessment[] }

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const user = await userFromRequest(ctx.req);
  if (!user || user.role === "admin") return { redirect: { destination: user ? "/admindash" : "/login", permanent: false } };
  const base = { user: publicUser(user), mine: [], classes: [], index: 0, students: [], list: [] };
  if (user.role === "student") return { props: { ...base, mine: (await studentMarks(user.id)) as Mine[] } };
  const classes = await teacherClasses(user.username);
  const index = classes[Number(ctx.query.c)] ? Number(ctx.query.c) : 0;
  const c = classes[index];
  return { props: { ...base, classes, index, students: c ? await roster(c) : [], list: c ? await classAssessments(c) : [] } };
};

export default function Marks(p: Props) {
  const c = p.classes[p.index];
  const groups = [...new Set(p.mine.map((m) => `Semester ${m.semester}: ${m.subject}`))];
  return (
    <Layout user={p.user}>
      <div className="page-head"><h1>Assessment marks</h1></div>
      {p.user.role === "student" ? (
        !groups.length ? <p className="empty">No marks have been uploaded for you yet.</p> : groups.map((g) => (
          <section className="panel tbl-wrap" key={g}>
            <h2>{g}</h2>
            <table className="tbl">
              <thead><tr><th>Title</th><th>Type</th><th>Marks</th></tr></thead>
              <tbody>
                {p.mine.filter((m) => `Semester ${m.semester}: ${m.subject}` === g).map((m) => (
                  <tr key={m.id}><td>{m.title}</td><td>{m.kind === "internal" ? "Internal" : "Assessment"}</td><td className="num">{m.score} / {m.full}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        ))
      ) : !c ? <p className="empty">You have no periods assigned yet, so there is no class to mark.</p> : (
        <>
          <ClassPicker classes={p.classes} index={p.index} />
          {!p.students.length ? <p className="empty">No students have signed up for this class yet.</p>
            : <Sheet key={classLabel(c)} c={c} students={p.students} list={p.list} />}
        </>
      )}
    </Layout>
  );
}

function Sheet({ c, students, list }: { c: ClassKey; students: Student[]; list: Assessment[] }) {
  const router = useRouter();
  const blank = { title: "", kind: "assessment", full: "20" };
  const [head, setHead] = useState(blank);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState({ ok: true, text: "" });
  const [busy, setBusy] = useState(false);

  function open(a?: Assessment) {
    setHead(a ? { title: a.title, kind: a.kind, full: String(a.full) } : blank);
    setScores(a ? Object.fromEntries(Object.entries(a.scores).map(([k, v]) => [k, String(v)])) : {});
    setMsg({ ok: true, text: "" });
  }
  async function send(method: string, body: object, done: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/records", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...c, ...body }) });
      const data = await res.json();
      setMsg({ ok: res.ok, text: res.ok ? done : data.error });
      if (res.ok) await router.replace(router.asPath, undefined, { scroll: false });
    } catch { setMsg({ ok: false, text: "Couldn't reach the server. Try again." }); }
    setBusy(false);
  }
  function save() {
    const values = Object.fromEntries(students.map((s) => {
      const v = (scores[s.id] ?? "").trim();
      return [s.id, v === "" ? null : Number(v)];
    }));
    if (Object.values(values).some((v) => Number.isNaN(v))) return setMsg({ ok: false, text: "Marks must be numbers." });
    const old = list.find((x) => x.title === head.title.trim());
    if (old && Object.keys(old.scores).some((id) => values[id] === null) &&
      !confirm(`"${old.title}" already has marks. Blank boxes will remove them. Continue?`)) return;
    send("POST", { ...head, values }, "Marks saved. Students can see them now.");
  }
  function download() {
    const cell = (v: string) => `"${v.replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const rows = students.map((s) => `${s.username},${cell(s.name)},${scores[s.id] ?? ""}`);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeffusername,name,marks\r\n" + rows.join("\r\n")], { type: "text/csv" }));
    a.download = `marks-sem${c.semester}-${c.section}.csv`;
    a.click();
  }
  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const byName = new Map(students.map((s) => [s.username, s.id]));
    const next = { ...scores };
    const skipped: string[] = [];
    let count = 0;
    for (const line of (await file.text()).split(/\r?\n/).slice(1)) {
      if (!line.trim()) continue;
      const cols = line.split(",");
      const user = cols[0].replace(/"/g, "").trim().toLowerCase();
      const id = byName.get(user);
      if (id === undefined) { skipped.push(user); continue; }
      next[id] = cols[cols.length - 1].replace(/"/g, "").trim();
      count++;
    }
    setScores(next);
    setMsg({ ok: !skipped.length, text: `Filled ${count} rows. Check them, then save.${skipped.length ? ` Not in this class: ${skipped.join(", ")}` : ""}` });
  }

  return (
    <>
      <section className="panel">
        <h2>Enter marks</h2>
        {msg.text && <div className={msg.ok ? "success" : "alert"} role="status">{msg.text}</div>}
        <div className="row3">
          <div className="field"><label htmlFor="title">Title</label>
            <input id="title" className="input" placeholder="Assessment 1" value={head.title} onChange={(e) => setHead({ ...head, title: e.target.value })} /></div>
          <div className="field"><label htmlFor="kind">Type</label>
            <select id="kind" className="input" value={head.kind} onChange={(e) => setHead({ ...head, kind: e.target.value })}>
              <option value="assessment">Assessment</option><option value="internal">Internal marks</option>
            </select></div>
          <div className="field"><label htmlFor="full">Full marks</label>
            <input id="full" type="number" min="1" className="input" value={head.full} onChange={(e) => setHead({ ...head, full: e.target.value })} /></div>
        </div>
        <div className="actions" style={{ flexWrap: "wrap", marginBottom: 12 }}>
          <button className="btn ghost small" onClick={download}>Download class CSV</button>
          <label className="btn ghost small">Upload filled CSV<input type="file" accept=".csv" hidden onChange={upload} /></label>
          <button className="btn ghost small" onClick={() => open()}>Clear</button>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Username</th><th>Name</th><th>Marks</th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}><td>{s.username}</td><td>{s.name}</td><td>
                  <input className="input score" inputMode="decimal" aria-label={`Marks for ${s.name}`} value={scores[s.id] ?? ""}
                    onChange={(e) => setScores({ ...scores, [s.id]: e.target.value })} />
                </td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn" style={{ marginTop: 12 }} onClick={save} disabled={busy}>{busy ? "Saving…" : "Save marks"}</button>
      </section>

      {list.length > 0 && (
        <section className="panel tbl-wrap">
          <h2>Whole class marks</h2>
          <table className="tbl">
            <thead><tr><th>Student</th>
              {list.map((a) => (
                <th key={a.id}>{a.title} ({a.full}{a.kind === "internal" ? ", internal" : ""})
                  <div className="actions">
                    <button className="btn ghost small" onClick={() => open(a)}>Edit</button>
                    <button className="btn ghost small" disabled={busy}
                      onClick={() => confirm(`Delete "${a.title}" and its marks?`) && send("DELETE", { id: a.id }, "Deleted.")}>Delete</button>
                  </div>
                </th>
              ))}
            </tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}><td>{s.name}</td>{list.map((a) => <td className="num" key={a.id}>{a.scores[s.id] ?? "–"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
