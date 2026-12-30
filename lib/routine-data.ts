import type { Slot } from "./types";

export const PERIODS = ["07:20-08:05","08:05-08:50","09:05-09:50","09:50-10:35","10:35-11:20","11:20-12:05",
  "12:05-12:50","12:50-13:35","13:35-14:20","14:20-15:05","15:05-15:50"].map((p) => p.split("-"));

// College demo routine, BCT IV/II: day (0 = Sunday), section, first period, last period, text.
const RAW = `1 A 1 2 Information System (KRJ);1 A 3 3 Test;1 A 4 5 Simulation & Modeling (RB);1 A 6 6 Break;1 A 7 9 Simulation & Modeling (Lab C) - RB+KB
1 B 1 2 Big Data (KN);1 B 3 3 Test;1 B 4 5 EPP (MSK)
3 A 1 2 Information System (KRJ);3 A 3 4 Internet & Intranet (KB)
3 B 1 2 Big Data (KN);3 B 3 4 Simulation & Modeling (RB);3 B 5 5 Break;3 B 6 7 Information System (MSK)
4 A 1 2 Big Data (KN);4 A 3 4 Simulation & Modeling (RB)
4 B 1 2 Internet & Intranet (KRJ);4 B 3 4 Information System (MSK);4 B 5 5 Break;4 B 6 8 Simulation & Modeling (Lab C) - RB+KB;4 B 6 8 Internet & Intranet (Lab E) - KRJ
5 A 1 2 Big Data (KN);5 A 3 3 Test;5 A 4 5 EPP (MSK);5 A 6 6 Break;5 A 7 8 Internet & Intranet (KB);5 A 9 11 Internet & Intranet (Lab E) - KB
5 B 1 2 Internet & Intranet (KRJ);5 B 3 3 Test;5 B 4 5 Simulation & Modeling (RB)
6 A 1 2 Multimedia (BCT Roll no. 1 to 80 only);6 B 1 2 Multimedia (BCT Roll no. 1 to 80 only);6 A 3 4 DWBI (BCT and BEI)/ Multimedia (BCT Roll no. 81 to 96 and BEI);6 B 3 4 DWBI (BCT and BEI)/ Multimedia (BCT Roll no. 81 to 96 and BEI)
0 A 3 4 DWBI (BCT and BEI);0 B 3 4 DWBI (BCT and BEI)`;

export const DEMO: Slot[] = RAW.split(/[;\n]/).map((line, i) => {
  const [day, section, from, to, ...text] = line.split(" ");
  return { id: `demo${i}`, department: "Computer Engineering", semester: 8, section, day: Number(day),
    start: PERIODS[Number(from) - 1][0], end: PERIODS[Number(to) - 1][1], subject: text.join(" "), teacher: "", room: "" };
});

// Fixed-date holidays only, keyed "month-day" in BS (1 = Baisakh). Add IOE calendar entries here.
export const EVENTS: Record<string, { name: string; holiday: boolean }> = Object.fromEntries(
  ([["1-1","Nepali New Year"],["1-11","Loktantra Diwas"],["2-15","Republic Day"],["6-3","Constitution Day"],
    ["10-1","Maghe Sankranti"],["10-16","Martyrs' Day"],["11-7","Democracy Day"]]).map(([d, name]) => [d, { name, holiday: true }]));
