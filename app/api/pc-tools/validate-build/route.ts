import { NextRequest, NextResponse } from "next/server";
import { evaluateStructuredCompatibility, type PcPartRecord } from "@/lib/pc-compatibility";
import { applyLivePrices } from "@/lib/pc-live-prices";
import { estimateSystemPower } from "@/lib/pc-power";
import {
  calculateAuthoritativeBuildTotal,
  DEFAULT_MARKETS,
  DEFAULT_RETAILERS,
  FALLBACK_EXCHANGE_RATES,
  FALLBACK_FX_OBSERVED_AT,
  FALLBACK_FX_SOURCE,
} from "@/lib/pc-pricing";
import type {
  HeadroomPolicy,
  MarketConfig,
  ProductOfferRecord,
  RetailerConfig,
} from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  let body: {
    parts?: PcBuildPartsMap;
    marketCode?: string;
    budgetLocal?: number;
    selectedOffers?: Partial<Record<PcPartCategory, string>>;
    headroomPolicy?: HeadroomPolicy;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parts = body.parts ?? {};
  const marketCode = (body.marketCode || "US").toUpperCase();

  try {
    const supabase = await createSupabaseServerClient();
    const [{ data: catalogRows }, { data: marketRows }, { data: retailerRows }, { data: fxRows }, { data: priceRows }] =
      await Promise.all([
        supabase
          .from("pc_parts")
          .select("id, slug, category, brand, model, price_usd, specs, official_url, summary, sort_order"),
        supabase.from("markets").select("*").eq("enabled", true).order("sort_order", { ascending: true }),
        supabase.from("retailers").select("*").eq("enabled", true).eq("market_code", marketCode),
        supabase.from("exchange_rates").select("quote_currency, rate, source, observed_at").eq("base_currency", "USD"),
        supabase.from("current_part_prices").select("part_id, price_usd, previous_price_usd, retailer_name, observed_at"),
      ]);

    const catalog = applyLivePrices((catalogRows ?? []) as unknown as PcPartRecord[], priceRows);
    const markets = ((marketRows ?? []) as MarketConfig[]).length > 0
      ? (marketRows as MarketConfig[])
      : DEFAULT_MARKETS;
    const market = markets.find((m) => m.country_code === marketCode) ?? markets[0];
    const retailers = ((retailerRows ?? []) as RetailerConfig[]).length > 0
      ? (retailerRows as RetailerConfig[])
      : DEFAULT_RETAILERS.filter((r) => r.market_code === market.country_code);

    const pickedSlugs = Object.values(parts).filter((s): s is string => typeof s === "string");
    const pickedIds = catalog.filter((p) => pickedSlugs.includes(p.slug)).map((p) => p.id);
    const { data: offerRows } = pickedIds.length > 0
      ? await supabase
          .from("product_offers")
          .select("id, part_id, retailer_id, market_code, variant_label, is_exact_match, condition, price, currency_code, shipping_cost, stock_status, price_status, source_url, source_note, checked_at")
          .in("part_id", pickedIds)
          .eq("market_code", market.country_code)
      : { data: [] };

    const rates: Record<string, number> = { ...FALLBACK_EXCHANGE_RATES };
    for (const row of fxRows ?? []) rates[row.quote_currency] = Number(row.rate);
    const fx = {
      base: "USD",
      rates,
      source: fxRows?.[0]?.source ?? FALLBACK_FX_SOURCE,
      observedAt: fxRows?.[0]?.observed_at ?? FALLBACK_FX_OBSERVED_AT,
      live: false,
    };

    const compatibility = evaluateStructuredCompatibility(parts, catalog);
    const buildSummary = calculateAuthoritativeBuildTotal(
      parts,
      catalog,
      market,
      retailers,
      (offerRows ?? []) as ProductOfferRecord[],
      fx,
      body.selectedOffers ?? {},
    );
    const power = estimateSystemPower({
      partsMap: parts,
      catalog,
      headroomPolicy: body.headroomPolicy ?? "standard_25",
      electricityTariff: market.default_kwh_rate,
      currencySymbol: market.currency_symbol,
    });

    const budgetLocal = typeof body.budgetLocal === "number" && Number.isFinite(body.budgetLocal)
      ? body.budgetLocal
      : null;
    const withinBudget = budgetLocal === null ? null : buildSummary.totalLocal <= budgetLocal;

    return NextResponse.json({
      marketCode: market.country_code,
      currencyCode: market.currency_code,
      compatibility,
      buildSummary,
      withinBudget,
      power,
      serverValidatedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "Server validation failed." }, { status: 500 });
  }
}
