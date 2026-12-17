import type { GetServerSideProps } from "next";
import { Layout } from "@/components/Layout";
import { ScheduleManager } from "@/components/ScheduleManager";
import { guardPage, publicUser } from "@/lib/auth";
import type { PublicUser } from "@/lib/types";

export const getServerSideProps: GetServerSideProps<{ user: PublicUser }> = async (ctx) => {
  const g = await guardPage(ctx, "admin");
  if ("redirect" in g) return g;
  return { props: { user: publicUser(g.user) } };
};

export default function AdminSchedule({ user }: { user: PublicUser }) {
  return (
    <Layout user={user}>
      <div className="page-head">
        <div>
          <h1>Create &amp; reschedule</h1>
          <p>Clashes in teacher, room or class are blocked automatically.</p>
        </div>
      </div>
      <ScheduleManager />
    </Layout>
  );
}
