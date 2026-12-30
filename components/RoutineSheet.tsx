import { PERIODS } from "../lib/routine-data";
import { DAYS, todayIndex, type Slot } from "../lib/types";

const short = (t: string) => `${Number(t.slice(0, 2)) % 12 || 12}:${t.slice(3)}`;
const isWeekend = (day: number) => day === 0 || day === 6;

export function RoutineSheet({ slots, names, demo, department, only }:
  { slots: Slot[]; names: Record<string, string>; demo: boolean; department: string; only?: number }) {
  const groups = [...new Set(slots.map((s) => `${s.semester}-${s.section}`))].sort();
  const initials = (u: string) => (names[u] ?? u).split(/\s+/).map((w) => w[0]).join("").toUpperCase();
  const days = [1, 2, 3, 4, 5, 6, 0].filter((d) => (only === undefined ? slots.some((s) => s.day === d) : d === only));

  // Turn one section's day into table cells: overlapping periods (parallel labs) share a cell.
  function cells(day: number, group: string) {
    const list = slots.filter((s) => s.day === day && `${s.semester}-${s.section}` === group)
      .map((s) => ({
        from: Math.max(0, PERIODS.findIndex((p) => p[1] > s.start)),
        to: Math.max(0, PERIODS.filter((p) => p[0] < s.end).length - 1),
        text: s.teacher ? `${s.subject} (${initials(s.teacher)})` : s.subject,
      })).sort((a, b) => a.from - b.from);
    const out: { from: number; to: number; text: string[] }[] = [];
    for (const c of list) {
      const last = out[out.length - 1];
      if (last && c.from <= last.to) { last.to = Math.max(last.to, c.to); last.text.push(c.text); }
      else out.push({ from: c.from, to: Math.max(c.from, c.to), text: [c.text] });
    }
    return out;
  }

  if (!slots.length) return <p className="empty">No routine has been added yet.</p>;
  return (
    <section className="panel tbl-wrap" style={{ textAlign: "center" }}>
      <h2 style={{ marginBottom: 0 }}>{demo ? "Kathmandu Engineering College" : "Class routine"}</h2>
      <b>Department of {department}</b>
      {demo && <div><b><u>Class Routine BCT IV / II</u></b></div>}
      <table className="routine">
        <thead>
          <tr><th rowSpan={2}>DAY</th><th>Time</th>{PERIODS.map(([a, b]) => <th key={a}>{short(a)} - {short(b)}</th>)}</tr>
          <tr><th>Slot</th>{PERIODS.map(([a], i) => <th key={a}>{i + 1}</th>)}</tr>
        </thead>
        <tbody>
          {days.flatMap((day) => {
            const rows = groups.map((g) => cells(day, g));
            const key = (c: (typeof rows)[number][number]) => `${c.from}-${c.to}-${c.text.join()}`;
            const shared = rows.length > 1 ? rows[0].filter((c) => rows.every((r) => r.some((x) => key(x) === key(c)))).map(key) : [];
            return groups.map((g, gi) => {
              const tds = [];
              for (let p = 0; p < PERIODS.length; p++) {
                const c = rows[gi].find((x) => x.from === p);
                if (!c) { tds.push(<td key={p} />); continue; }
                const merged = shared.includes(key(c));
                if (!merged || gi === 0)
                  tds.push(<td key={p} colSpan={c.to - c.from + 1} rowSpan={merged ? groups.length : 1}>{c.text.map((t) => <div key={t}>{t}</div>)}</td>);
                p = c.to;
              }
              const [sem, sec] = g.split("-");
              return (
                <tr key={day + g} className={`${day === todayIndex() ? "now" : ""} ${isWeekend(day) ? "red" : ""}`}>
                  {gi === 0 && <th rowSpan={groups.length}>{DAYS[day].slice(0, 3).toUpperCase()}</th>}
                  <th>{demo ? `4C${sec}` : `${sem}${sec}`}</th>{tds}
                </tr>
              );
            });
          })}
        </tbody>
      </table>
      {only !== undefined && !slots.some((s) => s.day === only) && <p>No classes.</p>}
      {demo && <p className="meta" style={{ textAlign: "left" }}>Effective From: 2083/08/14<br />
        Full time: MSK: Mahesh Singh Kathayat, RB: Ritu Bajracharya, KB: Krista Byanju<br />
        Part time: SS: Dr. Subarna Shakya, KRJ: Keshav Raj Joshi, PS: Pawan Shrestha, KN: Krishna Nepali</p>}
    </section>
  );
}
