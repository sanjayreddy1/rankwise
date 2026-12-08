import { notFound } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { findMeetingByCode } from "@/lib/db/meetings";
import { WebRtcMeetingRoom } from "@/components/WebRtcMeetingRoom";

export const dynamic = "force-dynamic";

export default async function MeetingRoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const session = await getSession();
  const meeting = await findMeetingByCode(code);

  if (!meeting) {
    return (
      <main
        className="page-enter max-content"
        style={{
          paddingTop: 80,
          paddingBottom: 80,
          textAlign: "center",
          maxWidth: 520,
        }}
      >
        <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
        <h1 style={{ fontSize: 26, margin: "0 0 10px" }}>Meeting Not Found</h1>
        <p className="muted" style={{ margin: "0 0 24px", fontSize: 14 }}>
          The meeting code <strong>{code}</strong> does not exist or has expired.
          Please verify the code or invite link.
        </p>
        <Link href="/meeting" className="btn btn-primary" style={{ textDecoration: "none" }}>
          Return to Meeting Lobby ➔
        </Link>
      </main>
    );
  }

  return (
    <WebRtcMeetingRoom
      meetingCode={meeting.code}
      meetingTitle={meeting.title}
      currentUser={session?.user ?? null}
    />
  );
}
