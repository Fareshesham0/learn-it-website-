"use client";

import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Cloud,
  Cpu,
  Fan,
  Folder,
  Globe2,
  HardDrive,
  Keyboard,
  Laptop,
  Layers,
  Lock,
  MemoryStick,
  Monitor,
  MonitorCog,
  Router,
  ShieldCheck,
  Terminal,
  Usb,
  Volume2,
  Wifi,
  Wrench,
  Zap,
  CircuitBoard,
  Gpu,
  type LucideIcon,
} from "lucide-react";
import { PartArt } from "@/components/site-ui";
import type { PartArtName } from "@/lib/part-art";
import type { LessonDiagramNode } from "@/lib/supabase/database.types";

const ICONS: Record<LessonDiagramNode["icon"], LucideIcon> = {
  keyboard: Keyboard,
  cpu: Cpu,
  monitor: Monitor,
  ram: MemoryStick,
  storage: HardDrive,
  gpu: Gpu,
  motherboard: CircuitBoard,
  usb: Usb,
  os: MonitorCog,
  folder: Folder,
  power: Zap,
  fan: Fan,
  battery: BatteryCharging,
  wifi: Wifi,
  router: Router,
  globe: Globe2,
  shield: ShieldCheck,
  lock: Lock,
  wrench: Wrench,
  laptop: Laptop,
  layers: Layers,
  cloud: Cloud,
  terminal: Terminal,
  audio: Volume2,
  check: CheckCircle2,
  alert: AlertTriangle,
};

/** Steps about a physical part show the part itself; ideas keep their icon. */
const NODE_ART: Partial<Record<LessonDiagramNode["icon"], PartArtName>> = {
  cpu: "cpu",
  ram: "ram",
  storage: "storage",
  gpu: "gpu",
  motherboard: "motherboard",
  fan: "fan",
  keyboard: "keyboard",
  laptop: "laptop",
  usb: "usb",
};

export function LessonVisualDiagram({
  type,
  nodes,
  compact = false,
}: {
  type: "flow" | "anatomy" | "comparison" | "layers" | "network" | "shield" | "timeline";
  nodes: LessonDiagramNode[];
  compact?: boolean;
}) {
  const showConnectors = type === "flow" || type === "network" || type === "timeline";

  return (
    <div
      className={`visual-diagram visual-diagram-${type}${compact ? " is-compact" : ""}`}
      role="img"
      aria-label={`${type} visual diagram with ${nodes.map((n) => n.label).join(", ")}`}
    >
      {nodes.map((node, index) => {
        const Icon = ICONS[node.icon] ?? Cpu;
        const art = NODE_ART[node.icon];
        const isLast = index === nodes.length - 1;
        return (
          <div className="diagram-step-wrap" key={`${node.label}-${index}`}>
            <div className="diagram-node">
              <span className="diagram-badge-index" aria-hidden="true">
                {type === "layers" ? nodes.length - index : index + 1}
              </span>
              {art ? (
                <PartArt part={art} size={compact || type === "layers" ? 52 : 92} />
              ) : (
                <span className="diagram-icon-circle" aria-hidden="true">
                  <Icon size={compact ? 20 : 26} strokeWidth={1.8} />
                </span>
              )}
              <strong>{node.label}</strong>
              <small>{node.caption}</small>
            </div>
            {showConnectors && !isLast && (
              <span className="diagram-connector" aria-hidden="true">
                →
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
