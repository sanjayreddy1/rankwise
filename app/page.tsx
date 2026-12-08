import { redirect } from "next/navigation";

import { AppSession, auth } from "@/lib/auth";
import { Hero } from "@/components/Hero";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await auth();
  if (!session) return <Hero />;
  const appSession = session as unknown as AppSession;
  if (appSession.user.role === "admin") redirect("/admin");
  redirect("/dashboard");
}
