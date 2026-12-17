import { AuthForm } from "@/components/AuthForm";
import { guestOnly } from "@/lib/auth";

export const getServerSideProps = guestOnly;

export default function Page() {
  return <AuthForm mode="signup" />;
}
