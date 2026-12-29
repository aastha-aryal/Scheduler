import type { GetServerSideProps } from "next";
import { useState } from "react";
import { Layout } from "@/components/Layout";
import { publicUser, userFromRequest } from "@/lib/auth";
import { bsMonth, LAST_MONTH, MONTHS, MONTHS_EN, nepaliDigits, toBS, todayISO } from "../lib/nepali";
import type { PublicUser } from "@/lib/types";

export const getServerSideProps: GetServerSideProps<{ user: PublicUser; today: string }> = async (ctx) => {
  const user = await userFromRequest(ctx.req);
  if (!user) return { redirect: { destination: "/login", permanent: false } };
  return { props: { user: publicUser(user), today: todayISO() } };
};

const WEEK = ["आइत", "सोम", "मंगल", "बुध", "बिहि", "शुक्र", "शनि"];
const isOff = (weekday: number) => weekday === 0 || weekday === 6; // Sunday and Saturday
const ad = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });

export default function Calendar({ user, today }: { user: PublicUser; today: string }) {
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
            <h2>{MONTHS[month]} {nepaliDigits(year)}</h2>
            <div>{MONTHS_EN[month]} {year} BS, {span[0]} to {span[1]}</div>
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
                className={`cal-day${isOff(d.getUTCDay()) ? " off" : ""}${iso === today ? " today" : ""}`}>
                {nepaliDigits(i + 1)}
                <small>{d.getUTCDate()}</small>
              </button>
            );
          })}
        </div>
        <div className="cal-foot">
          {chosen ? (
            <><b>{days.indexOf(chosen) + 1} {MONTHS_EN[month]} {year}</b>, {ad(chosen, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.{" "}
              {isOff(chosen.getUTCDay()) ? "Weekend holiday." : "Working day."}</>
          ) : "Select a date to see its details. Saturdays and Sundays are holidays."}
        </div>
      </div>
    </Layout>
  );
}
