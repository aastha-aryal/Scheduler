"use client";

import { useCallback, useEffect, useState } from "react";
import { DAYS, SECTIONS, type Slot } from "@/lib/types";

type Teacher = { username: string; name: string };

export function ScheduleManager() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState({ semester: "1", section: "A" });

  const load = useCallback(async () => {
    const q = new URLSearchParams(filter).toString();
    const res = await fetch(`/api/routines?${q}`);
    if (res.ok) setSlots(await res.json());
  }, [filter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    fetch("/api/teachers").then((r) => (r.ok ? r.json() : [])).then(setTeachers);
  }, []);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(""); setBusy(true);
    const form = e.currentTarget;
    const res = await fetch("/api/routines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error);
    form.reset();
    load();
  }

  async function reschedule(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    setError("");
    const res = await fetch(`/api/routines?id=${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    setEditing(null);
    load();
  }

  async function remove(id: string) {
    if (!confirm("Remove this period from the routine?")) return;
    await fetch(`/api/routines?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <>
      {error && <div className="alert" role="alert">{error}</div>}

      <form className="panel" onSubmit={create}>
        <h2>New period</h2>
        <div className="row3">
          <div className="field">
            <label htmlFor="n-sem">Semester</label>
            <select id="n-sem" name="semester" className="input" defaultValue={filter.semester}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>Semester {n}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="n-sec">Section</label>
            <select id="n-sec" name="section" className="input" defaultValue={filter.section}>
              {SECTIONS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="n-day">Day</label>
            <select id="n-day" name="day" className="input">
              {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
            </select>
          </div>
        </div>
        <div className="row3">
          <div className="field">
            <label htmlFor="n-start">Starts</label>
            <input id="n-start" name="start" type="time" className="input" required />
          </div>
          <div className="field">
            <label htmlFor="n-end">Ends</label>
            <input id="n-end" name="end" type="time" className="input" required />
          </div>
          <div className="field">
            <label htmlFor="n-room">Room</label>
            <input id="n-room" name="room" className="input" placeholder="e.g. B-204" required />
          </div>
        </div>
        <div className="row">
          <div className="field">
            <label htmlFor="n-subj">Subject</label>
            <input id="n-subj" name="subject" className="input" required />
          </div>
          <div className="field">
            <label htmlFor="n-teacher">Teacher</label>
            <select id="n-teacher" name="teacher" className="input" defaultValue="" required>
              <option value="" disabled>{teachers.length ? "Select teacher" : "No teachers have signed up yet"}</option>
              {teachers.map((t) => <option key={t.username} value={t.username}>{t.name} ({t.username})</option>)}
            </select>
          </div>
        </div>
        <button className="btn" disabled={busy}>{busy ? "Adding…" : "Add period"}</button>
      </form>

      <section className="panel">
        <div className="page-head" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Periods</h2>
          <div className="filters">
            <div className="field">
              <label htmlFor="f-sem">Semester</label>
              <select id="f-sem" className="input" value={filter.semester} onChange={(e) => setFilter({ ...filter, semester: e.target.value })}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>Semester {n}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="f-sec">Section</label>
              <select id="f-sec" className="input" value={filter.section} onChange={(e) => setFilter({ ...filter, section: e.target.value })}>
                {SECTIONS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>

        {slots.length === 0 ? (
          <p className="empty">No periods for this semester and section yet. Add the first one above.</p>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr><th>Day</th><th>Time</th><th>Subject</th><th>Teacher</th><th>Room</th><th /></tr>
              </thead>
              <tbody>
                {slots.map((s) =>
                  editing === s.id ? (
                    <tr key={s.id}>
                      <td colSpan={6}>
                        <form onSubmit={(e) => reschedule(e, s.id)} className="filters">
                          <div className="field">
                            <label htmlFor={`d-${s.id}`}>Day</label>
                            <select id={`d-${s.id}`} name="day" className="input" defaultValue={s.day}>
                              {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                            </select>
                          </div>
                          <div className="field">
                            <label htmlFor={`s-${s.id}`}>Starts</label>
                            <input id={`s-${s.id}`} name="start" type="time" className="input" defaultValue={s.start} />
                          </div>
                          <div className="field">
                            <label htmlFor={`e-${s.id}`}>Ends</label>
                            <input id={`e-${s.id}`} name="end" type="time" className="input" defaultValue={s.end} />
                          </div>
                          <div className="field">
                            <label htmlFor={`r-${s.id}`}>Room</label>
                            <input id={`r-${s.id}`} name="room" className="input" defaultValue={s.room} />
                          </div>
                          <button className="btn small">Save</button>
                          <button type="button" className="btn ghost small" onClick={() => setEditing(null)}>Cancel</button>
                        </form>
                      </td>
                    </tr>
                  ) : (
                    <tr key={s.id}>
                      <td>{DAYS[s.day]}</td>
                      <td className="num">{s.start} – {s.end}</td>
                      <td>{s.subject}</td>
                      <td>{s.teacher}</td>
                      <td>{s.room}</td>
                      <td>
                        <div className="actions">
                          <button className="btn ghost small" onClick={() => setEditing(s.id)}>Reschedule</button>
                          <button className="btn danger small" onClick={() => remove(s.id)}>Remove</button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
