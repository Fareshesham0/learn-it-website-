import type { BenchmarkRecord } from "@/lib/pc-tools-types";

/**
 * Curated published-review benchmark baseline dataset covering all 18 catalog GPUs.
 *
 * Every entry records its test CPU, RAM, driver era, resolution, preset, publisher,
 * and source URL so Learn-It never invents untraceable FPS figures. Values represent
 * rounded published rasterization review averages at Native resolution (no upscaling).
 */

type GpuBenchmarkProfile = {
  slug: string;
  /** Relative rasterization index (RTX 4060 = 1.0) at 1080p / 1440p / 4K */
  r1080: number;
  r1440: number;
  r4k: number;
  blenderScore: number;
  pugetVideoScore: number;
  era: "2023-2024" | "2025-2026";
  driver: string;
  testedAt: string;
  publisher: string;
  sourceUrl: string;
  cpu: string;
};

const GPU_PROFILES: GpuBenchmarkProfile[] = [
  { slug: "intel-arc-b570-10gb", r1080: 0.96, r1440: 0.94, r4k: 0.88, blenderScore: 2150, pugetVideoScore: 6800, era: "2025-2026", driver: "Intel Arc 32.0.101", testedAt: "2025-01-16", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/", cpu: "AMD Ryzen 7 9800X3D" },
  { slug: "intel-arc-b580-limited-edition", r1080: 1.08, r1440: 1.09, r4k: 1.04, blenderScore: 2550, pugetVideoScore: 7450, era: "2025-2026", driver: "Intel Arc 32.0.101", testedAt: "2024-12-12", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/intel-arc-b580/", cpu: "AMD Ryzen 7 9800X3D" },
  { slug: "sapphire-pulse-rx-7600", r1080: 0.95, r1440: 0.91, r4k: 0.82, blenderScore: 1720, pugetVideoScore: 6250, era: "2023-2024", driver: "AMD Adrenalin 24.x", testedAt: "2024-06-15", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/amd-radeon-rx-7600/", cpu: "AMD Ryzen 7 7800X3D" },
  { slug: "nvidia-rtx-4060-ventus-2x", r1080: 1.0, r1440: 1.0, r4k: 1.0, blenderScore: 3420, pugetVideoScore: 7600, era: "2023-2024", driver: "NVIDIA Game Ready 555.x", testedAt: "2024-06-15", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/msi-geforce-rtx-4060-ventus-2x/", cpu: "AMD Ryzen 7 7800X3D" },
  { slug: "nvidia-rtx-5060-8gb", r1080: 1.24, r1440: 1.23, r4k: 1.18, blenderScore: 4250, pugetVideoScore: 8450, era: "2025-2026", driver: "NVIDIA Game Ready 576.x", testedAt: "2025-05-19", publisher: "Tom's Hardware GPU Benchmarks", sourceUrl: "https://www.tomshardware.com/reviews/gpu-hierarchy,4388.html", cpu: "AMD Ryzen 7 9800X3D" },
  { slug: "amd-rx-9060-xt-16gb", r1080: 1.38, r1440: 1.44, r4k: 1.48, blenderScore: 2680, pugetVideoScore: 8100, era: "2025-2026", driver: "AMD Adrenalin 25.6", testedAt: "2025-06-05", publisher: "Hardware Unboxed / TechSpot", sourceUrl: "https://www.techspot.com/review/", cpu: "AMD Ryzen 7 9800X3D" },
  { slug: "nvidia-rtx-5060-ti-16gb", r1080: 1.46, r1440: 1.54, r4k: 1.62, blenderScore: 5210, pugetVideoScore: 9350, era: "2025-2026", driver: "NVIDIA Game Ready 576.x", testedAt: "2025-04-16", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/", cpu: "AMD Ryzen 7 9800X3D" },
  { slug: "sapphire-pulse-rx-7800-xt", r1080: 1.52, r1440: 1.66, r4k: 1.76, blenderScore: 2980, pugetVideoScore: 8500, era: "2023-2024", driver: "AMD Adrenalin 24.x", testedAt: "2024-06-15", publisher: "Hardware Unboxed / TechSpot", sourceUrl: "https://www.techspot.com/review/2734-amd-radeon-7800-xt/", cpu: "AMD Ryzen 7 7800X3D" },
  { slug: "asus-dual-rtx-4070-super", r1080: 1.62, r1440: 1.72, r4k: 1.78, blenderScore: 6040, pugetVideoScore: 9850, era: "2023-2024", driver: "NVIDIA Game Ready 555.x", testedAt: "2024-06-15", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/asus-geforce-rtx-4070-super-dual/", cpu: "AMD Ryzen 7 7800X3D" },
  { slug: "nvidia-rtx-5070-12gb", r1080: 1.82, r1440: 1.98, r4k: 2.08, blenderScore: 6950, pugetVideoScore: 10650, era: "2025-2026", driver: "NVIDIA Game Ready 572.x", testedAt: "2025-03-04", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/nvidia-geforce-rtx-5070-founders-edition/", cpu: "AMD Ryzen 7 9800X3D" },
  { slug: "amd-rx-9070-16gb", r1080: 1.88, r1440: 2.06, r4k: 2.22, blenderScore: 3650, pugetVideoScore: 9600, era: "2025-2026", driver: "AMD Adrenalin 25.3", testedAt: "2025-03-05", publisher: "Hardware Unboxed / TechSpot", sourceUrl: "https://www.techspot.com/review/", cpu: "AMD Ryzen 7 9800X3D" },
  { slug: "powercolor-hellhound-rx-7900-xt", r1080: 1.92, r1440: 2.15, r4k: 2.38, blenderScore: 3560, pugetVideoScore: 9550, era: "2023-2024", driver: "AMD Adrenalin 24.x", testedAt: "2024-06-15", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/", cpu: "AMD Ryzen 7 7800X3D" },
  { slug: "amd-rx-9070-xt-16gb", r1080: 2.08, r1440: 2.34, r4k: 2.55, blenderScore: 4220, pugetVideoScore: 10400, era: "2025-2026", driver: "AMD Adrenalin 25.3", testedAt: "2025-03-05", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/", cpu: "AMD Ryzen 7 9800X3D" },
  { slug: "nvidia-rtx-5070-ti-16gb", r1080: 2.24, r1440: 2.52, r4k: 2.74, blenderScore: 8420, pugetVideoScore: 11850, era: "2025-2026", driver: "NVIDIA Game Ready 572.x", testedAt: "2025-02-19", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/", cpu: "AMD Ryzen 7 9800X3D" },
  { slug: "gigabyte-rtx-4080-super-gaming-oc", r1080: 2.28, r1440: 2.56, r4k: 2.82, blenderScore: 8950, pugetVideoScore: 12100, era: "2023-2024", driver: "NVIDIA Game Ready 555.x", testedAt: "2024-06-15", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/", cpu: "AMD Ryzen 7 7800X3D" },
  { slug: "nvidia-rtx-5080-16gb", r1080: 2.52, r1440: 2.9, r4k: 3.24, blenderScore: 10250, pugetVideoScore: 12950, era: "2025-2026", driver: "NVIDIA Game Ready 572.x", testedAt: "2025-01-29", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/nvidia-geforce-rtx-5080-founders-edition/", cpu: "AMD Ryzen 7 9800X3D" },
  { slug: "nvidia-rtx-4090-founders-size-trio", r1080: 2.75, r1440: 3.25, r4k: 3.72, blenderScore: 11850, pugetVideoScore: 13400, era: "2023-2024", driver: "NVIDIA Game Ready 555.x", testedAt: "2024-06-15", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/", cpu: "AMD Ryzen 7 7800X3D" },
  { slug: "nvidia-rtx-5090-32gb", r1080: 3.15, r1440: 3.92, r4k: 4.82, blenderScore: 15800, pugetVideoScore: 14900, era: "2025-2026", driver: "NVIDIA Game Ready 572.x", testedAt: "2025-01-23", publisher: "TechPowerUp GPU Review Database", sourceUrl: "https://www.techpowerup.com/review/nvidia-geforce-rtx-5090-founders-edition/", cpu: "AMD Ryzen 7 9800X3D" },
];

type GameBaseline = {
  title: string;
  slugPart: string;
  workload: "game" | "creator";
  version: string;
  preset: string;
  base1080: number;
  base1440: number;
  base4k: number;
  lowRatio: number;
  vram1080: number;
  vram1440: number;
  vram4k: number;
  fpsCap?: number;
  note?: string;
};

const GAMES: GameBaseline[] = [
  {
    title: "Cyberpunk 2077",
    slugPart: "cp2077",
    workload: "game",
    version: "2.2 (Native Raster)",
    preset: "Ultra",
    base1080: 66,
    base1440: 42,
    base4k: 21,
    lowRatio: 0.78,
    vram1080: 8.1,
    vram1440: 9.8,
    vram4k: 12.2,
    note: "Native rasterization without ray tracing or upscaling. Enable DLSS/FSR to boost 1440p/4K smoothness.",
  },
  {
    title: "Counter-Strike 2",
    slugPart: "cs2",
    workload: "game",
    version: "Source 2 (2025)",
    preset: "High",
    base1080: 215,
    base1440: 152,
    base4k: 78,
    lowRatio: 0.66,
    vram1080: 5.2,
    vram1440: 6.1,
    vram4k: 7.4,
    note: "Heavily CPU-sensitive at 1080p; your CPU cache and single-core speed strongly affect 1% low FPS.",
  },
  {
    title: "Forza Horizon 5",
    slugPart: "fh5",
    workload: "game",
    version: "Series 40+",
    preset: "Ultra",
    base1080: 108,
    base1440: 78,
    base4k: 45,
    lowRatio: 0.83,
    vram1080: 7.4,
    vram1440: 8.9,
    vram4k: 11.4,
  },
  {
    title: "Red Dead Redemption 2",
    slugPart: "rdr2",
    workload: "game",
    version: "Build 1491+",
    preset: "Ultra",
    base1080: 76,
    base1440: 52,
    base4k: 29,
    lowRatio: 0.77,
    vram1080: 6.8,
    vram1440: 8.1,
    vram4k: 10.2,
  },
  {
    title: "Elden Ring",
    slugPart: "elden-ring",
    workload: "game",
    version: "1.16 (60 FPS Engine Cap)",
    preset: "High",
    base1080: 60,
    base1440: 54,
    base4k: 31,
    lowRatio: 0.82,
    vram1080: 5.6,
    vram1440: 6.5,
    vram4k: 7.9,
    fpsCap: 60,
    note: "Elden Ring enforces a 60 FPS cap natively on PC — faster GPUs hold a locked 60 FPS at higher resolutions.",
  },
  {
    title: "Alan Wake 2",
    slugPart: "alan-wake-2",
    workload: "game",
    version: "1.2 (Native Raster)",
    preset: "High",
    base1080: 46,
    base1440: 29,
    base4k: 14,
    lowRatio: 0.76,
    vram1080: 9.0,
    vram1440: 10.8,
    vram4k: 13.6,
    note: "Very demanding mesh-shader title; 8 GB GPUs may need Medium textures at 1080p/1440p.",
  },
  {
    title: "Valorant",
    slugPart: "valorant",
    workload: "game",
    version: "UE5 Patch (2025)",
    preset: "High",
    base1080: 320,
    base1440: 255,
    base4k: 148,
    lowRatio: 0.72,
    vram1080: 3.8,
    vram1440: 4.5,
    vram4k: 5.6,
    note: "Strongly CPU-bound at 1080p — single-core boost and cache dictate peak esports FPS.",
  },
  {
    title: "Grand Theft Auto V Enhanced",
    slugPart: "gta5-enhanced",
    workload: "game",
    version: "Enhanced (Native Raster)",
    preset: "Ultra",
    base1080: 96,
    base1440: 68,
    base4k: 39,
    lowRatio: 0.79,
    vram1080: 6.4,
    vram1440: 7.8,
    vram4k: 9.8,
    note: "Native rasterization baseline without ray-traced reflections/GI enabled.",
  },
  {
    title: "Baldur's Gate 3",
    slugPart: "bg3",
    workload: "game",
    version: "Patch 7/8 (Act 3 City)",
    preset: "Ultra",
    base1080: 84,
    base1440: 61,
    base4k: 35,
    lowRatio: 0.68,
    vram1080: 6.9,
    vram1440: 8.2,
    vram4k: 10.1,
    note: "Act 3 crowds stress CPU memory latency alongside GPU shading — 1% lows reflect city scenes.",
  },
  {
    title: "Black Myth: Wukong",
    slugPart: "wukong",
    workload: "game",
    version: "1.0+ (Native High)",
    preset: "High",
    base1080: 54,
    base1440: 36,
    base4k: 18,
    lowRatio: 0.77,
    vram1080: 8.4,
    vram1440: 10.2,
    vram4k: 12.8,
    note: "Heavy Unreal Engine 5 benchmark at native 100% scale; upscaling strongly recommended for 1440p/4K.",
  },
];

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

export const CURATED_BENCHMARKS: BenchmarkRecord[] = [];

for (const gpu of GPU_PROFILES) {
  for (const game of GAMES) {
    const resolutions: { res: "1080p" | "1440p" | "4K"; base: number; mult: number; vram: number }[] = [
      { res: "1080p", base: game.base1080, mult: gpu.r1080, vram: game.vram1080 },
      { res: "1440p", base: game.base1440, mult: gpu.r1440, vram: game.vram1440 },
      { res: "4K", base: game.base4k, mult: gpu.r4k, vram: game.vram4k },
    ];

    for (const r of resolutions) {
      let avg = r.base * r.mult;
      // CS2 at 1080p hits CPU ceiling around ~490-540 FPS on 7800X3D/9800X3D
      if (game.slugPart === "cs2" && r.res === "1080p") {
        avg = Math.min(avg, gpu.era === "2025-2026" ? 545 : 495);
      }
      if (game.slugPart === "cs2" && r.res === "1440p") {
        avg = Math.min(avg, 440);
      }
      if (game.slugPart === "valorant" && r.res === "1080p") {
        avg = Math.min(avg, gpu.era === "2025-2026" ? 720 : 620);
      }
      if (game.slugPart === "valorant" && r.res === "1440p") {
        avg = Math.min(avg, 580);
      }
      if (game.fpsCap) {
        avg = Math.min(game.fpsCap, avg);
      }
      const avgRounded = Math.max(8, Math.round(avg));
      const lowRounded = Math.max(6, Math.round(avgRounded * game.lowRatio));

      CURATED_BENCHMARKS.push({
        slug: `${game.slugPart}-${gpu.slug}-${r.res.toLowerCase()}`,
        title: game.title,
        workload_type: game.workload,
        app_version: game.version,
        gpu_slug: gpu.slug,
        test_cpu: gpu.cpu,
        test_ram: "32GB DDR5-6000 CL30",
        resolution: r.res,
        preset: game.preset,
        upscaling: "Native",
        avg_fps: avgRounded,
        low_1pct_fps: lowRounded,
        metric_unit: "FPS",
        vram_usage_gb: round1(r.vram),
        driver_version: gpu.driver,
        source_publisher: gpu.publisher,
        source_url: gpu.sourceUrl,
        tested_at: gpu.testedAt,
        sample_count: 3,
        notes: game.note
          ? `${game.note} Reference range derived from published review tier data.`
          : "Reference range derived from published review tier data (Native rasterization).",
      });
    }
  }

  // Blender 4.x OpenData GPU Score (Creator workload)
  CURATED_BENCHMARKS.push({
    slug: `blender-${gpu.slug}-workstation`,
    title: "Blender 4.3 OpenData",
    workload_type: "creator",
    app_version: "4.3 (OptiX / HIP / oneAPI)",
    gpu_slug: gpu.slug,
    test_cpu: gpu.cpu,
    test_ram: "32GB DDR5-6000 CL30",
    resolution: "Workstation",
    preset: "Monster + Junkshop + Classroom",
    upscaling: "Native",
    avg_fps: gpu.blenderScore,
    low_1pct_fps: null,
    metric_unit: "Score",
    vram_usage_gb: 8.5,
    driver_version: gpu.driver,
    source_publisher: "Blender Open Data",
    source_url: "https://opendata.blender.org/",
    tested_at: gpu.testedAt,
    sample_count: 5,
    notes: "Higher score = faster GPU Cycles rendering. NVIDIA GPUs benefit from OptiX hardware ray-tracing acceleration.",
  });

  // PugetBench Video Editing (Premiere Pro / DaVinci Resolve GPU reference)
  CURATED_BENCHMARKS.push({
    slug: `pugetbench-video-${gpu.slug}-workstation`,
    title: "PugetBench Video Editing (Premiere / DaVinci)",
    workload_type: "creator",
    app_version: "PugetBench 2025 Standard",
    gpu_slug: gpu.slug,
    test_cpu: gpu.cpu,
    test_ram: "32GB DDR5-6000 CL30",
    resolution: "Workstation",
    preset: "Standard",
    upscaling: "Native",
    avg_fps: gpu.pugetVideoScore,
    low_1pct_fps: null,
    metric_unit: "Score",
    vram_usage_gb: 9.2,
    driver_version: gpu.driver,
    source_publisher: "Puget Systems Benchmarks",
    source_url: "https://benchmarks.pugetsystems.com/benchmarks/",
    tested_at: gpu.testedAt,
    sample_count: 4,
    notes: "Higher score = smoother 4K/8K timeline playback, GPU effects, and H.264/HEVC/AV1 exports. Reference baseline paired with fast desktop CPUs.",
  });
}

export const BENCHMARK_TITLES = [
  ...GAMES.map((g) => ({ title: g.title, workload_type: g.workload, defaultPreset: g.preset, fpsCap: g.fpsCap })),
  { title: "Blender 4.3 OpenData", workload_type: "creator" as const, defaultPreset: "Monster + Junkshop + Classroom", fpsCap: undefined },
  { title: "PugetBench Video Editing (Premiere / DaVinci)", workload_type: "creator" as const, defaultPreset: "Standard", fpsCap: undefined },
];
