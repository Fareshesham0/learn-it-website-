import {
  DEFAULT_MARKETS,
  DEFAULT_RETAILERS,
  FALLBACK_EXCHANGE_RATES,
  FALLBACK_FX_OBSERVED_AT,
  FALLBACK_FX_SOURCE,
} from "@/lib/data/markets";
import {
  ALL_PART_CATEGORIES,
  evaluatePcBuild,
  REQUIRED_CATEGORIES,
  type PcPartRecord,
  type QuickBuildGoal,
  type CompatibilityReport,
} from "@/lib/pc-compatibility";
import type {
  BuildSummary,
  BuildSummaryLine,
  ExchangeRateInfo,
  MarketConfig,
  PartPriceHistoryPoint,
  PriceStatus,
  ProductOfferRecord,
  ProductOfferView,
  RetailerConfig,
} from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

export {
  DEFAULT_MARKETS,
  DEFAULT_RETAILERS,
  FALLBACK_EXCHANGE_RATES,
  FALLBACK_FX_OBSERVED_AT,
  FALLBACK_FX_SOURCE,
};

export const STALE_OFFER_DAYS = 14;

export function isOfferStale(
  checkedAtIso: string,
  nowMs: number = Date.now(),
  staleDays: number = STALE_OFFER_DAYS,
): boolean {
  const checkedMs = Date.parse(checkedAtIso);
  if (!Number.isFinite(checkedMs)) return true;
  return nowMs - checkedMs > staleDays * 86_400_000;
}

export function getFxRate(
  currencyCode: string,
  fx?: ExchangeRateInfo | Record<string, number>,
): number {
  const rates = fx && "rates" in fx ? (fx.rates as Record<string, number>) : fx;
  const raw = rates?.[currencyCode];
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) return raw;
  return FALLBACK_EXCHANGE_RATES[currencyCode] ?? 1;
}

export function roundLocalPrice(amount: number, currencyCode: string): number {
  if (!Number.isFinite(amount)) return 0;
  if (currencyCode === "JPY") return Math.round(amount / 100) * 100;
  if (currencyCode === "MYR") return Math.round(amount / 5) * 5;
  return Math.round(amount);
}

export function formatMoney(
  amount: number | null | undefined,
  currencyCode: string,
  currencySymbol?: string,
): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return "Unavailable";
  const sym =
    currencySymbol ??
    DEFAULT_MARKETS.find((m) => m.currency_code === currencyCode)?.currency_symbol ??
    `${currencyCode} `;
  const decimals = currencyCode === "JPY" ? 0 : Math.abs(amount % 1) > 0.004 ? 2 : 0;
  const formatted = amount.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sym}${formatted}`;
}

export function buildRetailerSearchUrl(template: string, brand: string, model: string): string {
  const cleanBrand = brand.replace(/\s*\/\s*/g, " ").trim();
  const query = `${cleanBrand} ${model}`.replace(/\s+/g, " ").trim();
  return template.replace("{query}", encodeURIComponent(query));
}

export function estimatePartLocalPrice(
  part: PcPartRecord,
  market: MarketConfig,
  fx?: ExchangeRateInfo | Record<string, number>,
): number {
  const usd = Number(part.price_usd ?? 0);
  const rate = getFxRate(market.currency_code, fx);
  return roundLocalPrice(usd * rate * market.regional_price_factor, market.currency_code);
}

export function getOffersForPart(
  part: PcPartRecord,
  market: MarketConfig,
  retailers: RetailerConfig[],
  dbOffers: ProductOfferRecord[] = [],
  fx?: ExchangeRateInfo | Record<string, number>,
  nowMs: number = Date.now(),
): ProductOfferView[] {
  const marketRetailers = retailers
    .filter((r) => r.enabled && r.market_code === market.country_code)
    .sort((a, b) => a.sort_order - b.sort_order);
  const retailerById = new Map(marketRetailers.map((r) => [r.id, r]));
  const rate = getFxRate(market.currency_code, fx);
  const taxNote = market.tax_label;

  const matchingDb = dbOffers.filter(
    (o) => o.part_id === part.id && o.market_code === market.country_code,
  );

  const estPrice = estimatePartLocalPrice(part, market, fx);
  const estimateNote = (storeName: string) => {
    const basis = part.price_checked_at
      ? `real US store price (${part.price_retailer}, ${part.price_checked_at.slice(0, 10)})`
      : "USD MSRP";
    if (market.country_code === "US") {
      return part.price_checked_at
        ? `Estimate based on a ${basis}. Check the current price at ${storeName}.`
        : "Manufacturer MSRP reference — click retailer link to check live price & stock.";
    }
    return `Estimated ${market.currency_code} reference (${basis} × ${rate.toFixed(3)} FX × ${market.regional_price_factor} regional factor). Confirm live price at ${storeName}.`;
  };

  const soldOutNote = (storeName: string) =>
    `We found no US store selling this new. ${storeName} may still have some, so check there, or pick a newer part.`;

  const views: ProductOfferView[] = [];

  for (const o of matchingDb) {
    const ret = retailerById.get(o.retailer_id);
    if (!ret) continue;
    // Seeded estimates hold launch MSRP, which must not undercut a real store price.
    const isOutdatedEstimate = o.price_status === "estimate" && Boolean(part.price_checked_at);
    const isSoldOut = o.price_status === "estimate" && Boolean(part.sold_out);
    const priceLocal =
      isSoldOut ? null : isOutdatedEstimate ? estPrice : o.price === null || o.price === undefined ? null : Number(o.price);
    const rawShipping =
      o.shipping_cost === null || o.shipping_cost === undefined ? null : Number(o.shipping_cost);
    const shippingLocal =
      o.price_status === "estimate" && (rawShipping === null || rawShipping === 0)
        ? null
        : rawShipping;
    const deliveredLocal =
      priceLocal === null ? null : priceLocal + (shippingLocal ?? 0);
    const priceUsdEquivalent =
      deliveredLocal === null ? null : Math.round((deliveredLocal / rate) * 100) / 100;
    const stale = o.price_status === "cached_offer" ? isOfferStale(o.checked_at, nowMs) : false;

    views.push({
      id: o.id,
      partId: part.id,
      partSlug: part.slug,
      retailerId: ret.id,
      retailerSlug: ret.slug,
      retailerName: ret.name,
      marketCode: market.country_code,
      variantLabel: o.variant_label,
      isExactMatch: o.is_exact_match,
      condition: o.condition,
      priceLocal,
      currencyCode: market.currency_code,
      currencySymbol: market.currency_symbol,
      shippingCostLocal: shippingLocal,
      deliveredTotalLocal: deliveredLocal,
      priceUsdEquivalent,
      shippingNote: ret.shipping_note,
      taxNote,
      stockStatus: o.stock_status,
      priceStatus: isSoldOut ? "unavailable" : o.price_status,
      isStale: stale,
      sourceUrl: o.source_url,
      sourceNote: isSoldOut
        ? soldOutNote(ret.name)
        : isOutdatedEstimate
        ? estimateNote(ret.name)
        : stale
          ? `Cached offer is older than ${STALE_OFFER_DAYS} days — ${o.source_note}`
          : o.source_note,
      checkedAt: isOutdatedEstimate ? part.price_checked_at! : o.checked_at,
      isBestValue: false,
      fromDatabase: true,
    });
  }

  // Ensure every enabled retailer in the market appears with an honest estimate/directory link
  // if no DB row exists for that retailer.
  const coveredRetailerIds = new Set(views.map((v) => v.retailerId));
  const fxObserved =
    fx && typeof fx.observedAt === "string" ? fx.observedAt : FALLBACK_FX_OBSERVED_AT;

  for (const ret of marketRetailers) {
    if (coveredRetailerIds.has(ret.id)) continue;
    const isReferenceOnly = views.some((v) => v.priceStatus === "unavailable" && v.fromDatabase);
    const priceStatus: PriceStatus = part.sold_out || (isReferenceOnly && market.country_code === "US" && ret.slug === "bestbuy-us")
      ? "unavailable"
      : "estimate";
    const priceLocal = priceStatus === "unavailable" ? null : estPrice;
    // Unknown shipping on MSRP estimates must remain null — NEVER falsely default to $0.
    const shippingLocal: number | null = null;
    const deliveredLocal = priceLocal === null ? null : priceLocal;

    views.push({
      id: `est-${market.country_code}-${part.slug}-${ret.slug}`,
      partId: part.id,
      partSlug: part.slug,
      retailerId: ret.id,
      retailerSlug: ret.slug,
      retailerName: ret.name,
      marketCode: market.country_code,
      variantLabel: `${part.brand} ${part.model}`,
      isExactMatch: true,
      condition: "new",
      priceLocal,
      currencyCode: market.currency_code,
      currencySymbol: market.currency_symbol,
      shippingCostLocal: shippingLocal,
      deliveredTotalLocal: deliveredLocal,
      priceUsdEquivalent: deliveredLocal === null ? null : Math.round((deliveredLocal / rate) * 100) / 100,
      shippingNote: ret.shipping_note,
      taxNote,
      stockStatus: "unknown",
      priceStatus,
      isStale: false,
      sourceUrl: buildRetailerSearchUrl(ret.search_url_template, part.brand, part.model),
      sourceNote: part.sold_out ? soldOutNote(ret.name) : estimateNote(ret.name),
      checkedAt: part.price_checked_at ?? fxObserved,
      isBestValue: false,
      fromDatabase: false,
    });
  }

  // Real, fresh store prices outrank estimates and stale offers once the part has live pricing.
  const isFresh = (v: ProductOfferView) =>
    !v.isStale && (v.priceStatus === "cached_offer" || v.priceStatus === "verified_offer");

  // Sort: lowest total delivered cost first; exact matches tie-break ahead of near matches;
  // unavailable offers always last.
  views.sort((a, b) => {
    const aAvail = a.priceStatus !== "unavailable" && a.deliveredTotalLocal !== null;
    const bAvail = b.priceStatus !== "unavailable" && b.deliveredTotalLocal !== null;
    if (aAvail !== bAvail) return aAvail ? -1 : 1;
    if (!aAvail && !bAvail) return a.retailerName.localeCompare(b.retailerName);
    if (part.price_checked_at && isFresh(a) !== isFresh(b)) return isFresh(a) ? -1 : 1;
    const diff = (a.deliveredTotalLocal ?? Infinity) - (b.deliveredTotalLocal ?? Infinity);
    if (diff !== 0) return diff;
    if (a.isExactMatch !== b.isExactMatch) return a.isExactMatch ? -1 : 1;
    return a.retailerName.localeCompare(b.retailerName);
  });

  // Mark cheapest eligible offer (prefer exact match, never unavailable).
  const best =
    views.find((v) => v.priceStatus !== "unavailable" && v.deliveredTotalLocal !== null && v.isExactMatch) ??
    views.find((v) => v.priceStatus !== "unavailable" && v.deliveredTotalLocal !== null);
  if (best) best.isBestValue = true;

  return views;
}

/**
 * Honest reference price history checkpoints.
 * Never fabricates daily retailer fluctuations — displays only the launch MSRP baseline
 * converted at current FX vs the current regional reference checkpoint.
 */
export function getPartPriceReferenceHistory(
  part: PcPartRecord,
  market: MarketConfig,
  fx?: ExchangeRateInfo | Record<string, number>,
): PartPriceHistoryPoint[] {
  const rate = getFxRate(market.currency_code, fx);
  const fxDate = (fx && typeof fx.observedAt === "string" ? fx.observedAt : FALLBACK_FX_OBSERVED_AT).slice(0, 10);
  const baseLocal = roundLocalPrice(Number(part.msrp_usd ?? part.price_usd) * rate, market.currency_code);
  const regionalLocal = estimatePartLocalPrice(part, market, fx);

  const points: PartPriceHistoryPoint[] = [
    {
      date: "Launch MSRP",
      label: "Manufacturer USD MSRP (at current FX)",
      priceLocal: baseLocal,
      status: "msrp_launch",
      provenance: "Official manufacturer launch MSRP converted via ECB FX rate.",
    },
    {
      date: part.price_checked_at?.slice(0, 10) ?? fxDate,
      label: `${market.name} Regional Reference`,
      priceLocal: regionalLocal,
      status: "reference_fx",
      provenance: `${part.price_checked_at ? "Based on a real US store price. " : ""}Includes ${market.regional_price_factor}× regional/tax adjustment (${market.tax_label}). Not a live store price.`,
    },
  ];
  return part.no_launch_price ? points.slice(1) : points;
}

export function calculateAuthoritativeBuildTotal(
  partsMap: PcBuildPartsMap,
  catalog: PcPartRecord[],
  market: MarketConfig,
  retailers: RetailerConfig[],
  dbOffers: ProductOfferRecord[] = [],
  fx?: ExchangeRateInfo | Record<string, number>,
  selectedOfferOverrides: Partial<Record<PcPartCategory, string>> = {},
): BuildSummary {
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const rate = getFxRate(market.currency_code, fx);

  let subtotalLocal = 0;
  let knownShippingLocal = 0;
  let unknownShippingCount = 0;
  let msrpReferenceTotalLocal = 0;
  let hasEstimates = false;
  let hasCachedOffers = false;
  let hasStaleOffers = false;
  let hasVerifiedOffers = false;
  const unavailableCategories: PcPartCategory[] = [];
  const lines: BuildSummaryLine[] = [];

  for (const meta of ALL_PART_CATEGORIES) {
    const slug = partsMap[meta.key];
    if (!slug) continue;
    const part = bySlug.get(slug);
    if (!part) continue;

    const msrpRef = estimatePartLocalPrice(part, market, fx);
    const offers = getOffersForPart(part, market, retailers, dbOffers, fx);
    const overrideId = selectedOfferOverrides[meta.key];
    const chosen =
      (overrideId ? offers.find((o) => o.id === overrideId) : undefined) ??
      offers.find((o) => o.isBestValue) ??
      offers[0] ??
      null;

    if (!chosen || chosen.priceStatus === "unavailable" || chosen.priceLocal === null) {
      unavailableCategories.push(meta.key);
      lines.push({
        category: meta.key,
        partSlug: part.slug,
        partName: `${part.brand} ${part.model}`,
        offer: chosen,
        msrpReferenceLocal: msrpRef,
        priceLocal: null,
        shippingLocal: null,
        deliveredLocal: null,
        priceStatus: "unavailable",
        isStale: Boolean(chosen?.isStale),
        checkedAt: chosen?.checkedAt ?? null,
      });
      continue;
    }

    const ship = chosen.shippingCostLocal;
    subtotalLocal += chosen.priceLocal;
    msrpReferenceTotalLocal += msrpRef;
    if (ship === null) {
      unknownShippingCount += 1;
    } else {
      knownShippingLocal += ship;
    }
    if (chosen.priceStatus === "estimate") hasEstimates = true;
    if (chosen.priceStatus === "cached_offer") hasCachedOffers = true;
    if (chosen.priceStatus === "verified_offer") hasVerifiedOffers = true;
    if (chosen.isStale) hasStaleOffers = true;

    lines.push({
      category: meta.key,
      partSlug: part.slug,
      partName: `${part.brand} ${part.model}`,
      offer: chosen,
      msrpReferenceLocal: msrpRef,
      priceLocal: chosen.priceLocal,
      shippingLocal: ship,
      deliveredLocal: chosen.priceLocal + (ship ?? 0),
      priceStatus: chosen.priceStatus,
      isStale: chosen.isStale,
      checkedAt: chosen.checkedAt ?? null,
    });
  }

  const totalLocal = Math.round((subtotalLocal + knownShippingLocal) * 100) / 100;
  const totalUsd = Math.round((totalLocal / rate) * 100) / 100;
  const hasUnknownShipping = unknownShippingCount > 0;
  const excludedCosts: string[] = ["Operating system (Windows/Linux)", "Monitor, keyboard & mouse"];
  if (hasUnknownShipping) {
    excludedCosts.unshift(`Retailer shipping (${unknownShippingCount} part${unknownShippingCount === 1 ? "" : "s"} unknown until checkout)`);
  }
  if (market.tax_display_mode === "tax_excluded") {
    excludedCosts.unshift("Sales tax (calculated at checkout)");
  }
  if (unavailableCategories.length > 0) {
    excludedCosts.unshift(`Unavailable price(s): ${unavailableCategories.map((c) => c.toUpperCase()).join(", ")}`);
  }

  return {
    marketCode: market.country_code,
    currencyCode: market.currency_code,
    currencySymbol: market.currency_symbol,
    taxDisplayMode: market.tax_display_mode,
    taxLabel: market.tax_label,
    subtotalLocal,
    shippingLocal: knownShippingLocal,
    knownShippingLocal,
    unknownShippingCount,
    hasUnknownShipping,
    msrpReferenceTotalLocal,
    totalLocal,
    totalUsd,
    hasEstimates,
    hasCachedOffers,
    hasStaleOffers,
    hasVerifiedOffers,
    unavailableCategories,
    excludedCosts,
    lines,
  };
}

export type RegionalQuickBuildResult = {
  name: string;
  goal: QuickBuildGoal;
  marketCode: string;
  currencyCode: string;
  currencySymbol: string;
  targetBudgetLocal: number;
  actualTotalLocal: number;
  withinBudget: boolean;
  overBudgetByLocal: number;
  tierLabel: string;
  summary: string;
  parts: PcBuildPartsMap;
  report: CompatibilityReport;
  buildSummary: BuildSummary;
};

type CandidateBlueprint = {
  name: string;
  tierLabel: string;
  summary: string;
  parts: PcBuildPartsMap;
};

function getOrderedBlueprints(goal: QuickBuildGoal): CandidateBlueprint[] {
  if (goal === "office") {
    return [
      {
        name: "Budget Study & Office",
        tierLabel: "Entry Office",
        summary: "Quiet everyday PC using integrated graphics — ideal for school, web, docs, and video calls.",
        parts: { cpu: "intel-core-i5-12400", motherboard: "gigabyte-b760m-ds3h-ddr4", ram: "corsair-vengeance-lpx-16gb-ddr4", storage: "wd-blue-sn580-1tb", psu: "corsair-cx550-550w", cooler: "bequiet-pure-rock-2", case: "cooler-master-masterbox-q300l" },
      },
      {
        name: "Modern Quiet Study & Office",
        tierLabel: "Mid-Range Office",
        summary: "Modern AM5 DDR5 platform with 32 GB RAM and built-in graphics for snappy multitasking.",
        parts: { cpu: "amd-ryzen-5-7600x", motherboard: "msi-mag-b650m-mortar-wifi", ram: "crucial-pro-32gb-ddr5-5600", storage: "wd-blue-sn580-1tb", psu: "cooler-master-mwe-gold-650", cooler: "bequiet-pure-rock-2", case: "fractal-design-pop-air" },
      },
      {
        name: "Multitasking & Light Creative",
        tierLabel: "High-Efficiency Desk",
        summary: "8-core Zen 5 CPU paired with an RTX 5060 for dual displays, AV1 video, and heavy tabs.",
        parts: { cpu: "amd-ryzen-7-9700x", motherboard: "gigabyte-x870-aorus-elite-wifi7", gpu: "nvidia-rtx-5060-8gb", ram: "crucial-pro-32gb-ddr5-5600", storage: "samsung-990-pro-2tb", psu: "corsair-rm850x-shift-atx3", cooler: "thermalright-peerless-assassin-120-se", case: "fractal-design-pop-air" },
      },
      {
        name: "Pro Productivity & AI Desktop",
        tierLabel: "Flagship Office",
        summary: "20-core Intel Core Ultra workstation with 64 GB DDR5 and 16 GB GDDR7 GPU for heavy productivity.",
        parts: { cpu: "intel-core-ultra-7-265k", motherboard: "asrock-z890-pro-a-wifi", gpu: "nvidia-rtx-5060-ti-16gb", ram: "kingston-fury-beast-64gb-ddr5", storage: "samsung-990-pro-2tb", psu: "corsair-rm850x-shift-atx3", cooler: "arctic-liquid-freezer-iii-360", case: "corsair-4000d-airflow" },
      },
    ];
  }

  if (goal === "creator") {
    return [
      {
        name: "Starter Video & Code Station",
        tierLabel: "Entry Creator",
        summary: "14-core Quick Sync CPU plus an AV1-ready RTX 5060 for smooth 1080p timelines.",
        parts: { cpu: "intel-core-i5-14600k", motherboard: "gigabyte-b760m-ds3h-ddr4", gpu: "nvidia-rtx-5060-8gb", ram: "gskill-ripjaws-v-32gb-ddr4", storage: "wd-blue-sn580-1tb", psu: "cooler-master-mwe-gold-650", cooler: "thermalright-peerless-assassin-120-se", case: "cooler-master-masterbox-q300l" },
      },
      {
        name: "12-Core 4K Editing & Coding",
        tierLabel: "Mid-Range Creator",
        summary: "12-core Zen 5 CPU, 64 GB DDR5, and 16 GB RTX 5060 Ti built for Premiere, DaVinci, and Docker.",
        parts: { cpu: "amd-ryzen-9-9900x", motherboard: "gigabyte-x870-aorus-elite-wifi7", gpu: "nvidia-rtx-5060-ti-16gb", ram: "kingston-fury-beast-64gb-ddr5", storage: "samsung-990-pro-2tb", psu: "corsair-rm850x-shift-atx3", cooler: "thermalright-peerless-assassin-120-se", case: "fractal-design-pop-air" },
      },
      {
        name: "Pro 3D & Video Workstation",
        tierLabel: "High-End Creator",
        summary: "20-core Ultra 7 paired with RTX 5070 Ti 16 GB, 64 GB DDR5, and 360 mm AIO liquid cooling.",
        parts: { cpu: "intel-core-ultra-7-265k", motherboard: "asrock-z890-pro-a-wifi", gpu: "nvidia-rtx-5070-ti-16gb", ram: "kingston-fury-beast-64gb-ddr5", storage: "samsung-990-pro-2tb", psu: "corsair-rm850x-shift-atx3", cooler: "arctic-liquid-freezer-iii-360", case: "lian-li-lancool-216" },
      },
      {
        name: "Heavy Workstation & Local AI",
        tierLabel: "Flagship Creator",
        summary: "24-core Ultra 9, 128 GB DDR5, RTX 5090 32 GB, PCIe 5.0 SSD, and 1200 W ATX 3.1 power.",
        parts: { cpu: "intel-core-ultra-9-285k", motherboard: "asrock-z890-pro-a-wifi", gpu: "nvidia-rtx-5090-32gb", ram: "corsair-dominator-4x32-128gb-ddr5", storage: "crucial-t700-2tb-gen5", psu: "seasonic-vertex-gx-1200-atx3", cooler: "arctic-liquid-freezer-iii-360", case: "lian-li-lancool-216" },
      },
    ];
  }

  if (goal === "compact") {
    return [
      {
        name: "Compact Mini-ITX 1080p",
        tierLabel: "Entry Mini-ITX",
        summary: "Small-footprint Fractal Terra build with efficient AM5 CPU, SFX Platinum PSU, and RTX 5060.",
        parts: { cpu: "amd-ryzen-5-9600x", motherboard: "asrock-b650i-lightning-wifi", gpu: "nvidia-rtx-5060-8gb", ram: "crucial-pro-32gb-ddr5-5600", storage: "wd-blue-sn580-1tb", psu: "corsair-sf750-sfx-atx3", cooler: "noctua-nh-l9a-low-profile", case: "fractal-design-terra-itx" },
      },
      {
        name: "Compact Mini-ITX 1440p",
        tierLabel: "Mid-Range Mini-ITX",
        summary: "2-slot SFF-Ready RTX 5070 packed inside a sleek desk-friendly Mini-ITX chassis.",
        parts: { cpu: "amd-ryzen-5-9600x", motherboard: "asrock-b650i-lightning-wifi", gpu: "nvidia-rtx-5070-12gb", ram: "gskill-flare-x5-32gb-ddr5-6000", storage: "samsung-990-pro-2tb", psu: "corsair-sf750-sfx-atx3", cooler: "noctua-nh-l9a-low-profile", case: "fractal-design-terra-itx" },
      },
      {
        name: "Flagship Mini-ITX Powerhouse",
        tierLabel: "High-End Mini-ITX",
        summary: "Cool 65 W 8-core Zen 5 CPU, 64 GB DDR5, and 16 GB RTX 5070 Ti inside a tiny SFX case.",
        parts: { cpu: "amd-ryzen-7-9700x", motherboard: "asrock-b650i-lightning-wifi", gpu: "nvidia-rtx-5070-ti-16gb", ram: "kingston-fury-beast-64gb-ddr5", storage: "samsung-990-pro-2tb", psu: "corsair-sf750-sfx-atx3", cooler: "noctua-nh-l9a-low-profile", case: "fractal-design-terra-itx" },
      },
    ];
  }

  return [
    {
      name: "Entry 1080p Gaming",
      tierLabel: "Entry Gaming",
      summary: "Value AM4 chip and Radeon RX 7600 built for crisp 1080p gaming on a tight budget.",
      parts: { cpu: "amd-ryzen-5-5600", motherboard: "msi-b550m-pro-vdh-wifi", gpu: "sapphire-pulse-rx-7600", ram: "corsair-vengeance-lpx-16gb-ddr4", storage: "wd-blue-sn580-1tb", psu: "cooler-master-mwe-gold-650", cooler: "thermalright-peerless-assassin-120-se", case: "cooler-master-masterbox-q300l" },
    },
    {
      name: "1080p / Starter 1440p Gaming",
      tierLabel: "Value AM5 Gaming",
      summary: "Upgradeable AM5 DDR5 rig with 32 GB RAM and a 16 GB RX 9060 XT for smooth modern titles.",
      parts: { cpu: "amd-ryzen-5-7600x", motherboard: "msi-mag-b650m-mortar-wifi", gpu: "amd-rx-9060-xt-16gb", ram: "crucial-pro-32gb-ddr5-5600", storage: "wd-blue-sn580-1tb", psu: "cooler-master-mwe-gold-650", cooler: "thermalright-peerless-assassin-120-se", case: "fractal-design-pop-air" },
    },
    {
      name: "Sweet-Spot 1440p Gaming",
      tierLabel: "Mid-Range Gaming",
      summary: "Zen 5 6-core chip paired with NVIDIA RTX 5070 12 GB, 32 GB EXPO DDR5, and a 2 TB NVMe SSD.",
      parts: { cpu: "amd-ryzen-5-9600x", motherboard: "gigabyte-x870-aorus-elite-wifi7", gpu: "nvidia-rtx-5070-12gb", ram: "gskill-flare-x5-32gb-ddr5-6000", storage: "samsung-990-pro-2tb", psu: "corsair-rm850x-shift-atx3", cooler: "thermalright-peerless-assassin-120-se", case: "fractal-design-pop-air" },
    },
    {
      name: "High-FPS 1440p / 4K Gaming",
      tierLabel: "High-End Gaming",
      summary: "3D V-Cache Ryzen 7 7800X3D paired with 16 GB Radeon RX 9070 XT and 850 W ATX 3.1 PSU.",
      parts: { cpu: "amd-ryzen-7-7800x3d", motherboard: "gigabyte-x870-aorus-elite-wifi7", gpu: "amd-rx-9070-xt-16gb", ram: "gskill-flare-x5-32gb-ddr5-6000", storage: "samsung-990-pro-2tb", psu: "corsair-rm850x-shift-atx3", cooler: "thermalright-peerless-assassin-120-se", case: "lian-li-lancool-216" },
    },
    {
      name: "Enthusiast 1440p / 4K Gaming",
      tierLabel: "Enthusiast Gaming",
      summary: "Ryzen 7 9800X3D, X870 Wi-Fi 7 board, RTX 5070 Ti 16 GB, and 360 mm liquid cooling.",
      parts: { cpu: "amd-ryzen-7-9800x3d", motherboard: "gigabyte-x870-aorus-elite-wifi7", gpu: "nvidia-rtx-5070-ti-16gb", ram: "gskill-flare-x5-32gb-ddr5-6000", storage: "samsung-990-pro-2tb", psu: "corsair-rm850x-shift-atx3", cooler: "arctic-liquid-freezer-iii-360", case: "lian-li-lancool-216" },
    },
    {
      name: "4K Ultra Gaming",
      tierLabel: "Ultra 4K Gaming",
      summary: "Ryzen 7 9800X3D, RTX 5080 16 GB GDDR7, 64 GB DDR5, and a whisper-quiet 1000 W ATX 3.0 PSU.",
      parts: { cpu: "amd-ryzen-7-9800x3d", motherboard: "gigabyte-x870-aorus-elite-wifi7", gpu: "nvidia-rtx-5080-16gb", ram: "kingston-fury-beast-64gb-ddr5", storage: "samsung-990-pro-2tb", psu: "bequiet-pure-power-12m-1000w", cooler: "arctic-liquid-freezer-iii-360", case: "lian-li-lancool-216" },
    },
    {
      name: "Flagship 4K & AI Rig",
      tierLabel: "Flagship Build",
      summary: "16-core Ryzen 9 9950X3D, RTX 5090 32 GB, PCIe 5.0 NVMe SSD, and 1200 W ATX 3.1 power.",
      parts: { cpu: "amd-ryzen-9-9950x3d", motherboard: "gigabyte-x870-aorus-elite-wifi7", gpu: "nvidia-rtx-5090-32gb", ram: "kingston-fury-beast-64gb-ddr5", storage: "crucial-t700-2tb-gen5", psu: "seasonic-vertex-gx-1200-atx3", cooler: "arctic-liquid-freezer-iii-360", case: "lian-li-lancool-216" },
    },
  ];
}

/**
 * Authoritative budget-compliant Quick Build generator.
 * Picks the strongest compatible blueprint whose actual calculated regional delivered
 * total is <= targetBudgetLocal. Never claims an over-budget build is within budget.
 */
export function generateRegionalQuickBuild(
  rawBudgetLocal: number,
  goal: QuickBuildGoal,
  catalog: PcPartRecord[],
  market: MarketConfig,
  retailers: RetailerConfig[],
  dbOffers: ProductOfferRecord[] = [],
  fx?: ExchangeRateInfo | Record<string, number>,
): RegionalQuickBuildResult {
  const rate = getFxRate(market.currency_code, fx);
  const minBudget = roundLocalPrice(200 * rate, market.currency_code);
  const maxBudget = roundLocalPrice(20000 * rate, market.currency_code);
  const safeInput = Number.isFinite(rawBudgetLocal) && rawBudgetLocal > 0 ? rawBudgetLocal : roundLocalPrice(2200 * rate, market.currency_code);
  const targetBudgetLocal = Math.max(minBudget, Math.min(maxBudget, Math.round(safeInput)));

  const availableSlugs = new Set(catalog.map((p) => p.slug));
  const blueprints = getOrderedBlueprints(goal);

  const evaluateCandidate = (bp: CandidateBlueprint) => {
    const parts: PcBuildPartsMap = {};
    for (const cat of ALL_PART_CATEGORIES.map((c) => c.key)) {
      const s = bp.parts[cat];
      if (s && availableSlugs.has(s)) parts[cat] = s;
    }
    for (const req of REQUIRED_CATEGORIES) {
      if (!parts[req]) {
        const fb = catalog
          .filter((p) => p.category === req)
          .sort((a, b) => a.price_usd - b.price_usd)[0];
        if (fb) parts[req] = fb.slug;
      }
    }
    for (let pass = 0; pass < 6; pass += 1) {
      const check = evaluatePcBuild(parts, catalog);
      const fixable = check.issues.find((i) => i.severity === "error" && i.fix);
      if (!fixable || !fixable.fix) break;
      parts[fixable.fix.category] = fixable.fix.replacementSlug;
    }
    const report = evaluatePcBuild(parts, catalog);
    const buildSummary = calculateAuthoritativeBuildTotal(parts, catalog, market, retailers, dbOffers, fx);
    return { bp, parts, report, buildSummary };
  };

  const candidates = blueprints.map(evaluateCandidate);
  // Pick the highest-tier candidate whose ACTUAL regional total fits <= targetBudgetLocal.
  const priced = candidates.filter((c) => c.buildSummary.unavailableCategories.length === 0);
  const buyable = priced.length > 0 ? priced : candidates;
  const fitting = buyable.filter((c) => c.buildSummary.totalLocal <= targetBudgetLocal);
  const chosen =
    fitting.length > 0
      ? fitting.sort((a, b) => b.buildSummary.totalLocal - a.buildSummary.totalLocal)[0]
      : buyable.sort((a, b) => a.buildSummary.totalLocal - b.buildSummary.totalLocal)[0];

  const actualTotalLocal = chosen.buildSummary.totalLocal;
  const withinBudget = actualTotalLocal <= targetBudgetLocal;
  const overBudgetByLocal = withinBudget ? 0 : Math.round((actualTotalLocal - targetBudgetLocal) * 100) / 100;

  return {
    name: chosen.bp.name,
    goal,
    marketCode: market.country_code,
    currencyCode: market.currency_code,
    currencySymbol: market.currency_symbol,
    targetBudgetLocal,
    actualTotalLocal,
    withinBudget,
    overBudgetByLocal,
    tierLabel: chosen.bp.tierLabel,
    summary: withinBudget
      ? chosen.bp.summary
      : `${chosen.bp.summary} Note: Lowest compatible ${goal} build in ${market.name} is estimated at ${formatMoney(actualTotalLocal, market.currency_code, market.currency_symbol)}, which is ${formatMoney(overBudgetByLocal, market.currency_code, market.currency_symbol)} above your target budget. Consider a Study / Office iGPU build to lower cost.`,
    parts: chosen.parts,
    report: chosen.report,
    buildSummary: chosen.buildSummary,
  };
}
