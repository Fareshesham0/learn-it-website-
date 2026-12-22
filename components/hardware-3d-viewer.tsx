"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type PartEntry = {
  zone: string;
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  baseColor: number;
};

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
  const zoomTargetRef = useRef(device === "desktop" ? 7.2 : 6.6);

  useEffect(() => {
    selectedRef.current = selectedZone;
  }, [selectedZone]);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    onSelectRef.current = onSelectZone;
  }, [onSelectZone]);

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
    const height = Math.max(container.clientHeight, 340);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    zoomTargetRef.current = device === "desktop" ? 7.2 : 6.6;

    // Clean studio lighting matching Learn It sage/forest aesthetic
    const ambient = new THREE.AmbientLight(0xf3f7f4, 0.95);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(5, 8, 7);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x8bd5b5, 0.55);
    rimLight.position.set(-6, 3, -5);
    scene.add(rimLight);

    const root = new THREE.Group();
    scene.add(root);

    const parts: PartEntry[] = [];
    const pickables: THREE.Mesh[] = [];
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const addBox = (
      zone: string,
      w: number,
      h: number,
      d: number,
      color: number,
      pos: [number, number, number],
      explode: [number, number, number] = [0, 0, 0],
      opts?: { opacity?: number; metalness?: number; roughness?: number; rotX?: number },
    ) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mat = new THREE.MeshStandardMaterial({
        color,
        metalness: opts?.metalness ?? 0.28,
        roughness: opts?.roughness ?? 0.52,
        transparent: opts?.opacity !== undefined && opts.opacity < 1,
        opacity: opts?.opacity ?? 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      if (opts?.rotX) mesh.rotation.x = opts.rotX;
      mesh.userData = { zone };
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
      geometries.push(geo);
      materials.push(mat);
      pickables.push(mesh);
      parts.push({
        zone,
        mesh,
        basePos: new THREE.Vector3(...pos),
        explodeOffset: new THREE.Vector3(...explode),
        baseColor: color,
      });
      return mesh;
    };

    if (device === "desktop") {
      // Case shell frame (back, bottom, top, front mesh, rear I/O)
      addBox("case", 2.3, 3.8, 0.16, 0x263832, [0, 0, -1.65], [0, 0, -0.75]);
      addBox("case", 2.3, 0.18, 3.4, 0x1e2d28, [0, -1.9, 0], [0, -0.55, 0]);
      addBox("case", 2.3, 0.16, 3.4, 0x2d433b, [0, 1.9, 0], [0, 0.55, 0]);
      addBox("case", 2.24, 3.62, 0.14, 0x355046, [0, 0, 1.65], [0, 0, 0.85], { opacity: 0.14 });
      addBox("case", 0.12, 3.65, 3.35, 0x263832, [-1.1, 0, 0], [-0.95, 0, 0]);

      // Rear I/O ports panel (HDMI, USB-C, Ethernet)
      addBox("ethernet", 0.22, 0.46, 0.48, 0x3f6988, [-0.98, 0.7, -1.18], [-1.1, 0.1, -0.45]);
      addBox("usbc", 0.2, 0.34, 0.34, 0x628ea8, [-0.98, 1.18, -1.18], [-1.1, 0.3, -0.45]);

      // Motherboard
      addBox("motherboard", 0.12, 2.45, 2.15, 0x174f45, [-0.72, 0.35, -0.35], [-0.35, 0, 0], { roughness: 0.65 });

      // CPU chip
      addBox("cpu", 0.12, 0.55, 0.55, 0x7cb99d, [-0.55, 0.88, -0.35], [0.25, 0.15, 0], { metalness: 0.55 });

      // CPU Tower Cooler
      addBox("cooler", 0.68, 0.72, 0.68, 0x8ea39a, [-0.12, 0.88, -0.35], [1.15, 0.25, 0], { metalness: 0.62, roughness: 0.35 });

      // RAM sticks (dual-channel)
      addBox("ram", 0.1, 0.82, 0.1, 0x2f8a6e, [-0.46, 0.88, 0.22], [0.65, 0.25, 0.2]);
      addBox("ram", 0.1, 0.82, 0.1, 0x2f8a6e, [-0.46, 0.88, 0.42], [0.8, 0.25, 0.35]);

      // NVMe SSD
      addBox("ssd", 0.08, 0.19, 0.68, 0x3b4d5e, [-0.56, 0.3, -0.25], [0.55, -0.1, 0.1]);

      // Dedicated GPU card
      addBox("gpu", 0.82, 0.38, 1.95, 0x344650, [-0.26, -0.22, -0.18], [1.05, -0.25, 0.25], { metalness: 0.52 });
      addBox("hdmi", 0.2, 0.18, 0.42, 0xd8a84e, [-0.72, -0.22, -1.25], [-0.9, -0.35, -0.6]);

      // Wi-Fi card
      addBox("wifi", 0.08, 0.26, 0.28, 0x62b48e, [-0.56, -0.7, -0.65], [0.6, -0.2, -0.35]);

      // PSU bottom chamber
      addBox("psu", 1.55, 0.72, 1.38, 0x1d262b, [-0.15, -1.42, -0.82], [0, -0.55, -0.45], { metalness: 0.45 });
    } else {
      // Modern unibody laptop
      addBox("motherboard", 3.6, 0.1, 2.35, 0x165246, [0, -0.42, 0.25], [0, -0.1, 0], { roughness: 0.58 });
      // Chassis base
      addBox("case", 3.9, 0.16, 2.6, 0x3b4d47, [0, -0.58, 0.25], [0, -0.55, 0], { metalness: 0.5, roughness: 0.4 });
      // Display lid & hinge
      addBox("display", 3.88, 2.35, 0.12, 0x1e2c28, [0, 0.62, -1.08], [0, 0.55, -0.65], { rotX: -0.18, metalness: 0.42 });
      addBox("display", 3.55, 2.02, 0.04, 0x2f6b61, [0, 0.62, -1.0], [0, 0.58, -0.52], { rotX: -0.18, roughness: 0.25 });

      // Battery cells along front palmrest
      addBox("battery", 2.9, 0.14, 0.86, 0x222c30, [0, -0.26, 0.96], [0, 0.35, 0.55], { roughness: 0.6 });
      // SoC / CPU
      addBox("cpu", 0.58, 0.12, 0.58, 0x7cb99d, [-0.3, -0.26, -0.2], [0, 0.68, -0.15], { metalness: 0.58 });
      // Discrete mobile GPU die
      addBox("gpu", 0.62, 0.12, 0.52, 0x4b7496, [0.48, -0.26, -0.2], [0.25, 0.62, -0.15], { metalness: 0.52 });
      // Cooling blowers + heatpipes
      addBox("cooler", 0.68, 0.13, 0.62, 0x8ea39a, [-1.25, -0.25, -0.35], [-0.45, 0.55, -0.35], { metalness: 0.6 });
      addBox("cooler", 0.68, 0.13, 0.62, 0x8ea39a, [1.28, -0.25, -0.35], [0.45, 0.55, -0.35], { metalness: 0.6 });
      addBox("cooler", 1.9, 0.06, 0.16, 0xc98a52, [0.05, -0.18, -0.45], [0, 0.9, -0.35], { metalness: 0.72, roughness: 0.3 });
      // SO-DIMM RAM
      addBox("ram", 0.95, 0.1, 0.28, 0x2f8a6e, [0.35, -0.26, 0.25], [0.35, 0.45, 0.1]);
      // M.2 NVMe SSD
      addBox("ssd", 0.92, 0.09, 0.26, 0x3b4d5e, [-0.75, -0.26, 0.25], [-0.35, 0.45, 0.1]);
      // Wi-Fi card
      addBox("wifi", 0.34, 0.09, 0.3, 0x62b48e, [-1.45, -0.26, 0.35], [-0.55, 0.35, 0.2]);
      // Side USB-C & HDMI
      addBox("usbc", 0.14, 0.1, 0.36, 0x73a5c2, [-1.92, -0.42, 0.15], [-0.6, 0.1, 0.1]);
      addBox("hdmi", 0.14, 0.12, 0.42, 0xd8a84e, [1.92, -0.42, 0.15], [0.6, 0.1, 0.1]);
    }

    // Orbit state
    let theta = device === "desktop" ? 1.15 : 0.42;
    let phi = device === "desktop" ? 1.24 : 0.98;
    let dragging = false;
    let moved = false;
    let lastX = 0;
    let lastY = 0;
    let hoveredZone: string | null = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const setPointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = false;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
        theta -= dx * 0.008;
        phi = Math.max(0.35, Math.min(2.15, phi - dy * 0.008));
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        setPointer(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(pickables, false);
        hoveredZone = hits[0]?.object?.userData?.zone ?? null;
        renderer.domElement.style.cursor = hoveredZone ? "pointer" : "grab";
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!moved) {
        setPointer(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(pickables, false);
        const z = hits[0]?.object?.userData?.zone;
        if (typeof z === "string") onSelectRef.current(z);
      }
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomTargetRef.current = Math.max(4.4, Math.min(11.5, zoomTargetRef.current + e.deltaY * 0.004));
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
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

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const goalExplode = explodedRef.current ? 1 : 0;
      explodeFactor += (goalExplode - explodeFactor) * 0.09;

      for (const entry of parts) {
        tempTarget.copy(entry.basePos).addScaledVector(entry.explodeOffset, explodeFactor);
        entry.mesh.position.lerp(tempTarget, 0.16);
        const mat = entry.mesh.material as THREE.MeshStandardMaterial;
        const isSelected = entry.zone === selectedRef.current;
        const isHovered = entry.zone === hoveredZone;
        if (isSelected) {
          mat.emissive.setHex(0x1f9e7f);
          mat.emissiveIntensity = 0.55;
        } else if (isHovered) {
          mat.emissive.setHex(0x286f5f);
          mat.emissiveIntensity = 0.3;
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }

      const r = zoomTargetRef.current;
      camera.position.set(
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.cos(theta),
      );
      camera.lookAt(0, device === "desktop" ? -0.1 : 0.1, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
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
      <div ref={containerRef} className="three-canvas-mount" aria-label={`Interactive 3D ${device} viewer`} />
      <p className="viewer-hint">Drag to rotate · Scroll to zoom · Click any part to inspect</p>
    </div>
  );
}
