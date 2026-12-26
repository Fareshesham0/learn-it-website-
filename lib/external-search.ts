import "server-only";

export type ParsedRequirementTier = {
  os?: string;
  cpu?: string;
  ramGb?: number;
  gpu?: string;
  storage?: string;
  rawLines: string[];
};

export type ExternalSpecProfile = {
  name: string;
  kind: "game" | "app";
  sourceName: string;
  officialUrl: string;
  appId?: number;
  platforms: { windows: boolean; mac: boolean; linux: boolean };
  minimum: ParsedRequirementTier;
  recommended?: ParsedRequirementTier;
  notes?: string;
};

export type UserHardwareSpecs = {
  /** A Snapdragon laptop, which runs most Windows games through a translation layer. */
  isSnapdragon?: boolean;
  /** The graphics were worked out from the processor's name, not given. */
  gpuFromCpu?: boolean;
  raw: string;
  os?: "windows" | "macos" | "linux";
  isLaptop?: boolean;
  isAppleSilicon?: boolean;
  appleChip?: string;
  gpuLabel?: string;
  gpuScore?: number;
  isIntegratedGpu?: boolean;
  cpuLabel?: string;
  cpuScore?: number;
  ramGb?: number;
};

export type ExternalWebAnswer = {
  title: string;
  summary: string;
  url: string;
  publisher: string;
  relatedLinks: {
    title: string;
    subtitle: string;
    url: string;
    publisher: string;
  }[];
};

const CACHE_TTL_MS = 15 * 60_000;
const specCache = new Map<string, { at: number; value: ExternalSpecProfile | null }>();
const webCache = new Map<string, { at: number; value: ExternalWebAnswer | null }>();

const TITLE_ALIASES: Record<string, string> = {
  gow: "God of War",
  "gow 2018": "God of War",
  "gow ragnarok": "God of War Ragnarök",
  "god of war ragnarok": "God of War Ragnarök",
  "gta 5": "Grand Theft Auto V",
  "gta v": "Grand Theft Auto V",
  gta5: "Grand Theft Auto V",
  rdr2: "Red Dead Redemption 2",
  "rdr 2": "Red Dead Redemption 2",
  cs2: "Counter-Strike 2",
  csgo: "Counter-Strike 2",
  "cs go": "Counter-Strike 2",
  bg3: "Baldur's Gate 3",
  lol: "League of Legends",
  val: "Valorant",
  valorant: "Valorant",
  mc: "Minecraft",
  "minecraft java": "Minecraft: Java Edition",
  fn: "Fortnite",
  fortnite: "Fortnite",
  genshin: "Genshin Impact",
  "genshin impact": "Genshin Impact",
  premiere: "Adobe Premiere Pro",
  "premiere pro": "Adobe Premiere Pro",
  photoshop: "Adobe Photoshop",
  davinci: "DaVinci Resolve",
  resolve: "DaVinci Resolve",
  "davinci resolve": "DaVinci Resolve",
  blender: "Blender",
  roblox: "Roblox",
  cp2077: "Cyberpunk 2077",
  "call of duty mw": "Call of Duty: Modern Warfare",
  "cod mw": "Call of Duty: Modern Warfare",
  "mw 2019": "Call of Duty: Modern Warfare",
  "cod mw2": "Call of Duty: Modern Warfare II",
  "cod mw3": "Call of Duty: Modern Warfare III",
  "cod bo6": "Call of Duty: Black Ops 6",
  warzone: "Call of Duty: Warzone",
};

const OFFICIAL_NON_STEAM_PROFILES: Record<string, ExternalSpecProfile> = {
  valorant: {
    name: "Valorant",
    kind: "game",
    sourceName: "Riot Games Official Specs",
    officialUrl: "https://playvalorant.com/en-us/specs/",
    platforms: { windows: true, mac: false, linux: false },
    minimum: {
      os: "Windows 10 (Build 19041+) / 11 64-bit",
      cpu: "Intel Core 2 Duo E8400 / AMD Athlon 200GE",
      ramGb: 4,
      gpu: "Intel HD 4000 / AMD Radeon R5 220",
      rawLines: ["OS: Windows 10/11 64-bit", "CPU: Intel Core 2 Duo E8400", "RAM: 4 GB", "GPU: Intel HD 4000"],
    },
    recommended: {
      os: "Windows 10/11 64-bit",
      cpu: "Intel i3-4150 / AMD Ryzen 3 1200",
      ramGb: 4,
      gpu: "GeForce GT 730 / Radeon R7 240",
      rawLines: ["OS: Windows 10/11 64-bit", "CPU: Intel i3-4150", "RAM: 4 GB", "GPU: NVIDIA GeForce GT 730"],
    },
    notes: "144+ FPS targets Intel i5-9400F & GTX 1050 Ti. Windows 11 requires TPM 2.0 & Secure Boot enabled for Vanguard.",
  },
  fortnite: {
    name: "Fortnite",
    kind: "game",
    sourceName: "Epic Games Official Support",
    officialUrl: "https://www.epicgames.com/help/c-34254770/c-38015632/what-are-the-system-requirements-for-fortnite-on-pc-a16548002",
    platforms: { windows: true, mac: false, linux: false },
    minimum: {
      os: "Windows 10 64-bit",
      cpu: "Intel Core i3-3225 3.3 GHz",
      ramGb: 8,
      gpu: "Intel HD 4000 / AMD Radeon Vega 8",
      rawLines: ["OS: Windows 10 64-bit", "CPU: Core i3-3225 3.3 GHz", "RAM: 8 GB", "GPU: Intel HD 4000 / Vega 8"],
    },
    recommended: {
      os: "Windows 10/11 64-bit",
      cpu: "Intel Core i5-7300U / AMD Ryzen 5",
      ramGb: 16,
      gpu: "NVIDIA GTX 960 / AMD R9 280 (2 GB VRAM)",
      rawLines: ["OS: Windows 10/11 64-bit", "CPU: Core i5-7300U", "RAM: 16 GB", "GPU: GTX 960 / R9 280"],
    },
    notes: "Use Performance Mode for noticeably higher FPS on integrated graphics or older laptops.",
  },
  "minecraft: java edition": {
    name: "Minecraft: Java Edition",
    kind: "game",
    sourceName: "Minecraft Official Help",
    officialUrl: "https://help.minecraft.net/hc/en-us/articles/4409225939853-Minecraft-Java-Edition-System-Requirements",
    platforms: { windows: true, mac: true, linux: true },
    minimum: {
      os: "Windows 10+, macOS, or Linux",
      cpu: "4-core modern CPU (Intel/AMD/Apple)",
      ramGb: 8,
      gpu: "OpenGL 4.4 / Vulkan capable GPU",
      rawLines: ["OS: Windows / macOS / Linux", "CPU: 4-core CPU", "RAM: 8 GB", "GPU: OpenGL 4.4 compatible"],
    },
    recommended: {
      os: "Windows 10/11, macOS, or Linux",
      cpu: "6-core CPU (Intel i5 / Ryzen 5)",
      ramGb: 16,
      gpu: "NVIDIA GTX 1060 / AMD equivalent",
      rawLines: ["OS: Windows / macOS / Linux", "CPU: 6-core CPU", "RAM: 16 GB", "GPU: GTX 1060 or equivalent"],
    },
    notes: "Heavy modpacks and shader packs benefit strongly from 16 GB+ RAM and a dedicated GPU.",
  },
  minecraft: {
    name: "Minecraft: Java Edition",
    kind: "game",
    sourceName: "Minecraft Official Help",
    officialUrl: "https://help.minecraft.net/hc/en-us/articles/4409225939853-Minecraft-Java-Edition-System-Requirements",
    platforms: { windows: true, mac: true, linux: true },
    minimum: {
      os: "Windows 10+, macOS, or Linux",
      cpu: "4-core modern CPU (Intel/AMD/Apple)",
      ramGb: 8,
      gpu: "OpenGL 4.4 / Vulkan capable GPU",
      rawLines: ["OS: Windows / macOS / Linux", "CPU: 4-core CPU", "RAM: 8 GB", "GPU: OpenGL 4.4 compatible"],
    },
    recommended: {
      os: "Windows 10/11, macOS, or Linux",
      cpu: "6-core CPU (Intel i5 / Ryzen 5)",
      ramGb: 16,
      gpu: "NVIDIA GTX 1060 / AMD equivalent",
      rawLines: ["OS: Windows / macOS / Linux", "CPU: 6-core CPU", "RAM: 16 GB", "GPU: GTX 1060 or equivalent"],
    },
    notes: "Bedrock Edition on Windows is even lighter than Java Edition. Shaders/mods need more GPU & RAM.",
  },
  roblox: {
    name: "Roblox",
    kind: "game",
    sourceName: "Roblox Official Support",
    officialUrl: "https://en.help.roblox.com/hc/en-us/articles/203312800-Computer-Hardware-Operating-System-Requirements",
    platforms: { windows: true, mac: true, linux: false },
    minimum: {
      os: "Windows 10+ or macOS 10.13+",
      cpu: "1.6 GHz+ processor",
      ramGb: 4,
      gpu: "DirectX 10+ graphics",
      rawLines: ["OS: Windows 10+ / macOS 10.13+", "CPU: 1.6 GHz+", "RAM: 4 GB", "GPU: DirectX 10+"],
    },
    recommended: {
      os: "Windows 10/11 or recent macOS",
      cpu: "Modern 4-core CPU",
      ramGb: 8,
      gpu: "Modern integrated (Iris Xe / Vega) or dedicated GPU",
      rawLines: ["OS: Windows 10/11 / macOS", "CPU: 4-core CPU", "RAM: 8 GB", "GPU: Iris Xe / GTX 1050+"],
    },
  },
  "league of legends": {
    name: "League of Legends",
    kind: "game",
    sourceName: "Riot Games Official Specs",
    officialUrl: "https://support.riotgames.com/en-us/riot/performance/minimum-and-recommended-pc-system-requirements-for-riot-games",
    platforms: { windows: true, mac: true, linux: false },
    minimum: {
      os: "Windows 10+ or macOS 12+",
      cpu: "Intel Core i3-530 / AMD A6-3650",
      ramGb: 4,
      gpu: "Intel HD 4600 / NVIDIA GeForce 9600GT",
      rawLines: ["OS: Windows 10+ / macOS 12+", "CPU: Core i3-530", "RAM: 4 GB", "GPU: Intel HD 4600"],
    },
    recommended: {
      os: "Windows 10/11 or macOS 12+",
      cpu: "Intel Core i5-3300 / AMD Ryzen 3 1200",
      ramGb: 8,
      gpu: "NVIDIA GeForce GTX 560 / AMD Radeon HD 6950",
      rawLines: ["OS: Windows 10/11 / macOS 12+", "CPU: Core i5-3300", "RAM: 8 GB", "GPU: GTX 560 / HD 6950"],
    },
  },
  "genshin impact": {
    name: "Genshin Impact",
    kind: "game",
    sourceName: "HoYoverse Official Specs",
    officialUrl: "https://genshin.hoyoverse.com/",
    platforms: { windows: true, mac: false, linux: false },
    minimum: {
      os: "Windows 7 SP1 / 10 64-bit",
      cpu: "Intel Core i5 or equivalent",
      ramGb: 8,
      gpu: "NVIDIA GeForce GT 1030 or higher",
      rawLines: ["OS: Windows 64-bit", "CPU: Intel Core i5", "RAM: 8 GB", "GPU: NVIDIA GT 1030"],
    },
    recommended: {
      os: "Windows 10/11 64-bit",
      cpu: "Intel Core i7 or equivalent",
      ramGb: 16,
      gpu: "NVIDIA GeForce GTX 1060 6GB or higher",
      rawLines: ["OS: Windows 10/11 64-bit", "CPU: Intel Core i7", "RAM: 16 GB", "GPU: GTX 1060 6GB"],
    },
    notes: "Plan for ~100 GB+ of free SSD storage as updates grow over time.",
  },
  blender: {
    name: "Blender",
    kind: "app",
    sourceName: "Blender Official Requirements",
    officialUrl: "https://www.blender.org/download/requirements/",
    platforms: { windows: true, mac: true, linux: true },
    minimum: {
      os: "Windows 8.1+, macOS 11.2+, or Linux",
      cpu: "4-core CPU with SSE4.2",
      ramGb: 8,
      gpu: "2 GB VRAM GPU with OpenGL 4.3",
      rawLines: ["OS: Windows / macOS / Linux", "CPU: 4-core SSE4.2", "RAM: 8 GB", "GPU: 2 GB VRAM OpenGL 4.3"],
    },
    recommended: {
      os: "Windows 10/11, macOS 13+, or Linux",
      cpu: "8-core CPU (Ryzen 7 / i7 / Apple M-series)",
      ramGb: 32,
      gpu: "8 GB+ VRAM (RTX 3060 / 4060+ recommended for Cycles)",
      rawLines: ["OS: Windows / macOS / Linux", "CPU: 8-core CPU", "RAM: 32 GB", "GPU: 8 GB+ VRAM RTX/Radeon"],
    },
  },
  "adobe premiere pro": {
    name: "Adobe Premiere Pro",
    kind: "app",
    sourceName: "Adobe Official Requirements",
    officialUrl: "https://helpx.adobe.com/premiere/desktop/get-started/technical-requirements/adobe-premiere-pro-technical-requirements.html",
    platforms: { windows: true, mac: true, linux: false },
    minimum: {
      os: "Windows 10/11 64-bit or macOS",
      cpu: "Intel 6th Gen+ / AMD Ryzen 1000+ / Apple Silicon",
      ramGb: 8,
      gpu: "4 GB VRAM GPU (Maxwell / modern integrated+)",
      rawLines: ["OS: Windows 10/11 / macOS", "CPU: Intel 6th Gen / Ryzen 1000+", "RAM: 8 GB (16 GB on Arm/M2)", "GPU: 4 GB VRAM"],
    },
    recommended: {
      os: "Windows 11 or recent macOS",
      cpu: "8+ core modern CPU (Quick Sync / Apple Silicon)",
      ramGb: 16,
      gpu: "8 GB VRAM dedicated GPU (32 GB RAM for 4K timelines)",
      rawLines: ["OS: Windows 11 / macOS", "CPU: 8+ core CPU", "RAM: 16–32 GB", "GPU: 8 GB VRAM"],
    },
    notes: "On Apple Silicon Macs, Adobe recommends at least 16 GB Unified Memory for smooth video editing.",
  },
  "davinci resolve": {
    name: "DaVinci Resolve",
    kind: "app",
    sourceName: "Blackmagic Design",
    officialUrl: "https://www.blackmagicdesign.com/products/davinciresolve",
    platforms: { windows: true, mac: true, linux: true },
    minimum: {
      os: "Windows 10+, macOS 12+, or Linux",
      cpu: "Modern 4+ core CPU",
      ramGb: 16,
      gpu: "4 GB+ VRAM OpenCL 1.2 / CUDA / Metal GPU",
      rawLines: ["OS: Windows 10+ / macOS 12+ / Linux", "RAM: 16 GB (32 GB for Fusion)", "GPU: 4 GB+ VRAM"],
    },
    recommended: {
      os: "Windows 11, macOS 14+, or Linux",
      cpu: "8+ core modern CPU",
      ramGb: 32,
      gpu: "8 GB+ VRAM dedicated GPU or Apple M-series Pro/Max",
      rawLines: ["OS: Windows 11 / macOS / Linux", "CPU: 8+ core", "RAM: 32 GB", "GPU: 8 GB+ VRAM"],
    },
  },
  "adobe photoshop": {
    name: "Adobe Photoshop",
    kind: "app",
    sourceName: "Adobe Official Requirements",
    officialUrl: "https://helpx.adobe.com/photoshop/system-requirements.html",
    platforms: { windows: true, mac: true, linux: false },
    minimum: {
      os: "Windows 10/11 64-bit or macOS",
      cpu: "64-bit multicore Intel/AMD/Apple Silicon CPU",
      ramGb: 8,
      gpu: "1.5 GB VRAM DirectX 12 / Metal GPU",
      rawLines: ["OS: Windows 10/11 / macOS", "CPU: Multicore 64-bit", "RAM: 8 GB", "GPU: 1.5 GB VRAM DX12"],
    },
    recommended: {
      os: "Windows 11 or recent macOS",
      cpu: "Modern 6+ core CPU",
      ramGb: 16,
      gpu: "4 GB+ VRAM GPU",
      rawLines: ["OS: Windows 11 / macOS", "CPU: 6+ core CPU", "RAM: 16 GB+", "GPU: 4 GB+ VRAM"],
    },
  },
};

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&reg;/g, "®")
    .replace(/&trade;/g, "™");
}

function parseSteamRequirementsHtml(html: string): ParsedRequirementTier {
  const withBreaks = html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*li\s*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const lines = decodeHtml(withBreaks)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 0 && !/^(minimum|recommended):?$/i.test(l));

  const tier: ParsedRequirementTier = { rawLines: lines };
  for (const line of lines) {
    const clean = line.replace(/^[•\-*]\s*/, "");
    if (/^os\s*\(?.*\)?\s*:/i.test(clean) && !tier.os) {
      tier.os = clean.replace(/^os\s*\(?.*\)?\s*:\s*/i, "").trim();
    } else if (/^processor\s*:/i.test(clean) && !tier.cpu) {
      tier.cpu = clean.replace(/^processor\s*:\s*/i, "").trim();
    } else if (/^memory\s*:/i.test(clean) && !tier.ramGb) {
      const m = clean.match(/(\d{1,3})\s*gb/i);
      if (m) tier.ramGb = Number(m[1]);
    } else if (/^graphics\s*:/i.test(clean) && !tier.gpu) {
      tier.gpu = clean.replace(/^graphics\s*:\s*/i, "").trim();
    } else if (/^storage\s*:/i.test(clean) && !tier.storage) {
      tier.storage = clean.replace(/^storage\s*:\s*/i, "").trim();
    }
  }
  return tier;
}

function stripMarks(str: string): string {
  return str
    .toLowerCase()
    .replace(/[®™©]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function titleSimilarity(queryClean: string, candidateClean: string): number {
  const qTokens = queryClean.split(" ").filter(Boolean);
  const cTokens = candidateClean.split(" ").filter(Boolean);
  if (qTokens.length === 0 || cTokens.length === 0) return 0;

  let matched = 0;
  for (const qt of qTokens) {
    let best = 0;
    for (const ct of cTokens) {
      if (qt === ct) {
        best = 1;
        break;
      }
      const maxLen = Math.max(qt.length, ct.length);
      if (maxLen >= 4) {
        const dist = editDistance(qt, ct);
        const sim = 1 - dist / maxLen;
        if (sim > best && dist <= 2) best = sim;
      }
    }
    matched += best;
  }

  const coverage = matched / qTokens.length;
  const lengthRatio = Math.min(qTokens.length, cTokens.length) / Math.max(qTokens.length, cTokens.length);
  return coverage * 0.8 + lengthRatio * 0.2;
}

function normalizeTitle(raw: string): string {
  const fixed = raw
    .trim()
    .replace(/\bmodern\s+war\s*frame\b/gi, "modern warfare")
    .replace(/\bmodern\s+war\s*far[a-z]?\b/gi, "modern warfare")
    .replace(/\bfortnight\b/gi, "fortnite")
    .replace(/\bvalorent\b/gi, "valorant")
    .replace(/\bmincraft\b/gi, "minecraft")
    .replace(/\beldern\s+ring\b/gi, "elden ring")
    .replace(/\bcyber\s+punk\b/gi, "cyberpunk")
    .replace(/\bassas+ins?\s+creed\b/gi, "assassin's creed")
    .replace(/\bred\s+dead\s+redemtion\b/gi, "red dead redemption")
    .replace(/\bwar\s+zone\b/gi, "warzone")
    .replace(/^cod\b/i, "call of duty")
    .replace(/\s+(?:(?:pc|system|minimum|recommended|hardware|game)\s+)*(?:requirements?|specs?)$/i, "")
    .replace(/\s+/g, " ")
    .trim();

  const clean = fixed
    .toLowerCase()
    .replace(/[^a-z0-9\s:'\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return TITLE_ALIASES[clean] ?? fixed;
}

type SteamSearchItem = {
  id: number;
  name: string;
  type?: string;
  platforms?: { windows?: boolean; mac?: boolean; linux?: boolean };
};

async function fetchSteamSearch(term: string): Promise<SteamSearchItem[] | null> {
  const searchUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=english&cc=US`;
  const searchRes = await fetch(searchUrl, { signal: AbortSignal.timeout(4500) });
  if (!searchRes.ok) return null;
  const searchJson = (await searchRes.json()) as { items?: SteamSearchItem[] };
  return searchJson.items ?? [];
}

export async function lookupExternalRequirements(rawTitle: string): Promise<ExternalSpecProfile | null> {
  const title = normalizeTitle(rawTitle);
  const key = title.toLowerCase();
  if (!key || key.length < 2) return null;

  const cached = specCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.value;
  }

  // 1. Verified non-Steam official database
  if (OFFICIAL_NON_STEAM_PROFILES[key]) {
    const hit = OFFICIAL_NON_STEAM_PROFILES[key];
    specCache.set(key, { at: Date.now(), value: hit });
    return hit;
  }

  // 2. Live Steam Store API lookup (with prefix fallback for slight misspellings)
  try {
    let items = await fetchSteamSearch(title);
    if (!items) return null;

    let usedPrefixFallback = false;
    if (items.length === 0) {
      const words = stripMarks(title).split(" ").filter(Boolean);
      let tries = 0;
      for (let len = words.length - 1; len >= 2 && tries < 2; len -= 1) {
        tries += 1;
        const prefixItems = await fetchSteamSearch(words.slice(0, len).join(" "));
        if (prefixItems && prefixItems.length > 0) {
          items = prefixItems;
          usedPrefixFallback = true;
          break;
        }
      }
    }

    if (items.length === 0) {
      specCache.set(key, { at: Date.now(), value: null });
      return null;
    }

    const wantClean = stripMarks(title);
    const junkRe = /\b(soundtrack|ost|dlc|upgrade|redmod|artbook|demo|bundle|pack|pass|skin|coin|wallpaper)\b/i;

    const ranked = items
      .map((item, idx) => {
        const candClean = stripMarks(item.name);
        const sim = titleSimilarity(wantClean, candClean);
        let score = Math.max(0, 10 - idx * 2) + Math.round(sim * 50);
        if (candClean === wantClean) score += 120;
        else if (candClean === `${wantClean} enhanced`) score += 90;
        else if (candClean.startsWith(wantClean)) score += 35;
        else if (candClean.includes(wantClean)) score += 20;
        if (junkRe.test(item.name) && !junkRe.test(title)) score -= 60;
        if (item.type === "app") score += 5;
        return { item, score, sim };
      })
      .filter((entry) => (!usedPrefixFallback ? true : entry.sim >= 0.45))
      .sort((a, b) => b.score - a.score);

    for (const candidate of ranked.slice(0, 3)) {
      const best = candidate.item;
      const detailUrl = `https://store.steampowered.com/api/appdetails?appids=${best.id}&l=english`;
      const detailRes = await fetch(detailUrl, { signal: AbortSignal.timeout(4500) });
      if (!detailRes.ok) continue;
      const detailJson = (await detailRes.json()) as Record<
        string,
        {
          success?: boolean;
          data?: {
            name?: string;
            type?: string;
            platforms?: { windows?: boolean; mac?: boolean; linux?: boolean };
            pc_requirements?: { minimum?: string; recommended?: string } | [];
          };
        }
      >;

      const entry = detailJson[String(best.id)];
      const data = entry?.data;
      if (!entry?.success || !data) continue;

      const rawPc = Array.isArray(data.pc_requirements) ? {} : (data.pc_requirements ?? {});
      const minTier = rawPc.minimum ? parseSteamRequirementsHtml(rawPc.minimum) : { rawLines: [] };
      const recTier = rawPc.recommended ? parseSteamRequirementsHtml(rawPc.recommended) : undefined;

      if (!minTier.cpu && !minTier.gpu && !minTier.ramGb && minTier.rawLines.length === 0) {
        continue;
      }

      const profile: ExternalSpecProfile = {
        name: data.name ?? best.name,
        kind: data.type === "software" ? "app" : "game",
        sourceName: "Steam Store Official Specs",
        officialUrl: `https://store.steampowered.com/app/${best.id}/`,
        appId: best.id,
        platforms: {
          windows: Boolean(data.platforms?.windows ?? best.platforms?.windows ?? true),
          mac: Boolean(data.platforms?.mac ?? best.platforms?.mac ?? false),
          linux: Boolean(data.platforms?.linux ?? best.platforms?.linux ?? false),
        },
        minimum: minTier,
        recommended: recTier && recTier.rawLines.length > 0 ? recTier : undefined,
      };

      specCache.set(key, { at: Date.now(), value: profile });
      return profile;
    }

    specCache.set(key, { at: Date.now(), value: null });
    return null;
  } catch {
    return null;
  }
}

/** "M2" is an Apple chip, unless the text is about an M.2 drive or names another maker's parts. */
function findAppleChip(text: string): { gen: string; tier: string } | null {
  const l = text.toLowerCase();
  const m = l.match(/\b(m[1-5])\s*(pro|max|ultra)?\b(?!\s*(?:ssd|nvme|drive|slot|sata))/);
  if (!m) return null;
  const saysApple = /\b(apple|mac|macbook|imac|macos)\b/.test(l);
  if (!saysApple && /\b(rtx|gtx|rx|radeon|geforce|ryzen|intel|i[3579]|ssd|nvme)\b/.test(l)) return null;
  return { gen: m[1].toUpperCase(), tier: m[2] ?? "" };
}

function scoreSingleGpu(text: string): { label?: string; score?: number; isIntegrated?: boolean } {
  const l = text.toLowerCase();
  const isLaptop = /\b(laptop|mobile|max-q|max q)\b/.test(l);
  const laptopPenalty = isLaptop ? 4 : 0;

  // Apple Silicon
  const apple = findAppleChip(text);
  if (apple) {
    const { gen, tier } = apple;
    const base = gen === "M1" ? 26 : gen === "M2" ? 31 : gen === "M3" ? 36 : gen === "M4" ? 41 : 47;
    const bonus = tier === "ultra" ? 32 : tier === "max" ? 24 : tier === "pro" ? 12 : 0;
    return {
      label: `Apple ${gen}${tier ? ` ${tier[0].toUpperCase()}${tier.slice(1)}` : ""}`,
      score: Math.min(95, base + bonus),
      isIntegrated: true,
    };
  }

  // NVIDIA RTX
  const rtxMatch = l.match(/\brtx\s*(2050|2060|2070|2080|3050|3060|3070|3080|3090|4050|4060|4070|4080|4090|5050|5060|5070|5080|5090)\s*(ti|super)?/i);
  if (rtxMatch) {
    const model = rtxMatch[1];
    const suffix = (rtxMatch[2] ?? "").toLowerCase();
    const baseMap: Record<string, number> = {
      "2050": 38, "2060": 52, "2070": 62, "2080": 70,
      "3050": 43, "3060": 60, "3070": 72, "3080": 80, "3090": 84,
      "4050": 54, "4060": 66, "4070": 79, "4080": 89, "4090": 95,
      "5050": 58, "5060": 72, "5070": 84, "5080": 94, "5090": 100,
    };
    const bonus = suffix === "ti" ? 5 : suffix === "super" ? 4 : 0;
    // The 6 GB desktop RTX 3050 is a slower card that shares the name
    const slower = model === "3050" && !suffix && !isLaptop && /3050[^,;\n]{0,8}\b6\s*gb/.test(l) ? 7 : 0;
    return {
      label: `RTX ${model}${suffix ? ` ${suffix === "ti" ? "Ti" : "SUPER"}` : ""}${isLaptop ? " (Laptop)" : ""}`,
      score: Math.min(100, (baseMap[model] ?? 55) + bonus - slower - laptopPenalty),
      isIntegrated: false,
    };
  }

  // NVIDIA GTX
  const gtxMatch = l.match(/\bgtx\s*(660|670|680|750|950|960|970|980|1050|1060|1070|1080|1650|1660)\s*(ti|super)?/i);
  if (gtxMatch) {
    const model = gtxMatch[1];
    const suffix = (gtxMatch[2] ?? "").toLowerCase();
    const baseMap: Record<string, number> = {
      "660": 17, "670": 20, "680": 22,
      "750": 18, "950": 24, "960": 30, "970": 37, "980": 42,
      "1050": 26, "1060": 40, "1070": 49, "1080": 55,
      "1650": 36, "1660": 45,
    };
    const bonus = suffix === "ti" ? 5 : suffix === "super" ? 4 : 0;
    return {
      label: `GTX ${model}${suffix ? ` ${suffix === "ti" ? "Ti" : "SUPER"}` : ""}${isLaptop ? " (Laptop)" : ""}`,
      score: Math.max(15, (baseMap[model] ?? 32) + bonus - laptopPenalty),
      isIntegrated: false,
    };
  }

  // NVIDIA GT / MX
  const gtMatch = l.match(/\b(gt\s*730|gt\s*1030|mx\s*150|mx\s*250|mx\s*330|mx\s*350|mx\s*450|mx\s*550)\b/i);
  if (gtMatch) {
    const raw = gtMatch[1].replace(/\s+/g, " ").toUpperCase();
    const s = raw.includes("730") ? 8 : raw.includes("1030") ? 14 : raw.includes("450") || raw.includes("550") ? 22 : 16;
    return { label: `NVIDIA ${raw}`, score: s, isIntegrated: false };
  }

  // AMD RX (including mobile M/S suffixes like RX 6600M / RX 6700S)
  const rxMatch = l.match(/\brx\s*(470|480|560|570|580|590|5500|5600|5700|6400|6500|6550|6600|6650|6700|6750|6800|6850|6900|6950|7600|7700|7800|7900|9060|9070)\s*(m|s)?\s*(xt|xtx|gre)?\b/i);
  if (rxMatch) {
    const model = rxMatch[1];
    const mobileSuffix = (rxMatch[2] ?? "").toUpperCase();
    const variant = (rxMatch[3] ?? "").toLowerCase();
    const baseMap: Record<string, number> = {
      "470": 32, "480": 36, "560": 24, "570": 35, "580": 38, "590": 41,
      "5500": 38, "5600": 49, "5700": 56,
      "6400": 28, "6500": 33, "6550": 35, "6600": 54, "6650": 59, "6700": 66, "6750": 69, "6800": 75, "6850": 77, "6900": 81, "6950": 83,
      "7600": 62, "7700": 73, "7800": 79, "7900": 88,
      "9060": 67, "9070": 80,
    };
    const bonus = variant === "xtx" ? 6 : variant === "xt" ? 5 : variant === "gre" ? 3 : 0;
    const mobile = Boolean(mobileSuffix) || isLaptop;
    const mobilePenalty = mobile ? 4 : 0;
    return {
      label: `RX ${model}${mobileSuffix}${variant ? ` ${variant.toUpperCase()}` : ""}${mobile ? " (Laptop)" : ""}`,
      score: Math.min(99, (baseMap[model] ?? 50) + bonus - mobilePenalty),
      isIntegrated: false,
    };
  }

  // Legacy AMD R-series & HD series
  if (/\br9\s*390x?\b/i.test(l)) return { label: "AMD R9 390", score: 36, isIntegrated: false };
  if (/\br9\s*290x\b/i.test(l)) return { label: "AMD R9 290X", score: 34, isIntegrated: false };
  if (/\br9\s*290\b/i.test(l)) return { label: "AMD R9 290", score: 31, isIntegrated: false };
  if (/\br9\s*280x?\b/i.test(l)) return { label: "AMD R9 280", score: 28, isIntegrated: false };
  if (/\bhd\s*(7950|7970)\b/i.test(l)) return { label: l.includes("7970") ? "AMD HD 7970" : "AMD HD 7950", score: 20, isIntegrated: false };
  if (/\br7\s*(240|370)\b/i.test(l)) return { label: l.includes("370") ? "AMD R7 370" : "AMD R7 240", score: l.includes("370") ? 20 : 8, isIntegrated: false };
  if (/\br5\s*220\b/i.test(l)) return { label: "AMD R5 220", score: 5, isIntegrated: false };

  // Intel Arc
  const arcMatch = l.match(/\barc\s*(a310|a380|a580|a750|a770|b570|b580)\b/i);
  if (arcMatch) {
    const m = arcMatch[1].toUpperCase();
    const sMap: Record<string, number> = { A310: 20, A380: 25, A580: 44, A750: 54, A770: 58, B570: 56, B580: 63 };
    return { label: `Intel Arc ${m}`, score: sMap[m] ?? 40, isIntegrated: false };
  }

  // Integrated graphics
  if (/\b(radeon\s*780m|radeon\s*890m|780m|890m)\b/.test(l)) {
    return { label: "AMD Radeon 780M/890M (Integrated)", score: 31, isIntegrated: true };
  }
  if (/\b(radeon\s*680m|680m)\b/.test(l)) {
    return { label: "AMD Radeon 680M (Integrated)", score: 25, isIntegrated: true };
  }
  if (/\b(vega\s*8|vega\s*7)\b/.test(l)) {
    return { label: "AMD Radeon Vega 7/8 (Integrated)", score: 15, isIntegrated: true };
  }
  if (/\b(iris\s*xe|intel\s*arc\s*graphics)\b/.test(l)) {
    return { label: "Intel Iris Xe (Integrated)", score: 16, isIntegrated: true };
  }
  if (/\b(hd\s*4000|hd\s*4600)\b/.test(l)) {
    return { label: "Intel HD 4000/4600 (Integrated)", score: 6, isIntegrated: true };
  }
  if (/\b(intel\s*uhd|uhd\s*\d{3}|intel\s*hd|integrated(?: graphics| gpu)?|(?:no|without an?|don'?t have an?) (?:gpu|(?:dedicated |separate )?(?:graphics|video) card)|built[- ]?in graphics|igpu|office laptop|onboard)\b/.test(l)) {
    return { label: "Integrated Graphics (Intel UHD / Basic)", score: 9, isIntegrated: true };
  }

  return {};
}

/**
 * Desktop Ryzen G chips and the low-power chips in thin laptops nearly always run on their built-in
 * graphics, so naming one says enough. H-class laptop chips often sit next to a graphics card, so those
 * still get asked.
 */
function builtInGraphics(text: string): { label: string; score: number; isIntegrated: true } | null {
  const l = text.toLowerCase();
  const found = (name: string, score: number) => ({ label: `${name} (built into the processor)`, score, isIntegrated: true as const });

  if (/\bsnapdragon\b/.test(l)) return found("Qualcomm Adreno", 22);

  const desktop = l.match(/\bryzen\s*[3579][\s-]*(?:pro\s*)?(\d{4})ge?\b/)?.[1];
  if (desktop) {
    if (desktop === "8700") return found("AMD Radeon 780M", 31);
    if (desktop === "8600") return found("AMD Radeon 760M", 26);
    return desktop.startsWith("8") ? found("AMD Radeon 740M", 18) : found("AMD Radeon Vega", 14);
  }

  const ryzenAi = l.match(/\bryzen\s*ai\s*([579])\b/)?.[1];
  if (ryzenAi) return ryzenAi === "9" ? found("AMD Radeon 890M", 33) : ryzenAi === "7" ? found("AMD Radeon 860M", 26) : found("AMD Radeon 840M", 18);

  const laptop = l.match(/\bryzen\s*[3579][\s-]*(?:pro\s*)?(\d{4})u\b/)?.[1];
  if (laptop) {
    if (/^(?:78|88)4/.test(laptop)) return found("AMD Radeon 780M", 31);
    if (/^(?:76|86)4/.test(laptop)) return found("AMD Radeon 760M", 26);
    if (/^(?:7[45]|8[45])4/.test(laptop)) return found("AMD Radeon 740M", 18);
    if (/^7[1-5]20$/.test(laptop)) return found("AMD Radeon 610M", 8);
    if (/^68/.test(laptop)) return found("AMD Radeon 680M", 25);
    if (/^66/.test(laptop)) return found("AMD Radeon 660M", 19);
    return found("AMD Radeon Vega", 14);
  }

  const ultra = l.match(/\bultra\s*[579][\s-]*\d{3}(u|v)\b/)?.[1];
  if (ultra) return ultra === "v" ? found("Intel Arc 130V/140V", 32) : found("Intel Graphics", 18);

  const intel = l.match(/\bi([357])[\s-]*(\d{4,5})(?:u|p|y|g\d)\b/);
  if (intel) {
    const isXe = /^1[1-3]/.test(intel[2]) && intel[1] !== "3";
    return isXe ? found("Intel Iris Xe", 16) : found("Intel UHD Graphics", 9);
  }
  if (/\bn(?:95|97|100|150|200|305)\b/.test(l)) return found("Intel UHD Graphics", 7);
  return null;
}

function scoreMinGpuFromRequirement(reqGpuText: string | undefined): number | undefined {
  if (!reqGpuText) return undefined;
  const parts = reqGpuText.split(/\bor\b|\/|;/i);
  const scores = parts
    .map((p) => scoreSingleGpu(p).score)
    .filter((n): n is number => typeof n === "number");
  if (scores.length > 0) return Math.min(...scores);
  if (/integrated|hd 4000|opengl|directx 10/i.test(reqGpuText)) return 6;
  return undefined;
}

function scoreSingleCpu(text: string): { label?: string; score?: number } {
  const l = text.toLowerCase();
  if (/\bsnapdragon\b/.test(l)) return { label: "Qualcomm Snapdragon", score: 66 };

  // Apple Silicon
  const apple = findAppleChip(text);
  if (apple) {
    const { gen, tier } = apple;
    const base = gen === "M1" ? 58 : gen === "M2" ? 64 : gen === "M3" ? 72 : gen === "M4" ? 78 : 82;
    const bonus = tier === "ultra" ? 18 : tier === "max" ? 14 : tier === "pro" ? 8 : 0;
    return {
      label: `Apple ${gen}${tier ? ` ${tier[0].toUpperCase()}${tier.slice(1)}` : ""}`,
      score: Math.min(96, base + bonus),
    };
  }

  // Intel Core Ultra
  const ultraMatch = l.match(/\b(?:core\s*)?ultra\s*(5|7|9)\b/i);
  if (ultraMatch) {
    const t = ultraMatch[1];
    return { label: `Intel Core Ultra ${t}`, score: t === "9" ? 92 : t === "7" ? 84 : 72 };
  }

  // Intel Core i3/i5/i7/i9 with optional model
  const intelMatch = l.match(/\b(?:core\s*)?(i[3579])[\s\-]*(\d{3,5})?(?:[a-z]{1,2}\d?)?\b/i);
  if (intelMatch) {
    const tier = intelMatch[1].toLowerCase();
    const model = intelMatch[2] ? Number(intelMatch[2]) : undefined;
    // Laptop chips such as i5-1240P are 12th gen: four digits starting with 10 to 15
    const gen = !model
      ? undefined
      : model >= 1000 && model < 1600
        ? Math.floor(model / 100)
        : Math.floor(model / 1000) || 1;
    let score = tier === "i9" ? 82 : tier === "i7" ? 68 : tier === "i5" ? 55 : 35;
    if (gen) {
      if (gen >= 13) score = tier === "i9" ? 92 : tier === "i7" ? 83 : tier === "i5" ? 72 : 52;
      else if (gen >= 12) score = tier === "i9" ? 88 : tier === "i7" ? 80 : tier === "i5" ? 66 : 48;
      else if (gen >= 10) score = tier === "i9" ? 78 : tier === "i7" ? 70 : tier === "i5" ? 58 : 42;
      else if (gen >= 8) score = tier === "i7" ? 62 : tier === "i5" ? 50 : 38;
      else if (gen >= 6) score = tier === "i7" ? 50 : tier === "i5" ? 42 : 30;
      else if (gen >= 4) score = tier === "i7" ? 40 : tier === "i5" ? 34 : 25;
      else score = tier === "i7" ? 34 : tier === "i5" ? 28 : 20;
    }
    return {
      label: `Intel Core ${tier}${model ? `-${model}` : ""}`,
      score,
    };
  }

  // AMD Ryzen (only allow shorthand R3/R5/R7/R9 when paired with a 4-digit CPU model to avoid Radeon GPU collisions)
  const ryzenMatch =
    l.match(/\bryzen\s*(?:ai\s*(?:max\+?\s*)?)?(3|5|7|9)(?:[\s\-]*(\d{4})([a-z0-9]{0,4}))?\b/i) ??
    l.match(/\br(3|5|7|9)[\s\-]+(\d{4})([a-z0-9]{0,4})\b/i);
  if (ryzenMatch) {
    const tier = ryzenMatch[1];
    const model = ryzenMatch[2] ? Number(ryzenMatch[2]) : undefined;
    const suffix = (ryzenMatch[3] ?? "").toUpperCase();
    const series = model ? Math.floor(model / 1000) : undefined;
    let score = tier === "9" ? 86 : tier === "7" ? 74 : tier === "5" ? 60 : 40;
    if (series) {
      if (series >= 9) score = tier === "9" ? 96 : tier === "7" ? 90 : 78;
      else if (series >= 7) score = tier === "9" ? 92 : tier === "7" ? 86 : 74;
      else if (series >= 5) score = tier === "9" ? 82 : tier === "7" ? 72 : tier === "5" ? 64 : 46;
      else if (series >= 3) score = tier === "9" ? 70 : tier === "7" ? 60 : tier === "5" ? 52 : 38;
      else score = tier === "7" ? 48 : tier === "5" ? 40 : 28;
    }
    return {
      label: `AMD Ryzen ${tier}${model ? ` ${model}${suffix}` : ""}`,
      score,
    };
  }

  // Legacy AMD FX
  const fxMatch = l.match(/\bfx[\s\-]*(6300|8350|8320|4300)\b/i);
  if (fxMatch) {
    return { label: `AMD FX-${fxMatch[1]}`, score: 22 };
  }

  if (/\b(celeron|pentium|athlon|n100|n200)\b/.test(l)) {
    return { label: "Budget Celeron / Pentium / Athlon", score: 18 };
  }
  if (/\bcore\s*2\s*duo\b/.test(l)) {
    return { label: "Intel Core 2 Duo", score: 14 };
  }
  return {};
}

function scoreMinCpuFromRequirement(reqCpuText: string | undefined): number | undefined {
  if (!reqCpuText) return undefined;
  // A bare "Intel Core i7" in a requirements list means one from around when the game came out, not today's
  const parts = reqCpuText.split(/\bor\b|\/|;/i).map((p) => p.replace(/\b(i[3579])\b(?![\s-]*\d)/i, "$1-6000"));
  const scores = parts
    .map((p) => scoreSingleCpu(p).score)
    .filter((n): n is number => typeof n === "number");
  if (scores.length > 0) return Math.min(...scores);
  if (/4-core|quad/i.test(reqCpuText)) return 32;
  if (/6\+?[\s-]*core/i.test(reqCpuText)) return 52;
  if (/8\+?[\s-]*core/i.test(reqCpuText)) return 68;
  return 24;
}

export function parseUserHardwareSpecs(text: string): UserHardwareSpecs {
  const l = text.toLowerCase();
  const hasMobileCpu = /\b(?:i[3579][\s\-]*\d{4,5}(?:h|hk|hx|u|p)|ryzen\s*[3579][\s\-]*\d{4}(?:h|hs|hx|u))\b/i.test(l);
  const hasMobileGpu = /\brx\s*\d{4}[ms]\b/i.test(l);
  const isLaptop = /\b(laptop|macbook|notebook|ultrabook)\b/.test(l) || hasMobileCpu || hasMobileGpu;
  const os: UserHardwareSpecs["os"] = /\b(mac|macos|macbook|imac)\b/.test(l) || findAppleChip(text)
    ? "macos"
    : /\b(linux|ubuntu|fedora|steam deck|steamos)\b/.test(l)
      ? "linux"
      : /\b(windows|win\s*10|win\s*11|pc)\b/.test(l)
        ? "windows"
        : undefined;

  const appleChip = findAppleChip(text);

  const named = scoreSingleGpu(text);
  // Graphics the person named themselves win; "no graphics card" names none
  const isVague = !named.label || (named.label.startsWith("Integrated Graphics") && !/\b(?:uhd|intel\s*hd)\b/i.test(text));
  const builtIn = isVague ? builtInGraphics(text) : null;
  const gpu = builtIn ?? named;
  const cpu = scoreSingleCpu(text);

  // Extract system RAM carefully without confusing GPU VRAM (e.g. "RTX 3060 12GB")
  let ramGb: number | undefined;
  const explicitRam =
    text.match(/\b(\d{1,3})\s*gb\s*(?:of\s*)?(?:ram|memory|ddr\d|unified)/i) ??
    text.match(/\b(?:ram|memory)\s*[:\-]?\s*(\d{1,3})\s*gb\b/i);
  if (explicitRam) {
    ramGb = Number(explicitRam[1]);
  } else {
    const stripped = text.replace(/(?:rtx|gtx|rx|arc|vram|gddr\d*x?|radeon|geforce)[^,;\n]{0,24}\d{1,2}\s*gb/gi, " ")
      .replace(/\d+\s*gb\s*(?:of\s*)?(?:m\.?2\s*)?(?:ssd|nvme|hdd|hard drive|storage|emmc|disk)/gi, " ");
    const fallbackRam = stripped.match(/\b(4|8|12|16|24|32|48|64|128)\s*gb\b/i);
    if (fallbackRam) ramGb = Number(fallbackRam[1]);
  }

  return {
    raw: text.trim(),
    os,
    isLaptop,
    isAppleSilicon: Boolean(appleChip),
    appleChip: appleChip ? `${appleChip.gen}${appleChip.tier ? ` ${appleChip.tier[0].toUpperCase()}${appleChip.tier.slice(1)}` : ""}` : undefined,
    gpuLabel: gpu.label,
    gpuScore: gpu.score,
    isIntegratedGpu: gpu.isIntegrated,
    gpuFromCpu: Boolean(builtIn && !named.label),
    isSnapdragon: cpu.label === "Qualcomm Snapdragon",
    cpuLabel: cpu.label,
    cpuScore: cpu.score,
    ramGb,
  };
}

export function mergeUserSpecs(
  prev: UserHardwareSpecs | undefined,
  next: UserHardwareSpecs,
): UserHardwareSpecs {
  if (!prev) return next;
  // Someone who checked a Mac first and now lists PC parts is asking about a different computer
  if (prev.isAppleSilicon && !next.isAppleSilicon && (next.gpuLabel || next.cpuLabel)) return next;
  // A processor's built-in graphics never replace a graphics card named earlier
  const hasNextGpu = Boolean(next.gpuLabel) && !(next.gpuFromCpu && prev.gpuLabel && !prev.isIntegratedGpu);
  const hasNextCpu = Boolean(next.cpuLabel);
  const hasNextApple = Boolean(next.isAppleSilicon);
  return {
    raw: prev.raw === next.raw ? next.raw : `${prev.raw}; ${next.raw}`,
    os: next.os ?? prev.os,
    isLaptop: Boolean(prev.isLaptop || next.isLaptop),
    isAppleSilicon: Boolean(next.isAppleSilicon || prev.isAppleSilicon),
    appleChip: hasNextApple ? next.appleChip : prev.appleChip,
    gpuLabel: hasNextGpu ? next.gpuLabel : prev.gpuLabel,
    gpuScore: hasNextGpu ? next.gpuScore : prev.gpuScore,
    isIntegratedGpu: hasNextGpu ? next.isIntegratedGpu : prev.isIntegratedGpu,
    cpuLabel: hasNextCpu ? next.cpuLabel : prev.cpuLabel,
    cpuScore: hasNextCpu ? next.cpuScore : prev.cpuScore,
    isSnapdragon: hasNextCpu ? next.isSnapdragon : prev.isSnapdragon,
    ramGb: next.ramGb ?? prev.ramGb,
  };
}

export function hasHardwareSpecs(text: string): boolean {
  const s = parseUserHardwareSpecs(text);
  return Boolean(s.gpuLabel || s.cpuLabel || s.ramGb || s.isAppleSilicon);
}

export function evaluateCanRun(
  userSpecs: UserHardwareSpecs,
  profile: ExternalSpecProfile,
): {
  verdict: "recommended" | "minimum" | "below" | "os_unsupported" | "partial";
  headline: string;
  details: string[];
  tips: string[];
} {
  const details: string[] = [];
  const tips: string[] = [];

  if ((userSpecs.os === "macos" || userSpecs.isAppleSilicon) && !profile.platforms.mac) {
    return {
      verdict: "os_unsupported",
      headline: `Not natively supported on macOS — **${profile.name}** has no Mac version`,
      details: [
        `Your system: ${userSpecs.appleChip ? `Mac (${userSpecs.appleChip})` : "macOS"}`,
        `Official platforms: Windows${profile.platforms.linux ? " & Linux" : " only"}`,
      ],
      tips: [
        "Play via cloud gaming (such as NVIDIA GeForce NOW or Xbox Cloud Gaming if listed).",
        "On Apple Silicon Macs, check compatibility layers like CrossOver or Game Porting Toolkit.",
      ],
    };
  }

  if (userSpecs.isSnapdragon) {
    return {
      verdict: "partial",
      headline: `It depends: **${profile.name}** may not work on a Snapdragon laptop`,
      details: [
        "Snapdragon chips are built differently from Intel and AMD ones, so Windows has to translate most games and apps while they run.",
        "Some work well, some run slowly, and online games with anti-cheat often won't start. The official requirements don't cover these laptops, so I can't promise a yes or no.",
      ],
      tips: [
        "Search the game's name with \"Snapdragon X\" or \"Windows on Arm\" to see whether others got it working.",
        "Try it where you can get a refund, or play it through cloud gaming.",
      ],
    };
  }

  const minGpu = scoreMinGpuFromRequirement(profile.minimum.gpu);
  const recGpu = scoreMinGpuFromRequirement(profile.recommended?.gpu);
  const minCpu = scoreMinCpuFromRequirement(profile.minimum.cpu);
  const recCpu = scoreMinCpuFromRequirement(profile.recommended?.cpu);
  const minRam = profile.minimum.ramGb;
  const recRam = profile.recommended?.ramGb;

  let belowAnyMin = false;
  let meetsAllRec = true;
  let checkedCount = 0;

  if (typeof userSpecs.gpuScore === "number" && typeof minGpu === "number") {
    checkedCount += 1;
    if (userSpecs.gpuScore < minGpu) {
      belowAnyMin = true;
      meetsAllRec = false;
      details.push(`**GPU:** ${userSpecs.gpuLabel} — **Below minimum** (needs ${profile.minimum.gpu})`);
      tips.push("A dedicated GPU upgrade (or cloud gaming on a laptop) makes the biggest difference.");
    } else if (typeof recGpu === "number" && userSpecs.gpuScore >= recGpu) {
      details.push(`**GPU:** ${userSpecs.gpuLabel} — **Meets/exceeds recommended** (${profile.recommended?.gpu})`);
    } else {
      meetsAllRec = false;
      details.push(`**GPU:** ${userSpecs.gpuLabel} — **Meets minimum** (recommended: ${profile.recommended?.gpu ?? "higher"})`);
      tips.push("Start at 1080p Low/Medium and turn on DLSS, FSR, or XeSS upscaling for smoother FPS.");
    }
  } else if (userSpecs.gpuLabel) {
    details.push(`**GPU:** ${userSpecs.gpuLabel} (official minimum: ${profile.minimum.gpu ?? "see link"})`);
  }

  if (typeof userSpecs.cpuScore === "number" && typeof minCpu === "number") {
    checkedCount += 1;
    if (userSpecs.cpuScore < minCpu) {
      belowAnyMin = true;
      meetsAllRec = false;
      details.push(`**CPU:** ${userSpecs.cpuLabel} — **Below minimum** (needs ${profile.minimum.cpu})`);
    } else if (typeof recCpu === "number" && userSpecs.cpuScore >= recCpu) {
      details.push(`**CPU:** ${userSpecs.cpuLabel} — **Meets/exceeds recommended** (${profile.recommended?.cpu})`);
    } else {
      meetsAllRec = false;
      details.push(`**CPU:** ${userSpecs.cpuLabel} — **Meets minimum** (recommended: ${profile.recommended?.cpu ?? "higher"})`);
    }
  } else if (userSpecs.cpuLabel) {
    details.push(`**CPU:** ${userSpecs.cpuLabel}`);
  }

  if (typeof userSpecs.ramGb === "number" && typeof minRam === "number") {
    checkedCount += 1;
    if (userSpecs.ramGb < minRam) {
      belowAnyMin = true;
      meetsAllRec = false;
      details.push(`**RAM:** ${userSpecs.ramGb} GB — **Below minimum** (needs ${minRam} GB)`);
      tips.push(`Upgrading to ${recRam ?? Math.max(16, minRam)} GB RAM will prevent stuttering and crashes.`);
    } else if (typeof recRam === "number" && userSpecs.ramGb >= recRam) {
      details.push(`**RAM:** ${userSpecs.ramGb} GB — **Meets/exceeds recommended** (${recRam} GB)`);
    } else {
      meetsAllRec = false;
      details.push(`**RAM:** ${userSpecs.ramGb} GB — **Meets minimum**${recRam ? ` (recommended: ${recRam} GB)` : ""}`);
      tips.push("Close heavy background apps like browser tabs before launching.");
    }
  }

  if (profile.minimum.storage) {
    details.push(`**Storage needed:** ${profile.minimum.storage}`);
  }

  if (checkedCount === 0) {
    return {
      verdict: "partial",
      headline: `I still need your GPU, CPU, or RAM to check **${profile.name}**`,
      details,
      tips: ["Share something like: `RTX 3050 laptop, i5-12450H, 16GB RAM`."],
    };
  }

  if (belowAnyMin) {
    return {
      verdict: "below",
      headline: `Likely **struggles or won't run** **${profile.name}** smoothly`,
      details,
      tips: [...tips, "Check **PC Builder** if you're planning an upgrade tuned to your budget."],
    };
  }

  if (meetsAllRec && (checkedCount >= 2 || typeof userSpecs.gpuScore === "number")) {
    return {
      verdict: "recommended",
      headline: `**Yes — your PC can run ${profile.name} well!**`,
      details,
      tips: [
        ...(userSpecs.isLaptop ? ["Plug in your charger and elevate the back vents so the laptop doesn't thermal throttle."] : []),
        ...(profile.notes ? [profile.notes] : []),
      ],
    };
  }

  return {
    verdict: "minimum",
    headline: `**Yes, playable on Low–Medium settings** for **${profile.name}**`,
    details,
    tips: [...tips, ...(profile.notes ? [profile.notes] : [])],
  };
}

export async function searchExternalWeb(query: string): Promise<ExternalWebAnswer | null> {
  const clean = query.trim();
  const key = clean.toLowerCase();
  if (!key || key.length < 2) return null;

  const cached = webCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.value;
  }

  const ua = "LearnItAssistant/1.0 (https://learn-it-website.vercel.app)";

  const [wikiSearchRes, ddgRes] = await Promise.allSettled([
    fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(clean)}&srlimit=3&format=json`,
      { headers: { "User-Agent": ua }, signal: AbortSignal.timeout(4500) },
    ),
    fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(clean)}&format=json&no_html=1`,
      { headers: { "User-Agent": ua }, signal: AbortSignal.timeout(4500) },
    ),
  ]);

  let ddgAbstract = "";
  let ddgUrl = "";
  let ddgHeading = "";
  let ddgSource = "DuckDuckGo";

  if (ddgRes.status === "fulfilled" && ddgRes.value.ok) {
    try {
      const ddg = (await ddgRes.value.json()) as {
        Heading?: string;
        AbstractText?: string;
        AbstractURL?: string;
        AbstractSource?: string;
      };
      ddgHeading = ddg.Heading ?? "";
      ddgAbstract = ddg.AbstractText ?? "";
      ddgUrl = ddg.AbstractURL ?? "";
      if (ddg.AbstractSource) ddgSource = ddg.AbstractSource;
    } catch {
      // Ignore parse failure
    }
  }

  let wikiHits: { title: string; snippet: string }[] = [];
  if (wikiSearchRes.status === "fulfilled" && wikiSearchRes.value.ok) {
    try {
      const wj = (await wikiSearchRes.value.json()) as {
        query?: { search?: { title: string; snippet: string }[] };
      };
      wikiHits = (wj.query?.search ?? []).map((h) => ({
        title: h.title,
        snippet: decodeHtml(h.snippet.replace(/<[^>]+>/g, "")).trim(),
      }));
    } catch {
      // Ignore parse failure
    }
  }

  let answer: ExternalWebAnswer | null = null;

  if (wikiHits.length > 0) {
    const primary = wikiHits[0];
    let summary = primary.snippet;
    let canonicalUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(primary.title.replace(/\s+/g, "_"))}`;

    try {
      const sumRes = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(primary.title.replace(/\s+/g, "_"))}`,
        { headers: { "User-Agent": ua }, signal: AbortSignal.timeout(4000) },
      );
      if (sumRes.ok) {
        const sj = (await sumRes.json()) as {
          type?: string;
          extract?: string;
          content_urls?: { desktop?: { page?: string } };
        };
        if (sj.extract && sj.type !== "disambiguation") {
          const sentences = sj.extract.split(/(?<=[.!?])\s+/).slice(0, 3).join(" ");
          summary = sentences || sj.extract;
        }
        if (sj.content_urls?.desktop?.page) {
          canonicalUrl = sj.content_urls.desktop.page;
        }
      }
    } catch {
      // Fall back to search snippet
    }

    const relatedLinks = wikiHits.slice(0, 3).map((hit) => ({
      title: hit.title,
      subtitle: hit.snippet.slice(0, 140) + (hit.snippet.length > 140 ? "…" : ""),
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/\s+/g, "_"))}`,
      publisher: "Wikipedia",
    }));

    if (ddgUrl && ddgAbstract && ddgUrl !== canonicalUrl) {
      relatedLinks.push({
        title: ddgHeading || clean,
        subtitle: ddgAbstract.slice(0, 140),
        url: ddgUrl,
        publisher: ddgSource,
      });
    }

    answer = {
      title: ddgHeading && ddgAbstract.length > summary.length ? ddgHeading : primary.title,
      summary: ddgAbstract && ddgAbstract.length > summary.length ? ddgAbstract : summary,
      url: ddgAbstract && ddgAbstract.length > summary.length && ddgUrl ? ddgUrl : canonicalUrl,
      publisher: ddgAbstract && ddgAbstract.length > summary.length ? ddgSource : "Wikipedia",
      relatedLinks: relatedLinks.slice(0, 3),
    };
  } else if (ddgAbstract && ddgUrl) {
    answer = {
      title: ddgHeading || clean,
      summary: ddgAbstract,
      url: ddgUrl,
      publisher: ddgSource,
      relatedLinks: [
        {
          title: ddgHeading || clean,
          subtitle: ddgAbstract.slice(0, 140),
          url: ddgUrl,
          publisher: ddgSource,
        },
      ],
    };
  }

  // Don't remember a failed lookup, or one hiccup hides the answer for 15 minutes
  const reached = [wikiSearchRes, ddgRes].some((r) => r.status === "fulfilled" && r.value.ok);
  if (reached) webCache.set(key, { at: Date.now(), value: answer });
  return answer;
}
