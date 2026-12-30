import type { GetServerSideProps } from "next";
import { classesFor, getSheet, noticesFor, startRows } from "./academics";
import { publicUser, userFromRequest } from "./auth";
import type { ClassKey, Sheet, SheetType } from "./sheet";
import type { PublicUser } from "./types";

export interface SheetProps { user: PublicUser; classes: ClassKey[]; index: number; sheet: Sheet | null; notices: string[] }

export const sheetProps = (type: SheetType): GetServerSideProps<SheetProps> => async (ctx) => {
  const user = await userFromRequest(ctx.req);
  if (!user) return { redirect: { destination: "/login", permanent: false } };
  const classes = await classesFor(user);
  const index = classes[Number(ctx.query.c)] ? Number(ctx.query.c) : 0;
  const c = classes[index];
  let sheet = c ? await getSheet(c, type) : null;
  if (c && !sheet && user.role === "teacher") sheet = { rows: await startRows(c), dates: {}, by: {}, hidden: [] };
  const notices = user.role === "student" && type === "marks" ? await noticesFor(user) : [];
  return { props: { user: publicUser(user), classes, index, sheet, notices } };
};
