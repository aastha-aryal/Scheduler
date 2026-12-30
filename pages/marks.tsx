import { SheetPage } from "@/components/SheetPage";
import { sheetProps, type SheetProps } from "@/lib/sheet-props";

export const getServerSideProps = sheetProps("marks");
export default function Marks(p: SheetProps) { return <SheetPage type="marks" {...p} />; }