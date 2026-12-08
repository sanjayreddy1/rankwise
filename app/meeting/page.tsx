import { getSession } from "@/lib/auth";
import { MeetingLobby } from "@/components/MeetingLobby";
import { listHostMeetings } from "@/lib/db/meetings";

export const dynamic = "force-dynamic";

export default async function MeetingPortalPage() {
  const session = await getSession();
  const meetings = session?.user?.id ? await listHostMeetings(session.user.id) : [];

  return (
    <MeetingLobby
      currentUser={session?.user ?? null}
      initialMeetings={meetings.map((m) => ({
        id: m.id,
        title: m.title,
        code: m.code,
        status: m.status,
        inviteesCount: m.invitees.length,
        createdAt: m.createdAt.toISOString(),
      }))}
    />
  );
}
