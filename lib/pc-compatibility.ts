import type { PcBuildPartsMap, PcBuildStatus, PcPartCategory, PcPartSpecs } from "@/lib/supabase/database.types";

export type PcPartRecord = {
  id: string;
  slug: string;
  category: PcPartCategory;
  brand: string;
  model: string;
  price_usd: number;
  specs: PcPartSpecs;
  official_url: string;
  summary: string;
  sort_order: number;
};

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
];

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
  };

  const issues: CompatibilityIssue[] = [];

  const mark = (cats: PcPartCategory[], severity: "error" | "warning") => {
    for (const c of cats) {
      if (severity === "error") slotStatus[c] = "error";
      else if (slotStatus[c] !== "error") slotStatus[c] = "warning";
    }
  };

  const byCat = (cat: PcPartCategory) =>
    catalog.filter((p) => p.category === cat).sort((a, b) => a.price_usd - b.price_usd);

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
  if (cooler && cpu && !(cooler.specs.supportedSockets ?? []).includes(cpu.specs.socket ?? "")) {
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
    if (cooler.specs.coolerType === "AIO" && !(pcCase.specs.supportedRadiatorsMm ?? []).includes(cooler.specs.radiatorMm ?? 240)) {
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

  // Rule 11: PSU form factor ↔ Case + Wattage + ATX 3.x / 12V-2x6
  if (psu && pcCase) {
    const supportedPsu = pcCase.specs.supportedPsuFormFactors ?? ["ATX"];
    if (!supportedPsu.includes(psu.specs.psuFormFactor ?? "ATX")) {
      const fixPsu = byCat("psu").find(
        (p) =>
          supportedPsu.includes(p.specs.psuFormFactor ?? "ATX") &&
          (p.specs.wattage ?? 0) >= recommendedPsuW,
      ) ?? byCat("psu").find((p) => supportedPsu.includes(p.specs.psuFormFactor ?? "ATX"));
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
          : undefined,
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
    ) ?? byCat("psu").find((p) => (p.specs.wattage ?? 0) >= recommendedPsuW);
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
        : undefined,
    });
    mark(["psu"], "error");
  }

  if (psu && gpu && gpu.specs.powerConnector === "12V-2x6" && !psu.specs.atx3) {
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
    if (isM2 && (mobo.specs.m2Slots ?? 0) < 1) {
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
    headline = "Can run, with helpful warnings";
    summary = "Your PC will boot and work — review the optimization tips below for better cooling, efficiency, or cabling.";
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
