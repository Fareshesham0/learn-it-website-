"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, CircuitBoard } from "lucide-react";

type ConnectorSpot = {
  id: string;
  label: string;
  short: string;
  x: number;
  y: number;
  w: number;
  h: number;
  purpose: string;
  tip: string;
  mistake: string;
};

const HOTSPOTS: ConnectorSpot[] = [
  {
    id: "eps8", label: "8-pin EPS CPU Power", short: "8-pin EPS", x: 52, y: 24, w: 62, h: 24,
    purpose: "Supplies dedicated 12V current to the CPU voltage regulators (VRMs).",
    tip: "Cable is split as 4+4 pins and labeled 'CPU'. Plug in BEFORE installing a large cooler.",
    mistake: "Never force a 6+2 PCIe graphics cable into this header — pin polarities are reversed!",
  },
  {
    id: "cpufan", label: "CPU_FAN 4-pin PWM", short: "CPU_FAN", x: 184, y: 24, w: 62, h: 24,
    purpose: "Powers the CPU cooler fan and reports RPM so BIOS scales fan speed with temperature.",
    tip: "3-pin fans fit too using the keying tab; 4-pin fans allow smooth PWM speed control.",
    mistake: "Plugging the CPU cooler into SYS_FAN triggers a 'CPU Fan Error' halt on many boards.",
  },
  {
    id: "rear-io", label: "Rear I/O Panel", short: "Rear I/O", x: 20, y: 60, w: 28, h: 120,
    purpose: "Houses USB ports, Ethernet LAN, Wi-Fi antennas, audio jacks, and integrated display ports.",
    tip: "Align the metal I/O shield cleanly before screwing the board down.",
    mistake: "Do NOT plug your gaming monitor into Rear I/O HDMI if you installed a dedicated GPU!",
  },
  {
    id: "socket", label: "CPU Socket (AM5 / LGA)", short: "CPU Socket", x: 86, y: 68, w: 80, h: 72,
    purpose: "Connects thousands of tiny CPU contact pads directly to memory, PCIe, and chipset lanes.",
    tip: "Align the gold corner triangle with the socket triangle — zero pushing force required.",
    mistake: "Keep the plastic socket cover on until the exact second you drop the CPU in; bent pins are expensive.",
  },
  {
    id: "dimm", label: "DIMM Slots (A1 A2 B1 B2)", short: "RAM A2/B2", x: 186, y: 60, w: 66, h: 92,
    purpose: "Holds DDR4 or DDR5 memory modules in dual-channel pairs.",
    tip: "For 2 sticks, always populate A2 & B2 (2nd and 4th slot from CPU) for optimal signal integrity.",
    mistake: "Putting 2 sticks in A1 + A2 runs in single-channel mode, losing real-world performance.",
  },
  {
    id: "atx24", label: "24-pin ATX Main Power", short: "24-pin ATX", x: 294, y: 62, w: 34, h: 102,
    purpose: "Primary motherboard power feed providing 12V, 5V, 3.3V, and standby power.",
    tip: "Press straight down gently supporting behind the board edge until the retention latch clicks.",
    mistake: "A half-seated 24-pin connector is a classic cause of a PC refusing to turn on.",
  },
  {
    id: "m2", label: "M.2 NVMe Slot (PCIe x4)", short: "M.2 NVMe", x: 86, y: 152, w: 106, h: 22,
    purpose: "Connects ultra-fast M.2 2280 SSDs directly to CPU PCIe lanes.",
    tip: "Peel the protective plastic film off the motherboard heatsink thermal pad before screwing it back!",
    mistake: "Forgetting the standoff spacer bends the SSD PCB like a banana.",
  },
  {
    id: "pcie16", label: "Primary PCIe x16 Slot", short: "PCIe x16", x: 64, y: 186, w: 194, h: 26,
    purpose: "Full-bandwidth slot for your Graphics Card (GPU).",
    tip: "Use the TOP metal-reinforced slot wired straight to the CPU for maximum speed.",
    mistake: "Always unlock the right-side retention latch before pulling a GPU straight up to remove it.",
  },
  {
    id: "sata", label: "SATA III Data Ports", short: "SATA III", x: 264, y: 224, w: 64, h: 34,
    purpose: "6 Gbps L-shaped data ports for 2.5-inch SSDs and 3.5-inch hard drives.",
    tip: "Remember SATA drives also need a wider SATA power plug from the PSU.",
    mistake: "Some boards disable a SATA port when a secondary M.2 slot is populated — check the manual.",
  },
  {
    id: "fpanel", label: "F_PANEL & HD_AUDIO", short: "F_PANEL", x: 56, y: 248, w: 136, h: 26,
    purpose: "Connects your case power button, reset button, power LED, and front headphone jack.",
    tip: "Use your phone flashlight to read the tiny white silk-screen labels printed next to the pins.",
    mistake: "PWR_SW works either way, while LED +/- pins must match polarity to light up.",
  },
];

export function MotherboardConnectors() {
  const [selected, setSelected] = useState<string>("pcie16");
  const spot = HOTSPOTS.find((h) => h.id === selected) ?? HOTSPOTS[0];

  return (
    <div className="lab-card">
      <div className="pc-tools-card-head">
        <div>
          <h2><CircuitBoard size={19} style={{ display: "inline", marginRight: 6, color: "var(--color-primary)" }} aria-hidden="true" />Interactive Motherboard Connector Map</h2>
          <p>Click any glowing header or slot on this ATX board to learn what connects there and the #1 beginner mistake to avoid.</p>
        </div>
        <span className="pct-badge is-info">{HOTSPOTS.length} clickable headers</span>
      </div>

      <div className="lab-assembly-grid">
        <div className="lab-case-wrap" style={{ gridColumn: "auto" }}>
          <svg viewBox="0 0 352 292" className="lab-svg" role="group" aria-label="Interactive ATX motherboard connector blueprint">
            <rect x="14" y="14" width="324" height="268" rx="14" fill="var(--color-surface-soft)" stroke="var(--color-control-border)" strokeWidth="2.5" />
            <text x="292" y="34" textAnchor="end" fontSize="9.5" fontWeight="700" fill="var(--color-text-muted)">ATX PCB</text>
            {HOTSPOTS.map((h) => {
              const active = h.id === spot.id;
              return (
                <g
                  key={h.id}
                  onClick={() => setSelected(h.id)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${h.label}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelected(h.id);
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x={h.x}
                    y={h.y}
                    width={h.w}
                    height={h.h}
                    rx="5"
                    fill={active ? "var(--color-primary)" : "var(--color-card)"}
                    stroke={active ? "var(--color-primary)" : "#3b7ea8"}
                    strokeWidth={active ? 2.5 : 1.8}
                  />
                  <text
                    x={h.x + h.w / 2}
                    y={h.y + h.h / 2 + 3.5}
                    textAnchor="middle"
                    transform={h.w < h.h ? `rotate(-90 ${h.x + h.w / 2} ${h.y + h.h / 2})` : undefined}
                    fontSize="9"
                    fontWeight="700"
                    fill={active ? "#ffffff" : "var(--color-text)"}
                  >
                    {h.short}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lab-detail-col">
          <div className="home-demo-detail" style={{ borderLeftColor: "var(--color-primary)" }} role="status">
            <h3 style={{ margin: 0 }}>{spot.label}</h3>
            <p style={{ margin: 0 }}>{spot.purpose}</p>
            <div className="pct-finding-card is-compatible" style={{ marginTop: 8 }}>
              <strong style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={15} aria-hidden="true" /> Builder Tip
              </strong>
              <span style={{ fontSize: "0.86rem" }}>{spot.tip}</span>
            </div>
            <div className="pct-finding-card is-conditional">
              <strong style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <AlertTriangle size={15} aria-hidden="true" /> Avoid This Mistake
              </strong>
              <span style={{ fontSize: "0.86rem" }}>{spot.mistake}</span>
            </div>
          </div>

          <div className="home-demo-pills">
            {HOTSPOTS.map((h) => (
              <button
                key={h.id}
                type="button"
                className={`filter-chip${selected === h.id ? " is-active" : ""}`}
                onClick={() => setSelected(h.id)}
              >
                {h.short}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
