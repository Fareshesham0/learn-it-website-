import { SAME_CHIP_AS } from "@/lib/data/more-parts";
import type { PcPartRecord } from "@/lib/pc-compatibility";
import type {
  BenchmarkRecord,
  BenchmarkResolution,
  PerformanceConfidence,
  PerformanceEstimateResult,
  ResolutionComparisonPoint,
  UpscalingMode,
} from "@/lib/pc-tools-types";

const PRESET_MULTIPLIERS: Record<string, Record<string, number>> = {
  "Cyberpunk 2077": { Medium: 1.38, High: 1.18, Ultra: 1.0 },
  "Counter-Strike 2": { Medium: 1.2, High: 1.0, Ultra: 0.88 },
  "Forza Horizon 5": { Medium: 1.3, High: 1.14, Ultra: 1.0 },
  "Red Dead Redemption 2": { Medium: 1.32, High: 1.15, Ultra: 1.0 },
  "Elden Ring": { Medium: 1.18, High: 1.0, Ultra: 0.92 },
  "Alan Wake 2": { Medium: 1.35, High: 1.0, Ultra: 0.78 },
  Valorant: { Medium: 1.15, High: 1.0, Ultra: 0.92 },
  "Grand Theft Auto V Enhanced": { Medium: 1.3, High: 1.14, Ultra: 1.0 },
  "Baldur's Gate 3": { Medium: 1.24, High: 1.1, Ultra: 1.0 },
  "Black Myth: Wukong": { Medium: 1.38, High: 1.0, Ultra: 0.74 },
};

const CPU_GAMING_TIER: Record<string, number> = {
  "amd-ryzen-5-5600": 0.78,
  "amd-ryzen-7-5700x3d": 0.92,
  "intel-core-i5-12400": 0.79,
  "intel-core-i5-14400f": 0.85,
  "intel-core-i5-13600kf": 0.9,
  "intel-core-i5-14600k": 0.92,
  "intel-core-i7-14700k": 0.95,
  "intel-core-ultra-5-245k": 0.89,
  "intel-core-ultra-7-265k": 0.92,
  "intel-core-ultra-9-285k": 0.94,
  "amd-ryzen-5-7600": 0.87,
  "amd-ryzen-5-7600x": 0.89,
  "amd-ryzen-7-7700x": 0.91,
  "amd-ryzen-5-9600x": 0.92,
  "amd-ryzen-7-9700x": 0.94,
  "amd-ryzen-9-9900x": 0.94,
  "amd-ryzen-7-7800x3d": 0.98,
  "amd-ryzen-7-9800x3d": 1.0,
  "amd-ryzen-9-9950x3d": 1.0,
  // Placed next to the closest chip of the same generation
  "amd-ryzen-5-4500": 0.66,
  "amd-ryzen-5-5500": 0.74,
  "amd-ryzen-5-5600x": 0.81,
  "amd-ryzen-7-5700g": 0.76,
  "amd-ryzen-7-5700x": 0.82,
  "amd-ryzen-7-5800x": 0.84,
  "amd-ryzen-7-5800xt": 0.84,
  "amd-ryzen-9-5900xt": 0.84,
  "amd-ryzen-9-5950x": 0.85,
  "amd-ryzen-5-8500g": 0.78,
  "amd-ryzen-5-8600g": 0.81,
  "amd-ryzen-7-8700g": 0.83,
  "amd-ryzen-9-7900": 0.89,
  "amd-ryzen-9-7900x": 0.91,
  "amd-ryzen-9-9950x": 0.95,
  "amd-ryzen-5-7600x3d": 0.95,
  "amd-ryzen-9-9900x3d": 0.99,
  "amd-ryzen-7-9850x3d": 1.0,
  "intel-core-i3-14100": 0.78,
  "intel-core-i3-14100f": 0.78,
  "intel-core-i5-12600k": 0.86,
  "intel-core-i5-12600kf": 0.86,
  "intel-core-i5-14400": 0.85,
  "intel-core-i7-12700": 0.87,
  "intel-core-i7-12700k": 0.89,
  "intel-core-i7-12700kf": 0.89,
  "intel-core-i9-12900k": 0.91,
  "intel-core-i9-12900kf": 0.91,
  "intel-core-i7-14700": 0.93,
  "intel-core-i7-14700f": 0.93,
  "intel-core-i7-14700kf": 0.95,
  "intel-core-i9-14900k": 0.96,
  "intel-core-i9-14900kf": 0.96,
  "intel-core-ultra-5-225": 0.84,
  "intel-core-ultra-5-225f": 0.84,
  "intel-core-ultra-5-250kf-plus": 0.92,
  "intel-core-ultra-7-265": 0.9,
  "intel-core-ultra-7-270k-plus": 0.95,
};

function isNvidiaRtx(gpu?: PcPartRecord): boolean {
  return Boolean(gpu && /rtx/i.test(`${gpu.brand} ${gpu.model}`));
}
function isNvidiaRtx40Or50(gpu?: PcPartRecord): boolean {
  return Boolean(gpu && /rtx\s*(40|50)/i.test(`${gpu.brand} ${gpu.model}`));
}
function isAmdRx9000(gpu?: PcPartRecord): boolean {
  return Boolean(gpu && /rx\s*90/i.test(`${gpu.brand} ${gpu.model}`));
}
function isAmdRx7000(gpu?: PcPartRecord): boolean {
  return Boolean(gpu && /rx\s*7\d{3}/i.test(`${gpu.brand} ${gpu.model}`));
}

export function getCpuGamingIndex(cpuSlug?: string): number {
  if (!cpuSlug) return 0.9;
  return CPU_GAMING_TIER[cpuSlug] ?? 0.88;
}

export function getUpscalingAvailability(gpu: PcPartRecord | undefined, mode: UpscalingMode): {
  supported: boolean;
  note: string | null;
} {
  if (mode === "Native") return { supported: true, note: null };
  if (mode === "DLSS Quality") {
    if (isNvidiaRtx(gpu)) return { supported: true, note: "NVIDIA DLSS Super Resolution (Quality preset) renders internally at ~67% scale." };
    return { supported: false, note: "DLSS is exclusive to NVIDIA GeForce RTX GPUs. Switch to FSR Quality or XeSS Quality for this card." };
  }
  if (mode === "Frame Generation") {
    if (isNvidiaRtx40Or50(gpu)) return { supported: true, note: "DLSS Frame Generation inserts AI frames — increases perceived smoothness but does not cut input latency like real frames." };
    if (isAmdRx9000(gpu) || isAmdRx7000(gpu)) return { supported: true, note: "FSR Frame Generation supported — best used when base FPS is already 55-60+ to keep input lag low." };
    return { supported: false, note: "Hardware/official Frame Generation is best supported on RTX 40/50 and RX 7000/9000 GPUs." };
  }
  if (mode === "FSR Quality") {
    return { supported: true, note: "AMD FSR Quality works across NVIDIA, AMD, and Intel GPUs." };
  }
  return { supported: true, note: "Intel XeSS works across GPUs (hardware XMX acceleration on Intel Arc)." };
}

function suggestMonitor(title: string, avgFps: number | null, res: BenchmarkResolution): string | null {
  if (!avgFps || res === "Workstation") return null;
  if (title === "Elden Ring") return `${res} · 60Hz–144Hz IPS/OLED (game engine caps at 60 FPS)`;
  if (avgFps >= 170) return `${res} · 180Hz–240Hz Adaptive Sync`;
  if (avgFps >= 115) return `${res} · 144Hz–165Hz Adaptive Sync`;
  if (avgFps >= 75) return `${res} · 100Hz–144Hz FreeSync / G-SYNC`;
  if (avgFps >= 50) return `${res} · 60Hz–100Hz VRR (enabling upscaling helps reach 90+ FPS)`;
  return `Drop one resolution tier (or enable DLSS/FSR Quality) to sustain 60+ FPS`;
}

export function estimatePerformance(
  input: {
    cpuSlug?: string;
    gpuSlug?: string;
    ramSlug?: string;
    title: string;
    resolution: BenchmarkResolution;
    preset: string;
    upscaling: UpscalingMode;
  },
  catalog: PcPartRecord[],
  benchmarks: BenchmarkRecord[],
): PerformanceEstimateResult {
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const cpu = input.cpuSlug ? bySlug.get(input.cpuSlug) : undefined;
  const gpu = input.gpuSlug ? bySlug.get(input.gpuSlug) : undefined;
  const ram = input.ramSlug ? bySlug.get(input.ramSlug) : undefined;
  const gpuVramGb = gpu?.specs.vramGb ?? null;

  const limitations = [
    "Actual FPS varies with driver updates, game patches, background apps, case airflow, and silicon boost clocks.",
    "Never treat estimated FPS as guaranteed — review the cited test rig and resolution conditions.",
  ];

  const isWorkstation = input.title.toLowerCase().includes("blender") || input.title.toLowerCase().includes("pugetbench");

  // Never fabricate numbers when there is no dedicated GPU benchmark!
  if (!gpu) {
    return {
      confidence: "unavailable",
      title: input.title,
      resolution: input.resolution,
      preset: input.preset,
      upscaling: input.upscaling,
      metricUnit: isWorkstation ? "Score" : "FPS",
      rangeLow: null,
      rangeMid: null,
      rangeHigh: null,
      low1pctFps: null,
      expectedVramGb: null,
      gpuVramGb: null,
      vramStatus: "unknown",
      cpuUtilizationLabel: "N/A",
      gpuUtilizationLabel: "N/A",
      upscalingNote: null,
      sourceRecord: null,
      adjustmentsApplied: [],
      limitations,
      unavailableReason:
        "No benchmark data is available for integrated graphics (iGPU-only builds). Add a dedicated GPU to compare against sourced review benchmarks.",
      multiResolution: [],
      monitorSuggestion: null,
    };
  }

  const isBlender = isWorkstation;
  const targetRes: BenchmarkResolution = isBlender ? "Workstation" : input.resolution === "Workstation" ? "1440p" : input.resolution;

  const findRecord = (res: BenchmarkResolution) =>
    benchmarks.find(
      (b) => b.gpu_slug === (SAME_CHIP_AS[gpu.slug] ?? gpu.slug) && b.title === input.title && b.resolution === res,
    ) ?? null;

  const record = findRecord(targetRes);
  if (!record || record.avg_fps === null) {
    return {
      confidence: "unavailable",
      title: input.title,
      resolution: targetRes,
      preset: input.preset,
      upscaling: input.upscaling,
      metricUnit: isBlender ? "Score" : "FPS",
      rangeLow: null,
      rangeMid: null,
      rangeHigh: null,
      low1pctFps: null,
      expectedVramGb: null,
      gpuVramGb,
      vramStatus: "unknown",
      cpuUtilizationLabel: "N/A",
      gpuUtilizationLabel: "N/A",
      upscalingNote: null,
      sourceRecord: null,
      adjustmentsApplied: [],
      limitations,
      unavailableReason: `No curated benchmark record found for ${gpu.brand} ${gpu.model} in ${input.title} at ${targetRes}. Learn-It leaves this unavailable rather than inventing an FPS number.`,
      multiResolution: [],
      monitorSuggestion: null,
    };
  }

  const adjustmentsApplied: string[] = [];
  let factor = 1.0;
  let confidence: PerformanceConfidence = "measured_reference";
  let ceiling = Infinity;

  if (!isBlender) {
    // 1. Graphics preset scaling relative to the record's baseline preset
    const table = PRESET_MULTIPLIERS[input.title];
    if (table && input.preset !== record.preset) {
      const targetM = table[input.preset] ?? 1.0;
      const baseM = table[record.preset] ?? 1.0;
      const ratio = targetM / baseM;
      factor *= ratio;
      adjustmentsApplied.push(`Preset scaled from ${record.preset} → ${input.preset} (${Math.round(ratio * 100)}%)`);
      confidence = "modelled_estimate";
    }

    // 2. Upscaling / Frame Generation
    const upscaleCheck = getUpscalingAvailability(gpu, input.upscaling);
    if (input.upscaling !== "Native" && upscaleCheck.supported) {
      if (input.upscaling === "DLSS Quality") {
        factor *= targetRes === "4K" ? 1.48 : targetRes === "1440p" ? 1.38 : 1.24;
        adjustmentsApplied.push("DLSS Quality upscaling applied (modelled boost)");
        confidence = "modelled_estimate";
      } else if (input.upscaling === "FSR Quality" || input.upscaling === "XeSS Quality") {
        factor *= targetRes === "4K" ? 1.42 : targetRes === "1440p" ? 1.32 : 1.2;
        adjustmentsApplied.push(`${input.upscaling} upscaling applied (modelled boost)`);
        confidence = "modelled_estimate";
      } else if (input.upscaling === "Frame Generation") {
        factor *= 1.62;
        adjustmentsApplied.push("Frame Generation applied (visual frame pacing; input latency stays near base FPS)");
        confidence = "modelled_estimate";
      }
    }

    // 3. CPU sensitivity adjustment at lower resolutions
    const cpuIdx = getCpuGamingIndex(cpu?.slug);
    const isEsports = input.title === "Counter-Strike 2" || input.title === "Valorant";
    const cpuFactorAt = (res: BenchmarkResolution) => {
      const sensitivity = isEsports
        ? res === "1080p" ? 0.85 : res === "1440p" ? 0.55 : 0.25
        : res === "1080p" ? 0.42 : res === "1440p" ? 0.2 : 0.08;
      return cpu && cpuIdx < 0.96 ? 1 - (1 - cpuIdx) * sensitivity : 1;
    };
    // More pixels never make a game faster, so no resolution may beat a lower one
    const lowerResolutions: BenchmarkResolution[] = targetRes === "4K" ? ["1080p", "1440p"] : targetRes === "1440p" ? ["1080p"] : [];
    for (const res of lowerResolutions) {
      const fps = findRecord(res)?.avg_fps;
      if (fps) ceiling = Math.min(ceiling, Number(fps) * factor * cpuFactorAt(res));
    }

    if (cpu && cpuIdx < 0.96) {
      const cpuFactor = cpuFactorAt(targetRes);
      if (cpuFactor < 0.985) {
        factor *= cpuFactor;
        adjustmentsApplied.push(`CPU scaling vs reference ${record.test_cpu} (${Math.round(cpuFactor * 100)}% at ${targetRes})`);
        confidence = "modelled_estimate";
      }
    }

    // 4. Low RAM advisory
    if (ram && (ram.specs.capacityGb ?? 16) < 16) {
      factor *= 0.88;
      ceiling *= 0.88;
      adjustmentsApplied.push("Under 16 GB system RAM penalty (-12%)");
      confidence = "modelled_estimate";
    }
  }

  let estMid = Number(record.avg_fps) * factor;
  if (estMid > ceiling) {
    factor *= ceiling / estMid;
    estMid = ceiling;
    adjustmentsApplied.push("Held at the frame rate this PC reaches at a lower resolution");
    confidence = "modelled_estimate";
  }
  if (input.title === "Elden Ring" && input.upscaling !== "Frame Generation") {
    estMid = Math.min(60, estMid);
  }
  const midRounded = Math.round(estMid);
  const lowRounded = Math.max(isBlender ? 100 : 6, Math.round(midRounded * (isBlender ? 0.95 : 0.92)));
  const highRounded = input.title === "Elden Ring" && input.upscaling !== "Frame Generation"
    ? Math.min(60, Math.round(midRounded * 1.04))
    : Math.round(midRounded * (isBlender ? 1.05 : 1.06));
  const low1pct = record.low_1pct_fps !== null
    ? Math.min(midRounded, Math.max(5, Math.round(Number(record.low_1pct_fps) * factor)))
    : null;

  const expectedVramGb = record.vram_usage_gb !== null
    ? Math.round(
        Number(record.vram_usage_gb) *
          (input.preset === "Medium" ? 0.82 : input.preset === "Ultra" ? 1.08 : 1.0) *
          10,
      ) / 10
    : null;

  let vramStatus: PerformanceEstimateResult["vramStatus"] = "unknown";
  if (expectedVramGb !== null && gpuVramGb !== null) {
    if (gpuVramGb >= expectedVramGb + 1.5) vramStatus = "comfortable";
    else if (gpuVramGb >= expectedVramGb - 0.3) vramStatus = "tight";
    else vramStatus = "insufficient";
  }

  const cpuIdx = getCpuGamingIndex(cpu?.slug);
  const isEsportsTitle = input.title === "Counter-Strike 2" || input.title === "Valorant";
  const cpuUtil = isBlender
    ? input.title.toLowerCase().includes("pugetbench")
      ? "High (CPU + GPU hybrid video timeline workload)"
      : "Low–Moderate (GPU Cycles mode)"
    : isEsportsTitle && targetRes === "1080p"
      ? "High (65–90% — competitive CPU-sensitive title)"
      : targetRes === "1080p" && cpuIdx < 0.86
        ? "High (60–85% — may limit peak GPU frames)"
        : targetRes === "4K"
          ? "Low–Moderate (20–45% — GPU leads)"
          : "Moderate (35–65%)";

  const gpuUtil = isBlender
    ? input.title.toLowerCase().includes("pugetbench")
      ? "High (GPU effects, color & hardware encode/decode)"
      : "Very High (95–100% rendering load)"
    : targetRes === "4K"
      ? "Very High (96–99% — GPU-bound)"
      : targetRes === "1080p" && (isEsportsTitle || cpuIdx < 0.84)
        ? "Moderate–High (60–85%)"
        : "High (88–99%)";

  const multiResolution: ResolutionComparisonPoint[] = isBlender
    ? []
    : (["1080p", "1440p", "4K"] as const).map((r) => {
        const rec = findRecord(r);
        if (!rec || rec.avg_fps === null) {
          return { resolution: r, avgFps: null, low1pctFps: null, confidence: "unavailable" };
        }
        return {
          resolution: r,
          avgFps: Math.round(Number(rec.avg_fps)),
          low1pctFps: rec.low_1pct_fps !== null ? Math.round(Number(rec.low_1pct_fps)) : null,
          confidence: "measured_reference",
        };
      });

  const upscaleInfo = getUpscalingAvailability(gpu, input.upscaling);

  return {
    confidence,
    title: input.title,
    resolution: targetRes,
    preset: input.preset,
    upscaling: input.upscaling,
    metricUnit: record.metric_unit,
    rangeLow: lowRounded,
    rangeMid: midRounded,
    rangeHigh: highRounded,
    low1pctFps: low1pct,
    expectedVramGb,
    gpuVramGb,
    vramStatus,
    cpuUtilizationLabel: cpuUtil,
    gpuUtilizationLabel: gpuUtil,
    upscalingNote: upscaleInfo.note,
    sourceRecord: record,
    adjustmentsApplied,
    limitations: record.notes ? [record.notes, ...limitations] : limitations,
    unavailableReason: null,
    multiResolution,
    monitorSuggestion: suggestMonitor(input.title, midRounded, targetRes),
  };
}
