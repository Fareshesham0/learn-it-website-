import { SAME_CHIP_AS } from "@/lib/data/more-parts";
import { getCpuGamingIndex } from "@/lib/pc-benchmarks";
import { hasFullSpecs, type PcPartRecord } from "@/lib/pc-compatibility";
import { DEFAULT_MARKETS, DEFAULT_RETAILERS, getOffersForPart } from "@/lib/pc-pricing";
import type {
  BenchmarkRecord,
  BottleneckAnalysisResult,
  BottleneckLimiter,
  BottleneckUpgradeAdvice,
  BottleneckWorkload,
  ExchangeRateInfo,
  MarketConfig,
  ProductOfferRecord,
  RetailerConfig,
} from "@/lib/pc-tools-types";

export const WORKLOAD_OPTIONS: { value: BottleneckWorkload; label: string; short: string }[] = [
  { value: "esports", label: "Competitive Esports (CS2 / Valorant)", short: "Esports" },
  { value: "aaa_gaming", label: "AAA Story Gaming (Cyberpunk / RDR2)", short: "AAA Games" },
  { value: "ray_tracing_4k", label: "Heavy Ray Tracing / Ultra Visuals", short: "Heavy RT" },
  { value: "streaming", label: "Gaming + Live Streaming", short: "Streaming" },
  { value: "video_editing", label: "Video Editing (Premiere / DaVinci)", short: "Video Edit" },
  { value: "rendering_3d", label: "3D Rendering (Blender / Cycles)", short: "3D Render" },
  { value: "compiling_dev", label: "Code Compiling & Docker / VMs", short: "Dev / Code" },
  { value: "local_ai", label: "Local AI / LLM Inference", short: "Local AI" },
  { value: "office_study", label: "Everyday Study, Web & Office", short: "Office" },
];

const GPU_TIER_ORDER = [
  "intel-arc-b570-10gb",
  "sapphire-pulse-rx-7600",
  "intel-arc-b580-limited-edition",
  "nvidia-rtx-4060-ventus-2x",
  "nvidia-rtx-5060-8gb",
  "amd-rx-9060-xt-16gb",
  "nvidia-rtx-5060-ti-16gb",
  "sapphire-pulse-rx-7800-xt",
  "asus-dual-rtx-4070-super",
  "nvidia-rtx-5070-12gb",
  "amd-rx-9070-16gb",
  "powercolor-hellhound-rx-7900-xt",
  "amd-rx-9070-xt-16gb",
  "nvidia-rtx-5070-ti-16gb",
  "gigabyte-rtx-4080-super-gaming-oc",
  "nvidia-rtx-5080-16gb",
  "nvidia-rtx-4090-founders-size-trio",
  "nvidia-rtx-5090-32gb",
];

/** Cards without test results of their own, placed on the same scale as the list above. Most specific name first. */
const OTHER_GPU_SCORES: [RegExp, number][] = [
  [/RX 6400/i, 0.2],
  [/Arc A380/i, 0.22],
  [/RX 6500 XT/i, 0.24],
  [/RTX 3050/i, 0.28],
  [/RTX 3060 Ti/i, 0.5],
  [/RTX 3060/i, 0.41],
  [/RX 6600 XT/i, 0.42],
  [/RX 6700 XT/i, 0.53],
  [/RTX 3070 Ti/i, 0.56],
  [/RTX 3070/i, 0.54],
  [/RTX 5060 Ti/i, 0.57],
  [/RTX 3080 Ti/i, 0.68],
  [/RTX 3080/i, 0.62],
  [/RTX 4070/i, 0.63],
  [/RX 6800 XT/i, 0.63],
  [/RX 6900 XT/i, 0.67],
  [/RTX 4080/i, 0.88],
];

function gpuScore(gpu?: PcPartRecord): number {
  if (!gpu) return 0.1;
  const idx = GPU_TIER_ORDER.indexOf(SAME_CHIP_AS[gpu.slug] ?? gpu.slug);
  if (idx >= 0) return 0.35 + (idx / (GPU_TIER_ORDER.length - 1)) * 0.65;
  const known = OTHER_GPU_SCORES.find(([name]) => name.test(gpu.model));
  if (known) return known[1];
  const vram = gpu.specs.vramGb ?? 8;
  const tdp = gpu.specs.tdpW ?? 150;
  return Math.min(1, 0.3 + (vram / 32) * 0.35 + (tdp / 575) * 0.35);
}

function cpuMultiScore(cpu?: PcPartRecord): number {
  const cores = cpu?.specs.cores ?? 4;
  return Math.min(1, cores / 20);
}

const LIMITER_TITLES: Record<BottleneckLimiter, string> = {
  balanced: "Well-balanced for this workload",
  cpu_limited: "Likely CPU-limited",
  gpu_limited: "Likely GPU-limited",
  vram_limited: "Likely VRAM-limited",
  memory_limited: "Likely System RAM-limited",
  storage_limited: "Likely Storage-limited",
};

function evaluateScenario(
  cpu: PcPartRecord | undefined,
  gpu: PcPartRecord | undefined,
  ram: PcPartRecord | undefined,
  storage: PcPartRecord | undefined,
  workload: BottleneckWorkload,
  resolution: "1080p" | "1440p" | "4K",
): {
  limiter: BottleneckLimiter;
  summary: string;
  cpuDemand: number;
  gpuDemand: number;
  memDemand: number;
  storageDemand: number;
  conditions: string[];
} {
  const cGame = getCpuGamingIndex(cpu?.slug);
  const cMulti = cpuMultiScore(cpu);
  const gScore = gpuScore(gpu);
  const vram = gpu?.specs.vramGb ?? 0;
  const ramGb = ram?.specs.capacityGb ?? 16;
  const ssdRead = storage?.specs.readMbps ?? 3500;
  const isSata = storage?.specs.interface === "SATA III";

  const conditions: string[] = [
    `Workload: ${WORKLOAD_OPTIONS.find((w) => w.value === workload)?.label ?? workload}`,
    `Display resolution: ${resolution}`,
    `RAM: ${ramGb} GB${ram?.specs.ramType ? ` ${ram.specs.ramType}` : ""} · GPU VRAM: ${gpu ? `${vram} GB` : "Integrated (shared)"}`,
  ];

  // Demand bars represent workload pressure on each subsystem (qualitative 0–100)
  if (workload === "office_study") {
    const lowRam = ramGb < 16;
    return {
      limiter: lowRam ? "memory_limited" : isSata ? "storage_limited" : "balanced",
      summary: lowRam
        ? "Everyday browsers with many tabs quickly fill under 16 GB RAM, causing reloads and sluggish switching."
        : isSata
          ? "SATA SSDs are fine for office work, though an NVMe drive improves large file copies and boot times slightly."
          : "Modern CPUs, 16 GB+ RAM, and SSD storage handle office, web, and study tasks effortlessly — a GPU upgrade would not help.",
      cpuDemand: 24,
      gpuDemand: 12,
      memDemand: lowRam ? 82 : 42,
      storageDemand: isSata ? 60 : 28,
      conditions,
    };
  }

  if (workload === "compiling_dev") {
    const lowRam = ramGb < 32;
    const lowCores = (cpu?.specs.cores ?? 4) <= 6;
    const limiter: BottleneckLimiter = lowRam ? "memory_limited" : lowCores ? "cpu_limited" : isSata ? "storage_limited" : "balanced";
    return {
      limiter,
      summary:
        limiter === "memory_limited"
          ? "Docker containers, IDEs, and local builds benefit heavily from 32 GB+ RAM — under 32 GB causes disk paging."
          : limiter === "cpu_limited"
            ? "Parallel builds scale almost linearly with CPU core count. Upgrading the GPU will not speed up code compilation."
            : limiter === "storage_limited"
              ? "Fast random I/O on an NVMe PCIe 4.0 SSD speeds up dependency installs and container layers."
              : "Strong multi-core CPU, 32 GB+ RAM, and fast NVMe storage are well-matched for software development.",
      cpuDemand: lowCores ? 92 : 76,
      gpuDemand: 15,
      memDemand: lowRam ? 88 : 58,
      storageDemand: isSata ? 75 : 52,
      conditions,
    };
  }

  if (workload === "local_ai") {
    const limiter: BottleneckLimiter = !gpu || vram < 12 ? "vram_limited" : ramGb < 32 ? "memory_limited" : "gpu_limited";
    return {
      limiter,
      summary: !gpu
        ? "Running local LLMs or image generation on integrated graphics is very slow. A 12–16 GB+ dedicated GPU makes the biggest difference."
        : vram < 12
          ? `With ${vram} GB VRAM, larger quantized 7B–14B models spill into slower system RAM. VRAM capacity is the primary limit for local AI.`
          : vram < 20
            ? `Good for 7B–14B quantized models in ${vram} GB VRAM; compute bandwidth and VRAM capacity dictate token generation speed.`
            : `${vram} GB VRAM fits larger local models comfortably; GPU memory bandwidth leads inference speed.`,
      cpuDemand: 28,
      gpuDemand: 94,
      memDemand: ramGb < 32 ? 80 : 62,
      storageDemand: 48,
      conditions,
    };
  }

  if (workload === "video_editing") {
    const limiter: BottleneckLimiter = ramGb < 32 ? "memory_limited" : cMulti < 0.45 ? "cpu_limited" : ssdRead < 2000 ? "storage_limited" : "balanced";
    return {
      limiter,
      summary:
        limiter === "memory_limited"
          ? "4K timelines, fusion effects, and background caching consume 32–64 GB RAM quickly."
          : limiter === "cpu_limited"
            ? "Timeline scrubbing and CPU-side effects lean heavily on multi-core throughput and hardware media engines (Quick Sync / NVENC)."
            : limiter === "storage_limited"
              ? "High-bitrate 4K footage benefits from fast NVMe scratch storage over SATA SSDs."
              : "Balanced editing rig — CPU multi-core, 32 GB+ RAM, GPU acceleration, and fast NVMe all contribute cleanly.",
      cpuDemand: 82,
      gpuDemand: 68,
      memDemand: ramGb < 32 ? 90 : 66,
      storageDemand: ssdRead < 2000 ? 80 : 58,
      conditions,
    };
  }

  if (workload === "rendering_3d") {
    const limiter: BottleneckLimiter = !gpu ? "gpu_limited" : vram < 12 ? "vram_limited" : "gpu_limited";
    return {
      limiter,
      summary: !gpu
        ? "GPU Cycles/Octane rendering is vastly faster on a dedicated graphics card than CPU-only rendering."
        : vram < 12
          ? `Complex 3D scenes with high-res textures can exceed ${vram} GB VRAM, forcing out-of-core slowdowns.`
          : "GPU compute leads final render speed (NVIDIA OptiX accelerates ray-traced scenes markedly). CPU matters mostly for viewport prep and physics.",
      cpuDemand: 45,
      gpuDemand: 95,
      memDemand: 64,
      storageDemand: 40,
      conditions,
    };
  }

  if (workload === "streaming") {
    const lowCores = (cpu?.specs.cores ?? 4) <= 6;
    const limiter: BottleneckLimiter = lowCores && cGame < 0.85 ? "cpu_limited" : ramGb < 32 ? "memory_limited" : "balanced";
    return {
      limiter,
      summary:
        limiter === "cpu_limited"
          ? "Simultaneous gaming + OBS + browser alerts strains entry 6-core CPUs. Use GPU hardware encoding (NVENC/AV1) to take load off the CPU."
          : limiter === "memory_limited"
            ? "Games plus OBS, Discord, and overlays push near 16 GB RAM — 32 GB keeps frame pacing smooth."
            : "Hardware GPU encoding (NVENC / AMD AMF / Intel Quick Sync AV1) keeps gaming and streaming smoothly balanced.",
      cpuDemand: lowCores ? 82 : 62,
      gpuDemand: 78,
      memDemand: ramGb < 32 ? 84 : 58,
      storageDemand: 32,
      conditions,
    };
  }

  // Gaming workloads (esports, aaa_gaming, ray_tracing_4k)
  if (!gpu) {
    return {
      limiter: "gpu_limited",
      summary: "Integrated graphics are strictly entry-level for modern 3D games — adding a dedicated GPU delivers the largest FPS jump.",
      cpuDemand: 35,
      gpuDemand: 98,
      memDemand: 55,
      storageDemand: 25,
      conditions,
    };
  }

  // Check VRAM limit in heavy RT / 4K / AAA
  if (
    (workload === "ray_tracing_4k" && vram < 12) ||
    (resolution === "4K" && workload !== "esports" && vram <= 8) ||
    (workload === "aaa_gaming" && resolution === "1440p" && vram <= 8 && gScore >= 0.55)
  ) {
    return {
      limiter: "vram_limited",
      summary: `Modern Ultra/RT textures at ${resolution} can exceed ${vram} GB VRAM, causing stuttering or texture pop-in even if core GPU speed is strong. Lowering textures or enabling upscaling helps.`,
      cpuDemand: 42,
      gpuDemand: 88,
      memDemand: 92,
      storageDemand: 35,
      conditions,
    };
  }

  // Resolution shifts load from CPU (1080p) -> GPU (4K)
  const resCpuWeight = resolution === "1080p" ? 1.0 : resolution === "1440p" ? 0.62 : 0.34;
  const workloadCpuWeight = workload === "esports" ? 1.18 : workload === "aaa_gaming" ? 0.85 : 0.65;
  const gpuLoadPressure = Math.round(
    Math.min(98, (resolution === "4K" ? 95 : resolution === "1440p" ? 80 : workload === "esports" ? 56 : 70) * (1.25 - gScore * 0.45)),
  );
  const cpuLoadPressure = Math.round(
    Math.min(98, 72 * resCpuWeight * workloadCpuWeight * (1.35 - cGame * 0.55) + gScore * 22 * resCpuWeight),
  );

  // Key real-world test case: Ryzen 5 5600 + RTX 5090!
  const gap = gScore - cGame;
  let limiter: BottleneckLimiter = "balanced";
  let summary = "";

  if ((cpuLoadPressure - gpuLoadPressure >= 18) || (resolution === "1080p" && gap >= 0.14) || (workload === "esports" && resolution !== "4K" && cGame < 0.85 && gScore >= 0.62)) {
    limiter = "cpu_limited";
    summary = `At ${resolution}, ${gpu.brand} ${gpu.model} can prepare frames faster than ${cpu?.brand ?? "this CPU"} ${cpu?.model ?? ""} feeds them — especially in ${workload === "esports" ? "high-FPS competitive titles" : "CPU-heavy open-world scenes"}. Moving to 1440p/4K shifts more work back onto the GPU.`;
  } else if (gpuLoadPressure - cpuLoadPressure >= 20 || (resolution === "4K" && workload !== "esports")) {
    limiter = "gpu_limited";
    summary = `At ${resolution}, your graphics card is doing the heavy lifting (which is actually ideal for smooth, consistent AAA gaming). Upgrading the CPU would show little change in average FPS here.`;
  } else if (ramGb < 16) {
    limiter = "memory_limited";
    summary = "Less than 16 GB system RAM increases hitching and stutters in modern open-world titles.";
  } else {
    limiter = "balanced";
    summary = `Well-paired for ${resolution} ${WORKLOAD_OPTIONS.find((w) => w.value === workload)?.short ?? "gaming"} — neither the CPU nor GPU heavily starves the other under normal settings.`;
  }

  return {
    limiter,
    summary,
    cpuDemand: Math.max(15, Math.min(98, cpuLoadPressure)),
    gpuDemand: Math.max(15, Math.min(98, gpuLoadPressure)),
    memDemand: ramGb < 16 ? 85 : workload === "ray_tracing_4k" ? 72 : 52,
    storageDemand: isSata ? 42 : 26,
    conditions,
  };
}

export function analyzeBottleneck(
  input: {
    cpuSlug?: string;
    gpuSlug?: string;
    ramSlug?: string;
    storageSlug?: string;
    workload: BottleneckWorkload;
    resolution: "1080p" | "1440p" | "4K";
  },
  catalog: PcPartRecord[],
  benchmarks: BenchmarkRecord[],
  market: MarketConfig = DEFAULT_MARKETS[0],
  retailers: RetailerConfig[] = DEFAULT_RETAILERS,
  dbOffers: ProductOfferRecord[] = [],
  fx?: ExchangeRateInfo | Record<string, number>,
): BottleneckAnalysisResult {
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const cpu = input.cpuSlug ? bySlug.get(input.cpuSlug) : undefined;
  const gpu = input.gpuSlug ? bySlug.get(input.gpuSlug) : undefined;
  const ram = input.ramSlug ? bySlug.get(input.ramSlug) : undefined;
  const storage = input.storageSlug ? bySlug.get(input.storageSlug) : undefined;

  const main = evaluateScenario(cpu, gpu, ram, storage, input.workload, input.resolution);
  const hasBenchmarkEvidence = Boolean(
    gpu && benchmarks.some((b) => b.gpu_slug === (SAME_CHIP_AS[gpu.slug] ?? gpu.slug)),
  );

  // Suggest upgrade ONLY when evidence genuinely supports it (not automatically!)
  let upgradeAdvice: BottleneckUpgradeAdvice | null = null;
  const priceOf = (p: PcPartRecord) => {
    const best = getOffersForPart(p, market, retailers, dbOffers, fx).find((o) => o.isBestValue);
    return best?.deliveredTotalLocal ?? null;
  };

  // Building code, editing and streaming want more cores; games want faster ones
  const needsCores = ["compiling_dev", "video_editing", "streaming"].includes(input.workload);

  if (main.limiter === "cpu_limited" && cpu) {
    const fasterFor = (p: PcPartRecord) =>
      needsCores
        ? (p.specs.cores ?? 0) > Math.max(6, cpu.specs.cores ?? 0)
        : getCpuGamingIndex(p.slug) > getCpuGamingIndex(cpu.slug) + 0.05;
    const sameSocketUp = catalog
      .filter(
        (p) =>
          p.category === "cpu" && !p.sold_out &&
          p.slug !== cpu.slug &&
          p.specs.socket === cpu.specs.socket &&
          fasterFor(p),
      )
      .sort((a, b) => a.price_usd - b.price_usd)[0];
    const anyUp =
      sameSocketUp ??
      catalog
        .filter((p) => p.category === "cpu" && !p.sold_out && p.slug !== cpu.slug && fasterFor(p) && (needsCores || getCpuGamingIndex(p.slug) >= 0.94))
        .sort((a, b) => a.price_usd - b.price_usd)[0];
    if (anyUp) {
      const sameSocket = anyUp.specs.socket === cpu.specs.socket;
      upgradeAdvice = {
        category: "cpu",
        currentLabel: `${cpu.brand} ${cpu.model}`,
        suggestedLabel: `${anyUp.brand} ${anyUp.model}`,
        suggestedSlug: anyUp.slug,
        expectedBenefit: sameSocket
          ? "Higher 1% low FPS and peak frame rates on your existing socket without replacing the motherboard."
          : "Stronger gaming & multi-core ceiling, lifting CPU limits at 1080p/1440p.",
        tradeOff: sameSocket
          ? "Update your motherboard BIOS first; check cooler wattage rating."
          : `Requires a ${anyUp.specs.socket} motherboard${anyUp.specs.memorySupport?.includes("DDR5") ? " and DDR5 RAM" : ""}.`,
        estimatedPriceLocal: priceOf(anyUp),
      };
    }
  } else if (main.limiter === "memory_limited") {
    const targetCap = ["office_study", "esports", "aaa_gaming", "ray_tracing_4k"].includes(input.workload) ? 16 : 32;
    const ramType = ram?.specs.ramType ?? (cpu?.specs.memorySupport?.includes("DDR5") === false ? "DDR4" : "DDR5");
    const upRam = catalog
      .filter(
        (p) =>
          p.category === "ram" && !p.sold_out &&
          p.specs.ramType === ramType &&
          (p.specs.capacityGb ?? 0) >= targetCap,
      )
      .sort((a, b) => a.price_usd - b.price_usd)[0];
    if (upRam) {
      upgradeAdvice = {
        category: "ram",
        currentLabel: ram ? `${ram.brand} ${ram.model}` : "16 GB (assumed)",
        suggestedLabel: `${upRam.brand} ${upRam.model}`,
        suggestedSlug: upRam.slug,
        expectedBenefit: `Eliminates paging and stuttering in multitasking / ${input.workload.replace("_", " ")} workloads.`,
        tradeOff: "Replace existing sticks as a matched kit for stable dual-channel speeds.",
        estimatedPriceLocal: priceOf(upRam),
      };
    }
  } else if (main.limiter === "storage_limited" && storage) {
    const upSsd = catalog
      .filter(
        (p) =>
          p.category === "storage" && !p.sold_out &&
          p.specs.interface === "NVMe PCIe 4.0" &&
          (p.specs.capacityGb ?? 0) >= (storage.specs.capacityGb ?? 0),
      )
      .sort((a, b) => a.price_usd - b.price_usd)[0];
    if (upSsd) {
      upgradeAdvice = {
        category: "storage",
        currentLabel: `${storage.brand} ${storage.model}`,
        suggestedLabel: `${upSsd.brand} ${upSsd.model}`,
        suggestedSlug: upSsd.slug,
        expectedBenefit: "Much faster loading, copying and scratch space than a SATA drive.",
        tradeOff: "Your motherboard needs a free M.2 slot, and you'll have to copy your files over.",
        estimatedPriceLocal: priceOf(upSsd),
      };
    }
  } else if (main.limiter === "gpu_limited" && !gpu) {
    const firstGpu = catalog
      .filter((p) => p.category === "gpu" && !p.sold_out && hasFullSpecs(p) && (p.specs.vramGb ?? 0) >= (input.workload === "rendering_3d" ? 12 : 8))
      .sort((a, b) => a.price_usd - b.price_usd)[0];
    if (firstGpu) {
      upgradeAdvice = {
        category: "gpu",
        currentLabel: "Integrated Graphics",
        suggestedLabel: `${firstGpu.brand} ${firstGpu.model}`,
        suggestedSlug: firstGpu.slug,
        expectedBenefit: "The biggest single jump in speed you can make for this workload.",
        tradeOff: `Check PSU wattage (rec ${firstGpu.specs.recommendedPsuW}W) and case length (${firstGpu.specs.lengthMm} mm).`,
        estimatedPriceLocal: priceOf(firstGpu),
      };
    }
  } else if (main.limiter === "vram_limited") {
    const minVram = Math.max(12, (gpu?.specs.vramGb ?? 8) + 4);
    const upGpu = catalog
      .filter((p) => p.category === "gpu" && !p.sold_out && hasFullSpecs(p) && (p.specs.vramGb ?? 0) >= minVram)
      // More memory on a slower card would be a step back
      .filter((p) => gpuScore(p) >= gpuScore(gpu))
      .sort((a, b) => a.price_usd - b.price_usd)[0];
    if (upGpu) {
      upgradeAdvice = {
        category: "gpu",
        currentLabel: gpu ? `${gpu.brand} ${gpu.model}` : "Integrated Graphics",
        suggestedLabel: `${upGpu.brand} ${upGpu.model}`,
        suggestedSlug: upGpu.slug,
        expectedBenefit: `${upGpu.specs.vramGb} GB VRAM prevents texture stutters and unlocks larger local AI / 4K scenes.`,
        tradeOff: `Check PSU wattage (rec ${upGpu.specs.recommendedPsuW}W) and case length (${upGpu.specs.lengthMm} mm).`,
        estimatedPriceLocal: priceOf(upGpu),
      };
    }
  }

  // Cross-workload matrix proving the exact same pairing shifts with workload & resolution!
  const contrastSpecs: { workload: BottleneckWorkload; resolution: "1080p" | "1440p" | "4K" }[] = [
    { workload: "esports", resolution: "1080p" },
    { workload: "aaa_gaming", resolution: "1440p" },
    { workload: "ray_tracing_4k", resolution: "4K" },
    { workload: "local_ai", resolution: "1440p" },
  ];

  const crossWorkloadMatrix = contrastSpecs.map((spec) => {
    const res = evaluateScenario(cpu, gpu, ram, storage, spec.workload, spec.resolution);
    return {
      workload: spec.workload,
      workloadLabel: WORKLOAD_OPTIONS.find((w) => w.value === spec.workload)?.short ?? spec.workload,
      resolution: spec.resolution,
      limiter: res.limiter,
      limiterTitle: LIMITER_TITLES[res.limiter],
      shortReason: res.summary.match(/^.*?\.(?=\s|$)/)?.[0] ?? res.summary,
    };
  });

  return {
    workload: input.workload,
    workloadLabel: WORKLOAD_OPTIONS.find((w) => w.value === input.workload)?.label ?? input.workload,
    resolution: input.resolution,
    limiter: main.limiter,
    limiterTitle: LIMITER_TITLES[main.limiter],
    summary: main.summary,
    cpuDemandScore: main.cpuDemand,
    gpuDemandScore: main.gpuDemand,
    memoryDemandScore: main.memDemand,
    storageDemandScore: main.storageDemand,
    evidenceBasis: hasBenchmarkEvidence && ["esports", "aaa_gaming", "ray_tracing_4k", "rendering_3d"].includes(input.workload)
      ? "measured_and_heuristic"
      : "heuristic_only",
    conditions: main.conditions,
    uncertaintyNote:
      "No single percentage can describe a bottleneck — every PC shifts between CPU, GPU, VRAM, and RAM limits depending on the game, resolution, settings, and background apps.",
    upgradeAdvice,
    crossWorkloadMatrix,
  };
}
