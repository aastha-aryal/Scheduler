import type { NextApiRequest, NextApiResponse } from "next";
import { apiUser } from "@/lib/auth";
import { addSlot, findConflict, getUserByUsername, listSlots, removeSlot, slotsForUser, updateSlot } from "@/lib/db";
import { SECTIONS } from "@/lib/types";

/**
 * GET    /api/routines                 everyone: only the routine their role may see
 * POST   /api/routines                 admin: create a period
 * PATCH  /api/routines?id=...          admin: reschedule a period
 * DELETE /api/routines?id=...          admin: remove a period
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = await apiUser(req, res);
  if (!user) return;

  if (req.method === "GET") {
    let slots = await slotsForUser(user);
    if (user.role === "admin") {
      const { semester, section } = req.query;
      if (semester) slots = slots.filter((s) => s.semester === Number(semester));
      if (section) slots = slots.filter((s) => s.section === section);
    }
    return res.json(slots);
  }

  if (user.role !== "admin") return res.status(403).json({ error: "Not allowed." });

  if (req.method === "POST") {
    const b = req.body ?? {};
    const slot = {
      department: user.department, // HODs can only schedule for their own department
      semester: Number(b.semester),
      section: String(b.section ?? ""),
      day: Number(b.day),
      start: String(b.start ?? ""),
      end: String(b.end ?? ""),
      subject: String(b.subject ?? "").trim(),
      teacher: String(b.teacher ?? ""),
      room: String(b.room ?? "").trim(),
    };
    const timeOk = /^\d{2}:\d{2}$/.test(slot.start) && /^\d{2}:\d{2}$/.test(slot.end) && slot.start < slot.end;
    if (
      !(slot.semester >= 1 && slot.semester <= 8) || !SECTIONS.includes(slot.section) ||
      !(slot.day >= 0 && slot.day <= 5) || !timeOk || !slot.subject || !slot.room
    )
      return res.status(400).json({ error: "Fill in every field and check the times." });

    const teacher = await getUserByUsername(slot.teacher);
    if (!teacher || teacher.role !== "teacher" || teacher.department !== user.department)
      return res.status(400).json({ error: "Choose a teacher from your department." });

    const clash = await findConflict(slot);
    if (clash) return res.status(409).json({ error: clash });
    return res.status(201).json(await addSlot(slot));
  }

  // PATCH and DELETE work on one existing period of the HOD's own department
  const id = String(req.query.id ?? "");
  const [existing] = await listSlots({ id, department: user.department });
  if (!existing) return res.status(404).json({ error: "Period not found." });

  if (req.method === "PATCH") {
    const b = req.body ?? {};
    const patch = {
      ...(b.day !== undefined && { day: Number(b.day) }),
      ...(b.start && { start: String(b.start) }),
      ...(b.end && { end: String(b.end) }),
      ...(b.room && { room: String(b.room) }),
      ...(b.subject && { subject: String(b.subject) }),
    };
    const { id: _id, ...rest } = existing;
    const next = { ...rest, ...patch };
    if (!(next.day >= 0 && next.day <= 5) || !/^\d{2}:\d{2}$/.test(next.start) || !/^\d{2}:\d{2}$/.test(next.end) || next.start >= next.end)
      return res.status(400).json({ error: "Check the day and times." });
    const clash = await findConflict(next, id);
    if (clash) return res.status(409).json({ error: clash });
    return res.json(await updateSlot(id, patch));
  }

  if (req.method === "DELETE") {
    await removeSlot(id);
    return res.json({ ok: true });
  }

  res.status(405).json({ error: "Method not allowed." });
}
