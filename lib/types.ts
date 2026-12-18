export type Role = "student" | "teacher" | "admin";
export interface PublicUser { id: string; username: string; name: string; role: Role; department: string; year?: number; semester?: number; section?: string; }
export interface User extends PublicUser { passwordHash: string; }
export interface Slot { id: string; department: string; semester: number; section: string; day: number; start: string; end: string; subject: string; teacher: string; room: string; }

// Edit these to match your college.
export const DEPARTMENTS = ["Computer Engineering", "Civil Engineering", "Electronics Engineering", "Electrical Engineering", "Architecture"];
export const SECTIONS = ["A", "B"];
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export const homeFor = (role: Role) => `/${role}dash`;

/** 0 = Sunday ... 5 = Friday, -1 = Saturday, in Nepal time. */
export const todayIndex = () =>
  DAYS.indexOf(new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Asia/Kathmandu" }).format(new Date()));
