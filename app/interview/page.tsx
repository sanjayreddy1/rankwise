import { redirect } from "next/navigation";

import { AiInterview } from "@/components/AiInterview";

export const dynamic = "force-dynamic";

/** Interview page — loads the session state from ?sessionId=... */
export default async function InterviewPage({
  searchParams,
}: {
  searchParams: Promise<{ sessionId?: string }>;
}) {
  const { sessionId } = await searchParams;
  if (!sessionId) redirect("/setup");
  return <AiInterview sessionId={sessionId} />;
}
