import { env } from "@/server/env";
import { safeEqual } from "@/server/auth/crypto";
import { drawDueGroups, sendDueReminders } from "@/server/groups/commands";

/**
 * Scheduled job: draws groups whose deadline passed and sends 24h reminders.
 * Call every 5–15 minutes with `Authorization: Bearer $CRON_SECRET`
 * (Vercel Cron, GitHub Actions, cron-job.org, …). Pages also draw lazily, so a
 * missed run only delays the reminder emails.
 */
export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!env.CRON_SECRET || !safeEqual(token, env.CRON_SECRET)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [drawn, reminded] = [await drawDueGroups(), await sendDueReminders()];
  return Response.json({ drawn, reminded });
}
