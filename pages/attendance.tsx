import { SheetPage } from "@/components/SheetPage";
import { sheetProps, type SheetProps } from "@/lib/sheet-props";

export const getServerSideProps = sheetProps("attendance");
export default function Attendance(p: SheetProps) { return <SheetPage type="attendance" {...p} />; }
