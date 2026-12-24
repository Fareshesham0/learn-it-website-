import {
  ALL_PART_CATEGORIES,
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

  // Cheapest part that works with the planned upgrade, preferring one that clashes with nothing else either
  const findCompanion = (cat: PcPartCategory): PcPartRecord | undefined => {
    const otherCustom = { ...mergedCustomParts };
    delete otherCustom[cat];
    return catalog
      .filter((p) => p.category === cat)
      .map((part) => {
        const { incompatible } = evaluateStructuredCompatibility({ ...mergedParts, [cat]: part.slug }, catalog, otherCustom).byStatus;
        const about = (c: PcPartCategory) => incompatible.filter((f) => f.affectedCategories.includes(c));
        return { part, worksWithUpgrade: !about(cat).some((f) => f.affectedCategories.includes(proposal.category)), clashes: about(cat).length };
      })
      .filter((c) => c.worksWithUpgrade)
      .sort((a, b) => a.clashes - b.clashes || a.part.price_usd - b.part.price_usd)[0]?.part;
  };

  // Deterministic dependent upgrades from auto-fixable incompatibilities
  const dependentMap = new Map<PcPartCategory, DependentUpgradeItem>();
  for (const finding of report.byStatus.incompatible) {
    if (!finding.fix) continue;
    // Do not suggest replacing the target part the user specifically picked
    if (finding.fix.category === proposal.category) {
      // Find the other affected category if we can recommend replacing the old component instead
      const otherCat = finding.affectedCategories.find((c) => c !== proposal.category);
      if (!otherCat || dependentMap.has(otherCat)) continue;
      const alt = findCompanion(otherCat);
      if (alt) {
        const priceInfo = getPartPrice(alt, market, retailers, dbOffers, fx);
        dependentMap.set(otherCat, {
          category: otherCat,
          currentLabel: prevLabelFor(otherCat),
          recommendedSlug: alt.slug,
          recommendedLabel: `${alt.brand} ${alt.model}`,
          reason: finding.title,
          estimatedPriceLocal: priceInfo.priceLocal,
          priceStatus: priceInfo.status,
        });
      }
      continue;
    }

    if (dependentMap.has(finding.fix.category)) continue;
    const rep = bySlug.get(finding.fix.replacementSlug);
    const priceInfo = rep
      ? getPartPrice(rep, market, retailers, dbOffers, fx)
      : { priceLocal: null, status: "unavailable" as PriceStatus };
    dependentMap.set(finding.fix.category, {
      category: finding.fix.category,
      currentLabel: prevLabelFor(finding.fix.category),
      recommendedSlug: finding.fix.replacementSlug,
      recommendedLabel: finding.fix.replacementName,
      reason: finding.fix.reason,
      estimatedPriceLocal: priceInfo.priceLocal,
      priceStatus: priceInfo.status,
    });
  }

  // Secondary cascade: if we added a dependent motherboard upgrade with a different DDR type, suggest RAM too!
  const depMobo = dependentMap.get("motherboard");
  if (depMobo) {
    const newMobo = bySlug.get(depMobo.recommendedSlug);
    const curRam = existingPc.parts.ram ? bySlug.get(existingPc.parts.ram) : undefined;
    if (newMobo && curRam && curRam.specs.ramType !== newMobo.specs.ramType && !dependentMap.has("ram")) {
      const fixRam = catalog
        .filter((p) => p.category === "ram" && p.specs.ramType === newMobo.specs.ramType)
        // Don't suggest less memory than the PC has now, unless nothing bigger exists
        .sort((a, b) => {
          const enough = (p: PcPartRecord) => (p.specs.capacityGb ?? 0) >= (curRam.specs.capacityGb ?? 0);
          return Number(enough(b)) - Number(enough(a)) || a.price_usd - b.price_usd;
        })[0];
      if (fixRam) {
        const priceInfo = getPartPrice(fixRam, market, retailers, dbOffers, fx);
        dependentMap.set("ram", {
          category: "ram",
          currentLabel: prevLabelFor("ram"),
          recommendedSlug: fixRam.slug,
          recommendedLabel: `${fixRam.brand} ${fixRam.model}`,
          reason: `Required because ${newMobo.brand} ${newMobo.model} uses ${newMobo.specs.ramType} slots.`,
          estimatedPriceLocal: priceInfo.priceLocal,
          priceStatus: priceInfo.status,
        });
      }
    }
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
    headline = `Extra part(s) needed for ${targetName}`;
    summary =
      dependentUpgrades.length > 0
        ? `This upgrade triggers ${report.byStatus.incompatible.length} conflict(s). See the ${dependentUpgrades.length} required companion upgrade(s) below.`
        : `This upgrade has ${report.byStatus.incompatible.length} compatibility conflict(s) to resolve before purchasing.`;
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
