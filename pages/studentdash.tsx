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
  const g = await guardPage(ctx, "student");
  if ("redirect" in g && g.redirect) return { redirect: g.redirect };
  if (!("user" in g) || !g.user) return { redirect: { destination: "/", permanent: false } };
  return {
    props: {
      user: publicUser(g.user),
      slots: await slotsForUser(g.user), // only this student's department, semester and section
      names: await nameMap(),
      today: todayIndex(),
    },
  };
};

export default function StudentDash({ user, slots, names, today }: Props) {
  return (
    <Layout user={user}>
      <div className="page-head">
        <div>
          <h1>Hello, {user.name.split(" ")[0]}</h1>
          <p>Year {user.year} · Semester {user.semester} · Section {user.section} · {user.department}</p>
        </div>
      </div>

      <section className="panel">
        <h2>Today</h2>
        <TodayList slots={slots} names={names} show="teacher" />
      </section>

      <h2 style={{ marginBottom: 12, fontSize: "1.05rem" }}>This week</h2>
      <WeekGrid slots={slots} names={names} show="teacher" />
    </Layout>
  );
}
