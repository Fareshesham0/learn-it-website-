"use client";

import { useState } from "react";
import { Award, CheckCircle2, Laptop, RotateCcw, ShieldAlert, XCircle } from "lucide-react";
import { awardActivityXpAction } from "@/app/actions/gamification";
import { PartArt } from "@/components/site-ui";
import type { PartArtName } from "@/lib/part-art";

type StepKey = "unplug" | "cover" | "battery" | "ram" | "ssd" | "wifi" | "fan";

const STEP_ART: Partial<Record<StepKey, PartArtName>> = {
  unplug: "laptop",
  battery: "battery",
  ram: "ram",
  ssd: "storage",
  wifi: "wifi",
  fan: "fan",
};

const TEARDOWN_STEPS: {
  id: StepKey;
  order: number;
  label: string;
  tip: string;
  requiresBatteryDisconnected?: boolean;
}[] = [
  {
    id: "unplug",
    order: 1,
    label: "Power Off & Unplug Charger",
    tip: "Fully shut down (NOT Sleep!), unplug power adapter & USB devices, and hold the power button for 10 seconds to drain residual charge.",
  },
  {
    id: "cover",
    order: 2,
    label: "Remove Bottom Cover Screws",
    tip: "Map screw positions on paper (lengths often differ!). Gently lift clips using a plastic spudger — never a sharp metal blade.",
  },
  {
    id: "battery",
    order: 3,
    label: "Disconnect Battery Cable FIRST",
    tip: "Mandatory safety gate! Pull the connector gently straight back by its housing (never yank the wires). STOP immediately if a battery looks swollen or bulging — never pry glued lithium cells!",
  },
  {
    id: "ram",
    order: 4,
    label: "Inspect / Upgrade SO-DIMM RAM",
    tip: "Spread the two side retention clips gently; insert replacement SO-DIMM at a 30° angle until gold contacts hide, then press flat to click.",
    requiresBatteryDisconnected: true,
  },
  {
    id: "ssd",
    order: 5,
    label: "Inspect / Upgrade M.2 NVMe SSD",
    tip: "Unscrew the single tiny M.2 fastener using a fitted PH0/PH1 screwdriver to avoid stripping the soft brass screw.",
    requiresBatteryDisconnected: true,
  },
  {
    id: "wifi",
    order: 6,
    label: "Inspect Wi-Fi Card & Antennas",
    tip: "Coaxial antenna snaps are fragile — lift straight up gently. Never bend the thin black/white cables sharply.",
    requiresBatteryDisconnected: true,
  },
  {
    id: "fan",
    order: 7,
    label: "Dust-Clean Cooling Fan & Vents",
    tip: "Hold the fan blades STILL with one finger while using short upright bursts of compressed air so spinning doesn't over-voltage the fan header.",
    requiresBatteryDisconnected: true,
  },
];

export function LaptopTeardown({ authenticated }: { authenticated: boolean }) {
  const [completed, setCompleted] = useState<StepKey[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [xpNotice, setXpNotice] = useState<string | null>(null);

  const batteryOff = completed.includes("battery");

  const doStep = async (stepId: StepKey) => {
    if (completed.includes(stepId)) return;
    const step = TEARDOWN_STEPS.find((s) => s.id === stepId)!;

    if (stepId === "cover" && !completed.includes("unplug")) {
      setFeedback({ ok: false, text: "Safety first! Always shut down and unplug the charger before removing the bottom cover." });
      return;
    }
    if (stepId === "battery" && !completed.includes("cover")) {
      setFeedback({ ok: false, text: "Remove the bottom cover screws first to access the internal battery connector." });
      return;
    }
    if (step.requiresBatteryDisconnected && !batteryOff) {
      setFeedback({
        ok: false,
        text: "STOP — SAFETY GATE! You MUST disconnect the internal battery cable BEFORE touching RAM, SSD, Wi-Fi, or fans. Working on a live board risks an instant short circuit!",
      });
      return;
    }

    const next = [...completed, stepId];
    setCompleted(next);
    setFeedback({ ok: true, text: `Step ${step.order} complete: ${step.label}. ${step.tip}` });

    if (next.length === TEARDOWN_STEPS.length) {
      if (authenticated) {
        const res = await awardActivityXpAction({
          eventType: "laptop_teardown_completed",
          eventKey: "laptop-teardown:v1",
          badgeSlug: "laptop-tech",
        }).catch(() => ({ message: "Well done! Your XP couldn\'t be saved. Check your connection, then try again." }));
        setXpNotice(res.message);
      } else {
        setXpNotice("Safe laptop teardown complete! Sign in to claim +35 XP and the Laptop Caretaker badge.");
      }
    }
  };

  const reset = () => {
    setCompleted([]);
    setFeedback(null);
    setXpNotice(null);
  };

  return (
    <div className="lab-card">
      <div className="pc-tools-card-head">
        <div>
          <h2><Laptop size={19} style={{ display: "inline", marginRight: 6, color: "var(--color-primary)" }} aria-hidden="true" />Safe Laptop Disassembly Walkthrough</h2>
          <p>Learn safe upgrade &amp; cleaning order. Watch out for the <strong>Battery Disconnect Safety Gate</strong> — finish all 7 steps for <strong>+35 XP</strong>!</p>
        </div>
        <button type="button" className="pc-tools-handoff-btn" onClick={reset}>
          <RotateCcw size={14} aria-hidden="true" /> Reset Teardown
        </button>
      </div>

      <div className="ts-hazard-banner" role="alert">
        <ShieldAlert size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Lithium Battery Safety Boundary:</strong> If you ever see a <strong>swollen, bulging, punctured, or hot battery</strong>, STOP immediately. Never pry a glued lithium pack, never charge it, and take the laptop to a certified repair shop.
        </div>
      </div>

      <div className="lab-progress-row">
        <span>Progress: <strong>{completed.length} / {TEARDOWN_STEPS.length}</strong></span>
        <div className="pct-meter-track" style={{ flex: 1, minWidth: 140 }}>
          <div className="pct-meter-fill" style={{ width: `${Math.round((completed.length / TEARDOWN_STEPS.length) * 100)}%` }} />
        </div>
        <span className={`pct-badge ${batteryOff ? "is-ok" : "is-err"}`}>
          {batteryOff ? "Battery Isolated (Safe)" : "Battery LIVE — Disconnect First"}
        </span>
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
          <h3>Teardown Steps</h3>
          <div className="lab-tray-list">
            {TEARDOWN_STEPS.map((s) => {
              const done = completed.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void doStep(s.id)}
                  className={`lab-part-chip${done ? " is-installed" : ""}${s.id === "battery" && !done ? " is-safety-step" : ""}`}
                >
                  <span className="lab-step-idx">{done ? "✓" : s.order}</span>
                  <span>
                    <strong>{s.label}</strong>
                    <small>{s.requiresBatteryDisconnected && !batteryOff ? "Requires battery disconnected first" : done ? "Completed safely" : "Click to perform"}</small>
                  </span>
                  {STEP_ART[s.id] && <PartArt part={STEP_ART[s.id]!} size={52} className="chip-art" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lab-case-wrap">
          <svg viewBox="0 0 380 260" className="lab-svg" role="group" aria-label="Interactive laptop internal bottom layout diagram">
            <rect x="14" y="14" width="352" height="232" rx="18" fill="var(--color-surface-soft)" stroke={completed.includes("cover") ? "#1b8a6b" : "var(--color-control-border)"} strokeWidth="2.5" />
            <text x="28" y="34" fontSize="10.5" fontWeight="700" fill="var(--color-text-muted)">
              {completed.includes("cover") ? "BOTTOM COVER OFF — INTERNAL CHASSIS" : "LAPTOP UNDERSIDE (STEPS 1 → 2 FIRST)"}
            </text>

            {/* Cooling Fan */}
            <g onClick={() => void doStep("fan")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Clean cooling fan" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") void doStep("fan"); }}>
              <circle cx="96" cy="84" r="34" fill={completed.includes("fan") ? "rgba(27,138,107,0.22)" : "var(--color-card)"} stroke={completed.includes("fan") ? "#1b8a6b" : "var(--color-control-border)"} strokeWidth="2" />
              <text x="96" y="88" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--color-text)">{completed.includes("fan") ? "✓ Fan Clean" : "FAN"}</text>
            </g>

            {/* Heatpipe */}
            <rect x="130" y="76" width="84" height="14" rx="4" fill="#b45309" opacity="0.65" />

            {/* SO-DIMM RAM */}
            <g onClick={() => void doStep("ram")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Inspect SO-DIMM RAM" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") void doStep("ram"); }}>
              <rect x="150" y="106" width="90" height="34" rx="6" fill={completed.includes("ram") ? "rgba(27,138,107,0.22)" : "var(--color-card)"} stroke={completed.includes("ram") ? "#1b8a6b" : "#3b7ea8"} strokeWidth="2" />
              <text x="195" y="127" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--color-text)">{completed.includes("ram") ? "✓ SO-DIMM" : "RAM SO-DIMM"}</text>
            </g>

            {/* M.2 SSD */}
            <g onClick={() => void doStep("ssd")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Inspect M.2 SSD" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") void doStep("ssd"); }}>
              <rect x="260" y="54" width="84" height="32" rx="6" fill={completed.includes("ssd") ? "rgba(27,138,107,0.22)" : "var(--color-card)"} stroke={completed.includes("ssd") ? "#1b8a6b" : "#7c3aed"} strokeWidth="2" />
              <text x="302" y="74" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--color-text)">{completed.includes("ssd") ? "✓ M.2 SSD" : "M.2 SSD"}</text>
            </g>

            {/* Wi-Fi Card */}
            <g onClick={() => void doStep("wifi")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Inspect Wi-Fi card" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") void doStep("wifi"); }}>
              <rect x="260" y="102" width="84" height="34" rx="6" fill={completed.includes("wifi") ? "rgba(27,138,107,0.22)" : "var(--color-card)"} stroke={completed.includes("wifi") ? "#1b8a6b" : "#0f766e"} strokeWidth="2" />
              <text x="302" y="123" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--color-text)">{completed.includes("wifi") ? "✓ Wi-Fi" : "Wi-Fi M.2"}</text>
            </g>

            {/* Battery Pack */}
            <g onClick={() => void doStep("battery")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Disconnect internal battery cable first" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") void doStep("battery"); }}>
              <rect x="36" y="160" width="308" height="66" rx="10" fill={batteryOff ? "rgba(27,138,107,0.2)" : "rgba(220,38,38,0.14)"} stroke={batteryOff ? "#1b8a6b" : "#dc2626"} strokeWidth="2.5" strokeDasharray={batteryOff ? "none" : "6 3"} />
              <text x="190" y="190" textAnchor="middle" fontSize="12" fontWeight="800" fill={batteryOff ? "#156f56" : "#b91c1c"}>
                {batteryOff ? "✓ BATTERY DISCONNECTED (SAFE TO WORK)" : "INTERNAL BATTERY — CLICK TO DISCONNECT FIRST"}
              </text>
              <text x="190" y="208" textAnchor="middle" fontSize="9.5" fill="var(--color-text-muted)">
                Never puncture or pry glued lithium cells!
              </text>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
