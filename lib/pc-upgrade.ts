import {
  ALL_PART_CATEGORIES,
  hasFullSpecs,
  evaluateStructuredCompatibility,
  type PcPartRecord,
} from "@/lib/pc-compatibility";
import { getOffersForPart, DEFAULT_MARKETS, DEFAULT_RETAILERS } from "@/lib/pc-pricing";
import type {
  CustomPartSpec,
  DependentUpgradeItem,
  ExchangeRateInfo,
  ExistingPcProfileData,
  MarketConfig,
  PriceStatus,
  ProductOfferRecord,
  RetailerConfig,
  ReusablePartNote,
  UpgradeAnalysisResult,
  UpgradeProposal,
} from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

function getPartPrice(
  part: PcPartRecord,
  market: MarketConfig,
  retailers: RetailerConfig[],
  dbOffers: ProductOfferRecord[],
  fx?: ExchangeRateInfo | Record<string, number>,
): { priceLocal: number | null; status: PriceStatus } {
  const offers = getOffersForPart(part, market, retailers, dbOffers, fx);
  const best = offers.find((o) => o.isBestValue) ?? offers[0];
  if (!best || best.priceStatus === "unavailable" || best.deliveredTotalLocal === null) {
    return { priceLocal: null, status: "unavailable" };
  }
  return { priceLocal: best.deliveredTotalLocal, status: best.priceStatus };
}

export function analyzePcUpgrade(
  existingPc: ExistingPcProfileData,
  proposal: UpgradeProposal,
  catalog: PcPartRecord[],
  market: MarketConfig = DEFAULT_MARKETS[0],
  retailers: RetailerConfig[] = DEFAULT_RETAILERS,
  dbOffers: ProductOfferRecord[] = [],
  fx?: ExchangeRateInfo | Record<string, number>,
): UpgradeAnalysisResult {
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const mergedParts: PcBuildPartsMap = { ...existingPc.parts };
  const mergedCustomParts: Partial<Record<PcPartCategory, CustomPartSpec>> = {
    ...(existingPc.customParts ?? {}),
  };

  if (proposal.targetCustom) {
    delete mergedParts[proposal.category];
    mergedCustomParts[proposal.category] = proposal.targetCustom;
  } else {
    delete mergedCustomParts[proposal.category];
    mergedParts[proposal.category] = proposal.targetSlug;
  }

  const report = evaluateStructuredCompatibility(mergedParts, catalog, mergedCustomParts);

  const labelFor = (cat: PcPartCategory): string => {
    const custom = mergedCustomParts[cat];
    if (custom) return custom.label;
    const slug = mergedParts[cat];
    const p = slug ? bySlug.get(slug) : undefined;
    return p ? `${p.brand} ${p.model}` : "Not set";
  };

  const prevLabelFor = (cat: PcPartCategory): string => {
    const custom = existingPc.customParts?.[cat];
    if (custom) return custom.label;
    const slug = existingPc.parts[cat];
    const p = slug ? bySlug.get(slug) : undefined;
    return p ? `${p.brand} ${p.model}` : "None";
  };

  // Identify reusable parts (everything not being replaced that isn't incompatible)
  const reusableParts: ReusablePartNote[] = [];
  for (const meta of ALL_PART_CATEGORIES) {
    const cat = meta.key;
    if (cat === proposal.category) continue;
    const hasExisting = Boolean(existingPc.parts[cat] || existingPc.customParts?.[cat]);
    if (!hasExisting) continue;
    const st = report.slotStatus4[cat];
    if (st === "incompatible" || st === "empty") continue;

    const reason =
      st === "compatible"
        ? `Fully compatible with your planned ${proposal.category.toUpperCase()} upgrade — no replacement needed.`
        : st === "conditional"
          ? `Reusable with a minor condition (e.g., BIOS update, XMP/EXPO, or adapter). Check the yellow notes.`
          : `Likely reusable, but one or more dimensions/connectors need manual verification before buying.`;
    reusableParts.push({
      category: cat,
      label: prevLabelFor(cat),
      status: st,
      reason,
    });
  }

  // Work out what else has to change. The chosen part stays put; every clash is settled by swapping
  // another part, until the whole PC works together or nothing sensible is left to swap.
  const dependentMap = new Map<PcPartCategory, DependentUpgradeItem>();
  const planParts: PcBuildPartsMap = { ...mergedParts };
  const planCustom = { ...mergedCustomParts };
  const incompatibleIn = (parts: PcBuildPartsMap, custom: typeof planCustom) =>
    evaluateStructuredCompatibility(parts, catalog, custom).byStatus.incompatible;

  const maySwap = (cat: PcPartCategory) => {
    if (cat === proposal.category || cat === "gpu" || cat === "storage") return false;
    // A new processor only makes sense when the motherboard changes, never to suit a cooler or power supply
    if (cat === "cpu") return proposal.category === "motherboard" || dependentMap.has("motherboard");
    return true;
  };

  const pickReplacement = (cat: PcPartCategory): PcPartRecord | undefined => {
    const custom = { ...planCustom };
    delete custom[cat];
    const settled = new Set<PcPartCategory>([proposal.category, ...dependentMap.keys()]);
    const current = existingPc.parts[cat] ? bySlug.get(existingPc.parts[cat]) : undefined;
    return catalog
      .filter((p) => p.category === cat && !p.sold_out && hasFullSpecs(p))
      .map((part) => {
        const { incompatible, conditional } = evaluateStructuredCompatibility({ ...planParts, [cat]: part.slug }, catalog, custom).byStatus;
        const clashes = incompatible.filter((f) => f.affectedCategories.includes(cat));
        return {
          part,
          withSettled: clashes.filter((f) => f.affectedCategories.some((c) => c !== cat && settled.has(c))).length,
          clashes: clashes.length,
          // Such as needing an adapter for the new graphics card's power plug
          caveats: conditional.filter((f) => f.affectedCategories.includes(cat) && f.affectedCategories.includes(proposal.category)).length,
          // Don't suggest less memory, or a much weaker processor, than the PC has now
          downgrade: cat === "ram" && (part.specs.capacityGb ?? 0) < (current?.specs.capacityGb ?? 0) ? 1 : 0,
          cost: cat === "cpu" && current ? Math.abs(part.price_usd - current.price_usd) : part.price_usd,
        };
      })
      .filter((c) => c.withSettled === 0)
      .sort((a, b) => a.clashes - b.clashes || a.downgrade - b.downgrade || a.caveats - b.caveats || a.cost - b.cost)[0]?.part;
  };

  for (let step = 0; step < 12; step += 1) {
    const before = incompatibleIn(planParts, planCustom);
    let swapped = false;
    for (const finding of before) {
      // Parts not yet touched first, so one swap isn't undone by the next
      const options = finding.affectedCategories
        .filter(maySwap)
        .sort((a, b) => Number(dependentMap.has(a)) - Number(dependentMap.has(b)));
      for (const cat of options) {
        const part = pickReplacement(cat);
        if (!part || part.slug === planParts[cat]) continue;
        const nextCustom = { ...planCustom };
        delete nextCustom[cat];
        const stillThere = incompatibleIn({ ...planParts, [cat]: part.slug }, nextCustom).some((f) => f.rule_id === finding.rule_id);
        if (stillThere) continue;
        planParts[cat] = part.slug;
        delete planCustom[cat];
        const priceInfo = getPartPrice(part, market, retailers, dbOffers, fx);
        dependentMap.set(cat, {
          category: cat,
          currentLabel: prevLabelFor(cat),
          recommendedSlug: part.slug,
          recommendedLabel: `${part.brand} ${part.model}`,
          reason: finding.title,
          estimatedPriceLocal: priceInfo.priceLocal,
          priceStatus: priceInfo.status,
        });
        swapped = true;
        break;
      }
      if (swapped) break;
    }
    if (!swapped) break;
  }
  const unsolved = incompatibleIn(planParts, planCustom);
  if (unsolved.some((f) => f.affectedCategories.includes(proposal.category))) {
    // The chosen part itself can't work here, so a shopping list would only mislead
    dependentMap.clear();
  }

  const dependentUpgrades = Array.from(dependentMap.values());
  const targetPart = !proposal.targetCustom ? bySlug.get(proposal.targetSlug) : undefined;
  const targetPriceInfo = targetPart
    ? getPartPrice(targetPart, market, retailers, dbOffers, fx)
    : { priceLocal: null, status: "unavailable" as PriceStatus };
  const dependentTotalLocal = dependentUpgrades.reduce(
    (sum, d) => sum + (d.estimatedPriceLocal ?? 0),
    0,
  );
  const combinedTotalLocal =
    targetPriceInfo.priceLocal === null ? null : targetPriceInfo.priceLocal + dependentTotalLocal;

  // Slot visual statuses for the Exploded PC Case Diagram
  const slotVisualStatus: UpgradeAnalysisResult["slotVisualStatus"] = {
    cpu: "empty",
    motherboard: "empty",
    gpu: "empty",
    ram: "empty",
    storage: "empty",
    psu: "empty",
    cooler: "empty",
    case: "empty",
    hdd: "empty",
    fan: "empty",
  };
  for (const meta of ALL_PART_CATEGORIES) {
    const cat = meta.key;
    const st = report.slotStatus4[cat];
    if (st === "empty") {
      slotVisualStatus[cat] = "empty";
    } else if (st === "incompatible") {
      slotVisualStatus[cat] = "incompatible";
    } else if (st === "needs_verification") {
      slotVisualStatus[cat] = "needs_verification";
    } else if (st === "conditional") {
      slotVisualStatus[cat] = "conditional";
    } else if (cat === proposal.category) {
      slotVisualStatus[cat] = "upgraded_ok";
    } else {
      slotVisualStatus[cat] = "reusable";
    }
  }

  const targetName = labelFor(proposal.category);
  let headline = `Drop-in upgrade: ${targetName} fits!`;
  let summary = `${reusableParts.length} existing part(s) can be reused cleanly without extra replacements.`;
  if (report.overallStatus === "incompatible") {
    headline = dependentUpgrades.length > 0 ? `Extra part(s) needed for ${targetName}` : `${targetName} won't work in this PC`;
    summary =
      dependentUpgrades.length > 0
        ? `This upgrade triggers ${report.byStatus.incompatible.length} conflict(s). See the ${dependentUpgrades.length} required companion upgrade(s) below.`
        : `${targetName} doesn't suit the rest of your PC, and swapping other parts won't fix it. Pick a different ${proposal.category.toUpperCase()}.`;
  } else if (report.overallStatus === "needs_verification") {
    headline = `Verify missing specs before ordering ${targetName}`;
    summary = `${report.byStatus.needs_verification.length} check(s) could not be confirmed automatically because part dimensions or connectors are missing.`;
  } else if (report.overallStatus === "conditional") {
    headline = `Compatible with minor conditions`;
    summary = `${targetName} works with your current build — review the ${report.byStatus.conditional.length} setup/BIOS note(s) below.`;
  }

  return {
    overallStatus: report.overallStatus,
    headline,
    summary,
    mergedParts,
    mergedCustomParts,
    findingsByStatus: report.byStatus,
    reusableParts,
    dependentUpgrades,
    targetPriceLocal: targetPriceInfo.priceLocal,
    targetPriceStatus: targetPriceInfo.status,
    dependentTotalLocal,
    combinedTotalLocal,
    currencyCode: market.currency_code,
    currencySymbol: market.currency_symbol,
    slotVisualStatus,
  };
}
