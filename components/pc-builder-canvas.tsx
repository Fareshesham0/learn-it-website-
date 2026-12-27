"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useMachine, ViewerToolbar } from "@/components/viewer-controls";
import { BOARD_PARTS, findBlocker, isRemovable } from "@/lib/power-on-check";
import type { CompatibilityReport, PcPartRecord } from "@/lib/pc-compatibility";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";
import {
  ARGB_ACCENT,
  GLASS_PANEL,
  GPU_CABLE,
  POWER_BUTTON,
  REAR_DETAIL,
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
import { attachOrbitPointerControls } from "@/lib/three/orbit-pointer-controls";
import { createPartDragger, createPowerState } from "@/lib/three/removable-parts";

const ACCENT_BY_STATUS: Record<"empty" | "ok" | "warning" | "error", number> = {
  empty: 0x6b7280,
  ok: ARGB_ACCENT,
  warning: 0xf59e0b,
  error: 0xef4444,
};

const SELECTED_GLOW = 0x2f5bea;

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
      emissiveHex: isSelected ? SELECTED_GLOW : 0x000000,
      emissiveIntensity: isSelected ? 0.35 : 0,
      accentHex: ACCENT_BY_STATUS.empty,
      ghostOpacity: 0.24,
    };
  }
  return {
    emissiveHex: isSelected ? SELECTED_GLOW : 0x000000,
    emissiveIntensity: isSelected ? 0.35 : 0,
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
  const onSelectRef = useRef(onSelectCategory);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const disposeOldRef = useRef<(() => void) | null>(null);
  const tintRef = useRef<((selected: PcPartCategory) => void) | null>(null);
  const selectedRef = useRef(selectedCategory);
  const emptySlots = (Object.keys(report.slotStatus) as PcPartCategory[]).filter((c) => report.slotStatus[c] === "empty");
  const machine = useMachine("desktop", emptySlots);
  const { offsetsRef, stutterRef, live, setHint } = machine;

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  // Kept in a ref so a parent re-render never rebuilds the scene mid-drag.
  useEffect(() => {
    onSelectRef.current = onSelectCategory;
  }, [onSelectCategory]);

  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const gpuPart = partsMap.gpu ? bySlug.get(partsMap.gpu) : undefined;
  const casePart = partsMap.case ? bySlug.get(partsMap.case) : undefined;
  const coolerPart = partsMap.cooler ? bySlug.get(partsMap.cooler) : undefined;
  const psuPart = partsMap.psu ? bySlug.get(partsMap.psu) : undefined;

  const resetView = () => {
    thetaRef.current = 1.04;
    phiRef.current = 1.24;
    radiusRef.current = 8.0;
    machine.putBack();
  };

  // One renderer for as long as the 3D view is open: starting a new one takes seconds on a slow phone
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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;
    return () => {
      rendererRef.current = null;
      disposeOldRef.current?.();
      disposeOldRef.current = null;
      renderer.dispose();
    };
  }, [viewMode]);

  // Rebuilds the model when a part changes
  useEffect(() => {
    const container = mountRef.current;
    const renderer = rendererRef.current;
    if (viewMode !== "3d" || !container || !renderer) return;

    const w = Math.max(container.clientWidth, 300);
    const h = Math.max(container.clientHeight, 340);
    renderer.setSize(w, h);

    const isItx = casePart?.specs.formFactor === "Mini-ITX";
    const caseW = isItx ? 1.88 : 2.12;
    const caseH = isItx ? 2.58 : 3.72;
    const caseD = isItx ? 2.68 : 3.56;

    const tracker = new ResourceTracker();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 60);

    setupStudioScene(renderer, scene, tracker, -caseH / 2 - 0.17);

    const root = new THREE.Group();
    scene.add(root);

    const pickables: THREE.Mesh[] = [];
    const fanRotors: THREE.Object3D[] = [];
    const lightMats: THREE.MeshStandardMaterial[] = [];
    const movable: { key: string; group: THREE.Object3D; home: THREE.Vector3 }[] = [];

    const placed: { cat: PcPartCategory; built: BuiltPart }[] = [];
    const tintPart = (cat: PcPartCategory, built: BuiltPart, selected: PcPartCategory) => {
      const tint = getPartTint(report.slotStatus[cat], selected === cat);
      // The case is so large that a full-strength glow would wash out all its detail
      if (cat === "case") tint.emissiveIntensity *= 0.25;
      applyPartStatusTint(built, tint);
    };

    const registerPart = (
      cat: PcPartCategory,
      built: BuiltPart,
      pos: [number, number, number],
    ) => {
      built.group.position.set(...pos);
      tintPart(cat, built, selectedRef.current);
      placed.push({ cat, built });
      tagPickables(built.group, "cat", cat, pickables);
      root.add(built.group);
      fanRotors.push(...built.fanRotors);
      lightMats.push(...built.accentMats);
      if (isRemovable("desktop", cat)) movable.push({ key: cat, group: built.group, home: built.group.position.clone() });
    };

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
      caseColor: report.slotStatus.case === "error" ? 0xd98a8a : 0xe6e8ec,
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

    tintRef.current = (selected) => placed.forEach(({ cat, built }) => tintPart(cat, built, selected));

    // Interaction state
    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();

    // Case fans come out one by one, separately from the case they are built into
    for (const child of pcCase.group.children) {
      const key = child.userData.part as string | undefined;
      if (key?.startsWith("fan-")) movable.push({ key, group: child, home: child.position.clone() });
    }
    const glass = root.getObjectByName(GLASS_PANEL);
    const rearDetail = root.getObjectByName(REAR_DETAIL);
    const gpuCables = root.getObjectsByProperty("name", GPU_CABLE);
    // People who asked their device for less motion get still fans and lights
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const power = createPowerState(lightMats, calm ? [] : fanRotors, live.current.running ? 1 : 0);
    stutterRef.current = power.stutter;
    const homes = new Map(movable.map((m) => [m.key, m.home]));
    const dragger = createPartDragger({
      element: renderer.domElement,
      scene,
      camera,
      tracker,
      parts: movable,
      homeOf: (key, out) => out.copy(homes.get(key)!),
      onBoard: BOARD_PARTS,
      body: pcCase.group,
      blockedBy: (key) =>
        findBlocker("desktop", key, (p) => report.slotStatus[p as PcPartCategory] !== "empty" && !offsetsRef.current.has(p)),
      onHint: setHint,
      offsets: offsetsRef.current,
      exit: new THREE.Vector3(2.1, 0, 0),
      pick: (ray) => {
        const hit = ray.intersectObjects(pickables, false)[0];
        const key: string | undefined = hit?.object.userData.part ?? hit?.object.userData.cat;
        return hit && key && isRemovable("desktop", key) ? { key, point: hit.point } : null;
      },
      onChange: (removed) => live.current.changeRemoved(removed),
    });

    const controls = attachOrbitPointerControls(renderer.domElement, {
      onGrab: dragger.grab,
      onGrabMove: dragger.move,
      onGrabEnd: dragger.release,
      onRotate: (dx, dy) => {
        thetaRef.current -= dx * 0.008;
        phiRef.current = Math.max(0.42, Math.min(2.1, phiRef.current - dy * 0.008));
      },
      onPinch: (factor) => {
        radiusRef.current = Math.max(4.4, Math.min(11, radiusRef.current * factor));
      },
      onTap: (clientX, clientY) => {
        const rect = renderer.domElement.getBoundingClientRect();
        ptr.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        ptr.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ptr, camera);
        const hits = raycaster.intersectObjects(pickables, false);
        if (hits[0]?.object.userData.part === POWER_BUTTON) {
          live.current.togglePower();
          return;
        }
        const cat = hits[0]?.object?.userData?.cat as PcPartCategory | undefined;
        if (cat) onSelectRef.current(cat);
      },
    });
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      radiusRef.current = Math.max(4.4, Math.min(11, radiusRef.current + e.deltaY * 0.004));
    };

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

    // Drawing a model nobody can see drains phone batteries
    let onScreen = true;
    const viewObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    });
    viewObserver.observe(container);

    let raf = 0;
    const clock = new THREE.Clock();
    const render = () => {
      raf = requestAnimationFrame(render);
      if (!onScreen) return;
      const dt = Math.min(clock.getDelta(), 0.05);

      if (!calm) tracker.argbTexture.offset.x -= dt * 0.12;
      power.update(dt, live.current.running);
      dragger.update(performance.now() / 1000);
      if (glass) glass.visible = offsetsRef.current.size === 0;
      cables.visible = !offsetsRef.current.has("motherboard") && !offsetsRef.current.has("psu");
      for (const cable of gpuCables) cable.visible = !offsetsRef.current.has("gpu");

      if (autoSpinRef.current && !controls.isActive()) {
        thetaRef.current += dt * 0.35;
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
      if (rearDetail) rearDetail.visible = camera.position.z < -1;
      renderer.render(scene, camera);
      // The old model goes only now, so its compiled shaders are reused instead of built again
      disposeOldRef.current?.();
      disposeOldRef.current = null;
    };
    render();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      viewObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("wheel", onWheel);
      tintRef.current = null;
      if (rendererRef.current === renderer) {
        const older = disposeOldRef.current;
        disposeOldRef.current = () => {
          older?.();
          tracker.dispose();
        };
      } else {
        tracker.dispose();
      }
    };
  }, [viewMode, showGlass, partsMap, catalog, report, gpuPart, casePart, coolerPart, psuPart, live, offsetsRef, stutterRef, setHint]);

  // Tapping a part only moves the highlight
  useEffect(() => {
    selectedRef.current = selectedCategory;
    tintRef.current?.(selectedCategory);
  }, [selectedCategory]);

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
      <ViewerToolbar machine={machine} autoSpin={autoSpin} onToggleSpin={() => setAutoSpin((s) => !s)} onReset={resetView} />
      <div ref={mountRef} className="three-canvas-mount" role="img" aria-label="Interactive 3D PC Builder case preview" />
      {machine.message && <p className={`viewer-status is-${machine.message.tone}`} role="status">{machine.message.text}</p>}
      <p className="viewer-hint">Drag a part out, then fit it back yourself · Drag the case to rotate · Tap a part to swap · Red = conflict, amber = warning</p>
    </div>
  );
}
