"use client";

import { useState } from "react";
import { Award, CheckCircle2, Cpu, Play, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { awardActivityXpAction } from "@/app/actions/gamification";
import { PartArt } from "@/components/site-ui";
import type { PartArtName } from "@/lib/part-art";

type PartId = "psu" | "mobo" | "cpu" | "ssd" | "ram" | "cooler" | "gpu" | "cables" | "power";

type AssemblyStep = {
  id: PartId;
  order: number;
  label: string;
  slotLabel: string;
  tip: string;
  wrongOrderHint: string;
  dependsOn: PartId[];
};

const STEP_ART: Partial<Record<PartId, PartArtName>> = {
  psu: "psu",
  mobo: "motherboard",
  cpu: "cpu",
  cooler: "cooler",
  ram: "ram",
  ssd: "storage",
  gpu: "gpu",
  power: "pc",
};

const STEPS: AssemblyStep[] = [
  {
    id: "psu",
    order: 1,
    label: "Power Supply (PSU)",
    slotLabel: "Bottom PSU Bay",
    tip: "Mount the PSU fan facing the bottom dust filter (if vented). Keep its rear I/O switch set to 'O' (OFF) until assembly is done.",
    wrongOrderHint: "Start by mounting the PSU in the bottom shroud so heavy cables can be routed cleanly behind the tray.",
    dependsOn: [],
  },
  {
    id: "mobo",
    order: 2,
    label: "Motherboard (ATX)",
    slotLabel: "Standoff Tray",
    tip: "Line up the rear I/O shield, confirm ATX brass standoffs match the screw holes (no extra standoff shorting the back!), and tighten gently in a star pattern.",
    wrongOrderHint: "Install the Motherboard onto the case standoffs before adding internal parts.",
    dependsOn: ["psu"],
  },
  {
    id: "cpu",
    order: 3,
    label: "CPU Processor",
    slotLabel: "CPU Socket",
    tip: "Match the tiny golden triangle on the CPU corner to the socket triangle. Zero Insertion Force — never push it down!",
    wrongOrderHint: "Seat the CPU into the motherboard socket first before installing SSD, RAM, or the cooler.",
    dependsOn: ["mobo"],
  },
  {
    id: "ssd",
    order: 4,
    label: "M.2 NVMe SSD",
    slotLabel: "Primary M.2 Slot",
    tip: "Slide the SSD in at a slight 20–30° angle, gently press flat against the standoff, and secure with the M.2 screw or tool-less latch.",
    wrongOrderHint: "Install the M.2 SSD before bulky GPUs or coolers block your fingers!",
    dependsOn: ["cpu"],
  },
  {
    id: "ram",
    order: 5,
    label: "RAM Kit (A2 + B2)",
    slotLabel: "DIMM Slots A2 & B2",
    tip: "Use slots A2 and B2 (2nd and 4th from CPU) for dual-channel bandwidth. Align the notch and press until both latches click.",
    wrongOrderHint: "Install RAM into A2 + B2 before mounting a bulky CPU air cooler that might overhang the slots.",
    dependsOn: ["cpu"],
  },
  {
    id: "cooler",
    order: 6,
    label: "Thermal Paste & Cooler",
    slotLabel: "CPU Mounting Bracket",
    tip: "Apply a pea-sized dot of thermal paste on the IHS (unless pre-applied), remove any clear plastic peel, and screw evenly alternating sides.",
    wrongOrderHint: "Mount the CPU, SSD, and RAM first — otherwise the cooler blocks access to the socket and DIMM clips!",
    dependsOn: ["cpu", "ssd", "ram"],
  },
  {
    id: "gpu",
    order: 7,
    label: "Graphics Card (GPU)",
    slotLabel: "Top PCIe x16 Slot",
    tip: "Remove the matching rear PCIe slot covers, press the GPU firmly straight down into the top metal-reinforced slot until the latch clicks, and screw the bracket to the case.",
    wrongOrderHint: "Install the CPU cooler first so you have clear workspace before slotting the wide graphics card.",
    dependsOn: ["cooler"],
  },
  {
    id: "cables",
    order: 8,
    label: "Power & Case Cables",
    slotLabel: "24-pin · 8-pin · PCIe · PWR_SW",
    tip: "Seat the 24-pin ATX, 8-pin EPS CPU (NOT PCIe!), GPU power plug flush with zero gap, CPU_FAN header, and bottom-right PWR_SW header.",
    wrongOrderHint: "Wait until all major hardware parts are mounted before plugging in the power and front-panel cables.",
    dependsOn: ["psu", "mobo", "cooler", "gpu"],
  },
  {
    id: "power",
    order: 9,
    label: "Power-On POST Test",
    slotLabel: "Monitor → GPU & Flip PSU 'I'",
    tip: "Plug your monitor HDMI/DisplayPort into the GPU (lower horizontal ports, NOT the motherboard!), flip PSU switch to 'I', and press power!",
    wrongOrderHint: "Double-check that every part AND cable is installed before attempting your first POST test.",
    dependsOn: ["cables"],
  },
];

const POST_CHECKS = [
  "Power Good (PWR_OK) signal stable across 12V / 5V / 3.3V rails",
  "CPU initialized & cooler fan spinning on CPU_FAN header",
  "Dual-channel RAM (A2 + B2) training completed",
  "NVMe M.2 boot device detected on PCIe lanes",
  "GPU display output active — BIOS ready!",
];

export function VirtualPcAssembly({ authenticated }: { authenticated: boolean }) {
  const [installed, setInstalled] = useState<PartId[]>([]);
  const [selectedPart, setSelectedPart] = useState<PartId | null>("psu");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [xpNotice, setXpNotice] = useState<string | null>(null);
  const [awarding, setAwarding] = useState(false);

  const isDone = installed.includes("power");
  const nextStep = STEPS.find((s) => !installed.includes(s.id));

  const tryInstall = async (partId: PartId, slotTarget: PartId) => {
    if (installed.includes(slotTarget)) {
      setFeedback({ ok: true, text: `${STEPS.find((s) => s.id === slotTarget)?.label} is already installed!` });
      return;
    }
    if (partId !== slotTarget) {
      const partName = STEPS.find((s) => s.id === partId)?.label ?? partId;
      const slotName = STEPS.find((s) => s.id === slotTarget)?.slotLabel ?? slotTarget;
      setFeedback({
        ok: false,
        text: `${partName} doesn't belong in ${slotName}. Check the keying and pick the matching bay!`,
      });
      return;
    }

    const step = STEPS.find((s) => s.id === partId)!;
    const missing = step.dependsOn.filter((d) => !installed.includes(d));
    if (missing.length > 0) {
      setFeedback({ ok: false, text: step.wrongOrderHint });
      return;
    }

    const updated = [...installed, partId];
    setInstalled(updated);
    const upcoming = STEPS.find((s) => !updated.includes(s.id));
    setSelectedPart(upcoming?.id ?? null);
    setFeedback({ ok: true, text: `Installed ${step.label}! ${step.tip}` });

    if (partId === "power" && !awarding) {
      setAwarding(true);
      if (authenticated) {
        const res = await awardActivityXpAction({
          eventType: "virtual_assembly_completed",
          eventKey: "virtual-pc-assembly:v1",
          badgeSlug: "virtual-builder",
        }).catch(() => ({ message: "POST passed, but your XP couldn't be saved. Check your connection, then restart and finish again." }));
        setXpNotice(res.message);
      } else {
        setXpNotice("POST Passed! Sign in to claim +60 XP and the PC Assembler badge.");
      }
      setAwarding(false);
    }
  };

  const reset = () => {
    setInstalled([]);
    setSelectedPart("psu");
    setFeedback(null);
    setXpNotice(null);
  };

  const pct = Math.round((installed.length / STEPS.length) * 100);

  return (
    <div className="lab-card">
      <div className="pc-tools-card-head">
        <div>
          <h2><Cpu size={19} style={{ display: "inline", marginRight: 6, color: "var(--color-primary)" }} aria-hidden="true" />Virtual PC Assembly Challenge</h2>
          <p>
            Drag a part onto its glowing case bay — or tap/click a part, then tap the matching slot.
            Complete all 9 steps safely to boot BIOS and earn <strong>+60 XP</strong>!
          </p>
        </div>
        <button type="button" className="pc-tools-handoff-btn" onClick={reset}>
          <RotateCcw size={14} aria-hidden="true" /> Restart Build
        </button>
      </div>

      <div className="lab-progress-row">
        <span>Assembly progress: <strong>{installed.length} / {STEPS.length}</strong> steps ({pct}%)</span>
        <div className="pct-meter-track" style={{ flex: 1, minWidth: 140 }}>
          <div className="pct-meter-fill" style={{ width: `${pct}%` }} />
        </div>
        <span className="pct-badge is-ok">+60 XP · PC Assembler</span>
      </div>

      {nextStep && (
        <div className="lab-hint-banner" role="status">
          <Sparkles size={15} aria-hidden="true" />
          <span><strong>Next step ({nextStep.order}/9):</strong> Select <strong>{nextStep.label}</strong> and place it in <strong>{nextStep.slotLabel}</strong>.</span>
        </div>
      )}

      {feedback && (
        <div className={`pct-finding-card ${feedback.ok ? "is-compatible" : "is-incompatible"}`} role="status">
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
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
        <div className="lab-tray" aria-label="Component parts tray">
          <h3>Parts Tray (drag or click)</h3>
          <div className="lab-tray-list">
            {STEPS.map((step) => {
              const done = installed.includes(step.id);
              const isSelected = selectedPart === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  draggable={!done}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", step.id);
                    setSelectedPart(step.id);
                  }}
                  onClick={() => !done && setSelectedPart(step.id)}
                  className={`lab-part-chip${done ? " is-installed" : ""}${isSelected ? " is-selected" : ""}`}
                >
                  <span className="lab-step-idx">{done ? "✓" : step.order}</span>
                  <span>
                    <strong>{step.label}</strong>
                    <small>{step.slotLabel}</small>
                  </span>
                  {STEP_ART[step.id] && <PartArt part={STEP_ART[step.id]!} size={52} className="chip-art" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lab-case-wrap">
          <svg viewBox="0 0 420 340" className="lab-svg" role="group" aria-label="Interactive virtual PC assembly chassis">
            <rect x="14" y="14" width="392" height="312" rx="18" fill="var(--color-surface-soft)" stroke={isDone ? "#1b8a6b" : "var(--color-control-border)"} strokeWidth="3" />
            <text x="30" y="34" fontSize="11" fontWeight="700" fill="var(--color-text-muted)">OPEN ATX CHASSIS — {isDone ? "POST OK · BIOS READY" : "CLICK OR DROP INTO TARGET BAY"}</text>

            {/* Helper drop zone helper via inline SVG groups */}
            {([
              { id: "mobo", x: 34, y: 46, w: 256, h: 196, label: "Motherboard Standoffs", tx: 162, ty: 65 },
              { id: "psu", x: 34, y: 254, w: 158, h: 56, label: "PSU Bay (Bottom)", tx: 113, ty: 286 },
              { id: "cpu", x: 86, y: 78, w: 68, h: 62, label: "CPU Socket", tx: 120, ty: 112 },
              { id: "cooler", x: 76, y: 70, w: 88, h: 78, label: "Cooler Mount", tx: 120, ty: 112 },
              { id: "ram", x: 184, y: 72, w: 54, h: 78, label: "RAM A2/B2", tx: 211, ty: 115 },
              { id: "ssd", x: 86, y: 154, w: 94, h: 20, label: "M.2 NVMe", tx: 133, ty: 167 },
              { id: "gpu", x: 46, y: 186, w: 228, h: 42, label: "PCIe x16 GPU Slot", tx: 160, ty: 211 },
              { id: "cables", x: 208, y: 254, w: 176, h: 56, label: "Cables: 24p / 8p / PCIe", tx: 296, ty: 286 },
              { id: "power", x: 306, y: 48, w: 82, h: 192, label: "POST / Power", tx: 347, ty: 148 },
            ] as const).map((zone) => {
              const done = installed.includes(zone.id);
              const isNextTarget = nextStep?.id === zone.id;
              // Don't let cooler hide cpu until cpu installed; render cooler outline lightly when CPU done
              if (zone.id === "cooler" && !installed.includes("cpu") && !done) return null;
              if (zone.id === "cpu" && installed.includes("cpu") && (nextStep?.id === "cooler" || installed.includes("cooler"))) return null;

              return (
                <g
                  key={zone.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const dragged = e.dataTransfer.getData("text/plain") as PartId;
                    if (dragged) void tryInstall(dragged, zone.id);
                  }}
                  onClick={() => {
                    if (selectedPart) void tryInstall(selectedPart, zone.id);
                    else void tryInstall(zone.id, zone.id);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${zone.label}${done ? " (installed)" : ""}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      if (selectedPart) void tryInstall(selectedPart, zone.id);
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.w}
                    height={zone.h}
                    rx="8"
                    fill={
                      done
                        ? "rgba(27, 138, 107, 0.24)"
                        : isNextTarget
                          ? "rgba(59, 126, 168, 0.20)"
                          : "var(--color-card)"
                    }
                    stroke={done ? "#1b8a6b" : isNextTarget ? "#3b7ea8" : "var(--color-control-border)"}
                    strokeWidth={isNextTarget ? 3 : done ? 2.5 : 1.5}
                    strokeDasharray={done ? "none" : "5 3"}
                  />
                  <text
                    x={zone.tx}
                    y={zone.ty}
                    textAnchor="middle"
                    fontSize={zone.id === "ssd" ? "9.5" : "10.5"}
                    fontWeight="700"
                    fill={done ? "#156f56" : "var(--color-text)"}
                  >
                    {done ? `✓ ${zone.label.replace(" Slot", "").replace(" Bay", "")}` : zone.label}
                  </text>
                </g>
              );
            })}

            {isDone && (
              <g>
                <circle cx="347" cy="76" r="14" fill="#1b8a6b" />
                <text x="347" y="80" textAnchor="middle" fontSize="11" fontWeight="800" fill="#ffffff">ON</text>
              </g>
            )}
          </svg>

          {!isDone && nextStep?.id === "power" && (
            <button
              type="button"
              className="button-primary"
              style={{ marginTop: 10 }}
              onClick={() => void tryInstall("power", "power")}
            >
              <Play size={15} aria-hidden="true" /> Flip PSU to &apos;I&apos; &amp; Run POST Test
            </button>
          )}

          {isDone && (
            <div className="lab-post-panel" role="status">
              <strong>Power-On Self-Test (POST) Passed!</strong>
              <ul>
                {POST_CHECKS.map((line) => (
                  <li key={line}><CheckCircle2 size={14} aria-hidden="true" /> {line}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
