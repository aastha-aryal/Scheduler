import type { GetServerSideProps } from "next";
import { useState } from "react";
import { RoutineSheet } from "@/components/RoutineSheet";
import { nameMap } from "@/lib/db";
import { routineFor } from "@/lib/routine";
import { EVENTS } from "@/lib/routine-data";
import type { Slot } from "@/lib/types";
import { Layout } from "@/components/Layout";
import { publicUser, userFromRequest } from "@/lib/auth";
import { bsMonth, LAST_MONTH, MONTHS_EN, toBS, todayISO } from "@/lib/nepali";
import type { PublicUser } from "@/lib/types";

interface Props { user: PublicUser; today: string; slots: Slot[]; demo: boolean; names: Record<string, string> }

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const user = await userFromRequest(ctx.req);
  if (!user) return { redirect: { destination: "/login", permanent: false } };
  return { props: { user: publicUser(user), today: todayISO(), names: await nameMap(), ...(await routineFor(user)) } };
};

const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const isOff = (weekday: number) => weekday === 0 || weekday === 6; // Sunday and Saturday
const ad = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });

export default function Calendar({ user, today, slots, demo, names }: Props) {
  const current = toBS(today)?.index ?? 0;
  const [index, setIndex] = useState(current);
  const [picked, setPicked] = useState(today);
  const { year, month, days } = bsMonth(index);
  const chosen = days.find((d) => d.toISOString().startsWith(picked));
  const span = [days[0], days[days.length - 1]].map((d) => ad(d, { month: "short", year: "numeric" }));

  return (
    <Layout user={user}>
      <div className="page-head">
        <h1>Calendar</h1>
        <button className="btn ghost small" onClick={() => { setIndex(current); setPicked(today); }}>Go to today</button>
      </div>
      <div className="cal">
        <div className="cal-head">
          <button className="btn small" aria-label="Previous month" disabled={index === 0} onClick={() => setIndex(index - 1)}>‹</button>
          <div>
            <h2>{MONTHS_EN[month]} {year}</h2>
            <div>{span[0]} to {span[1]}</div>
          </div>
          <button className="btn small" aria-label="Next month" disabled={index === LAST_MONTH} onClick={() => setIndex(index + 1)}>›</button>
        </div>
        <div className="cal-grid">
          {WEEK.map((w, i) => <div key={w} className={`cal-dow${isOff(i) ? " off" : ""}`}>{w}</div>)}
          {Array.from({ length: days[0].getUTCDay() }, (_, i) => <span key={i} />)}
          {days.map((d, i) => {
            const iso = d.toISOString().slice(0, 10);
            return (
              <button key={iso} onClick={() => setPicked(iso)} aria-pressed={iso === picked}
                aria-label={`${i + 1} ${MONTHS_EN[month]}${isOff(d.getUTCDay()) ? ", holiday" : ""}`}
                title={EVENTS[`${month + 1}-${i + 1}`]?.name}
                className={`cal-day${EVENTS[`${month + 1}-${i + 1}`]?.holiday ? " hol" : ""}${isOff(d.getUTCDay()) ? " off" : ""}${iso === today ? " today" : ""}`}>
                {i + 1}
                {EVENTS[`${month + 1}-${i + 1}`] && <i />}
                <small>{d.getUTCDate()}</small>
              </button>
            );
          })}
        </div>
        <div className="cal-foot">
          {chosen ? (
            <><b>{days.indexOf(chosen) + 1} {MONTHS_EN[month]} {year}</b>, {ad(chosen, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.{" "}
              {EVENTS[`${month + 1}-${days.indexOf(chosen) + 1}`]?.name ?? (isOff(chosen.getUTCDay()) ? "Weekend holiday." : "Working day.")}</>
          ) : "Select a date to see its details. Saturdays and Sundays are holidays."}
        </div>
      </div>
      {chosen && <div style={{ marginTop: 24 }}>
        {EVENTS[`${month + 1}-${days.indexOf(chosen) + 1}`]?.holiday ? <p className="empty">Holiday, no classes.</p>
          : <RoutineSheet slots={slots} names={names} demo={demo} department={user.department} only={chosen.getUTCDay()} />}
      </div>}
    </Layout>
  );
}
