import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database, LearningMode, OfficialSource } from "@/lib/supabase/database.types";

export type AiRecommendation = {
  type: "lesson" | "shortcut" | "hardware" | "fix" | "pc-part";
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  meta?: string;
  slug?: string;
  sourceUrl?: string;
};

export type DiagnosticState = {
  deviceType?: "desktop" | "laptop" | "both";
  symptomCluster?: string;
  candidateSlugs: string[];
  turnCount: number;
  resolvedSlug?: string;
};

export type AiChatRequest = {
  message: string;
  mode: "global" | "fix";
  learningMode?: LearningMode;
  diagnosticState?: DiagnosticState | null;
};

export type AiChatResponse = {
  reply: string;
  recommendations: AiRecommendation[];
  sources: OfficialSource[];
  followUpChips: string[];
  diagnosticState: DiagnosticState;
  highlightFixSlugs: string[];
  resolved: boolean;
};

type CachedKnowledge = {
  loadedAt: number;
  paths: { id: string; slug: string; title: string }[];
  lessons: {
    id: string;
    path_id: string;
    slug: string;
    title: string;
    summary: string | null;
    sources: OfficialSource[];
    explorerHeadline: string;
    learnerLead: string;
    technicalLead: string;
  }[];
  shortcuts: {
    slug: string;
    os: string;
    category: string;
    action: string;
    keys: string[];
    description: string;
    source_title: string;
    source_url: string;
  }[];
  hardware: {
    slug: string;
    name: string;
    short_name: string;
    device_type: string;
    summary: string;
    sources: OfficialSource[];
  }[];
  parts: {
    slug: string;
    category: string;
    brand: string;
    model: string;
    price_usd: number;
    summary: string;
    official_url: string;
  }[];
  fixes: {
    slug: string;
    title: string;
    device_type: string;
    category: string;
    difficulty_level: number;
    difficulty_label: string;
    estimated_minutes: number;
    tools_needed: string[];
    safety_notes: string[];
    symptoms: string[];
    summary: string;
    diagnostic_tags: string[];
    sources: OfficialSource[];
  }[];
};

let cache: CachedKnowledge | null = null;
const CACHE_TTL_MS = 60_000;

async function getKnowledge(): Promise<CachedKnowledge> {
  if (cache && Date.now() - cache.loadedAt < CACHE_TTL_MS) {
    return cache;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase environment variables are not configured.");
  }

  const supabase = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [pathsRes, lessonsRes, shortcutsRes, hwRes, partsRes, fixesRes] = await Promise.all([
    supabase.from("learning_paths").select("id, slug, title").eq("is_published", true),
    supabase.from("lessons").select("id, path_id, slug, title, summary, content_json, sources").eq("is_published", true),
    supabase.from("shortcuts").select("slug, os, category, action, keys, description, source_title, source_url"),
    supabase.from("hardware_components").select("slug, name, short_name, device_type, summary, sources"),
    supabase.from("pc_parts").select("slug, category, brand, model, price_usd, summary, official_url"),
    supabase.from("troubleshooting_guides").select("slug, title, device_type, category, difficulty_level, difficulty_label, estimated_minutes, tools_needed, safety_notes, symptoms, summary, diagnostic_tags, sources"),
  ]);

  cache = {
    loadedAt: Date.now(),
    paths: pathsRes.data ?? [],
    lessons: (lessonsRes.data ?? []).map((l) => {
      const c = (l.content_json ?? {}) as Record<string, Record<string, string>>;
      return {
        id: l.id,
        path_id: l.path_id,
        slug: l.slug,
        title: l.title,
        summary: l.summary,
        sources: Array.isArray(l.sources) ? (l.sources as unknown as OfficialSource[]) : [],
        explorerHeadline: c.explorer?.headline ?? l.summary ?? "",
        learnerLead: c.learner?.lead ?? l.summary ?? "",
        technicalLead: c.technical?.lead ?? l.summary ?? "",
      };
    }),
    shortcuts: shortcutsRes.data ?? [],
    hardware: (hwRes.data ?? []).map((h) => ({
      ...h,
      sources: Array.isArray(h.sources) ? (h.sources as unknown as OfficialSource[]) : [],
    })),
    parts: (partsRes.data ?? []).map((p) => ({ ...p, price_usd: Number(p.price_usd) })),
    fixes: (fixesRes.data ?? []).map((f) => ({
      ...f,
      sources: Array.isArray(f.sources) ? (f.sources as unknown as OfficialSource[]) : [],
    })),
  };

  return cache;
}

const SYNONYMS: Record<string, string[]> = {
  shutdown: ["shut off", "shut down", "shuts down", "turns off", "powers off", "dies", "blackout", "click off", "kernel"],
  overheat: ["hot", "heat", "warm", "burning", "overheat", "overheating", "thermal", "fan loud", "loud fan", "screaming", "jet engine"],
  battery: ["battery", "unplugged", "charge", "charger", "charging", "0%", "swollen", "bulging", "drain", "overnight"],
  bsod: ["blue screen", "bsod", "stop code", "crash", "crashes", "reboot", "restarts", "restart loop"],
  display: ["black screen", "blank", "no signal", "flicker", "monitor", "screen", "60hz", "144hz", "backlight", "display"],
  wifi: ["wifi", "wi-fi", "internet", "offline", "no internet", "slow internet", "disconnect", "network", "dns", "router"],
  slow: ["slow", "lag", "laggy", "freeze", "frozen", "hang", "sluggish", "100% disk", "full", "storage", "space"],
  spill: ["spill", "spilled", "water", "coffee", "tea", "soda", "liquid", "wet", "rice"],
  audio: ["sound", "audio", "speaker", "speakers", "mic", "microphone", "bluetooth", "headphones", "earbuds", "muted"],
  mac: ["mac", "macbook", "macos", "apple", "osx"],
  windows: ["win", "windows", "pc", "microsoft"],
  linux: ["linux", "ubuntu", "gnome", "debian", "fedora"],
  shortcut: ["shortcut", "shortcuts", "hotkey", "key combo", "keys", "screenshot", "copy", "paste", "lock screen", "close tab", "rename", "task manager"],
};

function expandTerms(text: string): string[] {
  const lower = text.toLowerCase();
  const baseTokens = lower
    .replace(/[^a-z0-9\s\-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const terms = new Set(baseTokens);

  for (const [key, list] of Object.entries(SYNONYMS)) {
    if (list.some((phrase) => lower.includes(phrase)) || lower.includes(key)) {
      terms.add(key);
      list.forEach((phrase) => {
        if (!phrase.includes(" ")) terms.add(phrase);
      });
    }
  }
  return Array.from(terms);
}

function detectCluster(text: string): string | null {
  const l = text.toLowerCase();
  if (/spill|water|coffee|soda|tea|liquid|wet/.test(l)) return "spill";
  if (/swollen|bulg|trackpad.*(pop|lift|rais)|spicy pillow/.test(l)) return "swollen";
  if (/shut\s*off|shut\s*down|shuts\s*down|turns\s*off|powers\s*off|dies|blackout|click off/.test(l)) return "shutdown";
  if (/won'?t turn on|no power|completely dead|no lights|no fans/.test(l)) return "no-power";
  if (/hot|overheat|thermal|loud fan|fan.*loud|jet engine/.test(l)) return "overheat";
  if (/blue screen|bsod|stop code|crash|boot loop|no bootable|bitlocker/.test(l)) return "bsod";
  if (/black screen|no signal|blank screen|flicker|60 ?hz|external monitor/.test(l)) return "display";
  if (/not charging|plugged in|battery|charger|drain/.test(l)) return "battery";
  if (/wi-?fi|no internet|slow internet|disconnect|bluetooth|router|dns/.test(l)) return "wifi";
  if (/no sound|audio|mic|microphone|speaker|keyboard|trackpad|usb/.test(l)) return "peripheral";
  if (/slow|lag|freeze|frozen|full|storage|clicking|new ssd/.test(l)) return "performance";
  if (/ram|memory upgrade|xmp|expo|clock reset|cmos/.test(l)) return "hardware";
  return null;
}

function detectDevice(text: string): "desktop" | "laptop" | undefined {
  const l = text.toLowerCase();
  if (/\b(laptop|macbook|notebook|battery|lid|trackpad|unplug|unplugged)\b/.test(l)) return "laptop";
  if (/\b(desktop|tower|psu|power supply|graphics card|case)\b/.test(l)) return "desktop";
  return undefined;
}

function scoreFix(
  fix: CachedKnowledge["fixes"][number],
  queryLower: string,
  terms: string[],
  device: "desktop" | "laptop" | undefined,
): number {
  let score = 0;
  const hay = [
    fix.title,
    fix.category,
    fix.summary,
    ...fix.symptoms,
    ...fix.diagnostic_tags,
  ]
    .join(" ")
    .toLowerCase();

  for (const t of terms) {
    if (fix.diagnostic_tags.some((tag) => tag.includes(t))) score += 5;
    if (fix.title.toLowerCase().includes(t)) score += 4;
    if (hay.includes(t)) score += 2;
  }
  if (queryLower.includes("shut off") || queryLower.includes("shut down") || queryLower.includes("turns off")) {
    if (fix.slug === "laptop-randomly-shuts-off") score += 10;
    if (fix.slug === "laptop-shuts-off-when-overheating") score += 9;
    if (fix.slug === "laptop-turns-off-immediately-unplugged") score += 8;
    if (fix.slug === "desktop-turns-off-instantly-no-restart") score += 8;
    if (fix.slug === "blue-screen-bsod-stop-code") score += 6;
    if (fix.slug === "liquid-spill-on-laptop-emergency") score += 4;
  }
  if (/hot|warm|heat|loud|fan|gaming/.test(queryLower) && fix.slug === "laptop-shuts-off-when-overheating") score += 18;
  if (/unplug|battery|charge|charger|0%/.test(queryLower) && fix.slug === "laptop-turns-off-immediately-unplugged") score += 18;
  if (/blue screen|bsod|stop code|qr/.test(queryLower) && fix.slug === "blue-screen-bsod-stop-code") score += 20;
  if (/spill|water|coffee|tea|soda|wet/.test(queryLower) && fix.slug === "liquid-spill-on-laptop-emergency") score += 26;
  if (/swollen|bulg|lift|rock/.test(queryLower) && fix.slug === "swollen-laptop-battery-emergency") score += 28;
  if (/click off|psu|power supply|tower|wall/.test(queryLower) && fix.slug === "desktop-turns-off-instantly-no-restart") score += 18;
  if (/no signal|motherboard|gpu port|fans spin/.test(queryLower) && fix.slug === "pc-turns-on-no-display-signal") score += 18;
  if (/external|tv|backlight|flashlight/.test(queryLower) && fix.slug === "laptop-black-screen-external-test") score += 18;
  if (/stuck.*80|not charging|plugged in/.test(queryLower) && fix.slug === "laptop-plugged-in-not-charging") score += 20;
  if (/overnight|bag|sleep/.test(queryLower) && fix.slug === "battery-drains-fast-overnight") score += 20;
  if (/dns|169\.254|connected.*no internet|no internet/.test(queryLower) && fix.slug === "wifi-connected-no-internet") score += 20;
  if (/bluetooth|headphone|earbud|muffled/.test(queryLower) && fix.slug === "bluetooth-not-pairing-or-stuttering") score += 20;
  if (/bitlocker|48.?digit|recovery key/.test(queryLower) && fix.slug === "bitlocker-recovery-key-screen") score += 26;
  if (/clock|date|year|cmos|cr2032/.test(queryLower) && fix.slug === "cmos-clock-reset-settings-lost") score += 26;

  if (device && fix.device_type !== "both") {
    score += fix.device_type === device ? 5 : -4;
  }
  return score;
}

function handleFixDiagnostic(
  req: AiChatRequest,
  kb: CachedKnowledge,
): AiChatResponse {
  const text = req.message.trim();
  const lower = text.toLowerCase();
  const prev = req.diagnosticState;
  const deviceRaw = detectDevice(text) ?? prev?.deviceType;
  const device: "desktop" | "laptop" | undefined = deviceRaw === "both" ? undefined : deviceRaw;
  const cluster = detectCluster(text) ?? prev?.symptomCluster ?? "general";
  const terms = expandTerms(text);
  const turnCount = (prev?.turnCount ?? 0) + 1;

  let ranked = kb.fixes
    .map((fix) => ({ fix, score: scoreFix(fix, lower, terms, device) }))
    .filter((item) => item.score > 0);

  // Preserve candidates from previous turn when narrowing on follow-up clues.
  if (prev?.candidateSlugs?.length && turnCount > 1) {
    const prevSet = new Set(prev.candidateSlugs);
    ranked = ranked.map((item) => ({
      fix: item.fix,
      score: item.score + (prevSet.has(item.fix.slug) ? 6 : 0),
    }));
  }

  ranked.sort((a, b) => b.score - a.score);
  const topMatches = ranked.slice(0, 5).map((r) => r.fix);

  if (topMatches.length === 0) {
    return {
      reply:
        "I want to make sure we pick the right official repair guide! Could you tell me two quick details: **(1) Desktop PC or Laptop?** and **(2) What happens** (power/shutoff, black screen, slow, Wi-Fi, battery, sound, or error code)?",
      recommendations: kb.fixes.slice(0, 4).map((f) => ({
        type: "fix",
        title: f.title,
        subtitle: `Difficulty ${f.difficulty_level}/5 (${f.difficulty_label}) · ${f.estimated_minutes} min · Tools: ${f.tools_needed[0] ?? "None"}`,
        href: `/fix?guide=${f.slug}`,
        badge: f.device_type === "both" ? "Desktop & Laptop" : f.device_type === "laptop" ? "Laptop" : "Desktop",
        slug: f.slug,
      })),
      sources: [],
      followUpChips: [
        "My laptop shut off unexpectedly",
        "Desktop powers on but no display",
        "Wi-Fi says Connected, no internet",
        "Laptop plugged in, not charging",
      ],
      diagnosticState: { deviceType: device, symptomCluster: "general", candidateSlugs: [], turnCount },
      highlightFixSlugs: [],
      resolved: false,
    };
  }

  const top = topMatches[0];
  const topScore = ranked[0]?.score ?? 0;
  const secondScore = ranked[1]?.score ?? 0;
  const clearlyNarrowed =
    turnCount >= 2 && (topScore >= 18 || topScore - secondScore >= 6 || topMatches.length === 1);
  const emergency = top.slug === "liquid-spill-on-laptop-emergency" || top.slug === "swollen-laptop-battery-emergency";

  const recommendations: AiRecommendation[] = topMatches.map((f) => ({
    type: "fix",
    title: f.title,
    subtitle: `${f.difficulty_level}/5 ${f.difficulty_label} · ${f.estimated_minutes} min · Tools: ${f.tools_needed.slice(0, 2).join(", ") || "None"}`,
    href: `/fix?guide=${f.slug}`,
    badge: f.device_type === "both" ? "Both" : f.device_type === "laptop" ? "Laptop" : "Desktop",
    meta: f.category,
    slug: f.slug,
    sourceUrl: f.sources[0]?.url,
  }));

  const uniqueSources: OfficialSource[] = [];
  const seenUrls = new Set<string>();
  for (const f of topMatches.slice(0, 3)) {
    for (const s of f.sources) {
      if (!seenUrls.has(s.url)) {
        seenUrls.add(s.url);
        uniqueSources.push(s);
      }
    }
  }

  if (emergency || clearlyNarrowed) {
    const safetyLine = top.safety_notes[0] ? `\n\n**Safety note:** ${top.safety_notes[0]}` : "";
    const toolsLine = top.tools_needed.length ? `\n**Tools needed:** ${top.tools_needed.join(", ")}` : "";
    const reply = emergency
      ? `Stop immediately — this sounds like **${top.title}** (Difficulty ${top.difficulty_level}/5 — ${top.difficulty_label}).${safetyLine}${toolsLine}\n\nOpen the guide below for exact step-by-step official instructions.`
      : `Based on your answers, the most likely match is **${top.title}** (Difficulty **${top.difficulty_level}/5 · ${top.difficulty_label}**, ~${top.estimated_minutes} min).${toolsLine}${safetyLine}\n\nClick **"${top.title}"** below to walk through the checklist step by step — or tell me if a different symptom shows up and we'll keep narrowing it down!`;

    return {
      reply,
      recommendations,
      sources: uniqueSources.slice(0, 4),
      followUpChips: [
        "That didn't fix it — show next likely cause",
        "Start a new problem",
      ],
      diagnosticState: {
        deviceType: device,
        symptomCluster: cluster,
        candidateSlugs: topMatches.map((m) => m.slug),
        turnCount,
        resolvedSlug: top.slug,
      },
      highlightFixSlugs: topMatches.map((m) => m.slug),
      resolved: true,
    };
  }

  // Ask targeted narrowing question based on cluster!
  let reply = `I found **${topMatches.length} related troubleshooting topics** covering your issue below so you can browse any of them right away.\n\nTo pinpoint the exact fix, tell me what happens right before it fails:`;
  let chips: string[] = [
    "It gets very hot and fans are loud",
    "It only happens when unplugged on battery",
    "I saw a blue screen (BSOD) error",
    "It clicks off instantly during gaming",
  ];

  if (cluster === "shutdown") {
    reply = `There are **${topMatches.length} common reasons** a ${device ?? "computer"} shuts off — I've highlighted all of them below (thermal shutoff, degraded battery, PSU/power strip, BSOD crash, or spill).\n\nLet's narrow it down: **what do you notice right before it shuts off?**`;
    chips =
      device === "desktop"
        ? [
            "Clicks off instantly during heavy games",
            "Very hot / fans spin loud first",
            "Blue screen with stop code appears",
            "No lights or fans when pressing power",
          ]
        : [
            "Gets very hot and fans are loud",
            "Dies right when I unplug the charger",
            "Saw a blue screen or restarted automatically",
            "Something spilled on the keyboard",
          ];
  } else if (cluster === "display") {
    reply = `I pulled up **${topMatches.length} display & black-screen guides**. Quick narrowing check: **is it a desktop or laptop, and do lights/fans turn on?**`;
    chips = [
      "Desktop fans spin, monitor says No Signal",
      "Laptop keyboard lights up, screen stays black",
      "Screen flickers or stuck at 60 Hz",
      "External USB-C monitor isn't detected",
    ];
  } else if (cluster === "wifi") {
    reply = `Found **${topMatches.length} networking guides**. Which symptom matches yours best?`;
    chips = [
      "Wi-Fi says Connected, no internet",
      "Wi-Fi keeps disconnecting after sleep",
      "Internet is way slower than my plan",
      "Bluetooth headphones won't pair / stutter",
    ];
  } else if (cluster === "battery") {
    reply = `Found **${topMatches.length} battery & charging guides**. Which one sounds like your laptop?`;
    chips = [
      "Says Plugged in, not charging (or stuck at 80%)",
      "Dies immediately when unplugged",
      "Battery drains fast overnight in bag",
      "Bottom cover or trackpad is bulging!",
    ];
  }

  return {
    reply,
    recommendations,
    sources: uniqueSources.slice(0, 4),
    followUpChips: chips,
    diagnosticState: {
      deviceType: device,
      symptomCluster: cluster,
      candidateSlugs: topMatches.map((m) => m.slug),
      turnCount,
    },
    highlightFixSlugs: topMatches.map((m) => m.slug),
    resolved: false,
  };
}

export async function runLearnItAi(req: AiChatRequest): Promise<AiChatResponse> {
  const kb = await getKnowledge();
  const mode = req.mode;
  const learningMode: LearningMode = req.learningMode ?? "Learner";
  const text = req.message.trim();
  const lower = text.toLowerCase();

  if (mode === "fix") {
    return handleFixDiagnostic(req, kb);
  }

  const terms = expandTerms(text);
  const pathById = new Map(kb.paths.map((p) => [p.id, p]));

  // Detect if it's strongly a troubleshooting question even in global mode!
  const fixCluster = detectCluster(text);
  if (fixCluster && /my |help |won't|not working|broken|fix |error |shut|died|black screen|slow|spill/.test(lower)) {
    return handleFixDiagnostic({ ...req, mode: "fix" }, kb);
  }

  // Shortcut intent
  const shortcutIntent = /shortcut|hotkey|key|press|screenshot|lock screen|close tab|new folder|rename|task manager|force quit|spotlight/.test(lower);
  const osHint = /mac|macos|macbook|apple/.test(lower)
    ? "macos"
    : /linux|ubuntu|gnome/.test(lower)
      ? "linux"
      : /win|windows/.test(lower)
        ? "windows"
        : null;

  const shortcutHits = kb.shortcuts
    .map((s) => {
      let score = 0;
      const hay = `${s.action} ${s.category} ${s.description} ${s.keys.join(" ")}`.toLowerCase();
      for (const t of terms) {
        if (s.action.toLowerCase().includes(t)) score += 5;
        else if (hay.includes(t)) score += 2;
      }
      if (osHint && s.os === osHint) score += 6;
      if (shortcutIntent) score += 2;
      return { s, score };
    })
    .filter((x) => x.score >= (shortcutIntent ? 4 : 6))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const lessonHits = kb.lessons
    .map((l) => {
      let score = 0;
      const hay = `${l.title} ${l.summary ?? ""} ${l.explorerHeadline} ${l.learnerLead}`.toLowerCase();
      for (const t of terms) {
        if (l.title.toLowerCase().includes(t)) score += 6;
        else if (hay.includes(t)) score += 2;
      }
      return { l, score };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const hwHits = kb.hardware
    .map((h) => {
      let score = 0;
      const hay = `${h.name} ${h.short_name} ${h.summary}`.toLowerCase();
      for (const t of terms) {
        if (h.short_name.toLowerCase() === t) score += 8;
        if (h.name.toLowerCase().includes(t)) score += 5;
        else if (hay.includes(t)) score += 2;
      }
      return { h, score };
    })
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const partHits = kb.parts
    .map((p) => {
      let score = 0;
      const hay = `${p.brand} ${p.model} ${p.category} ${p.summary}`.toLowerCase();
      for (const t of terms) {
        if (p.brand.toLowerCase().includes(t)) score += 5;
        if (p.model.toLowerCase().includes(t)) score += 6;
        else if (hay.includes(t)) score += 2;
      }
      return { p, score };
    })
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const fixHits = kb.fixes
    .map((f) => ({ f, score: scoreFix(f, lower, terms, detectDevice(text)) }))
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const recommendations: AiRecommendation[] = [];
  const sources: OfficialSource[] = [];
  const seenUrls = new Set<string>();
  const addSource = (s?: OfficialSource) => {
    if (s && !seenUrls.has(s.url) && sources.length < 4) {
      seenUrls.add(s.url);
      sources.push(s);
    }
  };

  if (shortcutIntent && shortcutHits.length > 0) {
    shortcutHits.forEach(({ s }) => {
      recommendations.push({
        type: "shortcut",
        title: `${s.keys.join(" + ")} — ${s.action}`,
        subtitle: s.description,
        href: "/shortcuts",
        badge: s.os === "macos" ? "macOS" : s.os === "linux" ? "Linux" : "Windows",
        sourceUrl: s.source_url,
      });
      addSource({ title: s.source_title, publisher: s.os === "macos" ? "Apple Support" : s.os === "linux" ? "GNOME" : "Microsoft Support", url: s.source_url });
    });
  }

  lessonHits.forEach(({ l }) => {
    const p = pathById.get(l.path_id);
    if (!p) return;
    recommendations.push({
      type: "lesson",
      title: l.title,
      subtitle: learningMode === "Explorer" ? l.explorerHeadline : learningMode === "Technical" ? l.technicalLead : l.learnerLead,
      href: `/learn/${p.slug}/${l.slug}`,
      badge: p.title,
    });
    l.sources.slice(0, 1).forEach(addSource);
  });

  if (!shortcutIntent) {
    shortcutHits.slice(0, 2).forEach(({ s }) => {
      recommendations.push({
        type: "shortcut",
        title: `${s.keys.join(" + ")} — ${s.action}`,
        subtitle: s.description,
        href: "/shortcuts",
        badge: s.os.toUpperCase(),
      });
      addSource({ title: s.source_title, publisher: "Official Shortcut Guide", url: s.source_url });
    });
  }

  hwHits.forEach(({ h }) => {
    recommendations.push({
      type: "hardware",
      title: h.name,
      subtitle: h.summary,
      href: "/explore",
      badge: "3D/2D Explorer",
    });
    h.sources.slice(0, 1).forEach(addSource);
  });

  partHits.forEach(({ p }) => {
    recommendations.push({
      type: "pc-part",
      title: `${p.brand} ${p.model}`,
      subtitle: `$${p.price_usd} · ${p.summary}`,
      href: "/build",
      badge: p.category.toUpperCase(),
      sourceUrl: p.official_url,
    });
    addSource({ title: `${p.brand} ${p.model}`, publisher: p.brand, url: p.official_url });
  });

  fixHits.forEach(({ f }) => {
    recommendations.push({
      type: "fix",
      title: f.title,
      subtitle: `Difficulty ${f.difficulty_level}/5 · ${f.estimated_minutes} min`,
      href: `/fix?guide=${f.slug}`,
      badge: "Fix Guide",
    });
    f.sources.slice(0, 1).forEach(addSource);
  });

  const finalRecs = recommendations.slice(0, 6);
  let reply: string;

  if (shortcutIntent && shortcutHits.length > 0) {
    const top = shortcutHits[0].s;
    const osName = top.os === "macos" ? "macOS" : top.os === "linux" ? "Linux (GNOME)" : "Windows";
    reply = `On **${osName}**, press **${top.keys.join(" + ")}** to **${top.action.toLowerCase()}**. ${top.description}\n\nI also included related shortcuts below — click to browse or practice inside the Shortcut Trainer!`;
  } else if (lessonHits.length > 0) {
    const top = lessonHits[0].l;
    const blurb =
      learningMode === "Explorer"
        ? top.explorerHeadline
        : learningMode === "Technical"
          ? top.technicalLead
          : top.learnerLead;
    reply = `Here is the answer tuned to **${learningMode}** mode (from **${top.title}**):\n\n${blurb}\n\nOpen any linked lesson, hardware view, or fix guide below for official docs and interactive practice.`;
  } else if (partHits.length > 0) {
    const p = partHits[0].p;
    reply = `I found **${p.brand} ${p.model}** (~$${p.price_usd}) in the PC Builder catalog: ${p.summary}\n\nOpen **PC Builder** below to check live compatibility, wattage, and 3D case clearances!`;
  } else if (fixHits.length > 0) {
    const f = fixHits[0].f;
    reply = `That sounds closest to **${f.title}** (Difficulty ${f.difficulty_level}/5 · ${f.difficulty_label}). Open the guide below or switch to **Fix** for multi-turn troubleshooting!`;
  } else {
    reply = `I searched all 54 lessons, 96 OS shortcuts, 14 hardware parts, 58 PC components, and 30 fix guides for **"${text}"**. Try one of the popular topics below or describe a specific symptom like *"my laptop shut off"*.`;
  }

  return {
    reply,
    recommendations: finalRecs,
    sources,
    followUpChips: [
      "What is RAM?",
      "Screenshot shortcut on Mac",
      "My laptop shut off",
      "Compare Ryzen 7 7800X3D in PC Builder",
    ],
    diagnosticState: { candidateSlugs: fixHits.map((x) => x.f.slug), turnCount: 1 },
    highlightFixSlugs: fixHits.map((x) => x.f.slug),
    resolved: false,
  };
}
