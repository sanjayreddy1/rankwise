import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";
import { AdminDashboard } from "@/components/AdminDashboard";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

/** Admin dashboard — only admins may view and manage (security.md). */
export default async function AdminPage() {
  const appSession = await getSession();
  if (!appSession) redirect("/auth/signin");
  if (appSession.user.role !== "admin") redirect("/dashboard");

  const [interviews, users] = await Promise.all([
    prisma.interview.findMany({
      where: { userId: appSession.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        jd: true,
        code: true,
        status: true,
        createdAt: true,
        candidates: true,
      },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isVerified: true,
        createdAt: true,
        _count: {
          select: {
            sessions: true,
            interviews: true,
          },
        },
      },
    }),
  ]);

  const interviewRows = interviews.map((row) => ({
    ...row,
    candidates: Array.isArray(row.candidates) ? row.candidates : [],
    atsPassed: ((row.candidates ?? []) as Array<{ atsPass?: boolean }>).filter(
      (c) => c.atsPass,
    ).length,
  }));

  const userRows = users.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    isVerified: u.isVerified,
    createdAt: u.createdAt,
    sessionsCount: u._count.sessions,
    interviewsCount: u._count.interviews,
  }));

  return (
    <AdminDashboard
      interviews={interviewRows}
      initialUsers={userRows}
      currentAdminId={appSession.user.id}
    />
  );
}
