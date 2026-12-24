"use client";

import { useMemo, useState } from "react";
import {
  Box,
  Cable,
  CircuitBoard,
  Cpu,
  ExternalLink,
  Gamepad2,
  HelpCircle,
  Laptop,
  Layers,
  Monitor,
  Sparkles,
} from "lucide-react";
import { CableSimulator } from "@/components/explore/cable-simulator";
import { HardwareIdGame } from "@/components/explore/hardware-id-game";
import { LaptopTeardown } from "@/components/explore/laptop-teardown";
import { MotherboardConnectors } from "@/components/explore/motherboard-connectors";
import { VirtualPcAssembly } from "@/components/explore/virtual-pc-assembly";
import { Hardware2DSchematic } from "@/components/hardware-2d-schematic";
import dynamic from "next/dynamic";

import { PartArt } from "@/components/site-ui";
import { ZONE_ART } from "@/lib/part-art";
import { useLearningMode } from "@/components/learning-mode-context";
import type {
  HardwareExplorerContent,
  HardwareLearnerContent,
  HardwareTechnicalContent,
  LearningMode,
  OfficialSource,
} from "@/lib/supabase/database.types";

// three.js is large — load the 3D viewer only in the browser, after the page is interactive.
const Hardware3DViewer = dynamic(
  () => import("@/components/hardware-3d-viewer").then((mod) => mod.Hardware3DViewer),
  { ssr: false, loading: () => <div className="viewer-loading" aria-busy="true">Loading 3D view…</div> },
);

export type ExploreLabMode =
  | "explorer"
  | "assembly"
  | "id-game"
  | "cables"
  | "laptop-teardown"
  | "motherboard";

export type HardwareRow = {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  device_type: "desktop" | "laptop" | "both";
  category: string;
  zone_3d: string;
  summary: string;
  explorer_content: HardwareExplorerContent;
  learner_content: HardwareLearnerContent;
  technical_content: HardwareTechnicalContent;
  sources: OfficialSource[];
  sort_order: number;
};

const MODES: LearningMode[] = ["Explorer", "Learner", "Technical"];

const LAB_TABS: { id: ExploreLabMode; label: string; badge?: string; icon: typeof Box }[] = [
  { id: "explorer", label: "3D / 2D Explorer", icon: Box },
  { id: "assembly", label: "Virtual PC Assembly", badge: "+60 XP", icon: Cpu },
  { id: "id-game", label: "Hardware ID Game", badge: "+30 XP", icon: HelpCircle },
  { id: "cables", label: "Cable Simulator", badge: "+40 XP", icon: Cable },
  { id: "laptop-teardown", label: "Laptop Teardown", badge: "+35 XP", icon: Laptop },
  { id: "motherboard", label: "Motherboard Map", icon: CircuitBoard },
];

export function HardwareExplorer({
  components,
  authenticated = false,
  initialMode = "explorer",
}: {
  components: HardwareRow[];
  authenticated?: boolean;
  initialMode?: ExploreLabMode;
}) {
  const { mode, setMode } = useLearningMode();
  const [labMode, setLabMode] = useState<ExploreLabMode>(initialMode);
  const [device, setDevice] = useState<"desktop" | "laptop" | "ports">("desktop");
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [exploded, setExploded] = useState(false);
  const [selectedZone, setSelectedZone] = useState("cpu");
  const [gameActive, setGameActive] = useState(false);
  const [gameIdx, setGameIdx] = useState(0);
  const [gameMsg, setGameMsg] = useState<string | null>(null);

  const switchLabMode = (next: ExploreLabMode) => {
    setLabMode(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "explorer") url.searchParams.delete("mode");
      else url.searchParams.set("mode", next);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const visibleComponents = useMemo(() => {
    if (device === "ports") {
      return components.filter((c) => ["usbc", "hdmi", "ethernet", "wifi"].includes(c.zone_3d));
    }
    return components.filter((c) => c.device_type === "both" || c.device_type === device);
  }, [components, device]);

  const activeComponent = useMemo(
    () =>
      visibleComponents.find((c) => c.zone_3d === selectedZone) ??
      components.find((c) => c.zone_3d === selectedZone) ??
      visibleComponents[0],
    [visibleComponents, components, selectedZone],
  );

  const spotterTarget = visibleComponents[gameIdx % Math.max(visibleComponents.length, 1)];

  const handleSelectZone = (zone: string) => {
    setSelectedZone(zone);
    if (gameActive && spotterTarget) {
      if (zone === spotterTarget.zone_3d) {
        setGameMsg(`Found it! That's the ${spotterTarget.name}. Next clue loaded!`);
        setGameIdx((i) => i + 1);
      } else {
        const clicked = components.find((c) => c.zone_3d === zone);
        setGameMsg(`That's the ${clicked?.short_name ?? zone}. Keep hunting for the clue!`);
      }
    }
  };

  const switchDevice = (next: "desktop" | "laptop" | "ports") => {
    setDevice(next);
    setGameMsg(null);
    // Keep the chosen part when the other device has it too
    const zones = next === "ports"
      ? ["usbc", "hdmi", "ethernet", "wifi"]
      : components.filter((c) => c.device_type === "both" || c.device_type === next).map((c) => c.zone_3d);
    if (!zones.includes(selectedZone)) setSelectedZone(next === "ports" ? "usbc" : next === "laptop" ? "battery" : "cpu");
  };

  return (
    <div className="hardware-explorer">
      <nav className="pc-tools-nav explore-lab-nav" role="tablist" aria-label="Explore interactive labs">
        {LAB_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={labMode === t.id}
              className={`pc-tools-tab${labMode === t.id ? " is-active" : ""}`}
              onClick={() => switchLabMode(t.id)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{t.label}</span>
              {t.badge && <span className="lab-nav-xp">{t.badge}</span>}
            </button>
          );
        })}
      </nav>

      {labMode === "assembly" && <VirtualPcAssembly authenticated={authenticated} />}
      {labMode === "id-game" && <HardwareIdGame authenticated={authenticated} />}
      {labMode === "cables" && <CableSimulator authenticated={authenticated} />}
      {labMode === "laptop-teardown" && <LaptopTeardown authenticated={authenticated} />}
      {labMode === "motherboard" && <MotherboardConnectors />}

      {labMode === "explorer" && (
        <>
          <div className="explorer-controls-row">
            <div className="studio-mode-bar" role="group" aria-label="Device type">
              <button type="button" className={`studio-tab${device === "desktop" ? " is-active" : ""}`} onClick={() => switchDevice("desktop")}>
                <Monitor size={15} aria-hidden="true" /> Desktop PC
              </button>
          <button type="button" className={`studio-tab${device === "laptop" ? " is-active" : ""}`} onClick={() => switchDevice("laptop")}>
            <Laptop size={15} aria-hidden="true" /> Laptop
          </button>
          <button type="button" className={`studio-tab${device === "ports" ? " is-active" : ""}`} onClick={() => switchDevice("ports")}>
            <Cable size={15} aria-hidden="true" /> Ports
          </button>
        </div>

        <div className="explorer-view-controls">
          {device !== "ports" && (
            <>
              <button type="button" className={`filter-chip${viewMode === "3d" ? " is-active" : ""}`} onClick={() => setViewMode("3d")}>
                <Box size={14} aria-hidden="true" /> 3D View
              </button>
              <button type="button" className={`filter-chip${viewMode === "2d" ? " is-active" : ""}`} onClick={() => setViewMode("2d")}>
                <Layers size={14} aria-hidden="true" /> 2D Blueprint
              </button>
              {viewMode === "3d" && (
                <button
                  type="button"
                  aria-pressed={exploded}
                  className={`filter-chip${exploded ? " is-active" : ""}`}
                  onClick={() => setExploded((e) => !e)}
                >
                  {exploded ? "Assemble Parts" : "Exploded View"}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="inline-depth-bar" role="group" aria-label="Hardware explanation depth">
        <span className="inline-depth-label">Learning level:</span>
        <div className="inline-depth-pills">
          {MODES.map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} className={`depth-pill${mode === m ? " is-active" : ""}`} onClick={() => setMode(m)}>
              <strong>{m}</strong>
              <span>{m === "Explorer" ? "Visual & game" : m === "Learner" ? "Practical guide" : "Deep specs"}</span>
            </button>
          ))}
        </div>
      </div>

      {mode === "Explorer" && spotterTarget && (
        <div className="spotter-banner">
          <div className="spotter-banner-copy">
            <Gamepad2 size={18} aria-hidden="true" />
            <div>
              <strong>{gameActive ? "Find the Part!" : "Explorer Spotter Game"}</strong>
              <p>
                {gameActive
                  ? spotterTarget.explorer_content.spotterClue
                  : "Test yourself by clicking parts right on the 3D or 2D computer model!"}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              setGameActive((g) => !g);
              setGameMsg(null);
            }}
          >
            {gameActive ? "Stop Game" : "Play Spotter"}
          </button>
          {gameMsg && (
            <p className="spotter-feedback" role="status">
              <Sparkles size={14} aria-hidden="true" /> {gameMsg}
            </p>
          )}
        </div>
      )}

      <div className="explorer-stage-grid">
        <div className="explorer-canvas-panel">
          {device !== "ports" && viewMode === "3d" ? (
            <Hardware3DViewer
              key={device}
              device={device}
              selectedZone={selectedZone}
              exploded={exploded}
              onSelectZone={handleSelectZone}
            />
          ) : (
            <Hardware2DSchematic
              device={device}
              selectedZone={selectedZone}
              onSelectZone={handleSelectZone}
            />
          )}

          <div className="chip-filter-row" style={{ marginTop: 14 }}>
            {visibleComponents.map((comp) => (
              <button
                key={comp.id}
                type="button"
                className={`filter-chip${activeComponent?.id === comp.id ? " is-active" : ""}`}
                onClick={() => handleSelectZone(comp.zone_3d)}
              >
                {comp.short_name}
              </button>
            ))}
          </div>
        </div>

        {activeComponent && (
          <aside className="explorer-inspector" aria-live="polite">
            <div className="inspector-head">
              {ZONE_ART[activeComponent.zone_3d] && <PartArt part={ZONE_ART[activeComponent.zone_3d]} size={180} className="inspector-art" />}
              <span className="status-badge status-info">{activeComponent.category}</span>
              <h2>{activeComponent.name}</h2>
              <p>{activeComponent.summary}</p>
            </div>

            {mode === "Explorer" && (
              <div className="inspector-body">
                <div className="lesson-analogy-banner">{activeComponent.explorer_content.analogy}</div>
                <h3>Fun facts</h3>
                <ul className="tech-notes-list">
                  {activeComponent.explorer_content.funFacts.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
            )}

            {mode === "Learner" && (
              <div className="inspector-body">
                <h3>What it does</h3>
                <p>{activeComponent.learner_content.whatItDoes}</p>
                <h3>Connections</h3>
                <ul className="tech-notes-list">
                  {activeComponent.learner_content.connections.map((c) => <li key={c}>{c}</li>)}
                </ul>
                <h3>Buying &amp; upgrade tips</h3>
                <ul className="tech-notes-list">
                  {activeComponent.learner_content.buyingTips.map((b) => <li key={b}>{b}</li>)}
                </ul>
                <h3>Common warning signs</h3>
                <ul className="tech-notes-list">
                  {activeComponent.learner_content.commonSymptoms.map((s) => <li key={s}>{s}</li>)}
                </ul>
              </div>
            )}

            {mode === "Technical" && (
              <div className="inspector-body">
                <h3>Architecture</h3>
                <p>{activeComponent.technical_content.architecture}</p>
                <div className="tech-kv-list">
                  {activeComponent.technical_content.standards.map((st) => (
                    <div className="tech-kv-row" key={st.label}>
                      <span>{st.label}</span>
                      <strong>{st.value}</strong>
                    </div>
                  ))}
                </div>
                <h3>Diagnostics</h3>
                <ul className="tech-notes-list">
                  {activeComponent.technical_content.diagnostics.map((d) => <li key={d}>{d}</li>)}
                </ul>
                {activeComponent.technical_content.notes.length > 0 && (
                  <>
                    <h3>Engineering notes</h3>
                    <ul className="tech-notes-list">
                      {activeComponent.technical_content.notes.map((n) => <li key={n}>{n}</li>)}
                    </ul>
                  </>
                )}
              </div>
            )}

            {activeComponent.sources.length > 0 && (
              <div className="inspector-sources">
                <p className="eyebrow">Official sources</p>
                {activeComponent.sources.map((src) => (
                  <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer">
                    {src.title} ({src.publisher}) <ExternalLink size={12} aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </aside>
        )}
      </div>
        </>
      )}
    </div>
  );
}
