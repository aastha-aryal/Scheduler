import type { GetServerSideProps } from "next";
import { RoutineSheet } from "@/components/RoutineSheet";
import { routineFor } from "@/lib/routine";
import { Layout } from "@/components/Layout";
import { WeekGrid } from "@/components/RoutineViews";
import { guardPage, publicUser } from "@/lib/auth";
import { nameMap } from "@/lib/db";
import { todayIndex, type PublicUser, type Slot } from "@/lib/types";

interface Props {
  user: PublicUser;
  slots: Slot[];
  demo: boolean;
  names: Record<string, string>;
  today: number;
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const g = await guardPage(ctx, "teacher");
  if ("redirect" in g) return g;
  return {
    props: {
      user: publicUser(g.user),
      ...(await routineFor(g.user)),
      names: await nameMap(),
      today: todayIndex(),
    },
  };
};

export default function TeacherDash({ user, slots, demo, names }: Props) {
  return (
    <Layout user={user}>
      <div className="page-head">
        <div>
          <h1>Hello, {user.name.split(" ")[0]}</h1>
          <p>{slots.filter((s) => s.subject !== "Break").length} periods a week · {user.department}</p>
        </div>
      </div>

      <RoutineSheet slots={slots} names={names} demo={demo} department={user.department} />

      <h2 style={{ marginBottom: 12, fontSize: "1.05rem" }}>This week</h2>
      <WeekGrid slots={slots.filter((s) => s.subject !== "Break")} names={names} show="class" />
    </Layout>
  );
}
