import type { Metadata } from "next";
import "@/app/pc-tools.css";
import { HardwareExplorer, type HardwareRow } from "@/components/hardware-explorer";
import { PageIntro } from "@/components/site-ui";
import { LoadProblem } from "@/components/load-problem";
import { getCurrentUser, getRequestSupabase } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Explore",
  description: "Explore desktop PCs, laptops, and ports in 3D/2D, assemble a virtual PC, play the Hardware ID game, wire cables, practice safe laptop disassembly, and inspect motherboard connectors.",
};
export const dynamic = "force-dynamic";

export default async function ExplorePage() {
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
        <HardwareExplorer components={components} authenticated={authenticated} />
      ) : (
        <LoadProblem what="The hardware models" />
      )}
    </div>
  );
}