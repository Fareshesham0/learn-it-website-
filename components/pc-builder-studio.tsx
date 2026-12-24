"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  AlertTriangle,
  Box,
  Boxes,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gauge,
  Globe2,
  Hammer,
  Layers,
  LayoutGrid,
  Save,
  Sparkles,
  Stethoscope,
  Tag,
  Trash2,
  Wand2,
  Wrench,
  XCircle,
  Zap,
} from "lucide-react";
import { useUrlTab } from "@/components/use-url-tab";
import { LocalTime } from "@/components/local-time";
import { SignInLink } from "@/components/sign-in-link";
import { PartArt } from "@/components/site-ui";
import { useGuestImport } from "@/components/use-guest-import";
import { onGuestItemsChange, readGuestItems, updateGuestItems } from "@/lib/guest-storage";
import { ZONE_ART } from "@/lib/part-art";
import { deletePcBuildAction, importGuestBuildsAction, savePcBuildAction, type SavedPcBuildRow } from "@/app/actions/builds";
import { BottleneckAnalyzerPanel } from "@/components/pc-tools/bottleneck-analyzer-panel";
import { ExplainPopover } from "@/components/pc-tools/explain-popover";
import { ExplodedCaseDiagram } from "@/components/pc-tools/exploded-case-diagram";
import { GuidedTroubleshooterPanel } from "@/components/pc-tools/guided-troubleshooter-panel";
import { PerformanceLabPanel } from "@/components/pc-tools/performance-lab-panel";
import { PowerCalculatorPanel } from "@/components/pc-tools/power-calculator-panel";
import { PriceFinderPanel } from "@/components/pc-tools/price-finder-panel";
import { UpgradeAssistantPanel } from "@/components/pc-tools/upgrade-assistant-panel";
import { CURATED_BENCHMARKS } from "@/lib/data/benchmarks";
import {
  DEFAULT_MARKETS,
  DEFAULT_RETAILERS,
  FALLBACK_EXCHANGE_RATES,
  FALLBACK_FX_OBSERVED_AT,
  FALLBACK_FX_SOURCE,
} from "@/lib/data/markets";
import {
  ALL_PART_CATEGORIES,
  evaluatePcBuild,
  getPartTier,
  type PcPartRecord,
  type QuickBuildGoal,
} from "@/lib/pc-compatibility";
import {
  calculateAuthoritativeBuildTotal,
  estimatePartLocalPrice,
  formatMoney,
  generateRegionalQuickBuild,
  getFxRate,
  roundLocalPrice,
} from "@/lib/pc-pricing";
import type {
  BenchmarkRecord,
  ExchangeRateInfo,
  ExistingPcProfileData,
  MarketConfig,
  PcToolsTab,
  ProductOfferRecord,
  RetailerConfig,
  TroubleshootingSessionRecord,
} from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

// three.js is large — load the 3D canvas only in the browser, after the page is interactive.
const PcBuilderCanvas = dynamic(
  () => import("@/components/pc-builder-canvas").then((mod) => mod.PcBuilderCanvas),
  { ssr: false, loading: () => <div className="viewer-loading" aria-busy="true">Loading 3D view…</div> },
);

const LOCAL_BUILDS_KEY = "learn-it-guest-builds";

const DEFAULT_PARTS: PcBuildPartsMap = {
  cpu: "amd-ryzen-5-9600x",
  motherboard: "gigabyte-x870-aorus-elite-wifi7",
  gpu: "nvidia-rtx-5070-12gb",
  ram: "gskill-flare-x5-32gb-ddr5-6000",
  storage: "samsung-990-pro-2tb",
  psu: "corsair-rm850x-shift-atx3",
  cooler: "thermalright-peerless-assassin-120-se",
  case: "fractal-design-pop-air",
};

const BROKEN_DEMO_PARTS: PcBuildPartsMap = {
  cpu: "amd-ryzen-7-7800x3d",
  motherboard: "gigabyte-b760m-ds3h-ddr4",
  gpu: "gigabyte-rtx-4080-super-gaming-oc",
  ram: "corsair-vengeance-lpx-16gb-ddr4",
  storage: "samsung-990-pro-2tb",
  psu: "evga-450-br-bronze",
  cooler: "noctua-nh-d15-g2",
  case: "fractal-design-terra-itx",
};

const USD_BUDGET_PRESETS = [1200, 2200, 3000, 3500, 4600];
const DEFAULT_BUDGET_USD = 2200;

const GOAL_OPTIONS: { value: QuickBuildGoal; label: string }[] = [
  { value: "gaming", label: "Gaming" },
  { value: "office", label: "Study / Office" },
  { value: "creator", label: "Creator" },
  { value: "compact", label: "Mini-ITX" },
];

const ISSUE_EXPLAINERS: Record<string, { beginner: string; technical: string }> = {
  "socket-mismatch": {
    beginner: "CPU pins/pads only fit one specific motherboard socket family. Choose a matching board or CPU.",
    technical: "AM5 (LGA1718), AM4 (PGA1331), LGA1700, and LGA1851 have incompatible mechanical keying and electrical pinouts.",
  },
  "ram-ddr-mismatch": {
    beginner: "DDR4 and DDR5 sticks have notches in different spots and cannot go into each other's slots.",
    technical: "DDR5 moves power management onto the DIMM (PMIC at 1.1V) and uses a dual 32-bit sub-channel architecture.",
  },
  "psu-wattage-low": {
    beginner: "An undersized PSU can shut off suddenly during heavy games and runs louder and hotter.",
    technical: "Total peak DC draw plus transient GPU spikes should stay below PSU continuous rated capacity.",
  },
  "psu-atx3-warning": {
    beginner: "Newer high-power GPUs use a compact 12V-2x6 cable. An ATX 3.0/3.1 PSU avoids bulky adapters.",
    technical: "ATX 3.x specifies native 12V-2x6 sense pins and up to 2× total power excursion tolerance.",
  },
  "no-video-output": {
    beginner: "CPUs without built-in graphics ('F' or 'KF' chips) cannot drive a monitor without a dedicated GPU.",
    technical: "No integrated GPU block exists on die, so motherboard HDMI/DisplayPort outputs remain inactive.",
  },
};

function formatSpecsLine(part: PcPartRecord): string {
  const s = part.specs;
  const size = s.capacityGb && s.capacityGb >= 1000 ? `${s.capacityGb / 1000}TB` : `${s.capacityGb}GB`;
  // Anything the source didn't list is left out rather than shown as "undefined"
  const line = (...bits: (string | false | undefined | 0 | null)[]) => bits.filter(Boolean).join(" · ");
  switch (part.category) {
    case "cpu":
      return line(s.socket, `${s.cores}C/${s.threads}T`, `${s.boostClockGhz} GHz`, `${s.tdpW}W TDP`, s.integratedGraphics ? "iGPU" : "No iGPU");
    case "motherboard":
      return line(s.socket, s.chipset, s.formFactor, `${s.ramType} (${s.ramSlots} slots)`, s.m2Slots && `${s.m2Slots}× M.2`, s.wifi && "Wi-Fi");
    case "gpu":
      return line(`${s.vramGb}GB ${s.vramType}`, s.lengthMm && `${s.lengthMm}mm`, `${s.tdpW}W`, s.recommendedPsuW && `Rec ${s.recommendedPsuW}W PSU`, s.powerConnector === "None" ? "No power cable" : s.powerConnector);
    case "ram":
      return line(`${s.capacityGb}GB (${s.modules}×)`, `${s.ramType}-${s.speedMt} ${s.casLatency}`);
    case "storage":
    case "hdd":
      return line(s.interface, s.storageFormFactor, size, s.readMbps && `${s.readMbps} MB/s`);
    case "psu":
      return line(`${s.wattage}W`, s.psuFormFactor, s.efficiency, s.atx3 && "ATX 3.x");
    case "cooler":
      return line(s.coolerType, s.coolerType === "Air" ? s.heightMm && `${s.heightMm}mm tall` : `${s.radiatorMm}mm AIO`, s.maxTdpW && `Up to ${s.maxTdpW}W`, !s.supportedSockets && "Sockets not listed");
    case "case":
      return line(s.formFactor, s.maxGpuLengthMm ? `GPU ≤${s.maxGpuLengthMm}mm` : "GPU room not listed", s.maxCoolerHeightMm && `Cooler ≤${s.maxCoolerHeightMm}mm`, s.supportedPsuFormFactors && `PSU: ${s.supportedPsuFormFactors.join("/")}`);
    case "fan":
      return line(`${s.fanSizeMm}mm`, `${s.fanCount}× fan`, s.airflowCfm && `${s.airflowCfm} CFM`, s.noiseDba && `${s.noiseDba} dBA`, s.rgb && "RGB");
  }
}

const TOOL_TABS = ["builder", "prices", "upgrade", "power", "performance", "bottleneck", "troubleshoot", "my-builds"] as const;

export function PcBuilderStudio({
  catalog,
  initialBuilds,
  authenticated,
  loadBuildId,
  initialMarketCode,
  markets = DEFAULT_MARKETS,
  retailers = DEFAULT_RETAILERS,
  dbOffers = [],
  benchmarks = CURATED_BENCHMARKS,
  initialFx,
  initialExistingProfiles = [],
  initialSessions = [],
}: {
  catalog: PcPartRecord[];
  initialBuilds: SavedPcBuildRow[];
  authenticated: boolean;
  loadBuildId?: string;
  initialMarketCode?: string;
  markets?: MarketConfig[];
  retailers?: RetailerConfig[];
  dbOffers?: ProductOfferRecord[];
  benchmarks?: BenchmarkRecord[];
  initialFx?: ExchangeRateInfo;
  initialExistingProfiles?: ExistingPcProfileData[];
  initialSessions?: TroubleshootingSessionRecord[];
}) {
  const [tab, switchTab] = useUrlTab<PcToolsTab>("tool", TOOL_TABS);
  const [viewMode, setViewMode] = useState<"3d" | "2d" | "exploded">("3d");
  const [showGlass, setShowGlass] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<PcPartCategory>("cpu");
  const [compatibleOnly, setCompatibleOnly] = useState(false);
  const [brandFilter, setBrandFilter] = useState("All");
  const [partSearch, setPartSearch] = useState("");
  const [partSort, setPartSort] = useState<"listed" | "cheap" | "pricey">("listed");
  const [partsMap, setPartsMap] = useState<PcBuildPartsMap>(DEFAULT_PARTS);
  const [marketCode, setMarketCode] = useState<string>(
    initialMarketCode && markets.some((m) => m.country_code === initialMarketCode)
      ? initialMarketCode
      : "US",
  );
  const [fx, setFx] = useState<ExchangeRateInfo>(
    initialFx ?? {
      base: "USD",
      rates: { ...FALLBACK_EXCHANGE_RATES },
      source: FALLBACK_FX_SOURCE,
      observedAt: FALLBACK_FX_OBSERVED_AT,
      live: false,
    },
  );
  const [selectedOffers, setSelectedOffers] = useState<Partial<Record<PcPartCategory, string>>>({});
  const [budgetInput, setBudgetInput] = useState(() => {
    const startMarket =
      (initialMarketCode && markets.find((m) => m.country_code === initialMarketCode)) || markets[0];
    const startRate = getFxRate(startMarket.currency_code, initialFx);
    return String(roundLocalPrice(DEFAULT_BUDGET_USD * startRate, startMarket.currency_code));
  });
  const [quickGoal, setQuickGoal] = useState<QuickBuildGoal>("gaming");
  const [quickResultMeta, setQuickResultMeta] = useState<{
    note: string;
    withinBudget: boolean;
    targetBudgetLocal: number;
    actualTotalLocal: number;
    overBudgetByLocal: number;
    /** The budget result only holds for these exact parts. */
    parts: PcBuildPartsMap;
  } | null>(null);
  const [savedBuilds, setSavedBuilds] = useState<SavedPcBuildRow[]>(initialBuilds);
  const [buildName, setBuildName] = useState("Sweet-Spot 1440p Gaming");
  const [buildNotes, setBuildNotes] = useState("");
  const [saveMessage, setSaveMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingBuildId, setEditingBuildId] = useState<string | undefined>(undefined);

  const market = useMemo(
    () => markets.find((m) => m.country_code === marketCode) ?? markets[0],
    [markets, marketCode],
  );

  // Restore saved market preference from localStorage when ?market= is not explicitly specified
  useEffect(() => {
    if (initialMarketCode && markets.some((m) => m.country_code === initialMarketCode)) {
      try {
        window.localStorage.setItem("learn-it-market-code", initialMarketCode);
      } catch {
        // Ignore storage errors.
      }
      return;
    }
    queueMicrotask(() => {
      try {
        const stored = window.localStorage.getItem("learn-it-market-code");
        if (stored && stored !== "US" && markets.some((m) => m.country_code === stored)) {
          const target = markets.find((m) => m.country_code === stored)!;
          const nextRate = getFxRate(target.currency_code, initialFx);
          setMarketCode(stored);
          setBudgetInput(String(roundLocalPrice(DEFAULT_BUDGET_USD * nextRate, target.currency_code)));
          const url = new URL(window.location.href);
          url.searchParams.set("market", stored);
          window.history.replaceState({}, "", url.toString());
        }
      } catch {
        // Ignore storage errors.
      }
    });
  }, [initialMarketCode, markets, initialFx]);

  // Refresh official ECB exchange rates in the background
  useEffect(() => {
    let active = true;
    fetch("/api/pc-tools/exchange-rates")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ExchangeRateInfo | null) => {
        if (active && data && data.rates) setFx(data);
      })
      .catch(() => {
        // Keep cached DB/snapshot rates silently.
      });
    return () => {
      active = false;
    };
  }, []);

  /** Reopens a saved build with the country, budget and store offers it was saved with. */
  const openBuild = useCallback(
    (b: SavedPcBuildRow) => {
      setPartsMap(b.parts);
      setBuildName(b.name);
      setBuildNotes(b.notes ?? "");
      setEditingBuildId(b.id);
      setQuickResultMeta(null);
      // Offers belong to one country, so without a known one start from the best offers
      const known = b.market_code && markets.some((m) => m.country_code === b.market_code);
      if (known) setMarketCode(b.market_code!);
      setSelectedOffers(known ? b.selected_offers ?? {} : {});
      if (known && b.target_budget) setBudgetInput(String(b.target_budget));
    },
    [markets],
  );

  // Show builds saved or deleted in another tab
  useEffect(() => {
    if (authenticated) return;
    return onGuestItemsChange<SavedPcBuildRow>(LOCAL_BUILDS_KEY, setSavedBuilds);
  }, [authenticated]);

  // Open the build named in the address, once
  const openedFromUrl = useRef(false);
  useEffect(() => {
    queueMicrotask(() => {
      const builds = authenticated ? initialBuilds : readGuestItems<SavedPcBuildRow>(LOCAL_BUILDS_KEY);
      if (!authenticated) setSavedBuilds(builds);
      const match = loadBuildId && !openedFromUrl.current && builds.find((b) => b.id === loadBuildId);
      if (match) {
        openedFromUrl.current = true;
        openBuild(match);
      }
    });
  }, [authenticated, initialBuilds, loadBuildId, openBuild]);

  useGuestImport<SavedPcBuildRow>({
    storageKey: LOCAL_BUILDS_KEY,
    authenticated,
    importItems: importGuestBuildsAction,
    onImported: (builds, count) => {
      setSavedBuilds(builds);
      setImportNotice(
        `${count === 1 ? "The build" : `The ${count} builds`} you saved before signing in ${count === 1 ? "is" : "are"} now in your account.`,
      );
    },
  });

  const bySlug = useMemo(() => new Map(catalog.map((p) => [p.slug, p])), [catalog]);
  const report = useMemo(() => evaluatePcBuild(partsMap, catalog), [partsMap, catalog]);
  const buildSummary = useMemo(
    () => calculateAuthoritativeBuildTotal(partsMap, catalog, market, retailers, dbOffers, fx, selectedOffers),
    [partsMap, catalog, market, retailers, dbOffers, fx, selectedOffers],
  );

  const localPresets = useMemo(() => {
    const rate = getFxRate(market.currency_code, fx);
    return USD_BUDGET_PRESETS.map((usd) =>
      market.currency_code === "USD" ? usd : roundLocalPrice(usd * rate, market.currency_code),
    );
  }, [market.currency_code, fx]);

  const categoryParts = useMemo(
    () => catalog.filter((p) => p.category === selectedCategory),
    [catalog, selectedCategory],
  );
  const brands = useMemo(
    () => ["All", ...Array.from(new Set(categoryParts.map((p) => p.brand)))],
    [categoryParts],
  );

  const visibleParts = useMemo(() => {
    const words = partSearch.toLowerCase().split(/\s+/).filter(Boolean);
    const matching = categoryParts.filter((part) => {
      const name = `${part.brand} ${part.model} ${formatSpecsLine(part)}`.toLowerCase();
      if (!words.every((word) => name.includes(word))) return false;
      if (brandFilter !== "All" && part.brand !== brandFilter) return false;
      if (compatibleOnly) {
        const testReport = evaluatePcBuild({ ...partsMap, [selectedCategory]: part.slug }, catalog);
        const stillConflicts = testReport.issues.some(
          (i) => i.severity === "error" && i.affectedCategories.includes(selectedCategory),
        );
        if (stillConflicts) return false;
      }
      return true;
    });
    if (partSort === "listed") return matching;
    return matching.sort((a, b) => (partSort === "cheap" ? a.price_usd - b.price_usd : b.price_usd - a.price_usd));
  }, [categoryParts, brandFilter, compatibleOnly, partsMap, selectedCategory, catalog, partSearch, partSort]);

  const handleMarketChange = (nextCode: string) => {
    const prevRate = getFxRate(market.currency_code, fx);
    const nextMarket = markets.find((m) => m.country_code === nextCode) ?? markets[0];
    const nextRate = getFxRate(nextMarket.currency_code, fx);
    const curBudget = Number(budgetInput);
    if (Number.isFinite(curBudget) && curBudget > 0 && prevRate > 0) {
      const converted = roundLocalPrice((curBudget / prevRate) * nextRate, nextMarket.currency_code);
      setBudgetInput(String(converted));
    }
    setMarketCode(nextCode);
    setSelectedOffers({});
    setQuickResultMeta(null);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("learn-it-market-code", nextCode);
      } catch {
        // Ignore storage errors.
      }
      const url = new URL(window.location.href);
      url.searchParams.set("market", nextCode);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const applyFix = (category: PcPartCategory, replacementSlug: string) => {
    setPartsMap((prev) => ({ ...prev, [category]: replacementSlug }));
  };

  const autoFixAll = () => {
    let next: PcBuildPartsMap = { ...partsMap };
    for (let pass = 0; pass < 6; pass += 1) {
      const check = evaluatePcBuild(next, catalog);
      const fixable = check.issues.find((i) => i.severity === "error" && i.fix);
      if (!fixable || !fixable.fix) break;
      next = { ...next, [fixable.fix.category]: fixable.fix.replacementSlug };
    }
    setPartsMap(next);
  };

  const handleSaveBuild = async () => {
    const cleanName = buildName.trim();
    if (!cleanName) {
      setSaveMessage({ ok: false, text: "Please enter a name for your build." });
      return;
    }
    setSaving(true);
    setSaveMessage(null);

    const parsedBudget = Number(budgetInput);

    if (authenticated) {
      const res = await savePcBuildAction({
        id: editingBuildId,
        name: cleanName,
        notes: buildNotes,
        parts: partsMap,
        marketCode: market.country_code,
        currencyCode: market.currency_code,
        targetBudget: Number.isFinite(parsedBudget) ? parsedBudget : null,
        selectedOffers,
      }).catch(() => ({ ok: false, message: "Couldn't reach the server, so nothing was saved. Check your connection and try again.", build: undefined }));
      setSaving(false);
      setSaveMessage({ ok: res.ok, text: res.message });
      if (res.ok && res.build) {
        setSavedBuilds((prev) => [res.build!, ...prev.filter((b) => b.id !== res.build!.id)]);
        setEditingBuildId(res.build.id);
      }
      return;
    }

    const now = new Date().toISOString();
    const localBuild: SavedPcBuildRow = {
      id: editingBuildId ?? `local-${Date.now()}`,
      name: cleanName,
      notes: buildNotes.trim() || null,
      parts: { ...partsMap },
      compatibility_status: report.status,
      estimated_wattage: report.estimatedWattage,
      total_price_usd: report.totalPriceUsd,
      market_code: market.country_code,
      currency_code: market.currency_code,
      target_budget: Number.isFinite(parsedBudget) && parsedBudget > 0 ? parsedBudget : null,
      selected_offers: { ...selectedOffers },
      created_at: savedBuilds.find((b) => b.id === editingBuildId)?.created_at ?? now,
      updated_at: now,
    };
    setSavedBuilds((prev) => {
      return updateGuestItems(LOCAL_BUILDS_KEY, prev, (items) => [localBuild, ...items.filter((b) => b.id !== localBuild.id)]);
    });
    setEditingBuildId(localBuild.id);
    setSaving(false);
    setSaveMessage({
      ok: true,
      text: `Saved "${cleanName}" locally in My Builds. Sign in to sync builds across all devices!`,
    });
  };

  const handleDeleteBuild = async (id: string) => {
    if (authenticated && !id.startsWith("local-")) {
      const res = await deletePcBuildAction(id).catch(() => ({ ok: false }));
      if (!res.ok) return;
    }
    setSavedBuilds((prev) => {
      const remove = (items: SavedPcBuildRow[]) => items.filter((b) => b.id !== id);
      return authenticated ? remove(prev) : updateGuestItems(LOCAL_BUILDS_KEY, prev, remove);
    });
    if (editingBuildId === id) setEditingBuildId(undefined);
  };

  const loadBuildIntoBuilder = (b: SavedPcBuildRow, asCopy = false) => {
    openBuild(b);
    if (asCopy) {
      setBuildName(`${b.name} (Copy)`);
      setEditingBuildId(undefined);
    }
    setSaveMessage(null);
    switchTab("builder");
  };

  const activeCategoryMeta = ALL_PART_CATEGORIES.find((c) => c.key === selectedCategory)!;
  const psuWattage = partsMap.psu ? bySlug.get(partsMap.psu)?.specs.wattage ?? 0 : 0;
  const loadPct = psuWattage > 0 ? Math.round((report.estimatedWattage / psuWattage) * 100) : 0;
  const selectedPartCount = Object.values(partsMap).filter(Boolean).length;

  const handleQuickBuild = () => {
    const parsed = Number(budgetInput);
    const result = generateRegionalQuickBuild(parsed, quickGoal, catalog, market, retailers, dbOffers, fx);
    setPartsMap(result.parts);
    setBuildName(result.name);
    setBuildNotes(result.summary);
    setBudgetInput(String(result.targetBudgetLocal));
    setEditingBuildId(undefined);
    setSaveMessage(null);
    setSelectedOffers({});
    const cpu = result.parts.cpu ? bySlug.get(result.parts.cpu) : undefined;
    const gpu = result.parts.gpu ? bySlug.get(result.parts.gpu) : undefined;
    const combo = [
      cpu ? `${cpu.brand} ${cpu.model}` : null,
      gpu ? `${gpu.brand} ${gpu.model}` : "Integrated Graphics",
    ].filter(Boolean).join(" + ");
    setQuickResultMeta({
      note: `${result.tierLabel}: ${combo} — ${result.summary}`,
      withinBudget: result.withinBudget,
      targetBudgetLocal: result.targetBudgetLocal,
      actualTotalLocal: result.actualTotalLocal,
      overBudgetByLocal: result.overBudgetByLocal,
      parts: result.parts,
    });
  };

  const toolsNav: { id: PcToolsTab; label: string; icon: typeof Hammer }[] = [
    { id: "builder", label: "PC Builder", icon: Hammer },
    { id: "prices", label: "Price Finder", icon: Tag },
    { id: "upgrade", label: "Upgrade Assistant", icon: Wrench },
    { id: "power", label: "Power Calc", icon: Zap },
    { id: "performance", label: "Performance Lab", icon: Gauge },
    { id: "bottleneck", label: "Bottleneck", icon: Activity },
    { id: "troubleshoot", label: "Troubleshooting", icon: Stethoscope },
    { id: "my-builds", label: `My Builds (${savedBuilds.length})`, icon: Boxes },
  ];

  return (
    <div className="pc-builder-studio">
      <nav className="pc-tools-nav" role="tablist" aria-label="Learn-It PC Tools">
        {toolsNav.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`pc-tools-tab${tab === item.id ? " is-active" : ""}`}
              onClick={() => switchTab(item.id)}
            >
              <Icon size={15} aria-hidden="true" /> {item.label}
            </button>
          );
        })}
      </nav>

      <div className="pc-tools-market-bar">
        <div className="pc-tools-market-left">
          <Globe2 size={16} aria-hidden="true" style={{ color: "var(--color-primary)" }} />
          <label htmlFor="global-market-select" style={{ fontWeight: 600, fontSize: "0.86rem" }}>Market:</label>
          <select
            id="global-market-select"
            className="filter-select"
            value={market.country_code}
            onChange={(e) => handleMarketChange(e.target.value)}
            aria-label="Global country and currency market"
          >
            {markets.map((m) => (
              <option key={m.country_code} value={m.country_code}>
                {m.name} ({m.currency_code})
              </option>
            ))}
          </select>
          {buildSummary.unavailableCategories.length > 0 ? (
            <span className="pct-badge is-err">Unavailable part(s)</span>
          ) : buildSummary.hasStaleOffers ? (
            <span className="pct-badge is-warn">Includes Stale</span>
          ) : (
            <span className="pct-badge is-warn">
              {buildSummary.lines.some((l) => bySlug.get(l.partSlug)?.price_checked_at) ? "Based on store prices" : "Est. MSRP Reference"}
            </span>
          )}
          <span className="pc-tools-market-meta">
            Total Est: <strong>{formatMoney(buildSummary.totalLocal, market.currency_code, market.currency_symbol)}</strong> ({market.tax_display_mode === "tax_included" ? "incl. tax est." : "excl. tax"})
          </span>
        </div>
        <div className="pc-tools-market-meta">
          FX: {fx.source} · {fx.observedAt.slice(0, 10)}
        </div>
      </div>

      {tab === "builder" && (
        <>
          <div className="builder-top-row" style={{ marginBottom: 12 }}>
            <div className="pc-tools-handoff-row">
              <button type="button" className="pc-tools-handoff-btn" onClick={() => switchTab("prices")}>
                <Tag size={13} aria-hidden="true" /> Compare Prices
              </button>
              <button type="button" className="pc-tools-handoff-btn" onClick={() => switchTab("power")}>
                <Zap size={13} aria-hidden="true" /> Power Calc
              </button>
              <button type="button" className="pc-tools-handoff-btn" onClick={() => switchTab("performance")}>
                <Gauge size={13} aria-hidden="true" /> Estimate FPS
              </button>
              <button type="button" className="pc-tools-handoff-btn" onClick={() => switchTab("bottleneck")}>
                <Activity size={13} aria-hidden="true" /> Check Bottleneck
              </button>
            </div>
            <div className="preset-bar">
              <button
                type="button"
                className="filter-chip is-demo-chip"
                onClick={() => {
                  setPartsMap(BROKEN_DEMO_PARTS);
                  setBuildName("Broken Build Demo (Try Auto-Fix!)");
                  setBuildNotes("");
                  setSelectedOffers({});
                  setEditingBuildId(undefined);
                  setSaveMessage(null);
                  setQuickResultMeta(null);
                }}
              >
                Try Broken Build (Demo Auto-Fix)
              </button>
            </div>
          </div>

          <section className="quick-build-panel" aria-label="Quick Build by Budget">
            <div className="quick-build-head">
              <div className="quick-build-title">
                <Sparkles size={20} aria-hidden="true" />
                <div>
                  <h2>Quick Build by Budget ({market.name})</h2>
                  <p>
                    Enter your budget in <strong>{market.currency_code}</strong> to auto-pick a compatible build checked against regional estimated totals. We never mark an over-budget build as within budget.
                  </p>
                </div>
              </div>
            </div>
            <form
              className="quick-build-controls"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleQuickBuild();
              }}
            >
              <div className="quick-build-field">
                <label htmlFor="quick-budget-input" className="quick-build-label">Target Budget ({market.currency_code})</label>
                <div className="quick-budget-row">
                  <div className="quick-budget-input-wrap">
                    <span aria-hidden="true">{market.currency_symbol.trim()}</span>
                    <input
                      id="quick-budget-input"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={budgetInput}
                      onChange={(e) => setBudgetInput(e.target.value)}
                      aria-label={`Target budget in ${market.currency_code}`}
                    />
                  </div>
                  <div className="quick-budget-presets" role="group" aria-label="Budget presets">
                    {localPresets.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        className={`filter-chip${Number(budgetInput) === amount ? " is-active" : ""}`}
                        onClick={() => setBudgetInput(String(amount))}
                      >
                        {formatMoney(amount, market.currency_code, market.currency_symbol)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="quick-build-field">
                <span className="quick-build-label">Build Goal</span>
                <div className="quick-goal-row" role="group" aria-label="Build goal">
                  {GOAL_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`filter-chip${quickGoal === opt.value ? " is-active" : ""}`}
                      onClick={() => setQuickGoal(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit" className="button button-primary quick-build-submit">
                <Sparkles size={15} aria-hidden="true" /> Generate Quick Build
              </button>
            </form>
            {quickResultMeta && quickResultMeta.parts === partsMap && (
              <div className={`qb-budget-summary${quickResultMeta.withinBudget ? "" : " is-over"}`} role="status">
                <span className={`pct-badge ${quickResultMeta.withinBudget ? "is-ok" : "is-err"}`}>
                  {quickResultMeta.withinBudget
                    ? `Within Budget (${formatMoney(quickResultMeta.actualTotalLocal, market.currency_code, market.currency_symbol)} / ${formatMoney(quickResultMeta.targetBudgetLocal, market.currency_code, market.currency_symbol)})`
                    : `Over Budget by ${formatMoney(quickResultMeta.overBudgetByLocal, market.currency_code, market.currency_symbol)}`}
                </span>
                <span>{quickResultMeta.note}</span>
              </div>
            )}
          </section>

          <section className={`compat-banner is-${report.status}`} role="status" aria-live="polite">
            <div className="compat-banner-main">
              {report.status === "ready" && <CheckCircle2 size={28} aria-hidden="true" />}
              {report.status === "warnings" && <AlertTriangle size={28} aria-hidden="true" />}
              {(report.status === "incompatible" || report.status === "incomplete") && <XCircle size={28} aria-hidden="true" />}
              <div>
                <strong>{report.headline}</strong>
                <p>{report.summary}</p>
              </div>
            </div>
            <div className="compat-metrics">
              <div className="compat-metric">
                <span><Zap size={13} aria-hidden="true" /> Est. Draw</span>
                <strong>{report.estimatedWattage}W</strong>
                <small>{psuWattage > 0 ? `${loadPct}% of ${psuWattage}W PSU` : `Rec ${report.recommendedPsuW}W+`}</small>
              </div>
              <div className="compat-metric">
                <span>Parts Selected</span>
                <strong>{selectedPartCount}/{ALL_PART_CATEGORIES.length}</strong>
                <small>{report.canRun ? "Compatible" : "Needs attention"}</small>
              </div>
              {report.issues.some((i) => i.severity === "error" && i.fix) && (
                <button type="button" className="button button-primary" onClick={autoFixAll}>
                  <Wand2 size={15} aria-hidden="true" /> Auto-Fix All
                </button>
              )}
            </div>
          </section>

          {report.issues.length > 0 && (
            <div className="compat-issues-list" aria-label="Compatibility issues and fixes">
              {report.issues.map((issue) => {
                const exp = ISSUE_EXPLAINERS[issue.id];
                return (
                  <div className={`compat-issue-card is-${issue.severity}`} key={issue.id}>
                    <div className="compat-issue-copy">
                      <span className={`status-badge status-${issue.severity === "error" ? "error" : "warning"}`}>
                        {issue.severity === "error" ? "Fix needed" : "Warning"}
                      </span>
                      <strong>{issue.title}</strong>
                      <p>{issue.detail}</p>
                      {exp && (
                        <div style={{ marginTop: 6 }}>
                          <ExplainPopover label="Explain this" beginner={exp.beginner} technical={exp.technical} />
                        </div>
                      )}
                    </div>
                    {issue.fix && (
                      <button
                        type="button"
                        className="button button-secondary fix-one-btn"
                        onClick={() => applyFix(issue.fix!.category, issue.fix!.replacementSlug)}
                      >
                        <Wand2 size={14} aria-hidden="true" /> {issue.fix.actionLabel}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="builder-workspace-grid">
            <div className="builder-left-col">
              <div className="explorer-view-controls" style={{ marginBottom: 10 }}>
                <button type="button" className={`filter-chip${viewMode === "3d" ? " is-active" : ""}`} onClick={() => setViewMode("3d")}>
                  <Box size={14} aria-hidden="true" /> 3D Case
                </button>
                <button type="button" className={`filter-chip${viewMode === "2d" ? " is-active" : ""}`} onClick={() => setViewMode("2d")}>
                  <Layers size={14} aria-hidden="true" /> 2D Blueprint
                </button>
                <button type="button" className={`filter-chip${viewMode === "exploded" ? " is-active" : ""}`} onClick={() => setViewMode("exploded")}>
                  <LayoutGrid size={14} aria-hidden="true" /> Exploded Callout
                </button>
                {viewMode === "3d" && (
                  <button type="button" className={`filter-chip${showGlass ? " is-active" : ""}`} onClick={() => setShowGlass((g) => !g)}>
                    Glass Side Panel
                  </button>
                )}
              </div>

              {viewMode === "exploded" ? (
                <ExplodedCaseDiagram
                  partsMap={partsMap}
                  catalog={catalog}
                  slotStatus={report.slotStatus}
                  selectedCategory={selectedCategory}
                  onSelectCategory={(cat) => {
                    setSelectedCategory(cat);
                    setBrandFilter("All");
                      setPartSearch("");
                  }}
                />
              ) : (
                <PcBuilderCanvas
                  viewMode={viewMode}
                  showGlass={showGlass}
                  selectedCategory={selectedCategory}
                  partsMap={partsMap}
                  catalog={catalog}
                  report={report}
                  onSelectCategory={(cat) => {
                    setSelectedCategory(cat);
                    setBrandFilter("All");
                      setPartSearch("");
                  }}
                />
              )}

              <div className="save-build-panel">
                <h3><Save size={16} aria-hidden="true" /> Save to My Builds</h3>
                <div className="save-build-fields">
                  <input
                    type="text"
                    value={buildName}
                    onChange={(e) => setBuildName(e.target.value)}
                    placeholder="Name your build (e.g., School & Gaming PC)"
                    aria-label="Build name"
                    maxLength={120}
                  />
                  <input
                    type="text"
                    value={buildNotes}
                    onChange={(e) => setBuildNotes(e.target.value)}
                    placeholder="Optional notes (budget, monitor, goals...)"
                    aria-label="Build notes"
                  />
                </div>
                <div className="save-build-actions">
                  <button type="button" className="button button-primary" disabled={saving} onClick={handleSaveBuild}>
                    {saving ? "Saving..." : editingBuildId ? "Update Build" : "Save Build"}
                  </button>
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => {
                      setEditingBuildId(undefined);
                      setBuildName("New Custom Build");
                      setBuildNotes("");
                      setSelectedOffers({});
                      setPartsMap({});
                      setSaveMessage(null);
                      setQuickResultMeta(null);
                    }}
                  >
                    Clear All
                  </button>
                </div>
                {saveMessage && (
                  <p className={`auth-message auth-message-${saveMessage.ok ? "success" : "error"}`} role="status">
                    {saveMessage.text}{" "}
                    {!authenticated && <SignInLink returnTo="/build?tool=my-builds" style={{ textDecoration: "underline" }}>Sign in</SignInLink>}
                  </p>
                )}
              </div>
            </div>

            <div className="builder-right-col">
              <div className="slot-tabs-grid" role="tablist" aria-label="Component categories">
                {ALL_PART_CATEGORIES.map((c) => {
                  const chosen = partsMap[c.key] ? bySlug.get(partsMap[c.key]!) : undefined;
                  const st = report.slotStatus[c.key];
                  return (
                    <button
                      key={c.key}
                      type="button"
                      role="tab"
                      aria-selected={selectedCategory === c.key}
                      className={`slot-tab-btn is-${st}${selectedCategory === c.key ? " is-active" : ""}`}
                      onClick={() => {
                        setSelectedCategory(c.key);
                        setBrandFilter("All");
                      setPartSearch("");
                      }}
                    >
                      <span className="slot-tab-cat">{c.short}</span>
                      <strong>{chosen ? chosen.brand : "Pick"}</strong>
                    </button>
                  );
                })}
              </div>

              <div className="parts-toolbar">
                <div>
                  <h3>{activeCategoryMeta.label}</h3>
                  <small role="status">{visibleParts.length} {visibleParts.length === 1 ? "option" : "options"}</small>
                </div>
                <div className="parts-toolbar-filters">
                  <input
                    type="search"
                    className="filter-select part-search"
                    value={partSearch}
                    onChange={(e) => setPartSearch(e.target.value)}
                    placeholder="Search parts"
                    aria-label={`Search ${activeCategoryMeta.label}`}
                  />
                  <select
                    className="filter-select"
                    value={partSort}
                    onChange={(e) => setPartSort(e.target.value as typeof partSort)}
                    aria-label="Sort parts"
                  >
                    <option value="listed">Our order</option>
                    <option value="cheap">Cheapest first</option>
                    <option value="pricey">Most expensive first</option>
                  </select>
                  <select
                    className="filter-select"
                    value={brandFilter}
                    onChange={(e) => setBrandFilter(e.target.value)}
                    aria-label="Filter by brand"
                  >
                    {brands.map((b) => <option key={b} value={b}>{b === "All" ? "All brands" : b}</option>)}
                  </select>
                  <label className="compat-toggle-label">
                    <input
                      type="checkbox"
                      checked={compatibleOnly}
                      onChange={(e) => setCompatibleOnly(e.target.checked)}
                    />
                    Compatible only
                  </label>
                </div>
              </div>

              <div className="parts-list-scroll">
                {(selectedCategory === "gpu" || selectedCategory === "hdd" || selectedCategory === "fan") && partsMap[selectedCategory] && (
                  <button
                    type="button"
                    className="part-option-card is-remove"
                    onClick={() => setPartsMap((prev) => {
                      const next = { ...prev };
                      delete next[selectedCategory];
                      return next;
                    })}
                  >
                    {selectedCategory === "gpu" ? "Use CPU integrated graphics only (remove GPU)" : "Build without this (it's optional)"}
                  </button>
                )}
                {visibleParts.map((part) => {
                  const isPicked = partsMap[selectedCategory] === part.slug;
                  const tier = getPartTier(part);
                  const tierSlug = tier.toLowerCase().replace(/\s+/g, "-");
                  return (
                    <article key={part.id} className={`part-option-card${isPicked ? " is-picked" : ""}`}>
                      <div className="part-option-head">
                        <PartArt part={ZONE_ART[selectedCategory]} size={64} />
                        <div className="part-brand-row">
                          <span className="brand-chip">{part.brand}</span>
                          <strong>{part.model}</strong>
                        </div>
                        <span className={`part-tier-badge is-${tierSlug}`}>{tier}</span>
                      </div>
                      <p className="part-specs-line">{formatSpecsLine(part)}</p>
                      <p className="part-summary">{part.summary}</p>
                      <p className="part-price">
                        {part.sold_out ? "Sold out" : formatMoney(estimatePartLocalPrice(part, market, fx), market.currency_code, market.currency_symbol)}
                      </p>
                      <div className="part-option-foot">
                        <a href={part.official_url} target="_blank" rel="noopener noreferrer" className="source-inline-link">
                          {part.official_url.includes("planmypc.com") ? "Specs" : "Official specs"} <ExternalLink size={12} aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          className={`button ${isPicked ? "button-secondary" : "button-primary"} part-select-btn`}
                          onClick={() => setPartsMap((prev) => ({ ...prev, [selectedCategory]: part.slug }))}
                        >
                          {isPicked ? "Selected" : "Choose part"}
                        </button>
                      </div>
                    </article>
                  );
                })}
                {visibleParts.length === 0 && (
                  <p className="inline-note">
                    No parts match. Clear the search, or turn off &ldquo;Compatible only&rdquo; to see every part.
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {tab === "prices" && (
        <PriceFinderPanel
          key={market.country_code}
          catalog={catalog}
          partsMap={partsMap}
          market={market}
          retailers={retailers}
          dbOffers={dbOffers}
          fx={fx}
          selectedOffers={selectedOffers}
          onSelectOffer={(cat, offerId) => setSelectedOffers((prev) => ({ ...prev, [cat]: offerId }))}
        />
      )}

      {tab === "upgrade" && (
        <UpgradeAssistantPanel
          catalog={catalog}
          initialProfiles={initialExistingProfiles}
          authenticated={authenticated}
          market={market}
          retailers={retailers}
          dbOffers={dbOffers}
          fx={fx}
          builderParts={partsMap}
        />
      )}

      {tab === "power" && (
        <PowerCalculatorPanel
          key={market.country_code}
          catalog={catalog}
          partsMap={partsMap}
          market={market}
          onApplyPsu={(cat, slug) => {
            setPartsMap((prev) => ({ ...prev, [cat]: slug }));
          }}
          onApplySwaps={(parts) => {
            setPartsMap((prev) => ({ ...prev, ...parts }));
            switchTab("builder");
          }}
        />
      )}

      {tab === "performance" && (
        <PerformanceLabPanel
          catalog={catalog}
          partsMap={partsMap}
          benchmarks={benchmarks}
        />
      )}

      {tab === "bottleneck" && (
        <BottleneckAnalyzerPanel
          catalog={catalog}
          partsMap={partsMap}
          benchmarks={benchmarks}
          market={market}
          retailers={retailers}
          dbOffers={dbOffers}
          fx={fx}
          onApplyPart={(cat, slug) => {
            setPartsMap((prev) => ({ ...prev, [cat]: slug }));
            switchTab("builder");
          }}
        />
      )}

      {tab === "troubleshoot" && (
        <GuidedTroubleshooterPanel
          initialSessions={initialSessions}
          authenticated={authenticated}
        />
      )}

      {tab === "my-builds" && (
        <section className="my-builds-section" aria-label="My Saved PC Builds">
          {importNotice && <p className="auth-message auth-message-success" role="status">{importNotice}</p>}
          {savedBuilds.length === 0 ? (
            <div className="profile-learning-empty">
              <h2>No saved builds yet</h2>
              <p>Pick your parts in the PC Builder tab, give your build a name, and save it here anytime.</p>
              <button type="button" className="button button-primary" onClick={() => switchTab("builder")} style={{ marginTop: 12 }}>
                Open PC Builder
              </button>
            </div>
          ) : (
            <div className="my-builds-grid">
              {savedBuilds.map((b) => {
                const chosenBrands = Object.values(b.parts)
                  .map((slug) => (slug ? bySlug.get(slug) : undefined))
                  .filter(Boolean) as PcPartRecord[];
                const tone = b.compatibility_status === "ready" ? "success" : b.compatibility_status === "warnings" ? "warning" : "error";
                return (
                  <article className="saved-build-card" key={b.id}>
                    <div className="saved-build-head">
                      <div>
                        <h3>{b.name}</h3>
                        <small>Updated <LocalTime iso={b.updated_at} /></small>
                      </div>
                      <span className={`status-badge status-${tone}`}>{b.compatibility_status}</span>
                    </div>
                    {b.notes && <p className="saved-build-notes">{b.notes}</p>}
                    <div className="saved-build-stats">
                      <span><strong>{b.estimated_wattage}W</strong> est. draw</span>
                      <span><strong>{chosenBrands.length}</strong> {chosenBrands.length === 1 ? "part" : "parts"}</span>
                      {b.market_code && <span>{markets.find((m) => m.country_code === b.market_code)?.name ?? b.market_code} prices</span>}
                    </div>
                    <ul className="saved-build-parts">
                      {chosenBrands.map((p) => (
                        <li key={`${b.id}-${p.slug}`}>
                          <span className="brand-chip">{p.brand}</span> {p.model}
                        </li>
                      ))}
                    </ul>
                    <div className="saved-build-actions">
                      <button type="button" className="button button-primary" onClick={() => loadBuildIntoBuilder(b)}>
                        Load Build
                      </button>
                      <button type="button" className="button button-secondary" onClick={() => loadBuildIntoBuilder(b, true)}>
                        <Copy size={14} aria-hidden="true" /> Duplicate
                      </button>
                      <button type="button" className="icon-button" onClick={() => handleDeleteBuild(b.id)} aria-label={`Delete ${b.name}`}>
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
