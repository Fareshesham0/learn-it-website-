"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function recordShortcutAttemptAction(input: {
  shortcutId: string;
  correct: boolean;
}): Promise<{
  ok: boolean;
  mastered?: boolean;
  correctCount?: number;
  attempts?: number;
  xpAwarded?: number;
  badgeAwarded?: string | null;
}> {
  if (!input.shortcutId) return { ok: false };

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false };

    const { data: existing } = await supabase
      .from("user_shortcut_progress")
      .select("correct_count, attempts, mastered")
      .eq("user_id", user.id)
      .eq("shortcut_id", input.shortcutId)
      .maybeSingle();

    const wasMastered = Boolean(existing?.mastered);
    const correctCount = (existing?.correct_count ?? 0) + (input.correct ? 1 : 0);
    const attempts = (existing?.attempts ?? 0) + 1;
    const mastered = correctCount >= 2;

    const { error } = await supabase
      .from("user_shortcut_progress")
      .upsert(
        {
          user_id: user.id,
          shortcut_id: input.shortcutId,
          correct_count: correctCount,
          attempts,
          mastered,
          last_practiced_at: new Date().toISOString(),
        },
        { onConflict: "user_id,shortcut_id" },
      );

    if (error) return { ok: false };

    let xpAwarded = 0;
    let badgeAwarded: string | null = null;

    if (mastered && !wasMastered) {
      const { count } = await supabase
        .from("user_shortcut_progress")
        .select("shortcut_id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("mastered", true);

      const { data: rpcData } = await supabase.rpc("award_activity_xp", {
        p_event_type: "shortcut_mastered",
        p_event_key: `shortcut:${input.shortcutId}`,
        p_badge_slug: (count ?? 0) >= 5 ? "shortcut-sprinter" : undefined,
      });

      const row = Array.isArray(rpcData) ? rpcData[0] : null;
      if (row?.awarded) xpAwarded = Number(row.xp_amount ?? 0);
      if (row?.badge_awarded) badgeAwarded = row.badge_awarded;
      revalidatePath("/profile");
    }

    revalidatePath("/shortcuts");
    return { ok: true, mastered, correctCount, attempts, xpAwarded, badgeAwarded };
  } catch {
    return { ok: false };
  }
}
