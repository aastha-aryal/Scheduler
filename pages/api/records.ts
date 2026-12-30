import type { NextApiRequest, NextApiResponse } from "next";
import { classesFor, getSheet, saveSheet } from "@/lib/academics";
import { apiUser } from "@/lib/auth";
import { columns, type Sheet } from "@/lib/sheet";
import { todayISO } from "@/lib/nepali";

/** POST: save marks or attendance. DELETE: remove an assessment. Teachers of that class and subject only. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  const user = await apiUser(req, res, "teacher");
  if (!user) return;
  const fail = (error: string, status = 400) => res.status(status).json({ error });
  const b = req.body ?? {};
  const c = (await classesFor(user)).find((x) => x.department === b.department && x.semester === b.semester
    && x.section === b.section && x.subject === b.subject);
  if (!c) return fail("You don't teach this subject to this class.", 403);
  if ((b.type !== "marks" && b.type !== "attendance") || !Array.isArray(b.rows) || b.rows.length > 150) return fail("Invalid sheet.");

  const cols = columns(b.type);
  const text = (v: unknown) => String(v ?? "").trim().slice(0, 80);
  const data: Sheet = {
    rows: b.rows.map((r: Sheet["rows"][number]) => ({ roll: text(r?.roll), name: text(r?.name),
      values: Object.fromEntries(cols.map(([k]) => [k, text(r?.values?.[k])])) })),
    dates: {}, by: {},
    hidden: cols.map(([k]) => k).filter((k) => Array.isArray(b.hidden) && b.hidden.includes(k)),
  };
  const ok = b.type === "marks" ? /^(\d{1,3}(\.\d+)?|A)?$/i : /^(\d{1,3}(\.\d+)?%?)?$/;
  if (data.rows.some((r) => cols.some(([k]) => !ok.test(r.values[k]))))
    return fail(b.type === "marks" ? "Marks must be numbers, or A for absent." : "Attendance must be a number or a percentage.");

  if (b.type === "marks") {
    const old = await getSheet(c, "marks");
    const column = (s: Sheet | null, k: string) => JSON.stringify(s?.rows.map((r) => [r.roll, r.values[k]]));
    for (const [k, label] of cols) {
      if (!data.rows.some((r) => r.values[k])) continue;
      const day = String(b.dates?.[k] ?? "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) || day > todayISO()) return fail(`Choose the exam date for ${label}.`);
      data.dates[k] = day;
      data.by[k] = old?.by[k] && old.dates[k] === day && column(old, k) === column(data, k) ? old.by[k] : user.name;
    }
  }
  await saveSheet(c, b.type, data);
  res.json({ ok: true });
}
