import { NextResponse, type NextRequest } from "next/server";
import { matchShoppingResults, pickDailyBatch, type MatchablePart, type ShoppingResult } from "@/lib/pc-live-prices";
import { buildRetailerSearchUrl } from "@/lib/pc-pricing";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

/** 8 a day stays inside SerpApi's free 250 searches a month. */
const DEFAULT_DAILY_SEARCHES = 8;
const MAX_PER_RUN = 40;
const CONCURRENCY = 4;

async function searchShopping(query: string, apiKey: string): Promise<ShoppingResult[]> {
  const url = new URL("https://serpapi.com/search.json");
  url.search = new URLSearchParams({
    engine: "google_shopping",
    q: query,
    gl: "us",
    hl: "en",
    location: "United States",
    api_key: apiKey,
  }).toString();
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Price search failed (HTTP ${res.status})`);
  const data = (await res.json()) as { shopping_results?: ShoppingResult[] };
  return data.shopping_results ?? [];
}

function clampCount(raw: string | null | undefined, fallback: number): number {
  const n = Number(raw);
  return raw && Number.isInteger(n) && n > 0 ? Math.min(n, MAX_PER_RUN) : fallback;
}

/**
 * Daily price refresh. For the first fill, call it with ?offset=0&limit=40, then ?offset=40&limit=40.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.SERPAPI_API_KEY?.trim();
  const supabase = createSupabaseAdminClient();
  if (!apiKey || !supabase) {
    return NextResponse.json(
      { error: "Set SERPAPI_API_KEY and SUPABASE_SERVICE_ROLE_KEY to enable live prices." },
      { status: 503 },
    );
  }

  const [partsRes, retailersRes] = await Promise.all([
    supabase.from("pc_parts").select("id, slug, category, brand, model, price_usd, specs").order("slug"),
    supabase.from("retailers").select("id, slug, search_url_template").eq("market_code", "US"),
  ]);
  if (partsRes.error || retailersRes.error) {
    return NextResponse.json({ error: "Could not read the parts catalog." }, { status: 500 });
  }

  const dailySize = clampCount(process.env.PRICE_SEARCHES_PER_DAY, DEFAULT_DAILY_SEARCHES);
  const params = request.nextUrl.searchParams;
  const offset = Math.max(0, Math.trunc(Number(params.get("offset")) || 0));
  const batch = params.has("offset")
    ? partsRes.data.slice(offset, offset + clampCount(params.get("limit"), dailySize))
    : pickDailyBatch(partsRes.data, dailySize, Math.floor(Date.now() / 86_400_000));

  const catalog = partsRes.data.map((p) => ({ ...p, specs: p.specs as MatchablePart["specs"] }));
  const catalogBySlug = new Map(catalog.map((p) => [p.slug, p]));
  const retailerBySlug = new Map(retailersRes.data.map((r) => [r.slug, r]));
  const updated: string[] = [];
  const noMatch: string[] = [];
  const failed: { slug: string; reason: string }[] = [];

  const refreshPart = async (part: (typeof batch)[number]) => {
    try {
      const query = `${part.brand.split("/")[0].trim()} ${part.model.replace(/[()]/g, " ")}`.replace(/\s+/g, " ");
      const matches = matchShoppingResults(catalogBySlug.get(part.slug)!, await searchShopping(query, apiKey), catalog);
      if (matches.length === 0) {
        noMatch.push(part.slug);
        return;
      }

      const now = new Date().toISOString();
      const reference = matches.find((m) => m.isExactMatch) ?? matches[0];
      const { error: priceError } = await supabase.from("part_price_snapshots").upsert(
        {
          part_id: part.id,
          observed_on: now.slice(0, 10),
          observed_at: now,
          price_usd: reference.priceUsd,
          retailer_name: reference.retailerName,
        },
        { onConflict: "part_id,observed_on" },
      );
      if (priceError) throw new Error(priceError.message);

      const offers = matches.flatMap((m) => {
        const retailer = retailerBySlug.get(m.retailerSlug);
        if (!retailer) return [];
        return [{
          part_id: part.id,
          retailer_id: retailer.id,
          market_code: "US",
          variant_label: m.title.slice(0, 200),
          is_exact_match: m.isExactMatch,
          condition: "new" as const,
          price: m.priceUsd,
          currency_code: "USD",
          shipping_cost: null,
          stock_status: "unknown" as const,
          price_status: "cached_offer" as const,
          source_url: buildRetailerSearchUrl(retailer.search_url_template, part.brand, part.model),
          source_note: "Store price found via Google Shopping. Confirm price and stock at the store.",
          checked_at: now,
        }];
      });
      if (offers.length > 0) {
        const { error: offerError } = await supabase
          .from("product_offers")
          .upsert(offers, { onConflict: "part_id,retailer_id,market_code,condition" });
        if (offerError) throw new Error(offerError.message);
      }
      updated.push(part.slug);
    } catch (err) {
      failed.push({ slug: part.slug, reason: err instanceof Error ? err.message : "Unknown error" });
    }
  };

  const queue = [...batch];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let part = queue.shift(); part; part = queue.shift()) await refreshPart(part);
    }),
  );

  if (failed.length > 0) console.error("Price refresh failures:", failed);
  const allFailed = batch.length > 0 && failed.length === batch.length;
  return NextResponse.json({ checked: batch.length, updated, noMatch, failed }, { status: allFailed ? 502 : 200 });
}
