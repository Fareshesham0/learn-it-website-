"use client";

import { useMemo, useState } from "react";
import { Activity, CheckCircle2, Info } from "lucide-react";
import { ExplainPopover } from "@/components/pc-tools/explain-popover";
import { analyzeBottleneck, WORKLOAD_OPTIONS } from "@/lib/pc-bottleneck";
import type { PcPartRecord } from "@/lib/pc-compatibility";
import { formatMoney } from "@/lib/pc-pricing";
import type {
  BenchmarkRecord,
  BottleneckLimiter,
  BottleneckWorkload,
  ExchangeRateInfo,
  MarketConfig,
  ProductOfferRecord,
  RetailerConfig,
} from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

const LIMITER_BADGE: Record<BottleneckLimiter, { cls: string; label: string }> = {
  balanced: { cls: "is-ok", label: "Balanced" },
  cpu_limited: { cls: "is-warn", label: "CPU-Limited" },
  gpu_limited: { cls: "is-info", label: "GPU-Limited" },
  vram_limited: { cls: "is-err", label: "VRAM-Limited" },
  memory_limited: { cls: "is-warn", label: "RAM-Limited" },
  storage_limited: { cls: "is-info", label: "Storage-Limited" },
};

export function BottleneckAnalyzerPanel({
  catalog,
  partsMap,
  benchmarks,
  market,
  retailers,
  dbOffers,
  fx,
  onApplyPart,
}: {
  catalog: PcPartRecord[];
  partsMap: PcBuildPartsMap;
  benchmarks: BenchmarkRecord[];
  market: MarketConfig;
  retailers: RetailerConfig[];
  dbOffers: ProductOfferRecord[];
  fx: ExchangeRateInfo;
  onApplyPart: (cat: PcPartCategory, slug: string) => void;
}) {
  const [cpuSlug, setCpuSlug] = useState(partsMap.cpu ?? "");
  const [gpuSlug, setGpuSlug] = useState(partsMap.gpu ?? "");
  const [ramSlug, setRamSlug] = useState(partsMap.ram ?? "");
  const [storageSlug, setStorageSlug] = useState(partsMap.storage ?? "");
  const [workload, setWorkload] = useState<BottleneckWorkload>("aaa_gaming");
  const [resolution, setResolution] = useState<"1080p" | "1440p" | "4K">("1440p");

  const cpus = useMemo(() => catalog.filter((p) => p.category === "cpu"), [catalog]);
  const gpus = useMemo(() => catalog.filter((p) => p.category === "gpu"), [catalog]);
  const rams = useMemo(() => catalog.filter((p) => p.category === "ram"), [catalog]);
  const ssds = useMemo(() => catalog.filter((p) => p.category === "storage"), [catalog]);

  const result = useMemo(
    () =>
      analyzeBottleneck(
        {
          cpuSlug: cpuSlug || undefined,
          gpuSlug: gpuSlug || undefined,
          ramSlug: ramSlug || undefined,
          storageSlug: storageSlug || undefined,
          workload,
          resolution,
        },
        catalog,
        benchmarks,
        market,
        retailers,
        dbOffers,
        fx,
      ),
    [cpuSlug, gpuSlug, ramSlug, storageSlug, workload, resolution, catalog, benchmarks, market, retailers, dbOffers, fx],
  );

  const workloadShifts = useMemo(() => {
    const presets: { key: string; label: string; wl: BottleneckWorkload; res: "1080p" | "1440p" | "4K" }[] = [
      { key: "esports-1080", label: "Esports · 1080p", wl: "esports", res: "1080p" },
      { key: "aaa-1440", label: "AAA · 1440p", wl: "aaa_gaming", res: "1440p" },
      { key: "rt-4k", label: "Heavy RT · 4K", wl: "ray_tracing_4k", res: "4K" },
      { key: "local-ai", label: "Local AI", wl: "local_ai", res: "1440p" },
    ];
    return presets.map((p) => ({
      ...p,
      analysis: analyzeBottleneck(
        {
          cpuSlug: cpuSlug || undefined,
          gpuSlug: gpuSlug || undefined,
          ramSlug: ramSlug || undefined,
          storageSlug: storageSlug || undefined,
          workload: p.wl,
          resolution: p.res,
        },
        catalog,
        benchmarks,
        market,
        retailers,
        dbOffers,
        fx,
      ),
    }));
  }, [cpuSlug, gpuSlug, ramSlug, storageSlug, catalog, benchmarks, market, retailers, dbOffers, fx]);

  const badge = LIMITER_BADGE[result.limiter];

  return (
    <div className="pc-tools-panel">
      <div className="pc-tools-card">
        <div className="pc-tools-card-head">
          <div>
            <h2><Activity size={18} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />Bottleneck Analyzer &amp; Explainer</h2>
            <p>Workload- and resolution-aware balance analysis — no misleading single &ldquo;universal bottleneck %&rdquo; numbers.</p>
          </div>
          <button
            type="button"
            className="pc-tools-handoff-btn"
            onClick={() => {
              setCpuSlug(partsMap.cpu ?? "");
              setGpuSlug(partsMap.gpu ?? "");
              setRamSlug(partsMap.ram ?? "");
              setStorageSlug(partsMap.storage ?? "");
            }}
          >
            Sync from PC Builder
          </button>
        </div>

        <div className="pc-tools-grid-4">
          <div className="pct-field">
            <label htmlFor="bn-cpu">CPU</label>
            <select id="bn-cpu" value={cpuSlug} onChange={(e) => setCpuSlug(e.target.value)}>
              <option value="">Not set</option>
              {cpus.map((c) => <option key={c.slug} value={c.slug}>{c.brand} {c.model}</option>)}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="bn-gpu">GPU</label>
            <select id="bn-gpu" value={gpuSlug} onChange={(e) => setGpuSlug(e.target.value)}>
              <option value="">Integrated graphics only</option>
              {gpus.map((g) => <option key={g.slug} value={g.slug}>{g.brand} {g.model}</option>)}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="bn-ram">RAM</label>
            <select id="bn-ram" value={ramSlug} onChange={(e) => setRamSlug(e.target.value)}>
              <option value="">Default</option>
              {rams.map((r) => <option key={r.slug} value={r.slug}>{r.brand} {r.model}</option>)}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="bn-ssd">Storage</label>
            <select id="bn-ssd" value={storageSlug} onChange={(e) => setStorageSlug(e.target.value)}>
              <option value="">Default</option>
              {ssds.map((s) => <option key={s.slug} value={s.slug}>{s.brand} {s.model}</option>)}
            </select>
          </div>
        </div>

        <div className="pc-tools-grid-2">
          <div className="pct-field">
            <label htmlFor="bn-workload">Workload</label>
            <select id="bn-workload" value={workload} onChange={(e) => setWorkload(e.target.value as BottleneckWorkload)}>
              {WORKLOAD_OPTIONS.map((w) => (
                <option key={w.value} value={w.value}>{w.label}</option>
              ))}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="bn-res">Target Resolution</label>
            <select id="bn-res" value={resolution} onChange={(e) => setResolution(e.target.value as "1080p" | "1440p" | "4K")}>
              <option value="1080p">1080p (Full HD)</option>
              <option value="1440p">1440p (QHD)</option>
              <option value="4K">4K (UHD)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="pc-tools-card" aria-label="Visual workload shift comparison">
        <div className="pc-tools-card-head">
          <div>
            <h3 style={{ margin: 0 }}>How Limitations Shift Across Workloads</h3>
            <p style={{ marginTop: 4 }}>Click any workload card to switch and compare CPU vs GPU vs VRAM/RAM demand for your exact parts.</p>
          </div>
          <div className="bn-legend">
            <span><i className="bn-dot is-cpu" /> CPU</span>
            <span><i className="bn-dot is-gpu" /> GPU</span>
            <span><i className="bn-dot is-mem" /> RAM / VRAM</span>
          </div>
        </div>
        <div className="bn-shift-grid">
          {workloadShifts.map((ws) => {
            const isActive = workload === ws.wl && (ws.wl === "local_ai" || resolution === ws.res);
            const wsBadge = LIMITER_BADGE[ws.analysis.limiter];
            return (
              <button
                key={ws.key}
                type="button"
                className={`bn-shift-card${isActive ? " is-active" : ""}`}
                onClick={() => {
                  setWorkload(ws.wl);
                  setResolution(ws.res);
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap", width: "100%" }}>
                  <strong>{ws.label}</strong>
                  <span className={`pct-badge ${wsBadge.cls}`}>{wsBadge.label}</span>
                </div>
                <div className="bn-shift-bars">
                  <div className="bn-mini-row">
                    <span>CPU</span>
                    <div className="pct-meter-track"><div className="bn-fill is-cpu" style={{ width: `${ws.analysis.cpuDemandScore}%` }} /></div>
                    <small>{ws.analysis.cpuDemandScore}</small>
                  </div>
                  <div className="bn-mini-row">
                    <span>GPU</span>
                    <div className="pct-meter-track"><div className="bn-fill is-gpu" style={{ width: `${ws.analysis.gpuDemandScore}%` }} /></div>
                    <small>{ws.analysis.gpuDemandScore}</small>
                  </div>
                  <div className="bn-mini-row">
                    <span>MEM</span>
                    <div className="pct-meter-track"><div className="bn-fill is-mem" style={{ width: `${ws.analysis.memoryDemandScore}%` }} /></div>
                    <small>{ws.analysis.memoryDemandScore}</small>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pc-tools-card">
        <div className="pc-tools-card-head">
          <div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <h3 style={{ margin: 0 }}>{result.limiterTitle}</h3>
              <span className={`pct-badge ${badge.cls}`}>{badge.label}</span>
              <span className="pct-badge is-muted">
                {result.evidenceBasis === "measured_and_heuristic" ? "Benchmarks + Heuristics" : "Heuristic Guidance"}
              </span>
            </div>
            <p style={{ marginTop: 6 }}>{result.summary}</p>
          </div>
        </div>

        <div className="pc-tools-grid-2">
          {[
            { label: "CPU Demand", score: result.cpuDemandScore, cls: result.limiter === "cpu_limited" ? "is-warn" : "" },
            { label: "GPU Demand", score: result.gpuDemandScore, cls: result.limiter === "gpu_limited" ? "is-info" : "" },
            { label: "RAM / VRAM Pressure", score: result.memoryDemandScore, cls: result.limiter === "vram_limited" || result.limiter === "memory_limited" ? "is-err" : "" },
            { label: "Storage I/O Pressure", score: result.storageDemandScore, cls: result.limiter === "storage_limited" ? "is-info" : "" },
          ].map((m) => (
            <div key={m.label} style={{ display: "grid", gap: 5 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem" }}>
                <strong>{m.label}</strong>
                <span style={{ color: "var(--color-text-muted)" }}>
                  {m.score >= 82 ? "Very High" : m.score >= 60 ? "High" : m.score >= 38 ? "Moderate" : "Low"}
                </span>
              </div>
              <div className="pct-meter-track">
                <div className={`pct-meter-fill ${m.cls}`} style={{ width: `${m.score}%` }} />
              </div>
            </div>
          ))}
        </div>

        {result.upgradeAdvice ? (
          <div className="pct-finding-card is-conditional">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div>
                <strong><Info size={15} style={{ display: "inline", marginRight: 5 }} aria-hidden="true" />Optional Upgrade Worth Considering: {result.upgradeAdvice.suggestedLabel}</strong>
                <div className="pc-tools-market-meta">Replaces {result.upgradeAdvice.currentLabel}</div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {result.upgradeAdvice.estimatedPriceLocal !== null && (
                  <strong>{formatMoney(result.upgradeAdvice.estimatedPriceLocal, market.currency_code, market.currency_symbol)}</strong>
                )}
                <button
                  type="button"
                  className="pc-tools-handoff-btn"
                  onClick={() => onApplyPart(result.upgradeAdvice!.category, result.upgradeAdvice!.suggestedSlug)}
                >
                  Apply to Build
                </button>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: "0.86rem" }}><strong>Expected benefit:</strong> {result.upgradeAdvice.expectedBenefit}</p>
            <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--color-text-muted)" }}><strong>Trade-off:</strong> {result.upgradeAdvice.tradeOff}</p>
          </div>
        ) : (
          <div className="pct-finding-card is-compatible">
            <strong><CheckCircle2 size={15} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />{result.limiter === "balanced" || result.limiter === "gpu_limited" ? "No upgrade needed for this workload" : "Nothing in our parts list would clearly help here"}</strong>
            <small style={{ color: "var(--color-text-muted)" }}>Spending more here would give minimal benefit compared to saving your budget or upgrading your monitor/peripherals.</small>
          </div>
        )}

        <div>
          <strong style={{ fontSize: "0.9rem" }}>How This Exact Pairing Shifts Across Workloads</strong>
          <div className="pc-tools-grid-4" style={{ marginTop: 8 }}>
            {result.crossWorkloadMatrix.map((cell) => {
              const b = LIMITER_BADGE[cell.limiter];
              return (
                <div key={`${cell.workload}-${cell.resolution}`} className="pc-tools-stat">
                  <span>{cell.workloadLabel} · {cell.resolution}</span>
                  <div><span className={`pct-badge ${b.cls}`}>{b.label}</span></div>
                  <small>{cell.shortReason}</small>
                </div>
              );
            })}
          </div>
        </div>

        <ExplainPopover
          label="Why don't we show a single 'bottleneck percentage'?"
          beginner={result.uncertaintyNote}
          technical={`Conditions evaluated: ${result.conditions.join(" | ")}.`}
        />
      </div>
    </div>
  );
}
