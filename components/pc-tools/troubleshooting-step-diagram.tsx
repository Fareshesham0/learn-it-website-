"use client";

import type { TroubleshootingDiagramId } from "@/lib/pc-tools-types";

export function TroubleshootingStepDiagram({ diagramId }: { diagramId?: TroubleshootingDiagramId }) {
  if (!diagramId) return null;

  if (diagramId === "gpu-vs-mobo-hdmi") {
    return (
      <figure className="ts-diagram-box">
        <svg viewBox="0 0 380 155" className="ts-diagram-svg" role="img" aria-label="Rear PC case showing motherboard HDMI port crossed out and GPU HDMI port highlighted">
          <rect x="14" y="10" width="352" height="135" rx="12" fill="var(--color-surface-soft)" stroke="var(--color-control-border)" strokeWidth="2" />
          <text x="190" y="29" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--color-text)">REAR OF DESKTOP PC — WHERE TO PLUG MONITOR</text>
          <rect x="40" y="42" width="130" height="44" rx="8" fill="rgba(220,38,38,0.12)" stroke="#dc2626" strokeWidth="2" />
          <text x="105" y="61" textAnchor="middle" fontSize="10" fontWeight="800" fill="#b91c1c">✗ Motherboard Ports</text>
          <text x="105" y="76" textAnchor="middle" fontSize="9" fill="var(--color-text-muted)">Often inactive with GPU</text>
          <rect x="40" y="96" width="300" height="36" rx="8" fill="rgba(27,138,107,0.18)" stroke="#1b8a6b" strokeWidth="2.5" />
          <text x="190" y="118" textAnchor="middle" fontSize="11" fontWeight="800" fill="#156f56">✓ Dedicated GPU HDMI / DisplayPort (Lower Horizontal Ports)</text>
          <rect x="194" y="44" width="146" height="42" rx="8" fill="var(--color-card)" stroke="var(--color-border)" strokeWidth="1.5" />
          <text x="267" y="61" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--color-text)">Quick Tip</text>
          <text x="267" y="75" textAnchor="middle" fontSize="8.8" fill="var(--color-text-muted)">Move cable lower &amp; reboot</text>
        </svg>
        <figcaption>Plug HDMI or DisplayPort into the horizontal graphics card bracket at the lower half of the case.</figcaption>
      </figure>
    );
  }

  if (diagramId === "psu-switch") {
    return (
      <figure className="ts-diagram-box">
        <svg viewBox="0 0 360 120" className="ts-diagram-svg" role="img" aria-label="Rear PSU rocker switch showing I is ON and O is OFF">
          <rect x="16" y="10" width="328" height="100" rx="12" fill="var(--color-surface-soft)" stroke="var(--color-control-border)" strokeWidth="2" />
          <rect x="52" y="28" width="110" height="64" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <polygon points="82,46 132,46 142,60 132,76 82,76 72,60" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="94" cy="61" r="4" fill="#cbd5e1" />
          <circle cx="120" cy="61" r="4" fill="#cbd5e1" />
          <circle cx="107" cy="52" r="4" fill="#cbd5e1" />
          <text x="107" y="104" textAnchor="middle" fontSize="9" fill="var(--color-text-muted)">AC Cord Socket</text>
          <rect x="196" y="28" width="112" height="64" rx="8" fill="#1e293b" stroke="#1b8a6b" strokeWidth="2.5" />
          <text x="232" y="65" textAnchor="middle" fontSize="18" fontWeight="900" fill="#22c55e">I</text>
          <text x="276" y="65" textAnchor="middle" fontSize="18" fontWeight="900" fill="#94a3b8">O</text>
          <text x="252" y="104" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#156f56">Press &apos;I&apos; = ON · &apos;O&apos; = OFF</text>
        </svg>
        <figcaption>Confirm the rear PSU rocker switch is pressed to <strong>I</strong> (ON). Never open the PSU metal enclosure!</figcaption>
      </figure>
    );
  }

  if (diagramId === "ram-reseat") {
    return (
      <figure className="ts-diagram-box">
        <svg viewBox="0 0 360 128" className="ts-diagram-svg" role="img" aria-label="Dual channel RAM seating diagram showing slots A2 and B2 with latching clips">
          <rect x="14" y="10" width="332" height="108" rx="12" fill="var(--color-surface-soft)" stroke="var(--color-control-border)" strokeWidth="2" />
          {[
            { x: 64, label: "A1", active: false },
            { x: 128, label: "A2 ✓", active: true },
            { x: 192, label: "B1", active: false },
            { x: 256, label: "B2 ✓", active: true },
          ].map((s) => (
            <g key={s.label}>
              <rect x={s.x - 10} y="24" width="44" height="10" rx="2" fill={s.active ? "#1b8a6b" : "var(--color-control-border)"} />
              <rect x={s.x} y="34" width="24" height="58" rx="4" fill={s.active ? "rgba(27,138,107,0.28)" : "var(--color-card)"} stroke={s.active ? "#1b8a6b" : "var(--color-control-border)"} strokeWidth="2" />
              <rect x={s.x - 10} y="92" width="44" height="10" rx="2" fill={s.active ? "#1b8a6b" : "var(--color-control-border)"} />
              <text x={s.x + 12} y="67" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={s.active ? "#156f56" : "var(--color-text-muted)"}>{s.label}</text>
            </g>
          ))}
        </svg>
        <figcaption>Align the off-center RAM notch and press firmly straight down until both top &amp; bottom latches click flush.</figcaption>
      </figure>
    );
  }

  if (diagramId === "battery-hazard") {
    return (
      <figure className="ts-diagram-box is-hazard">
        <svg viewBox="0 0 380 130" className="ts-diagram-svg" role="img" aria-label="Warning diagram comparing flat healthy lithium battery vs dangerous swollen bulging battery">
          <rect x="12" y="10" width="356" height="110" rx="12" fill="rgba(220,38,38,0.08)" stroke="#dc2626" strokeWidth="2" />
          <rect x="34" y="42" width="136" height="36" rx="4" fill="var(--color-card)" stroke="#1b8a6b" strokeWidth="2" />
          <text x="102" y="64" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#156f56">✓ Flat Normal Cell</text>
          <path d="M 196 60 Q 276 12 354 60 Q 276 102 196 60 Z" fill="rgba(220,38,38,0.22)" stroke="#dc2626" strokeWidth="2.5" />
          <text x="275" y="63" textAnchor="middle" fontSize="9.2" fontWeight="900" fill="#b91c1c">✗ SWOLLEN — STOP!</text>
          <text x="190" y="105" textAnchor="middle" fontSize="10" fontWeight="700" fill="#b91c1c">
            NEVER puncture, squeeze, charge, or pry a bulging lithium battery!
          </text>
        </svg>
        <figcaption>If your trackpad lifts up, chassis gaps widen, or battery pouch looks puffy, unplug immediately and seek professional service.</figcaption>
      </figure>
    );
  }

  if (diagramId === "airflow-dust") {
    return (
      <figure className="ts-diagram-box">
        <svg viewBox="0 0 360 120" className="ts-diagram-svg" role="img" aria-label="Desktop case airflow direction showing cool air intake front and warm exhaust rear">
          <rect x="16" y="10" width="328" height="100" rx="12" fill="var(--color-surface-soft)" stroke="var(--color-control-border)" strokeWidth="2" />
          <rect x="86" y="22" width="188" height="76" rx="8" fill="var(--color-card)" stroke="var(--color-control-border)" strokeWidth="1.5" />
          <text x="50" y="56" textAnchor="middle" fontSize="10" fontWeight="800" fill="#3b7ea8">COOL IN</text>
          <text x="50" y="70" textAnchor="middle" fontSize="14" fontWeight="900" fill="#3b7ea8">→ →</text>
          <text x="180" y="63" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-text)">Clear Dust Filters &amp; Vents</text>
          <text x="310" y="56" textAnchor="middle" fontSize="10" fontWeight="800" fill="#dc2626">HOT OUT</text>
          <text x="310" y="70" textAnchor="middle" fontSize="14" fontWeight="900" fill="#dc2626">→ →</text>
        </svg>
        <figcaption>Leave 10+ cm clearance behind exhaust vents and hold fan blades still when blowing dust with compressed air.</figcaption>
      </figure>
    );
  }

  return (
    <figure className="ts-diagram-box">
      <svg viewBox="0 0 360 112" className="ts-diagram-svg" role="img" aria-label="M.2 NVMe SSD 30 degree insertion diagram">
        <rect x="16" y="10" width="328" height="92" rx="12" fill="var(--color-surface-soft)" stroke="var(--color-control-border)" strokeWidth="2" />
        <rect x="52" y="62" width="18" height="22" rx="3" fill="#1e293b" />
        <line x1="70" y1="68" x2="210" y2="34" stroke="#7c3aed" strokeWidth="10" strokeLinecap="round" />
        <circle cx="238" cy="73" r="6" fill="#eab308" />
        <text x="160" y="28" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--color-text)">1. Slide in at ~25–30° angle</text>
        <text x="276" y="76" fontSize="10" fontWeight="700" fill="var(--color-text)">2. Press flat &amp; screw</text>
      </svg>
      <figcaption>Always unplug power and discharge static before inspecting an M.2 drive slot.</figcaption>
    </figure>
  );
}
