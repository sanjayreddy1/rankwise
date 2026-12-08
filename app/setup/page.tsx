import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { SetupForm } from "@/components/SetupForm";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const session = await auth();
  if (!session) redirect("/auth/signin");

  return (
    <main
      className="page-enter max-content"
      style={{
        paddingTop: 40,
        paddingBottom: 60,
      }}
    >
      <SetupForm />
    </main>
  );
}
