"use server";

import { revalidatePath } from "next/cache";
import type { ActivityXpEventType } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AwardActivityXpResult = {
  ok: boolean;
  authenticated: boolean;
  awarded: boolean;
  xpAmount: number;
  badgeAwarded: string | null;
  message: string;
};

export async function awardActivityXpAction(input: {
  eventType: ActivityXpEventType;
  eventKey: string;
  badgeSlug?: string;
}): Promise<AwardActivityXpResult> {
  const cleanKey = input.eventKey?.trim() ?? "";
  if (cleanKey.length < 3 || cleanKey.length > 160) {
    return {
      ok: false,
      authenticated: false,
      awarded: false,
      xpAmount: 0,
      badgeAwarded: null,
      message: "Invalid activity key.",
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return {
        ok: true,
        authenticated: false,
        awarded: false,
        xpAmount: 0,
        badgeAwarded: null,
        message: "Sign in to save this XP and unlock badges on your profile!",
      };
    }

    const { data, error } = await supabase.rpc("award_activity_xp", {
      p_event_type: input.eventType,
      p_event_key: cleanKey,
      p_badge_slug: input.badgeSlug ?? undefined,
    });

    if (error) {
      return {
        ok: false,
        authenticated: true,
        awarded: false,
        xpAmount: 0,
        badgeAwarded: null,
        message: "Could not record XP right now.",
      };
    }

    const row = Array.isArray(data) ? data[0] : null;
    const awarded = Boolean(row?.awarded);
    const xpAmount = Number(row?.xp_amount ?? 0);
    const badgeAwarded = row?.badge_awarded ?? null;

    if (awarded || badgeAwarded) {
      revalidatePath("/profile");
      revalidatePath("/explore");
      revalidatePath("/shortcuts");
      revalidatePath("/build");
      revalidatePath("/fix");
    }

    const parts: string[] = [];
    if (awarded && xpAmount > 0) parts.push(`+${xpAmount} XP earned!`);
    if (badgeAwarded) parts.push(`Badge unlocked: ${badgeAwarded}`);

    return {
      ok: true,
      authenticated: true,
      awarded,
      xpAmount,
      badgeAwarded,
      message: parts.length > 0 ? parts.join(" · ") : "Completed again (XP already claimed for this challenge).",
    };
  } catch {
    return {
      ok: false,
      authenticated: false,
      awarded: false,
      xpAmount: 0,
      badgeAwarded: null,
      message: "Could not record XP right now.",
    };
  }
}
