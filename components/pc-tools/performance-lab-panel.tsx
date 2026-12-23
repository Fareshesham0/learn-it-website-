"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ExternalLink, Gauge, Monitor } from "lucide-react";
import { ExplainPopover } from "@/components/pc-tools/explain-popover";
import { BENCHMARK_TITLES } from "@/lib/data/benchmarks";
import { estimatePerformance } from "@/lib/pc-benchmarks";
import type { PcPartRecord } from "@/lib/pc-compatibility";
import type {
  BenchmarkRecord,
  BenchmarkResolution,
  UpscalingMode,
} from "@/lib/pc-tools-types";
import type { PcBuildPartsMap } from "@/lib/supabase/database.types";

const UPSCALING_OPTIONS: UpscalingMode[] = [
  "Native",
  "DLSS Quality",
  "FSR Quality",
  "XeSS Quality",
  "Frame Generation",
];

export function PerformanceLabPanel({
  catalog,
  partsMap,
  benchmarks,
}: {
  catalog: PcPartRecord[];
  partsMap: PcBuildPartsMap;
  benchmarks: BenchmarkRecord[];
}) {
  const [cpuSlug, setCpuSlug] = useState<string>(partsMap.cpu ?? "");
  const [gpuSlug, setGpuSlug] = useState<string>(partsMap.gpu ?? "");
  const [ramSlug, setRamSlug] = useState<string>(partsMap.ram ?? "");
  const [title, setTitle] = useState<string>("Cyberpunk 2077");
  const [resolution, setResolution] = useState<BenchmarkResolution>("1440p");
  const [preset, setPreset] = useState<string>("Ultra");
  const [upscaling, setUpscaling] = useState<UpscalingMode>("Native");
  const [nowMs] = useState(() => Date.now());

  const cpus = useMemo(() => catalog.filter((p) => p.category === "cpu"), [catalog]);
  const gpus = useMemo(() => catalog.filter((p) => p.category === "gpu"), [catalog]);
  const rams = useMemo(() => catalog.filter((p) => p.category === "ram"), [catalog]);

  const isBlender = title.includes("Blender") || title.includes("PugetBench");

  const result = useMemo(
    () =>
      estimatePerformance(
        {
          cpuSlug: cpuSlug || undefined,
          gpuSlug: gpuSlug || undefined,
          ramSlug: ramSlug || undefined,
          title,
          resolution: isBlender ? "Workstation" : resolution,
          preset,
          upscaling: isBlender ? "Native" : upscaling,
        },
        catalog,
        benchmarks,
      ),
    [cpuSlug, gpuSlug, ramSlug, title, isBlender, resolution, preset, upscaling, catalog, benchmarks],
  );

  const badgeMeta =
    result.confidence === "measured_reference"
      ? { cls: "is-ok", label: "Measured Reference" }
      : result.confidence === "modelled_estimate"
        ? { cls: "is-warn", label: "Modelled Estimate" }
        : { cls: "is-muted", label: "Data Unavailable" };

  return (
    <div className="pc-tools-panel">
      <div className="pc-tools-card">
        <div className="pc-tools-card-head">
          <div>
            <h2><Gauge size={18} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />Performance Lab</h2>
            <p>Estimate realistic FPS ranges and Blender scores from curated published benchmarks — never fabricated guarantees.</p>
          </div>
          <button
            type="button"
            className="pc-tools-handoff-btn"
            onClick={() => {
              setCpuSlug(partsMap.cpu ?? "");
              setGpuSlug(partsMap.gpu ?? "");
              setRamSlug(partsMap.ram ?? "");
            }}
          >
            Sync from PC Builder
          </button>
        </div>

        <div className="pc-tools-grid-3">
          <div className="pct-field">
            <label htmlFor="perf-cpu">CPU</label>
            <select id="perf-cpu" value={cpuSlug} onChange={(e) => setCpuSlug(e.target.value)}>
              <option value="">Not specified</option>
              {cpus.map((c) => <option key={c.slug} value={c.slug}>{c.brand} {c.model}</option>)}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="perf-gpu">GPU</label>
            <select id="perf-gpu" value={gpuSlug} onChange={(e) => setGpuSlug(e.target.value)}>
              <option value="">Integrated graphics only (no GPU)</option>
              {gpus.map((g) => <option key={g.slug} value={g.slug}>{g.brand} {g.model}</option>)}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="perf-ram">RAM</label>
            <select id="perf-ram" value={ramSlug} onChange={(e) => setRamSlug(e.target.value)}>
              <option value="">Default (16–32 GB)</option>
              {rams.map((r) => <option key={r.slug} value={r.slug}>{r.brand} {r.model}</option>)}
            </select>
          </div>
        </div>

        <div className="pc-tools-grid-4">
          <div className="pct-field">
            <label htmlFor="perf-title">Game / App</label>
            <select
              id="perf-title"
              value={title}
              onChange={(e) => {
                const next = e.target.value;
                setTitle(next);
                const meta = BENCHMARK_TITLES.find((t) => t.title === next);
                if (meta && !next.includes("Blender")) setPreset(meta.defaultPreset);
              }}
            >
              {BENCHMARK_TITLES.map((t) => (
                <option key={t.title} value={t.title}>{t.title}</option>
              ))}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="perf-res">Resolution</label>
            <select
              id="perf-res"
              disabled={isBlender}
              value={isBlender ? "Workstation" : resolution}
              onChange={(e) => setResolution(e.target.value as BenchmarkResolution)}
            >
              {isBlender ? (
                <option value="Workstation">{title.includes("PugetBench") ? "Workstation (Video)" : "Workstation (Cycles)"}</option>
              ) : (
                <>
                  <option value="1080p">1080p (Full HD)</option>
                  <option value="1440p">1440p (QHD)</option>
                  <option value="4K">4K (UHD)</option>
                </>
              )}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="perf-preset">Quality Preset</label>
            <select
              id="perf-preset"
              disabled={isBlender}
              value={preset}
              onChange={(e) => setPreset(e.target.value)}
            >
              {isBlender ? (
                <option value="Standard">{title.includes("PugetBench") ? "PugetBench Standard" : "Monster + Junkshop + Classroom"}</option>
              ) : (
                <>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Ultra">Ultra</option>
                </>
              )}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="perf-upscale">Upscaling / Frame Gen</label>
            <select
              id="perf-upscale"
              disabled={isBlender}
              value={isBlender ? "Native" : upscaling}
              onChange={(e) => setUpscaling(e.target.value as UpscalingMode)}
            >
              {UPSCALING_OPTIONS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {result.confidence === "unavailable" ? (
        <div className="pc-tools-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <AlertTriangle size={20} aria-hidden="true" />
            <strong>Benchmark Data Unavailable</strong>
            <span className={`pct-badge ${badgeMeta.cls}`}>{badgeMeta.label}</span>
          </div>
          <p style={{ margin: 0, color: "var(--color-text-muted)" }}>{result.unavailableReason}</p>
        </div>
      ) : (
        <>
          <div className="pc-tools-card">
            <div className="pc-tools-card-head">
              <div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <h3 style={{ margin: 0 }}>
                    {result.title} · {result.resolution} ({isBlender ? (title.includes("PugetBench") ? "Video Suite" : "Cycles") : `${result.preset} · ${result.upscaling}`})
                  </h3>
                  <span className={`pct-badge ${badgeMeta.cls}`}>{badgeMeta.label}</span>
                </div>
                {result.upscalingNote && (
                  <p style={{ marginTop: 6 }}>{result.upscalingNote}</p>
                )}
              </div>
              {result.monitorSuggestion && (
                <span className="pct-badge is-info">
                  <Monitor size={13} aria-hidden="true" /> Monitor match: {result.monitorSuggestion}
                </span>
              )}
            </div>

            {result.sourceRecord && (() => {
              const testedMs = Date.parse(result.sourceRecord.tested_at);
              const ageMonths = Number.isFinite(testedMs)
                ? Math.max(0, Math.floor((nowMs - testedMs) / (30.44 * 86_400_000)))
                : null;
              const isOlder = ageMonths === null || ageMonths >= 6;
              return (
                <div className={`perf-freshness-strip${isOlder ? " is-older" : ""}`} role="note">
                  <span className={`pct-badge ${isOlder ? "is-warn" : "is-ok"}`}>
                    {result.sourceRecord.sample_count} published review sample{result.sourceRecord.sample_count === 1 ? "" : "s"} · Small curated baseline
                  </span>
                  <span className={`pct-badge ${isOlder ? "is-warn" : "is-info"}`}>
                    Tested {result.sourceRecord.tested_at}
                    {ageMonths !== null ? ` (~${ageMonths} mo ago)` : ""}
                  </span>
                  <span className="pc-tools-market-meta">
                    {isOlder
                      ? "Older reference baseline — newer game patches & GPU drivers may shift FPS. Database covers 12 titles × 18 GPUs (576 entries)."
                      : "Curated published-review dataset (12 titles × 18 GPUs · 576 entries)."}
                  </span>
                </div>
              );
            })()}

            <div className="pc-tools-grid-4">
              <div className="pc-tools-stat">
                <span>Estimated Range</span>
                <strong>{result.rangeLow}–{result.rangeHigh} {result.metricUnit}</strong>
                <small>Midpoint: ~{result.rangeMid} {result.metricUnit}</small>
              </div>
              <div className="pc-tools-stat">
                <span>{isBlender ? "Workload Metric" : "1% Low FPS"}</span>
                <strong>{isBlender ? (title.includes("PugetBench") ? "Timeline + Encode" : "OptiX / HIP / oneAPI") : `${result.low1pctFps ?? "—"} FPS`}</strong>
                <small>{isBlender ? "Higher score = faster creator workflow" : "Smoothness floor"}</small>
              </div>
              <div className="pc-tools-stat">
                <span>Expected VRAM</span>
                <strong>{result.expectedVramGb ?? "—"} / {result.gpuVramGb ?? "—"} GB</strong>
                <small>
                  {result.vramStatus === "comfortable"
                    ? "Comfortable headroom"
                    : result.vramStatus === "tight"
                      ? "Tight — watch Ultra textures"
                      : result.vramStatus === "insufficient"
                        ? "Likely VRAM limited"
                        : "Check textures"}
                </small>
              </div>
              <div className="pc-tools-stat">
                <span>Utilization Profile</span>
                <strong style={{ fontSize: "0.95rem" }}>GPU: {result.gpuUtilizationLabel.split(" ")[0]}</strong>
                <small>CPU: {result.cpuUtilizationLabel}</small>
              </div>
            </div>

            {result.adjustmentsApplied.length > 0 && (
              <div className="pct-finding-card is-conditional">
                <strong>Modelled Adjustments Applied</strong>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: "0.84rem", color: "var(--color-text-muted)" }}>
                  {result.adjustmentsApplied.map((a) => <li key={a}>{a}</li>)}
                </ul>
              </div>
            )}

            {result.multiResolution.length > 0 && (
              <div className="perf-chart-wrap">
                <strong style={{ fontSize: "0.88rem" }}>Native Resolution Scaling ({result.title})</strong>
                <svg viewBox="0 0 540 165" style={{ width: "100%", height: "auto", marginTop: 8 }} role="img" aria-label="1080p vs 1440p vs 4K benchmark comparison chart">
                  {(() => {
                    const maxFps = Math.max(...result.multiResolution.map((m) => m.avgFps ?? 0), 60);
                    return result.multiResolution.map((pt, i) => {
                      const val = pt.avgFps ?? 0;
                      const barW = Math.round((val / maxFps) * 320);
                      const y = 18 + i * 48;
                      const active = pt.resolution === result.resolution;
                      return (
                        <g key={pt.resolution}>
                          <text x="10" y={y + 20} fontSize="13" fontWeight="700" fill="var(--color-text)">{pt.resolution}</text>
                          <rect x="78" y={y + 4} width="320" height="24" rx="7" fill="var(--color-progress-track)" />
                          <rect x="78" y={y + 4} width={barW} height="24" rx="7" fill={active ? "var(--color-primary)" : "#569682"} />
                          <text x="410" y={y + 21} fontSize="12.5" fontWeight="700" fill="var(--color-text)">
                            {val} FPS avg
                          </text>
                        </g>
                      );
                    });
                  })()}
                </svg>
              </div>
            )}

            {result.sourceRecord && (
              <div className="pct-finding-card is-compatible">
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                  <strong>Provenance &amp; Test Conditions</strong>
                  <a href={result.sourceRecord.source_url} target="_blank" rel="noopener noreferrer" className="source-inline-link">
                    {result.sourceRecord.source_publisher} <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </div>
                <small style={{ color: "var(--color-text-muted)" }}>
                  Test rig: {result.sourceRecord.test_cpu} · {result.sourceRecord.test_ram} · Driver: {result.sourceRecord.driver_version} · Version: {result.sourceRecord.app_version} · Samples: {result.sourceRecord.sample_count} · Date: {result.sourceRecord.tested_at}
                </small>
              </div>
            )}

            <ExplainPopover
              label="Why might my real FPS differ?"
              beginner={result.limitations.join(" ")}
              technical="1% low FPS captures the slowest 1% of frames (stutters). Average FPS alone can hide CPU frame-time spikes or VRAM swapping."
            />
          </div>
        </>
      )}
    </div>
  );
}
