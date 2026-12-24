import type { LivePriceFields } from "@/lib/pc-live-prices";
import type { PcBuildPartsMap, PcBuildStatus, PcPartCategory, PcPartSpecs } from "@/lib/supabase/database.types";
import type {
  CompatibilityStatus4,
  CustomPartSpec,
  StructuredCompatFinding,
  StructuredCompatReport,
} from "@/lib/pc-tools-types";

export type PcPartRecord = {
  id: string;
  slug: string;
  category: PcPartCategory;
  brand: string;
  model: string;
  /** Newest store price when one has been collected, otherwise launch MSRP. */
  price_usd: number;
  specs: PcPartSpecs;
  official_url: string;
  summary: string;
  sort_order: number;
} & LivePriceFields;

export type AutoFixSuggestion = {
  actionLabel: string;
  category: PcPartCategory;
  replacementSlug: string;
  replacementName: string;
  brand: string;
  reason: string;
};

export type CompatibilityIssue = {
  id: string;
  severity: "error" | "warning";
  title: string;
  detail: string;
  affectedCategories: PcPartCategory[];
  fix?: AutoFixSuggestion;
};

export type CompatibilityReport = {
  status: PcBuildStatus;
  canRun: boolean;
  headline: string;
  summary: string;
  estimatedWattage: number;
  recommendedPsuW: number;
  totalPriceUsd: number;
  missingCategories: PcPartCategory[];
  issues: CompatibilityIssue[];
  slotStatus: Record<PcPartCategory, "empty" | "ok" | "warning" | "error">;
};

export const REQUIRED_CATEGORIES: PcPartCategory[] = [
  "cpu",
  "motherboard",
  "ram",
  "storage",
  "psu",
  "cooler",
  "case",
];

export const ALL_PART_CATEGORIES: { key: PcPartCategory; label: string; short: string }[] = [
  { key: "cpu", label: "Processor (CPU)", short: "CPU" },
  { key: "motherboard", label: "Motherboard", short: "Board" },
  { key: "gpu", label: "Graphics Card (GPU)", short: "GPU" },
  { key: "ram", label: "Memory (RAM)", short: "RAM" },
  { key: "storage", label: "Storage (SSD)", short: "SSD" },
  { key: "psu", label: "Power Supply (PSU)", short: "PSU" },
  { key: "cooler", label: "CPU Cooler", short: "Cooler" },
  { key: "case", label: "PC Case", short: "Case" },
  { key: "hdd", label: "Extra Hard Drive (HDD)", short: "HDD" },
  { key: "fan", label: "Case Fans", short: "Fans" },
];

type PartLike = { category: PcPartCategory; specs: PcPartSpecs };

/** False when a size or rating we need is not listed, so the part should not be suggested as a sure fit. */
export function hasFullSpecs({ category, specs }: PartLike): boolean {
  if (category === "gpu") return Boolean(specs.lengthMm && specs.recommendedPsuW && specs.powerConnector);
  if (category === "motherboard") return Boolean(specs.m2Slots);
  if (category === "psu") return specs.atx3 !== undefined;
  if (category === "cooler") {
    return Boolean(specs.supportedSockets && specs.maxTdpW && (specs.coolerType === "Air" ? specs.heightMm : specs.radiatorMm));
  }
  if (category === "case") {
    return Boolean(specs.maxGpuLengthMm && specs.maxCoolerHeightMm && specs.supportedRadiatorsMm && specs.supportedPsuFormFactors);
  }
  return true;
}

/** What a person has to look up because the shop page we read did not list it. */
function thingsToConfirm(picked: Partial<Record<PcPartCategory, PcPartRecord>>) {
  const { cpu, motherboard, gpu, storage, psu, cooler, case: pcCase } = picked;
  const list: { text: string; categories: PcPartCategory[] }[] = [];
  const ask = (text: string, ...categories: PcPartCategory[]) => list.push({ text, categories });
  if (cooler && cpu && !cooler.specs.supportedSockets) ask(`that the cooler fits socket ${cpu.specs.socket}`, "cooler", "cpu");
  if (cooler && cpu && !cooler.specs.maxTdpW) ask(`that the cooler can handle ${cpu.specs.maxTurboW ?? cpu.specs.tdpW} W`, "cooler", "cpu");
  if (cooler && pcCase) {
    if (cooler.specs.coolerType === "AIO") {
      if (!pcCase.specs.supportedRadiatorsMm) ask(`that the case has room for a ${cooler.specs.radiatorMm} mm radiator`, "cooler", "case");
    } else if (!cooler.specs.heightMm || !pcCase.specs.maxCoolerHeightMm) {
      ask("that the cooler is not too tall for the case", "cooler", "case");
    }
  }
  if (gpu && pcCase && (!gpu.specs.lengthMm || !pcCase.specs.maxGpuLengthMm)) {
    ask(gpu.specs.lengthMm ? `that the case has room for a ${gpu.specs.lengthMm} mm graphics card` : "that the graphics card fits the case", "gpu", "case");
  }
  if (gpu && psu) {
    if (!gpu.specs.powerConnector) ask("which power plug the graphics card needs", "gpu", "psu");
    else if (gpu.specs.powerConnector === "12V-2x6" && psu.specs.atx3 === undefined) ask("that the power supply has a 12V-2x6 cable", "gpu", "psu");
  }
  if (psu && pcCase && !pcCase.specs.supportedPsuFormFactors) ask("which power supply size the case takes", "psu", "case");
  if (storage?.specs.storageFormFactor === "M.2 2280" && motherboard && motherboard.specs.m2Slots === undefined) {
    ask("that the motherboard has a free M.2 slot", "storage", "motherboard");
  }
  return list;
}

/** One category in A to Z order, for dropdowns that are too long to scan otherwise. */
export function partsByName(catalog: PcPartRecord[], category: PcPartCategory): PcPartRecord[] {
  return catalog
    .filter((p) => p.category === category)
    .sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, "en", { numeric: true }));
}

export function evaluatePcBuild(
  selectedSlugs: PcBuildPartsMap,
  catalog: PcPartRecord[],
): CompatibilityReport {
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const picked: Partial<Record<PcPartCategory, PcPartRecord>> = {};

  for (const cat of ALL_PART_CATEGORIES.map((c) => c.key)) {
    const slug = selectedSlugs[cat];
    if (slug && bySlug.has(slug)) {
      picked[cat] = bySlug.get(slug);
    }
  }

  const slotStatus: CompatibilityReport["slotStatus"] = {
    cpu: picked.cpu ? "ok" : "empty",
    motherboard: picked.motherboard ? "ok" : "empty",
    gpu: picked.gpu ? "ok" : "empty",
    ram: picked.ram ? "ok" : "empty",
    storage: picked.storage ? "ok" : "empty",
    psu: picked.psu ? "ok" : "empty",
    cooler: picked.cooler ? "ok" : "empty",
    case: picked.case ? "ok" : "empty",
    hdd: picked.hdd ? "ok" : "empty",
    fan: picked.fan ? "ok" : "empty",
  };

  const issues: CompatibilityIssue[] = [];

  const mark = (cats: PcPartCategory[], severity: "error" | "warning") => {
    for (const c of cats) {
      if (severity === "error") slotStatus[c] = "error";
      else if (slotStatus[c] !== "error") slotStatus[c] = "warning";
    }
  };

  const byCat = (cat: PcPartCategory) =>
    catalog.filter((p) => p.category === cat && !p.sold_out && hasFullSpecs(p)).sort((a, b) => a.price_usd - b.price_usd);

  const cpu = picked.cpu;
  const mobo = picked.motherboard;
  const gpu = picked.gpu;
  const ram = picked.ram;
  const storage = picked.storage;
  const psu = picked.psu;
  const cooler = picked.cooler;
  const pcCase = picked.case;

  // Wattage & price
  const platformOverhead = 65;
  const cpuPower = cpu?.specs.maxTurboW ?? cpu?.specs.tdpW ?? 0;
  const gpuPower = gpu?.specs.tdpW ?? 0;
  const ramPower = ram?.specs.tdpW ?? 10;
  const storagePower = storage?.specs.tdpW ?? 6;
  const coolerPower = cooler?.specs.tdpW ?? 6;
  const estimatedWattage = cpu || gpu
    ? Math.round(cpuPower + gpuPower + ramPower + storagePower + coolerPower + platformOverhead)
    : 0;
  const recommendedPsuW = Math.max(
    gpu?.specs.recommendedPsuW ?? 0,
    estimatedWattage > 0 ? Math.ceil((estimatedWattage * 1.25) / 50) * 50 : 0,
  );
  const totalPriceUsd = Object.values(picked).reduce((sum, p) => sum + Number(p?.price_usd ?? 0), 0);

  // Rule 1: Missing required parts
  const missingCategories = REQUIRED_CATEGORIES.filter((c) => !picked[c]);

  // Rule 2: Display output / iGPU check
  if (cpu && !gpu && cpu.specs.integratedGraphics === false) {
    const fixGpu = byCat("gpu").find(
      (g) => !pcCase || (g.specs.lengthMm ?? 0) <= (pcCase.specs.maxGpuLengthMm ?? 999),
    );
    issues.push({
      id: "no-video-output",
      severity: "error",
      title: "No video output available",
      detail: `${cpu.brand} ${cpu.model} does NOT include integrated graphics, and no dedicated GPU is selected — your monitor will show a black screen.`,
      affectedCategories: ["cpu", "gpu"],
      fix: fixGpu
        ? {
            actionLabel: `Add ${fixGpu.brand} ${fixGpu.model}`,
            category: "gpu",
            replacementSlug: fixGpu.slug,
            replacementName: `${fixGpu.brand} ${fixGpu.model}`,
            brand: fixGpu.brand,
            reason: "Adds dedicated graphics output so your PC can display video.",
          }
        : undefined,
    });
    mark(["cpu", "gpu"], "error");
  }

  // Rule 3: CPU ↔ Motherboard socket
  if (cpu && mobo && cpu.specs.socket !== mobo.specs.socket) {
    const fixMobo = byCat("motherboard").find(
      (m) =>
        m.specs.socket === cpu.specs.socket &&
        (!pcCase || (pcCase.specs.supportedMoboFormFactors ?? []).includes(m.specs.formFactor as "ATX" | "Micro-ATX" | "Mini-ITX")),
    ) ?? byCat("motherboard").find((m) => m.specs.socket === cpu.specs.socket);

    issues.push({
      id: "socket-mismatch",
      severity: "error",
      title: "CPU & motherboard socket mismatch",
      detail: `${cpu.brand} ${cpu.model} uses socket ${cpu.specs.socket}, while ${mobo.brand} ${mobo.model} uses socket ${mobo.specs.socket}. They will NOT physically fit together.`,
      affectedCategories: ["cpu", "motherboard"],
      fix: fixMobo
        ? {
            actionLabel: `Swap board to ${fixMobo.brand} ${fixMobo.model}`,
            category: "motherboard",
            replacementSlug: fixMobo.slug,
            replacementName: `${fixMobo.brand} ${fixMobo.model}`,
            brand: fixMobo.brand,
            reason: `Matches ${cpu.specs.socket} socket cleanly.`,
          }
        : undefined,
    });
    mark(["cpu", "motherboard"], "error");
  }

  // Rule 4: RAM ↔ Motherboard DDR generation
  if (ram && mobo && ram.specs.ramType !== mobo.specs.ramType) {
    const fixRam = byCat("ram").find(
      (r) =>
        r.specs.ramType === mobo.specs.ramType &&
        (r.specs.modules ?? 2) <= (mobo.specs.ramSlots ?? 4),
    );
    issues.push({
      id: "ram-ddr-mismatch",
      severity: "error",
      title: "RAM generation incompatible (DDR4 vs DDR5)",
      detail: `${ram.brand} ${ram.model} is ${ram.specs.ramType}, whereas ${mobo.brand} ${mobo.model} strictly requires ${mobo.specs.ramType}.`,
      affectedCategories: ["ram", "motherboard"],
      fix: fixRam
        ? {
            actionLabel: `Swap RAM to ${fixRam.brand} ${fixRam.model}`,
            category: "ram",
            replacementSlug: fixRam.slug,
            replacementName: `${fixRam.brand} ${fixRam.model}`,
            brand: fixRam.brand,
            reason: `Matches ${mobo.specs.ramType} slots on this motherboard.`,
          }
        : undefined,
    });
    mark(["ram", "motherboard"], "error");
  }

  // Rule 5: RAM module slots & capacity
  if (ram && mobo && (ram.specs.modules ?? 0) > (mobo.specs.ramSlots ?? 4)) {
    const fixRam = byCat("ram").find(
      (r) =>
        r.specs.ramType === mobo.specs.ramType &&
        (r.specs.modules ?? 2) <= (mobo.specs.ramSlots ?? 4),
    );
    issues.push({
      id: "ram-slot-overflow",
      severity: "error",
      title: "Too many RAM sticks for motherboard",
      detail: `${ram.brand} ${ram.model} has ${ram.specs.modules} sticks, but ${mobo.brand} ${mobo.model} only has ${mobo.specs.ramSlots} DIMM slots.`,
      affectedCategories: ["ram", "motherboard"],
      fix: fixRam
        ? {
            actionLabel: `Swap RAM to ${fixRam.brand} ${fixRam.model}`,
            category: "ram",
            replacementSlug: fixRam.slug,
            replacementName: `${fixRam.brand} ${fixRam.model}`,
            brand: fixRam.brand,
            reason: `Fits within ${mobo.specs.ramSlots} DIMM slots.`,
          }
        : undefined,
    });
    mark(["ram", "motherboard"], "error");
  }

  if (ram && mobo && (ram.specs.capacityGb ?? 0) > (mobo.specs.maxRamGb ?? 256)) {
    const fixRam = byCat("ram").find(
      (r) => r.specs.ramType === mobo.specs.ramType && (r.specs.capacityGb ?? 0) <= (mobo.specs.maxRamGb ?? 256),
    );
    issues.push({
      id: "ram-capacity-max",
      severity: "error",
      title: "RAM capacity exceeds motherboard maximum",
      detail: `${ram.specs.capacityGb} GB exceeds the board's ${mobo.specs.maxRamGb} GB supported maximum.`,
      affectedCategories: ["ram", "motherboard"],
      fix: fixRam
        ? {
            actionLabel: `Swap RAM to ${fixRam.brand} ${fixRam.model}`,
            category: "ram",
            replacementSlug: fixRam.slug,
            replacementName: `${fixRam.brand} ${fixRam.model}`,
            brand: fixRam.brand,
            reason: "Stays within motherboard memory capacity.",
          }
        : undefined,
    });
    mark(["ram", "motherboard"], "error");
  }

  // Rule 6: Motherboard form factor ↔ Case
  if (mobo && pcCase) {
    const supported = pcCase.specs.supportedMoboFormFactors ?? [];
    if (!supported.includes(mobo.specs.formFactor as "ATX" | "Micro-ATX" | "Mini-ITX")) {
      const fixCase = byCat("case").find(
        (c) =>
          (c.specs.supportedMoboFormFactors ?? []).includes(mobo.specs.formFactor as "ATX" | "Micro-ATX" | "Mini-ITX") &&
          (!gpu || (gpu.specs.lengthMm ?? 0) <= (c.specs.maxGpuLengthMm ?? 999)) &&
          (!psu || (c.specs.supportedPsuFormFactors ?? []).includes(psu.specs.psuFormFactor ?? "ATX")),
      ) ?? byCat("case").find((c) => (c.specs.supportedMoboFormFactors ?? []).includes(mobo.specs.formFactor as "ATX" | "Micro-ATX" | "Mini-ITX"));

      issues.push({
        id: "mobo-case-fit",
        severity: "error",
        title: "Motherboard is too large for PC case",
        detail: `${mobo.brand} ${mobo.model} (${mobo.specs.formFactor}) won't fit inside ${pcCase.brand} ${pcCase.model} (supports: ${supported.join(", ")}).`,
        affectedCategories: ["motherboard", "case"],
        fix: fixCase
          ? {
              actionLabel: `Switch case to ${fixCase.brand} ${fixCase.model}`,
              category: "case",
              replacementSlug: fixCase.slug,
              replacementName: `${fixCase.brand} ${fixCase.model}`,
              brand: fixCase.brand,
              reason: `Fits ${mobo.specs.formFactor} motherboards cleanly.`,
            }
          : undefined,
      });
      mark(["motherboard", "case"], "error");
    }
  }

  // Rule 7: GPU length ↔ Case clearance
  if (gpu && pcCase && (gpu.specs.lengthMm ?? 0) > (pcCase.specs.maxGpuLengthMm ?? 999)) {
    const fixCase = byCat("case").find(
      (c) =>
        (c.specs.maxGpuLengthMm ?? 0) >= (gpu.specs.lengthMm ?? 0) &&
        (!mobo || (c.specs.supportedMoboFormFactors ?? []).includes(mobo.specs.formFactor as "ATX" | "Micro-ATX" | "Mini-ITX")),
    );
    const fixGpu = byCat("gpu").find((g) => (g.specs.lengthMm ?? 999) <= (pcCase.specs.maxGpuLengthMm ?? 0));
    issues.push({
      id: "gpu-case-length",
      severity: "error",
      title: "Graphics card is too long for case",
      detail: `${gpu.brand} ${gpu.model} is ${gpu.specs.lengthMm} mm long, exceeding ${pcCase.brand} ${pcCase.model}'s ${pcCase.specs.maxGpuLengthMm} mm maximum clearance.`,
      affectedCategories: ["gpu", "case"],
      fix: fixCase
        ? {
            actionLabel: `Switch case to ${fixCase.brand} ${fixCase.model}`,
            category: "case",
            replacementSlug: fixCase.slug,
            replacementName: `${fixCase.brand} ${fixCase.model}`,
            brand: fixCase.brand,
            reason: `Gives ${fixCase.specs.maxGpuLengthMm} mm GPU room.`,
          }
        : fixGpu
          ? {
              actionLabel: `Swap GPU to ${fixGpu.brand} ${fixGpu.model}`,
              category: "gpu",
              replacementSlug: fixGpu.slug,
              replacementName: `${fixGpu.brand} ${fixGpu.model}`,
              brand: fixGpu.brand,
              reason: `Shorter ${fixGpu.specs.lengthMm} mm card fits case.`,
            }
          : undefined,
    });
    mark(["gpu", "case"], "error");
  }

  // Rule 8: Cooler socket support
  if (cooler?.specs.supportedSockets && cpu && !cooler.specs.supportedSockets.includes(cpu.specs.socket ?? "")) {
    const fixCooler = byCat("cooler").find(
      (c) =>
        (c.specs.supportedSockets ?? []).includes(cpu.specs.socket ?? "") &&
        (c.specs.maxTdpW ?? 0) >= (cpu.specs.maxTurboW ?? cpu.specs.tdpW ?? 0) &&
        (!pcCase || (c.specs.coolerType === "Air"
          ? (c.specs.heightMm ?? 0) <= (pcCase.specs.maxCoolerHeightMm ?? 999)
          : (pcCase.specs.supportedRadiatorsMm ?? []).includes(c.specs.radiatorMm ?? 240))),
    ) ?? byCat("cooler").find((c) => (c.specs.supportedSockets ?? []).includes(cpu.specs.socket ?? ""));

    issues.push({
      id: "cooler-socket-mismatch",
      severity: "error",
      title: "Cooler doesn't support CPU socket",
      detail: `${cooler.brand} ${cooler.model} supports ${(cooler.specs.supportedSockets ?? []).join(", ")}, not ${cpu.specs.socket}.`,
      affectedCategories: ["cooler", "cpu"],
      fix: fixCooler
        ? {
            actionLabel: `Swap cooler to ${fixCooler.brand} ${fixCooler.model}`,
            category: "cooler",
            replacementSlug: fixCooler.slug,
            replacementName: `${fixCooler.brand} ${fixCooler.model}`,
            brand: fixCooler.brand,
            reason: `Includes mounting bracket for ${cpu.specs.socket}.`,
          }
        : undefined,
    });
    mark(["cooler", "cpu"], "error");
  }

  // Rule 9: Cooler clearance (air height or AIO radiator)
  if (cooler && pcCase) {
    if (cooler.specs.coolerType === "Air" && (cooler.specs.heightMm ?? 0) > (pcCase.specs.maxCoolerHeightMm ?? 999)) {
      const fixCooler = byCat("cooler").find(
        (c) =>
          c.specs.coolerType === "Air" &&
          (c.specs.heightMm ?? 999) <= (pcCase.specs.maxCoolerHeightMm ?? 0) &&
          (!cpu || (c.specs.supportedSockets ?? []).includes(cpu.specs.socket ?? "")),
      );
      issues.push({
        id: "cooler-height-exceeded",
        severity: "error",
        title: "Air cooler is too tall for case side panel",
        detail: `${cooler.brand} ${cooler.model} stands ${cooler.specs.heightMm} mm tall, exceeding ${pcCase.brand} ${pcCase.model}'s ${pcCase.specs.maxCoolerHeightMm} mm limit.`,
        affectedCategories: ["cooler", "case"],
        fix: fixCooler
          ? {
              actionLabel: `Swap cooler to ${fixCooler.brand} ${fixCooler.model}`,
              category: "cooler",
              replacementSlug: fixCooler.slug,
              replacementName: `${fixCooler.brand} ${fixCooler.model}`,
              brand: fixCooler.brand,
              reason: `${fixCooler.specs.heightMm} mm height clears the glass panel.`,
            }
          : undefined,
      });
      mark(["cooler", "case"], "error");
    }
    if (cooler.specs.coolerType === "AIO" && pcCase.specs.supportedRadiatorsMm && !pcCase.specs.supportedRadiatorsMm.includes(cooler.specs.radiatorMm ?? 240)) {
      const fixCase = byCat("case").find(
        (c) =>
          (c.specs.supportedRadiatorsMm ?? []).includes(cooler.specs.radiatorMm ?? 240) &&
          (!mobo || (c.specs.supportedMoboFormFactors ?? []).includes(mobo.specs.formFactor as "ATX" | "Micro-ATX" | "Mini-ITX")),
      );
      const fixCooler = byCat("cooler").find(
        (c) =>
          c.specs.coolerType === "Air" &&
          (c.specs.heightMm ?? 999) <= (pcCase.specs.maxCoolerHeightMm ?? 999) &&
          (!cpu || (c.specs.supportedSockets ?? []).includes(cpu.specs.socket ?? "")),
      );
      issues.push({
        id: "aio-radiator-fit",
        severity: "error",
        title: "AIO radiator won't fit this PC case",
        detail: `${cooler.brand} ${cooler.model} needs a ${cooler.specs.radiatorMm} mm mount, which ${pcCase.brand} ${pcCase.model} doesn't support.`,
        affectedCategories: ["cooler", "case"],
        fix: fixCooler
          ? {
              actionLabel: `Swap cooler to ${fixCooler.brand} ${fixCooler.model}`,
              category: "cooler",
              replacementSlug: fixCooler.slug,
              replacementName: `${fixCooler.brand} ${fixCooler.model}`,
              brand: fixCooler.brand,
              reason: "Fits cleanly without needing a radiator mount.",
            }
          : fixCase
            ? {
                actionLabel: `Switch case to ${fixCase.brand} ${fixCase.model}`,
                category: "case",
                replacementSlug: fixCase.slug,
                replacementName: `${fixCase.brand} ${fixCase.model}`,
                brand: fixCase.brand,
                reason: `Supports ${cooler.specs.radiatorMm} mm AIO radiator.`,
              }
            : undefined,
      });
      mark(["cooler", "case"], "error");
    }
  }

  // Rule 10: Cooler thermal capacity vs CPU turbo wattage (warning)
  if (cooler && cpu && (cooler.specs.maxTdpW ?? 999) < (cpu.specs.maxTurboW ?? cpu.specs.tdpW ?? 0)) {
    const fixCooler = byCat("cooler").find(
      (c) =>
        (c.specs.maxTdpW ?? 0) >= (cpu.specs.maxTurboW ?? cpu.specs.tdpW ?? 0) &&
        (c.specs.supportedSockets ?? []).includes(cpu.specs.socket ?? "") &&
        (!pcCase || (c.specs.coolerType === "Air"
          ? (c.specs.heightMm ?? 999) <= (pcCase.specs.maxCoolerHeightMm ?? 999)
          : (pcCase.specs.supportedRadiatorsMm ?? []).includes(c.specs.radiatorMm ?? 240))),
    );
    issues.push({
      id: "cooler-underpowered",
      severity: "warning",
      title: "Cooler may throttle CPU under sustained boost",
      detail: `${cpu.brand} ${cpu.model} boosts up to ${cpu.specs.maxTurboW} W, above ${cooler.brand} ${cooler.model}'s ~${cooler.specs.maxTdpW} W rating.`,
      affectedCategories: ["cooler", "cpu"],
      fix: fixCooler
        ? {
            actionLabel: `Upgrade cooler to ${fixCooler.brand} ${fixCooler.model}`,
            category: "cooler",
            replacementSlug: fixCooler.slug,
            replacementName: `${fixCooler.brand} ${fixCooler.model}`,
            brand: fixCooler.brand,
            reason: `Rated up to ${fixCooler.specs.maxTdpW} W to keep boost speeds cool.`,
          }
        : undefined,
    });
    mark(["cooler"], "warning");
  }

  // Small cases take small power supplies, which only go up to 750 W. When none is strong
  // enough, the case has to change, or the two PSU rules would keep undoing each other's fix.
  const strongPsuFits = (types: string[]) =>
    byCat("psu").some((p) => (p.specs.wattage ?? 0) >= recommendedPsuW && types.includes(p.specs.psuFormFactor ?? "ATX"));
  const roomierCase = () =>
    byCat("case").find(
      (c) =>
        strongPsuFits(c.specs.supportedPsuFormFactors ?? ["ATX"]) &&
        (!mobo || (c.specs.supportedMoboFormFactors ?? []).includes(mobo.specs.formFactor as "ATX" | "Micro-ATX" | "Mini-ITX")) &&
        (!gpu || (gpu.specs.lengthMm ?? 0) <= (c.specs.maxGpuLengthMm ?? 999)) &&
        (!cooler ||
          (cooler.specs.coolerType === "Air"
            ? (cooler.specs.heightMm ?? 0) <= (c.specs.maxCoolerHeightMm ?? 999)
            : (c.specs.supportedRadiatorsMm ?? []).includes(cooler.specs.radiatorMm ?? 240))),
    );
  const caseFix = (): AutoFixSuggestion | undefined => {
    const roomy = roomierCase();
    return roomy && {
      actionLabel: `Switch case to ${roomy.brand} ${roomy.model}`,
      category: "case",
      replacementSlug: roomy.slug,
      replacementName: `${roomy.brand} ${roomy.model}`,
      brand: roomy.brand,
      reason: `Has room for the ${recommendedPsuW} W power supply this build needs.`,
    };
  };

  // Rule 11: PSU form factor ↔ Case + Wattage + ATX 3.x / 12V-2x6
  if (psu && pcCase) {
    const supportedPsu = pcCase.specs.supportedPsuFormFactors ?? ["ATX", "SFX"];
    if (!supportedPsu.includes(psu.specs.psuFormFactor ?? "ATX")) {
      const fixPsu = byCat("psu").find(
        (p) =>
          supportedPsu.includes(p.specs.psuFormFactor ?? "ATX") &&
          (p.specs.wattage ?? 0) >= recommendedPsuW,
      );
      issues.push({
        id: "psu-form-factor",
        severity: "error",
        title: "Power supply size won't fit this case",
        detail: `${psu.brand} ${psu.model} is ${psu.specs.psuFormFactor}, while ${pcCase.brand} ${pcCase.model} requires ${supportedPsu.join("/")}.`,
        affectedCategories: ["psu", "case"],
        fix: fixPsu
          ? {
              actionLabel: `Swap PSU to ${fixPsu.brand} ${fixPsu.model}`,
              category: "psu",
              replacementSlug: fixPsu.slug,
              replacementName: `${fixPsu.brand} ${fixPsu.model}`,
              brand: fixPsu.brand,
              reason: `Fits ${supportedPsu.join("/")} PSU bays cleanly.`,
            }
          : caseFix(),
      });
      mark(["psu", "case"], "error");
    }
  }

  if (psu && (psu.specs.wattage ?? 0) < recommendedPsuW) {
    const allowedPsuTypes = pcCase?.specs.supportedPsuFormFactors ?? ["ATX", "SFX"];
    const fixPsu = byCat("psu").find(
      (p) =>
        (p.specs.wattage ?? 0) >= recommendedPsuW &&
        allowedPsuTypes.includes(p.specs.psuFormFactor ?? "ATX") &&
        (gpu?.specs.powerConnector !== "12V-2x6" || p.specs.atx3),
    ) ?? byCat("psu").find(
      (p) => (p.specs.wattage ?? 0) >= recommendedPsuW && allowedPsuTypes.includes(p.specs.psuFormFactor ?? "ATX"),
    );
    issues.push({
      id: "psu-wattage-low",
      severity: "error",
      title: "Power supply wattage is too low",
      detail: `Selected ${psu.specs.wattage} W PSU falls below the recommended ${recommendedPsuW} W for this build (~${estimatedWattage} W peak estimate + safety headroom). Sudden shutdowns are likely under load.`,
      affectedCategories: ["psu", "gpu", "cpu"],
      fix: fixPsu
        ? {
            actionLabel: `Upgrade PSU to ${fixPsu.brand} ${fixPsu.model}`,
            category: "psu",
            replacementSlug: fixPsu.slug,
            replacementName: `${fixPsu.brand} ${fixPsu.model}`,
            brand: fixPsu.brand,
            reason: `Provides ${fixPsu.specs.wattage} W with safe headroom.`,
          }
        : caseFix(),
    });
    mark(["psu"], "error");
  }

  if (psu && gpu && gpu.specs.powerConnector === "12V-2x6" && psu.specs.atx3 === false) {
    const allowedPsuTypes = pcCase?.specs.supportedPsuFormFactors ?? ["ATX", "SFX"];
    const fixPsu = byCat("psu").find(
      (p) =>
        p.specs.atx3 &&
        (p.specs.wattage ?? 0) >= recommendedPsuW &&
        allowedPsuTypes.includes(p.specs.psuFormFactor ?? "ATX"),
    );
    issues.push({
      id: "psu-atx3-warning",
      severity: "warning",
      title: "Adapter needed for 12V-2x6 GPU connector",
      detail: `${gpu.brand} ${gpu.model} uses a native 12V-2x6 power connector. Upgrading to an ATX 3.0/3.1 PSU avoids bulky adapters and handles power spikes cleanly.`,
      affectedCategories: ["psu", "gpu"],
      fix: fixPsu
        ? {
            actionLabel: `Upgrade PSU to ${fixPsu.brand} ${fixPsu.model}`,
            category: "psu",
            replacementSlug: fixPsu.slug,
            replacementName: `${fixPsu.brand} ${fixPsu.model}`,
            brand: fixPsu.brand,
            reason: "Includes a native ATX 3.x 12V-2x6 cable.",
          }
        : undefined,
    });
    mark(["psu"], "warning");
  }

  // Rule 12: Storage interface slot availability & PCIe Gen 5 heat warning
  if (storage && mobo) {
    const isM2 = storage.specs.storageFormFactor === "M.2 2280";
    if (isM2 && mobo.specs.m2Slots === 0) {
      issues.push({
        id: "no-m2-slot",
        severity: "error",
        title: "Motherboard lacks an M.2 slot",
        detail: `${storage.brand} ${storage.model} needs an M.2 bay.`,
        affectedCategories: ["storage", "motherboard"],
      });
      mark(["storage", "motherboard"], "error");
    }
    if (storage.specs.interface === "NVMe PCIe 5.0" && mobo.specs.pcieVersion === "PCIe 4.0") {
      issues.push({
        id: "pcie5-ssd-gen4-board",
        severity: "warning",
        title: "PCIe 5.0 SSD will run at PCIe 4.0 speed",
        detail: `${storage.brand} ${storage.model} works safely in ${mobo.brand} ${mobo.model}, yet caps around ~7,000 MB/s instead of ~12,400 MB/s. You can save money with a PCIe 4.0 SSD!`,
        affectedCategories: ["storage", "motherboard"],
      });
      mark(["storage"], "warning");
    }
  }

  // Rule 13: Full-size hard drives need a 3.5-inch bay
  if (picked.hdd?.specs.storageFormFactor === "3.5-inch" && pcCase?.specs.driveBays35 === 0) {
    issues.push({
      id: "no-hdd-bay",
      severity: "error",
      title: "No room for this hard drive",
      detail: `${pcCase.brand} ${pcCase.model} has no 3.5-inch drive bay. Pick a 2.5-inch drive, a second SSD or a bigger case.`,
      affectedCategories: ["hdd", "case"],
    });
    mark(["hdd", "case"], "error");
  }

  // Rule 14: Never call a build a sure fit when a spec it depends on isn't listed
  const confirm = thingsToConfirm(picked);
  if (confirm.length > 0) {
    const affected = [...new Set(confirm.flatMap((c) => c.categories))];
    issues.push({
      id: "specs-not-listed",
      severity: "warning",
      title: "Check these before you buy",
      detail: `Our source doesn't list everything for these parts. On the maker's page, confirm ${confirm.map((c) => c.text).join("; ")}.`,
      affectedCategories: affected,
    });
    mark(affected, "warning");
  }

  const hasErrors = issues.some((i) => i.severity === "error");
  const hasWarnings = issues.some((i) => i.severity === "warning");

  let status: PcBuildStatus = "ready";
  let headline = "This build CAN RUN!";
  let summary = "Every selected component fits physically, electrically, and thermally with clean power headroom.";
  let canRun = true;

  if (missingCategories.length > 0 && !hasErrors) {
    status = "incomplete";
    canRun = false;
    headline = `Add ${missingCategories.length} more required part${missingCategories.length === 1 ? "" : "s"}`;
    summary = `Still needed: ${missingCategories.map((c) => c.toUpperCase()).join(", ")}. (GPU is optional if your CPU has integrated graphics.)`;
  } else if (hasErrors) {
    status = "incompatible";
    canRun = false;
    const errCount = issues.filter((i) => i.severity === "error").length;
    headline = `Cannot run yet — ${errCount} issue${errCount === 1 ? "" : "s"} to fix`;
    summary = "Use the 1-click Fix buttons below to automatically swap in compatible official parts.";
  } else if (hasWarnings) {
    status = "warnings";
    canRun = true;
    headline = confirm.length > 0 ? "Looks good, but check a few things" : "Can run, with helpful warnings";
    summary = confirm.length > 0
      ? "We found no clash, but some sizes or ratings aren't listed. Confirm the ones below before you buy."
      : "Your PC will boot and work — review the optimization tips below for better cooling, efficiency, or cabling.";
  }

  return {
    status,
    canRun,
    headline,
    summary,
    estimatedWattage,
    recommendedPsuW,
    totalPriceUsd,
    missingCategories,
    issues,
    slotStatus,
  };
}

export type QuickBuildGoal = "gaming" | "office" | "creator" | "compact";
export type PartTier = "Entry" | "Mid-Range" | "High-End" | "Flagship";

export type QuickBuildResult = {
  name: string;
  goal: QuickBuildGoal;
  targetBudgetUsd: number;
  tierLabel: string;
  summary: string;
  parts: PcBuildPartsMap;
  report: CompatibilityReport;
};

const TIER_THRESHOLDS: Record<PcPartCategory, [number, number, number]> = {
  cpu: [170, 300, 460],
  gpu: [280, 520, 900],
  motherboard: [130, 210, 270],
  ram: [65, 120, 220],
  storage: [75, 130, 200],
  psu: [70, 125, 165],
  cooler: [45, 95, 135],
  case: [60, 105, 140],
  hdd: [200, 400, 800],
  fan: [15, 25, 40],
};

/** Memory and SSDs cost several times their usual price in late 2026, which must not turn a basic kit into a flagship. */
const PRICE_SURGE: Partial<Record<PcPartCategory, number>> = { ram: 5.5, storage: 2.3 };

export function getPartTier(part: PcPartRecord): PartTier {
  const [entryMax, midMax, highMax] = TIER_THRESHOLDS[part.category];
  // Tier reflects what class of part it is, so market price swings must not change it.
  const ref = Number(part.msrp_usd ?? part.price_usd ?? 0) / (part.no_launch_price ? PRICE_SURGE[part.category] ?? 1 : 1);
  if (ref < entryMax) return "Entry";
  if (ref < midMax) return "Mid-Range";
  if (ref < highMax) return "High-End";
  return "Flagship";
}

type Blueprint = {
  name: string;
  tierLabel: string;
  summary: string;
  parts: PcBuildPartsMap;
};

function selectBlueprint(budget: number, goal: QuickBuildGoal): Blueprint {
  if (goal === "office") {
    if (budget < 700) {
      return {
        name: "Budget Study & Office",
        tierLabel: "Entry Office",
        summary: "Quiet everyday PC using integrated graphics — ideal for school, web, docs, and video calls.",
        parts: {
          cpu: "intel-core-i5-12400",
          motherboard: "gigabyte-b760m-ds3h-ddr4",
          ram: "corsair-vengeance-lpx-16gb-ddr4",
          storage: "crucial-p3-plus-1tb",
          psu: "corsair-cx550-550w",
          cooler: "bequiet-pure-rock-2",
          case: "cooler-master-masterbox-q300l",
        },
      };
    }
    if (budget < 1150) {
      return {
        name: "Modern Quiet Study & Office",
        tierLabel: "Mid-Range Office",
        summary: "Modern AM5 DDR5 platform with 32 GB RAM and built-in graphics for snappy multitasking.",
        parts: {
          cpu: "amd-ryzen-5-7600",
          motherboard: "msi-mag-b650m-mortar-wifi",
          ram: "crucial-pro-32gb-ddr5-5600",
          storage: "kingston-kc3000-1tb",
          psu: "cooler-master-mwe-gold-650",
          cooler: "bequiet-pure-rock-2",
          case: "fractal-design-pop-air",
        },
      };
    }
    if (budget < 1800) {
      return {
        name: "Multitasking & Light Creative",
        tierLabel: "High-Efficiency Desk",
        summary: "8-core Zen 5 CPU paired with an Arc B580 GPU for dual displays, AV1 video, and heavy tabs.",
        parts: {
          cpu: "amd-ryzen-7-9700x",
          motherboard: "asus-tuf-b650-plus-wifi",
          gpu: "intel-arc-b580-limited-edition",
          ram: "crucial-pro-32gb-ddr5-5600",
          storage: "wd-black-sn850x-2tb",
          psu: "seasonic-focus-gx-750-atx3",
          cooler: "thermalright-peerless-assassin-120-se",
          case: "fractal-design-pop-air",
        },
      };
    }
    return {
      name: "Pro Productivity & AI Desktop",
      tierLabel: "Flagship Office",
      summary: "20-core Intel Core Ultra workstation with 64 GB DDR5 and 16 GB GDDR7 GPU for heavy productivity.",
      parts: {
        cpu: "intel-core-ultra-7-265k",
        motherboard: "asrock-z890-pro-a-wifi",
        gpu: "nvidia-rtx-5060-ti-16gb",
        ram: "kingston-fury-beast-64gb-ddr5",
        storage: "samsung-990-pro-2tb",
        psu: "seasonic-focus-gx-750-atx3",
        cooler: "arctic-liquid-freezer-iii-360",
        case: "corsair-4000d-airflow",
      },
    };
  }

  if (goal === "creator") {
    if (budget < 1150) {
      return {
        name: "Starter Video & Code Station",
        tierLabel: "Entry Creator",
        summary: "14-core Quick Sync CPU plus 12 GB AV1-ready Arc B580 GPU for smooth 1080p/1440p timelines.",
        parts: {
          cpu: "intel-core-i5-14600k",
          motherboard: "gigabyte-b760m-ds3h-ddr4",
          gpu: "intel-arc-b580-limited-edition",
          ram: "gskill-ripjaws-v-32gb-ddr4",
          storage: "kingston-kc3000-1tb",
          psu: "cooler-master-mwe-gold-650",
          cooler: "thermalright-peerless-assassin-120-se",
          case: "cooler-master-masterbox-q300l",
        },
      };
    }
    if (budget < 1800) {
      return {
        name: "12-Core 4K Editing & Coding",
        tierLabel: "Mid-Range Creator",
        summary: "12-core Zen 5 CPU, 64 GB DDR5, and 16 GB RTX 5060 Ti built for Premiere, DaVinci, and Docker.",
        parts: {
          cpu: "amd-ryzen-9-9900x",
          motherboard: "asus-tuf-b650-plus-wifi",
          gpu: "nvidia-rtx-5060-ti-16gb",
          ram: "kingston-fury-beast-64gb-ddr5",
          storage: "samsung-990-pro-2tb",
          psu: "seasonic-focus-gx-750-atx3",
          cooler: "thermalright-peerless-assassin-120-se",
          case: "fractal-design-pop-air",
        },
      };
    }
    if (budget < 2800) {
      return {
        name: "Pro 3D & Video Workstation",
        tierLabel: "High-End Creator",
        summary: "20-core Ultra 7 paired with RTX 5070 Ti 16 GB, 64 GB DDR5, and 360 mm AIO liquid cooling.",
        parts: {
          cpu: "intel-core-ultra-7-265k",
          motherboard: "asrock-z890-pro-a-wifi",
          gpu: "nvidia-rtx-5070-ti-16gb",
          ram: "kingston-fury-beast-64gb-ddr5",
          storage: "samsung-990-pro-2tb",
          psu: "corsair-rm850x-shift-atx3",
          cooler: "arctic-liquid-freezer-iii-360",
          case: "lian-li-lancool-216",
        },
      };
    }
    return {
      name: "Heavy Workstation & Local AI",
      tierLabel: "Flagship Creator",
      summary: "24-core Ultra 9, 128 GB DDR5, RTX 5090 32 GB, PCIe 5.0 SSD, and 1200 W ATX 3.1 power.",
      parts: {
        cpu: "intel-core-ultra-9-285k",
        motherboard: "asrock-z890-pro-a-wifi",
        gpu: "nvidia-rtx-5090-32gb",
        ram: "corsair-dominator-4x32-128gb-ddr5",
        storage: "crucial-t700-2tb-gen5",
        psu: "seasonic-vertex-gx-1200-atx3",
        cooler: "arctic-liquid-freezer-iii-360",
        case: "lian-li-lancool-216",
      },
    };
  }

  if (goal === "compact") {
    if (budget < 1300) {
      return {
        name: "Compact Mini-ITX 1080p",
        tierLabel: "Entry Mini-ITX",
        summary: "Small-footprint Fractal Terra build with efficient AM5 CPU, SFX Platinum PSU, and RTX 5060.",
        parts: {
          cpu: "amd-ryzen-5-7600",
          motherboard: "asrock-b650i-lightning-wifi",
          gpu: "nvidia-rtx-5060-8gb",
          ram: "crucial-pro-32gb-ddr5-5600",
          storage: "wd-blue-sn580-1tb",
          psu: "corsair-sf750-sfx-atx3",
          cooler: "noctua-nh-l9a-low-profile",
          case: "fractal-design-terra-itx",
        },
      };
    }
    if (budget < 2000) {
      return {
        name: "Compact Mini-ITX 1440p",
        tierLabel: "Mid-Range Mini-ITX",
        summary: "2-slot SFF-Ready RTX 5070 packed inside a sleek desk-friendly Mini-ITX chassis.",
        parts: {
          cpu: "amd-ryzen-5-9600x",
          motherboard: "asrock-b650i-lightning-wifi",
          gpu: "nvidia-rtx-5070-12gb",
          ram: "gskill-flare-x5-32gb-ddr5-6000",
          storage: "wd-black-sn850x-2tb",
          psu: "corsair-sf750-sfx-atx3",
          cooler: "noctua-nh-l9a-low-profile",
          case: "fractal-design-terra-itx",
        },
      };
    }
    return {
      name: "Flagship Mini-ITX Powerhouse",
      tierLabel: "High-End Mini-ITX",
      summary: "Cool 65 W 8-core Zen 5 CPU, 64 GB DDR5, and 16 GB RTX 5070 Ti inside a tiny SFX case.",
      parts: {
        cpu: "amd-ryzen-7-9700x",
        motherboard: "asrock-b650i-lightning-wifi",
        gpu: "nvidia-rtx-5070-ti-16gb",
        ram: "kingston-fury-beast-64gb-ddr5",
        storage: "samsung-990-pro-2tb",
        psu: "corsair-sf750-sfx-atx3",
        cooler: "noctua-nh-l9a-low-profile",
        case: "fractal-design-terra-itx",
      },
    };
  }

  // Default: gaming
  if (budget < 800) {
    return {
      name: "Entry 1080p Gaming",
      tierLabel: "Entry Gaming",
      summary: "Value AM4 + Arc B570 10 GB pairing built for crisp 1080p gaming on a tight budget.",
      parts: {
        cpu: "amd-ryzen-5-5600",
        motherboard: "msi-b550m-pro-vdh-wifi",
        gpu: "intel-arc-b570-10gb",
        ram: "corsair-vengeance-lpx-16gb-ddr4",
        storage: "crucial-p3-plus-1tb",
        psu: "cooler-master-mwe-gold-650",
        cooler: "thermalright-peerless-assassin-120-se",
        case: "cooler-master-masterbox-q300l",
      },
    };
  }
  if (budget < 1150) {
    return {
      name: "1080p / Starter 1440p Gaming",
      tierLabel: "Value AM5 Gaming",
      summary: "Upgradeable AM5 DDR5 rig with 32 GB RAM and a 16 GB RX 9060 XT for smooth modern titles.",
      parts: {
        cpu: "amd-ryzen-5-7600",
        motherboard: "msi-mag-b650m-mortar-wifi",
        gpu: "amd-rx-9060-xt-16gb",
        ram: "crucial-pro-32gb-ddr5-5600",
        storage: "wd-blue-sn580-1tb",
        psu: "cooler-master-mwe-gold-650",
        cooler: "thermalright-peerless-assassin-120-se",
        case: "fractal-design-pop-air",
      },
    };
  }
  if (budget < 1600) {
    return {
      name: "Sweet-Spot 1440p Gaming",
      tierLabel: "Mid-Range Gaming",
      summary: "Zen 5 6-core chip paired with NVIDIA RTX 5070 12 GB, 32 GB EXPO DDR5, and a 2 TB NVMe SSD.",
      parts: {
        cpu: "amd-ryzen-5-9600x",
        motherboard: "asus-tuf-b650-plus-wifi",
        gpu: "nvidia-rtx-5070-12gb",
        ram: "gskill-flare-x5-32gb-ddr5-6000",
        storage: "wd-black-sn850x-2tb",
        psu: "seasonic-focus-gx-750-atx3",
        cooler: "thermalright-peerless-assassin-120-se",
        case: "fractal-design-pop-air",
      },
    };
  }
  if (budget < 1950) {
    return {
      name: "High-FPS 1440p / 4K Gaming",
      tierLabel: "High-End Gaming",
      summary: "3D V-Cache Ryzen 7 7800X3D paired with 16 GB Radeon RX 9070 XT and 850 W ATX 3.1 PSU.",
      parts: {
        cpu: "amd-ryzen-7-7800x3d",
        motherboard: "asus-tuf-b650-plus-wifi",
        gpu: "amd-rx-9070-xt-16gb",
        ram: "gskill-flare-x5-32gb-ddr5-6000",
        storage: "wd-black-sn850x-2tb",
        psu: "corsair-rm850x-shift-atx3",
        cooler: "thermalright-peerless-assassin-120-se",
        case: "lian-li-lancool-216",
      },
    };
  }
  if (budget < 2600) {
    return {
      name: "Enthusiast 1440p / 4K Gaming",
      tierLabel: "Enthusiast Gaming",
      summary: "Ryzen 7 9800X3D, X870 Wi-Fi 7 board, RTX 5070 Ti 16 GB, and 360 mm liquid cooling.",
      parts: {
        cpu: "amd-ryzen-7-9800x3d",
        motherboard: "gigabyte-x870-aorus-elite-wifi7",
        gpu: "nvidia-rtx-5070-ti-16gb",
        ram: "gskill-flare-x5-32gb-ddr5-6000",
        storage: "samsung-990-pro-2tb",
        psu: "corsair-rm850x-shift-atx3",
        cooler: "arctic-liquid-freezer-iii-360",
        case: "lian-li-lancool-216",
      },
    };
  }
  if (budget < 3500) {
    return {
      name: "4K Ultra Gaming",
      tierLabel: "Ultra 4K Gaming",
      summary: "Ryzen 7 9800X3D, RTX 5080 16 GB GDDR7, 64 GB DDR5, and a whisper-quiet 1000 W ATX 3.0 PSU.",
      parts: {
        cpu: "amd-ryzen-7-9800x3d",
        motherboard: "gigabyte-x870-aorus-elite-wifi7",
        gpu: "nvidia-rtx-5080-16gb",
        ram: "kingston-fury-beast-64gb-ddr5",
        storage: "samsung-990-pro-2tb",
        psu: "bequiet-pure-power-12m-1000w",
        cooler: "arctic-liquid-freezer-iii-360",
        case: "lian-li-lancool-216",
      },
    };
  }
  return {
    name: "Flagship 4K & AI Rig",
    tierLabel: "Flagship Build",
    summary: "16-core Ryzen 9 9950X3D, RTX 5090 32 GB, PCIe 5.0 NVMe SSD, and 1200 W ATX 3.1 power.",
    parts: {
      cpu: "amd-ryzen-9-9950x3d",
      motherboard: "gigabyte-x870-aorus-elite-wifi7",
      gpu: "nvidia-rtx-5090-32gb",
      ram: "kingston-fury-beast-64gb-ddr5",
      storage: "crucial-t700-2tb-gen5",
      psu: "seasonic-vertex-gx-1200-atx3",
      cooler: "arctic-liquid-freezer-iii-360",
      case: "lian-li-lancool-216",
    },
  };
}

export function generateQuickBuild(
  rawBudgetUsd: number,
  goal: QuickBuildGoal,
  catalog: PcPartRecord[],
): QuickBuildResult {
  const budget = Math.max(450, Math.min(6000, Math.round(Number.isFinite(rawBudgetUsd) ? rawBudgetUsd : 1200)));
  const bp = selectBlueprint(budget, goal);
  const availableSlugs = new Set(catalog.map((p) => p.slug));
  const parts: PcBuildPartsMap = {};

  for (const cat of ALL_PART_CATEGORIES.map((c) => c.key)) {
    const slug = bp.parts[cat];
    if (slug && availableSlugs.has(slug)) {
      parts[cat] = slug;
    }
  }

  for (const reqCat of REQUIRED_CATEGORIES) {
    if (!parts[reqCat]) {
      const fallback = catalog
        .filter((p) => p.category === reqCat)
        .sort((a, b) => a.price_usd - b.price_usd)[0];
      if (fallback) parts[reqCat] = fallback.slug;
    }
  }

  for (let pass = 0; pass < 6; pass += 1) {
    const check = evaluatePcBuild(parts, catalog);
    const fixable = check.issues.find((i) => i.severity === "error" && i.fix);
    if (!fixable || !fixable.fix) break;
    parts[fixable.fix.category] = fixable.fix.replacementSlug;
  }

  return {
    name: bp.name,
    goal,
    targetBudgetUsd: budget,
    tierLabel: bp.tierLabel,
    summary: bp.summary,
    parts,
    report: evaluatePcBuild(parts, catalog),
  };
}

// ---------- Phase 2 Extension: 4-State Structured Compatibility Engine ----------

export function evaluateStructuredCompatibility(
  selectedSlugs: PcBuildPartsMap,
  catalog: PcPartRecord[],
  customParts: Partial<Record<PcPartCategory, CustomPartSpec>> = {},
): StructuredCompatReport {
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const baseReport = evaluatePcBuild(selectedSlugs, catalog);
  const findings: StructuredCompatFinding[] = [];

  // Resolve merged spec view (catalog part or custom/unlisted user-supplied part)
  const resolved: Partial<
    Record<PcPartCategory, { label: string; specs: PcPartRecord["specs"]; isCustom: boolean; officialUrl?: string }>
  > = {};
  for (const meta of ALL_PART_CATEGORIES) {
    const cat = meta.key;
    const custom = customParts[cat];
    if (custom) {
      resolved[cat] = { label: custom.label, specs: custom.specs, isCustom: true };
      continue;
    }
    const slug = selectedSlugs[cat];
    if (slug && bySlug.has(slug)) {
      const p = bySlug.get(slug)!;
      resolved[cat] = {
        label: `${p.brand} ${p.model}`,
        specs: p.specs,
        isCustom: false,
        officialUrl: p.official_url,
      };
    }
  }

  // Convert existing base issues into structured 4-state findings
  for (const issue of baseReport.issues) {
    const unlisted = issue.id === "specs-not-listed";
    const status: CompatibilityStatus4 = unlisted ? "needs_verification" : issue.severity === "error" ? "incompatible" : "conditional";
    findings.push({
      rule_id: issue.id,
      status,
      severity: unlisted ? "verify" : issue.severity === "error" ? "error" : "warning",
      title: issue.title,
      beginnerExplanation: issue.detail,
      technicalExplanation:
        issue.id === "socket-mismatch"
          ? "CPU pin/pad layout and socket mechanical keying (e.g., AM5 LGA1718 vs LGA1700 vs LGA1851) are strictly non-interchangeable."
          : issue.id === "ram-ddr-mismatch"
            ? "DDR4 and DDR5 have different notch positions, operating voltages (1.2V vs 1.1V with on-DIMM PMIC), and electrical signaling."
            : issue.id === "psu-wattage-low"
              ? "Sustained load plus millisecond GPU transient spikes can trigger Over-Power Protection (OPP) shutdowns on undersized units."
              : issue.id === "psu-atx3-warning"
                ? "ATX 3.0/3.1 specifies native 12V-2x6 cables with sense pins and 2× total power excursion tolerance."
                : unlisted
                  ? "One or more specifications are missing from the source page, so these fits were not checked."
                  : "Verified against manufacturer mechanical/electrical specifications in the Learn-It hardware catalog.",
      evidenceSource: "Learn-It Official Spec Catalog",
      affectedCategories: issue.affectedCategories,
      fix: issue.fix,
    });
  }

  const cpu = resolved.cpu;
  const mobo = resolved.motherboard;
  const gpu = resolved.gpu;
  const ram = resolved.ram;
  const cooler = resolved.cooler;
  const psu = resolved.psu;
  const pcCase = resolved.case;
  const storage = resolved.storage;

  // Custom-part hard compatibility checks when user entered an unlisted part
  if (cpu?.isCustom || mobo?.isCustom) {
    if (cpu && mobo) {
      if (cpu.specs.socket && mobo.specs.socket && cpu.specs.socket !== mobo.specs.socket) {
        findings.push({
          rule_id: "custom-socket-mismatch",
          status: "incompatible",
          severity: "error",
          title: "CPU & motherboard socket mismatch",
          beginnerExplanation: `${cpu.label} (${cpu.specs.socket}) cannot physically fit ${mobo.label} (${mobo.specs.socket}).`,
          technicalExplanation: "Socket platform mismatch requires replacing either the CPU or the motherboard.",
          evidenceSource: "User-entered specs",
          affectedCategories: ["cpu", "motherboard"],
        });
      } else if (!cpu.specs.socket || !mobo.specs.socket) {
        findings.push({
          rule_id: "custom-missing-socket",
          status: "needs_verification",
          severity: "verify",
          title: "Verify CPU & motherboard socket",
          beginnerExplanation: "One or both parts are missing socket info. Confirm they share the exact same socket (e.g., AM5, AM4, LGA1700, LGA1851) before buying.",
          technicalExplanation: "Socket compatibility cannot be confirmed without manufacturer specifications.",
          evidenceSource: "Missing specification",
          affectedCategories: ["cpu", "motherboard"],
        });
      }
    }
  }

  if (ram?.isCustom || mobo?.isCustom) {
    if (ram && mobo) {
      if (ram.specs.ramType && mobo.specs.ramType && ram.specs.ramType !== mobo.specs.ramType) {
        findings.push({
          rule_id: "custom-ram-ddr-mismatch",
          status: "incompatible",
          severity: "error",
          title: "RAM generation incompatible (DDR4 vs DDR5)",
          beginnerExplanation: `${ram.label} is ${ram.specs.ramType}, but ${mobo.label} requires ${mobo.specs.ramType}.`,
          technicalExplanation: "DDR4 and DDR5 DIMMs are electrically and mechanically incompatible.",
          evidenceSource: "User-entered specs",
          affectedCategories: ["ram", "motherboard"],
        });
      } else if (!ram.specs.ramType || !mobo.specs.ramType) {
        findings.push({
          rule_id: "custom-missing-ram-type",
          status: "needs_verification",
          severity: "verify",
          title: "Verify DDR generation (DDR4 vs DDR5)",
          beginnerExplanation: "Confirm whether your motherboard uses DDR4 or DDR5 before purchasing new RAM.",
          technicalExplanation: "Missing ramType prevented deterministic DIMM compatibility validation.",
          evidenceSource: "Missing specification",
          affectedCategories: ["ram", "motherboard"],
        });
      }
    }
  }

  // Missing physical clearance / PSU connector checks -> NEVER silently compatible!
  if (gpu && pcCase && (gpu.isCustom || pcCase.isCustom) && (!pcCase.specs.maxGpuLengthMm || !gpu.specs.lengthMm)) {
    findings.push({
      rule_id: "custom-missing-gpu-clearance",
      status: "needs_verification",
      severity: "verify",
      title: "Measure case GPU clearance manually",
      beginnerExplanation: `GPU length or ${pcCase.label}'s max GPU clearance is unknown. Measure from the rear PCIe bracket to the front fans/radiator before ordering.`,
      technicalExplanation: "Physical length clearance (plus ~15–20 mm for front-mounted fans or radiators) could not be verified from incomplete specs.",
      evidenceSource: "Missing dimension data",
      affectedCategories: ["gpu", "case"],
    });
  }
  if (cooler && pcCase && (cooler.isCustom || pcCase.isCustom) && cooler.specs.coolerType === "Air" && (!pcCase.specs.maxCoolerHeightMm || !cooler.specs.heightMm)) {
    findings.push({
      rule_id: "custom-missing-cooler-height",
      status: "needs_verification",
      severity: "verify",
      title: "Verify air cooler height vs side panel",
      beginnerExplanation: `Check ${cooler.label}'s height against ${pcCase.label}'s max CPU cooler height limit so the side panel closes cleanly.`,
      technicalExplanation: "Missing heightMm or maxCoolerHeightMm.",
      evidenceSource: "Missing dimension data",
      affectedCategories: ["cooler", "case"],
    });
  }
  if (psu && (psu.isCustom || gpu?.isCustom) && (!psu.specs.wattage || (gpu?.specs.powerConnector === "12V-2x6" && psu.specs.atx3 === undefined))) {
    findings.push({
      rule_id: "custom-missing-psu-connectors",
      status: "needs_verification",
      severity: "verify",
      title: "Verify PSU wattage & GPU power cables",
      beginnerExplanation: `Confirm ${psu.label}'s continuous wattage label and exact PCIe power connectors (e.g., 2× 8-pin or native 12V-2x6) before installing ${gpu ? gpu.label : "a new GPU"}.`,
      technicalExplanation: "Unverified PSU wattage or ATX 3.x / 12V-2x6 connector availability.",
      evidenceSource: "Missing PSU spec",
      affectedCategories: gpu ? ["psu", "gpu"] : ["psu"],
    });
  }
  if (storage && mobo && storage.isCustom && !storage.specs.storageFormFactor) {
    findings.push({
      rule_id: "custom-missing-storage-interface",
      status: "needs_verification",
      severity: "verify",
      title: "Verify SSD interface (M.2 NVMe vs SATA)",
      beginnerExplanation: "Confirm whether the drive uses M.2 2280 NVMe or a 2.5\" SATA cable and check if a free motherboard slot is available.",
      technicalExplanation: "Missing storageFormFactor/interface prevented slot verification.",
      evidenceSource: "Missing storage spec",
      affectedCategories: ["storage", "motherboard"],
    });
  }

  // CPU ↔ RAM supported memory type cross-check
  if (cpu && ram && cpu.specs.memorySupport?.length && ram.specs.ramType) {
    if (!cpu.specs.memorySupport.includes(ram.specs.ramType)) {
      findings.push({
        rule_id: "cpu-ram-memory-support",
        status: "incompatible",
        severity: "error",
        title: "CPU memory controller does not support this RAM type",
        beginnerExplanation: `${cpu.label} supports ${cpu.specs.memorySupport.join(" / ")}, not ${ram.specs.ramType}.`,
        technicalExplanation: "Integrated memory controller (IMC) limits supported DDR generation independently of socket checks.",
        evidenceSource: cpu.officialUrl ?? "CPU Manufacturer Specs",
        affectedCategories: ["cpu", "ram"],
      });
    }
  }

  // Conditional BIOS update rules
  const cpuSlug = selectedSlugs.cpu ?? "";
  const moboChipset = (mobo?.specs.chipset ?? "").toUpperCase();

  if (
    (/ryzen-.*-9\d{3}/i.test(cpuSlug) || /9\d{3}X/i.test(cpu?.label ?? "")) &&
    /B650/i.test(moboChipset)
  ) {
    findings.push({
      rule_id: "cpu-mobo-bios-ryzen9000-b650",
      status: "conditional",
      severity: "warning",
      title: "May need a BIOS update (Ryzen 9000 on B650)",
      beginnerExplanation: `${cpu?.label} works great on ${mobo?.label}, though older B650 factory stock may require a quick BIOS update before first boot.`,
      technicalExplanation: "AMD Zen 5 (Ryzen 9000 series) requires AGESA 1.1.7.0 / 1.2.0.0+ firmware on 600-series AM5 boards. Look for USB BIOS Flashback support.",
      evidenceSource: "AMD AM5 Platform Support Notes",
      affectedCategories: ["cpu", "motherboard"],
    });
  }

  if (
    (/5700x3d/i.test(cpuSlug) || /5700X3D/i.test(cpu?.label ?? "")) &&
    /B550/i.test(moboChipset)
  ) {
    findings.push({
      rule_id: "cpu-mobo-bios-5700x3d-b550",
      status: "conditional",
      severity: "warning",
      title: "Verify BIOS version for Ryzen 7 5700X3D",
      beginnerExplanation: `${mobo?.label} supports the Ryzen 7 5700X3D, but update to the latest BIOS while your old CPU is still installed.`,
      technicalExplanation: "AMD 5000X3D processors require AGESA 1.2.0.B or newer on AM4 500-series motherboards for full boost & V-Cache support.",
      evidenceSource: "AMD AM4 Motherboard QVL",
      affectedCategories: ["cpu", "motherboard"],
    });
  }

  if (
    (/14\d{3}/i.test(cpuSlug) || /14\d{3}/i.test(cpu?.label ?? "")) &&
    /(B760|Z790|B660|Z690)/i.test(moboChipset)
  ) {
    findings.push({
      rule_id: "cpu-mobo-bios-intel14-600-700",
      status: "conditional",
      severity: "warning",
      title: "Update BIOS for Intel 14th Gen stability",
      beginnerExplanation: `Update ${mobo?.label} to the latest BIOS right after building so your Intel 14th Gen CPU runs with safe voltage limits.`,
      technicalExplanation: "Intel recommends microcode 0x12B+ firmware on 600/700-series LGA1700 motherboards to address elevated Vmin shift risk.",
      evidenceSource: "Intel 13th/14th Gen Stability Advisory",
      affectedCategories: ["cpu", "motherboard"],
    });
  }

  // Conditional RAM EXPO/XMP & 4-DIMM DDR5 advisories
  if (ram?.specs.ramType === "DDR5" && (ram.specs.speedMt ?? 0) >= 5600) {
    findings.push({
      rule_id: "ram-expo-xmp-advisory",
      status: "conditional",
      severity: "info",
      title: "Enable EXPO / XMP in BIOS for full RAM speed",
      beginnerExplanation: `${ram.label} defaults to safe lower speeds (e.g., 4800 MT/s) on first boot. Turn on EXPO (AMD) or XMP (Intel) in BIOS to reach ${ram.specs.speedMt} MT/s.`,
      technicalExplanation: "JEDEC baseline boot profile applies until overclocking profile is enabled; verify stability after enabling.",
      evidenceSource: "JEDEC / AMD EXPO / Intel XMP Specs",
      affectedCategories: ["ram", "motherboard"],
    });
  } else if (ram?.specs.ramType === "DDR4" && (ram.specs.speedMt ?? 0) >= 3600) {
    findings.push({
      rule_id: "ram-expo-xmp-advisory",
      status: "conditional",
      severity: "info",
      title: "Enable XMP / DOCP in BIOS for rated speed",
      beginnerExplanation: `After first boot, enable XMP/DOCP in BIOS so your kit runs at ${ram.specs.speedMt} MT/s instead of DDR4-2133/2400 defaults.`,
      technicalExplanation: "DDR4 kits above 3200 MT/s rely on motherboard XMP/DOCP profiles.",
      evidenceSource: "Memory Vendor XMP Profile",
      affectedCategories: ["ram", "motherboard"],
    });
  }

  if (ram?.specs.ramType === "DDR5" && (ram.specs.modules ?? 0) >= 4) {
    findings.push({
      rule_id: "ram-4dimm-ddr5-advisory",
      status: "conditional",
      severity: "warning",
      title: "4-stick DDR5 kits may run slower than rated",
      beginnerExplanation: "Populating all 4 RAM slots on DDR5 works, but often needs slightly lower clock speeds (e.g., 4800–5200 MT/s) for stability.",
      technicalExplanation: "Dual-DIMMs-per-channel (2DPC) increases signal loading on consumer AM5/LGA1851 memory controllers.",
      evidenceSource: "AMD & Intel Memory Controller Guidelines",
      affectedCategories: ["ram", "cpu", "motherboard"],
    });
  }

  // Mini-ITX thick GPU spine/clearance advisory
  if (pcCase?.specs.formFactor === "Mini-ITX" && (gpu?.specs.slotWidth ?? 0) >= 3) {
    findings.push({
      rule_id: "gpu-itx-slot-width",
      status: "conditional",
      severity: "warning",
      title: "Check 3-slot GPU thickness in Mini-ITX case",
      beginnerExplanation: `${gpu?.label} is ${gpu?.specs.slotWidth} slots thick. In compact cases like ${pcCase.label}, confirm the movable spine leaves room for the CPU cooler too.`,
      technicalExplanation: "Sandwich-style Mini-ITX layouts trade GPU thickness against CPU cooler height clearance.",
      evidenceSource: pcCase.officialUrl ?? "Case Manufacturer Manual",
      affectedCategories: ["gpu", "case", "cooler"],
    });
  }

  // Ensure positive compatible confirmation when a pair passes without issues
  if (cpu && mobo && !findings.some((f) => f.affectedCategories.includes("cpu") && f.affectedCategories.includes("motherboard") && f.status !== "compatible")) {
    findings.push({
      rule_id: "cpu-mobo-socket-ok",
      status: "compatible",
      severity: "info",
      title: `CPU & motherboard socket match (${cpu.specs.socket})`,
      beginnerExplanation: `${cpu.label} fits cleanly into ${mobo.label}.`,
      technicalExplanation: `Matched socket ${cpu.specs.socket} verified.`,
      evidenceSource: "Learn-It Official Spec Catalog",
      affectedCategories: ["cpu", "motherboard"],
    });
  }

  if (ram && mobo && !findings.some((f) => f.rule_id.includes("ram") && (f.status === "incompatible" || f.status === "needs_verification"))) {
    findings.push({
      rule_id: "ram-mobo-ok",
      status: "compatible",
      severity: "info",
      title: `${ram.specs.ramType} RAM fits motherboard slots`,
      beginnerExplanation: `${ram.label} uses ${ram.specs.ramType} and fits within ${mobo.label}'s ${mobo.specs.ramSlots ?? 4} DIMM slots.`,
      technicalExplanation: `Generation (${ram.specs.ramType}), module count, and max capacity verified.`,
      evidenceSource: "Learn-It Official Spec Catalog",
      affectedCategories: ["ram", "motherboard"],
    });
  }

  if (gpu && pcCase && gpu.specs.lengthMm && pcCase.specs.maxGpuLengthMm && !findings.some((f) => (f.rule_id === "gpu-case-length" || f.rule_id === "custom-missing-gpu-clearance"))) {
    findings.push({
      rule_id: "gpu-case-fit-ok",
      status: "compatible",
      severity: "info",
      title: "GPU length fits case clearance",
      beginnerExplanation: `${gpu.label} (${gpu.specs.lengthMm} mm) clears ${pcCase.label}'s ${pcCase.specs.maxGpuLengthMm} mm maximum.`,
      technicalExplanation: `Headroom: ${(pcCase.specs.maxGpuLengthMm ?? 0) - (gpu.specs.lengthMm ?? 0)} mm spare clearance.`,
      evidenceSource: "Learn-It Official Spec Catalog",
      affectedCategories: ["gpu", "case"],
    });
  }

  if (storage && mobo && (storage.isCustom || mobo.isCustom || mobo.specs.m2Slots !== undefined || storage.specs.storageFormFactor !== "M.2 2280") && !findings.some((f) => f.rule_id === "no-m2-slot" || f.rule_id === "custom-missing-storage-interface")) {
    findings.push({
      rule_id: "storage-mobo-ok",
      status: "compatible",
      severity: "info",
      title: "SSD interface supported by motherboard",
      beginnerExplanation: `${storage.label} connects cleanly to ${mobo.label}.`,
      technicalExplanation: `${storage.specs.storageFormFactor ?? "Storage"} slot availability confirmed.`,
      evidenceSource: "Learn-It Official Spec Catalog",
      affectedCategories: ["storage", "motherboard"],
    });
  }

  // Group findings into the 4 statuses
  const byStatus: StructuredCompatReport["byStatus"] = {
    compatible: [],
    conditional: [],
    incompatible: [],
    needs_verification: [],
  };
  for (const f of findings) {
    byStatus[f.status].push(f);
  }

  // Per-slot worst status
  const rank: Record<CompatibilityStatus4 | "empty", number> = {
    empty: 0,
    compatible: 1,
    conditional: 2,
    needs_verification: 3,
    incompatible: 4,
  };
  const slotStatus4: StructuredCompatReport["slotStatus4"] = {
    cpu: resolved.cpu ? "compatible" : "empty",
    motherboard: resolved.motherboard ? "compatible" : "empty",
    gpu: resolved.gpu ? "compatible" : "empty",
    ram: resolved.ram ? "compatible" : "empty",
    storage: resolved.storage ? "compatible" : "empty",
    psu: resolved.psu ? "compatible" : "empty",
    cooler: resolved.cooler ? "compatible" : "empty",
    case: resolved.case ? "compatible" : "empty",
    hdd: resolved.hdd ? "compatible" : "empty",
    fan: resolved.fan ? "compatible" : "empty",
  };
  for (const f of findings) {
    for (const c of f.affectedCategories) {
      if (slotStatus4[c] === "empty") continue;
      if (rank[f.status] > rank[slotStatus4[c]]) {
        slotStatus4[c] = f.status;
      }
    }
  }

  let overallStatus: CompatibilityStatus4 = "compatible";
  if (byStatus.incompatible.length > 0) overallStatus = "incompatible";
  else if (byStatus.needs_verification.length > 0) overallStatus = "needs_verification";
  else if (byStatus.conditional.length > 0) overallStatus = "conditional";

  return { overallStatus, findings, byStatus, slotStatus4 };
}

