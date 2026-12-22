import type { Metadata } from "next";
import { PcBuilderStudio } from "@/components/pc-builder-studio";
import { PageIntro } from "@/components/site-ui";
import { getCurrentUser, getRequestSupabase } from "@/lib/supabase/session";
import type { PcPartRecord } from "@/lib/pc-compatibility";
import type { SavedPcBuildRow } from "@/app/actions/builds";

export const metadata: Metadata = {
  title: "PC Builder",
  description: "Interactive 2D & 3D PC Builder with real branded components, 12-rule compatibility checker, 1-click Auto-Fix, and saved My Builds.",
};
export const dynamic = "force-dynamic";

export default async function BuildPage({
  searchParams,
}: {
  searchParams: Promise<{ build?: string }>;
}) {
  const { build: loadBuildId } = await searchParams;
  let catalog: PcPartRecord[] = [];
  let savedBuilds: SavedPcBuildRow[] = [];
  let authenticated = false;

  try {
    const supabase = await getRequestSupabase();
    const userPromise = getCurrentUser();
    const { data: partsData } = await supabase
      .from("pc_parts")
      .select("id, slug, category, brand, model, price_usd, specs, official_url, summary, sort_order")
      .order("category", { ascending: true })
      .order("sort_order", { ascending: true });

    catalog = (partsData ?? []) as unknown as PcPartRecord[];

    const user = await userPromise;
    if (user) {
      authenticated = true;
      const { data: buildsData } = await supabase
        .from("pc_builds")
        .select("id, name, notes, parts, compatibility_status, estimated_wattage, total_price_usd, created_at, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });

      savedBuilds = (buildsData ?? []) as unknown as SavedPcBuildRow[];
    }
  } catch {
    catalog = [];
  }

  return (
    <div className="page-main page-width build-page-wide">
      <PageIntro
        eyebrow="PC Builder"
        title="Plan & test your next PC"
        description="Enter your budget for a 1-click Quick Build, customize real branded parts in 3D or 2D, check live compatibility & wattage, auto-fix conflicts, and save to My Builds."
      />
      {catalog.length > 0 ? (
        <PcBuilderStudio
          catalog={catalog}
          initialBuilds={savedBuilds}
          authenticated={authenticated}
          loadBuildId={loadBuildId}
        />
      ) : (
        <p className="inline-note">PC parts catalog is unavailable right now. Check Supabase connection and refresh.</p>
      )}
    </div>
  );
}