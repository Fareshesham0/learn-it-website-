import type { Metadata } from "next";
import "@/app/pc-tools.css";
import { PageIntro } from "@/components/site-ui";
import { ShortcutsStudio, type ShortcutProgressMap, type ShortcutRow } from "@/components/shortcuts-studio";
import { LoadProblem } from "@/components/load-problem";
import { getCurrentUser, getRequestSupabase } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Shortcuts",
  description: "Official keyboard shortcuts for Windows, macOS, and Linux (GNOME/Ubuntu) with side-by-side comparisons and an interactive trainer.",
};
export const dynamic = "force-dynamic";

export default async function ShortcutsPage() {
  let shortcuts: ShortcutRow[] = [];
  const initialProgress: ShortcutProgressMap = {};
  let authenticated = false;

  try {
    const supabase = await getRequestSupabase();
    const userPromise = getCurrentUser();
    const { data } = await supabase
      .from("shortcuts")
      .select("id, slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order")
      .order("os", { ascending: true })
      .order("sort_order", { ascending: true });

    shortcuts = (data ?? []) as ShortcutRow[];

    const user = await userPromise;
    if (user) {
      authenticated = true;
      const { data: prog } = await supabase
        .from("user_shortcut_progress")
        .select("shortcut_id, correct_count, attempts, mastered")
        .eq("user_id", user.id);

      prog?.forEach((row) => {
        initialProgress[row.shortcut_id] = {
          correct_count: row.correct_count,
          attempts: row.attempts,
          mastered: row.mastered,
        };
      });
    }
  } catch {
    shortcuts = [];
  }

  return (
    <div className="page-main page-width">
      <PageIntro
        area="shortcuts"
        eyebrow="Shortcuts"
        title="A quicker way around"
        description="96 verified keyboard shortcuts across Windows, macOS, and Linux — compare equivalents side-by-side and practice inside the Shortcut Trainer."
      />
      {shortcuts.length > 0 ? (
        <ShortcutsStudio
          shortcuts={shortcuts}
          initialProgress={initialProgress}
          authenticated={authenticated}
        />
      ) : (
        <LoadProblem what="The shortcuts" />
      )}
    </div>
  );
}