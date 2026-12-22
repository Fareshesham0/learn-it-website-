import type { Metadata } from "next";
import { HardwareExplorer, type HardwareRow } from "@/components/hardware-explorer";
import { PageIntro } from "@/components/site-ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Explore",
  description: "Explore desktop PCs, laptops, and ports in interactive 3D and 2D across Explorer, Learner, and Technical learning depths.",
};
export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  let components: HardwareRow[] = [];

  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("hardware_components")
      .select("id, slug, name, short_name, device_type, category, zone_3d, summary, explorer_content, learner_content, technical_content, sources, sort_order")
      .order("sort_order", { ascending: true });

    components = (data ?? []) as unknown as HardwareRow[];
  } catch {
    components = [];
  }

  return (
    <div className="page-main page-width">
      <PageIntro
        eyebrow="Explore"
        title="Get to know your computer"
        description="Rotate real 3D models or switch to 2D blueprints for desktops, laptops, and ports — tailored to Explorer, Learner, or Technical depth."
      />
      {components.length > 0 ? (
        <HardwareExplorer components={components} />
      ) : (
        <p className="inline-note">Hardware catalog is not available right now. Check Supabase configuration and refresh.</p>
      )}
    </div>
  );
}