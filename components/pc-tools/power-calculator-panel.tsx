"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, PlugZap, Zap } from "lucide-react";
import { ExplainPopover } from "@/components/pc-tools/explain-popover";
import { estimateSystemPower } from "@/lib/pc-power";
import type { PcPartRecord } from "@/lib/pc-compatibility";
import type { HeadroomPolicy, MarketConfig } from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

export function PowerCalculatorPanel({
  catalog,
  partsMap,
  market,
  onApplyPsu,
}: {
  catalog: PcPartRecord[];
  partsMap: PcBuildPartsMap;
  market: MarketConfig;
  onApplyPsu: (cat: PcPartCategory, slug: string) => void;
}) {
  const [headroomPolicy, setHeadroomPolicy] = useState<HeadroomPolicy>("standard_25");
  const [extraDrives, setExtraDrives] = useState(0);
  const [extraFans, setExtraFans] = useState(0);
  const [activeHours, setActiveHours] = useState(4);
  const [idleHours, setIdleHours] = useState(4);
  const [daysPerMonth, setDaysPerMonth] = useState(30);
  const [tariff, setTariff] = useState<number>(market.default_kwh_rate);

  const result = useMemo(
    () =>
      estimateSystemPower({
        partsMap,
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
    [partsMap, catalog, extraDrives, extraFans, headroomPolicy, tariff, market.currency_symbol, activeHours, idleHours, daysPerMonth],
  );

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
            <p>Calculates idle, typical active, and peak DC draw, PSU efficiency at the wall, cable connectors, and estimated monthly electricity cost.</p>
          </div>
          <div className="pct-field">
            <label htmlFor="headroom-policy">Headroom policy</label>
            <select
              id="headroom-policy"
              value={headroomPolicy}
              onChange={(e) => setHeadroomPolicy(e.target.value as HeadroomPolicy)}
            >
              <option value="standard_25">Standard (+25% headroom)</option>
              <option value="quiet_40">Quiet / Best Efficiency (+40%)</option>
              <option value="future_upgrade_50">Future GPU Upgrade (+50%)</option>
            </select>
          </div>
        </div>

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
              <strong>{Math.min(100, loadPct)}%</strong>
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
                  <button type="button" className="pc-tools-handoff-btn" onClick={() => onApplyPsu("psu", s.slug)}>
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
