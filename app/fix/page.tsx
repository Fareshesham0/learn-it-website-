import type { Metadata } from "next";
import { FixStudio, type FixGuideRow } from "@/components/fix-studio";
import { PageHeader } from "@/components/site-ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Fix & Troubleshoot",
  description: "30 official desktop and laptop repair guides with difficulty counters, tools checklists, safety alerts, and multi-turn AI troubleshooting.",
};
export const dynamic = "force-dynamic";

export default async function FixPage({
  searchParams,
}: {
  searchParams: Promise<{ guide?: string; q?: string }>;
}) {
  const { guide, q } = await searchParams;
  let guides: FixGuideRow[] = [];

  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("troubleshooting_guides")
      .select("id, slug, title, device_type, category, difficulty_level, difficulty_label, estimated_minutes, tools_needed, safety_notes, symptoms, summary, steps, diagnostic_tags, sources, sort_order")
      .order("sort_order", { ascending: true });

    guides = (data ?? []) as unknown as FixGuideRow[];
  } catch {
    guides = [];
  }

  return (
    <div className="page-main page-width">
      <PageHeader
        eyebrow="Fix & Repair"
        title="Let’s figure it out together"
        description="Describe what’s wrong to our diagnostic AI or browse 30 officially-sourced desktop and laptop guides with difficulty ratings and tools checklists."
      />
      <FixStudio guides={guides} initialGuideSlug={guide} initialQuery={q} />
    </div>
  );
}