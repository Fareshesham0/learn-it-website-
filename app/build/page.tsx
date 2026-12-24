import type { Metadata } from "next";
import "@/app/pc-tools.css";
import { PcBuilderStudio } from "@/components/pc-builder-studio";
import { PageIntro } from "@/components/site-ui";
import { CURATED_BENCHMARKS } from "@/lib/data/benchmarks";
import {
  DEFAULT_MARKETS,
  DEFAULT_RETAILERS,
  FALLBACK_EXCHANGE_RATES,
  FALLBACK_FX_OBSERVED_AT,
  FALLBACK_FX_SOURCE,
} from "@/lib/data/markets";
import { applyLivePrices } from "@/lib/pc-live-prices";
import type { PcPartRecord } from "@/lib/pc-compatibility";
import type {
  BenchmarkRecord,
  CustomPartSpec,
  ExchangeRateInfo,
  ExistingPcProfileData,
  MarketConfig,
  PcToolsTab,
  ProductOfferRecord,
  RetailerConfig,
  TroubleshootingSessionRecord,
} from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";
import { getCurrentUser, getRequestSupabase } from "@/lib/supabase/session";
import type { SavedPcBuildRow } from "@/app/actions/builds";

export const metadata: Metadata = {
  title: "PC Builder & Tools",
  description: "Plan compatible PCs in 3D, 2D & Exploded views, compare regional prices, check upgrades, calculate PSU power, estimate FPS benchmarks, analyze bottlenecks, and troubleshoot safely.",
};
export const dynamic = "force-dynamic";

const VALID_TABS = new Set<PcToolsTab>([
  "builder",
  "prices",
  "upgrade",
  "power",
  "performance",
  "bottleneck",
  "troubleshoot",
  "my-builds",
]);

export default async function BuildPage({
  searchParams,
}: {
  searchParams: Promise<{ build?: string; tool?: string; market?: string }>;
}) {
  const { build: loadBuildId, tool, market: initialMarketParam } = await searchParams;
  const initialTab: PcToolsTab = tool && VALID_TABS.has(tool as PcToolsTab)
    ? (tool as PcToolsTab)
    : "builder";

  let catalog: PcPartRecord[] = [];
  let savedBuilds: SavedPcBuildRow[] = [];
  let markets: MarketConfig[] = DEFAULT_MARKETS;
  let retailers: RetailerConfig[] = DEFAULT_RETAILERS;
  let dbOffers: ProductOfferRecord[] = [];
  let benchmarks: BenchmarkRecord[] = CURATED_BENCHMARKS;
  let fx: ExchangeRateInfo = {
    base: "USD",
    rates: { ...FALLBACK_EXCHANGE_RATES },
    source: FALLBACK_FX_SOURCE,
    observedAt: FALLBACK_FX_OBSERVED_AT,
    live: false,
  };
  let existingProfiles: ExistingPcProfileData[] = [];
  let sessions: TroubleshootingSessionRecord[] = [];
  let authenticated = false;

  try {
    const supabase = await getRequestSupabase();
    const userPromise = getCurrentUser();

    const [
      { data: partsData },
      { data: marketsData },
      { data: retailersData },
      { data: offersData },
      { data: fxData },
      { data: benchData },
      { data: priceData },
    ] = await Promise.all([
      supabase
        .from("pc_parts")
        .select("id, slug, category, brand, model, price_usd, specs, official_url, summary, sort_order")
        .order("category", { ascending: true })
        .order("sort_order", { ascending: true }),
      supabase.from("markets").select("*").eq("enabled", true).order("sort_order", { ascending: true }),
      supabase.from("retailers").select("*").eq("enabled", true).order("sort_order", { ascending: true }),
      supabase
        .from("product_offers")
        .select("id, part_id, retailer_id, market_code, variant_label, is_exact_match, condition, price, currency_code, shipping_cost, stock_status, price_status, source_url, source_note, checked_at"),
      supabase.from("exchange_rates").select("quote_currency, rate, source, observed_at").eq("base_currency", "USD"),
      supabase
        .from("benchmark_results")
        .select("slug, title, workload_type, app_version, gpu_slug, test_cpu, test_ram, resolution, preset, upscaling, avg_fps, low_1pct_fps, metric_unit, vram_usage_gb, driver_version, source_publisher, source_url, tested_at, sample_count, notes")
        .limit(2000),
      supabase.from("current_part_prices").select("part_id, price_usd, previous_price_usd, retailer_name, observed_at"),
    ]);

    catalog = applyLivePrices((partsData ?? []) as unknown as PcPartRecord[], priceData);
    if (marketsData?.length) markets = marketsData as MarketConfig[];
    if (retailersData?.length) retailers = retailersData as RetailerConfig[];
    if (offersData?.length) dbOffers = offersData as ProductOfferRecord[];
    if (benchData?.length) benchmarks = benchData as BenchmarkRecord[];
    if (fxData?.length) {
      const rates: Record<string, number> = { ...FALLBACK_EXCHANGE_RATES, USD: 1 };
      for (const r of fxData) rates[r.quote_currency] = Number(r.rate);
      fx = {
        base: "USD",
        rates,
        source: fxData[0].source,
        observedAt: fxData[0].observed_at,
        live: false,
      };
    }

    const user = await userPromise;
    if (user) {
      authenticated = true;
      const [{ data: buildsData }, { data: profileData }, { data: sessionData }] = await Promise.all([
        supabase
          .from("pc_builds")
          .select("id, name, notes, parts, compatibility_status, estimated_wattage, total_price_usd, created_at, updated_at")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false }),
        supabase
          .from("existing_pc_profiles")
          .select("id, name, parts, notes, updated_at")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false }),
        supabase
          .from("troubleshooting_sessions")
          .select("id, flow_slug, category, device_notes, status, answers, summary, created_at, updated_at")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false }),
      ]);

      savedBuilds = (buildsData ?? []) as unknown as SavedPcBuildRow[];
      existingProfiles = (profileData ?? []).map((row) => {
        const raw = (row.parts ?? {}) as Record<string, unknown>;
        const customParts = (raw.__customParts ?? {}) as Partial<Record<PcPartCategory, CustomPartSpec>>;
        const cleanParts: PcBuildPartsMap = {};
        for (const [k, v] of Object.entries(raw)) {
          if (k !== "__customParts" && typeof v === "string") {
            cleanParts[k as PcPartCategory] = v;
          }
        }
        return {
          id: row.id,
          name: row.name,
          parts: cleanParts,
          customParts,
          notes: row.notes,
          updatedAt: row.updated_at,
        };
      });
      sessions = (sessionData ?? []) as unknown as TroubleshootingSessionRecord[];
    }
  } catch {
    catalog = [];
  }

  return (
    <div className="page-main page-width build-page-wide">
      <PageIntro
        area="build"
        eyebrow="Learn-It · PC Tools"
        title="Build, price, upgrade & test your PC"
        description="A complete beginner-friendly PC toolkit: budget Quick Builds with honest regional pricing, 3D/2D/Exploded views, Upgrade Assistant, Power Calculator, Performance Lab, Bottleneck Explainer & Safe Troubleshooting."
      />
      {catalog.length > 0 ? (
        <PcBuilderStudio
          catalog={catalog}
          initialBuilds={savedBuilds}
          authenticated={authenticated}
          loadBuildId={loadBuildId}
          initialTab={initialTab}
          initialMarketCode={initialMarketParam?.toUpperCase()}
          markets={markets}
          retailers={retailers}
          dbOffers={dbOffers}
          benchmarks={benchmarks}
          initialFx={fx}
          initialExistingProfiles={existingProfiles}
          initialSessions={sessions}
        />
      ) : (
        <p className="inline-note">PC parts catalog is unavailable right now. Check Supabase connection and refresh.</p>
      )}
    </div>
  );
}