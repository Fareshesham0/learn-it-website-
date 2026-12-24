import "server-only";

import { createHash } from "node:crypto";
import { getCurrentUser } from "@/lib/supabase/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const GUEST_DAILY_LIMIT = 15;
const MEMBER_DAILY_LIMIT = 40;
const DEFAULT_SITE_DAILY_LIMIT = 300;
const BURST_LIMIT = 12;
const BURST_WINDOW_MS = 60_000;

/** Counters held by this server instance only; the database holds the shared ones. */
const counters = new Map<string, { count: number; resetsAt: number }>();

function takeLocal(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (counters.size > 5000) {
    for (const [k, v] of counters) if (v.resetsAt <= now) counters.delete(k);
  }
  const entry = counters.get(key);
  if (!entry || entry.resetsAt <= now) {
    counters.set(key, { count: 1, resetsAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

function visitorHash(request: Request): string {
  // Vercel sets x-real-ip itself, so a visitor can't fake it.
  const ip = request.headers.get("x-real-ip") ?? "unknown";
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 40);
}

function siteDailyLimit(): number {
  const raw = process.env.AI_DAILY_SITE_LIMIT?.trim();
  const n = Number(raw);
  return raw && Number.isInteger(n) && n >= 0 ? n : DEFAULT_SITE_DAILY_LIMIT;
}

/** Stops one visitor sending messages faster than a person can read the answers. */
export function allowBurst(request: Request): boolean {
  return takeLocal(`burst:${visitorHash(request)}`, BURST_LIMIT, BURST_WINDOW_MS);
}

/** Whether this message may use the paid AI model. When false, the free built-in answers are used. */
export async function takePaidAiRequest(request: Request): Promise<boolean> {
  const user = await getCurrentUser();
  const bucket = user ? `user:${user.id}` : `ip:${visitorHash(request)}`;
  const visitorLimit = user ? MEMBER_DAILY_LIMIT : GUEST_DAILY_LIMIT;
  const siteLimit = siteDailyLimit();
  if (siteLimit === 0) return false;

  const admin = createSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin.rpc("consume_ai_quota", {
      p_bucket: bucket,
      p_visitor_limit: visitorLimit,
      p_site_limit: siteLimit,
    });
    if (!error) return data === true;
    console.error("AI quota check failed, using this server's own counters:", error.message);
  }
  // Weaker: each server instance counts separately and forgets on restart.
  const day = 86_400_000;
  return takeLocal(bucket, visitorLimit, day) && takeLocal("site", siteLimit, day);
}
