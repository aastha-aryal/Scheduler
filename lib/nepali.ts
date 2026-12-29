// Bikram Sambat conversion. Month lengths for 2080–2089 BS (from the nepali-date-converter package).
// Later years are projections: compare them with the official patro when it is published.
const FIRST = 2080;
const START = Date.UTC(2023, 3, 14); // 1 Baisakh 2080
const LENGTHS = [
  [31,32,31,32,31,30,30,30,29,29,30,30], [31,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30], [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,31,31,30,30,30,29,30,30,30], [31,32,31,32,30,31,30,30,29,30,30,30],
  [30,32,31,32,31,30,30,30,29,30,30,30], [31,31,32,31,31,31,30,30,29,30,30,30],
  [30,31,32,32,30,31,30,30,29,30,30,30], [30,32,31,32,31,30,30,30,29,30,30,30],
];
export const LAST_MONTH = LENGTHS.length * 12 - 1;
export const MONTHS = ["बैशाख","जेठ","असार","साउन","भदौ","असोज","कात्तिक","मंसिर","पुस","माघ","फागुन","चैत"];
export const MONTHS_EN = ["Baisakh","Jestha","Ashadh","Shrawan","Bhadra","Ashwin","Kartik","Mangsir","Poush","Magh","Falgun","Chaitra"];
export const nepaliDigits = (n: number) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]);

/** Today in Nepal as YYYY-MM-DD. */
export const todayISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu" }).format(new Date());

/** Month number `index` counted from Baisakh 2080, with the AD date of every day in it. */
export function bsMonth(index: number) {
  const year = FIRST + Math.floor(index / 12), month = index % 12;
  const before = LENGTHS.flat().slice(0, index).reduce((a, b) => a + b, 0);
  const days = Array.from({ length: LENGTHS[year - FIRST][month] }, (_, i) => new Date(START + (before + i) * 864e5));
  return { year, month, days };
}
export function toBS(iso: string) {
  for (let i = 0; i <= LAST_MONTH; i++) {
    const m = bsMonth(i);
    const d = m.days.findIndex((x) => x.toISOString().startsWith(iso));
    if (d >= 0) return { ...m, index: i, day: d + 1 };
  }
  return null;
}
export const bsLabel = (iso: string) => {
  const b = toBS(iso);
  return b ? `${b.day} ${MONTHS_EN[b.month]} ${b.year}` : iso;
};
