"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function recordShortcutAttemptAction(input: {
  shortcutId: string;
  correct: boolean;
}): Promise<{ ok: boolean; mastered?: boolean; correctCount?: number; attempts?: number }> {
  if (!input.shortcutId) return { ok: false };

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false };

    const { data: existing } = await supabase
      .from("user_shortcut_progress")
      .select("correct_count, attempts")
      .eq("user_id", user.id)
      .eq("shortcut_id", input.shortcutId)
      .maybeSingle();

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
    revalidatePath("/shortcuts");
    return { ok: true, mastered, correctCount, attempts };
  } catch {
    return { ok: false };
  }
}
