import { CHECKED_PRICES, SOLD_OUT } from "@/lib/data/checked-prices";
import { MORE_PRICES } from "@/lib/data/more-parts";
import type { PcPartCategory } from "@/lib/supabase/database.types";

// ---------- Applying stored prices to the catalog ----------

export type CurrentPartPrice = {
  part_id: string;
  price_usd: number;
  previous_price_usd: number | null;
  retailer_name: string;
  observed_at: string;
};

export type LivePriceFields = {
  /** Launch MSRP, kept when `price_usd` has been replaced by a real store price. */
  msrp_usd?: number;
  previous_price_usd?: number | null;
  price_retailer?: string;
  price_checked_at?: string;
  /** No store has it new, so no price is shown. */
  sold_out?: boolean;
  /** `price_usd` started as a store price because the launch price isn't known. */
  no_launch_price?: boolean;
};

/**
 * Replaces the launch price with the newest real one: from the daily job, or else from the prices
 * checked by hand. Parts without either keep their launch price.
 */
export function applyLivePrices<T extends { id: string; slug?: string; price_usd: number }>(
  catalog: T[],
  prices: CurrentPartPrice[] | null | undefined,
): (T & LivePriceFields)[] {
  const byId = new Map((prices ?? []).map((p) => [p.part_id, p]));
  return catalog.map((part) => {
    const msrp_usd = Number(part.price_usd);
    const live = byId.get(part.id);
    const checked = part.slug ? CHECKED_PRICES[part.slug] ?? MORE_PRICES[part.slug] : undefined;
    if (live && !(checked && checked.date > live.observed_at.slice(0, 10))) {
      return {
        ...part,
        msrp_usd,
        price_usd: Number(live.price_usd),
        previous_price_usd: live.previous_price_usd === null ? null : Number(live.previous_price_usd),
        price_retailer: live.retailer_name,
        price_checked_at: live.observed_at,
      };
    }
    if (checked) {
      return {
        ...part,
        msrp_usd,
        price_usd: checked.usd,
        previous_price_usd: null,
        price_retailer: checked.store,
        price_checked_at: `${checked.date}T00:00:00Z`,
      };
    }
    const standIn = part.slug ? SOLD_OUT[part.slug] : undefined;
    return standIn ? { ...part, msrp_usd, price_usd: standIn, sold_out: true } : part;
  });
}

// ---------- Matching shopping results to catalog parts ----------

export type MatchablePart = {
  category: PcPartCategory;
  brand: string;
  model: string;
  price_usd: number;
  /** How many fans are in the box. */
  specs?: { fanCount?: number };
};

export type ShoppingResult = {
  title?: string;
  source?: string;
  extracted_price?: number;
  price?: string;
  second_hand_condition?: string;
};

export type MatchedOffer = {
  retailerSlug: string;
  retailerName: string;
  title: string;
  priceUsd: number;
  isExactMatch: boolean;
};

/** Anchored, so marketplace sellers ("Newegg.com - SomeSeller") are never trusted. */
const TRUSTED_RETAILERS: { pattern: RegExp; slug: string; name: string }[] = [
  { pattern: /^newegg(\.com)?$/i, slug: "newegg-us", name: "Newegg" },
  { pattern: /^amazon(\.com)?$/i, slug: "amazon-us", name: "Amazon US" },
  { pattern: /^best buy$/i, slug: "bestbuy-us", name: "Best Buy" },
  { pattern: /^b&h( photo.*)?$/i, slug: "bhphoto-us", name: "B&H Photo" },
  { pattern: /^micro ?center$/i, slug: "microcenter-us", name: "Micro Center" },
];

const REJECT_ALWAYS =
  /\b(used|renewed|refurb\w*|pre[\s-]?owned|open[\s-]?box|for parts|bundle|combo|laptops?|notebook|so-?dimm|prebuilt|gaming (pc|desktop|computer)|desktop (pc|computer)|water ?block|backplate|replacement|enclosure)\b/i;

/** Words that make a different, differently priced product when the model lacks them. */
const VARIANT_WORDS = ["ti", "super", "xt", "xtx", "gre", "pro", "plus", "max", "evo", "mini", "lite", "xl", "ii"];

/** Marketing/spec words stores often omit, so their absence proves nothing. */
const OPTIONAL_WORDS =
  /^(nvme|pcie|sata|atx|sfx|mini-itx|micro-atx|mid-tower|mesh|compact|full|modular|bronze|platinum|hard|drive|80\+|low|profile|gddr\d\w?|cl\d+|\d(\.\d)?"?)$/i;

function wordPattern(word: string): RegExp {
  const unit = word.match(/^(\d+)(gb|tb|w)$/i);
  let body: string;
  if (unit) {
    body = `${unit[1]}\\s*${unit[2].toLowerCase() === "w" ? "w(?:atts?)?" : unit[2]}`;
  } else if (/^wifi\d?$/i.test(word)) {
    body = `wi-?fi\\s*${word.slice(4)}`;
  } else {
    body = word.split(/[^a-z0-9]+/i).filter(Boolean).join("[\\s._-]*");
    if (/^\d{4}$/.test(word)) body += "(?:\\s*(?:mhz|mt/?s))?";
  }
  return new RegExp(`(?:^|[^a-z0-9])${body}(?![a-z0-9])`, "i");
}

function requiredWords(part: MatchablePart): string[] {
  const words = part.model
    .replace(/\([^)]*\)/g, " ")
    .replace(/DDR(\d)-(\d{4})/i, "DDR$1 $2")
    .split(/\s+/)
    .filter(Boolean);
  // "Pure Rock 2" and "Pure Power 12 M" need their numbers; "PCIe 4.0" does not.
  const keepsNumbers = part.category === "cooler" || part.category === "cpu";
  const kept = words.filter(
    (w) => (keepsNumbers && /^\d+$/.test(w)) || !(OPTIONAL_WORDS.test(w) || (part.category === "psu" && /^gold$/i.test(w)) || /^\d+-pack$/i.test(w)),
  );
  // "CX550 550W": the wattage only repeats the model number.
  return kept.filter((w) => {
    const watts = w.match(/^(\d+)W$/i)?.[1];
    return !watts || !kept.some((other) => other !== w && other.includes(watts));
  });
}

/** Fans in the box: "3-Pack", "3 Pack", "pack of 3" or "(3 PCS)"; one when nothing is said. */
function packSize(title: string): number {
  const found = title.match(/(\d+)[\s-]*(?:packs?|pcs|pieces)\b|\bpack of (\d+)/i) ?? title.match(/\b(triple|dual|twin)[\s-]*pack/i);
  if (!found) return 1;
  const word = found[1]?.toLowerCase();
  return word === "triple" ? 3 : word === "dual" || word === "twin" ? 2 : Number(found[1] ?? found[2]);
}

/** A listing that names more of another part's model ("North XL") belongs to that part, not to this one ("North"). */
function fitsAnotherPartBetter(part: MatchablePart, title: string, catalog: MatchablePart[]): boolean {
  const detail = requiredWords(part).join(" ").length;
  return catalog.some(
    (other) =>
      other.category === part.category &&
      (other.brand !== part.brand || other.model !== part.model) &&
      requiredWords(other).join(" ").length > detail &&
      matchTitle(other, title) === "exact",
  );
}

function matchTitle(part: MatchablePart, rawTitle: string): "exact" | "near" | null {
  if (REJECT_ALWAYS.test(rawTitle)) return null;
  if (part.category === "cpu" && /motherboard/i.test(rawTitle)) return null;
  const title = rawTitle.replace(/80\s*\+|80[\s-]*plus/gi, " ").replace(/mini[\s-]*itx/gi, " ");
  const has = (word: string) => wordPattern(word).test(title);

  const words = requiredWords(part);
  const brand = part.brand.split("/")[0].trim();
  // Stores rarely spell out "Western Digital"
  const hasBrand = brand === "Western Digital" ? /\b(?:wd|western digital)/i.test(title) : has(brand);

  const modelWords = part.model.toLowerCase().split(/[^a-z0-9]+/);
  if (VARIANT_WORDS.some((v) => !modelWords.includes(v) && has(v))) return null;

  if (part.category === "fan" && packSize(title) !== (part.specs?.fanCount ?? 1)) return null;

  if (part.category === "ram") {
    // "64GB (2x32GB)" contains "32GB" too, so the largest size named must be the kit total.
    const sizes = [...title.matchAll(/(\d+)\s*GB/gi)].map((m) => Number(m[1]));
    if (Math.max(0, ...sizes) !== Number(part.model.match(/(\d+)GB/i)?.[1])) return null;
  }

  if (part.category === "gpu") {
    // Same chip and memory from another card maker is a fair price, but only a near match.
    const chip = part.model.match(/(?:RTX|RX|Arc)\s+\w*\d+\w*(?:\s+(?:Ti|SUPER|XT))?/i)?.[0];
    const memory = part.model.match(/\d+GB/i)?.[0];
    if (!chip || !memory || !has(chip) || !has(memory)) return null;
    return hasBrand && words.every(has) ? "exact" : "near";
  }

  return hasBrand && words.every(has) ? "exact" : null;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Cheapest new-condition match per trusted store, cheapest first.
 * Returns nothing rather than guessing when no store clearly sells the part.
 */
export function matchShoppingResults(
  part: MatchablePart,
  results: ShoppingResult[],
  catalog: MatchablePart[] = [],
): MatchedOffer[] {
  const msrp = Number(part.price_usd);
  const candidates: MatchedOffer[] = [];

  for (const result of results) {
    const price = result.extracted_price;
    if (!result.title || !result.source || typeof price !== "number" || result.second_hand_condition) continue;
    if (result.price && !result.price.trim().startsWith("$")) continue;
    // Far outside any plausible market swing means the wrong product.
    if (price < msrp * 0.35 || price > msrp * 8) continue;
    const retailer = TRUSTED_RETAILERS.find((r) => r.pattern.test(result.source!.trim()));
    const match = retailer && matchTitle(part, result.title);
    if (!retailer || !match || fitsAnotherPartBetter(part, result.title, catalog)) continue;
    candidates.push({
      retailerSlug: retailer.slug,
      retailerName: retailer.name,
      title: result.title,
      priceUsd: Math.round(price * 100) / 100,
      isExactMatch: match === "exact",
    });
  }

  if (candidates.length === 0) return [];
  const floor = median(candidates.map((c) => c.priceUsd)) * 0.55;
  const perStore = new Map<string, MatchedOffer>();
  for (const c of candidates.filter((x) => x.priceUsd >= floor)) {
    const current = perStore.get(c.retailerSlug);
    if (!current || c.priceUsd < current.priceUsd) perStore.set(c.retailerSlug, c);
  }
  return [...perStore.values()].sort((a, b) => a.priceUsd - b.priceUsd);
}

/** The day's slice of the catalog, so every part is refreshed once per full rotation. */
export function pickDailyBatch<T>(items: T[], size: number, dayNumber: number): T[] {
  if (items.length <= size) return items;
  const batches = Math.ceil(items.length / size);
  const start = (dayNumber % batches) * size;
  return items.slice(start, start + size);
}
