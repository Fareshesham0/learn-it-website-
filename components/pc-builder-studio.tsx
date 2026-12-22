"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Box,
  Boxes,
  CheckCircle2,
  Copy,
  ExternalLink,
  Hammer,
  Layers,
  Save,
  Sparkles,
  Trash2,
  Wand2,
  XCircle,
  Zap,
} from "lucide-react";
import { deletePcBuildAction, savePcBuildAction, type SavedPcBuildRow } from "@/app/actions/builds";
import dynamic from "next/dynamic";

import {
  ALL_PART_CATEGORIES,
  evaluatePcBuild,
  generateQuickBuild,
  getPartTier,
  type PcPartRecord,
  type QuickBuildGoal,
} from "@/lib/pc-compatibility";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

// three.js is large — load the 3D canvas only in the browser, after the page is interactive.
const PcBuilderCanvas = dynamic(
  () => import("@/components/pc-builder-canvas").then((mod) => mod.PcBuilderCanvas),
  { ssr: false, loading: () => <div className="viewer-loading" aria-busy="true">Loading 3D view…</div> },
);

const LOCAL_BUILDS_KEY = "learn-it-guest-builds";

const DEFAULT_PARTS: PcBuildPartsMap = {
  cpu: "amd-ryzen-5-9600x",
  motherboard: "asus-tuf-b650-plus-wifi",
  gpu: "nvidia-rtx-5070-12gb",
  ram: "gskill-flare-x5-32gb-ddr5-6000",
  storage: "wd-black-sn850x-2tb",
  psu: "seasonic-focus-gx-750-atx3",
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

const BUDGET_PRESETS = [650, 1000, 1500, 2200, 3500];

const GOAL_OPTIONS: { value: QuickBuildGoal; label: string }[] = [
  { value: "gaming", label: "Gaming" },
  { value: "office", label: "Study / Office" },
  { value: "creator", label: "Creator" },
  { value: "compact", label: "Mini-ITX" },
];

function formatSpecsLine(part: PcPartRecord): string {
  const s = part.specs;
  if (part.category === "cpu") return `${s.socket} · ${s.cores}C/${s.threads}T · ${s.boostClockGhz} GHz · ${s.tdpW}W TDP${s.integratedGraphics ? " · iGPU" : " · No iGPU"}`;
  if (part.category === "motherboard") return `${s.socket} · ${s.chipset} · ${s.formFactor} · ${s.ramType} (${s.ramSlots} slots) · ${s.m2Slots}× M.2`;
  if (part.category === "gpu") return `${s.vramGb}GB ${s.vramType} · ${s.lengthMm}mm · ${s.tdpW}W · Rec ${s.recommendedPsuW}W PSU · ${s.powerConnector}`;
  if (part.category === "ram") return `${s.capacityGb}GB (${s.modules}×) · ${s.ramType}-${s.speedMt} ${s.casLatency}`;
  if (part.category === "storage") return `${s.interface} · ${s.storageFormFactor} · ${s.capacityGb && s.capacityGb >= 1000 ? `${s.capacityGb / 1000}TB` : `${s.capacityGb}GB`} · ${s.readMbps} MB/s`;
  if (part.category === "psu") return `${s.wattage}W · ${s.psuFormFactor} · ${s.efficiency}${s.atx3 ? " · ATX 3.x" : ""}`;
  if (part.category === "cooler") return `${s.coolerType} · ${s.coolerType === "Air" ? `${s.heightMm}mm tall` : `${s.radiatorMm}mm AIO`} · Up to ${s.maxTdpW}W`;
  if (part.category === "case") return `${s.formFactor} · GPU ≤${s.maxGpuLengthMm}mm · Cooler ≤${s.maxCoolerHeightMm}mm · PSU: ${(s.supportedPsuFormFactors ?? []).join("/")}`;
  return "";
}

export function PcBuilderStudio({
  catalog,
  initialBuilds,
  authenticated,
  loadBuildId,
}: {
  catalog: PcPartRecord[];
  initialBuilds: SavedPcBuildRow[];
  authenticated: boolean;
  loadBuildId?: string;
}) {
  const [tab, setTab] = useState<"builder" | "my-builds">("builder");
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [showGlass, setShowGlass] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<PcPartCategory>("cpu");
  const [compatibleOnly, setCompatibleOnly] = useState(false);
  const [brandFilter, setBrandFilter] = useState("All");
  const [partsMap, setPartsMap] = useState<PcBuildPartsMap>(DEFAULT_PARTS);
  const [budgetInput, setBudgetInput] = useState("1500");
  const [quickGoal, setQuickGoal] = useState<QuickBuildGoal>("gaming");
  const [quickResultNote, setQuickResultNote] = useState<string | null>(null);
  const [savedBuilds, setSavedBuilds] = useState<SavedPcBuildRow[]>(initialBuilds);
  const [buildName, setBuildName] = useState("Sweet-Spot 1440p Gaming");
  const [buildNotes, setBuildNotes] = useState("");
  const [saveMessage, setSaveMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingBuildId, setEditingBuildId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!authenticated) {
      queueMicrotask(() => {
        try {
          const raw = window.localStorage.getItem(LOCAL_BUILDS_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as SavedPcBuildRow[];
            setSavedBuilds(parsed);
            if (loadBuildId) {
              const hit = parsed.find((b) => b.id === loadBuildId);
              if (hit) {
                setPartsMap(hit.parts);
                setBuildName(hit.name);
                setBuildNotes(hit.notes ?? "");
                setEditingBuildId(hit.id);
              }
            }
          }
        } catch {
          // Ignore.
        }
      });
      return;
    }
    if (!loadBuildId) return;
    const match = initialBuilds.find((b) => b.id === loadBuildId);
    if (match) {
      queueMicrotask(() => {
        setPartsMap(match.parts);
        setBuildName(match.name);
        setBuildNotes(match.notes ?? "");
        setEditingBuildId(match.id);
      });
    }
  }, [authenticated, initialBuilds, loadBuildId]);

  const bySlug = useMemo(() => new Map(catalog.map((p) => [p.slug, p])), [catalog]);
  const report = useMemo(() => evaluatePcBuild(partsMap, catalog), [partsMap, catalog]);

  const categoryParts = useMemo(
    () => catalog.filter((p) => p.category === selectedCategory),
    [catalog, selectedCategory],
  );
  const brands = useMemo(
    () => ["All", ...Array.from(new Set(categoryParts.map((p) => p.brand)))],
    [categoryParts],
  );

  const visibleParts = useMemo(() => {
    return categoryParts.filter((part) => {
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
  }, [categoryParts, brandFilter, compatibleOnly, partsMap, selectedCategory, catalog]);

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

    if (authenticated) {
      const res = await savePcBuildAction({
        id: editingBuildId,
        name: cleanName,
        notes: buildNotes,
        parts: partsMap,
      });
      setSaving(false);
      setSaveMessage({ ok: res.ok, text: res.message });
      if (res.ok && res.build) {
        setSavedBuilds((prev) => {
          const filtered = prev.filter((b) => b.id !== res.build!.id);
          return [res.build!, ...filtered];
        });
        setEditingBuildId(res.build.id);
      }
      return;
    }

    // Guest localStorage persistence
    const now = new Date().toISOString();
    const localBuild: SavedPcBuildRow = {
      id: editingBuildId ?? `local-${Date.now()}`,
      name: cleanName,
      notes: buildNotes.trim() || null,
      parts: { ...partsMap },
      compatibility_status: report.status,
      estimated_wattage: report.estimatedWattage,
      total_price_usd: report.totalPriceUsd,
      created_at: now,
      updated_at: now,
    };
    setSavedBuilds((prev) => {
      const next = [localBuild, ...prev.filter((b) => b.id !== localBuild.id)];
      try {
        window.localStorage.setItem(LOCAL_BUILDS_KEY, JSON.stringify(next));
      } catch {
        // Ignore.
      }
      return next;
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
      const res = await deletePcBuildAction(id);
      if (!res.ok) return;
    }
    setSavedBuilds((prev) => {
      const next = prev.filter((b) => b.id !== id);
      if (!authenticated) {
        try {
          window.localStorage.setItem(LOCAL_BUILDS_KEY, JSON.stringify(next));
        } catch {
          // Ignore.
        }
      }
      return next;
    });
    if (editingBuildId === id) setEditingBuildId(undefined);
  };

  const loadBuildIntoBuilder = (b: SavedPcBuildRow, asCopy = false) => {
    setPartsMap(b.parts);
    setBuildName(asCopy ? `${b.name} (Copy)` : b.name);
    setBuildNotes(b.notes ?? "");
    setEditingBuildId(asCopy ? undefined : b.id);
    setSaveMessage(null);
    setTab("builder");
  };

  const activeCategoryMeta = ALL_PART_CATEGORIES.find((c) => c.key === selectedCategory)!;
  const psuWattage = partsMap.psu ? bySlug.get(partsMap.psu)?.specs.wattage ?? 0 : 0;
  const loadPct = psuWattage > 0 ? Math.min(100, Math.round((report.estimatedWattage / psuWattage) * 100)) : 0;
  const selectedPartCount = Object.values(partsMap).filter(Boolean).length;

  const handleQuickBuild = () => {
    const parsed = Number(budgetInput);
    const result = generateQuickBuild(parsed, quickGoal, catalog);
    setPartsMap(result.parts);
    setBuildName(result.name);
    setBuildNotes(result.summary);
    setBudgetInput(String(result.targetBudgetUsd));
    setEditingBuildId(undefined);
    setSaveMessage(null);
    const cpu = result.parts.cpu ? bySlug.get(result.parts.cpu) : undefined;
    const gpu = result.parts.gpu ? bySlug.get(result.parts.gpu) : undefined;
    const combo = [
      cpu ? `${cpu.brand} ${cpu.model}` : null,
      gpu ? `${gpu.brand} ${gpu.model}` : "Integrated Graphics",
    ]
      .filter(Boolean)
      .join(" + ");
    setQuickResultNote(`${result.tierLabel}: ${combo} — ${result.summary}`);
  };

  return (
    <div className="pc-builder-studio">
      <div className="builder-top-row">
        <div className="studio-mode-bar" role="tablist" aria-label="PC Builder view">
          <button type="button" role="tab" aria-selected={tab === "builder"} className={`studio-tab${tab === "builder" ? " is-active" : ""}`} onClick={() => setTab("builder")}>
            <Hammer size={16} aria-hidden="true" /> PC Builder
          </button>
          <button type="button" role="tab" aria-selected={tab === "my-builds"} className={`studio-tab${tab === "my-builds" ? " is-active" : ""}`} onClick={() => setTab("my-builds")}>
            <Boxes size={16} aria-hidden="true" /> My Builds ({savedBuilds.length})
          </button>
        </div>

        {tab === "builder" && (
          <div className="preset-bar">
            <button
              type="button"
              className="filter-chip is-demo-chip"
              onClick={() => {
                setPartsMap(BROKEN_DEMO_PARTS);
                setBuildName("Broken Build Demo (Try Auto-Fix!)");
                setEditingBuildId(undefined);
                setSaveMessage(null);
                setQuickResultNote(null);
              }}
            >
              Try Broken Build (Demo Auto-Fix)
            </button>
          </div>
        )}
      </div>

      {tab === "builder" ? (
        <>
          <section className="quick-build-panel" aria-label="Quick Build by Budget">
            <div className="quick-build-head">
              <div className="quick-build-title">
                <Sparkles size={20} aria-hidden="true" />
                <div>
                  <h2>Quick Build by Budget</h2>
                  <p>
                    Enter your target budget &amp; goal to auto-pick a compatible build from real branded parts.
                    Prices vary by store &amp; region — check local retailers for live pricing.
                  </p>
                </div>
              </div>
            </div>
            <form
              className="quick-build-controls"
              onSubmit={(e) => {
                e.preventDefault();
                handleQuickBuild();
              }}
            >
              <div className="quick-build-field">
                <label htmlFor="quick-budget-input" className="quick-build-label">Target Budget (USD)</label>
                <div className="quick-budget-row">
                  <div className="quick-budget-input-wrap">
                    <span aria-hidden="true">$</span>
                    <input
                      id="quick-budget-input"
                      type="number"
                      min={450}
                      max={6000}
                      step={50}
                      value={budgetInput}
                      onChange={(e) => setBudgetInput(e.target.value)}
                      aria-label="Target budget in USD"
                    />
                  </div>
                  <div className="quick-budget-presets" role="group" aria-label="Budget presets">
                    {BUDGET_PRESETS.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        className={`filter-chip${Number(budgetInput) === amount ? " is-active" : ""}`}
                        onClick={() => setBudgetInput(String(amount))}
                      >
                        ${amount.toLocaleString()}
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
            {quickResultNote && (
              <div className="quick-build-feedback" role="status">
                <strong>Quick Build ready:</strong>
                <span>{quickResultNote}</span>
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
                <strong>{selectedPartCount}/8</strong>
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
              {report.issues.map((issue) => (
                <div className={`compat-issue-card is-${issue.severity}`} key={issue.id}>
                  <div className="compat-issue-copy">
                    <span className={`status-badge status-${issue.severity === "error" ? "error" : "warning"}`}>
                      {issue.severity === "error" ? "Fix needed" : "Warning"}
                    </span>
                    <strong>{issue.title}</strong>
                    <p>{issue.detail}</p>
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
              ))}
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
                {viewMode === "3d" && (
                  <button type="button" className={`filter-chip${showGlass ? " is-active" : ""}`} onClick={() => setShowGlass((g) => !g)}>
                    Glass Side Panel
                  </button>
                )}
              </div>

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
                }}
              />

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
                      setPartsMap({});
                      setSaveMessage(null);
                      setQuickResultNote(null);
                    }}
                  >
                    Clear All
                  </button>
                </div>
                {saveMessage && (
                  <p className={`auth-message auth-message-${saveMessage.ok ? "success" : "error"}`} role="status">
                    {saveMessage.text}{" "}
                    {!authenticated && <Link href="/login" style={{ textDecoration: "underline" }}>Sign in</Link>}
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
                  <small>{visibleParts.length} options with verified official specs</small>
                </div>
                <div className="parts-toolbar-filters">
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
                {selectedCategory === "gpu" && partsMap.gpu && (
                  <button
                    type="button"
                    className="part-option-card is-remove"
                    onClick={() => setPartsMap((prev) => {
                      const next = { ...prev };
                      delete next.gpu;
                      return next;
                    })}
                  >
                    Use CPU integrated graphics only (remove GPU)
                  </button>
                )}
                {visibleParts.map((part) => {
                  const isPicked = partsMap[selectedCategory] === part.slug;
                  const tier = getPartTier(part);
                  const tierSlug = tier.toLowerCase().replace(/\s+/g, "-");
                  return (
                    <article key={part.id} className={`part-option-card${isPicked ? " is-picked" : ""}`}>
                      <div className="part-option-head">
                        <div className="part-brand-row">
                          <span className="brand-chip">{part.brand}</span>
                          <strong>{part.model}</strong>
                        </div>
                        <span className={`part-tier-badge is-${tierSlug}`}>{tier}</span>
                      </div>
                      <p className="part-specs-line">{formatSpecsLine(part)}</p>
                      <p className="part-summary">{part.summary}</p>
                      <div className="part-option-foot">
                        <a href={part.official_url} target="_blank" rel="noopener noreferrer" className="source-inline-link">
                          Official specs <ExternalLink size={12} aria-hidden="true" />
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
                    No parts match that filter. Turn off &ldquo;Compatible only&rdquo; to see every brand and test our Auto-Fix suggestions!
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      ) : (
        <section className="my-builds-section" aria-label="My Saved PC Builds">
          {savedBuilds.length === 0 ? (
            <div className="profile-learning-empty">
              <h3>No saved builds yet</h3>
              <p>Pick your parts in the PC Builder tab, give your build a name, and save it here anytime.</p>
              <button type="button" className="button button-primary" onClick={() => setTab("builder")} style={{ marginTop: 12 }}>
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
                        <small>Updated {new Date(b.updated_at).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}</small>
                      </div>
                      <span className={`status-badge status-${tone}`}>{b.compatibility_status}</span>
                    </div>
                    {b.notes && <p className="saved-build-notes">{b.notes}</p>}
                    <div className="saved-build-stats">
                      <span><strong>{b.estimated_wattage}W</strong> est. draw</span>
                      <span><strong>{chosenBrands.length}</strong> parts</span>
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
