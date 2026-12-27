import type { PcPartRecord } from "@/lib/pc-compatibility";
import type {
  HeadroomPolicy,
  PowerComponentBreakdown,
  PowerConnectorRequirement,
  PowerEstimateResult,
} from "@/lib/pc-tools-types";
import type { PcBuildPartsMap } from "@/lib/supabase/database.types";

const HEADROOM_MULTIPLIERS: Record<HeadroomPolicy, number> = {
  standard_25: 1.25,
  quiet_40: 1.4,
  future_upgrade_50: 1.5,
};

function parseEfficiencyRatio(efficiency?: string): { ratio: number; label: string } {
  const e = (efficiency ?? "").toLowerCase();
  if (e.includes("titanium")) return { ratio: 0.94, label: "80 PLUS Titanium (~94% typical)" };
  if (e.includes("platinum")) return { ratio: 0.92, label: "80 PLUS Platinum (~92% typical)" };
  if (e.includes("gold")) return { ratio: 0.9, label: "80 PLUS Gold (~90% typical)" };
  if (e.includes("silver")) return { ratio: 0.87, label: "80 PLUS Silver (~87% typical)" };
  if (e.includes("bronze")) return { ratio: 0.85, label: "80 PLUS Bronze (~85% typical)" };
  return { ratio: 0.82, label: "Assumed ~82% PSU efficiency (no PSU selected)" };
}

function roundToPsuStep(watts: number): number {
  if (watts <= 0) return 0;
  return Math.ceil(watts / 50) * 50;
}

export function estimateSystemPower(input: {
  partsMap: PcBuildPartsMap;
  catalog: PcPartRecord[];
  extraDrives?: number;
  extraFans?: number;
  headroomPolicy?: HeadroomPolicy;
  electricityTariff?: number;
  currencySymbol?: string;
  activeHoursPerDay?: number;
  idleHoursPerDay?: number;
  daysPerMonth?: number;
}): PowerEstimateResult {
  const bySlug = new Map(input.catalog.map((p) => [p.slug, p]));
  const cpu = input.partsMap.cpu ? bySlug.get(input.partsMap.cpu) : undefined;
  const mobo = input.partsMap.motherboard ? bySlug.get(input.partsMap.motherboard) : undefined;
  const gpu = input.partsMap.gpu ? bySlug.get(input.partsMap.gpu) : undefined;
  const ram = input.partsMap.ram ? bySlug.get(input.partsMap.ram) : undefined;
  const storage = input.partsMap.storage ? bySlug.get(input.partsMap.storage) : undefined;
  const cooler = input.partsMap.cooler ? bySlug.get(input.partsMap.cooler) : undefined;
  const pcCase = input.partsMap.case ? bySlug.get(input.partsMap.case) : undefined;
  const psu = input.partsMap.psu ? bySlug.get(input.partsMap.psu) : undefined;

  const extraDrives = Math.max(0, Math.min(8, Math.round(input.extraDrives ?? 0)));
  const extraFans = Math.max(0, Math.min(12, Math.round(input.extraFans ?? 0)));
  const headroomPolicy: HeadroomPolicy = input.headroomPolicy ?? "standard_25";
  const headroomFactor = HEADROOM_MULTIPLIERS[headroomPolicy];

  const breakdown: PowerComponentBreakdown[] = [];

  if (cpu) {
    const baseTdp = cpu.specs.tdpW ?? 65;
    const peakW = cpu.specs.maxTurboW ?? Math.round(baseTdp * 1.35);
    const typicalW = Math.round(peakW * 0.6);
    const idleW = peakW >= 180 ? 22 : peakW >= 120 ? 16 : 12;
    breakdown.push({
      id: "cpu",
      label: `${cpu.brand} ${cpu.model}`,
      specType: `Base TDP ${baseTdp}W · Max Turbo/PPT ${peakW}W`,
      idleW,
      typicalW,
      peakW,
      sourceNote: "TDP is a thermal class, NOT total PC draw. Peak uses manufacturer max turbo/PPT.",
    });
  }

  if (gpu) {
    const gpuTbp = gpu.specs.tdpW ?? 150;
    breakdown.push({
      id: "gpu",
      label: `${gpu.brand} ${gpu.model}`,
      specType: `Board Power (TBP/TGP) ${gpuTbp}W`,
      idleW: gpuTbp >= 300 ? 18 : 12,
      typicalW: Math.round(gpuTbp * 0.85),
      peakW: gpuTbp,
      sourceNote: "Typical gaming averages ~85% of rated board power; stress tests hit 100%+ briefly.",
    });
  }

  if (mobo || cpu || gpu) {
    const chipset = mobo?.specs.chipset ?? "Standard motherboard";
    const isHighEnd = /X870|Z790|Z890/i.test(chipset);
    breakdown.push({
      id: "motherboard",
      label: mobo ? `${mobo.brand} ${mobo.model}` : "Motherboard + VRM overhead",
      specType: isHighEnd ? "Chipset/VRM Estimate (High-end)" : "Chipset/VRM Estimate",
      idleW: isHighEnd ? 22 : 16,
      typicalW: isHighEnd ? 40 : 32,
      peakW: isHighEnd ? 55 : 42,
      sourceNote: "Covers chipset, LAN/Wi-Fi, audio, fan headers, and VRM conversion losses.",
    });
  }

  if (ram) {
    const sticks = ram.specs.modules ?? 2;
    const isDdr5 = ram.specs.ramType === "DDR5";
    const perStickPeak = isDdr5 ? 5 : 4;
    breakdown.push({
      id: "ram",
      label: `${ram.brand} ${ram.model}`,
      specType: `${sticks}× ${ram.specs.ramType ?? "RAM"} DIMMs`,
      idleW: Math.round(sticks * 1.5),
      typicalW: Math.round(sticks * (isDdr5 ? 3.5 : 2.8)),
      peakW: sticks * perStickPeak,
      sourceNote: "DDR5 uses an on-DIMM PMIC (~4-5W per stick under memory load).",
    });
  }

  if (storage || extraDrives > 0) {
    const totalDrives = (storage ? 1 : 0) + extraDrives;
    const basePeak = storage?.specs.tdpW ?? 6;
    const drivePeak = Math.round((storage ? basePeak : 0) + extraDrives * 6);
    breakdown.push({
      id: "storage",
      label: storage
        ? `${storage.brand} ${storage.model}${extraDrives > 0 ? ` + ${extraDrives} extra drive(s)` : ""}`
        : `${extraDrives} storage drive(s)`,
      specType: `Active SSD Estimate (${totalDrives} drive${totalDrives === 1 ? "" : "s"})`,
      idleW: Math.max(1, Math.round(totalDrives * 1)),
      typicalW: Math.max(2, Math.round(totalDrives * 3)),
      peakW: drivePeak,
      sourceNote: "NVMe SSDs peak only during sustained writes; idle draw is ~1W.",
    });
  }

  const caseFans = pcCase?.specs.includedFans ?? 2;
  const totalFans = caseFans + extraFans;
  const isAio = cooler?.specs.coolerType === "AIO";
  if (cooler || totalFans > 0) {
    const coolerPeak = isAio ? 15 : 6;
    const fansPeak = totalFans * 3;
    breakdown.push({
      id: "cooling",
      label: `${cooler ? `${cooler.brand} ${cooler.model}` : "CPU Cooling"} + ${totalFans} case fan(s)`,
      specType: isAio ? "AIO Pump + Fans Estimate" : "Air Cooler + Fans Estimate",
      idleW: Math.round((isAio ? 6 : 2) + totalFans * 1.2),
      typicalW: Math.round((isAio ? 10 : 4) + totalFans * 2),
      peakW: coolerPeak + fansPeak,
      sourceNote: "Assumes ~3W per 120/140mm PWM fan and ~8W for an AIO pump.",
    });
  }

  if (cpu || gpu) {
    breakdown.push({
      id: "peripherals",
      label: "USB Devices & Misc. Internal",
      specType: "Typical Estimate",
      idleW: 5,
      typicalW: 8,
      peakW: 15,
      sourceNote: "Keyboard, mouse, headset, RGB strips, and front-panel USB load.",
    });
  }

  const idleDcW = Math.round(breakdown.reduce((s, r) => s + r.idleW, 0));
  const typicalDcW = Math.round(breakdown.reduce((s, r) => s + r.typicalW, 0));
  const peakDcW = Math.round(breakdown.reduce((s, r) => s + r.peakW, 0));

  const eff = parseEfficiencyRatio(psu?.specs.efficiency);
  const wallIdleW = Math.round(idleDcW / eff.ratio);
  const wallTypicalW = Math.round(typicalDcW / eff.ratio);
  const wallPeakW = Math.round(peakDcW / eff.ratio);

  const gpuRecommendedPsuW = gpu?.specs.recommendedPsuW ?? 0;
  const recommendedPsuW = peakDcW > 0
    ? Math.max(gpuRecommendedPsuW, roundToPsuStep(peakDcW * headroomFactor), 450)
    : 0;

  const selectedPsuW = psu?.specs.wattage ?? null;
  const psuLoadPctTypical =
    selectedPsuW && selectedPsuW > 0 ? Math.round((typicalDcW / selectedPsuW) * 100) : null;
  const psuLoadPctPeak =
    selectedPsuW && selectedPsuW > 0 ? Math.round((peakDcW / selectedPsuW) * 100) : null;

  const supportedPsuFormFactors = pcCase?.specs.supportedPsuFormFactors ?? ["ATX", "SFX"];
  const formFactorMismatch = Boolean(
    psu && pcCase && !supportedPsuFormFactors.includes(psu.specs.psuFormFactor ?? "ATX"),
  );
  const needsAtx3 = gpu?.specs.powerConnector === "12V-2x6";

  let psuCheck: PowerEstimateResult["psuCheck"] = "ok";
  let psuCheckMessage = "Selected PSU provides healthy headroom and matches required connectors.";
  if (!psu) {
    psuCheck = "no_psu";
    psuCheckMessage = `No PSU selected. Choose a reliable ${recommendedPsuW}W+ unit${needsAtx3 ? " with ATX 3.0/3.1 (native 12V-2x6)" : ""}.`;
  } else if (formFactorMismatch) {
    psuCheck = "form_factor_error";
    psuCheckMessage = `${psu.specs.psuFormFactor} PSU won't fit ${pcCase?.brand} ${pcCase?.model} (requires ${supportedPsuFormFactors.join("/")}).`;
  } else if ((selectedPsuW ?? 0) < recommendedPsuW) {
    psuCheck = "underpowered";
    psuCheckMessage = `${selectedPsuW}W is below the ${recommendedPsuW}W recommendation under your headroom policy. Risk of shutdowns or louder fan noise under load.`;
  } else if (needsAtx3 && !psu.specs.atx3) {
    psuCheck = "connector_warning";
    psuCheckMessage = `Wattage is OK, but ${gpu?.brand} ${gpu?.model} uses a 12V-2x6 connector. An ATX 3.0/3.1 PSU avoids bulky PCIe adapters and handles transient spikes better.`;
  }

  const connectorRequirements: PowerConnectorRequirement[] = [
    {
      connector: "24-pin ATX Main",
      quantity: "1×",
      reason: "Powers motherboard, PCIe slots, and onboard peripherals.",
      metBySelectedPsu: psu ? "yes" : "no_psu",
    },
    {
      connector: "8-pin EPS12V (CPU)",
      quantity: (cpu?.specs.maxTurboW ?? 0) >= 180 ? "1–2×" : "1×",
      reason: "Dedicated 12V rail power for the CPU voltage regulator (VRM).",
      metBySelectedPsu: psu ? "yes" : "no_psu",
    },
  ];
  if (gpu) {
    const conn = gpu.specs.powerConnector ?? "8-pin";
    const met: PowerConnectorRequirement["metBySelectedPsu"] = !psu
      ? "no_psu"
      : conn === "12V-2x6"
        ? psu.specs.atx3
          ? "yes"
          : "adapter_needed"
        : "yes";
    connectorRequirements.push({
      connector: conn === "12V-2x6" ? "12V-2x6 / 12VHPWR (PCIe 5.x)" : `${conn} PCIe`,
      quantity: conn === "3x8-pin" ? "3 separate cables" : conn === "2x8-pin" ? "2 separate cables" : "1× native cable",
      reason: `Required by ${gpu.brand} ${gpu.model} (${gpu.specs.tdpW}W board power). Avoid daisy-chaining high-draw GPUs.`,
      metBySelectedPsu: met,
    });
  }

  const transientSpikeNote =
    gpu && (gpu.specs.tdpW ?? 0) >= 250
      ? `${gpu.brand} ${gpu.model} can draw brief millisecond power spikes above its ${gpu.specs.tdpW}W rating. ATX 3.0/3.1 PSUs are tested to handle 2× system excursion spikes safely.`
      : null;

  const psuProtectionNotes = [
    "Look for standard protections: OVP (Over Voltage), OCP (Over Current), OPP (Over Power), SCP (Short Circuit), and OTP (Over Temperature).",
    "Never mix modular power cables between different PSU brands or models — pinouts are not standardized and can damage components.",
    "Check PSU length and case bay clearance (ATX vs SFX) before buying; never open a PSU enclosure.",
  ];

  const suggestedPsus = input.catalog
    .filter(
      (p) =>
        p.category === "psu" &&
        !p.sold_out &&
        (p.specs.wattage ?? 0) >= recommendedPsuW &&
        supportedPsuFormFactors.includes(p.specs.psuFormFactor ?? "ATX") &&
        (!needsAtx3 || p.specs.atx3),
    )
    .sort((a, b) => (a.specs.wattage ?? 0) - (b.specs.wattage ?? 0))
    .slice(0, 3)
    .map((p) => ({
      slug: p.slug,
      label: `${p.brand} ${p.model}`,
      wattage: p.specs.wattage ?? 0,
      efficiency: p.specs.efficiency ?? "80 PLUS",
      atx3: Boolean(p.specs.atx3),
      reason: `${p.specs.wattage}W ${p.specs.efficiency ?? "80 PLUS"}${p.specs.atx3 ? " · native 12V-2x6" : ""}`,
    }));

  // Monthly electricity cost formula:
  // kWh = (estimated average wall watts ÷ 1,000) × hours per day × days per month
  const activeHoursPerDay = Math.max(0, Math.min(24, input.activeHoursPerDay ?? 4));
  const idleHoursPerDay = Math.max(0, Math.min(24 - activeHoursPerDay, input.idleHoursPerDay ?? 4));
  const daysPerMonth = Math.max(1, Math.min(31, input.daysPerMonth ?? 30));
  const tariffPerKwh = Math.max(0, input.electricityTariff ?? 0.16);
  const currencySymbol = input.currencySymbol ?? "$";

  const monthlyActiveKwh = (wallTypicalW / 1000) * activeHoursPerDay * daysPerMonth;
  const monthlyIdleKwh = (wallIdleW / 1000) * idleHoursPerDay * daysPerMonth;
  const monthlyKwh = monthlyActiveKwh + monthlyIdleKwh;
  const monthlyCost = monthlyKwh * tariffPerKwh;
  const annualKwh = monthlyKwh * 12;
  const annualCost = monthlyCost * 12;

  const round2 = (n: number) => Math.round(n * 100) / 100;
  const formulaBreakdown =
    `(${wallTypicalW}W ÷ 1,000 × ${activeHoursPerDay}h active + ${wallIdleW}W ÷ 1,000 × ${idleHoursPerDay}h idle) × ${daysPerMonth} days = ${round2(monthlyKwh)} kWh × ${currencySymbol}${tariffPerKwh}/kWh = ${currencySymbol}${round2(monthlyCost)}/mo`;

  return {
    idleDcW,
    typicalDcW,
    peakDcW,
    psuEfficiencyRatio: eff.ratio,
    psuEfficiencyLabel: eff.label,
    wallIdleW,
    wallTypicalW,
    wallPeakW,
    headroomPolicy,
    headroomFactor,
    recommendedPsuW,
    gpuRecommendedPsuW,
    selectedPsuW,
    psuLoadPctTypical,
    psuLoadPctPeak,
    psuCheck,
    psuCheckMessage,
    transientSpikeNote,
    connectorRequirements,
    psuProtectionNotes,
    breakdown,
    suggestedPsus,
    electricity: {
      activeHoursPerDay,
      idleHoursPerDay,
      daysPerMonth,
      tariffPerKwh,
      currencySymbol,
      monthlyActiveKwh: round2(monthlyActiveKwh),
      monthlyIdleKwh: round2(monthlyIdleKwh),
      monthlyKwh: round2(monthlyKwh),
      monthlyCost: round2(monthlyCost),
      annualKwh: round2(annualKwh),
      annualCost: round2(annualCost),
      formulaBreakdown,
    },
  };
}
