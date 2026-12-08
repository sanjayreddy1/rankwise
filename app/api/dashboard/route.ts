import { requireSession } from "@/lib/auth";
import { getDashboardData } from "@/lib/db/analytics";
import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";

export const dynamic = "force-dynamic";

/** GET /api/dashboard — score trends, topic accuracy, filler trend, weak areas. */
export async function GET(): Promise<Response> {
  try {
    const appSession = await requireSession();
    const data = await getDashboardData(appSession.user.id);
    return respondWithJson(data);
  } catch (err) {
    return respondWithError(err);
  }
}
