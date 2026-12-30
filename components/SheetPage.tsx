import { useRouter } from "next/router";
import { useState } from "react";
import { bsLabel, todayISO } from "@/lib/nepali";
import { columns, type Row, type Sheet, type SheetType } from "../lib/sheet";
import type { SheetProps } from "@/lib/sheet-props";
import { ClassPicker } from "./ClassPicker";
import { Layout } from "./Layout";
import { Notices } from "./Notices";

export function SheetPage({ type, ...p }: SheetProps & { type: SheetType }) {
  const c = p.classes[p.index];
  return (
    <Layout user={p.user}>
      <div className="page-head"><h1>{type === "marks" ? "Assessment marks" : "Attendance"}</h1></div>
      <Notices notices={p.notices} />
      {!c ? <p className="empty">No subjects yet. They appear once periods are added to the routine.</p> : (
        <>
          <ClassPicker classes={p.classes} index={p.index} />
          {p.sheet ? <Table key={`${type}-${p.index}`} type={type} p={p} start={p.sheet} />
            : <p className="empty">The teacher hasn't uploaded this sheet yet.</p>}
        </>
      )}
    </Layout>
  );
}

function Table({ type, p, start }: { type: SheetType; p: SheetProps; start: Sheet }) {
  const router = useRouter();
  const edit = p.user.role === "teacher";
  const [sheet, setSheet] = useState(start);
  const [msg, setMsg] = useState({ ok: true, text: "" });
  const [busy, setBusy] = useState(false);
  const all = columns(type);
  const cols = all.filter(([k]) => !sheet.hidden.includes(k));
  const keys = ["roll", "name", ...cols.map(([k]) => k)];
  const get = (r: Row, k: string) => (k === "roll" ? r.roll : k === "name" ? r.name : r.values[k] ?? "");

  // Typing changes one box. Pasting a block copied from Excel fills down and to the right.
  function write(row: number, col: number, block: string[][]) {
    const rows = sheet.rows.map((r) => ({ ...r, values: { ...r.values } }));
    block.forEach((line, i) => line.forEach((v, j) => {
      const r = rows[row + i], k = keys[col + j];
      if (!r || !k) return;
      if (k === "roll" || k === "name") r[k] = v; else r.values[k] = v;
    }));
    setSheet({ ...sheet, rows });
  }
  async function upload() {
    setBusy(true);
    try {
      const res = await fetch("/api/records", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...p.classes[p.index], type, ...sheet }) });
      const data = await res.json();
      setMsg({ ok: res.ok, text: res.ok ? "Uploaded. Students and the HOD can see it now." : data.error });
      if (res.ok) await router.replace(router.asPath, undefined, { scroll: false });
    } catch { setMsg({ ok: false, text: "Couldn't reach the server. Try again." }); }
    setBusy(false);
  }
  function download() {
    const cell = (v: string) => `"${v.replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const lines = [["Roll no.", "Name", ...cols.map(([, l]) => l)], ...sheet.rows.map((r) => keys.map((k) => get(r, k)))];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.map((l) => l.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = `${type}-${p.classes[p.index].subject}.csv`;
    a.click();
  }

  return (
    <section className="panel">
      {msg.text && <div className={msg.ok ? "success" : "alert"} role="status">{msg.text}</div>}
      {edit && type === "attendance" && (
        <p>Months to include (untick exam months):{" "}
          {all.map(([k, label]) => (
            <label key={k} style={{ marginRight: 10, whiteSpace: "nowrap" }}>
              <input type="checkbox" checked={!sheet.hidden.includes(k)}
                onChange={(e) => setSheet({ ...sheet, hidden: e.target.checked ? sheet.hidden.filter((h) => h !== k) : [...sheet.hidden, k] })} /> {label}
            </label>
          ))}
        </p>
      )}
      {type === "marks" && (
        <div className="row3">
          {all.map(([k, label]) => (
            <div className="field" key={k}>
              <label htmlFor={k}>{label} exam date</label>
              {edit ? <input id={k} type="date" className="input" max={todayISO()} value={sheet.dates[k] ?? ""}
                onChange={(e) => setSheet({ ...sheet, dates: { ...sheet.dates, [k]: e.target.value } })} /> : null}
              <span className="meta">{sheet.dates[k] ? `${bsLabel(sheet.dates[k])} BS${sheet.by[k] ? `, by ${sheet.by[k]}` : ""}` : "Not set"}</span>
            </div>
          ))}
        </div>
      )}
      <div className="tbl-wrap">
        <table className="tbl sheet">
          <thead><tr><th>S.N.</th><th>Roll no.</th><th>Name</th>{cols.map(([k, l]) => <th key={k}>{l}</th>)}</tr></thead>
          <tbody>
            {sheet.rows.map((r, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                {keys.map((k, j) => (
                  <td key={k}>{edit ? (
                    <input value={get(r, k)} aria-label={`Row ${i + 1} ${k}`} style={k === "name" ? { minWidth: 180 } : undefined}
                      onChange={(e) => write(i, j, [[e.target.value]])}
                      onPaste={(e) => {
                        const t = e.clipboardData.getData("text").replace(/\r/g, "").replace(/\n$/, "");
                        if (!/[\t\n]/.test(t)) return;
                        e.preventDefault();
                        write(i, j, t.split("\n").map((l) => l.split("\t")));
                      }} />
                  ) : get(r, k)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="actions" style={{ marginTop: 12 }}>
        {edit && <button className="btn" onClick={upload} disabled={busy}>{busy ? "Uploading…" : "Upload"}</button>}
        {edit && <button className="btn ghost" onClick={() => setSheet({ ...sheet, rows: [...sheet.rows, { roll: "", name: "", values: {} }] })}>Add row</button>}
        {p.user.role !== "student" && <button className="btn ghost" onClick={download}>Download CSV</button>}
      </div>
    </section>
  );
}
