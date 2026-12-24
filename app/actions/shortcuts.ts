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

type ShortcutProgress = { correct_count: number; attempts: number; mastered: boolean };

/** Adds practice done as a guest to the account. The input comes from browser storage, so it isn't trusted. */
export async function importGuestShortcutProgressAction(
  guestProgress: Record<string, ShortcutProgress>,
): Promise<{ ok: boolean; progress: Record<string, ShortcutProgress>; xpAwarded: number }> {
  const failed = { ok: false, progress: {}, xpAwarded: 0 };
  if (typeof guestProgress !== "object" || guestProgress === null) return failed;

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return failed;

    const [{ data: shortcuts }, { data: existingRows, error: readError }] = await Promise.all([
      supabase.from("shortcuts").select("id"),
      supabase.from("user_shortcut_progress").select("shortcut_id, correct_count, attempts, mastered").eq("user_id", user.id),
    ]);
    if (!shortcuts?.length || readError) return failed;
    const existing = new Map((existingRows ?? []).map((row) => [row.shortcut_id, row]));
    const count = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value > 0 ? Math.min(value, 10_000) : 0);

    const merged = shortcuts.flatMap(({ id }) => {
      const guest = guestProgress[id];
      if (typeof guest !== "object" || guest === null || count(guest.attempts) === 0) return [];
      const before = existing.get(id);
      // The larger count, not the sum, so a repeated import changes nothing
      const correct = Math.max(before?.correct_count ?? 0, Math.min(count(guest.correct_count), count(guest.attempts)));
      return [{
        user_id: user.id,
        shortcut_id: id,
        correct_count: correct,
        attempts: Math.max(before?.attempts ?? 0, count(guest.attempts)),
        mastered: Boolean(before?.mastered) || correct >= 2,
        last_practiced_at: new Date().toISOString(),
      }];
    });
    if (merged.length === 0) return { ok: true, progress: {}, xpAwarded: 0 };

    const { error } = await supabase.from("user_shortcut_progress").upsert(merged, { onConflict: "user_id,shortcut_id" });
    if (error) return failed;

    const newlyMastered = merged.filter((row) => row.mastered && !existing.get(row.shortcut_id)?.mastered);
    const masteredTotal = newlyMastered.length + [...existing.values()].filter((row) => row.mastered).length;
    const awards = await Promise.all(
      newlyMastered.map((row) =>
        supabase.rpc("award_activity_xp", {
          p_event_type: "shortcut_mastered",
          p_event_key: `shortcut:${row.shortcut_id}`,
          p_badge_slug: masteredTotal >= 5 ? "shortcut-sprinter" : undefined,
        }),
      ),
    );
    const xpAwarded = awards.reduce((sum, { data }) => sum + Number((Array.isArray(data) ? data[0] : null)?.xp_amount ?? 0), 0);

    revalidatePath("/profile");
    revalidatePath("/shortcuts");
    return {
      ok: true,
      progress: Object.fromEntries(merged.map((r) => [r.shortcut_id, { correct_count: r.correct_count, attempts: r.attempts, mastered: r.mastered }])),
      xpAwarded,
    };
  } catch {
    return failed;
  }
}
