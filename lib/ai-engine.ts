import "server-only";

import { createClient } from "@supabase/supabase-js";
import { buildCatalog } from "@/lib/catalog";
import { hasFullSpecs, type PcPartRecord } from "@/lib/pc-compatibility";
import { DEFAULT_MARKETS } from "@/lib/data/markets";
import { estimatePartLocalPrice, formatMoney } from "@/lib/pc-pricing";
import type { MarketConfig } from "@/lib/pc-tools-types";
import {
  evaluateCanRun,
  hasHardwareSpecs,
  lookupExternalRequirements,
  mergeUserSpecs,
  parseUserHardwareSpecs,
  searchExternalWeb,
  type ExternalSpecProfile,
  type UserHardwareSpecs,
} from "@/lib/external-search";
import {
  isOpenAiConfigured,
  runOpenAiAgent,
  type ChatHistoryTurn,
  type SiteSearchItem,
} from "@/lib/openai-agent";
import type { Database, LearningMode, OfficialSource, PcPartCategory, PcPartSpecs } from "@/lib/supabase/database.types";

export type AiRecommendation = {
  type: "lesson" | "shortcut" | "hardware" | "fix" | "pc-part" | "external";
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  meta?: string;
  slug?: string;
  sourceUrl?: string;
  external?: boolean;
};

export type DiagnosticState = {
  deviceType?: "desktop" | "laptop" | "both";
  symptomCluster?: string;
  candidateSlugs: string[];
  excludedSlugs?: string[];
  turnCount: number;
  resolvedSlug?: string;
  specCheck?: ExternalSpecProfile;
  userSpecs?: UserHardwareSpecs;
};

export type AiChatRequest = {
  message: string;
  mode: "global" | "fix";
  learningMode?: LearningMode;
  diagnosticState?: DiagnosticState | null;
  history?: ChatHistoryTurn[];
};

export type AiChatResponse = {
  reply: string;
  recommendations: AiRecommendation[];
  sources: OfficialSource[];
  followUpChips: string[];
  diagnosticState: DiagnosticState;
  highlightFixSlugs: string[];
  resolved: boolean;
  provider?: "openai" | "fallback";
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
    specs: PcPartSpecs;
    price_retailer?: string;
    price_checked_at?: string;
    sold_out?: boolean;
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

  const [pathsRes, lessonsRes, shortcutsRes, hwRes, partsRes, fixesRes, pricesRes] = await Promise.all([
    supabase.from("learning_paths").select("id, slug, title").eq("is_published", true),
    supabase.from("lessons").select("id, path_id, slug, title, summary, content_json, sources").eq("is_published", true),
    supabase.from("shortcuts").select("slug, os, category, action, keys, description, source_title, source_url"),
    supabase.from("hardware_components").select("slug, name, short_name, device_type, summary, sources"),
    supabase.from("pc_parts").select("id, slug, category, brand, model, price_usd, specs, summary, official_url"),
    supabase.from("troubleshooting_guides").select("slug, title, device_type, category, difficulty_level, difficulty_label, estimated_minutes, tools_needed, safety_notes, symptoms, summary, diagnostic_tags, sources"),
    supabase.from("current_part_prices").select("part_id, price_usd, previous_price_usd, retailer_name, observed_at"),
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
    parts: buildCatalog(partsRes.data, pricesRes.data).map((p) => ({ ...p, price_usd: Number(p.price_usd) })),
    fixes: (fixesRes.data ?? []).map((f) => ({
      ...f,
      sources: Array.isArray(f.sources) ? (f.sources as unknown as OfficialSource[]) : [],
    })),
  };

  return cache;
}

const STOP_WORDS = new Set([
  "i", "me", "my", "mine", "we", "our", "you", "your", "it", "its", "is", "are", "was", "were",
  "be", "been", "am", "in", "on", "at", "to", "and", "or", "the", "a", "an", "of", "for", "with",
  "but", "not", "no", "dont", "don't", "doesnt", "doesn't", "doent", "dosent", "wont", "won't",
  "cant", "can't", "isnt", "isn't", "didnt", "didn't", "do", "does", "did", "have", "has", "had",
  "work", "works", "working", "plug", "plugged", "plugging", "use", "using", "used", "get", "gets",
  "got", "help", "please", "just", "still", "into", "from", "this", "that", "these", "those",
  "what", "how", "why", "when", "where", "which", "who", "can", "could", "will", "would", "should",
  "about", "after", "before", "then", "than", "also", "very", "too", "some", "any", "show", "tell",
  "say", "says", "change", "like", "know", "need", "want", "try", "tried", "turn", "turns", "keeps", "keep",
  "much", "many",
]);

const TYPO_MAP: Record<string, string> = {
  dmi: "hdmi",
  hdml: "hdmi",
  hdm: "hdmi",
  hdi: "hdmi",
  hmdi: "hdmi",
  hdmi1: "hdmi",
  hdmi2: "hdmi",
  doent: "doesn't",
  dosent: "doesn't",
  doesnt: "doesn't",
  wont: "won't",
  cant: "can't",
  isnt: "isn't",
  didnt: "didn't",
  moniter: "monitor",
  monitr: "monitor",
  mointor: "monitor",
  scren: "screen",
  screeen: "screen",
  screan: "screen",
  laptp: "laptop",
  latop: "laptop",
  labtop: "laptop",
  desktp: "desktop",
  deskop: "desktop",
  blutooth: "bluetooth",
  bluetoth: "bluetooth",
  blutoth: "bluetooth",
  headphons: "headphones",
  hedphones: "headphones",
  speker: "speaker",
  speeker: "speaker",
  microphon: "microphone",
  micrphone: "microphone",
  keybord: "keyboard",
  keybaord: "keyboard",
  keybard: "keyboard",
  trakpad: "trackpad",
  touchpd: "trackpad",
  batery: "battery",
  battry: "battery",
  batry: "battery",
  chargr: "charger",
  chager: "charger",
  chargng: "charging",
  overhet: "overheating",
  overheting: "overheating",
  shutof: "shut off",
  shutoff: "shut off",
  wif: "wifi",
  wfi: "wifi",
  internt: "internet",
  intenet: "internet",
  internat: "internet",
  conect: "connect",
  connet: "connect",
  conected: "connected",
  disply: "display",
  dispaly: "display",
  displyport: "displayport",
  displayprt: "displayport",
  freze: "freeze",
  frezze: "freeze",
  shortct: "shortcut",
  shotcut: "shortcut",
  screensht: "screenshot",
  screnshot: "screenshot",
  usbc: "usb-c",
  typec: "usb-c",
  "type-c": "usb-c",
};

const DOMAIN_VOCAB = [
  "hdmi", "displayport", "monitor", "screen", "laptop", "desktop", "battery", "charger",
  "overheating", "shutdown", "keyboard", "trackpad", "bluetooth", "headphones", "speaker",
  "microphone", "internet", "router", "windows", "macos", "linux", "shortcut", "screenshot",
  "motherboard", "graphics", "storage", "memory", "bitlocker", "backlight", "flicker",
  "freezing", "unplugged", "charging", "external", "projector", "adapter", "dongle",
  "ethernet", "thermal", "cooling", "updates", "restart", "crashing", "signal", "audio", "sound",
];

/** Real words that are one slip away from a word in DOMAIN_VOCAB. */
const NOT_TYPOS = new Set([
  "changing", "charming", "cooking", "internal", "interval", "loading", "looking", "booting", "crushing",
  "shoulder", "sounds", "stage", "scream", "wireless", "projects", "projected",
]);

/** Edits between two words; two swapped neighbouring letters count as one slip. */
function typoDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[a.length][b.length];
}

function normalizeQuery(text: string): { normalized: string; corrections: [string, string][] } {
  const corrections: [string, string][] = [];
  const normalized = text
    .toLowerCase()
    .replace(/\b[a-z0-9\-']+\b/g, (raw) => {
      if (TYPO_MAP[raw]) {
        const fixed = TYPO_MAP[raw];
        if (fixed !== raw) corrections.push([raw, fixed]);
        return fixed;
      }
      if (raw.length < 4 || STOP_WORDS.has(raw) || NOT_TYPOS.has(raw) || DOMAIN_VOCAB.includes(raw)) {
        return raw;
      }
      // Stay strict: "better" must not become "battery", nor "found" become "sound"
      const maxDist = raw.length >= 8 ? 2 : 1;
      let bestWord = "";
      let bestDist = maxDist + 1;
      for (const word of DOMAIN_VOCAB) {
        if (word[0] !== raw[0] || Math.abs(word.length - raw.length) > maxDist) continue;
        const d = typoDistance(raw, word);
        if (d > 0 && d < bestDist) {
          bestDist = d;
          bestWord = word;
        }
      }
      if (bestWord) {
        corrections.push([raw, bestWord]);
        return bestWord;
      }
      return raw;
    });
  return { normalized, corrections };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type KnownPart = CachedKnowledge["parts"][number];

const CURRENCY_WORDS: [RegExp, string][] = [
  [/\b(?:ringgits?|myr|malaysian?)\b|\brm\s?\d|\b(?:in|to) rm\b/, "MY"],
  [/\b(?:singapore|sgd)\b/, "SG"],
  [/\b(?:pounds?|gbp|uk)\b|£/, "UK"],
  [/\b(?:euros?|eur)\b|€/, "EU"],
  [/\b(?:yen|jpy|japan)\b/, "JP"],
  [/\b(?:aud|australian?)\b/, "AU"],
  [/\b(?:cad|canadian?|canada)\b/, "CA"],
];

/** The country whose money the question is about, when it isn't US dollars. */
function readMarket(lower: string): MarketConfig | null {
  const code = CURRENCY_WORDS.find(([words]) => words.test(lower))?.[1];
  return (code && DEFAULT_MARKETS.find((m) => m.country_code === code)) || null;
}

const localPrice = (p: KnownPart, market: MarketConfig) => estimatePartLocalPrice(p as unknown as PcPartRecord, market);

function partPriceText(p: KnownPart, market: MarketConfig | null = null): string {
  const text = usPriceText(p);
  if (!market || p.sold_out) return text;
  return `About ${formatMoney(localPrice(p, market), market.currency_code, market.currency_symbol)} in ${market.name}, estimated from the US price. ${text}`;
}

function usPriceText(p: KnownPart): string {
  if (p.sold_out) return "No US store we checked has it new right now.";
  const price = `$${p.price_usd.toLocaleString("en-US", { minimumFractionDigits: p.price_usd % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  if (!p.price_checked_at) return `Launch price: ${price}.`;
  const date = new Date(p.price_checked_at).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });
  return `US price: ${price} (${p.price_retailer ?? "store"}, ${date}).`;
}

const partPublisher = (p: KnownPart) => (p.official_url.includes("planmypc.com") ? "PlanMyPC" : p.brand);

const PART_WORDS: [RegExp, PcPartCategory, string][] = [
  [/\bcase fans?\b/, "fan", "Case fans"],
  [/\bcoolers?\b/, "cooler", "Coolers"],
  [/\b(?:motherboards?|mobos?)\b/, "motherboard", "Motherboards"],
  [/\b(?:hard drives?|hdds?)\b/, "hdd", "Hard drives"],
  [/\b(?:power suppl(?:y|ies)|psus?)\b/, "psu", "Power supplies"],
  [/\b(?:pc|computer) cases?\b/, "case", "PC cases"],
  [/\b(?:ssds?|nvme)\b/, "storage", "SSDs"],
  [/\b(?:graphics cards?|gpus?|video cards?)\b/, "gpu", "Graphics cards"],
  [/\b(?:cpus?|processors?)\b/, "cpu", "Processors"],
  [/\b(?:ram|memory)\b/, "ram", "Memory kits"],
];

/** "under $500", "less than 500 dollars" or "below rm 1500", in the currency of the question. */
function readBudget(lower: string): { amount: number; phrase: string } | null {
  const match = lower.match(
    /\b(?:under|below|less than|up to|max(?:imum)?|around|about)\s+(?:rm|[$£€])?\s?(\d[\d,]*)(?![\d,a-z])(?!\s*(?:gb|tb|w|watts?|mm|hz|fps|mhz)\b)/,
  );
  const amount = match ? Number(match[1].replaceAll(",", "")) : 0;
  return match && amount > 0 ? { amount, phrase: match[0] } : null;
}

/**
 * "What about under $400?" and "how much in ringgit?" lean on the question before them, so they are
 * read together with it. Anything that names its own part or topic is left alone.
 */
function joinFollowUp(lower: string, topic: string): string {
  const asksMore = /^(?:and|what about|how about|ok(?:ay)?|but)\b/.test(lower) || /^(?:is there |anything |any |something )?(?:under|below|less than|cheaper)\b/.test(lower);
  const asksPriceOfIt = /^(?:(?:and )?how much(?: (?:is|are|does|do))?(?: (?:it|that|this|they|those|one))?(?: cost)?|price|cost|convert(?: it| that)?)(?: (?:in|to) [a-z ]+)?\??$|^(?:in|to) (?:rm|ringgits?|myr|[a-z]+ dollars?|pounds?|euros?|yen)\??$/.test(lower);
  if ((!asksMore && !asksPriceOfIt) || lower.length > 70 || PART_WORDS.some(([words]) => words.test(lower))) return lower;

  if (!PART_WORDS.some(([words]) => words.test(topic)) && !/\b[a-z]*\d{3,5}[a-z0-9]*\b/.test(topic)) return lower;

  const rest = lower.replace(/^(?:and|what about|how about|ok(?:ay)?|but)\s+(?:for (?:the |an? )?)?/, "");
  const wanted = PART_WORDS.find(([words]) => words.test(topic));
  // A new budget or processor replaces the old one, so only the kind of part carries over
  if (wanted && (readBudget(rest) || /\b\d{3,5}[a-z0-9]*\b/.test(rest))) return `which ${topic.match(wanted[0])![0]} for ${rest}`;
  return `${topic} ${rest}`;
}

/** Works through the chat in order, so a follow-up can build on another follow-up. */
function readInContext(lower: string, history: ChatHistoryTurn[]): string {
  const before = history.filter((turn) => turn.role === "user").slice(-6).map((turn) => normalizeQuery(turn.content).normalized);
  // The browser may send the new question as the last turn too
  if (before.at(-1) === lower) before.pop();
  const topic = before.filter((q) => !smallTalkReply(q)).reduce((soFar, q) => joinFollowUp(q, soFar), "");
  return joinFollowUp(lower, topic);
}

/** Answers "recommend a hard drive" and "which cooler for a Ryzen 5 7600" with parts that fit, cheapest first. */
function partAdvice(lower: string, parts: KnownPart[]): AiChatResponse | null {
  const budget = readBudget(lower);
  const market = readMarket(lower);
  // "Under $400, in ringgit" keeps a dollar budget and only shows the prices in ringgit
  const budgetMarket = budget?.phrase.includes("$") ? null : market;
  const priceOf = (p: KnownPart) => (budgetMarket ? localPrice(p, budgetMarket) : p.price_usd);
  const wantsParts =
    budget !== null ||
    /\b(?:recommend|suggest|which|cheap|cheapest|best|good|buy|prices?|costs?)\b/.test(lower) ||
    /\bhow much (?:is|are|for|does|do) (?:an? |the |some )?(?:new )?(?:\w+ )?(?:ram|memory|ssds?|gpus?|cpus?|psus?|hdds?|hard drives?|motherboards?|coolers?|processors?|graphics cards?)\b/.test(lower);
  if (!wantsParts) return null;
  if (/\b(?:vs|versus|or|better|temps?|temperature|settings?|clean|cleaning|noisy|loud|broken|failing|do i have|is my)\b/.test(lower)) return null;
  // "Best way to install a GPU" and "is 8 GB of RAM good?" ask for help or an opinion, not for something to buy
  if (/^(?:is|are|does|do|did|has|will|why|how (?:do|can|to|does|long|often))\b/.test(lower) && !/\brecommend|\bbuy\b/.test(lower)) return null;
  if (/\b(?:way|ways|drivers?|slots?|install|installing|check|update|updating|mean|means|difference|usage|using|full|upgrade first|position|cables?|connectors?|order)\b/.test(lower)) return null;
  const wanted = PART_WORDS.find(([words]) => words.test(lower));
  if (!wanted) return null;
  const [, category, label] = wanted;

  // "ryzen 5 7600x" and "i5 14600k" both hinge on the model number, matched whole
  const numbers = new Set((budget ? lower.replace(budget.phrase, " ") : lower).match(/\b\d{3,5}[a-z0-9]*\b/g) ?? []);
  const cpu = parts.find(
    (p) => p.category === "cpu" && p.model.toLowerCase().split(/[\s-]+/).some((word) => /\d{3}/.test(word) && numbers.has(word)),
  );
  // A model number we can't place means the question is about something more specific
  if (numbers.size > 0 && (!cpu || (category !== "cooler" && category !== "motherboard"))) return null;

  const fits = parts
    .filter((p) => p.category === category && !p.sold_out && hasFullSpecs({ category, specs: p.specs }))
    .filter((p) => {
      if (!cpu) return true;
      if (category === "motherboard") return p.specs.socket === cpu.specs.socket;
      return (
        Boolean(p.specs.supportedSockets?.includes(cpu.specs.socket ?? "")) &&
        (p.specs.maxTdpW ?? 0) >= (cpu.specs.maxTurboW ?? cpu.specs.tdpW ?? 0)
      );
    })
    .filter((p) => !budget || priceOf(p) <= budget.amount)
    // With a budget, show what it can stretch to; otherwise the cheapest way in
    .sort((a, b) => (budget ? b.price_usd - a.price_usd : a.price_usd - b.price_usd))
    .slice(0, 3);
  if (fits.length === 0) return null;

  const order = budget
    ? `closest to your ${formatMoney(budget.amount, budgetMarket?.currency_code ?? "USD", budgetMarket?.currency_symbol ?? "$")} budget`
    : "cheapest first";
  const heading = cpu
    ? `${label} that fit the **${cpu.brand} ${cpu.model}**, ${order}:`
    : `${label} in our list, ${order}:`;
  return {
    reply: `${heading}\n\n${fits.map((p) => `- **${p.brand} ${p.model}**: ${p.summary} ${partPriceText(p, market)}`).join("\n")}${/\bbest\b/.test(lower) && !budget ? '\n\nThe best one depends on your budget. Try adding it, like "under $400".' : ""}\n\nOpen **PC Builder** below to see more and check that everything fits together.`,
    recommendations: fits.map((p) => ({
      type: "pc-part",
      title: `${p.brand} ${p.model}`,
      subtitle: p.summary,
      href: "/build",
      badge: p.category.toUpperCase(),
      sourceUrl: p.official_url,
    })),
    sources: fits.map((p) => ({ title: `${p.brand} ${p.model}`, publisher: partPublisher(p), url: p.official_url })),
    followUpChips: ["What does a GPU do?", "What is RAM?", "Can my PC run God of War?"],
    diagnosticState: { candidateSlugs: [], turnCount: 1 },
    highlightFixSlugs: [],
    resolved: false,
    provider: "fallback",
  };
}

function matchesTerm(haystack: string, term: string): boolean {
  if (!term) return false;
  const escaped = escapeRegExp(term);
  const pattern = term.length <= 3 ? `\\b${escaped}\\b` : `\\b${escaped}`;
  return new RegExp(pattern, "i").test(haystack);
}

const SYNONYMS: Record<string, string[]> = {
  shutdown: ["shut off", "shut down", "shuts down", "turns off", "powers off", "dies", "blackout", "click off", "kernel"],
  overheat: ["hot", "heat", "warm", "burning", "overheat", "overheating", "thermal", "fan loud", "loud fan", "screaming", "jet engine"],
  battery: ["battery", "unplugged", "charge", "charger", "charging", "0%", "swollen", "bulging", "drain", "overnight"],
  bsod: ["blue screen", "bsod", "stop code", "crash", "crashes", "reboot", "restarts", "restart loop"],
  display: [
    "black screen", "blank", "no signal", "flicker", "monitor", "screen", "60hz", "144hz",
    "backlight", "display", "hdmi", "displayport", "dp", "vga", "dvi", "tv", "projector",
    "second screen", "dual monitor", "external display", "display cable", "video signal",
  ],
  wifi: ["wifi", "wi-fi", "internet", "offline", "no internet", "slow internet", "disconnect", "network", "dns", "router"],
  slow: ["slow", "lag", "laggy", "freeze", "frozen", "hang", "sluggish", "100% disk", "full", "storage", "space"],
  spill: ["spill", "spilled", "water", "coffee", "tea", "soda", "liquid", "wet", "rice"],
  audio: ["sound", "audio", "speaker", "speakers", "mic", "microphone", "bluetooth", "headphones", "earbuds", "muted"],
  mac: ["mac", "macbook", "macos", "apple", "osx"],
  windows: ["win", "windows", "pc", "microsoft"],
  linux: ["linux", "ubuntu", "gnome", "debian", "fedora"],
  shortcut: ["shortcut", "shortcuts", "hotkey", "key combo", "keys", "screenshot", "copy", "paste", "lock screen", "close tab", "rename", "task manager"],
};

function expandTerms(normalizedLower: string): string[] {
  const baseTokens = normalizedLower
    .replace(/[^a-z0-9\s\-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  const terms = new Set(baseTokens);

  for (const [key, list] of Object.entries(SYNONYMS)) {
    const matched =
      matchesTerm(normalizedLower, key) ||
      list.some((phrase) => (phrase.includes(" ") ? normalizedLower.includes(phrase) : matchesTerm(normalizedLower, phrase)));
    if (matched) {
      terms.add(key);
      list.forEach((phrase) => {
        if (!phrase.includes(" ") && !STOP_WORDS.has(phrase)) terms.add(phrase);
      });
    }
  }
  // "Hard drive" is storage, not "hard"ware; cleaning fans is about dust, not disk space
  const isHardDrive = /\bhard (?:drive|disk)s?\b/.test(normalizedLower);
  if (isHardDrive) terms.add("storage");
  // Fitting a part is a different lesson from installing an app
  const isFitting =
    /\b(?:install|installing|fit|replace|replacing|swap|upgrade|upgrading)\b/.test(normalizedLower) &&
    /\b(?:ssds?|rams?|gpus?|cpus?|hard drives?|graphics cards?|motherboards?|coolers?|power suppl(?:y|ies)|psus?)\b/.test(normalizedLower);
  if (isFitting) ["hardware", "upgrades"].forEach((term) => terms.add(term));
  const isDusting =
    /\bclean(?:ing)?\b(?! up)/.test(normalizedLower) &&
    /\b(?:fans?|vents?|heatsink|filters?|pc|computer|laptop|case)\b/.test(normalizedLower);
  if (isDusting) ["dust", "airflow"].forEach((term) => terms.add(term));
  return Array.from(terms).filter(
    (term) => !(isHardDrive && term === "hard") && !(isFitting && /^install/.test(term)),
  );
}

/** Whole words only, so "Steam" isn't "tea" and "update" isn't "date". Common endings are allowed. */
function hasWord(text: string, words: string): boolean {
  return new RegExp(`\\b(?:${words})(?:s|es|ed|ing)?\\b`, "i").test(text);
}

const SPILL = "spill|spilt|water|coffee|tea|soda|juice|liquid|wet";
const SWOLLEN = "swollen|swelling|bulge|bulg|spicy pillow";
const SHUTS_OFF = "shuts? ?off|shuts? ?down|turns? off|turned off|powers? off|dies|died|blackout|clicks? off";

function detectCluster(text: string): string | null {
  const l = text.toLowerCase();
  if (hasWord(l, SPILL)) return "spill";
  if (hasWord(l, SWOLLEN) || /trackpad.*\b(pop|lift|rais)/.test(l)) return "swollen";
  if (hasWord(l, SHUTS_OFF)) return "shutdown";
  if (/won'?t turn on|\bno (power|lights|fans)\b|completely dead/.test(l)) return "no-power";
  if (hasWord(l, "hot|overheat|thermal|loud fans?|jet engine") || /\bfans?\b.*\bloud\b/.test(l)) return "overheat";
  if (hasWord(l, "blue screen|bsod|stop code|crash|boot loop|no bootable|bitlocker|windows updates?") || /\b(not|won'?t|doesn'?t|can'?t) boot/.test(l)) return "bsod";
  if (hasWord(l, "hdmi|displayport|dp|vga|dvi|projector|second screen|dual monitor|external display|display cable|video signal|tv|black screen|no signal|blank screen|flicker|60 ?hz|monitor|backlight")) return "display";
  if (hasWord(l, "not charging|battery|batteries|charger|drain|unplugged") || /plugged in.*\bnot\b|\b0%/.test(l)) return "battery";
  if (hasWord(l, "wi-?fi|no internet|slow internet|disconnect|bluetooth|airpod|router|dns")) return "wifi";
  if (hasWord(l, "no sound|audio|mic|microphone|speaker|headphone|earbud|keyboard|trackpad|usb")) return "peripheral";
  if (hasWord(l, "slow|lag|laggy|lagging|freeze|freezing|frozen|full|storage|clicking|new ssd")) return "performance";
  if (hasWord(l, "ram|memory upgrade|xmp|expo|cmos") || /\b(clock|time|date)\b.*\b(reset|wrong)/.test(l)) return "hardware";
  return null;
}

function detectDevice(text: string): "desktop" | "laptop" | undefined {
  const l = text.toLowerCase();
  if (/\b(laptop|macbook|notebook|battery|lid|trackpad|unplug|unplugged)\b/.test(l)) return "laptop";
  if (/\b(desktop|tower|psu|power supply|graphics card|case)\b/.test(l)) return "desktop";
  return undefined;
}

const CLUSTER_CATEGORIES: Record<string, string[]> = {
  display: ["Display & Graphics"],
  wifi: ["Wi-Fi & Networking"],
  battery: ["Battery & Charging", "Power & Shutdowns"],
  peripheral: ["Audio, Keyboard & Peripherals", "Wi-Fi & Networking"],
  performance: ["Performance & Storage"],
  bsod: ["Boot & OS Errors"],
  hardware: ["Memory, Upgrades & Spills", "Power & Shutdowns"],
  "no-power": ["Power & Shutdowns", "Battery & Charging"],
};

const FILLER_WORDS = new Set([
  "the", "and", "but", "not", "with", "from", "for", "after", "while", "when", "even", "though", "yet", "only",
  "just", "has", "have", "are", "was", "its", "all", "any", "out", "off", "into", "than", "then", "that", "this",
  "laptop", "computer", "desktop", "keeps", "says", "every", "still", "never", "always", "very",
]);

const meaningfulWords = (text: string) =>
  [...new Set(text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [])].filter((w) => !FILLER_WORDS.has(w));

/** The share of an action's words found in the message: "undo" against "Undo last action" gives a third. */
function wordShare(query: string, action: string): number {
  const asked = new Set(query.match(/[a-z0-9]+/g) ?? []);
  const words = (action.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !["or", "and", "a", "the", "to", "of", "in", "on", "from", "as"].includes(w));
  return words.length ? words.filter((w) => asked.has(w)).length / words.length : 0;
}

/** How closely a message matches one of a guide's listed symptoms, from 0 to 1. Needs two shared words. */
function symptomMatch(query: string, fix: CachedKnowledge["fixes"][number]): number {
  const asked = meaningfulWords(query);
  // "crash" and "crashes" count as the same word
  const same = (a: string, b: string) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)));
  let best = 0;
  for (const symptom of [...fix.symptoms, fix.title]) {
    const words = meaningfulWords(symptom);
    const shared = words.filter((w) => asked.some((q) => same(q, w))).length;
    if (shared >= 2) best = Math.max(best, shared / words.length);
  }
  return best;
}

/** Words that point strongly at one guide: [words, guide, points]. */
const FIX_HINTS: [string, string, number][] = [
  ["hot|warm|heat|overheat|loud|fan(?!s? (?:(?:are|is|still) )*spin)|gaming", "laptop-shuts-off-when-overheating", 18],
  ["unplug|unplugged|battery|charge|charger", "laptop-turns-off-immediately-unplugged", 18],
  ["blue screen|bsod|stop code|qr", "blue-screen-bsod-stop-code", 20],
  [SPILL, "liquid-spill-on-laptop-emergency", 26],
  [SWOLLEN, "swollen-laptop-battery-emergency", 28],
  ["clicks? off|psu|power supply|tower|wall", "desktop-turns-off-instantly-no-restart", 18],
  ["hdmi|displayport|no signal|motherboard|gpu port|fans? (?:(?:are|is|still) )*spin(?:ning)?", "pc-turns-on-no-display-signal", 14],
  ["no signal|motherboard|gpu port|fans? (?:(?:are|is|still) )*spin(?:ning)?", "pc-turns-on-no-display-signal", 8],
  ["hdmi|displayport|usb-c|external|second screen|dual monitor|tv|projector", "external-monitor-not-detected-usbc", 14],
  ["external|tv|backlight|flashlight", "laptop-black-screen-external-test", 12],
  ["flicker|60 ?hz|refresh rate", "screen-flickering-or-stuck-60hz", 18],
  ["stuck (?:at|on) 80%?|not charging|(?:won't|doesn't|not|stopped) charg(?:e|ing)|plugged in", "laptop-plugged-in-not-charging", 20],
  ["overnight|bag|sleep", "battery-drains-fast-overnight", 20],
  ["slower|(?:near|nearer|closer|close|next) (?:to )?(?:the |my )?router|other room|far from", "slow-internet-speed-fix", 14],
  ["dns|169\\.254|no internet", "wifi-connected-no-internet", 20],
  ["disconnect|dropping|drops", "wifi-keeps-disconnecting", 32],
  ["(?:added|adding|new|upgraded|installed|more) (?:my )?(?:ram|memory)|ram upgrade", "ram-upgrade-no-boot-or-wrong-speed", 26],
  ["bluetooth|headphone|earbud|airpod|muffled", "bluetooth-not-pairing-or-stuttering", 24],
  ["bitlocker|48.?digit|recovery key", "bitlocker-recovery-key-screen", 26],
  ["clock|date|year|cmos|cr2032", "cmos-clock-reset-settings-lost", 26],
];

function scoreFix(
  fix: CachedKnowledge["fixes"][number],
  queryLower: string,
  terms: string[],
  device: "desktop" | "laptop" | undefined,
  cluster: string | null = null,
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
    // Words the person typed count far more than related words added for them
    const weight = matchesTerm(queryLower, t) ? 1 : 0.25;
    if (fix.diagnostic_tags.some((tag) => matchesTerm(tag, t))) score += 5 * weight;
    if (matchesTerm(fix.title, t)) score += 4 * weight;
    if (matchesTerm(hay, t)) score += 2 * weight;
  }

  if (cluster && CLUSTER_CATEGORIES[cluster]) {
    if (CLUSTER_CATEGORIES[cluster].includes(fix.category)) {
      score += 8;
    } else if (cluster === "display" || cluster === "wifi" || cluster === "battery" || cluster === "bsod") {
      score -= 8;
    }
  }

  if (queryLower.includes("shut off") || queryLower.includes("shut down") || queryLower.includes("turns off")) {
    if (fix.slug === "laptop-randomly-shuts-off") score += 10;
    if (fix.slug === "laptop-shuts-off-when-overheating") score += 9;
    if (fix.slug === "laptop-turns-off-immediately-unplugged") score += 8;
    if (fix.slug === "desktop-turns-off-instantly-no-restart") score += 8;
    if (fix.slug === "blue-screen-bsod-stop-code") score += 6;
    if (fix.slug === "liquid-spill-on-laptop-emergency") score += 4;
  }
  for (const [words, slug, points] of FIX_HINTS) {
    if (fix.slug === slug && hasWord(queryLower, words)) score += points;
  }

  const match = symptomMatch(queryLower, fix);
  if (match >= 0.5) score += Math.round(match * 24);

  if (device && fix.device_type !== "both") {
    score += fix.device_type === device ? 5 : -4;
  }
  return score;
}

function countOf(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** Greetings and thanks, which would otherwise be searched for like a problem. */
function smallTalkReply(text: string): string | null {
  const t = text.toLowerCase().replace(/[^a-z' ]/g, "").trim();
  if (/^(?:hi+|hey+|hello+|yo|hiya|good (?:morning|afternoon|evening)|salam|hi there|hello there)$/.test(t)) {
    return "Hi! What can I help you with? Tell me about a problem with your computer, ask if it can run a game, or ask how something works.";
  }
  if (/^(?:thanks?|thank you|thx|ty|cheers|great|perfect|awesome|nice|cool)(?: (?:so much|a lot|very much|you|man|it works|it worked))*$|^(?:that|it) (?:worked|works|fixed it|helped)(?: thanks?| thank you)?$/.test(t)) {
    return "You're welcome! Come back any time something else comes up.";
  }
  if (/^(?:help|help me|can you help me|can you help|i need help|what can you do|who are you|what are you|what is this)$/.test(t)) {
    return "I'm the Learn It helper. I can:\n\n- **Fix problems:** describe what's wrong, like \"my laptop shut off\"\n- **Check games and apps:** \"can my laptop run Valorant?\"\n- **Find shortcuts:** \"how do I take a screenshot on Mac?\"\n- **Explain things:** \"what is RAM?\"";
  }
  return null;
}

type CommonAnswer = { asks: RegExp; not?: RegExp; reply: string; lesson?: string; link?: AiRecommendation };

/** Dangerous enough to answer before anything else, in every mode. */
const DANGER = /\b(?:smells?|smelling|odou?r)\b.*\bburn|\bburn(?:ing|t)?\b.*\b(?:smell|odou?r)|\bsmok(?:e|ing)\b.*\b(?:from|out|coming|laptop|pc|computer|charger|psu|battery)|\b(?:laptop|pc|computer|charger|psu|power supply|battery)\b.*\b(?:smok(?:e|ing)|sparks?|sparking|on fire|caught fire|electric shock)\b|\b(?:sparks?|sparking|electric shock)\b.*\b(?:laptop|pc|computer|charger|psu|power supply|battery|plug|cable)\b/;
/** "Is it safe to smoke near my PC?" is about cigarettes. */
const SMOKING_HABIT = /\b(?:safe|ok|okay|bad|can i|should i) (?:to |for me to )?smok|\bsmok(?:e|ing) (?:near|next to|around|beside)\b|\bcigarettes?\b/;

/** Everyday questions the search can't answer well because no page has them as its title. */
const COMMON_ANSWERS: CommonAnswer[] = [
  {
    asks: /\bhow (?:do|can|to|would|should)\b.*\b(?:build|assemble|put together)\b.*\b(?:pc|computer)\b|\bbuild(?:ing)? (?:a |my )(?:own |first )?(?:gaming )?(?:pc|computer)\b|\b(?:what|which) order\b.*\b(?:parts|components|build)\b/,
    not: /\$|\bcost|\bprice|\bhow much\b/,
    reply:
      "Here's the usual order:\n\n1. **Choose parts that fit together.** The PC Builder below checks that for you.\n2. **On a table, outside the case:** put the processor, memory and M.2 SSD on the motherboard, then the cooler.\n3. **Fit the motherboard** in the case.\n4. **Add the power supply** and connect its motherboard and processor cables.\n5. **Put the graphics card in last** and plug in its power cable.\n6. **Connect the monitor to the graphics card**, switch on, and install Windows from a USB drive.\n\nYou can practise the whole thing first in the Virtual PC Assembly game.",
    lesson: "final-mission-hardware-architect",
    link: { type: "hardware", title: "Virtual PC Assembly", subtitle: "Practise putting a PC together", href: "/explore?mode=assembly", badge: "Practice" },
  },
  {
    asks: /\b(?:(?:do|have|got|get) (?:i )?(?:have |got )?(?:a |an )?(?:virus|malware)|check (?:for|if).*\b(?:virus|malware)|(?:remove|clean|scan for|get rid of) (?:a |an |the |any )?(?:virus|viruses|malware)|(?:been|got|was i|am i) hacked)\b/,
    reply:
      "Signs to look for are pop-ups you didn't expect, new programs you didn't install, a browser that opens strange pages, or a computer that's suddenly slow.\n\n- **Windows:** open **Windows Security → Virus & threat protection** and run a **Quick scan**. If you're still worried, choose **Scan options → Full scan**.\n- **Mac:** its protection runs by itself. Remove apps you don't recognise and install the latest macOS update.\n\nIf you typed a password somewhere suspicious, change it from a different device and turn on two-step sign-in.",
    lesson: "malware-ransomware-and-antivirus",
  },
  {
    asks: /\b(?:call(?:ed|ing|er|s)?|phoned|rang)\b.*\b(?:microsoft|apple|windows|tech support|bank|virus)\b|\bpop-?up\b.*\b(?:call|number|microsoft)\b|\bis (?:this|it) a scam\b|\b(?:got|been|being) scammed\b/,
    reply:
      "That's almost certainly a **scam**. Microsoft and Apple don't phone people about viruses.\n\n- **Hang up**, and don't call back or use a number from a pop-up.\n- **Never** give them a code, a password, a payment or remote access.\n\n**If you already let them in:** disconnect from the internet, remove any program they had you install, run a full virus scan, and change your passwords from a different device. If you paid or shared bank details, call your bank now, using the number on your card.",
    lesson: "spotting-phishing-and-scams",
  },
  {
    asks: /\b(?:forgot|forgotten|lost|reset|can'?t remember)\b.*\b(?:windows|pc|computer|laptop|login)\b.*\b(?:password|pin)\b|\b(?:forgot|forgotten|lost|reset|can'?t remember)\b.*\b(?:password|pin)\b.*\b(?:windows|pc|computer|laptop)\b/,
    reply:
      "- **Forgot your PIN:** choose **I forgot my PIN** on the sign-in screen.\n- **Microsoft account:** on another device, go to account.microsoft.com and choose **Forgot password**. Then sign in with the new one.\n- **Local account:** type any password once. If you set up security questions, a **Reset password** link appears.\n\nIf none of these work, a repair shop may be able to help. They'll want proof that the computer is yours.",
    lesson: "passwords-passkeys-and-mfa",
  },
  {
    asks: /\b(?:how|best way|should i)\b.*\bback(?:ing)?[\s-]?up\b/,
    reply:
      "Keep **three copies** of anything you'd hate to lose, on **two kinds of storage**, with **one away from home** (the cloud counts).\n\n- **Windows:** search for **Windows Backup**, or use **File History** with an external drive.\n- **Mac:** plug in an external drive and turn on **Time Machine**.\n\nThen open one file from the backup, to make sure it really works.",
    lesson: "backups-and-cloud-sync",
  },
  {
    asks: /\bscreen\b.*\b(?:upside[\s-]?down|sideways|rotated|flipped)\b/,
    reply:
      "- **Windows:** open **Settings → System → Display** and set **Display orientation** to **Landscape**.\n- **Mac:** open **System Settings → Displays** and set **Rotation** to **Standard**.\n\nThe mouse moves the wrong way until it's fixed, so go slowly.",
    lesson: "settings-displays-and-audio",
  },
  {
    asks: /\b(?:ssd|hdd|hard (?:drive|disk))\b.*\b(?:vs|versus|or|and|better than)\b.*\b(?:ssd|hdd|hard (?:drive|disk))\b/,
    reply:
      "- **SSD:** no moving parts, so it's far faster and quieter. Best for Windows, apps and games.\n- **HDD (hard drive):** spinning discs, so it's slower and dislikes bumps, but you get more space for the money. Best for photos, videos and backups.\n\nIf your computer still starts from a hard drive, moving to an SSD is usually the biggest speed-up you can buy.",
    lesson: "how-storage-works",
  },
  {
    asks: /\b(?:best|good|cheap|recommend|which|what)\b.*\blaptops?\b.*\b(?:for|under|buy|get|school|student|work|college|university)\b|\b(?:recommend|buy|cheap) (?:a |me a )?(?:good )?laptop\b/,
    not: /\b(?:battery|charger|cooler|ram|ssd|bag|stand|app|game|desktop)\b/,
    reply:
      "I don't have laptops in my list, but here's what to look for:\n\n- **Processor:** Intel Core i5 or Core Ultra 5, AMD Ryzen 5, or newer.\n- **Memory:** 16 GB. In many thin laptops you can't add more later.\n- **Storage:** an SSD of at least 512 GB.\n- **Graphics:** built-in is fine for school and work. Only gaming or 3D work needs a separate graphics card.\n\nAlso check the battery life in a review, and that it has the ports you need.",
    lesson: "desktop-vs-laptop-architecture",
  },
  {
    asks: /\b(?:how|where)\b.*\b(?:save|find|open|see)\b.*\b(?:my |a |saved )builds?\b/,
    reply:
      "On the **Build** page, type a name under **Save to My Builds** and press **Save Build**. You'll find it again under **My Builds**.\n\nWithout an account, builds stay in this browser only. Sign in to keep them on all your devices.",
    link: { type: "pc-part", title: "My Builds", subtitle: "Your saved PCs", href: "/build?tool=my-builds", badge: "BUILD" },
  },
  {
    asks: /\b(?:what (?:is|are|does)|how (?:do|can) i (?:get|earn))\b.*\b(?:xp|badges?)\b/,
    not: /\bwindows\b/,
    reply:
      "**XP** are points for learning. You earn them by finishing lessons, passing the daily shortcut challenge and completing the hands-on games, and they raise your level. **Badges** mark bigger steps, like finishing a whole path.\n\nSign in to collect them. Your level and badges are on your **Profile** page.",
    link: { type: "lesson", title: "Your profile", subtitle: "Level, XP and badges", href: "/profile", badge: "Profile" },
  },
];

function commonAnswer(lower: string, kb: CachedKnowledge): { reply: string; recommendations: AiRecommendation[]; sources: OfficialSource[] } | null {
  const found = COMMON_ANSWERS.find((a) => a.asks.test(lower) && !a.not?.test(lower));
  if (!found) return null;
  const lesson = kb.lessons.find((l) => l.slug === found.lesson);
  const path = lesson && kb.paths.find((p) => p.id === lesson.path_id);
  const recommendations: AiRecommendation[] = found.link ? [found.link] : [];
  if (lesson && path) {
    recommendations.push({ type: "lesson", title: lesson.title, subtitle: lesson.learnerLead, href: `/learn/${path.slug}/${lesson.slug}`, badge: path.title });
  }
  return { reply: found.reply, recommendations, sources: lesson?.sources.slice(0, 1) ?? [] };
}

/** "How much RAM do I have?" and "which GPU is in my laptop?" */
function ownSpecsReply(lower: string): string | null {
  const names = "ram|memory|storage|space|cpu|processor|gpu|graphics card|specs|motherboard";
  const asks =
    new RegExp(`\\b(?:how much|what|which)\\b.*\\b(?:${names})\\b.*\\b(?:do i have|have i got|is in my|does my (?:pc|computer|laptop|desktop|mac|macbook) have)\\b`).test(lower) ||
    new RegExp(`\\b(?:check|see|find|find out) (?:what |which |how much )?(?:my |the )?(?:(?:pc|computer|laptop)(?:'s)? )?(?:${names})\\b(?!.*\\b(?:temp|temps|temperature|health|errors?)\\b)`).test(lower);
  if (!asks) return null;
  return "Here's how to see what's in your computer:\n\n- **Windows:** press **Ctrl + Shift + Esc**, then open **Performance**. It lists your processor, memory, drives and graphics card.\n- **Mac:** open the Apple menu, then **About This Mac**. For storage, look in **System Settings → General → Storage**.\n- **Linux (Ubuntu):** open **Settings → System → About**.\n\nTell me what you find and I can check whether a game or app will run on it.";
}

/** Devices the guides don't cover: say so instead of offering the nearest laptop guide. */
function notCoveredReply(lower: string): string | null {
  if (/\b(?:pc|computer|laptop|desktop|macbook|windows|bluetooth|usb|file|transfer|connect)\b/.test(lower)) return null;
  if (/\bprinters?\b/.test(lower)) {
    return "I don't have a printer guide yet, but these fix most printer problems:\n\n1. Turn the printer off, wait 30 seconds and turn it back on.\n2. Check for paper, ink and jams, and that it's on the same Wi-Fi as your computer.\n3. On your computer, open the printer list, clear any stuck jobs and make sure the right printer is chosen.\n\nIf it still won't print, remove the printer from the list, add it again, or check the maker's support page.";
  }
  if (/\b(?:phone|iphone|android|tablet|ipad|smartwatch)\b/.test(lower)) {
    return "I only have guides for computers, so I can't walk you through phones and tablets. The maker's support page is the best place for that. If a **laptop or desktop** is giving you trouble, tell me what it's doing!";
  }
  return null;
}

async function handleFixDiagnostic(
  req: AiChatRequest,
  kb: CachedKnowledge,
): Promise<AiChatResponse> {
  const { normalized: lower } = normalizeQuery(req.message.trim());
  const prev = req.diagnosticState;
  const askingNextCause = /didn'?t fix it|next likely cause|show next|another cause|not that one/.test(lower);
  const excluded = new Set(prev?.excludedSlugs ?? []);
  if (askingNextCause && prev?.resolvedSlug) {
    excluded.add(prev.resolvedSlug);
  }

  const deviceRaw = detectDevice(lower) ?? prev?.deviceType;
  const device: "desktop" | "laptop" | undefined = deviceRaw === "both" ? undefined : deviceRaw;
  const detectedCluster = detectCluster(lower);
  const cluster = detectedCluster ?? prev?.symptomCluster ?? "general";
  const terms = expandTerms(lower);
  const turnCount = (prev?.turnCount ?? 0) + 1;

  let ranked = kb.fixes
    .filter((fix) => !excluded.has(fix.slug))
    .map((fix) => ({ fix, score: scoreFix(fix, lower, terms, device, cluster === "general" ? null : cluster) }));

  // Preserve candidates from previous turn when narrowing on follow-up clues or cycling next cause.
  if (prev?.candidateSlugs?.length && turnCount > 1) {
    // Earlier favourites keep a lead, best first, so a vague new detail doesn't reshuffle them
    const lead = new Map(prev.candidateSlugs.map((slug, i, all) => [slug, (all.length - i) * 4]));
    ranked = ranked.map((item) => ({
      fix: item.fix,
      score: item.score + (lead.has(item.fix.slug) ? (askingNextCause ? 10 : 4 + lead.get(item.fix.slug)!) : 0),
    }));
  }

  ranked = ranked.filter((item) => item.score > 0).sort((a, b) => b.score - a.score);

  // "That didn't fix it" carries no new symptom, so work through the causes already found, in order
  if (askingNextCause && (prev?.candidateSlugs?.length || excluded.size > 0)) {
    const left = (prev?.candidateSlugs ?? []).filter((slug) => !excluded.has(slug));
    ranked = left.flatMap((slug, i) => {
      const fix = kb.fixes.find((f) => f.slug === slug);
      return fix && (!device || fix.device_type === "both" || fix.device_type === device) ? [{ fix, score: 100 - i }] : [];
    });
    if (ranked.length === 0) {
      return {
        reply:
          "Those are all the likely causes I know for this problem. The next step is to **write down what you tried** and have a technician look at it: the guided check below makes a report you can hand over.\n\nIf you've noticed something else, like a sound, a light or an error message, tell me and I'll look again.",
        recommendations: [
          {
            type: "fix",
            title: "Guided check with a report for a technician",
            subtitle: "Step by step, with safety checks",
            href: "/build?tool=troubleshoot",
            badge: "Guided check",
          },
        ],
        sources: [],
        followUpChips: ["Start a new problem"],
        diagnosticState: { deviceType: device, symptomCluster: cluster, candidateSlugs: [], excludedSlugs: Array.from(excluded), turnCount },
        highlightFixSlugs: [],
        resolved: false,
      };
    }
  }

  const topScore = ranked[0]?.score ?? 0;
  const threshold = Math.max(6, Math.floor(topScore * 0.45));
  const cap = cluster === "shutdown" ? 5 : 4;
  const relevant = ranked.filter((item) => item.score >= threshold);
  const topMatches = (relevant.length > 0 ? relevant : ranked).slice(0, cap).map((r) => r.fix);

  if (topMatches.length === 0) {
    const web = await searchExternalWeb(req.message);
    if (web) {
      return {
        reply: `**${web.title}**\n\n${web.summary}\n\nShare whether this is a **desktop or laptop** and any **error code** shown, and I'll narrow down the exact fix.`,
        recommendations: web.relatedLinks.map((link) => ({
          type: "external",
          external: true,
          title: link.title,
          subtitle: link.subtitle,
          href: link.url,
          badge: link.publisher,
          sourceUrl: link.url,
        })),
        sources: [{ title: web.title, publisher: web.publisher, url: web.url }],
        followUpChips: [
          "Display / HDMI or monitor issue",
          "PC or laptop shuts off / won't turn on",
          "Blue screen or Windows error code",
          "Start a new problem",
        ],
        diagnosticState: { deviceType: device, symptomCluster: "general", candidateSlugs: [], excludedSlugs: [], turnCount },
        highlightFixSlugs: [],
        resolved: false,
      };
    }

    return {
      reply:
        "I want to make sure we pick the right fix! Tell me two quick details: **(1) Desktop PC or Laptop?** and **(2) What happens** (display/HDMI, power/shutoff, slow, Wi-Fi, battery, sound, or exact error code)?",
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
        "Display / HDMI or monitor issue",
        "PC or laptop shuts off / won't turn on",
        "Wi-Fi, Bluetooth, or USB not working",
        "Slow performance, crash, or blue screen",
      ],
      diagnosticState: { deviceType: device, symptomCluster: "general", candidateSlugs: [], excludedSlugs: [], turnCount },
      highlightFixSlugs: [],
      resolved: false,
    };
  }

  const top = topMatches[0];
  const secondScore = ranked[1]?.score ?? 0;
  const clearlyNarrowed =
    askingNextCause ||
    (cluster === "overheat" && topMatches.length === 1) ||
    (turnCount >= 2 && (topScore >= 18 || topScore - secondScore >= 6 || topMatches.length === 1));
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
    const leadLine = askingNextCause
      ? `Okay, let's try the next most likely cause: **${top.title}** (Difficulty **${top.difficulty_level}/5 · ${top.difficulty_label}**, ~${top.estimated_minutes} min).`
      : emergency
        ? `Stop immediately — this sounds like **${top.title}** (Difficulty ${top.difficulty_level}/5 — ${top.difficulty_label}).`
        : `From what you've told me, the most likely match is **${top.title}** (Difficulty **${top.difficulty_level}/5 · ${top.difficulty_label}**, ~${top.estimated_minutes} min).`;
    const reply = `${leadLine}${toolsLine}${safetyLine}\n\nClick **"${top.title}"** below to walk through the checklist step by step — or tell me if a different symptom shows up and we'll keep narrowing it down!`;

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
        excludedSlugs: Array.from(excluded),
        turnCount,
        resolvedSlug: top.slug,
      },
      highlightFixSlugs: topMatches.map((m) => m.slug),
      resolved: true,
    };
  }

  // Ask targeted narrowing question based on cluster!
  let reply = `I found **${countOf(topMatches.length, "related troubleshooting topic")}** for this below, so you can start reading right away.\n\nTo pinpoint the exact fix, tell me which area matches best:`;
  let chips: string[] = [
    "Display / HDMI or monitor issue",
    "PC or laptop shuts off / won't turn on",
    "Wi-Fi, Bluetooth, or USB not working",
    "Slow performance, crash, or blue screen",
  ];

  if (cluster === "shutdown") {
    reply = `There ${topMatches.length === 1 ? "is" : "are"} **${countOf(topMatches.length, "common reason")}** a ${device ?? "computer"} shuts off — shown below.\n\nLet's narrow it down: **what do you notice right before it shuts off?**`;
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
    reply = `Looks like an **HDMI / display connection** issue — I pulled up the **${countOf(topMatches.length, "most relevant display guide")}** below.\n\nTo pinpoint the exact fix: **what are you plugging the cable into, and what shows on the screen?**`;
    chips = [
      "Desktop PC — monitor says No Signal on HDMI",
      "Laptop — external HDMI / USB-C monitor isn't detected",
      "Screen flickers or stuck at low refresh rate",
      "Laptop built-in screen stays black with power on",
    ];
  } else if (cluster === "wifi") {
    reply = `Found **${countOf(topMatches.length, "networking guide")}**. Which symptom matches yours best?`;
    chips = [
      "Wi-Fi says Connected, no internet",
      "Wi-Fi keeps disconnecting after sleep",
      "Internet is way slower than my plan",
      "Bluetooth headphones won't pair / stutter",
    ];
  } else if (cluster === "battery") {
    reply = `Found **${countOf(topMatches.length, "battery & charging guide")}**. Which one sounds like your laptop?`;
    chips = [
      "Says Plugged in, not charging (or stuck at 80%)",
      "Dies immediately when unplugged",
      "Battery drains fast overnight in bag",
      "Bottom cover or trackpad is bulging!",
    ];
  } else if (cluster === "peripheral") {
    reply = `Found **${countOf(topMatches.length, "audio, keyboard & USB guide")}**. Which device isn't behaving properly?`;
    chips = [
      "No sound or microphone isn't working",
      "Laptop keyboard or trackpad stopped working",
      "USB port isn't recognizing devices",
      "Bluetooth headphones won't pair / stutter",
    ];
  } else if (cluster === "performance") {
    reply = `Found **${countOf(topMatches.length, "performance & storage guide")}**. Which symptom fits best?`;
    chips = [
      "Computer feels very slow or keeps freezing",
      "Storage drive is almost completely full",
      "Drive warnings or clicking noises",
      "Installed a new SSD and it doesn't show up",
    ];
  } else if (cluster === "no-power") {
    reply = `Found **${countOf(topMatches.length, "power & startup guide")}**. Are there any lights or fan sounds when you press the power button?`;
    chips = [
      "Desktop PC shows zero lights or fan spin",
      "Fans spin, but monitor says No Signal",
      "Laptop keyboard lights up, screen stays black",
      "Laptop dies immediately when unplugged",
    ];
  } else if (cluster === "bsod") {
    reply = `Found **${countOf(topMatches.length, "boot & Windows error guide")}**. What message appears on screen?`;
    chips = [
      "Blue screen (BSOD) with a stop code",
      "Stuck in boot loop or No Bootable Device",
      "Asking for a BitLocker 48-digit recovery key",
      "Windows Update stuck or keeps failing",
    ];
  } else if (cluster === "hardware") {
    reply = `Found **${countOf(topMatches.length, "memory & motherboard guide")}**. What changed right before this started?`;
    chips = [
      "Upgraded RAM — won't boot or wrong speed",
      "Clock and BIOS settings keep resetting",
      "PC turns on (fans spin) with No Signal",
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
      excludedSlugs: Array.from(excluded),
      turnCount,
    },
    highlightFixSlugs: topMatches.map((m) => m.slug),
    resolved: false,
  };
}

const GENERIC_CONTEXT_WORDS = new Set([
  "laptop", "desktop", "computer", "pc", "windows", "mac", "macos", "macbook", "linux",
  "game", "games", "gaming", "run", "play", "playing", "app", "software", "program",
  "spec", "specs", "system", "requirements", "requirement", "minimum", "recommended",
  "fps", "check", "device", "machine", "hardware", "video", "edit", "editing", "good",
  "enough", "well", "smooth", "smoothly", "handle", "support", "supported", "new",
  "my", "your", "this", "that", "version", "compare", "explain", "define", "meaning",
  "mean", "difference", "between", "versus", "vs", "better", "best", "info", "details",
  "able", "really", "actually", "please", "find", "look", "search",
]);

function extractCanRunTarget(raw: string, hasActiveSpecCheck: boolean): string | null {
  // "What are the Valorant requirements?" asks about Valorant
  const trimmed = raw.trim().replace(/^what(?:'s|\s+is|\s+are)\s+(?:the\s+)?(?=.*\b(?:requirements?|specs?)\b)/i, "");
  const cleanTitle = (segment: string) =>
    segment
      .replace(/[?!.,;:]+$/g, "")
      .replace(/\s+(?:on|with|for)\s+(?:my\s+)?(?:laptop|pc|desktop|computer|macbook|mac|windows|linux|rtx|gtx|rx|intel|amd|ryzen|i[3579]|core|m[1-4]|\d+\s*gb).*$/i, "")
      .replace(/\s+(?:well|smoothly|properly|at\s+\d+\s*(?:fps|p)|1080p|1440p|4k|high|ultra|low|medium|settings).*$/i, "")
      .replace(/\s+(?:(?:pc|system|minimum|recommended|hardware|game)\s+)*(?:requirements?|specs?)$/i, "")
      .replace(/^["'“”]+|["'“”]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();

  if (hasActiveSpecCheck) {
    const follow = trimmed.match(/^(?:what|how)\s+about\s+(.+?)\??$/i) ?? trimmed.match(/^(?:check|try)\s+(.+?)\??$/i);
    if (follow) {
      const candidate = cleanTitle(follow[1]);
      if (candidate.length >= 2 && !hasHardwareSpecs(candidate) && !/^(another|a different|other)\s+(game|app)/i.test(candidate)) {
        return candidate;
      }
    }
  }

  const patterns = [
    /\b(?:can|could|will|does|would|should)\s+(?:my\s+)?(?:pc|laptop|desktop|computer|mac|macbook|system|rig|notebook|machine|i|it|this)\s+(?:actually\s+)?(?:run|play|handle|support|edit\s+(?:with|in))\s+(.+)/i,
    /\b(?:system|pc|hardware|minimum|recommended)\s+requirements?\s+(?:for|of)\s+(.+)/i,
    /\b(?:specs?|requirements?)\s+(?:needed\s+)?(?:for|to\s+(?:run|play))\s+(.+)/i,
    /^(.+?)\s+(?:(?:pc|system|minimum|recommended|hardware|game)\s+)*(?:requirements?|specs?)\??$/i,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m?.[1]) {
      const candidate = cleanTitle(m[1]);
      if (
        candidate.length >= 2 &&
        !/^(?:a|any|all|heavy|modern|most|my|your|the|this|that)?\s*(?:games?|apps?|programs?|software|it|this|that|my|your|laptop|pc|desktop|computer|system|hardware|minimum|recommended|pc\s+system)$/i.test(
          candidate,
        )
      ) {
        return candidate;
      }
    }
  }
  return null;
}

function isTroubleshootIntent(lower: string, fixCluster: string | null, fixes: CachedKnowledge["fixes"]): boolean {
  // Someone asking to learn, compare or buy isn't reporting a fault
  const isQuestion =
    /^(?:what|which|who|explain|compare|define|tell me about|teach|show me|how (?:much|many|does|do i (?:choose|pick|take))|should|best|is it worth)\b/.test(lower) ||
    /\b(?:shortcut|hotkey|screenshot|lesson|course|learn about|difference|versus|vs|price|cost|buy|recommend\w*)\b/.test(lower);
  // "How do I upgrade my RAM" is a task; "how do I get my sound back" is a fault
  const isTask =
    /^how (?:do|can|to|would|should)\b/.test(lower) &&
    !/\b(?:fix|stop|solve|repair|recover|restore|get rid|back|again|work|won'?t|not|can'?t)\b/.test(lower);
  if (isTask) return false;
  if (!isQuestion) {
    if (fixes.some((fix) => symptomMatch(lower, fix) >= 0.6)) return true;
    if (fixCluster && lower.split(/\s+/).length >= 3 && !hasHardwareSpecs(lower)) return true;
  }
  if (
    /\b(error\s*(?:0x[0-9a-f]+|\d{3,5}|code)|van\s*\d+|bsod|blue\s*screen|crash|crashes|crashing|shut\s*off|shut\s*down|turns?\s*off|(?:won'?t|not|doesn'?t)\s*(?:turn on|boot\w*|start|charge|connect|pair|open)|doesn'?t\s*work|not\s*working|no\s*signal|black\s*screen|blank\s*screen|no\s*sound|no\s*internet|overheat\w*|flicker\w*|freez\w*|slow|laggy|spill\w*|swollen|bulg\w*|broken|fix\b|troubleshoot|diagnose|hdmi|displayport|bitlocker|boot\s*loop)\b/i.test(
      lower,
    )
  ) {
    return true;
  }
  return Boolean(fixCluster && /my |help |issue|problem|error|dead|stuck|keeps? \w+ing/.test(lower));
}

function formatTierLines(tier: { os?: string; cpu?: string; ramGb?: number; gpu?: string; storage?: string; rawLines: string[] }): string {
  const parts: string[] = [];
  if (tier.cpu) parts.push(`CPU: ${tier.cpu}`);
  if (tier.gpu) parts.push(`GPU: ${tier.gpu}`);
  if (tier.ramGb) parts.push(`RAM: ${tier.ramGb} GB`);
  if (tier.storage) parts.push(`Storage: ${tier.storage}`);
  return parts.length > 0 ? parts.join(" · ") : tier.rawLines.slice(0, 4).join(" · ");
}

function buildSpecPromptResponse(profile: ExternalSpecProfile): AiChatResponse {
  const minLine = formatTierLines(profile.minimum);
  const recLine = profile.recommended ? formatTierLines(profile.recommended) : null;
  const platNote =
    !profile.platforms.mac && !profile.platforms.linux
      ? "Windows only natively"
      : [
          profile.platforms.windows ? "Windows" : null,
          profile.platforms.mac ? "macOS" : null,
          profile.platforms.linux ? "Linux" : null,
        ]
          .filter(Boolean)
          .join(", ");

  const specBullets = [
    `- **Minimum:** ${minLine}`,
    recLine ? `- **Recommended:** ${recLine}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const reply = [
    `**${profile.name}** — Official PC Requirements (${platNote})`,
    specBullets,
    `Share your **CPU, GPU, and RAM** (or click a preset below) and I'll tell you how well your device can run it.`,
    `*Quick check: Windows → Task Manager → Performance · Mac → Apple menu → About This Mac.*`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return {
    reply,
    recommendations: [
      {
        type: "external",
        external: true,
        title: `${profile.name} — Official System Requirements`,
        subtitle: `${profile.sourceName} · Click to view full store/spec details`,
        href: profile.officialUrl,
        badge: profile.sourceName.includes("Steam") ? "Steam Store" : "Official Specs",
        sourceUrl: profile.officialUrl,
      },
    ],
    sources: [{ title: `${profile.name} Specs`, publisher: profile.sourceName, url: profile.officialUrl }],
    followUpChips: [
      "RTX 4060, i7, 16GB RAM",
      "RTX 3050 laptop, i5, 16GB RAM",
      "GTX 1650, i5, 8GB RAM",
      "Intel UHD integrated graphics, 8GB RAM",
      "MacBook (Apple M2, 8GB RAM)",
    ],
    diagnosticState: {
      specCheck: profile,
      candidateSlugs: [],
      turnCount: 1,
    },
    highlightFixSlugs: [],
    resolved: false,
  };
}

function buildSpecVerdictResponse(
  profile: ExternalSpecProfile,
  userSpecs: UserHardwareSpecs,
  turnCount: number,
): AiChatResponse {
  const result = evaluateCanRun(userSpecs, profile);
  const bullets = result.details.map((d) => `• ${d}`).join("\n");
  const tipsText = result.tips.length > 0 ? `\n\n**Tips:** ${result.tips.join(" ")}` : "";
  const reply = `${result.headline}\n\n${bullets}${tipsText}`;

  const recs: AiRecommendation[] = [
    {
      type: "external",
      external: true,
      title: `${profile.name} — Official Specs`,
      subtitle: `${profile.sourceName} · Verify patches & resolution targets`,
      href: profile.officialUrl,
      badge: profile.sourceName.includes("Steam") ? "Steam Store" : "Official Specs",
      sourceUrl: profile.officialUrl,
    },
  ];
  if (result.verdict === "below") {
    recs.push({
      type: "pc-part",
      title: "Plan an Upgrade in PC Builder",
      subtitle: "Use Quick Build by Budget to match a compatible CPU & GPU.",
      href: "/build",
      badge: "PC Builder",
    });
  }

  return {
    reply,
    recommendations: recs,
    sources: [{ title: `${profile.name} Specs`, publisher: profile.sourceName, url: profile.officialUrl }],
    followUpChips: [
      "What about Cyberpunk 2077?",
      "What about Elden Ring?",
      "What about Valorant?",
      "Reset specs",
    ],
    diagnosticState: {
      specCheck: profile,
      userSpecs,
      candidateSlugs: [],
      turnCount,
    },
    highlightFixSlugs: [],
    resolved: result.verdict !== "partial",
  };
}

function buildWebAnswerResponse(
  query: string,
  web: NonNullable<Awaited<ReturnType<typeof searchExternalWeb>>>,
  followUpChips: string[] = ["Can my laptop run God of War?", "My laptop shut off", "Screenshot shortcut on Mac"],
): AiChatResponse {
  return {
    reply: `**${web.title}**\n\n${web.summary}`,
    recommendations: web.relatedLinks.map((link) => ({
      type: "external",
      external: true,
      title: link.title,
      subtitle: link.subtitle,
      href: link.url,
      badge: link.publisher,
      sourceUrl: link.url,
    })),
    sources: [{ title: web.title, publisher: web.publisher, url: web.url }],
    followUpChips,
    diagnosticState: { candidateSlugs: [], turnCount: 1 },
    highlightFixSlugs: [],
    resolved: true,
  };
}

function searchInternalCatalog(
  kb: CachedKnowledge,
  query: string,
  category: string,
): SiteSearchItem[] {
  const { normalized: lower } = normalizeQuery(query);
  const terms = expandTerms(lower);
  const specificTerms = terms.filter((t) => !GENERIC_CONTEXT_WORDS.has(t));
  const useTerms = specificTerms.length > 0 ? specificTerms : terms;
  const cluster = detectCluster(lower);
  const device = detectDevice(lower);
  const pathById = new Map(kb.paths.map((p) => [p.id, p]));
  const items: { score: number; item: SiteSearchItem }[] = [];

  if (category === "all" || category === "fix") {
    for (const f of kb.fixes) {
      const score = scoreFix(f, lower, useTerms, device, cluster);
      if (score >= 5) {
        items.push({
          score: score + (category === "fix" ? 6 : 0),
          item: {
            type: "fix",
            title: f.title,
            href: `/fix?guide=${f.slug}`,
            slug: f.slug,
            badge: "Fix Guide",
            summary: `Difficulty ${f.difficulty_level}/5 · ${f.estimated_minutes} min · ${f.summary}`,
            sourceUrl: f.sources[0]?.url,
          },
        });
      }
    }
  }

  if (category === "all" || category === "lesson") {
    for (const l of kb.lessons) {
      const primary = `${l.title} ${l.summary ?? ""}`;
      if (!useTerms.some((t) => matchesTerm(primary, t))) continue;
      let score = 0;
      for (const t of useTerms) {
        if (matchesTerm(l.title, t)) score += 6;
        else if (matchesTerm(`${primary} ${l.learnerLead}`, t)) score += 2;
      }
      const p = pathById.get(l.path_id);
      if (p && score >= 4) {
        items.push({
          score,
          item: {
            type: "lesson",
            title: l.title,
            href: `/learn/${p.slug}/${l.slug}`,
            badge: p.title,
            summary: l.learnerLead,
            sourceUrl: l.sources[0]?.url,
          },
        });
      }
    }
  }

  if (category === "all" || category === "shortcut") {
    for (const s of kb.shortcuts) {
      const hay = `${s.action} ${s.category} ${s.description} ${s.keys.join(" ")}`.toLowerCase();
      let score = 0;
      for (const t of useTerms) {
        if (matchesTerm(s.action, t)) score += 5;
        else if (matchesTerm(hay, t)) score += 2;
      }
      if (score >= 5) {
        items.push({
          score,
          item: {
            type: "shortcut",
            title: `${s.keys.join(" + ")} — ${s.action}`,
            href: "/shortcuts",
            badge: s.os === "macos" ? "macOS" : s.os === "linux" ? "Linux" : "Windows",
            summary: s.description,
            sourceUrl: s.source_url,
          },
        });
      }
    }
  }

  if (category === "all" || category === "pc-part") {
    for (const p of kb.parts) {
      const primary = `${p.brand} ${p.model}`;
      if (!useTerms.some((t) => matchesTerm(primary, t))) continue;
      let score = 0;
      for (const t of useTerms) {
        if (matchesTerm(p.model, t)) score += 6;
        else if (matchesTerm(p.brand, t)) score += 4;
      }
      if (score >= 5) {
        items.push({
          score,
          item: {
            type: "pc-part",
            title: `${p.brand} ${p.model}`,
            href: "/build",
            badge: p.category.toUpperCase(),
            summary: `${p.summary} ${partPriceText(p)}`,
            sourceUrl: p.official_url,
          },
        });
      }
    }
  }

  if (category === "all" || category === "hardware") {
    for (const h of kb.hardware) {
      const primary = `${h.name} ${h.short_name}`;
      if (!useTerms.some((t) => matchesTerm(primary, t))) continue;
      let score = 0;
      for (const t of useTerms) {
        if (h.short_name.toLowerCase() === t) score += 8;
        if (matchesTerm(h.name, t)) score += 5;
      }
      if (score >= 5) {
        items.push({
          score,
          item: {
            type: "hardware",
            title: h.name,
            href: "/explore",
            badge: "3D/2D Explorer",
            summary: h.summary,
            sourceUrl: h.sources[0]?.url,
          },
        });
      }
    }
  }

  return items
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.item);
}

function formatSavedSpecsSummary(specs: UserHardwareSpecs): string {
  const parts: string[] = [];
  if (specs.isAppleSilicon && specs.appleChip) parts.push(`**Chip:** Apple ${specs.appleChip}`);
  else {
    if (specs.cpuLabel) parts.push(`**CPU:** ${specs.cpuLabel}`);
    if (specs.gpuLabel) parts.push(`**GPU:** ${specs.gpuLabel}`);
  }
  if (specs.ramGb) parts.push(`**RAM:** ${specs.ramGb} GB`);
  return parts.join(" · ");
}

/** `allowPaidAi` runs only when a paid model is about to be called, so free answers cost no allowance. */
export async function runLearnItAi(
  req: AiChatRequest,
  allowPaidAi: () => Promise<boolean>,
): Promise<AiChatResponse> {
  const kb = await getKnowledge();
  const mode = req.mode;
  const text = req.message.trim();
  const prev = req.diagnosticState;
  const { normalized } = normalizeQuery(text);
  const lower = mode === "fix" || prev?.specCheck ? normalized : readInContext(normalized, req.history ?? []);

  if (DANGER.test(normalized) && !SMOKING_HABIT.test(normalized)) {
    return {
      reply:
        "**Stop using it now. If there's smoke or fire, leave the room and call the emergency services.**\n\nIf there isn't:\n\n1. **Unplug it at the wall**, then hold the power button for about 10 seconds to switch it off.\n2. **Don't charge it or switch it back on**, even if it seems fine.\n3. Keep it away from anything that can burn. **Don't touch it if it's very hot or swollen.**\n\nThen have a repair technician look at it. Don't open the power supply or battery yourself.",
      recommendations: [
        { type: "fix", title: "Guided check with a report for a technician", subtitle: "Step by step, with safety checks", href: "/build?tool=troubleshoot", badge: "Guided check" },
      ],
      sources: [],
      followUpChips: ["My laptop battery is swollen", "My PC won't turn on"],
      diagnosticState: { candidateSlugs: [], turnCount: 0 },
      highlightFixSlugs: [],
      resolved: false,
      provider: "fallback",
    };
  }

  if (isOpenAiConfigured() && (await allowPaidAi())) {
    const agentResult = await runOpenAiAgent({
      message: text,
      history: req.history ?? [],
      mode,
      searchSite: (query, category) => searchInternalCatalog(kb, query, category),
      lookupSpecs: lookupExternalRequirements,
      searchWeb: searchExternalWeb,
    });
    if (agentResult) {
      return agentResult;
    }
  }

  const smallTalk = smallTalkReply(text) ?? ownSpecsReply(normalized) ?? notCoveredReply(normalized);
  if (smallTalk) {
    return {
      reply: smallTalk,
      recommendations: [],
      sources: [],
      followUpChips: mode === "fix"
        ? ["My laptop shut off", "Wi-Fi says Connected, no internet", "Computer feels very slow or keeps freezing"]
        : ["My laptop shut off", "Can my laptop run Valorant?", "Screenshot shortcut on Mac"],
      diagnosticState: prev ?? { candidateSlugs: [], turnCount: 0 },
      highlightFixSlugs: [],
      resolved: false,
      provider: "fallback",
    };
  }

  const common = prev?.specCheck ? null : commonAnswer(normalized, kb);
  if (common) {
    return {
      ...common,
      followUpChips: ["What is RAM?", "My laptop shut off", "Can my laptop run Valorant?"],
      diagnosticState: { candidateSlugs: [], turnCount: 0 },
      highlightFixSlugs: [],
      resolved: false,
      provider: "fallback",
    };
  }

  if (mode === "fix") {
    const fixRes = await handleFixDiagnostic(req, kb);
    return { ...fixRes, provider: "fallback" };
  }

  if (/^reset\s*specs$/i.test(text)) {
    return {
      reply: "Cleared your saved specs! Ask **\"Can my laptop run <game or app>?\"** and I'll look up its live requirements and check your setup fresh.",
      recommendations: [],
      sources: [],
      followUpChips: ["Can my laptop run God of War?", "Can my PC run Blender?", "Can my laptop run Valorant?"],
      diagnosticState: { candidateSlugs: [], turnCount: 0 },
      highlightFixSlugs: [],
      resolved: false,
      provider: "fallback",
    };
  }

  const fixCluster = detectCluster(lower);
  const hasActiveSpecCheck = Boolean(prev?.specCheck);
  const canRunTarget = extractCanRunTarget(text, hasActiveSpecCheck);

  // A. Active spec-check follow-up (merge specs across multiple turns before giving verdict)
  if (hasActiveSpecCheck && prev?.specCheck && !canRunTarget && !isTroubleshootIntent(lower, fixCluster, kb.fixes) && hasHardwareSpecs(text)) {
    const mergedSpecs = mergeUserSpecs(prev.userSpecs, parseUserHardwareSpecs(text));
    const hasGpuOrMac = Boolean(mergedSpecs.gpuLabel || mergedSpecs.isAppleSilicon || mergedSpecs.os === "macos");
    if (!hasGpuOrMac) {
      const missing: string[] = [];
      if (!mergedSpecs.cpuLabel) missing.push("CPU");
      missing.push("GPU");
      if (!mergedSpecs.ramGb) missing.push("RAM");
      const summary = formatSavedSpecsSummary(mergedSpecs);
      return {
        reply: `Got it — saved so far: ${summary}.\n\nShare your **${missing.join(" and ")}** and I'll tell you if your device can run **${prev.specCheck.name}**.${missing.includes("GPU") ? " No separate graphics card? Just say \"no graphics card\"." : ""}`,
        recommendations: [],
        sources: [],
        followUpChips: [
          "RTX 4060 laptop, 16GB RAM",
          "RTX 3050 laptop, 16GB RAM",
          "RX 6600M, 16GB RAM",
          "Intel UHD integrated graphics, 8GB RAM",
        ],
        diagnosticState: {
          specCheck: prev.specCheck,
          userSpecs: mergedSpecs,
          candidateSlugs: [],
          turnCount: (prev.turnCount ?? 1) + 1,
        },
        highlightFixSlugs: [],
        resolved: false,
        provider: "fallback",
      };
    }
    return {
      ...buildSpecVerdictResponse(prev.specCheck, mergedSpecs, (prev.turnCount ?? 1) + 1),
      provider: "fallback",
    };
  }

  // B. New or follow-up "Can my laptop/PC run <game or app>?"
  if (canRunTarget) {
    const profile = await lookupExternalRequirements(canRunTarget);
    if (profile) {
      const mergedSpecs = hasHardwareSpecs(text)
        ? mergeUserSpecs(prev?.userSpecs, parseUserHardwareSpecs(text))
        : prev?.userSpecs;
      const hasGpuOrMac = Boolean(mergedSpecs && (mergedSpecs.gpuLabel || mergedSpecs.isAppleSilicon || mergedSpecs.os === "macos"));
      if (mergedSpecs && hasGpuOrMac) {
        return {
          ...buildSpecVerdictResponse(profile, mergedSpecs, (prev?.turnCount ?? 0) + 1),
          provider: "fallback",
        };
      }
      const promptRes = buildSpecPromptResponse(profile);
      if (mergedSpecs && (mergedSpecs.cpuLabel || mergedSpecs.ramGb)) {
        const savedLine = formatSavedSpecsSummary(mergedSpecs);
        return {
          ...promptRes,
          reply: `${promptRes.reply}\n\n*Already saved: ${savedLine} — just add your **GPU**${!mergedSpecs.ramGb ? " and **RAM**" : ""} to check!*`,
          diagnosticState: {
            ...promptRes.diagnosticState,
            userSpecs: mergedSpecs,
          },
          provider: "fallback",
        };
      }
      return { ...promptRes, provider: "fallback" };
    }
    return {
      reply: `I couldn't find official PC requirements for **${canRunTarget}** — double-check the exact game or app title, or share your **CPU, GPU, and RAM** along with the title so I can help estimate performance.`,
      recommendations: [],
      sources: [],
      followUpChips: [
        "Can my laptop run Call of Duty: Modern Warfare?",
        "Can my laptop run God of War?",
        "Can my laptop run Valorant?",
        "Can my PC run Blender?",
      ],
      diagnosticState: {
        userSpecs: prev?.userSpecs,
        candidateSlugs: [],
        turnCount: 1,
      },
      highlightFixSlugs: [],
      resolved: false,
      provider: "fallback",
    };
  }

  // C. Troubleshooting / Fix routing (in global mode too!)
  if (isTroubleshootIntent(lower, fixCluster, kb.fixes)) {
    return handleFixDiagnostic({ ...req, mode: "fix" }, kb);
  }
  if (prev?.symptomCluster && prev.symptomCluster !== "general" && (fixCluster || !/shortcut|hotkey|explain|^(?:who|which|what(?:'s| is| are| does)|how (?:much|many)|should i|is it|difference)\b/i.test(lower))) {
    return handleFixDiagnostic({ ...req, mode: "fix" }, kb);
  }

  // C.5 Standalone hardware specs (no game named yet)
  const isQuestionLike = /^(?:what|how|why|explain|compare|difference|which|best|should i|upgrade|tell me about|who)\b/i.test(lower);
  const hasShortcutWord = /\b(shortcut|hotkey|screenshot|lock screen|force quit|spotlight)\b/i.test(lower);
  if (!isQuestionLike && !hasShortcutWord && hasHardwareSpecs(text)) {
    const parsedSpecs = parseUserHardwareSpecs(text);
    const specCount = (parsedSpecs.cpuLabel ? 1 : 0) + (parsedSpecs.gpuLabel ? 1 : 0) + (parsedSpecs.ramGb ? 1 : 0);
    const looksLikeSpecDrop =
      Boolean(prev?.userSpecs) ||
      /\b(my|i have|i got|i've got|cpu|gpu|ram|ddr\d|laptop|pc|macbook)\b/i.test(lower) ||
      specCount >= 2;
    if (looksLikeSpecDrop) {
      const merged = mergeUserSpecs(prev?.userSpecs, parsedSpecs);
      const summary = formatSavedSpecsSummary(merged);
      const missing: string[] = [];
      if (!merged.cpuLabel && !merged.isAppleSilicon) missing.push("CPU");
      if (!merged.gpuLabel && !merged.isAppleSilicon) missing.push("GPU");
      if (!merged.ramGb) missing.push("RAM");
      const reply =
        missing.length > 0
          ? `Got it — saved so far: ${summary}.\n\nAdd your remaining specs (**${missing.join(" and ")}**), or tell me which game or app you want to check!`
          : `Got your full specs: ${summary}.\n\nWhich game or app would you like me to check?`;
      return {
        reply,
        recommendations: [],
        sources: [],
        followUpChips: [
          "Can it run Call of Duty: Modern Warfare?",
          "Can it run God of War?",
          "Can it run Cyberpunk 2077?",
          "Can it run Valorant?",
        ],
        diagnosticState: {
          userSpecs: merged,
          candidateSlugs: [],
          turnCount: (prev?.turnCount ?? 0) + 1,
        },
        highlightFixSlugs: [],
        resolved: false,
        provider: "fallback",
      };
    }
  }

  const terms = expandTerms(lower);
  const specificTerms = terms.filter((t) => !GENERIC_CONTEXT_WORDS.has(t));
  const pathById = new Map(kb.paths.map((p) => [p.id, p]));

  // Shortcut intent
  // "How do I undo?" asks for a shortcut even though it never says so
  const asksHow = /^how (?:do|can|to|would)\b/.test(lower) && !/\bthermal\b/.test(lower);
  const shortcutIntent =
    hasWord(lower, "shortcut|hotkey|key|press|screenshot|lock screen|close tab|new folder|rename|task manager|force quit|spotlight") ||
    (asksHow && /\b(?:copy|cut|paste|undo|redo|select all|minimi[sz]e|maximi[sz]e|snap|lock (?:my |the )?(?:screen|pc|computer|laptop|mac)|switch between)\b/.test(lower)) ||
    (asksHow && kb.shortcuts.some((s) => wordShare(lower, s.action) >= 0.65));
  const osHint = /\b(mac|macos|macbook|apple)\b/.test(lower)
    ? "macos"
    : /\b(linux|ubuntu|gnome)\b/.test(lower)
      ? "linux"
      : /\b(win|windows)\b/.test(lower)
        ? "windows"
        : null;

  const shortcutHits = kb.shortcuts
    .map((s) => {
      let score = 0;
      const hay = `${s.action} ${s.category} ${s.description} ${s.keys.join(" ")}`.toLowerCase();
      for (const t of specificTerms) {
        if (matchesTerm(s.action, t)) score += 5;
        else if (matchesTerm(hay, t)) score += 2;
      }
      score += Math.round(wordShare(lower, s.action) * 12);
      if (osHint && s.os === osHint) score += 6;
      else if (!osHint && s.os === "windows") score += 5;
      if (shortcutIntent) score += 2;
      return { s, score };
    })
    .filter((x) => x.score >= (shortcutIntent ? 4 : 6))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const advice = shortcutIntent ? null : partAdvice(lower, kb.parts);
  if (advice) return advice;

  if ((/\b(?:how much (?:is|are|for|does|do|would|should|will)|prices?|costs?|budget)\b/.test(lower) || (readBudget(lower) ?? /\b(?:best|good|cheap)\b.*\$\s?\d/.test(lower))) && !/\b(?:ram|memory|storage|space|vram|power|watts?|electricity|data|disk)\b/.test(lower) && /\b(?:gaming pc|pcs?|computer|pc build|desktop)\b/.test(lower) && !/\d{4}/.test(lower)) {
    return {
      reply: "It depends on what the PC is for. Open the **PC Builder** below, choose a goal and your budget, and **Quick Build** picks parts that work together and shows the total in your currency.",
      recommendations: [{ type: "pc-part", title: "PC Builder", subtitle: "Pick parts and see the full price", href: "/build", badge: "BUILD" }],
      sources: [],
      followUpChips: ["Recommend a graphics card", "Recommend a power supply", "What does a GPU do?"],
      diagnosticState: { candidateSlugs: [], turnCount: 1 },
      highlightFixSlugs: [],
      resolved: false,
      provider: "fallback",
    };
  }

  const asksPrice = /\b(?:price|prices|cost|costs|how much|cheap|cheapest)\b/.test(lower);
  const isDefinitionQuery = /^(?:what(?:'s| is| are)|who is|explain|tell me about)\s+/i.test(lower);

  const lessonHits = kb.lessons
    .map((l) => {
      let score = 0;
      const primary = `${l.title} ${l.summary ?? ""}`;
      const hay = `${primary} ${l.learnerLead}`;
      const matchedSpecific = specificTerms.filter((t) => matchesTerm(primary, t));
      if (matchedSpecific.length === 0) return { l, score: 0 };
      for (const t of specificTerms) {
        if (matchesTerm(l.title, t)) score += 6;
        else if (matchesTerm(hay, t)) score += 2;
      }
      return { l, score };
    })
    .filter((x) => x.score >= (isDefinitionQuery ? 6 : 4))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const hwHits = kb.hardware
    .map((h) => {
      let score = 0;
      const primary = `${h.name} ${h.short_name}`;
      if (!specificTerms.some((t) => matchesTerm(primary, t))) return { h, score: 0 };
      const hay = `${primary} ${h.summary}`;
      for (const t of specificTerms) {
        if (h.short_name.toLowerCase() === t) score += 8;
        if (matchesTerm(h.name, t)) score += 5;
        else if (matchesTerm(hay, t)) score += 2;
      }
      return { h, score };
    })
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  // "What is a gigabyte?" isn't about the brand
  const partTerms =
    isDefinitionQuery && specificTerms.length === 1 && !/\d/.test(specificTerms[0]) ? [] : specificTerms;
  const partHits = kb.parts
    .map((p) => {
      let score = 0;
      const primary = `${p.brand} ${p.model}`;
      if (!partTerms.some((t) => matchesTerm(primary, t))) return { p, score: 0 };
      const hay = `${primary} ${p.category} ${p.summary}`;
      for (const t of specificTerms) {
        if (matchesTerm(p.brand, t)) score += 5;
        if (matchesTerm(p.model, t)) score += 6;
        else if (matchesTerm(hay, t)) score += 2;
        // "9950x" is the 9950X, not the 9950X3D
        if (p.model.toLowerCase().split(/[\s-]+/).includes(t)) score += 1;
      }
      return { p, score };
    })
    .filter((x) => x.score >= 6)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const fixHits = kb.fixes
    .map((f) => ({ f, score: scoreFix(f, lower, specificTerms, detectDevice(lower), fixCluster) }))
    .filter((x) => x.score >= 6)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  // If this looks like a specific lookup whose raw terms don't match our catalog (e.g. "what is DLSS 4?"), search the web directly.
  const rawSpecificTokens = lower
    .replace(/[^a-z0-9\s\-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t) && !GENERIC_CONTEXT_WORDS.has(t));
  const internalBlob = [
    ...lessonHits.map((x) => `${x.l.title} ${x.l.summary ?? ""}`),
    ...hwHits.map((x) => `${x.h.name} ${x.h.short_name}`),
    ...partHits.map((x) => `${x.p.brand} ${x.p.model}`),
    ...shortcutHits.map((x) => `${x.s.action} ${x.s.os}`),
    ...fixHits.map((x) => x.f.title),
  ].join(" ");
  const hasAnyInternalHit =
    lessonHits.length > 0 || hwHits.length > 0 || partHits.length > 0 || shortcutHits.length > 0 || fixHits.length > 0;
  const isUnmatchedWebLookup =
    !shortcutIntent &&
    rawSpecificTokens.length > 0 &&
    rawSpecificTokens.some((tok) => !matchesTerm(internalBlob, tok) && !(tok in SYNONYMS));

  if (!hasAnyInternalHit || (isDefinitionQuery && isUnmatchedWebLookup)) {
    const web = await searchExternalWeb(text);
    if (web) {
      return buildWebAnswerResponse(text, web);
    }
  }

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
      subtitle: l.learnerLead,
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
      subtitle: p.summary,
      href: "/build",
      badge: p.category.toUpperCase(),
      sourceUrl: p.official_url,
    });
    addSource({ title: `${p.brand} ${p.model}`, publisher: partPublisher(p), url: p.official_url });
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

  const finalRecs = recommendations.slice(0, 3);
  let reply: string;

  if (shortcutIntent && shortcutHits.length > 0) {
    const top = shortcutHits[0].s;
    const osName = top.os === "macos" ? "macOS" : top.os === "linux" ? "Linux (GNOME)" : "Windows";
    reply = `On **${osName}**, press **${top.keys.join(" + ")}** to **${top.action.toLowerCase()}**. ${top.description}\n\nRelated shortcuts are linked below — click any to open the Shortcut Trainer.`;
  } else if (lessonHits.length > 0 && !(asksPrice && partHits.length > 0 && partTerms.some((t) => /\d/.test(t)))) {
    const top = lessonHits[0].l;
    reply = `**${top.title}** — ${top.learnerLead}\n\nOpen the linked lesson or official docs below for the full walkthrough.`;
  } else if (partHits.length > 0) {
    const p = partHits[0].p;
    reply = `**${p.brand} ${p.model}** — ${p.summary} ${partPriceText(p, readMarket(lower))}\n\nOpen **PC Builder** below to check live compatibility, wattage, and 3D case clearances.`;
  } else if (fixHits.length > 0) {
    const f = fixHits[0].f;
    reply = `That sounds closest to **${f.title}** (Difficulty ${f.difficulty_level}/5 · ${f.difficulty_label}). Open the guide below and walk through each step!`;
  } else if (hwHits.length > 0) {
    const h = hwHits[0].h;
    reply = `**${h.name}** — ${h.summary}\n\nOpen the 3D/2D Explorer below to inspect how it fits inside a computer.`;
  } else {
    const web = await searchExternalWeb(text);
    if (web) return { ...buildWebAnswerResponse(text, web), provider: "fallback" };
    reply = `I couldn't find a clear match for **"${text}"** — try adding a bit more detail (like the exact game title, error code, or device), or try one of the prompts below.`;
  }

  return {
    reply,
    recommendations: finalRecs,
    sources,
    followUpChips: [
      "Can my laptop run God of War?",
      "My laptop shut off",
      "Screenshot shortcut on Mac",
      "What is DLSS 4?",
    ],
    diagnosticState: { candidateSlugs: fixHits.map((x) => x.f.slug), turnCount: 1 },
    highlightFixSlugs: fixHits.map((x) => x.f.slug),
    resolved: false,
    provider: "fallback",
  };
}
