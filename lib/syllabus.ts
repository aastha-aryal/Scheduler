import { EXTRA_ROWS,PDFS, PLANS } from "./syllabus-more";
export { SOURCES } from "./syllabus-more";

const BASE = "https://portal.tu.edu.np/downloads/";

const parse = (rows: string[]) =>
  rows.map((r) => {
    const [code, title, credits, hours, marks, pdf] = r.split("|");
    return { code, title, credits: Number(credits), hours, marks: Number(marks), pdf: pdf ? `${BASE}${pdf}.pdf` : undefined };
  });
export type Subject = ReturnType<typeof parse>[number];

const COMPUTER = [
  [ // Semester 1
    "ENSH 101|Engineering Mathematics I|3|3-2-0|100|2025_10_06_14_20_14",
    "ENCT 101|Computer Programming|3|3-1-3|150|2025_10_06_14_17_14",
    "ENME 101|Engineering Drawing|2|2-0-4|100|2025_10_06_14_19_09",
    "ENEX 101|Fundamental of Electrical and Electronics Engineering|3|3-1-3|150|2025_10_06_14_18_38",
    "ENSH 102|Engineering Physics|4|4-1-2|125|2025_10_06_14_20_28",
    "ENME 106|Engineering Workshop|1|1-0-3|50|2025_10_06_14_20_00",
  ],
  [ // Semester 2
    "ENSH 151|Engineering Mathematics II|3|3-2-0|100|2025_10_09_09_01_04",
    "ENCT 151|Object Oriented Programming|3|3-1-3|150|2025_10_09_08_55_17",
    "ENEX 152|Digital Logic|3|3-1-3|150|2025_10_09_08_58_19",
    "ENEX 151|Electronic Device and Circuits|3|3-1-3|150|2025_10_09_08_57_54",
    "ENSH 153|Engineering Chemistry|3|3-1-3|125|2025_10_09_09_01_32",
    "ENEE 154|Electrical Circuits and Machines|4|4-1-1.5|125|2025_10_09_08_57_36",
  ],
  [ // Semester 3
    "ENSH 201|Engineering Mathematics III|3|3-2-0|100|2025_10_09_19_08_56",
    "ENSH 204|Communication English|3|3-0-1|125|2025_10_09_19_09_42",
    "ENCT 201|Computer Graphics and Visualization|3|3-1-3|150|2025_10_09_19_14_38",
    "ENCT 202|Foundation of Data Science|3|3-1-3|150|2025_10_09_19_14_50",
    "ENCT 203|Theory of Computation|3|3-1-0|100|2025_10_09_19_15_02",
    "ENEX 201|Microprocessors|3|3-1-3|150|2025_10_09_19_16_55",
  ],
  [ // Semester 4
    "ENSH 252|Numerical Methods|3|3-1-3|150|2025_10_09_19_10_10",
    "ENEX 252|Instrumentation|4|4-1-1.5|125|2025_10_09_19_16_01",
    "ENEX 254|Electromagnetics|3|3-1-1.5|125|2025_10_09_19_16_31",
    "ENCT 252|Data Structure and Algorithm|3|3-1-3|150|2025_10_09_19_15_28",
    "ENCT 253|Data Communication|3|3-1-1.5|125|2025_10_09_19_15_39",
    "ENCT 254|Operating System|3|3-1-1.5|125|2025_10_09_19_15_50",
  ],
  [ // Semester 5
    "ENSH 304|Probability and Statistics|3|3-1-0|100|2025_11_10_10_47_06",
    "ENCT 301|Database Management System|3|3-1-3|150|2025_11_12_13_08_34",
    "ENCT 302|Web Application Programming|3|3-1-3|150|2025_11_12_13_08_52",
    "ENCT 303|Computer Organization and Architecture|3|3-1-1.5|125|2025_11_12_13_09_05",
    "ENCT 304|Computer Networks|3|3-1-3|150|2025_11_12_13_09_18",
    "ENCT 325-344|Elective I|3|3-2-1|125|2025_11_28_11_03_26",
  ],
  [ // Semester 6
    "ENCE 356|Engineering Economics|3|3-1-0|100|ENCE356ENGINEERINGECONOMICS_2026_04_21_12_32_29",
    "ENCT 351|Artificial Intelligence|3|3-1-3|150|ENCT351ARTIFICIALINTELLIGEN_2026_04_25_10_00_45",
    "ENCT 352|Software Engineering|3|3-1-1.5|125|ENCT352SOFTWAREENGINEERING_2026_04_25_10_01_01",
    "ENCT 353|Simulation and Modeling|3|3-1-1.5|125|ENCT353SIMULATIONANDMODELI_2026_04_25_10_01_20",
    "ENCT 354|Minor Project|1|0-0-0|50|ENCT354MINORPROJECT_2026_04_25_10_01_39",
    "ENCT 385-399|Elective II|3|3-2-1|125|ENCT385-399ElectiveII_2026_04_25_10_02_52",
  ],
  [ // Semester 7
    "ENEX 416|Digital Signal Analysis and Processing|4|4-1-1.5|125|ENEX416DIGITALSIGNALANALYS_2026_12_03_14_38_29",
    "ENCT 411|Distributed and Cloud Computing|3|3-1-1.5|125|ENCT411DISTRIBUTEDANDCLOUD_2026_11_12_17_37_39",
    "ENCT 412|ICT Project Management|3|3-1-0|100|ENCT412ICTPROJECTMANAGEMEN_2026_11_12_17_37_47",
    "ENEX 417|Energy, Environment and Social Engineering|3|3-0-0|100|ENEX417ENERGYENVIRONMENTAN_2026_11_12_17_40_11",
    "ENCT 435-444|Elective III|3|3-2-1|125|ENCT435-444ElectiveIII_2026_12_07_11_54_32",
    "ENCT 413|Project I|2|0-0-0|50|ENCT413ProjectI_2026_11_12_17_39_34",
  ],
  [ // Semester 8
    "ENCT 463|Network and Cyber Security|3|3-1-1.5|125|ENCT463NetworkandCyberSec_2026_11_12_17_39_55",
    "ENCT 465-474|Elective IV|3|3-2-1|125|ENCT465-474ElectiveIV_2026_11_07_11_59_08",
    "ENCT 462|Internship (8 weeks)|4|0-0-0|150|",
    "ENCT 461|Project II|4|0-0-0|150|ENCT461ProjectII_2026_11_12_17_39_47",
  ],
];

// Every subject by code. Computer's rows come first, so shared subjects keep their PDF links.
const pool = new Map<string, Subject>();
for (const sem of COMPUTER) for (const s of parse(sem)) pool.set(s.code, s);
for (const s of parse(EXTRA_ROWS))
  if (!pool.has(s.code)) pool.set(s.code, { ...s, pdf: PDFS[s.code] ? `${BASE}${PDFS[s.code]}.pdf` : undefined });

const plan = (sems: string[]) =>
  sems.map((line) => line.split(", ").map((c) => pool.get(c)).filter((s): s is Subject => !!s));

// The key must match the department name in lib/types.ts exactly.
export const SYLLABUS: Record<string, Subject[][]> = {
  "Computer Engineering": COMPUTER.map(parse),
  ...Object.fromEntries(Object.entries(PLANS).map(([dept, sems]) => [dept, plan(sems)])),
};