import type { GetServerSideProps } from "next";
import { Layout } from "@/components/Layout";
import { TodayList, WeekGrid } from "@/components/RoutineViews";
import { guardPage, publicUser } from "@/lib/auth";
import { nameMap, slotsForUser } from "@/lib/db";
import { todayIndex, type PublicUser, type Slot } from "@/lib/types";

interface Props {
  user: PublicUser;
  slots: Slot[];
  names: Record<string, string>;
  today: number;
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const g = await guardPage(ctx, "teacher");
  if ("redirect" in g) return g;
  return {
    props: {
      user: publicUser(g.user),
      slots: await slotsForUser(g.user), // only the periods this teacher takes
      names: await nameMap(),
      today: todayIndex(),
    },
  };
};

export default function TeacherDash({ user, slots, names, today }: Props) {
  return (
    <Layout user={user}>
      <div className="page-head">
        <div>
          <h1>Hello, {user.name.split(" ")[0]}</h1>
          <p>{slots.length} periods a week · {user.department}</p>
        </div>
      </div>

      <section className="panel">
        <h2>Today</h2>
        <TodayList slots={slots} names={names} today={today} show="class" />
      </section>

      <h2 style={{ marginBottom: 12, fontSize: "1.05rem" }}>This week</h2>
      <WeekGrid slots={slots} names={names} today={today} show="class" />
    </Layout>
  );
}
