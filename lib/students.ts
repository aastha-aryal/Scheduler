import data from "./students.json";

const semesters: Record<string, number> = data.semesters;

/** Students from the college name list. Section A is roll numbers 001-048, the rest are section B. */
export const listedStudents = (department: string, semester: number, section: string) =>
  department !== "Computer Engineering" ? [] : data.students.filter((s) =>
    semesters[s.batch] === semester && (Number(s.roll.slice(-3)) <= 48 ? "A" : "B") === section);
