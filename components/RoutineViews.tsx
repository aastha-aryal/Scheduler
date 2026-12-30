import { DAYS, todayIndex, type Slot } from "@/lib/types";

interface Opts {
  names: Record<string, string>;
  /** what to show as the second line of each period */
  show: "teacher" | "class" | "both";
}

const classLabel = (s: Slot) => `Sem ${s.semester} · Sec ${s.section}`;

function meta(s: Slot, { names, show }: Opts) {
  const t = names[s.teacher] ?? s.teacher;
  if (!s.teacher) return "";// demo periods carry the initials in the subject
  if (show === "teacher") return `${t} · Room ${s.room}`;
  if (show === "class") return `${classLabel(s)} · Room ${s.room}`;
  return `${classLabel(s)} · ${t} · Room ${s.room}`;
}

export function TodayList({ slots, ...opts }: { slots: Slot[] } & Opts) {
  const ti = todayIndex();
  const today = slots.filter((s) => s.day === ti);
  if (ti < 0) return <p className="empty">No classes today. Enjoy the day off.</p>;
  if (!today.length) return <p className="empty">Nothing scheduled for today.</p>;
  return (
    <div className="today">
      {today.map((s) => (
        <div className="today-item" key={s.id}>
          <span className="t num">{s.start} – {s.end}</span>
          <span>{s.subject}</span>
          <span className="m">{meta(s, opts)}</span>
        </div>
      ))}
    </div>
  );
}

export function WeekGrid({ slots, ...opts }: { slots: Slot[] } & Opts) {
  const ti = todayIndex();
  return (
    <div className="week">
      {DAYS.map((d, i) => {
        const list = slots.filter((s) => s.day === i);
        return (
          <section key={d} className={`day${i === ti ? " is-today" : ""}`} aria-label={d}>
            <h3>{d}</h3>
            {list.length === 0 && <div className="none">No classes</div>}
            {list.map((s) => (
              <article className="slot" key={s.id}>
                <div className="time num">{s.start} – {s.end}</div>
                <div className="subj">{s.subject}</div>
                <div className="meta">{meta(s, opts)}</div>
              </article>
            ))}
          </section>
        );
      })}
    </div>
  );
}
