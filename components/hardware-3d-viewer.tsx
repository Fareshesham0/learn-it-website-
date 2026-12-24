"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Eye, Keyboard, Pause, Play, RotateCcw } from "lucide-react";
import {
  ARGB_ACCENT,
  LAPTOP_DECK_ZONE,
  buildDetailedCase,
  buildDetailedCooler,
  buildDetailedCpu,
  buildDetailedGpu,
  buildDetailedLaptopParts,
  buildDetailedMotherboard,
  buildDetailedPsu,
  buildDetailedRam,
  buildDetailedSsd,
  buildPowerCables,
  ResourceTracker,
  setupStudioScene,
  tagPickables,
  type BuiltPart,
} from "@/lib/three/detailed-pc-models";
import { attachOrbitPointerControls } from "@/lib/three/orbit-pointer-controls";

type GroupEntry = {
  zone: string;
  built: BuiltPart;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
};

/** Laptop parts visible without taking the keyboard off. */
const LAPTOP_OUTER_ZONES = new Set(["case", "display", "usbc", "hdmi"]);

export function Hardware3DViewer({
  device,
  selectedZone,
  exploded,
  onSelectZone,
}: {
  device: "desktop" | "laptop";
  selectedZone: string;
  exploded: boolean;
  onSelectZone: (zone: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedRef = useRef(selectedZone);
  const explodedRef = useRef(exploded);
  const onSelectRef = useRef(onSelectZone);
  const [webglError, setWebglError] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [insideView, setInsideView] = useState(false);
  const insideRef = useRef(false);
  const autoSpinRef = useRef(false);
  const thetaRef = useRef(device === "desktop" ? 1.04 : 0.42);
  const phiRef = useRef(device === "desktop" ? 1.24 : 1.02);
  const zoomTargetRef = useRef(device === "desktop" ? 8.0 : 7.8);

  useEffect(() => {
    selectedRef.current = selectedZone;
  }, [selectedZone]);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  // Picking a part from outside the viewer opens the laptop, so the part can be seen.
  const [zoneSeen, setZoneSeen] = useState(selectedZone);
  if (zoneSeen !== selectedZone) {
    setZoneSeen(selectedZone);
    if (!LAPTOP_OUTER_ZONES.has(selectedZone)) setInsideView(true);
  }

  useEffect(() => {
    insideRef.current = insideView;
  }, [insideView]);

  useEffect(() => {
    onSelectRef.current = onSelectZone;
  }, [onSelectZone]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  const resetView = () => {
    thetaRef.current = device === "desktop" ? 1.04 : 0.42;
    phiRef.current = device === "desktop" ? 1.24 : 1.02;
    zoomTargetRef.current = device === "desktop" ? 8.0 : 7.8;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const tracker = new ResourceTracker();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    thetaRef.current = device === "desktop" ? 1.04 : 0.42;
    phiRef.current = device === "desktop" ? 1.24 : 1.02;
    zoomTargetRef.current = device === "desktop" ? 8.0 : 7.8;
    setupStudioScene(renderer, scene, tracker, device === "desktop" ? -2.03 : -0.71);

    const root = new THREE.Group();
    scene.add(root);

    const entries: GroupEntry[] = [];
    const pickables: THREE.Mesh[] = [];
    const fanRotors: THREE.Object3D[] = [];
    let cablesGroup: THREE.Group | null = null;
    let deck: { group: THREE.Group; mats: THREE.MeshStandardMaterial[] } | null = null;
    let deckOpacity = 1;

    const addEntry = (
      zone: string,
      built: BuiltPart,
      base: [number, number, number],
      explodeOff: [number, number, number],
    ) => {
      built.group.position.set(...base);
      tagPickables(built.group, "zone", zone, pickables);
      root.add(built.group);
      fanRotors.push(...built.fanRotors);
      entries.push({
        zone,
        built,
        basePos: new THREE.Vector3(...base),
        explodeOffset: new THREE.Vector3(...explodeOff),
      });
    };

    if (device === "desktop") {
      const caseW = 2.12;
      const caseH = 3.72;
      const caseD = 3.56;
      const moboX = -caseW / 2 + 0.19;
      const moboY = 0.34;
      const moboZ = -0.26;
      const moboH = 2.38;
      const moboD = 2.12;
      const sockY = moboY + moboH / 2 - moboH * 0.28;
      const sockZ = moboZ - moboD / 2 + moboD * 0.42;

      addEntry(
        "case",
        buildDetailedCase(tracker, {
          width: caseW,
          height: caseH,
          depth: caseD,
          showGlass: true,
          isItx: false,
          accentHex: ARGB_ACCENT,
        }),
        [0, 0, 0],
        [-1.7, 0, -0.1],
      );

      addEntry(
        "motherboard",
        buildDetailedMotherboard(tracker, { height: moboH, depth: moboD, isItx: false }),
        [moboX, moboY, moboZ],
        [0.55, 0, 0],
      );

      addEntry("cpu", buildDetailedCpu(tracker), [moboX + 0.08, sockY, sockZ], [1.05, 0.1, 0]);

      addEntry(
        "cooler",
        buildDetailedCooler(tracker, {
          isAio: false,
          heightScale: 1.05,
          radDepth: 1.8,
          radLocalOffset: [0, 1.0, 0],
          accentHex: ARGB_ACCENT,
        }),
        [moboX + 0.12, sockY, sockZ],
        [2.0, 0.35, -0.1],
      );

      addEntry(
        "ram",
        buildDetailedRam(tracker, { stickCount: 2, accentHex: ARGB_ACCENT }),
        [moboX + 0.12, sockY, sockZ + 0.54],
        [1.15, 0.1, 0.7],
      );

      addEntry("ssd", buildDetailedSsd(tracker), [moboX + 0.06, 0.22, moboZ - 0.14], [1.0, -0.1, 0.3]);

      addEntry(
        "gpu",
        buildDetailedGpu(tracker, { lengthVisual: 2.38, label: "RTX 5070", accentHex: ARGB_ACCENT }),
        [moboX + 0.54, -0.18, -0.35],
        [1.7, -0.45, 0.35],
      );

      addEntry(
        "psu",
        buildDetailedPsu(tracker, { width: 1.48, height: 0.66, depth: 1.38, wattageLabel: "750W" }),
        [0.06, -caseH / 2 + 0.45, -caseD / 2 + 0.83],
        [1.3, -0.2, 0.2],
      );

      // Rear I/O detail pickables for Explore Ports & Wi-Fi zones
      const addPortBadge = (zone: string, color: number, size: [number, number, number], pos: [number, number, number], exp: [number, number, number]) => {
        const g = new THREE.Group();
        const m = new THREE.MeshStandardMaterial({ color, metalness: 0.72, roughness: 0.3 });
        const geo = tracker.trackGeo(new THREE.BoxGeometry(...size));
        tracker.trackMat(m);
        const mesh = new THREE.Mesh(geo, m);
        g.add(mesh);
        addEntry(zone, { group: g, fanRotors: [], accentMats: [], bodyMats: [m] }, pos, exp);
      };
      addPortBadge("ethernet", 0x8f96a3, [0.18, 0.2, 0.34], [moboX + 0.1, 0.9, -1.66], [-1.7, 0.1, -0.7]);
      addPortBadge("usbc", 0xb9bfca, [0.08, 0.16, 0.34], [moboX + 0.1, 1.28, -1.66], [-1.7, 0.2, -0.7]);
      addPortBadge("hdmi", 0xd8a84e, [0.2, 0.09, 0.3], [moboX + 0.3, -0.18, -1.68], [-1.7, -0.1, -0.7]);
      addPortBadge("wifi", 0x3a63b8, [0.1, 0.2, 0.24], [moboX + 0.08, -0.58, -0.78], [1.0, -0.2, -0.2]);

      cablesGroup = buildPowerCables(tracker, {
        caseHalfDepth: caseD / 2,
        moboX,
        gpuX: moboX + 0.54,
        gpuY: -0.18,
        gpuZ: -0.35,
        gpuSocketZ: -0.35 + 2.38 * 0.12,
        psuTopY: -caseH / 2 + 0.78,
        shroudTopY: -caseH / 2 + 0.86,
        isItx: false,
        accentHex: ARGB_ACCENT,
      });
      root.add(cablesGroup);
    } else {
      const laptop = buildDetailedLaptopParts(tracker);
      for (const item of laptop.entries) {
        addEntry(item.zone, item.built, item.basePos, item.explodeOffset);
      }
      deck = laptop.deck;
      deck.group.position.set(...laptop.deck.basePos);
      tagPickables(deck.group, "zone", LAPTOP_DECK_ZONE, pickables);
      root.add(deck.group);
      deckOpacity = insideRef.current || explodedRef.current ? 0 : 1;
    }

    // Orbit state
    let hoveredZone: string | null = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const setPointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickZone = (clientX: number, clientY: number): string | null => {
      setPointer(clientX, clientY);
      raycaster.setFromCamera(pointer, camera);
      const deckShown = deckOpacity > 0.5;
      const zone = raycaster
        .intersectObjects(pickables, false)
        .find((h) => deckShown || h.object.userData.zone !== LAPTOP_DECK_ZONE)?.object.userData.zone;
      return typeof zone === "string" ? zone : null;
    };

    const controls = attachOrbitPointerControls(renderer.domElement, {
      onRotate: (dx, dy) => {
        thetaRef.current -= dx * 0.008;
        phiRef.current = Math.max(0.35, Math.min(2.15, phiRef.current - dy * 0.008));
      },
      onPinch: (factor) => {
        zoomTargetRef.current = Math.max(4.2, Math.min(11.5, zoomTargetRef.current * factor));
      },
      onTap: (clientX, clientY) => {
        const zone = pickZone(clientX, clientY);
        if (zone === LAPTOP_DECK_ZONE) setInsideView(true);
        else if (zone) onSelectRef.current(zone);
      },
    });
    const onHover = (e: PointerEvent) => {
      if (e.pointerType === "touch" || controls.isActive()) return;
      hoveredZone = pickZone(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hoveredZone ? "pointer" : "grab";
    };
    const onLeave = () => {
      hoveredZone = null;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomTargetRef.current = Math.max(4.2, Math.min(11.5, zoomTargetRef.current + e.deltaY * 0.004));
    };

    renderer.domElement.addEventListener("pointermove", onHover);
    renderer.domElement.addEventListener("pointerleave", onLeave);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    const resizeObserver = new ResizeObserver((entriesList) => {
      for (const entry of entriesList) {
        const w = Math.max(entry.contentRect.width, 280);
        const h = Math.max(entry.contentRect.height, 300);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const tempTarget = new THREE.Vector3();
    let explodeFactor = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const goalExplode = explodedRef.current ? 1 : 0;
      explodeFactor += (goalExplode - explodeFactor) * 0.09;

      if (cablesGroup) {
        cablesGroup.visible = explodeFactor < 0.25;
      }
      tracker.argbTexture.offset.x -= dt * 0.12;
      if (deck) {
        const goal = insideRef.current || explodedRef.current ? 0 : 1;
        deckOpacity += (goal - deckOpacity) * 0.14;
        if (Math.abs(goal - deckOpacity) < 0.01) deckOpacity = goal;
        deck.group.visible = deckOpacity > 0;
        for (const m of deck.mats) {
          // Key legends are always see-through; everything else only while fading.
          if (!m.map) m.transparent = deckOpacity < 1;
          m.opacity = deckOpacity;
        }
      }
      if (autoSpinRef.current && !controls.isActive()) {
        thetaRef.current += dt * 0.35;
      }
      for (const rotor of fanRotors) {
        rotor.rotation.z -= dt * 3.6;
      }

      for (const entry of entries) {
        tempTarget.copy(entry.basePos).addScaledVector(entry.explodeOffset, explodeFactor);
        entry.built.group.position.lerp(tempTarget, 0.16);
        const isSelected = entry.zone === selectedRef.current;
        const isHovered = entry.zone === hoveredZone;
        const emHex = isSelected ? 0x2f5bea : isHovered ? 0x4a5f9e : 0x000000;
        const emInt = isSelected ? 0.42 : isHovered ? 0.22 : 0;
        for (const m of entry.built.bodyMats) {
          m.emissive.setHex(emHex);
          m.emissiveIntensity = emInt;
        }
      }

      const r = zoomTargetRef.current * (camera.aspect < 1.1 ? Math.min(1.35, 1.12 / Math.max(camera.aspect, 0.72)) : 1);
      // Step back as the desktop spreads out, so every part stays in frame
      const distance = r * (device === "desktop" ? 1 + explodeFactor * 0.16 : 1);
      const phi = phiRef.current;
      const theta = thetaRef.current;
      camera.position.set(
        distance * Math.sin(phi) * Math.sin(theta),
        distance * Math.cos(phi),
        distance * Math.sin(phi) * Math.cos(theta),
      );
      camera.lookAt(0, device === "desktop" ? 0.02 : 0.42, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", onHover);
      renderer.domElement.removeEventListener("pointerleave", onLeave);
      renderer.domElement.removeEventListener("wheel", onWheel);
      tracker.dispose();
      renderer.dispose();
    };
  }, [device]);

  if (webglError) {
    return (
      <div className="viewer-fallback">
        <p>3D WebGL view isn&apos;t available in this browser — switch to the <strong>2D Blueprint</strong> tab right above to inspect every component interactively.</p>
      </div>
    );
  }

  return (
    <div className="three-canvas-shell">
      <div className="three-viewer-toolbar">
        {device === "laptop" && !exploded && (
          <button type="button" className="three-viewer-btn" onClick={() => setInsideView((v) => !v)}>
            {insideView ? <Keyboard size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
            {insideView ? "Show keyboard" : "Look inside"}
          </button>
        )}
        <button
          type="button"
          className={`three-viewer-btn${autoSpin ? " is-active" : ""}`}
          onClick={() => setAutoSpin((s) => !s)}
          aria-pressed={autoSpin}
        >
          {autoSpin ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
          {autoSpin ? "Pause" : "Spin"}
        </button>
        <button type="button" className="three-viewer-btn" onClick={resetView}>
          <RotateCcw size={13} aria-hidden="true" /> Reset
        </button>
      </div>
      <div ref={containerRef} className="three-canvas-mount" aria-label={`Interactive 3D ${device} viewer`} />
      <p className="viewer-hint">Drag to rotate · Scroll or pinch to zoom · {device === "laptop" && !insideView && !exploded ? "Tap the keyboard to look inside" : "Tap any part to inspect"}</p>
    </div>
  );
}
