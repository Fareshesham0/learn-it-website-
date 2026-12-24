import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_MARKETS,
  DEFAULT_RETAILERS,
  FALLBACK_EXCHANGE_RATES,
  FALLBACK_FX_OBSERVED_AT,
  FALLBACK_FX_SOURCE,
  getOffersForPart,
  getPartPriceReferenceHistory,
} from "@/lib/pc-pricing";
import { MORE_PARTS } from "@/lib/data/more-parts";
import { applyLivePrices } from "@/lib/pc-live-prices";
import type { PcPartRecord } from "@/lib/pc-compatibility";
import type { MarketConfig, ProductOfferRecord, RetailerConfig } from "@/lib/pc-tools-types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Matches no row, for parts that ship with the site but aren't in the database. */
const NO_PART = "00000000-0000-0000-0000-000000000000";

export async function GET(req: NextRequest) {
  const partSlug = req.nextUrl.searchParams.get("partSlug")?.trim() ?? "";
  const marketCode = (req.nextUrl.searchParams.get("market")?.trim() || "US").toUpperCase();

  if (!partSlug) {
    return NextResponse.json({ error: "Missing partSlug query parameter." }, { status: 400 });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const [{ data: partRow }, { data: marketRows }, { data: retailerRows }, { data: fxRows }] =
      await Promise.all([
        supabase
          .from("pc_parts")
          .select("id, slug, category, brand, model, price_usd, specs, official_url, summary, sort_order")
          .eq("slug", partSlug)
          .maybeSingle(),
        supabase.from("markets").select("*").eq("enabled", true).order("sort_order", { ascending: true }),
        supabase.from("retailers").select("*").eq("enabled", true).eq("market_code", marketCode).order("sort_order", { ascending: true }),
        supabase.from("exchange_rates").select("quote_currency, rate, source, observed_at").eq("base_currency", "USD"),
      ]);

    const extra = partRow ? null : MORE_PARTS.find((p) => p.slug === partSlug);
    if (!partRow && !extra) {
      return NextResponse.json({ error: "Part not found." }, { status: 404 });
    }

    const { data: priceRows } = await supabase
      .from("current_part_prices")
      .select("part_id, price_usd, previous_price_usd, retailer_name, observed_at")
      .eq("part_id", partRow?.id ?? NO_PART);
    const [part] = applyLivePrices([(partRow ?? { ...extra, id: NO_PART, sort_order: 0 }) as unknown as PcPartRecord], priceRows);
    const markets = ((marketRows ?? []) as MarketConfig[]).length > 0
      ? (marketRows as MarketConfig[])
      : DEFAULT_MARKETS;
    const market = markets.find((m) => m.country_code === marketCode) ?? markets[0];
    const retailers = ((retailerRows ?? []) as RetailerConfig[]).length > 0
      ? (retailerRows as RetailerConfig[])
      : DEFAULT_RETAILERS.filter((r) => r.market_code === market.country_code);

    const { data: offerRows } = await supabase
      .from("product_offers")
      .select("id, part_id, retailer_id, market_code, variant_label, is_exact_match, condition, price, currency_code, shipping_cost, stock_status, price_status, source_url, source_note, checked_at")
      .eq("part_id", part.id)
      .eq("market_code", market.country_code);

    const rates: Record<string, number> = { ...FALLBACK_EXCHANGE_RATES };
    for (const row of fxRows ?? []) {
      rates[row.quote_currency] = Number(row.rate);
    }
    const fx = {
      base: "USD",
      rates,
      source: fxRows?.[0]?.source ?? FALLBACK_FX_SOURCE,
      observedAt: fxRows?.[0]?.observed_at ?? FALLBACK_FX_OBSERVED_AT,
      live: false,
    };

    const offers = getOffersForPart(
      part,
      market,
      retailers,
      (offerRows ?? []) as ProductOfferRecord[],
      fx,
    );
    const history = getPartPriceReferenceHistory(part, market, fx);

    return NextResponse.json({
      part: { slug: part.slug, brand: part.brand, model: part.model, category: part.category },
      market,
      fx,
      offers,
      history,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load offers." }, { status: 500 });
  }
}
