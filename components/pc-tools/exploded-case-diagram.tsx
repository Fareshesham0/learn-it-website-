"use client";

import type { PcPartRecord } from "@/lib/pc-compatibility";
import type { UpgradeSlotVisualStatus } from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

type DiagramStatus = "empty" | "ok" | "warning" | "error" | "verify" | "upgraded";

const PALETTE: Record<DiagramStatus, { stroke: string; fill: string; label: string }> = {
  empty: { stroke: "#5a6d68", fill: "#1f2a27", label: "Empty" },
  ok: { stroke: "#31b88e", fill: "#15362c", label: "Compatible / Reusable" },
  upgraded: { stroke: "#28d09e", fill: "#134234", label: "Upgraded Part" },
  warning: { stroke: "#e2ab2d", fill: "#382c12", label: "Conditional / Check" },
  error: { stroke: "#e05a50", fill: "#3c1a18", label: "Incompatible" },
  verify: { stroke: "#58a6d8", fill: "#182d3b", label: "Needs Verification" },
};

function mapUpgradeStatus(st?: UpgradeSlotVisualStatus): DiagramStatus {
  if (!st || st === "empty") return "empty";
  if (st === "upgraded_ok") return "upgraded";
  if (st === "reusable") return "ok";
  if (st === "conditional") return "warning";
  if (st === "incompatible") return "error";
  return "verify";
}

function mapSimpleStatus(st?: "empty" | "ok" | "warning" | "error"): DiagramStatus {
  if (!st || st === "empty") return "empty";
  return st;
}

function shortPartName(part?: PcPartRecord, fallback?: string): string {
  if (!part) return fallback ?? "Not set";
  const txt = `${part.brand.split("/")[0].trim()} ${part.model}`;
  return txt.length > 21 ? `${txt.slice(0, 20)}…` : txt;
}

export function ExplodedCaseDiagram({
  partsMap,
  catalog,
  slotStatus,
  upgradeSlotStatus,
  selectedCategory,
  onSelectCategory,
  caption = "Click any exploded component or motherboard slot to inspect or change it.",
}: {
  partsMap: PcBuildPartsMap;
  catalog: PcPartRecord[];
  slotStatus?: Record<PcPartCategory, "empty" | "ok" | "warning" | "error">;
  upgradeSlotStatus?: Record<PcPartCategory, UpgradeSlotVisualStatus>;
  selectedCategory?: PcPartCategory;
  onSelectCategory?: (cat: PcPartCategory) => void;
  caption?: string;
}) {
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));

  const statusOf = (cat: PcPartCategory): DiagramStatus => {
    if (upgradeSlotStatus) return mapUpgradeStatus(upgradeSlotStatus[cat]);
    if (slotStatus) return mapSimpleStatus(slotStatus[cat]);
    return partsMap[cat] ? "ok" : "empty";
  };

  const partOf = (cat: PcPartCategory) => (partsMap[cat] ? bySlug.get(partsMap[cat]!) : undefined);

  const callouts: {
    cat: PcPartCategory;
    title: string;
    x: number;
    y: number;
    w: number;
    h: number;
    lx: number;
    ly: number;
    tx: number;
    ty: number;
  }[] = [
    { cat: "cpu", title: "CPU", x: 18, y: 26, w: 162, h: 60, lx: 180, ly: 56, tx: 294, ty: 120 },
    { cat: "cooler", title: "CPU Cooler", x: 18, y: 112, w: 162, h: 60, lx: 180, ly: 142, tx: 294, ty: 102 },
    { cat: "motherboard", title: "Motherboard", x: 18, y: 198, w: 162, h: 60, lx: 180, ly: 228, tx: 254, ty: 196 },
    { cat: "gpu", title: "Graphics (GPU)", x: 18, y: 284, w: 162, h: 60, lx: 180, ly: 314, tx: 264, ty: 242 },
    { cat: "ram", title: "Memory (RAM)", x: 540, y: 26, w: 162, h: 60, lx: 540, ly: 56, tx: 378, ty: 132 },
    { cat: "storage", title: "Storage (SSD)", x: 540, y: 112, w: 162, h: 60, lx: 540, ly: 142, tx: 344, ty: 196 },
    { cat: "case", title: "PC Case", x: 540, y: 198, w: 162, h: 60, lx: 540, ly: 228, tx: 486, ty: 228 },
    { cat: "psu", title: "Power Supply", x: 540, y: 284, w: 162, h: 60, lx: 540, ly: 314, tx: 365, ty: 318 },
  ];

  const handleClick = (cat: PcPartCategory) => {
    if (onSelectCategory) onSelectCategory(cat);
  };

  return (
    <div className="exploded-diagram-shell">
      <svg
        viewBox="0 0 720 374"
        className="exploded-diagram-svg"
        role={onSelectCategory ? "group" : "img"}
        aria-label="Interactive exploded PC case compatibility diagram"
      >
        {/* Subtle grid background */}
        <defs>
          <pattern id="pcGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#22312c" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="720" height="374" rx="12" fill="url(#pcGrid)" />

        {/* Central PC Chassis */}
        <rect
          x="232"
          y="26"
          width="256"
          height="322"
          rx="14"
          fill="#1b2623"
          stroke={PALETTE[statusOf("case")].stroke}
          strokeWidth={selectedCategory === "case" ? 3 : 2}
          style={{ cursor: onSelectCategory ? "pointer" : "default" }}
          onClick={() => handleClick("case")}
        />
        <text x="360" y="46" textAnchor="middle" fill="#a8bbb4" fontSize="11" fontWeight="700">
          INTERNAL CHASSIS LAYOUT
        </text>

        {/* Motherboard tray */}
        <rect
          x="252"
          y="64"
          width="178"
          height="208"
          rx="8"
          fill={PALETTE[statusOf("motherboard")].fill}
          stroke={PALETTE[statusOf("motherboard")].stroke}
          strokeWidth={selectedCategory === "motherboard" ? 2.5 : 1.5}
          style={{ cursor: onSelectCategory ? "pointer" : "default" }}
          onClick={() => handleClick("motherboard")}
        />

        {/* Cooler outline behind CPU */}
        <rect
          x="278"
          y="88"
          width="78"
          height="74"
          rx="8"
          fill={PALETTE[statusOf("cooler")].fill}
          stroke={PALETTE[statusOf("cooler")].stroke}
          strokeWidth={1.6}
          strokeDasharray="4 2"
          style={{ cursor: onSelectCategory ? "pointer" : "default" }}
          onClick={() => handleClick("cooler")}
        />

        {/* CPU Socket */}
        <rect
          x="292"
          y="102"
          width="50"
          height="46"
          rx="5"
          fill={PALETTE[statusOf("cpu")].fill}
          stroke={PALETTE[statusOf("cpu")].stroke}
          strokeWidth={selectedCategory === "cpu" ? 2.5 : 1.8}
          style={{ cursor: onSelectCategory ? "pointer" : "default" }}
          onClick={() => handleClick("cpu")}
        />
        <text x="317" y="129" textAnchor="middle" fill="#f0f7f4" fontSize="11" fontWeight="700">
          CPU
        </text>

        {/* RAM Slots */}
        {[0, 1].map((idx) => (
          <rect
            key={idx}
            x={374 + idx * 14}
            y="88"
            width="10"
            height="74"
            rx="2"
            fill={PALETTE[statusOf("ram")].fill}
            stroke={PALETTE[statusOf("ram")].stroke}
            strokeWidth={1.6}
            style={{ cursor: onSelectCategory ? "pointer" : "default" }}
            onClick={() => handleClick("ram")}
          />
        ))}
        <text x="386" y="176" textAnchor="middle" fill="#b7c8c2" fontSize="9.5" fontWeight="600">
          RAM
        </text>

        {/* M.2 SSD Slot */}
        <rect
          x="278"
          y="186"
          width="84"
          height="20"
          rx="4"
          fill={PALETTE[statusOf("storage")].fill}
          stroke={PALETTE[statusOf("storage")].stroke}
          strokeWidth={1.6}
          style={{ cursor: onSelectCategory ? "pointer" : "default" }}
          onClick={() => handleClick("storage")}
        />
        <text x="320" y="200" textAnchor="middle" fill="#f0f7f4" fontSize="9.5" fontWeight="700">
          M.2 / SSD
        </text>

        {/* GPU PCIe Slot */}
        <rect
          x="262"
          y="222"
          width="196"
          height="36"
          rx="6"
          fill={PALETTE[statusOf("gpu")].fill}
          stroke={PALETTE[statusOf("gpu")].stroke}
          strokeWidth={selectedCategory === "gpu" ? 2.5 : 1.8}
          style={{ cursor: onSelectCategory ? "pointer" : "default" }}
          onClick={() => handleClick("gpu")}
        />
        <text x="360" y="244" textAnchor="middle" fill="#f0f7f4" fontSize="11" fontWeight="700">
          GPU ({partOf("gpu")?.specs.lengthMm ? `${partOf("gpu")!.specs.lengthMm} mm` : "Optional iGPU"})
        </text>

        {/* PSU Shroud */}
        <rect
          x="252"
          y="286"
          width="148"
          height="46"
          rx="7"
          fill={PALETTE[statusOf("psu")].fill}
          stroke={PALETTE[statusOf("psu")].stroke}
          strokeWidth={selectedCategory === "psu" ? 2.5 : 1.8}
          style={{ cursor: onSelectCategory ? "pointer" : "default" }}
          onClick={() => handleClick("psu")}
        />
        <text x="326" y="313" textAnchor="middle" fill="#f0f7f4" fontSize="11" fontWeight="700">
          PSU {partOf("psu")?.specs.wattage ? `${partOf("psu")!.specs.wattage}W` : ""}
        </text>

        {/* Front fans indicator */}
        {[0, 1, 2].map((i) => (
          <circle key={i} cx="462" cy={98 + i * 74} r="14" fill="none" stroke="#4a635b" strokeWidth="1.6" strokeDasharray="4 3" />
        ))}

        {/* Callout connectors & cards */}
        {callouts.map((c) => {
          const st = statusOf(c.cat);
          const p = PALETTE[st];
          const selected = selectedCategory === c.cat;
          return (
            <g
              key={c.cat}
              className="exploded-callout-box"
              onClick={() => handleClick(c.cat)}
              role={onSelectCategory ? "button" : undefined}
              tabIndex={onSelectCategory ? 0 : undefined}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleClick(c.cat);
                }
              }}
            >
              <line x1={c.lx} y1={c.ly} x2={c.tx} y2={c.ty} stroke={p.stroke} strokeWidth={selected ? 2.4 : 1.5} strokeDasharray={st === "empty" ? "3 3" : undefined} />
              <circle cx={c.tx} cy={c.ty} r="4" fill={p.stroke} />
              <rect
                x={c.x}
                y={c.y}
                width={c.w}
                height={c.h}
                rx="10"
                fill={p.fill}
                stroke={p.stroke}
                strokeWidth={selected ? 2.6 : 1.4}
              />
              <text x={c.x + 12} y={c.y + 22} fill={p.stroke} fontSize="10.5" fontWeight="700">
                {c.title.toUpperCase()}
              </text>
              <text x={c.x + 12} y={c.y + 42} fill="#f2f7f5" fontSize="11.5" fontWeight="600">
                {shortPartName(partOf(c.cat), "Pick part")}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="exploded-legend">
        <span><i className="exploded-dot" style={{ background: PALETTE.ok.stroke }} /> Compatible / Reusable</span>
        <span><i className="exploded-dot" style={{ background: PALETTE.warning.stroke }} /> Conditional (BIOS / XMP / Adapter)</span>
        <span><i className="exploded-dot" style={{ background: PALETTE.verify.stroke }} /> Needs verification</span>
        <span><i className="exploded-dot" style={{ background: PALETTE.error.stroke }} /> Incompatible</span>
        <span style={{ marginLeft: "auto" }}>{caption}</span>
      </div>
    </div>
  );
}
