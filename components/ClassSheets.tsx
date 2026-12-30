import Link from "next/link";
import type { ClassKey } from "@/lib/sheet";
import { classLabel } from "./ClassPicker";

export function ClassSheets({ classes }: { classes: ClassKey[] }) {
  return (
    <section className="panel">
      <h2>My class sheets</h2>
      {!classes.length && <p className="empty">No classes are assigned to this account yet.</p>}
      {classes.map((c, i) => (
        <div className="today-item" key={classLabel(c)}>
          {classLabel(c)}{" "}
          <Link className="btn small" href={`/attendance?c=${i}`}>Attendance</Link>{" "}
          <Link className="btn ghost small" href={`/marks?c=${i}`}>Assessment marks</Link>
        </div>
      ))}
    </section>
  );
}
