"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { CompatibilityReport, PcPartRecord } from "@/lib/pc-compatibility";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";
import {
  applyPartStatusTint,
  buildDetailedCase,
  buildDetailedCooler,
  buildDetailedCpu,
  buildDetailedGpu,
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

const ACCENT_BY_STATUS: Record<"empty" | "ok" | "warning" | "error", number> = {
  empty: 0x64748b,
  ok: 0x22c58b,
  warning: 0xf59e0b,
  error: 0xef4444,
};

function getPartTint(
  status: "empty" | "ok" | "warning" | "error",
  isSelected: boolean,
): { emissiveHex: number; emissiveIntensity: number; accentHex: number; ghostOpacity?: number } {
  if (status === "error") {
    return { emissiveHex: 0xb91c1c, emissiveIntensity: 0.2, accentHex: ACCENT_BY_STATUS.error };
  }
  if (status === "warning") {
    return { emissiveHex: 0xb45309, emissiveIntensity: 0.14, accentHex: ACCENT_BY_STATUS.warning };
  }
  if (status === "empty") {
    return {
      emissiveHex: isSelected ? 0x0f766e : 0x000000,
      emissiveIntensity: isSelected ? 0.2 : 0,
      accentHex: ACCENT_BY_STATUS.empty,
      ghostOpacity: 0.24,
    };
  }
  return {
    emissiveHex: isSelected ? 0x0f766e : 0x000000,
    emissiveIntensity: isSelected ? 0.18 : 0,
    accentHex: ACCENT_BY_STATUS.ok,
  };
}

export function PcBuilderCanvas({
  viewMode,
  showGlass,
  selectedCategory,
  partsMap,
  catalog,
  report,
  onSelectCategory,
}: {
  viewMode: "3d" | "2d";
  showGlass: boolean;
  selectedCategory: PcPartCategory;
  partsMap: PcBuildPartsMap;
  catalog: PcPartRecord[];
  report: CompatibilityReport;
  onSelectCategory: (cat: PcPartCategory) => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const autoSpinRef = useRef(false);
  const thetaRef = useRef(1.04);
  const phiRef = useRef(1.24);
  const radiusRef = useRef(8.0);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const gpuPart = partsMap.gpu ? bySlug.get(partsMap.gpu) : undefined;
  const casePart = partsMap.case ? bySlug.get(partsMap.case) : undefined;
  const coolerPart = partsMap.cooler ? bySlug.get(partsMap.cooler) : undefined;
  const psuPart = partsMap.psu ? bySlug.get(partsMap.psu) : undefined;

  const resetView = () => {
    thetaRef.current = 1.04;
    phiRef.current = 1.24;
    radiusRef.current = 8.0;
  };

  useEffect(() => {
    if (viewMode !== "3d") return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    const w = Math.max(container.clientWidth, 300);
    const h = Math.max(container.clientHeight, 340);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const tracker = new ResourceTracker();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 60);
    setupStudioScene(renderer, scene, tracker);

    const root = new THREE.Group();
    scene.add(root);

    const pickables: THREE.Mesh[] = [];
    const fanRotors: THREE.Object3D[] = [];

    const registerPart = (
      cat: PcPartCategory,
      built: BuiltPart,
      pos: [number, number, number],
    ) => {
      built.group.position.set(...pos);
      applyPartStatusTint(built, getPartTint(report.slotStatus[cat], selectedCategory === cat));
      tagPickables(built.group, "cat", cat, pickables);
      root.add(built.group);
      fanRotors.push(...built.fanRotors);
    };

    const isItx = casePart?.specs.formFactor === "Mini-ITX";
    const caseW = isItx ? 1.88 : 2.12;
    const caseH = isItx ? 2.58 : 3.72;
    const caseD = isItx ? 2.68 : 3.56;
    const overallAccent =
      report.status === "incompatible" ? ACCENT_BY_STATUS.error
        : report.status === "warnings" ? ACCENT_BY_STATUS.warning
          : ACCENT_BY_STATUS.ok;

    // 1. Detailed case chassis with perforated mesh, feet, thumbscrews & spinning case fans
    const pcCase = buildDetailedCase(tracker, {
      width: caseW,
      height: caseH,
      depth: caseD,
      showGlass,
      isItx,
      accentHex: overallAccent,
      caseColor: report.slotStatus.case === "error" ? 0x452d2f : 0x35434c,
    });
    registerPart("case", pcCase, [0, 0, 0]);

    // 2. Detailed ATX / ITX motherboard with VRM armor, chokes, DIMM clips, CMOS & PCIe armor
    const moboH = isItx ? 1.6 : 2.38;
    const moboD = isItx ? 1.6 : 2.12;
    const moboX = -caseW / 2 + 0.19;
    const moboY = isItx ? 0.1 : 0.34;
    const moboZ = -0.26;
    const mobo = buildDetailedMotherboard(tracker, { height: moboH, depth: moboD, isItx });
    registerPart("motherboard", mobo, [moboX, moboY, moboZ]);

    // 3. CPU socket chip
    const sockY = moboY + moboH / 2 - moboH * 0.28;
    const sockZ = moboZ - moboD / 2 + moboD * 0.42;
    const cpu = buildDetailedCpu(tracker);
    registerPart("cpu", cpu, [moboX + 0.08, sockY, sockZ]);

    // 4. Air tower cooler or AIO liquid cooler with braided tubes & top radiator fans
    const isAio = coolerPart?.specs.coolerType === "AIO";
    const radDepth = Math.min(caseD - 0.56, ((coolerPart?.specs.radiatorMm ?? 240) / 360) * 2.38);
    const cooler = buildDetailedCooler(tracker, {
      isAio,
      heightScale: Math.min(1.45, ((coolerPart?.specs.heightMm ?? 155) / 165) * 1.15),
      radDepth,
      radLocalOffset: [-moboX - 0.12, caseH / 2 - 0.2 - sockY, 0.1 - sockZ],
      accentHex: ACCENT_BY_STATUS[report.slotStatus.cooler],
    });
    registerPart("cooler", cooler, [moboX + 0.12, sockY, sockZ]);

    // 5. RAM modules in dual-channel slots
    const ram = buildDetailedRam(tracker, {
      stickCount: isItx ? 2 : 2,
      accentHex: ACCENT_BY_STATUS[report.slotStatus.ram],
    });
    registerPart("ram", ram, [moboX + 0.12, sockY, sockZ + (isItx ? 0.48 : 0.54)]);

    // 6. M.2 NVMe SSD
    const ssd = buildDetailedSsd(tracker);
    registerPart("storage", ssd, [moboX + 0.06, isItx ? -0.14 : 0.22, moboZ - 0.14]);

    // 7. Detailed multi-fan GPU (protrudes visibly through front if too long for case!)
    const maxGpuMm = casePart?.specs.maxGpuLengthMm ?? 360;
    const gpuMm = gpuPart?.specs.lengthMm ?? 240;
    const visualGpuDepth = Math.min(caseD + 0.65, Math.max(1.5, (gpuMm / Math.max(maxGpuMm, 260)) * (caseD - 0.72)));
    const gpuZStart = -caseD / 2 + 0.22;
    const gpuX = moboX + 0.54;
    const gpuY = isItx ? -0.35 : -0.18;
    const gpuZ = gpuZStart + visualGpuDepth / 2;
    const gpuLabel = gpuPart ? gpuPart.model : "GPU Slot";
    const gpu = buildDetailedGpu(tracker, {
      lengthVisual: visualGpuDepth,
      label: gpuLabel,
      accentHex: ACCENT_BY_STATUS[report.slotStatus.gpu],
    });
    registerPart("gpu", gpu, [gpuX, gpuY, gpuZ]);

    // 8. Detailed PSU with wattage label & braided power cables
    const psuDepth = isItx ? 0.92 : 1.38;
    const psuTopY = -caseH / 2 + 0.78;
    const psu = buildDetailedPsu(tracker, {
      width: isItx ? 1.2 : 1.48,
      height: 0.66,
      depth: psuDepth,
      wattageLabel: psuPart?.specs.wattage ? `${psuPart.specs.wattage}W` : "PSU",
    });
    registerPart("psu", psu, [isItx ? -0.14 : 0.06, -caseH / 2 + 0.45, -caseD / 2 + psuDepth / 2 + 0.14]);

    // Sleek braided power cables tying PSU, motherboard, and GPU together
    const cables = buildPowerCables(tracker, {
      caseHalfDepth: caseD / 2,
      moboX,
      gpuX,
      gpuY,
      gpuZ,
      gpuSocketZ: gpuZ + visualGpuDepth * 0.12,
      psuTopY,
      shroudTopY: isItx ? undefined : -caseH / 2 + 0.86,
      isItx,
      accentHex: overallAccent,
    });
    root.add(cables);

    // Interaction state
    let dragging = false;
    let moved = false;
    let lx = 0;
    let ly = 0;
    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = false;
      lx = e.clientX;
      ly = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      thetaRef.current -= dx * 0.008;
      phiRef.current = Math.max(0.42, Math.min(2.1, phiRef.current - dy * 0.008));
      lx = e.clientX;
      ly = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (!moved) {
        const rect = renderer.domElement.getBoundingClientRect();
        ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ptr, camera);
        const hits = raycaster.intersectObjects(pickables, false);
        const cat = hits[0]?.object?.userData?.cat as PcPartCategory | undefined;
        if (cat) onSelectCategory(cat);
      }
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      radiusRef.current = Math.max(4.4, Math.min(11, radiusRef.current + e.deltaY * 0.004));
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = Math.max(entry.contentRect.width, 280);
        const nh = Math.max(entry.contentRect.height, 300);
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      }
    });
    ro.observe(container);

    let raf = 0;
    const clock = new THREE.Clock();
    const render = () => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (autoSpinRef.current && !dragging) {
        thetaRef.current += dt * 0.35;
      }

      // Spin all cooling fans smoothly (case intake/exhaust, cooler, AIO rad, GPU axial fans)
      for (const rotor of fanRotors) {
        rotor.rotation.z -= dt * 3.8;
      }

      const r = radiusRef.current * (camera.aspect < 1.1 ? Math.min(1.35, 1.12 / Math.max(camera.aspect, 0.72)) : 1);
      const phi = phiRef.current;
      const theta = thetaRef.current;
      camera.position.set(
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.cos(theta),
      );
      camera.lookAt(0, 0.02, 0);
      renderer.render(scene, camera);
    };
    render();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      tracker.dispose();
      renderer.dispose();
    };
  }, [viewMode, showGlass, selectedCategory, partsMap, catalog, report, onSelectCategory, gpuPart, casePart, coolerPart, psuPart]);

  if (viewMode === "2d" || webglError) {
    const cls = (cat: PcPartCategory) =>
      `builder-svg-slot is-${report.slotStatus[cat]}${selectedCategory === cat ? " is-focused" : ""}`;
    const maxGpu = casePart?.specs.maxGpuLengthMm ?? 360;
    const curGpu = gpuPart?.specs.lengthMm ?? 240;
    const gpuBarWidth = Math.min(340, Math.round((curGpu / maxGpu) * 240));

    return (
      <div className="schematic-wrap">
        <svg viewBox="0 0 600 380" className="hardware-svg" role="img" aria-label="2D PC Builder compatibility schematic">
          <rect x="65" y="18" width="440" height="344" rx="18" className={cls("case")} onClick={() => onSelectCategory("case")} />
          <text x="86" y="42" className="schematic-sub">
            {casePart ? `${casePart.brand} ${casePart.model}` : "Select PC Case"}
          </text>

          <rect x="100" y="56" width="280" height="214" rx="12" className={cls("motherboard")} onClick={() => onSelectCategory("motherboard")} />
          <text x="114" y="76" className="schematic-mini">Board: {report.slotStatus.motherboard.toUpperCase()}</text>

          <rect x="172" y="92" width="76" height="62" rx="8" className={cls("cpu")} onClick={() => onSelectCategory("cpu")} />
          <text x="210" y="128" textAnchor="middle" className="schematic-label">CPU</text>

          <rect x="160" y="74" width="102" height="16" rx="5" className={cls("cooler")} onClick={() => onSelectCategory("cooler")} />
          <text x="211" y="86" textAnchor="middle" className="schematic-mini">Cooler</text>

          <rect x="278" y="88" width="20" height="72" rx="4" className={cls("ram")} onClick={() => onSelectCategory("ram")} />
          <rect x="304" y="88" width="20" height="72" rx="4" className={cls("ram")} onClick={() => onSelectCategory("ram")} />
          <text x="301" y="175" textAnchor="middle" className="schematic-mini">RAM</text>

          <rect x="168" y="174" width="96" height="22" rx="5" className={cls("storage")} onClick={() => onSelectCategory("storage")} />
          <text x="216" y="189" textAnchor="middle" className="schematic-mini">SSD</text>

          <rect x="118" y="208" width={gpuBarWidth} height="44" rx="8" className={cls("gpu")} onClick={() => onSelectCategory("gpu")} />
          <text x={118 + Math.min(gpuBarWidth, 240) / 2} y="234" textAnchor="middle" className="schematic-label">
            GPU {gpuPart ? `${curGpu}mm` : "(opt)"}
          </text>

          <rect x="100" y="286" width="190" height="60" rx="10" className={cls("psu")} onClick={() => onSelectCategory("psu")} />
          <text x="195" y="321" textAnchor="middle" className="schematic-label">
            PSU {partsMap.psu ? `${bySlug.get(partsMap.psu)?.specs.wattage ?? ""}W` : ""}
          </text>
        </svg>
        <p className="viewer-hint">Green = compatible · Amber = warning · Red = conflict / clearance overflow · Click any slot to edit</p>
      </div>
    );
  }

  return (
    <div className="three-canvas-shell">
      <div className="three-viewer-toolbar">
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
      <div ref={mountRef} className="three-canvas-mount" aria-label="Interactive 3D PC Builder case preview" />
      <p className="viewer-hint">Drag to rotate · Scroll to zoom · Click any part to swap · Red glow = conflict, Amber = warning</p>
    </div>
  );
}
