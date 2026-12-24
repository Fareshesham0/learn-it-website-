"use client";

import { useState } from "react";
import { Award, Cable, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { awardActivityXpAction } from "@/app/actions/gamification";

type CableId = "atx24" | "eps8" | "pcie" | "cpufan" | "sata" | "usb3" | "fpanel";

const CABLES: {
  id: CableId;
  label: string;
  spec: string;
  headerLabel: string;
  safetyNote: string;
  hx: number;
  hy: number;
  hw: number;
  hh: number;
}[] = [
  {
    id: "atx24",
    label: "24-pin ATX Main Power",
    spec: "3.3V / 5V / 12V · Wide keyed latch",
    headerLabel: "24-pin ATX",
    safetyNote: "Supplies core motherboard logic power. Push straight down until the side latch snaps fully closed — never leave a gap!",
    hx: 300, hy: 70, hw: 34, hh: 100,
  },
  {
    id: "eps8",
    label: "8-pin EPS (4+4) CPU Power",
    spec: "12V Dedicated CPU · Top-left VRM",
    headerLabel: "8-pin CPU",
    safetyNote: "Critical rule: use the cable labeled CPU / EPS (4+4), NEVER force a 6+2 PCIe GPU plug into this socket!",
    hx: 42, hy: 34, hw: 62, hh: 24,
  },
  {
    id: "cpufan",
    label: "4-pin PWM CPU_FAN",
    spec: "Fan Power + RPM Tachometer",
    headerLabel: "CPU_FAN",
    safetyNote: "Always connect the CPU cooler fan to CPU_FAN (not SYS_FAN) so BIOS monitors RPM and avoids a 'CPU Fan Error' halt.",
    hx: 186, hy: 34, hw: 58, hh: 24,
  },
  {
    id: "pcie",
    label: "GPU Power (12V-2x6 / 8-pin PCIe)",
    spec: "Up to 150W–600W · Graphics Card",
    headerLabel: "GPU Power",
    safetyNote: "Seat 12V-2x6 connectors 100% flush with zero bend near the plug to prevent overheating loose terminals.",
    hx: 176, hy: 168, hw: 86, hh: 28,
  },
  {
    id: "usb3",
    label: "USB 3.2 Front Header",
    spec: "19-pin Blue Keyed Socket",
    headerLabel: "USB 3.2",
    safetyNote: "Watch the alignment notch closely — bent pins in the blue 19-pin header are a classic beginner build mistake.",
    hx: 300, hy: 196, hw: 34, hh: 52,
  },
  {
    id: "sata",
    label: "SATA Data Cable (L-Key)",
    spec: "6 Gbps · 2.5\" SSD / HDD",
    headerLabel: "SATA III",
    safetyNote: "Both ends have an L-shaped notch. A 2.5-inch SATA drive ALSO needs a separate SATA power cable from the PSU!",
    hx: 248, hy: 262, hw: 84, hh: 26,
  },
  {
    id: "fpanel",
    label: "Front Panel (PWR_SW / Audio)",
    spec: "2-pin Button · Bottom Header",
    headerLabel: "F_PANEL",
    safetyNote: "PWR_SW and RESET_SW are non-polarized switches; LED pins (+ / -) need correct polarity. Check your motherboard manual!",
    hx: 42, hy: 262, hw: 98, hh: 26,
  },
];

export function CableSimulator({ authenticated }: { authenticated: boolean }) {
  const [selectedCable, setSelectedCable] = useState<CableId>("atx24");
  const [connected, setConnected] = useState<CableId[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [xpNotice, setXpNotice] = useState<string | null>(null);

  const wire = async (targetHeader: CableId) => {
    if (connected.includes(targetHeader)) {
      setFeedback({ ok: true, text: `${CABLES.find((c) => c.id === targetHeader)?.label} is already plugged in cleanly!` });
      return;
    }
    if (selectedCable !== targetHeader) {
      const chosen = CABLES.find((c) => c.id === selectedCable)!;
      const target = CABLES.find((c) => c.id === targetHeader)!;
      setFeedback({
        ok: false,
        text: `Keying mismatch! ${chosen.label} does NOT fit the ${target.headerLabel} header. Forcing mismatched plugs (like PCIe into EPS) can destroy hardware!`,
      });
      return;
    }

    const cable = CABLES.find((c) => c.id === targetHeader)!;
    const next = [...connected, targetHeader];
    setConnected(next);
    setFeedback({ ok: true, text: `Connected ${cable.label}! ${cable.safetyNote}` });

    const remaining = CABLES.find((c) => !next.includes(c.id));
    if (remaining) {
      setSelectedCable(remaining.id);
    } else {
      if (authenticated) {
        const res = await awardActivityXpAction({
          eventType: "cable_sim_completed",
          eventKey: "cable-simulator:v1",
          badgeSlug: "cable-master",
        }).catch(() => ({ message: "Well done! Your XP couldn\'t be saved. Check your connection, then try again." }));
        setXpNotice(res.message);
      } else {
        setXpNotice("All 7 cables wired accurately! Sign in to claim +40 XP and the Cable Pro badge.");
      }
    }
  };

  const reset = () => {
    setConnected([]);
    setSelectedCable("atx24");
    setFeedback(null);
    setXpNotice(null);
  };

  return (
    <div className="lab-card">
      <div className="pc-tools-card-head">
        <div>
          <h2><Cable size={19} style={{ display: "inline", marginRight: 6, color: "var(--color-primary)" }} aria-hidden="true" />Cable Connection Simulator</h2>
          <p>Select a cable from the PSU/case tray and click its matching motherboard or GPU header. Wire all 7 correctly for <strong>+40 XP</strong>!</p>
        </div>
        <button type="button" className="pc-tools-handoff-btn" onClick={reset}>
          <RotateCcw size={14} aria-hidden="true" /> Unplug All
        </button>
      </div>

      <div className="lab-progress-row">
        <span>Wired: <strong>{connected.length} / {CABLES.length}</strong></span>
        <div className="pct-meter-track" style={{ flex: 1, minWidth: 140 }}>
          <div className="pct-meter-fill" style={{ width: `${Math.round((connected.length / CABLES.length) * 100)}%` }} />
        </div>
        <span className="pct-badge is-ok">+40 XP · Cable Pro</span>
      </div>

      {feedback && (
        <div className={`pct-finding-card ${feedback.ok ? "is-compatible" : "is-incompatible"}`} role="status">
          <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            {feedback.ok ? <CheckCircle2 size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} /> : <XCircle size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />}
            <span>{feedback.text}</span>
          </div>
        </div>
      )}

      {xpNotice && (
        <div className="lab-xp-banner" role="status">
          <Award size={18} aria-hidden="true" /> <strong>{xpNotice}</strong>
        </div>
      )}

      <div className="lab-assembly-grid">
        <div className="lab-tray">
          <h3>PSU &amp; Case Cables</h3>
          <div className="lab-tray-list">
            {CABLES.map((c) => {
              const done = connected.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => !done && setSelectedCable(c.id)}
                  className={`lab-part-chip${done ? " is-installed" : ""}${selectedCable === c.id && !done ? " is-selected" : ""}`}
                >
                  <span className="lab-step-idx">{done ? "✓" : "→"}</span>
                  <span>
                    <strong>{c.label}</strong>
                    <small>{c.spec}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lab-case-wrap">
          <svg viewBox="0 0 360 306" className="lab-svg" role="group" aria-label="Interactive motherboard cable header diagram">
            <rect x="20" y="16" width="324" height="278" rx="14" fill="var(--color-surface-soft)" stroke="var(--color-control-border)" strokeWidth="2.5" />
            <rect x="96" y="76" width="76" height="72" rx="8" fill="var(--color-surface-subtle)" stroke="var(--color-border)" strokeWidth="1.5" />
            <text x="134" y="116" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-text-muted)">CPU</text>
            <rect x="42" y="164" width="224" height="44" rx="6" fill="var(--color-surface-subtle)" stroke="var(--color-border)" strokeWidth="1.5" />
            <text x="108" y="190" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-text-muted)">GRAPHICS CARD</text>

            {CABLES.map((c) => {
              const done = connected.includes(c.id);
              return (
                <g
                  key={c.id}
                  onClick={() => void wire(c.id)}
                  role="button"
                  tabIndex={0}
                  aria-label={`${c.headerLabel} header${done ? " (connected)" : ""}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      void wire(c.id);
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x={c.hx}
                    y={c.hy}
                    width={c.hw}
                    height={c.hh}
                    rx="6"
                    fill={done ? "rgba(27, 138, 107, 0.28)" : "rgba(217, 119, 6, 0.14)"}
                    stroke={done ? "#1b8a6b" : "#d97706"}
                    strokeWidth={done ? 2.5 : 2}
                    strokeDasharray={done ? "none" : "4 2"}
                  />
                  <text
                    x={c.hx + c.hw / 2}
                    y={c.hy + c.hh / 2 + 4}
                    textAnchor="middle"
                    transform={c.hw < c.hh ? `rotate(-90 ${c.hx + c.hw / 2} ${c.hy + c.hh / 2})` : undefined}
                    fontSize={c.hw < 42 && c.hh <= 56 ? "8" : "9.5"}
                    fontWeight="800"
                    fill={done ? "#156f56" : "var(--color-text)"}
                  >
                    {done ? `✓ ${c.headerLabel}` : c.headerLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
