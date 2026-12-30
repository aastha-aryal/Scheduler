import { listSlots } from "./db";
import { DEMO } from "./routine-data";
import type { User } from "./types";

/** Periods for the routine sheet. Falls back to the college demo until real periods are added. */
export async function routineFor(u: User) {
  const slots = await listSlots(u.role === "student" ? { department: u.department, semester: u.semester }
    : u.role === "teacher" ? { teacher: u.username } : { department: u.department });
  const demo = !slots.length && u.department === "Computer Engineering" && (u.role !== "student" || u.semester === 8);
  return { slots: demo ? DEMO : slots, demo };
}
