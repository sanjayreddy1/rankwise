import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

import { PracticeForm } from "@/components/PracticeForm";

export const dynamic = "force-dynamic";

/** Practice mode: user pastes a JD + resume → interview starts. */
export default async function PracticePage() {
  const appSession = await getSession();
  if (!appSession) redirect("/auth/signin");
  return <PracticeForm />;
}
