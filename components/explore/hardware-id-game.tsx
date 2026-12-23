"use client";

import { useState } from "react";
import { Award, CheckCircle2, HelpCircle, RotateCcw, XCircle } from "lucide-react";
import { awardActivityXpAction } from "@/app/actions/gamification";

type IdRound = {
  id: string;
  name: string;
  purpose: string;
  location: string;
  nameOptions: string[];
  purposeOptions: string[];
  locationOptions: string[];
  explanation: string;
  svg: React.ReactNode;
};

const ROUNDS: IdRound[] = [
  {
    id: "cpu",
    name: "CPU (Processor)",
    purpose: "Executes program instructions and coordinates system tasks",
    location: "Motherboard CPU socket under the cooler",
    nameOptions: ["CPU (Processor)", "CMOS Battery", "VRMs", "Chipset Heatsink"],
    purposeOptions: [
      "Executes program instructions and coordinates system tasks",
      "Stores photos permanently when the PC is off",
      "Converts AC wall power into DC rails",
    ],
    locationOptions: [
      "Motherboard CPU socket under the cooler",
      "Bottom PSU shroud bay",
      "Rear PCIe expansion bracket",
    ],
    explanation: "The CPU sits inside the keyed AM5/LGA socket beneath the heatsink and processes logic and OS instructions.",
    svg: (
      <svg viewBox="0 0 220 150" className="hid-svg" role="img" aria-label="Mystery square chip with metallic heat spreader">
        <rect x="45" y="12" width="130" height="126" rx="10" fill="#1e5c4a" stroke="#154033" strokeWidth="3" />
        <rect x="64" y="30" width="92" height="90" rx="8" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
        <polygon points="50,126 62,126 50,114" fill="#f59e0b" />
        <circle cx="80" cy="46" r="3" fill="#64748b" />
        <circle cx="140" cy="104" r="3" fill="#64748b" />
        <text x="110" y="79" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">IHS · PIN 1 ▲</text>
      </svg>
    ),
  },
  {
    id: "ram",
    name: "RAM Module (DIMM)",
    purpose: "Holds active apps and open data temporarily for fast access",
    location: "Vertical DIMM slots (A2 / B2) next to the CPU",
    nameOptions: ["M.2 NVMe SSD", "RAM Module (DIMM)", "PCIe Capture Card", "CPU Power Cable"],
    purposeOptions: [
      "Holds active apps and open data temporarily for fast access",
      "Renders 3D game polygons to your monitor",
      "Keeps motherboard clock running when unplugged",
    ],
    locationOptions: [
      "Vertical DIMM slots (A2 / B2) next to the CPU",
      "Flat inside a 2.5-inch drive cage",
      "Rear I/O shield area",
    ],
    explanation: "RAM sticks have an off-center notch and snap into vertical DIMM slots beside the CPU; contents clear when powered off.",
    svg: (
      <svg viewBox="0 0 220 150" className="hid-svg" role="img" aria-label="Long narrow memory stick with gold contacts and notch">
        <rect x="18" y="42" width="184" height="58" rx="6" fill="#0f766e" stroke="#115e59" strokeWidth="2.5" />
        <rect x="30" y="54" width="32" height="30" rx="3" fill="#1e293b" />
        <rect x="70" y="54" width="32" height="30" rx="3" fill="#1e293b" />
        <rect x="118" y="54" width="32" height="30" rx="3" fill="#1e293b" />
        <rect x="158" y="54" width="32" height="30" rx="3" fill="#1e293b" />
        <rect x="20" y="98" width="84" height="10" fill="#eab308" />
        <rect x="116" y="98" width="84" height="10" fill="#eab308" />
        <circle cx="110" cy="106" r="6" fill="var(--color-card)" />
      </svg>
    ),
  },
  {
    id: "ssd",
    name: "M.2 NVMe SSD",
    purpose: "Stores your OS, games, and files permanently at high speed",
    location: "Horizontal motherboard M.2 slot secured by 1 small screw",
    nameOptions: ["SO-DIMM Laptop RAM", "M.2 NVMe SSD", "Wi-Fi Antenna Card", "Thermal Pad"],
    purposeOptions: [
      "Stores your OS, games, and files permanently at high speed",
      "Boosts monitor refresh rate directly",
      "Powers case RGB fans",
    ],
    locationOptions: [
      "Horizontal motherboard M.2 slot secured by 1 small screw",
      "Inside the power supply unit",
      "Outside the case rear I/O",
    ],
    explanation: "M.2 2280 NVMe SSDs look like gumsticks and communicate directly over fast PCIe lanes.",
    svg: (
      <svg viewBox="0 0 220 150" className="hid-svg" role="img" aria-label="Small gumstick storage module with semicircular screw notch">
        <rect x="24" y="52" width="166" height="44" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <rect x="24" y="56" width="10" height="36" fill="#eab308" />
        <rect x="46" y="60" width="38" height="28" rx="3" fill="#334155" />
        <rect x="94" y="60" width="44" height="28" rx="3" fill="#475569" />
        <rect x="146" y="60" width="28" height="28" rx="3" fill="#334155" />
        <circle cx="190" cy="74" r="6" fill="var(--color-card)" stroke="#64748b" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: "gpu",
    name: "Graphics Card (GPU)",
    purpose: "Renders 3D graphics, video effects, and parallel AI math",
    location: "Top reinforced PCIe x16 expansion slot",
    nameOptions: ["Graphics Card (GPU)", "Power Supply", "Radiator Pump", "Audio DAC"],
    purposeOptions: [
      "Renders 3D graphics, video effects, and parallel AI math",
      "Runs motherboard BIOS firmware",
      "Stores Windows permanently",
    ],
    locationOptions: [
      "Top reinforced PCIe x16 expansion slot",
      "Vertical DIMM memory slot",
      "Front USB-C panel cutout",
    ],
    explanation: "Your monitor cable plugs into the GPU's rear outputs (lower horizontal bracket), never the motherboard top ports!",
    svg: (
      <svg viewBox="0 0 220 150" className="hid-svg" role="img" aria-label="Dual-fan rectangular expansion card with PCIe edge connector">
        <rect x="18" y="34" width="184" height="68" rx="8" fill="#1f2937" stroke="#1b8a6b" strokeWidth="2.5" />
        <circle cx="72" cy="68" r="22" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
        <circle cx="144" cy="68" r="22" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
        <rect x="34" y="102" width="104" height="10" rx="2" fill="#eab308" />
        <rect x="14" y="26" width="6" height="90" fill="#94a3b8" />
        <rect x="174" y="28" width="22" height="8" rx="2" fill="#475569" />
      </svg>
    ),
  },
  {
    id: "psu",
    name: "Power Supply Unit (PSU)",
    purpose: "Converts AC wall power into regulated DC power safely",
    location: "Bottom enclosed PSU bay at the rear of the case",
    nameOptions: ["Desktop Case Fan", "Power Supply Unit (PSU)", "UPS Battery", "RAID Controller"],
    purposeOptions: [
      "Converts AC wall power into regulated DC power safely",
      "Stores game shader caches",
      "Cools the CPU directly with liquid",
    ],
    locationOptions: [
      "Bottom enclosed PSU bay at the rear of the case",
      "Top PCIe x16 slot",
      "Directly on top of the CPU socket",
    ],
    explanation: "Safety rule: never open a PSU enclosure — internal capacitors retain dangerous voltage even when unplugged.",
    svg: (
      <svg viewBox="0 0 220 150" className="hid-svg" role="img" aria-label="Boxy enclosed metal unit with large grille fan and rear AC switch">
        <rect x="34" y="24" width="152" height="102" rx="8" fill="#334155" stroke="#dc2626" strokeWidth="2.5" />
        <circle cx="96" cy="75" r="34" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="96" cy="75" r="10" fill="#475569" />
        <rect x="150" y="42" width="24" height="30" rx="3" fill="#0f172a" />
        <rect x="154" y="84" width="16" height="24" rx="2" fill="#dc2626" />
      </svg>
    ),
  },
  {
    id: "cmos",
    name: "CMOS Battery (CR2032)",
    purpose: "Preserves BIOS settings and system clock when unplugged",
    location: "Round coin holder directly on the motherboard",
    nameOptions: ["CMOS Battery (CR2032)", "Buzzer Speaker", "M.2 Standoff", "Wi-Fi Transceiver"],
    purposeOptions: [
      "Preserves BIOS settings and system clock when unplugged",
      "Powers the graphics card during gaming",
      "Drives Ethernet packets over cable",
    ],
    locationOptions: [
      "Round coin holder directly on the motherboard",
      "Inside the power cable plug",
      "Clipped to the front glass panel",
    ],
    explanation: "A flat 3V coin cell keeps your real-time clock and BIOS preferences alive while AC power is disconnected.",
    svg: (
      <svg viewBox="0 0 220 150" className="hid-svg" role="img" aria-label="Flat silver coin cell mounted inside a black circular holder">
        <rect x="52" y="24" width="116" height="102" rx="10" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        <circle cx="110" cy="75" r="36" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="3" />
        <text x="110" y="72" textAnchor="middle" fontSize="11" fontWeight="800" fill="#334155">3V COIN</text>
        <text x="110" y="87" textAnchor="middle" fontSize="9.5" fill="#475569">+ UP</text>
      </svg>
    ),
  },
];

export function HardwareIdGame({ authenticated }: { authenticated: boolean }) {
  const [idx, setIdx] = useState(0);
  const [pickedName, setPickedName] = useState<string | null>(null);
  const [pickedPurpose, setPickedPurpose] = useState<string | null>(null);
  const [pickedLocation, setPickedLocation] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [xpNotice, setXpNotice] = useState<string | null>(null);

  const round = ROUNDS[idx];
  const maxScore = ROUNDS.length * 3;
  const canCheck = Boolean(pickedName && pickedPurpose && pickedLocation && !submitted);

  const roundHits =
    (pickedName === round.name ? 1 : 0) +
    (pickedPurpose === round.purpose ? 1 : 0) +
    (pickedLocation === round.location ? 1 : 0);

  const checkRound = () => {
    setSubmitted(true);
    setTotalScore((s) => s + roundHits);
  };

  const nextRound = async () => {
    if (idx + 1 < ROUNDS.length) {
      setIdx((i) => i + 1);
      setPickedName(null);
      setPickedPurpose(null);
      setPickedLocation(null);
      setSubmitted(false);
      return;
    }

    setFinished(true);
    const pct = Math.round(((totalScore) / maxScore) * 100);
    if (pct >= 75) {
      if (authenticated) {
        const res = await awardActivityXpAction({
          eventType: "hardware_id_completed",
          eventKey: "hardware-id-game:v1",
          badgeSlug: "hardware-spotter",
        });
        setXpNotice(res.message);
      } else {
        setXpNotice(`Great score (${pct}%)! Sign in to claim +30 XP and the Hardware Spotter badge.`);
      }
    } else {
      setXpNotice(`You scored ${pct}%. Score 75%+ to unlock the Hardware Spotter badge & +30 XP!`);
    }
  };

  const restart = () => {
    setIdx(0);
    setPickedName(null);
    setPickedPurpose(null);
    setPickedLocation(null);
    setSubmitted(false);
    setTotalScore(0);
    setFinished(false);
    setXpNotice(null);
  };

  if (finished) {
    const pct = Math.round((totalScore / maxScore) * 100);
    return (
      <div className="lab-card" style={{ textAlign: "center" }}>
        <h2>Hardware Identification Complete!</h2>
        <p style={{ fontSize: "1.1rem" }}>
          Final score: <strong>{totalScore} / {maxScore}</strong> ({pct}%)
        </p>
        {xpNotice && (
          <div className="lab-xp-banner" style={{ justifyContent: "center" }} role="status">
            <Award size={18} aria-hidden="true" /> <strong>{xpNotice}</strong>
          </div>
        )}
        <div>
          <button type="button" className="button-primary" onClick={restart}>
            <RotateCcw size={15} aria-hidden="true" /> Play Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="lab-card">
      <div className="pc-tools-card-head">
        <div>
          <h2><HelpCircle size={19} style={{ display: "inline", marginRight: 6, color: "var(--color-primary)" }} aria-hidden="true" />Hardware Identification Game</h2>
          <p>Identify each mystery component&apos;s <strong>name</strong>, <strong>purpose</strong>, and <strong>where it connects</strong>. Score 75%+ for <strong>+30 XP</strong>!</p>
        </div>
        <span className="pct-badge is-info">Round {idx + 1} / {ROUNDS.length} · Score {totalScore}</span>
      </div>

      <div className="hid-layout">
        <div className="hid-visual-box">
          {round.svg}
          <small style={{ color: "var(--color-text-muted)" }}>Inspect shape, contacts &amp; connectors</small>
        </div>

        <div className="hid-questions">
          <fieldset className="hid-group">
            <legend>1. What component is this?</legend>
            <div className="hid-opts">
              {round.nameOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={submitted}
                  className={`filter-chip${pickedName === opt ? " is-active" : ""}${submitted && opt === round.name ? " is-correct-chip" : ""}`}
                  onClick={() => setPickedName(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="hid-group">
            <legend>2. What is its main job?</legend>
            <div className="hid-opts">
              {round.purposeOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={submitted}
                  className={`knowledge-opt${pickedPurpose === opt ? (submitted ? (opt === round.purpose ? " is-correct" : " is-wrong") : " is-picked") : ""}${submitted && opt === round.purpose ? " is-correct" : ""}`}
                  onClick={() => setPickedPurpose(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="hid-group">
            <legend>3. Where does it connect?</legend>
            <div className="hid-opts">
              {round.locationOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={submitted}
                  className={`knowledge-opt${pickedLocation === opt ? (submitted ? (opt === round.location ? " is-correct" : " is-wrong") : " is-picked") : ""}${submitted && opt === round.location ? " is-correct" : ""}`}
                  onClick={() => setPickedLocation(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      {!submitted ? (
        <button type="button" className="button-primary" disabled={!canCheck} onClick={checkRound}>
          Check Answer ({roundHits >= 0 ? "3 parts" : ""})
        </button>
      ) : (
        <div className={`pct-finding-card ${roundHits === 3 ? "is-compatible" : "is-conditional"}`} role="status">
          <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between", flexWrap: "wrap" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {roundHits === 3 ? <CheckCircle2 size={17} aria-hidden="true" /> : <XCircle size={17} aria-hidden="true" />}
              <strong>{roundHits} / 3 correct — {round.name}</strong>
            </span>
            <button type="button" className="button-primary" onClick={() => void nextRound()}>
              {idx + 1 < ROUNDS.length ? "Next Component" : "See Final Score"}
            </button>
          </div>
          <p style={{ margin: 0, fontSize: "0.88rem" }}>{round.explanation}</p>
        </div>
      )}
    </div>
  );
}
