import type { Metadata } from "next";
import "@/app/pc-tools.css";
import { FixHubTabs } from "@/components/fix-hub-tabs";
import type { FixGuideRow } from "@/components/fix-studio";
import { PageHeader } from "@/components/site-ui";
import type { TroubleshootingSessionRecord } from "@/lib/pc-tools-types";
import { LoadProblem } from "@/components/load-problem";
import { getCurrentUser, getRequestSupabase } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Fix & Troubleshoot",
  description: "Safe guided troubleshooting decision trees, 30 official desktop and laptop repair guides with difficulty counters, tools checklists, and AI troubleshooting.",
};
export const dynamic = "force-dynamic";

export default async function FixPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  let guides: FixGuideRow[] = [];
  let sessions: TroubleshootingSessionRecord[] = [];
  let authenticated = false;

  try {
    const supabase = await getRequestSupabase();
    const userPromise = getCurrentUser();
    const { data } = await supabase
      .from("troubleshooting_guides")
      .select("id, slug, title, device_type, category, difficulty_level, difficulty_label, estimated_minutes, tools_needed, safety_notes, symptoms, summary, steps, diagnostic_tags, sources, sort_order")
      .order("sort_order", { ascending: true });

    guides = (data ?? []) as unknown as FixGuideRow[];
    const user = await userPromise;
    if (user) {
      authenticated = true;
      const { data: sessionRows } = await supabase
        .from("troubleshooting_sessions")
        .select("id, flow_slug, category, device_notes, status, answers, summary, created_at, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });
      sessions = (sessionRows ?? []) as unknown as TroubleshootingSessionRecord[];
    }
  } catch {
    guides = [];
  }

  return (
    <div className="page-main page-width">
      <PageHeader
        area="fix"
        eyebrow="Fix & Repair"
        title="Let’s figure it out together"
        description="Use our safety-first guided decision tree, ask the diagnostic AI, or browse 30 officially-sourced desktop and laptop guides."
      />
      {guides.length === 0 && <LoadProblem what="The repair guides" />}
      <FixHubTabs
        guides={guides}
        initialQuery={q}
        initialSessions={sessions}
        authenticated={authenticated}
      />
    </div>
  );
}