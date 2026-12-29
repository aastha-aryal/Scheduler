import { useRouter } from "next/router";
import type { ClassKey } from "@/lib/academics";

export const classLabel = (c: ClassKey) => `${c.subject}, Semester ${c.semester}, Section ${c.section}`;

export function ClassPicker({ classes, index }: { classes: ClassKey[]; index: number }) {
  const router = useRouter();
  return (
    <div className="field" style={{ maxWidth: 520 }}>
      <label htmlFor="cls">Class and subject</label>
      <select id="cls" className="input" value={index}
        onChange={(e) => router.push({ pathname: router.pathname, query: { c: e.target.value } })}>
        {classes.map((c, i) => <option key={i} value={i}>{classLabel(c)}</option>)}
      </select>
    </div>
  );
}
