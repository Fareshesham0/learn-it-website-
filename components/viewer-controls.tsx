"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, Power, RotateCcw, Undo2 } from "lucide-react";
import { checkPowerOn, type MachineKind } from "@/lib/power-on-check";
import type { PartOffsets } from "@/lib/three/removable-parts";

/** Shared state for switching a 3D machine on and off and taking parts out of it. */
export function useMachine(machine: MachineKind, emptySlots: string[] = []) {
  const [on, setOn] = useState(true);
  const [removed, setRemoved] = useState<string[]>([]);
  const offsetsRef = useRef<PartOffsets>(new Map());
  const stutterRef = useRef<() => void>(() => {});

  const status = checkPowerOn(machine, [...emptySlots, ...removed]);
  const running = on && status.canStart;

  const togglePower = () => {
    if (!running && !status.canStart) {
      setOn(false);
      stutterRef.current();
      return;
    }
    setOn(!running);
  };
  const changeRemoved = (next: string[]) => {
    setRemoved(next);
    // Pulling a vital part cuts the power; putting it back still needs the power button.
    if (!checkPowerOn(machine, [...emptySlots, ...next]).canStart) setOn(false);
  };
  const putBack = () => {
    offsetsRef.current.clear();
    setRemoved([]);
  };

  // Read by the render loop and pointer handlers without rebuilding the scene.
  const live = useRef({ running, togglePower, changeRemoved });
  useEffect(() => {
    live.current = { running, togglePower, changeRemoved };
  });

  const message = status.message ?? (running ? null : "Switched off. Press the power button to start it.");
  return { running, removed, message, togglePower, putBack, offsetsRef, stutterRef, live };
}

export function ViewerToolbar({
  machine,
  autoSpin,
  onToggleSpin,
  onReset,
  children,
}: {
  machine: Pick<ReturnType<typeof useMachine>, "running" | "removed" | "togglePower" | "putBack">;
  autoSpin: boolean;
  onToggleSpin: () => void;
  onReset: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="three-viewer-toolbar">
      {children}
      {machine.removed.length > 0 && (
        <button type="button" className="three-viewer-btn" onClick={machine.putBack}>
          <Undo2 size={13} aria-hidden="true" /> Put parts back
        </button>
      )}
      <button
        type="button"
        className={`three-viewer-btn is-power${machine.running ? " is-on" : ""}`}
        onClick={machine.togglePower}
        aria-pressed={machine.running}
      >
        <Power size={13} aria-hidden="true" /> {machine.running ? "Shut down" : "Turn on"}
      </button>
      <button type="button" className={`three-viewer-btn${autoSpin ? " is-active" : ""}`} onClick={onToggleSpin} aria-pressed={autoSpin}>
        {autoSpin ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
        {autoSpin ? "Pause" : "Spin"}
      </button>
      <button type="button" className="three-viewer-btn" onClick={onReset}>
        <RotateCcw size={13} aria-hidden="true" /> Reset
      </button>
    </div>
  );
}
