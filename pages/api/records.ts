import type { NextApiRequest, NextApiResponse } from "next";
import { apiUser } from "@/lib/auth";
import { removeAssessment, roster, saveAssessment, saveAttendance, teaches } from "../../lib/academics";
import { todayISO } from "../../lib/nepali";

/** POST: save marks or attendance. DELETE: remove an assessment. Teachers of that class and subject only. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = await apiUser(req, res, "teacher");
  if (!user) return;
  const fail = (error: string, status = 400) => res.status(status).json({ error });
  const b = req.body ?? {};
  const c = { department: String(b.department), semester: Number(b.semester) || 0, section: String(b.section), subject: String(b.subject) };
  if (!(await teaches(user, c))) return fail("You don't teach this subject to this class.", 403);

  if (req.method === "DELETE") {
    await removeAssessment(c, Number(b.id) || 0);
    return res.json({ ok: true });
  }
  if (req.method !== "POST") return fail("Method not allowed.", 405);
  const ids = new Set((await roster(c)).map((s) => String(s.id)));
  const entries = Object.entries((b.values ?? {}) as Record<string, unknown>);
  if (entries.some(([id]) => !ids.has(id))) return fail("A student in the list isn't in this class.");

  if (b.type === "attendance") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.day) || Number.isNaN(Date.parse(b.day)) || b.day > todayISO())
      return fail("Choose today or an earlier date.");
    if (entries.some(([, v]) => typeof v !== "boolean")) return fail("Invalid attendance.");
    await saveAttendance(c, b.day, b.values);
  } else {
    const title = String(b.title ?? "").trim(), full = Number(b.full);
    if (!title || !["assessment", "internal"].includes(b.kind) || !(full > 0 && full <= 1000))
      return fail("Enter a title and full marks.");
    if (entries.some(([, v]) => v !== null && !(typeof v === "number" && v >= 0 && v <= full)))
      return fail(`Marks must be between 0 and ${full}.`);
    await saveAssessment(c, title, b.kind, full, b.values);
  }
  res.json({ ok: true });
}
