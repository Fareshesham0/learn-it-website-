"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Cpu,
  HardDrive,
  Layers,
  MemoryStick,
  Monitor,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { XP_REWARD_GUIDE } from "@/lib/xp-shared";
import { PartArt } from "@/components/site-ui";

type DemoPartKey = "cpu" | "gpu" | "ram" | "ssd" | "mobo" | "psu";

const DEMO_PARTS: Record<
  DemoPartKey,
  {
    name: string;
    short: string;
    analogy: string;
    role: string;
    specHint: string;
    color: string;
  }
> = {
  cpu: {
    name: "CPU (Processor)",
    short: "CPU",
    analogy: "The chef inside the kitchen — decides how fast instructions get handled.",
    role: "Runs operating system tasks, game logic, code compilation, and coordinates every other part.",
    specHint: "Socket · Cores/Threads · Boost GHz",
    color: "#3b7ea8",
  },
  gpu: {
    name: "GPU (Graphics Card)",
    short: "GPU",
    analogy: "A huge team of painters rendering millions of pixels every second.",
    role: "Draws 3D games, drives high-refresh monitors, accelerates video editing and local AI models.",
    specHint: "VRAM (GB) · Length (mm) · Power (W)",
    color: "#1b8a6b",
  },
  ram: {
    name: "RAM (Memory)",
    short: "RAM",
    analogy: "Your desk surface — bigger desk lets you keep more open apps within instant reach.",
    role: "Temporarily holds active apps, browser tabs, and game data so the CPU avoids slow storage waits.",
    specHint: "DDR4 / DDR5 · Capacity (GB) · Dual-Channel A2/B2",
    color: "#d97706",
  },
  ssd: {
    name: "NVMe M.2 SSD",
    short: "SSD",
    analogy: "Your filing cabinet — keeps everything saved even after shutting down.",
    role: "Stores Windows/macOS/Linux, games, photos, and project files with fast PCIe flash speeds.",
    specHint: "M.2 2280 · PCIe 4.0/5.0 · Capacity (TB)",
    color: "#7c3aed",
  },
  mobo: {
    name: "Motherboard",
    short: "Board",
    analogy: "The city road map connecting power and data lanes between every component.",
    role: "Matches CPU socket, RAM type, M.2 slots, Wi-Fi, USB ports, and rear I/O.",
    specHint: "ATX / Micro-ATX / Mini-ITX · Chipset",
    color: "#0f766e",
  },
  psu: {
    name: "Power Supply (PSU)",
    short: "PSU",
    analogy: "The electrical substation — converts wall AC power into clean, safe DC power.",
    role: "Delivers steady regulated power to CPU, GPU, and drives. Safety rule: never open a PSU enclosure!",
    specHint: "Wattage · 80+ Efficiency · ATX 3.x",
    color: "#dc2626",
  },
};

const LEVEL_PREVIEWS = {
  Explorer: {
    badge: "Visual & Game-First",
    headline: "Think of RAM like your study desk",
    body: "More desk space (16–32 GB) lets you spread out games, music, and browser tabs without constantly putting books back in the backpack (SSD). Turning off power clears the desk.",
    extra: "Mini Challenge: Click the two vertical sticks right beside the CPU on the PC diagram above!",
  },
  Learner: {
    badge: "Practical & Balanced",
    headline: "Why 16 GB vs 32 GB matters in daily use",
    body: "When RAM fills up, your OS spills data onto your SSD ('paging'), causing sudden stutters and slow tab switching. Two matching sticks in slots A2 + B2 unlock dual-channel bandwidth.",
    extra: "Try it: Open Task Manager (Win) / Activity Monitor (Mac) → Memory tab to inspect live usage.",
  },
  Technical: {
    badge: "Specs, Architecture & CLI",
    headline: "DDR5 dual 32-bit sub-channels & latency",
    body: "DDR5 moves voltage regulation onto the DIMM (PMIC at 1.1 V) and exposes two independent 32-bit sub-channels per stick. Real first-word latency (ns) = (CAS × 2000) / MT/s.",
    extra: "CLI check (Windows PowerShell): Get-CimInstance Win32_PhysicalMemory | Select Capacity, Speed",
  },
} as const;

const PREVIEW_BADGES = [
  { code: "PC", title: "PC Assembler", desc: "Virtual PC Assembly" },
  { code: "CB", title: "Cable Pro", desc: "Cable Simulator" },
  { code: "HW", title: "Hardware Spotter", desc: "Hardware ID Game" },
  { code: "KB", title: "Shortcut Sprinter", desc: "5+ Shortcuts / Daily" },
  { code: "LT", title: "Laptop Caretaker", desc: "Safe Laptop Teardown" },
  { code: "DX", title: "Safe Diagnostician", desc: "Diagnostic Report" },
];

export function HomeInteractiveShowcase() {
  const [selectedPart, setSelectedPart] = useState<DemoPartKey>("gpu");
  const [previewLevel, setPreviewLevel] = useState<keyof typeof LEVEL_PREVIEWS>("Explorer");

  const activePart = DEMO_PARTS[selectedPart];
  const levelInfo = LEVEL_PREVIEWS[previewLevel];

  return (
    <div className="home-showcase-stack">
      <section className="content-section page-width" aria-labelledby="onboarding-heading">
        <div className="home-onboarding-strip">
          <div className="home-onboarding-step">
            <span className="home-step-num">1</span>
            <div>
              <strong id="onboarding-heading">Pick your depth &amp; start Lesson 1</strong>
              <p>Switch anytime between Explorer, Learner &amp; Technical across 54 lessons (+20 XP each).</p>
            </div>
          </div>
          <span className="home-step-arrow" aria-hidden="true"><ArrowRight size={16} /></span>
          <div className="home-onboarding-step">
            <span className="home-step-num">2</span>
            <div>
              <strong>Explore hands-on hardware labs</strong>
              <p>Click parts, wire cables, or build a full desktop in the Virtual PC Assembly game (+60 XP).</p>
            </div>
          </div>
          <span className="home-step-arrow" aria-hidden="true"><ArrowRight size={16} /></span>
          <div className="home-onboarding-step">
            <span className="home-step-num">3</span>
            <div>
              <strong>Plan builds or diagnose safely</strong>
              <p>Use regional prices, PSU &amp; FPS tools, or generate a technician-ready diagnostic report.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="content-section page-width" aria-labelledby="demo-pc-heading">
        <div className="home-demo-card">
          <div className="home-demo-copy">
            <p className="eyebrow">Try it right here</p>
            <h2 id="demo-pc-heading">Interactive PC Anatomy Preview</h2>
            <p className="home-demo-sub">
              Click any hardware part inside this open desktop case to see what it does — no signup needed.
            </p>
            <div className="home-demo-detail" style={{ borderLeftColor: activePart.color }} role="status">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <PartArt part={selectedPart === "mobo" ? "motherboard" : selectedPart === "ssd" ? "storage" : selectedPart} size={96} />
                <strong style={{ flex: 1, minWidth: 140 }}>{activePart.name}</strong>
                <span className="pct-badge is-info">{activePart.specHint}</span>
              </div>
              <p className="home-demo-analogy">&ldquo;{activePart.analogy}&rdquo;</p>
              <p>{activePart.role}</p>
            </div>
            <div className="home-demo-pills" role="group" aria-label="Select PC part">
              {(Object.keys(DEMO_PARTS) as DemoPartKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-chip${selectedPart === key ? " is-active" : ""}`}
                  onClick={() => setSelectedPart(key)}
                >
                  {DEMO_PARTS[key].short}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link className="button-primary" href="/explore?mode=assembly">
                <Sparkles size={15} aria-hidden="true" /> Try Virtual PC Assembly
              </Link>
              <Link className="button-secondary" href="/explore">
                <Compass size={15} aria-hidden="true" /> Full 3D Explorer
              </Link>
            </div>
          </div>

          <div className="home-demo-svg-wrap">
            <svg viewBox="0 0 380 320" className="home-demo-svg" role="group" aria-label="Interactive desktop computer case schematic">
              {/* Outer chassis */}
              <rect x="16" y="14" width="348" height="292" rx="18" fill="var(--color-surface-soft)" stroke="var(--color-control-border)" strokeWidth="3" />
              {/* Airflow fans on right */}
              <circle cx="332" cy="76" r="20" fill="none" stroke="var(--color-control-border)" strokeWidth="2" strokeDasharray="5 3" />
              <circle cx="332" cy="140" r="20" fill="none" stroke="var(--color-control-border)" strokeWidth="2" strokeDasharray="5 3" />
              <circle cx="332" cy="204" r="20" fill="none" stroke="var(--color-control-border)" strokeWidth="2" strokeDasharray="5 3" />

              {/* Motherboard */}
              <g onClick={() => setSelectedPart("mobo")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Inspect Motherboard" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedPart("mobo"); }}>
                <rect x="34" y="30" width="246" height="196" rx="10" fill={selectedPart === "mobo" ? "rgba(15, 118, 110, 0.22)" : "var(--color-surface-subtle)"} stroke={selectedPart === "mobo" ? "#0f766e" : "var(--color-border)"} strokeWidth={selectedPart === "mobo" ? 3 : 2} />
                <text x="48" y="50" fontSize="11" fontWeight="700" fill="var(--color-text-muted)">MOTHERBOARD (ATX)</text>
              </g>

              {/* CPU */}
              <g onClick={() => setSelectedPart("cpu")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Inspect CPU" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedPart("cpu"); }}>
                <rect x="86" y="64" width="68" height="68" rx="10" fill={selectedPart === "cpu" ? "#3b7ea8" : "var(--color-card)"} stroke="#3b7ea8" strokeWidth="2.5" />
                <rect x="104" y="82" width="32" height="32" rx="4" fill={selectedPart === "cpu" ? "#fff" : "#3b7ea8"} opacity={selectedPart === "cpu" ? 0.3 : 0.2} />
                <text x="120" y="102" textAnchor="middle" fontSize="12" fontWeight="800" fill={selectedPart === "cpu" ? "#ffffff" : "var(--color-text)"}>CPU</text>
              </g>

              {/* RAM slots */}
              <g onClick={() => setSelectedPart("ram")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Inspect RAM" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedPart("ram"); }}>
                <rect x="174" y="58" width="14" height="82" rx="3" fill={selectedPart === "ram" ? "#d97706" : "var(--color-card)"} stroke="#d97706" strokeWidth="2" />
                <rect x="196" y="58" width="14" height="82" rx="3" fill={selectedPart === "ram" ? "#d97706" : "var(--color-card)"} stroke="#d97706" strokeWidth="2" />
                <rect x="218" y="58" width="14" height="82" rx="3" fill={selectedPart === "ram" ? "#d97706" : "var(--color-card)"} stroke="#d97706" strokeWidth="2" opacity="0.55" />
                <text x="203" y="154" textAnchor="middle" fontSize="10" fontWeight="800" fill={selectedPart === "ram" ? "#d97706" : "var(--color-text-muted)"}>RAM A2/B2</text>
              </g>

              {/* NVMe SSD */}
              <g onClick={() => setSelectedPart("ssd")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Inspect NVMe SSD" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedPart("ssd"); }}>
                <rect x="86" y="144" width="76" height="18" rx="4" fill={selectedPart === "ssd" ? "#7c3aed" : "var(--color-card)"} stroke="#7c3aed" strokeWidth="2" />
                <text x="124" y="156" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={selectedPart === "ssd" ? "#ffffff" : "var(--color-text)"}>M.2 NVMe</text>
              </g>

              {/* GPU */}
              <g onClick={() => setSelectedPart("gpu")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Inspect GPU" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedPart("gpu"); }}>
                <rect x="44" y="172" width="218" height="42" rx="8" fill={selectedPart === "gpu" ? "#1b8a6b" : "var(--color-card)"} stroke="#1b8a6b" strokeWidth="2.5" />
                <circle cx="96" cy="193" r="12" fill="none" stroke={selectedPart === "gpu" ? "#ffffff" : "#1b8a6b"} strokeWidth="2" />
                <circle cx="152" cy="193" r="12" fill="none" stroke={selectedPart === "gpu" ? "#ffffff" : "#1b8a6b"} strokeWidth="2" />
                <text x="214" y="197" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={selectedPart === "gpu" ? "#ffffff" : "var(--color-text)"}>GPU</text>
              </g>

              {/* PSU shroud */}
              <g onClick={() => setSelectedPart("psu")} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label="Inspect Power Supply" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedPart("psu"); }}>
                <rect x="34" y="238" width="142" height="54" rx="8" fill={selectedPart === "psu" ? "#dc2626" : "var(--color-card)"} stroke="#dc2626" strokeWidth="2.5" />
                <text x="105" y="269" textAnchor="middle" fontSize="12" fontWeight="800" fill={selectedPart === "psu" ? "#ffffff" : "var(--color-text)"}>PSU · 750W</text>
              </g>

              {/* Bottom drive bay decorative */}
              <rect x="192" y="246" width="88" height="38" rx="6" fill="var(--color-surface-subtle)" stroke="var(--color-border)" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x="236" y="269" textAnchor="middle" fontSize="9.5" fill="var(--color-text-muted)">Cable Shroud</text>
            </svg>
          </div>
        </div>
      </section>

      <section className="content-section page-width" aria-labelledby="levels-compare-heading">
        <div className="home-levels-card">
          <div className="pc-tools-card-head">
            <div>
              <p className="eyebrow">One topic, three depths</p>
              <h2 id="levels-compare-heading">How Explorer, Learner &amp; Technical Differ</h2>
              <p style={{ margin: "4px 0 0", color: "var(--color-text-muted)" }}>
                Toggle below to preview how the exact same question — <em>&ldquo;What does RAM do?&rdquo;</em> — adapts to you.
              </p>
            </div>
            <div className="inline-depth-pills" role="tablist" aria-label="Compare learning levels">
              {(Object.keys(LEVEL_PREVIEWS) as (keyof typeof LEVEL_PREVIEWS)[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  role="tab"
                  aria-selected={previewLevel === lvl}
                  className={`depth-pill${previewLevel === lvl ? " is-active" : ""}`}
                  onClick={() => setPreviewLevel(lvl)}
                >
                  <strong>{lvl}</strong>
                  <span>{lvl === "Explorer" ? "Visual & game" : lvl === "Learner" ? "Balanced guide" : "Deep specs"}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="home-level-preview-body" role="tabpanel">
            <span className="pct-badge is-info" style={{ width: "fit-content" }}>
              {previewLevel === "Explorer" && <Sparkles size={13} aria-hidden="true" />}
              {previewLevel === "Learner" && <Layers size={13} aria-hidden="true" />}
              {previewLevel === "Technical" && <Cpu size={13} aria-hidden="true" />}
              {levelInfo.badge}
            </span>
            <h3>{levelInfo.headline}</h3>
            <p>{levelInfo.body}</p>
            <div className="home-level-extra">
              <CheckCircle2 size={15} aria-hidden="true" style={{ color: "var(--color-primary)", flexShrink: 0 }} />
              <span>{levelInfo.extra}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="content-section page-width" aria-labelledby="xp-guide-heading">
        <div className="home-xp-card">
          <div className="pc-tools-card-head">
            <div>
              <p className="eyebrow">Connected progression engine</p>
              <h2 id="xp-guide-heading"><Trophy size={20} style={{ display: "inline", marginRight: 6, color: "var(--color-primary)" }} aria-hidden="true" />How XP, Levels &amp; Badges Work</h2>
              <p style={{ margin: "4px 0 0", color: "var(--color-text-muted)" }}>
                Every lesson, virtual PC build, cable lab, daily shortcut challenge, and troubleshooting report feeds one unified XP bar.
                Level 1 starts at 100 XP, adding +50 XP per level tier.
              </p>
            </div>
            <Link className="button-secondary" href="/profile">
              <Award size={15} aria-hidden="true" /> View My Progress
            </Link>
          </div>
          <div className="home-xp-grid">
            {XP_REWARD_GUIDE.map((item) => (
              <Link key={item.eventType} href={item.href} className="home-xp-item">
                <div>
                  <strong>{item.label}</strong>
                  <small>{item.where}</small>
                </div>
                <span className="pct-badge is-ok">+{item.xp} XP</span>
              </Link>
            ))}
          </div>
          <div className="home-badge-strip" aria-label="Unlockable achievement badges">
            {PREVIEW_BADGES.map((b) => (
              <span key={b.code} className="home-badge-pill">
                <span className="home-badge-code">{b.code}</span>
                <span>
                  <strong>{b.title}</strong>
                  <small>{b.desc}</small>
                </span>
              </span>
            ))}
          </div>
          <div className="home-quick-icons" aria-hidden="true" style={{ display: "none" }}>
            <MemoryStick /><HardDrive /><Monitor /><Zap />
          </div>
        </div>
      </section>
    </div>
  );
}
