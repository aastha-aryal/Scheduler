import type { GetServerSideProps } from "next";
import { userFromRequest } from "@/lib/auth";
import { homeFor } from "@/lib/types";

// "/" just sends people to their dashboard, or to the login page.
export const getServerSideProps: GetServerSideProps = async ({ req }) => {
  const user = await userFromRequest(req);
  return { redirect: { destination: user ? homeFor(user.role) : "/login", permanent: false } };
};

export default function Home() {
  return null;
}
