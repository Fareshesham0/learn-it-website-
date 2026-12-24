"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRightLeft, CheckCircle2, PlugZap, Zap } from "lucide-react";
import { ExplainPopover } from "@/components/pc-tools/explain-popover";
import { estimateSystemPower } from "@/lib/pc-power";
import type { PcPartRecord } from "@/lib/pc-compatibility";
import type { HeadroomPolicy, MarketConfig, PowerEstimateResult } from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

type ChangeSnapshot = {
  changedLabel: string;
  prevResult: PowerEstimateResult;
};

export function PowerCalculatorPanel({
  catalog,
  partsMap,
  market,
  onApplyPsu,
  onApplySwaps,
}: {
  catalog: PcPartRecord[];
  partsMap: PcBuildPartsMap;
  market: MarketConfig;
  onApplyPsu: (cat: PcPartCategory, slug: string) => void;
  /** Sets the three parts at once; undefined takes that part out. */
  onApplySwaps: (parts: Pick<PcBuildPartsMap, "cpu" | "gpu" | "psu">) => void;
}) {
  const [cpuOverride, setCpuOverride] = useState<string>(partsMap.cpu ?? "");
  const [gpuOverride, setGpuOverride] = useState<string>(partsMap.gpu ?? "");
  const [psuOverride, setPsuOverride] = useState<string>(partsMap.psu ?? "");
  const [headroomPolicy, setHeadroomPolicy] = useState<HeadroomPolicy>("standard_25");
  const [extraDrives, setExtraDrives] = useState(0);
  const [extraFans, setExtraFans] = useState(0);
  const [activeHours, setActiveHours] = useState(4);
  const [idleHours, setIdleHours] = useState(4);
  const [daysPerMonth, setDaysPerMonth] = useState(30);
  const [tariff, setTariff] = useState<number>(market.default_kwh_rate);
  const [changeSnapshot, setChangeSnapshot] = useState<ChangeSnapshot | null>(null);

  const cpus = useMemo(() => catalog.filter((p) => p.category === "cpu"), [catalog]);
  const gpus = useMemo(() => catalog.filter((p) => p.category === "gpu"), [catalog]);
  const psus = useMemo(() => catalog.filter((p) => p.category === "psu"), [catalog]);

  const effectiveParts: PcBuildPartsMap = useMemo(
    () => ({
      ...partsMap,
      cpu: cpuOverride || undefined,
      gpu: gpuOverride || undefined,
      psu: psuOverride || undefined,
    }),
    [partsMap, cpuOverride, gpuOverride, psuOverride],
  );

  const result = useMemo(
    () =>
      estimateSystemPower({
        partsMap: effectiveParts,
        catalog,
        extraDrives,
        extraFans,
        headroomPolicy,
        electricityTariff: tariff,
        currencySymbol: market.currency_symbol,
        activeHoursPerDay: activeHours,
        idleHoursPerDay: idleHours,
        daysPerMonth,
      }),
    [effectiveParts, catalog, extraDrives, extraFans, headroomPolicy, tariff, market.currency_symbol, activeHours, idleHours, daysPerMonth],
  );

  const captureChange = (label: string) => {
    setChangeSnapshot({ changedLabel: label, prevResult: result });
  };

  const hasOverrides =
    (cpuOverride || undefined) !== partsMap.cpu ||
    (gpuOverride || undefined) !== partsMap.gpu ||
    (psuOverride || undefined) !== partsMap.psu;

  const delta = useMemo(() => {
    if (!changeSnapshot) return null;
    const prev = changeSnapshot.prevResult;
    const peakDiff = result.peakDcW - prev.peakDcW;
    const recDiff = result.recommendedPsuW - prev.recommendedPsuW;
    const loadDiff =
      result.psuLoadPctPeak !== null && prev.psuLoadPctPeak !== null
        ? result.psuLoadPctPeak - prev.psuLoadPctPeak
        : null;
    const costDiff = Math.round((result.electricity.monthlyCost - prev.electricity.monthlyCost) * 100) / 100;
    const prevConn = new Set(prev.connectorRequirements.map((c) => c.connector));
    const addedConn = result.connectorRequirements
      .filter((c) => !prevConn.has(c.connector))
      .map((c) => `${c.quantity} ${c.connector}`);
    return { peakDiff, recDiff, loadDiff, costDiff, addedConn, label: changeSnapshot.changedLabel };
  }, [changeSnapshot, result]);

  const loadPct = result.psuLoadPctPeak ?? 0;
  const meterClass = result.psuCheck === "underpowered" || result.psuCheck === "form_factor_error"
    ? "is-err"
    : result.psuCheck === "connector_warning" || loadPct > 80
      ? "is-warn"
      : "";

  return (
    <div className="pc-tools-panel">
      <div className="pc-tools-card">
        <div className="pc-tools-card-head">
          <div>
            <h2><Zap size={18} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />PSU &amp; Power Calculator</h2>
            <p>Swap GPUs, CPUs, or PSUs right here to see exactly how peak draw, recommended wattage, connectors, and electricity cost change.</p>
          </div>
          <div className="pct-field">
            <label htmlFor="headroom-policy">Headroom policy</label>
            <select
              id="headroom-policy"
              value={headroomPolicy}
              onChange={(e) => {
                captureChange("Headroom policy");
                setHeadroomPolicy(e.target.value as HeadroomPolicy);
              }}
            >
              <option value="standard_25">Standard (+25% headroom)</option>
              <option value="quiet_40">Quiet / Best Efficiency (+40%)</option>
              <option value="future_upgrade_50">Future GPU Upgrade (+50%)</option>
            </select>
          </div>
        </div>

        <div className="pc-tools-grid-3">
          <div className="pct-field">
            <label htmlFor="pwr-cpu">Quick-swap CPU</label>
            <select
              id="pwr-cpu"
              value={cpuOverride}
              onChange={(e) => {
                const picked = cpus.find((c) => c.slug === e.target.value);
                captureChange(`CPU → ${picked ? `${picked.brand} ${picked.model}` : "None"}`);
                setCpuOverride(e.target.value);
              }}
            >
              <option value="">None</option>
              {cpus.map((c) => (
                <option key={c.slug} value={c.slug}>{c.brand} {c.model} ({c.specs.tdpW}W TDP)</option>
              ))}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="pwr-gpu">Quick-swap GPU</label>
            <select
              id="pwr-gpu"
              value={gpuOverride}
              onChange={(e) => {
                const picked = gpus.find((g) => g.slug === e.target.value);
                captureChange(`GPU → ${picked ? `${picked.brand} ${picked.model}` : "Integrated Graphics"}`);
                setGpuOverride(e.target.value);
              }}
            >
              <option value="">Integrated graphics only</option>
              {gpus.map((g) => (
                <option key={g.slug} value={g.slug}>{g.brand} {g.model} ({g.specs.tdpW}W)</option>
              ))}
            </select>
          </div>
          <div className="pct-field">
            <label htmlFor="pwr-psu">Quick-swap PSU</label>
            <select
              id="pwr-psu"
              value={psuOverride}
              onChange={(e) => {
                const picked = psus.find((p) => p.slug === e.target.value);
                captureChange(`PSU → ${picked ? `${picked.brand} ${picked.model}` : "None"}`);
                setPsuOverride(e.target.value);
              }}
            >
              <option value="">No PSU selected</option>
              {psus.map((p) => (
                <option key={p.slug} value={p.slug}>{p.brand} {p.model} ({p.specs.wattage}W)</option>
              ))}
            </select>
          </div>
        </div>

        {hasOverrides && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className="pc-tools-handoff-btn"
              onClick={() => {
                onApplySwaps({ cpu: cpuOverride || undefined, gpu: gpuOverride || undefined, psu: psuOverride || undefined });
              }}
            >
              Apply Swapped Parts to PC Builder
            </button>
            <button
              type="button"
              className="pc-tools-handoff-btn"
              onClick={() => {
                captureChange("Reset to PC Builder parts");
                setCpuOverride(partsMap.cpu ?? "");
                setGpuOverride(partsMap.gpu ?? "");
                setPsuOverride(partsMap.psu ?? "");
              }}
            >
              Reset to Builder
            </button>
          </div>
        )}

        {delta && (
          <div className="power-delta-banner" role="status" aria-live="polite">
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <ArrowRightLeft size={16} aria-hidden="true" />
              <strong>What Changed ({delta.label}):</strong>
              <span className={`pct-badge ${delta.peakDiff > 0 ? "is-warn" : delta.peakDiff < 0 ? "is-ok" : "is-muted"}`}>
                Peak {delta.peakDiff >= 0 ? "+" : ""}{delta.peakDiff}W
              </span>
              <span className={`pct-badge ${delta.recDiff > 0 ? "is-warn" : delta.recDiff < 0 ? "is-ok" : "is-muted"}`}>
                Rec. PSU {delta.recDiff >= 0 ? "+" : ""}{delta.recDiff}W
              </span>
              {delta.loadDiff !== null && (
                <span className={`pct-badge ${delta.loadDiff > 0 ? "is-warn" : delta.loadDiff < 0 ? "is-ok" : "is-muted"}`}>
                  PSU Load {delta.loadDiff >= 0 ? "+" : ""}{delta.loadDiff}%
                </span>
              )}
              <span className="pct-badge is-info">
                Bill {delta.costDiff >= 0 ? "+" : ""}{market.currency_symbol}{delta.costDiff.toFixed(2)}/mo
              </span>
            </div>
            <small style={{ color: "var(--color-text-muted)" }}>
              {delta.recDiff > 0
                ? `Higher power draw or stricter headroom raised the recommended PSU to ${result.recommendedPsuW}W+.`
                : delta.recDiff < 0
                  ? `Lower peak draw or lighter headroom reduced the recommended PSU to ${result.recommendedPsuW}W+.`
                  : delta.loadDiff !== null && delta.loadDiff !== 0
                    ? `Peak system draw stayed similar, while changing PSU capacity shifted peak load to ${result.psuLoadPctPeak}%.`
                    : "Total wattage tier stayed unchanged with this swap."}
              {delta.addedConn.length > 0 ? ` New cable requirement: ${delta.addedConn.join(", ")}.` : ""}
            </small>
          </div>
        )}

        <div className="pc-tools-grid-4">
          <div className="pc-tools-stat">
            <span>Idle Draw</span>
            <strong>{result.idleDcW}W</strong>
            <small>~{result.wallIdleW}W at wall</small>
          </div>
          <div className="pc-tools-stat">
            <span>Typical Gaming/Work</span>
            <strong>{result.typicalDcW}W</strong>
            <small>~{result.wallTypicalW}W at wall</small>
          </div>
          <div className="pc-tools-stat">
            <span>Peak Stress Draw</span>
            <strong>{result.peakDcW}W</strong>
            <small>Not drawn continuously</small>
          </div>
          <div className="pc-tools-stat">
            <span>Recommended PSU</span>
            <strong>{result.recommendedPsuW}W+</strong>
            <small>
              {result.selectedPsuW ? `Selected: ${result.selectedPsuW}W (${result.psuLoadPctPeak}% peak)` : "No PSU picked"}
            </small>
          </div>
        </div>

        {result.selectedPsuW && (
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem" }}>
              <span>Peak load vs selected {result.selectedPsuW}W PSU</span>
              <strong>{loadPct}%</strong>
            </div>
            <div className="pct-meter-track">
              <div className={`pct-meter-fill ${meterClass}`} style={{ width: `${Math.min(100, loadPct)}%` }} />
            </div>
          </div>
        )}

        <div className={`pct-finding-card is-${result.psuCheck === "ok" ? "compatible" : result.psuCheck === "connector_warning" || result.psuCheck === "no_psu" ? "conditional" : "incompatible"}`}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {result.psuCheck === "ok" ? <CheckCircle2 size={18} aria-hidden="true" /> : <AlertTriangle size={18} aria-hidden="true" />}
            <strong>{result.psuCheckMessage}</strong>
          </div>
          {result.transientSpikeNote && (
            <small style={{ color: "var(--color-text-muted)" }}>{result.transientSpikeNote}</small>
          )}
        </div>

        <ExplainPopover
          label="Why CPU TDP is NOT total PC power"
          beginner="CPU 'TDP' measures heat dissipation for coolers, not full system power. A modern 120W TDP CPU can briefly pull 160–250W under turbo boost, and your GPU, motherboard, RAM, SSDs, and fans all add power on top."
          technical={`Efficiency model: ${result.psuEfficiencyLabel}. Wall draw = DC draw ÷ efficiency ratio. Headroom multiplier: ${result.headroomFactor}× (plus GPU vendor recommended minimum of ${result.gpuRecommendedPsuW}W when higher).`}
        />
      </div>

      <div className="pc-tools-grid-2">
        <div className="pc-tools-card">
          <h3>Component Power Breakdown</h3>
          <div className="pct-filter-bar">
            <div className="pct-field">
              <label htmlFor="extra-drives">Extra drives</label>
              <input id="extra-drives" type="number" min={0} max={8} value={extraDrives} onChange={(e) => setExtraDrives(Number(e.target.value) || 0)} style={{ width: 88 }} />
            </div>
            <div className="pct-field">
              <label htmlFor="extra-fans">Extra fans</label>
              <input id="extra-fans" type="number" min={0} max={12} value={extraFans} onChange={(e) => setExtraFans(Number(e.target.value) || 0)} style={{ width: 88 }} />
            </div>
          </div>
          <div className="pct-table-wrap">
            <table className="pct-table">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Label / Basis</th>
                  <th>Idle</th>
                  <th>Typ.</th>
                  <th>Peak</th>
                </tr>
              </thead>
              <tbody>
                {result.breakdown.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.label}</strong></td>
                    <td><small style={{ color: "var(--color-text-muted)" }}>{row.specType}</small></td>
                    <td>{row.idleW}W</td>
                    <td>{row.typicalW}W</td>
                    <td><strong>{row.peakW}W</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pc-tools-card">
          <h3><PlugZap size={17} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />Connectors &amp; Monthly Electricity Cost</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {result.connectorRequirements.map((c) => (
              <div key={c.connector} className={`pct-finding-card is-${c.metBySelectedPsu === "yes" ? "compatible" : c.metBySelectedPsu === "adapter_needed" ? "conditional" : "needs_verification"}`}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <strong>{c.quantity} {c.connector}</strong>
                  <span className={`pct-badge ${c.metBySelectedPsu === "yes" ? "is-ok" : "is-warn"}`}>
                    {c.metBySelectedPsu === "yes" ? "OK" : c.metBySelectedPsu === "adapter_needed" ? "Adapter needed" : "Check PSU"}
                  </span>
                </div>
                <small style={{ color: "var(--color-text-muted)" }}>{c.reason}</small>
              </div>
            ))}
          </div>

          <hr style={{ border: 0, borderTop: "1px solid var(--color-border)", margin: "4px 0" }} />

          <div className="pc-tools-grid-2">
            <div className="pct-field">
              <label htmlFor="elec-tariff">Electricity rate ({market.currency_symbol}/kWh)</label>
              <input id="elec-tariff" type="number" step="0.01" min="0" value={tariff} onChange={(e) => setTariff(Number(e.target.value) || 0)} />
            </div>
            <div className="pct-field">
              <label htmlFor="elec-days">Days / month</label>
              <input id="elec-days" type="number" min="1" max="31" value={daysPerMonth} onChange={(e) => setDaysPerMonth(Number(e.target.value) || 30)} />
            </div>
            <div className="pct-field">
              <label htmlFor="elec-active">Active hours / day</label>
              <input id="elec-active" type="number" min="0" max="24" value={activeHours} onChange={(e) => setActiveHours(Number(e.target.value) || 0)} />
            </div>
            <div className="pct-field">
              <label htmlFor="elec-idle">Idle hours / day</label>
              <input id="elec-idle" type="number" min="0" max="24" value={idleHours} onChange={(e) => setIdleHours(Number(e.target.value) || 0)} />
            </div>
          </div>

          <div className="pc-tools-grid-2">
            <div className="pc-tools-stat">
              <span>Est. Monthly Cost</span>
              <strong>{market.currency_symbol}{result.electricity.monthlyCost.toFixed(2)}</strong>
              <small>{result.electricity.monthlyKwh} kWh / month</small>
            </div>
            <div className="pc-tools-stat">
              <span>Est. Annual Cost</span>
              <strong>{market.currency_symbol}{result.electricity.annualCost.toFixed(2)}</strong>
              <small>{result.electricity.annualKwh} kWh / year</small>
            </div>
          </div>
          <p className="pc-tools-market-meta" style={{ margin: 0 }}>
            <strong>Formula:</strong> {result.electricity.formulaBreakdown} (estimate only — PC does not draw max peak power continuously).
          </p>

          {result.suggestedPsus.length > 0 && result.psuCheck !== "ok" && (
            <div style={{ display: "grid", gap: 6 }}>
              <strong style={{ fontSize: "0.86rem" }}>Recommended Compatible PSUs</strong>
              {result.suggestedPsus.map((s) => (
                <div key={s.slug} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "8px 10px", border: "1px solid var(--color-border)", borderRadius: 10 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{s.label}</div>
                    <small style={{ color: "var(--color-text-muted)" }}>{s.reason}</small>
                  </div>
                  <button
                    type="button"
                    className="pc-tools-handoff-btn"
                    onClick={() => {
                      captureChange(`PSU → ${s.label}`);
                      setPsuOverride(s.slug);
                      onApplyPsu("psu", s.slug);
                    }}
                  >
                    Use PSU
                  </button>
                </div>
              ))}
            </div>
          )}

          <ul style={{ margin: 0, paddingLeft: 18, fontSize: "0.82rem", color: "var(--color-text-muted)", display: "grid", gap: 4 }}>
            {result.psuProtectionNotes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}
