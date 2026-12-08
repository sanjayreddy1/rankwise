import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";
import { Dashboard } from "@/components/Dashboard";
import { getDashboardData } from "@/lib/db/analytics";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const appSession = await getSession();
  if (!appSession) redirect("/auth/signin");
  if (appSession.user.role === "admin") redirect("/admin");

  const [data, interviews] = await Promise.all([
    getDashboardData(appSession.user.id),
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
  ]);
  const interviewsRows = interviews.map((i) => ({
    ...i,
    candidates: Array.isArray(i.candidates) ? i.candidates : [],
  }));
  return <Dashboard data={data} interviews={interviewsRows} />;
}
