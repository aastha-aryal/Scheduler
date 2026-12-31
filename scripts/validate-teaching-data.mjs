import fs from "node:fs";

const read = (file) =>
  JSON.parse(fs.readFileSync(`lib/${file}`, "utf8"));

const faculty = read("teacher.json").teachers;
const teaching = read("teaching.json").assignments;
const routine = read("routine.json").slots;

const teacherIds = new Set(faculty.map((t) => t.id));

if (teacherIds.size !== faculty.length) {
  throw new Error("Duplicate teacher IDs found!");
}

for (const teacher of faculty) {
  if (!teacher.id || !teacher.name) {
    throw new Error("Teacher ID or name is missing.");
  }

  if (!["full-time", "part-time"].includes(teacher.employmentType)) {
    throw new Error(`Invalid employment type: ${teacher.name}`);
  }
}

for (const assignment of teaching) {
  for (const teacher of assignment.teachers) {
    if (!teacherIds.has(teacher.teacherId)) {
      throw new Error(
        `Unknown teacher ${teacher.teacherId} in ${assignment.subject}`
      );
    }
  }
}

for (const slot of routine) {
  if (slot.length !== 8) {
    throw new Error("Invalid routine slot structure.");
  }
}

console.log("Faculty records:", faculty.length);
console.log("Subject assignments:", teaching.length);
console.log("Routine slots:", routine.length);
console.log("All structural checks passed!");
