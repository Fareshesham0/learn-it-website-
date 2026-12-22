"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { CompatibilityReport, PcPartRecord } from "@/lib/pc-compatibility";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

const STATUS_COLORS: Record<"empty" | "ok" | "warning" | "error", number> = {
  empty: 0x6f827c,
  ok: 0x26896d,
  warning: 0xc28f22,
  error: 0xc0463d,
};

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

  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const gpuPart = partsMap.gpu ? bySlug.get(partsMap.gpu) : undefined;
  const casePart = partsMap.case ? bySlug.get(partsMap.case) : undefined;
  const coolerPart = partsMap.cooler ? bySlug.get(partsMap.cooler) : undefined;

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
    const h = Math.max(container.clientHeight, 320);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 60);

    scene.add(new THREE.AmbientLight(0xf3f7f4, 0.98));
    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(5, 7, 7);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x8bd5b5, 0.5);
    rim.position.set(-5, 3, -5);
    scene.add(rim);

    const group = new THREE.Group();
    scene.add(group);
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const pickables: THREE.Mesh[] = [];

    const addSlot = (
      cat: PcPartCategory,
      sw: number,
      sh: number,
      sd: number,
      pos: [number, number, number],
      opts?: { opacity?: number; customColor?: number },
    ) => {
      const status = report.slotStatus[cat];
      const baseColor = opts?.customColor ?? STATUS_COLORS[status];
      const geo = new THREE.BoxGeometry(sw, sh, sd);
      const mat = new THREE.MeshStandardMaterial({
        color: baseColor,
        metalness: 0.32,
        roughness: 0.48,
        transparent: status === "empty" || (opts?.opacity !== undefined && opts.opacity < 1),
        opacity: opts?.opacity ?? (status === "empty" ? 0.3 : 1),
        emissive: selectedCategory === cat ? 0x165e4d : status === "error" ? 0x5c1410 : 0x000000,
        emissiveIntensity: selectedCategory === cat || status === "error" ? 0.45 : 0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.userData = { cat };
      group.add(mesh);
      geos.push(geo);
      mats.push(mat);
      pickables.push(mesh);
      return mesh;
    };

    const isItx = casePart?.specs.formFactor === "Mini-ITX";
    const caseDepth = isItx ? 2.65 : 3.45;
    const caseHeight = isItx ? 2.45 : 3.7;
    const caseColor = report.slotStatus.case === "error" ? 0x8f332d : 0x263832;

    // Case frame
    addSlot("case", 2.0, caseHeight, 0.14, [0, 0, -caseDepth / 2], { customColor: caseColor });
    addSlot("case", 2.0, 0.16, caseDepth, [0, -caseHeight / 2, 0], { customColor: caseColor });
    addSlot("case", 2.0, 0.15, caseDepth, [0, caseHeight / 2, 0], { customColor: caseColor });
    addSlot("case", 0.12, caseHeight, caseDepth, [-0.96, 0, 0], { customColor: caseColor });
    addSlot("case", 1.94, caseHeight - 0.1, 0.12, [0, 0, caseDepth / 2], { customColor: 0x355046, opacity: 0.16 });

    // Optional tinted glass side panel
    if (showGlass) {
      const glassGeo = new THREE.BoxGeometry(0.05, caseHeight - 0.16, caseDepth - 0.16);
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xd9efe4,
        transparent: true,
        opacity: 0.08,
        roughness: 0.15,
      });
      const glass = new THREE.Mesh(glassGeo, glassMat);
      glass.position.set(1.0, 0, 0);
      group.add(glass);
      geos.push(glassGeo);
      mats.push(glassMat);
    }

    // Motherboard
    const moboH = isItx ? 1.5 : 2.3;
    const moboD = isItx ? 1.5 : 2.05;
    addSlot("motherboard", 0.12, moboH, moboD, [-0.72, isItx ? 0.1 : 0.3, -0.25]);

    // CPU
    addSlot("cpu", 0.16, 0.52, 0.52, [-0.56, isItx ? 0.35 : 0.85, -0.25]);

    // Cooler (scaled by real height / AIO)
    const isAio = coolerPart?.specs.coolerType === "AIO";
    const coolerLen = isAio ? 0.45 : Math.min(1.4, ((coolerPart?.specs.heightMm ?? 150) / 170) * 1.15);
    addSlot("cooler", coolerLen, 0.65, 0.62, [-0.52 + coolerLen / 2, isItx ? 0.35 : 0.85, -0.25]);
    if (isAio) {
      const radD = Math.min(caseDepth - 0.4, ((coolerPart?.specs.radiatorMm ?? 240) / 360) * 2.3);
      addSlot("cooler", 0.6, 0.25, radD, [0, caseHeight / 2 - 0.26, 0.05]);
    }

    // RAM sticks
    addSlot("ram", 0.1, 0.72, 0.1, [-0.46, isItx ? 0.35 : 0.85, 0.3]);
    addSlot("ram", 0.1, 0.72, 0.1, [-0.46, isItx ? 0.35 : 0.85, 0.48]);

    // SSD
    addSlot("storage", 0.08, 0.18, 0.62, [-0.54, isItx ? -0.15 : 0.28, -0.15]);

    // GPU (visually extends if too long for case!)
    const maxGpuMm = casePart?.specs.maxGpuLengthMm ?? 360;
    const gpuMm = gpuPart?.specs.lengthMm ?? 240;
    const visualGpuDepth = Math.min(caseDepth + 0.55, (gpuMm / Math.max(maxGpuMm, 260)) * (caseDepth - 0.65));
    const gpuZStart = -caseDepth / 2 + 0.18;
    addSlot("gpu", 0.78, 0.38, visualGpuDepth, [-0.22, isItx ? -0.45 : -0.22, gpuZStart + visualGpuDepth / 2]);

    // PSU bottom chamber
    addSlot("psu", 1.4, 0.68, isItx ? 0.9 : 1.3, [-0.12, -caseHeight / 2 + 0.46, -caseDepth / 2 + 0.82]);

    let theta = 1.12;
    let phi = 1.24;
    let radius = 7.1;
    let dragging = false;
    let moved = false;
    let lx = 0;
    let ly = 0;
    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();

    const onDown = (e: PointerEvent) => { dragging = true; moved = false; lx = e.clientX; ly = e.clientY; };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      theta -= dx * 0.008;
      phi = Math.max(0.45, Math.min(2.1, phi - dy * 0.008));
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
      radius = Math.max(4.6, Math.min(11, radius + e.deltaY * 0.004));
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
    const render = () => {
      raf = requestAnimationFrame(render);
      camera.position.set(
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.cos(theta),
      );
      camera.lookAt(0, -0.08, 0);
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
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [viewMode, showGlass, selectedCategory, partsMap, catalog, report, onSelectCategory, gpuPart, casePart, coolerPart]);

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
      <div ref={mountRef} className="three-canvas-mount" aria-label="Interactive 3D PC Builder case preview" />
      <p className="viewer-hint">Green = OK · Amber = warning · Red = conflict (oversized GPUs visually protrude!) · Click any part to swap</p>
    </div>
  );
}
