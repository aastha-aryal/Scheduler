import { MONTHS_EN } from "./nepali";

export interface ClassKey { department: string; semester: number; section: string; subject: string }
export type SheetType = "marks" | "attendance";
export interface Row { roll: string; name: string; values: Record<string, string> }
export interface Sheet { rows: Row[]; dates: Record<string, string>; by: Record<string, string>; hidden: string[] }
export const EXAMS = [["adt1", "ADT1"], ["adt2", "ADT2"], ["final", "Assessment"]];
export const columns = (t: SheetType) => (t === "marks" ? EXAMS : MONTHS_EN.map((m, i) => [String(i), m]));
