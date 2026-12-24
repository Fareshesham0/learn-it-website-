import type { Metadata } from "next";
import "@/app/pc-tools.css";
import { HardwareExplorer, type ExploreLabMode, type HardwareRow } from "@/components/hardware-explorer";
import { PageIntro } from "@/components/site-ui";
import { getCurrentUser, getRequestSupabase } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Explore",
  description: "Explore desktop PCs, laptops, and ports in 3D/2D, assemble a virtual PC, play the Hardware ID game, wire cables, practice safe laptop disassembly, and inspect motherboard connectors.",
};
export const dynamic = "force-dynamic";

const VALID_MODES = new Set<ExploreLabMode>([
  "explorer",
  "assembly",
  "id-game",
  "cables",
  "laptop-teardown",
  "motherboard",
]);

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  const initialMode: ExploreLabMode = mode && VALID_MODES.has(mode as ExploreLabMode)
    ? (mode as ExploreLabMode)
    : "explorer";

  let components: HardwareRow[] = [];
  let authenticated = false;

  try {
    const supabase = await getRequestSupabase();
    const userPromise = getCurrentUser();
    const { data } = await supabase
      .from("hardware_components")
      .select("id, slug, name, short_name, device_type, category, zone_3d, summary, explorer_content, learner_content, technical_content, sources, sort_order")
      .order("sort_order", { ascending: true });

    components = (data ?? []) as unknown as HardwareRow[];
    authenticated = Boolean(await userPromise);
  } catch {
    components = [];
  }

  return (
    <div className="page-main page-width">
      <PageIntro
        area="explore"
        eyebrow="Explore · Hands-On Hardware Labs"
        title="Get to know your computer"
        description="Rotate 3D/2D models, build a virtual desktop PC from scratch, identify mystery parts, wire PSU/motherboard cables, practice safe laptop disassembly, and inspect motherboard headers."
      />
      {components.length > 0 ? (
        <HardwareExplorer components={components} authenticated={authenticated} initialMode={initialMode} />
      ) : (
        <p className="inline-note">Hardware catalog is not available right now. Check Supabase configuration and refresh.</p>
      )}
    </div>
  );
}