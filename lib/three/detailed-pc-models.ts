import * as THREE from "three";

export class ResourceTracker {
  geometries: THREE.BufferGeometry[] = [];
  materials: THREE.Material[] = [];
  textures: THREE.Texture[] = [];
  renderTargets: THREE.WebGLRenderTarget[] = [];

  trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  trackMat<T extends THREE.Material>(mat: T): T {
    this.materials.push(mat);
    return mat;
  }

  trackTex<T extends THREE.Texture>(tex: T): T {
    this.textures.push(tex);
    return tex;
  }

  trackTarget<T extends THREE.WebGLRenderTarget>(target: T): T {
    this.renderTargets.push(target);
    return target;
  }

  dispose() {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.renderTargets.forEach((rt) => rt.dispose());
    this.geometries = [];
    this.materials = [];
    this.textures = [];
    this.renderTargets = [];
  }
}

export type BuiltPart = {
  group: THREE.Group;
  fanRotors: THREE.Object3D[];
  accentMats: THREE.MeshStandardMaterial[];
  bodyMats: THREE.MeshStandardMaterial[];
};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function finalizeTexture(
  tracker: ResourceTracker,
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tracker.trackTex(tex);
}

export function createPcbTexture(tracker: ResourceTracker): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#121a1e";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle matte fiberglass grid
  ctx.strokeStyle = "rgba(70, 108, 100, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Gold/copper PCB routing bus traces
  ctx.strokeStyle = "rgba(84, 152, 134, 0.28)";
  ctx.lineWidth = 2;
  const traceStarts = [44, 60, 76, 92, 118, 134, 210, 224, 238, 300, 314, 380, 396];
  for (const y of traceStarts) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(148, y);
    ctx.lineTo(186, y + 32);
    ctx.lineTo(390, y + 32);
    ctx.lineTo(426, y + 6);
    ctx.lineTo(488, y + 6);
    ctx.stroke();
  }

  // Diagonal memory trace lanes
  ctx.strokeStyle = "rgba(182, 152, 92, 0.24)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 12; i += 1) {
    const x = 250 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 82);
    ctx.lineTo(x + 28, 148);
    ctx.lineTo(x + 28, 250);
    ctx.stroke();
  }

  // Tiny copper solder vias
  ctx.fillStyle = "rgba(212, 178, 102, 0.35)";
  for (let i = 0; i < 90; i += 1) {
    const vx = ((i * 73) % 460) + 26;
    const vy = ((i * 137) % 460) + 26;
    ctx.beginPath();
    ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // ATX mounting holes (silkscreen rings)
  const holes = [
    [28, 28], [256, 28], [484, 28],
    [28, 256], [256, 256], [484, 256],
    [28, 484], [256, 484], [484, 484],
  ];
  for (const [hx, hy] of holes) {
    ctx.strokeStyle = "rgba(203, 213, 225, 0.48)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx, hy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#080b0d";
    ctx.beginPath();
    ctx.arc(hx, hy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silkscreen subtle brand line
  ctx.fillStyle = "rgba(148, 186, 175, 0.35)";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText("LEARN-IT PRO SERIES", 46, 472);

  return finalizeTexture(tracker, canvas);
}

export function createMeshTexture(tracker: ResourceTracker): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#192126";
  ctx.fillRect(0, 0, 256, 256);

  // Fine hexagonal-style airflow perforations
  ctx.fillStyle = "#07090b";
  for (let row = 0; row < 26; row += 1) {
    const offset = row % 2 === 0 ? 0 : 6;
    for (let col = 0; col < 26; col += 1) {
      ctx.beginPath();
      ctx.arc(col * 12 + offset + 3, row * 10 + 4, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(tracker, canvas, 2, 3);
}

export function createBrushedMetalTexture(
  tracker: ResourceTracker,
  baseHex = "#39444c",
  streakHex = "rgba(255,255,255,0.06)",
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = streakHex;
  for (let i = 0; i < 240; i += 1) {
    const y = (i * 19) % 256;
    const h = (i % 2) + 1;
    ctx.globalAlpha = 0.25 + ((i * 7) % 10) * 0.05;
    ctx.fillRect(0, y, 256, h);
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(tracker, canvas);
}

export function createPsuStickerTexture(
  tracker: ResourceTracker,
  wattageLabel: string,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 220);
  ctx.fillStyle = "#161b20";
  ctx.fillRect(0, 0, 512, 220);

  // Sleek outer border
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 488, 196);

  // Gold 80+ accent bar
  ctx.fillStyle = "#eab308";
  ctx.fillRect(28, 30, 12, 160);

  ctx.fillStyle = "#f1f5f9";
  ctx.font = "800 58px system-ui, sans-serif";
  ctx.fillText(wattageLabel || "750W", 62, 102);

  ctx.fillStyle = "#eab308";
  ctx.font = "700 26px system-ui, sans-serif";
  ctx.fillText("80+ GOLD · ATX 3.1", 62, 146);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.fillText("SINGLE +12V RAIL · FULL MODULAR", 62, 178);

  return finalizeTexture(tracker, canvas);
}

export function createGpuBadgeTexture(
  tracker: ResourceTracker,
  label: string,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = "#1c2329";
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = "#22c58b";
  ctx.fillRect(0, 82, 512, 14);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "800 38px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(label.toUpperCase().slice(0, 20), 22, 42);
  return finalizeTexture(tracker, canvas);
}

export function createLaptopScreenTexture(tracker: ResourceTracker): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, "#0b2421");
  grad.addColorStop(0.55, "#113d36");
  grad.addColorStop(1, "#1e4d63");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle decorative glowing rings
  ctx.strokeStyle = "rgba(139, 213, 181, 0.28)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(380, 140, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(380, 140, 74, 0, Math.PI * 2);
  ctx.stroke();

  // Mini Learn-It window UI mockup
  ctx.fillStyle = "rgba(15, 23, 30, 0.72)";
  ctx.beginPath();
  ctx.roundRect(42, 44, 240, 180, 12);
  ctx.fill();
  ctx.fillStyle = "#22c58b";
  ctx.beginPath();
  ctx.roundRect(62, 68, 36, 36, 8);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 24px system-ui, sans-serif";
  ctx.fillText("L", 73, 95);
  ctx.font = "700 22px system-ui, sans-serif";
  ctx.fillText("Learn-It OS", 112, 95);
  ctx.fillStyle = "rgba(226, 232, 240, 0.55)";
  ctx.fillRect(62, 126, 178, 12);
  ctx.fillRect(62, 148, 142, 12);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(62, 176, 110, 26);

  // Taskbar
  ctx.fillStyle = "rgba(9, 14, 18, 0.85)";
  ctx.fillRect(0, 290, 512, 30);
  ctx.fillStyle = "#22c58b";
  ctx.beginPath();
  ctx.arc(256, 305, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#64748b";
  ctx.beginPath();
  ctx.arc(236, 305, 5, 0, Math.PI * 2);
  ctx.arc(276, 305, 5, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(tracker, canvas);
}

/**
 * Sets up ACES filmic tone mapping, soft procedural studio PMREM environment reflections,
 * and balanced key/fill/rim/interior lighting so metals, copper, PCB, and glass pop.
 */
export function setupStudioScene(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  tracker: ResourceTracker,
) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Procedural studio lightboxes for crisp metallic reflections (zero external HDRI fetch)
  const envScene = new THREE.Scene();
  const envBg = new THREE.Mesh(
    new THREE.SphereGeometry(20, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x263535, side: THREE.BackSide }),
  );
  envScene.add(envBg);

  const softboxMats: THREE.Material[] = [envBg.material];
  const softboxGeos: THREE.BufferGeometry[] = [envBg.geometry];
  const addSoftbox = (
    w: number,
    h: number,
    pos: [number, number, number],
    rot: [number, number, number],
    color: number,
  ) => {
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
    softboxGeos.push(g);
    softboxMats.push(m);
  };
  addSoftbox(16, 16, [0, 12, 0], [Math.PI / 2, 0, 0], 0xf4faf7);
  addSoftbox(14, 10, [12, 4, 8], [0, -Math.PI * 0.65, 0], 0xffffff);
  addSoftbox(12, 8, [-12, 4, -6], [0, Math.PI * 0.6, 0], 0x92e3ca);
  addSoftbox(10, 8, [4, 2, 14], [0, Math.PI, 0], 0xfff0df);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTarget = tracker.trackTarget(pmrem.fromScene(envScene, 0.04));
  scene.environment = envTarget.texture;
  pmrem.dispose();
  softboxGeos.forEach((g) => g.dispose());
  softboxMats.forEach((m) => m.dispose());

  // Studio lights
  const hemi = new THREE.HemisphereLight(0xf6fbf9, 0x2a3c37, 1.08);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 1.55);
  key.position.set(6, 8, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x8be3c6, 0.9);
  rim.position.set(-6, 4, -5);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xffedd6, 0.65);
  fill.position.set(4, 1, 7);
  scene.add(fill);

  // Subtle interior chassis glow so parts behind glass always look crisp
  const interior = new THREE.PointLight(0xe6fff5, 1.25, 8, 1.45);
  interior.position.set(0.7, 0.35, 0.6);
  scene.add(interior);
}

function addMesh(
  tracker: ResourceTracker,
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.MeshStandardMaterial,
  pos: [number, number, number],
  rot?: [number, number, number],
  opts?: { castShadow?: boolean; receiveShadow?: boolean },
): THREE.Mesh {
  tracker.trackGeo(geo);
  tracker.trackMat(mat);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(...pos);
  if (rot) mesh.rotation.set(...rot);
  mesh.castShadow = opts?.castShadow ?? true;
  mesh.receiveShadow = opts?.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}

export function tagPickables(
  root: THREE.Object3D,
  tagKey: string,
  tagVal: string,
  pickables: THREE.Mesh[],
) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (mesh.userData.ignorePick) return;
      mesh.userData[tagKey] = tagVal;
      pickables.push(mesh);
    }
  });
}

/**
 * Detailed axial cooling fan with frame, screws, 7 angled blades, hub, and glowing ring.
 * Fan blows along its local +Z axis; rotate the returned group to orient.
 */
export function buildSpinningFan(
  tracker: ResourceTracker,
  radius: number,
  depth: number,
  accentHex: number,
): BuiltPart {
  const group = new THREE.Group();
  const accentMats: THREE.MeshStandardMaterial[] = [];
  const bodyMats: THREE.MeshStandardMaterial[] = [];

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e252a,
    metalness: 0.35,
    roughness: 0.55,
  });
  bodyMats.push(frameMat);

  // Outer housing ring
  const ringGeo = new THREE.TorusGeometry(radius, depth * 0.42, 10, 28);
  const outerRing = addMesh(tracker, group, ringGeo, frameMat, [0, 0, 0]);
  outerRing.scale.set(1, 1, 0.9);

  // Glowing LED diffuser ring (subtle modern accent)
  const ledMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.1,
  });
  accentMats.push(ledMat);
  const ledGeo = new THREE.TorusGeometry(radius * 0.91, Math.max(0.014, radius * 0.04), 8, 28);
  addMesh(tracker, group, ledGeo, ledMat, [0, 0, depth * 0.34], undefined, { castShadow: false });

  // 4 square corner ears with silver screw heads
  const earOffset = radius * 0.84;
  const earSize = radius * 0.36;
  const screwMat = new THREE.MeshStandardMaterial({
    color: 0xbac4cd,
    metalness: 0.85,
    roughness: 0.25,
  });
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      addMesh(
        tracker,
        group,
        new THREE.BoxGeometry(earSize, earSize, depth * 0.72),
        frameMat.clone(),
        [sx * earOffset, sy * earOffset, 0],
      );
      addMesh(
        tracker,
        group,
        new THREE.CylinderGeometry(radius * 0.06, radius * 0.06, depth * 0.82, 8),
        screwMat.clone(),
        [sx * earOffset, sy * earOffset, 0],
        [Math.PI / 2, 0, 0],
        { castShadow: false },
      );
    }
  }

  // Spinning rotor hub + 7 curved/angled blades
  const rotor = new THREE.Group();
  group.add(rotor);

  const hubMat = new THREE.MeshStandardMaterial({
    color: 0x2d3740,
    metalness: 0.5,
    roughness: 0.35,
  });
  bodyMats.push(hubMat);
  addMesh(
    tracker,
    rotor,
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, depth * 0.65, 16),
    hubMat,
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
  );
  // Metallic center bearing cap
  addMesh(
    tracker,
    rotor,
    new THREE.CylinderGeometry(radius * 0.14, radius * 0.14, depth * 0.72, 16),
    new THREE.MeshStandardMaterial({ color: 0xd0d8df, metalness: 0.9, roughness: 0.2 }),
    [0, 0, 0.01],
    [Math.PI / 2, 0, 0],
    { castShadow: false },
  );

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x3b4852,
    metalness: 0.25,
    roughness: 0.42,
  });
  bodyMats.push(bladeMat);
  const bladeLen = radius * 0.64;
  const bladeW = radius * 0.24;
  const bladeCount = 7;
  for (let i = 0; i < bladeCount; i += 1) {
    const angle = (i / bladeCount) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.z = angle;
    const blade = addMesh(
      tracker,
      pivot,
      new THREE.BoxGeometry(bladeLen, bladeW, depth * 0.14),
      bladeMat.clone(),
      [radius * 0.54, 0, 0],
      [0.48, 0.12, 0.16],
      { castShadow: false },
    );
    blade.userData.isFanBlade = true;
    rotor.add(pivot);
  }

  return { group, fanRotors: [rotor], accentMats, bodyMats };
}

export function buildDetailedCase(
  tracker: ResourceTracker,
  opts: {
    width: number;
    height: number;
    depth: number;
    showGlass: boolean;
    isItx: boolean;
    accentHex: number;
    caseColor?: number;
  },
): BuiltPart {
  const { width, height, depth, showGlass, isItx, accentHex } = opts;
  const group = new THREE.Group();
  const fanRotors: THREE.Object3D[] = [];
  const accentMats: THREE.MeshStandardMaterial[] = [];
  const bodyMats: THREE.MeshStandardMaterial[] = [];

  const metalTex = createBrushedMetalTexture(tracker, "#34424b", "rgba(255,255,255,0.08)");
  const meshTex = createMeshTexture(tracker);

  const frameColor = opts.caseColor ?? 0x35434c;
  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColor,
    map: metalTex,
    metalness: 0.56,
    roughness: 0.42,
  });
  bodyMats.push(frameMat);

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1e262b,
    metalness: 0.48,
    roughness: 0.5,
  });
  bodyMats.push(darkTrimMat);

  const meshMat = new THREE.MeshStandardMaterial({
    color: 0x3c4b54,
    map: meshTex,
    metalness: 0.42,
    roughness: 0.56,
  });
  bodyMats.push(meshMat);

  const hw = width / 2;
  const hh = height / 2;
  const hd = depth / 2;
  const t = 0.09;

  // Bottom deck, top deck, motherboard spine tray, rear frame wall
  addMesh(tracker, group, new THREE.BoxGeometry(width, t, depth), frameMat, [0, -hh + t / 2, 0]);
  addMesh(tracker, group, new THREE.BoxGeometry(width, t, depth), frameMat, [0, hh - t / 2, 0]);
  // Top magnetic mesh dust filter
  addMesh(tracker, group, new THREE.BoxGeometry(width * 0.68, 0.03, depth * 0.72), meshMat, [0, hh + 0.01, -0.05]);
  // Motherboard backing tray (left side X-)
  addMesh(tracker, group, new THREE.BoxGeometry(t, height - t * 2, depth - t), frameMat, [-hw + t / 2, 0, 0]);
  // Rear wall (Z-)
  addMesh(tracker, group, new THREE.BoxGeometry(width - t, height - t * 2, t), frameMat, [0, 0, -hd + t / 2]);

  // Subtle horizontal PCIe rear slot bracket ribs
  for (let i = 0; i < (isItx ? 2 : 5); i += 1) {
    addMesh(
      tracker,
      group,
      new THREE.BoxGeometry(0.55, 0.06, 0.05),
      darkTrimMat,
      [-0.35, -0.05 - i * 0.16, -hd - 0.02],
      undefined,
      { castShadow: false },
    );
  }

  // Front structural bezel rails + perforated airflow mesh
  const railW = 0.14;
  addMesh(tracker, group, new THREE.BoxGeometry(railW, height, railW), darkTrimMat, [-hw + railW / 2, 0, hd - railW / 2]);
  addMesh(tracker, group, new THREE.BoxGeometry(railW, height, railW), darkTrimMat, [hw - railW / 2, 0, hd - railW / 2]);
  addMesh(tracker, group, new THREE.BoxGeometry(width, railW, railW), darkTrimMat, [0, hh - railW / 2, hd - railW / 2]);
  addMesh(tracker, group, new THREE.BoxGeometry(width, railW, railW), darkTrimMat, [0, -hh + railW / 2, hd - railW / 2]);

  // Semi-open perforated front mesh so intake fan glow peeks straight through!
  const frontMeshMat = new THREE.MeshStandardMaterial({
    color: 0x263137,
    map: meshTex,
    transparent: true,
    opacity: 0.42,
    metalness: 0.5,
    roughness: 0.55,
  });
  bodyMats.push(frontMeshMat);
  const frontPanel = addMesh(tracker, group, new THREE.BoxGeometry(width - 0.24, height - 0.26, 0.05), frontMeshMat, [0, 0, hd - 0.02], undefined, { castShadow: false });
  frontPanel.userData.ignorePick = true;

  // Front-top I/O panel (glowing power button + USB-C + USB-A + audio)
  const pwrLedMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  accentMats.push(pwrLedMat);
  addMesh(tracker, group, new THREE.CylinderGeometry(0.065, 0.065, 0.04, 16), pwrLedMat, [hw - 0.28, hh + 0.01, hd - 0.26], undefined, { castShadow: false });
  addMesh(tracker, group, new THREE.BoxGeometry(0.14, 0.04, 0.08), darkTrimMat, [hw - 0.52, hh + 0.01, hd - 0.26], undefined, { castShadow: false });
  addMesh(tracker, group, new THREE.BoxGeometry(0.11, 0.04, 0.05), darkTrimMat, [hw - 0.72, hh + 0.01, hd - 0.26], undefined, { castShadow: false });

  // 4 machined aluminum/rubber case feet
  const footMat = new THREE.MeshStandardMaterial({ color: 0x1a2024, metalness: 0.4, roughness: 0.7 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x8d99a4, metalness: 0.8, roughness: 0.3 });
  for (const fx of [-hw + 0.28, hw - 0.28]) {
    for (const fz of [-hd + 0.32, hd - 0.32]) {
      addMesh(tracker, group, new THREE.CylinderGeometry(0.16, 0.14, 0.16, 16), footMat, [fx, -hh - 0.08, fz]);
      addMesh(tracker, group, new THREE.CylinderGeometry(0.165, 0.165, 0.04, 16), ringMat, [fx, -hh - 0.03, fz], undefined, { castShadow: false });
    }
  }

  // Cable management rubber grommets on motherboard tray
  for (const gy of [0.75, 0.0, -0.55]) {
    addMesh(tracker, group, new THREE.BoxGeometry(0.06, 0.38, 0.22), darkTrimMat, [-hw + 0.11, gy, hd - 0.82], undefined, { castShadow: false });
  }

  // Bottom ventilated PSU shroud chamber with framed side cutout window revealing the PSU label
  if (!isItx) {
    const floorTopY = -hh + t;
    const shroudTopY = -hh + 0.86;
    const shroudH = shroudTopY - floorTopY;
    const zBack = -hd + t;
    const zFront = hd - 0.54;
    const shroudLen = zFront - zBack;
    const shroudZC = (zBack + zFront) / 2;
    const sideX = hw - 0.14;

    // Top deck with subtle perforated airflow strip
    addMesh(tracker, group, new THREE.BoxGeometry(width - 0.22, 0.05, shroudLen), darkTrimMat, [0.02, shroudTopY, shroudZC]);
    addMesh(tracker, group, new THREE.BoxGeometry(width * 0.56, 0.015, shroudLen * 0.42), meshMat, [-0.14, shroudTopY + 0.03, shroudZC + 0.25], undefined, { castShadow: false });
    // Front vertical closing wall (grounds the shroud onto the floor)
    addMesh(tracker, group, new THREE.BoxGeometry(width - 0.22, shroudH, 0.05), darkTrimMat, [0.02, floorTopY + shroudH / 2, zFront - 0.025]);
    // Side fascia wall in front of the PSU cutout window
    const winBack = -hd + 0.22;
    const winFront = -hd + 1.44;
    const frontWallLen = zFront - winFront;
    addMesh(tracker, group, new THREE.BoxGeometry(0.05, shroudH, frontWallLen), frameMat, [sideX, floorTopY + shroudH / 2, winFront + frontWallLen / 2], undefined, { castShadow: false });
    // Thin top & bottom bezel lips framing the PSU cutout window (keeps full wattage label unobstructed)
    const winLen = winFront - winBack;
    const winZC = (winBack + winFront) / 2;
    addMesh(tracker, group, new THREE.BoxGeometry(0.05, 0.04, winLen), frameMat, [sideX, floorTopY + 0.02, winZC], undefined, { castShadow: false });
    // Rear vertical pillar closing the cutout window edge
    const rearPillarLen = winBack - zBack;
    addMesh(tracker, group, new THREE.BoxGeometry(0.05, shroudH, rearPillarLen), frameMat, [sideX, floorTopY + shroudH / 2, zBack + rearPillarLen / 2], undefined, { castShadow: false });
  }

  // Front spinning intake fans (3× ATX, 2× ITX)
  const frontFanCount = isItx ? 2 : 3;
  const fanRadius = isItx ? 0.42 : 0.48;
  const span = (height - 0.72) / frontFanCount;
  for (let i = 0; i < frontFanCount; i += 1) {
    const fy = -hh + 0.36 + span * (i + 0.5);
    const fan = buildSpinningFan(tracker, fanRadius, 0.16, accentHex);
    fan.group.position.set(0.04, fy, hd - 0.16);
    fan.group.rotation.y = Math.PI;
    fan.group.traverse((o) => { o.userData.ignorePick = true; });
    group.add(fan.group);
    fanRotors.push(...fan.fanRotors);
    accentMats.push(...fan.accentMats);
  }

  // Rear spinning exhaust fan
  const rearFan = buildSpinningFan(tracker, isItx ? 0.34 : 0.42, 0.14, accentHex);
  rearFan.group.position.set(0.05, isItx ? 0.38 : 0.82, -hd + 0.16);
  rearFan.group.traverse((o) => { o.userData.ignorePick = true; });
  group.add(rearFan.group);
  fanRotors.push(...rearFan.fanRotors);
  accentMats.push(...rearFan.accentMats);

  // Crystal-clear tinted tempered glass side panel (non-pickable!)
  if (showGlass) {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff5ec,
      transparent: true,
      opacity: 0.11,
      roughness: 0.08,
      metalness: 0.05,
      reflectivity: 0.85,
      depthWrite: false,
    });
    const glass = addMesh(
      tracker,
      group,
      new THREE.BoxGeometry(0.03, height - 0.18, depth - 0.18),
      glassMat as unknown as THREE.MeshStandardMaterial,
      [hw + 0.01, 0, 0],
      undefined,
      { castShadow: false, receiveShadow: false },
    );
    glass.userData.ignorePick = true;

    // 4 machined chrome thumbscrews
    const thumbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.22 });
    for (const ty of [-hh + 0.18, hh - 0.18]) {
      for (const tz of [-hd + 0.18, hd - 0.18]) {
        const sc = addMesh(tracker, group, new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12), thumbMat, [hw + 0.035, ty, tz], [0, 0, Math.PI / 2], { castShadow: false });
        sc.userData.ignorePick = true;
      }
    }
  }

  return { group, fanRotors, accentMats, bodyMats };
}

export function buildDetailedMotherboard(
  tracker: ResourceTracker,
  opts: { height: number; depth: number; isItx: boolean },
): BuiltPart {
  const { height, depth, isItx } = opts;
  const group = new THREE.Group();
  const pcbTex = createPcbTexture(tracker);
  const alumTex = createBrushedMetalTexture(tracker, "#3e4850", "rgba(255,255,255,0.09)");

  const pcbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pcbTex,
    metalness: 0.22,
    roughness: 0.62,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x38434b,
    map: alumTex,
    metalness: 0.72,
    roughness: 0.34,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd1dae2,
    metalness: 0.92,
    roughness: 0.2,
  });
  const darkSlotMat = new THREE.MeshStandardMaterial({
    color: 0x161b20,
    metalness: 0.25,
    roughness: 0.55,
  });
  const bodyMats = [pcbMat, armorMat];

  // Main PCB plate (vertical in YZ plane, facing +X)
  addMesh(tracker, group, new THREE.BoxGeometry(0.06, height, depth), pcbMat, [0, 0, 0]);

  const hz = depth / 2;
  const hy = height / 2;

  // Brass mounting standoffs peeking on back side
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99c4a, metalness: 0.85, roughness: 0.3 });
  for (const sy of [-hy + 0.14, 0, hy - 0.14]) {
    for (const sz of [-hz + 0.14, hz - 0.14]) {
      addMesh(tracker, group, new THREE.CylinderGeometry(0.035, 0.035, 0.09, 8), brassMat, [-0.06, sy, sz], [0, 0, Math.PI / 2], { castShadow: false });
    }
  }

  // Sculpted Rear I/O Cover Shroud + Left VRM Heatsink (finned aluminum)
  addMesh(tracker, group, new THREE.BoxGeometry(0.24, height * 0.42, 0.3), armorMat, [0.13, hy - height * 0.24, -hz + 0.18]);
  // Rear metallic I/O jacks sticking slightly backward
  const portColors = [0x3b82f6, 0x22c55e, 0xdc2626, 0xcbd5e1];
  for (let i = 0; i < 4; i += 1) {
    addMesh(
      tracker,
      group,
      new THREE.BoxGeometry(0.14, 0.14, 0.12),
      new THREE.MeshStandardMaterial({ color: portColors[i], metalness: 0.7, roughness: 0.3 }),
      [0.08, hy - 0.22 - i * 0.19, -hz - 0.03],
      undefined,
      { castShadow: false },
    );
  }

  // Top VRM heatsink with cooling fin grooves
  addMesh(tracker, group, new THREE.BoxGeometry(0.16, 0.2, depth * 0.36), armorMat, [0.1, hy - 0.15, -hz + depth * 0.38]);
  for (let i = 0; i < 6; i += 1) {
    addMesh(tracker, group, new THREE.BoxGeometry(0.19, 0.03, depth * 0.34), darkSlotMat, [0.11, hy - 0.22 + i * 0.035, -hz + depth * 0.38], undefined, { castShadow: false });
  }

  // Row of metallic power chokes & solid capacitors beside CPU socket
  const chokeY = hy - height * 0.26;
  for (let i = 0; i < 6; i += 1) {
    const cy = chokeY - (i - 2.5) * 0.13;
    addMesh(tracker, group, new THREE.BoxGeometry(0.08, 0.09, 0.09), darkSlotMat, [0.06, cy, -hz + 0.42], undefined, { castShadow: false });
    addMesh(tracker, group, new THREE.CylinderGeometry(0.028, 0.028, 0.08, 10), chromeMat, [0.06, cy, -hz + 0.53], [0, 0, Math.PI / 2], { castShadow: false });
  }

  // Metallic CPU Socket ILM Frame & Retention Arm
  const sockZ = -hz + depth * 0.42;
  const sockY = hy - height * 0.28;
  addMesh(tracker, group, new THREE.BoxGeometry(0.07, 0.62, 0.62), darkSlotMat, [0.05, sockY, sockZ]);
  addMesh(tracker, group, new THREE.BoxGeometry(0.085, 0.54, 0.54), chromeMat, [0.055, sockY, sockZ]);

  // DIMM RAM Slots (4× ATX, 2× ITX) with crisp top/bottom clips
  const dimmCount = isItx ? 2 : 4;
  for (let i = 0; i < dimmCount; i += 1) {
    const dz = sockZ + 0.44 + i * 0.1;
    const isPrimary = dimmCount === 4 ? (i === 1 || i === 3) : true;
    const slotMat = isPrimary ? new THREE.MeshStandardMaterial({ color: 0x3f4c56, metalness: 0.4, roughness: 0.45 }) : darkSlotMat;
    addMesh(tracker, group, new THREE.BoxGeometry(0.09, 0.88, 0.05), slotMat, [0.065, sockY, dz], undefined, { castShadow: false });
    addMesh(tracker, group, new THREE.BoxGeometry(0.11, 0.06, 0.06), chromeMat, [0.075, sockY + 0.47, dz], undefined, { castShadow: false });
    addMesh(tracker, group, new THREE.BoxGeometry(0.11, 0.06, 0.06), chromeMat, [0.075, sockY - 0.47, dz], undefined, { castShadow: false });
  }

  // Metal-reinforced Primary PCIe x16 Slot (and secondary slot on ATX)
  const pcieY = isItx ? -0.45 : -0.22;
  addMesh(tracker, group, new THREE.BoxGeometry(0.12, 0.09, 0.88), chromeMat, [0.07, pcieY, -hz + 0.62]);
  if (!isItx) {
    addMesh(tracker, group, new THREE.BoxGeometry(0.1, 0.08, 0.84), darkSlotMat, [0.065, pcieY - 0.48, -hz + 0.62], undefined, { castShadow: false });
  }

  // Chipset heatsink (bottom right)
  addMesh(tracker, group, new THREE.BoxGeometry(0.14, isItx ? 0.34 : 0.48, isItx ? 0.4 : 0.56), armorMat, [0.085, -hy + 0.42, hz - 0.48]);

  // Silver CR2032 CMOS Coin Battery in black holder
  addMesh(tracker, group, new THREE.CylinderGeometry(0.12, 0.12, 0.05, 18), darkSlotMat, [0.05, pcieY - 0.24, -hz + 0.36], [0, 0, Math.PI / 2], { castShadow: false });
  addMesh(tracker, group, new THREE.CylinderGeometry(0.095, 0.095, 0.06, 18), chromeMat, [0.058, pcieY - 0.24, -hz + 0.36], [0, 0, Math.PI / 2], { castShadow: false });

  // Right-edge 24-pin ATX socket & bottom front-panel headers
  addMesh(tracker, group, new THREE.BoxGeometry(0.11, 0.62, 0.12), darkSlotMat, [0.075, sockY - 0.14, hz - 0.11], undefined, { castShadow: false });
  addMesh(tracker, group, new THREE.BoxGeometry(0.08, 0.1, 0.56), darkSlotMat, [0.06, -hy + 0.09, 0.1], undefined, { castShadow: false });

  return { group, fanRotors: [], accentMats: [], bodyMats };
}

export function buildDetailedCpu(tracker: ResourceTracker): BuiltPart {
  const group = new THREE.Group();
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x16785e, metalness: 0.25, roughness: 0.55 });
  const ihsMat = new THREE.MeshStandardMaterial({
    color: 0xd8e0e6,
    map: createBrushedMetalTexture(tracker, "#cfd8df", "rgba(255,255,255,0.12)"),
    metalness: 0.9,
    roughness: 0.24,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.9, roughness: 0.25 });

  // Substrate green PCB
  addMesh(tracker, group, new THREE.BoxGeometry(0.05, 0.48, 0.48), pcbMat, [0, 0, 0]);
  // Stepped nickel-plated IHS heat spreader
  addMesh(tracker, group, new THREE.BoxGeometry(0.06, 0.4, 0.4), ihsMat, [0.045, 0, 0]);
  // Pin-1 golden corner triangle marker
  addMesh(tracker, group, new THREE.BoxGeometry(0.065, 0.06, 0.06), goldMat, [0.025, -0.19, -0.19], undefined, { castShadow: false });

  return { group, fanRotors: [], accentMats: [], bodyMats: [pcbMat, ihsMat] };
}

export function buildDetailedCooler(
  tracker: ResourceTracker,
  opts: {
    isAio: boolean;
    heightScale: number;
    radDepth: number;
    radLocalOffset: [number, number, number];
    accentHex: number;
  },
): BuiltPart {
  const group = new THREE.Group();
  const fanRotors: THREE.Object3D[] = [];
  const accentMats: THREE.MeshStandardMaterial[] = [];
  const bodyMats: THREE.MeshStandardMaterial[] = [];

  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd17d4c, metalness: 0.92, roughness: 0.26 });
  const finMat = new THREE.MeshStandardMaterial({
    color: 0xc2cbd2,
    metalness: 0.88,
    roughness: 0.3,
  });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x1e252a, metalness: 0.55, roughness: 0.42 });
  bodyMats.push(copperMat, finMat, capMat);

  if (!opts.isAio) {
    // Air Tower Cooler: copper coldplate + 4 U-shaped copper heatpipes + 14 aluminum fins + spinning fan
    const towerLen = Math.max(0.46, Math.min(1.02, opts.heightScale * 0.78));
    addMesh(tracker, group, new THREE.BoxGeometry(0.09, 0.42, 0.42), copperMat, [0.04, 0, 0]);

    // 4× copper heatpipes sweeping through fin stack
    for (let i = 0; i < 4; i += 1) {
      const zOff = (i - 1.5) * 0.13;
      const pipeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.06, -0.18, zOff * 0.5),
        new THREE.Vector3(0.24, -0.22, zOff),
        new THREE.Vector3(towerLen + 0.06, -0.22, zOff),
      ]);
      addMesh(tracker, group, new THREE.TubeGeometry(pipeCurve, 12, 0.024, 8, false), copperMat, [0, 0, 0], undefined, { castShadow: false });
      const pipeCurveTop = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.06, 0.18, zOff * 0.5),
        new THREE.Vector3(0.24, 0.22, zOff),
        new THREE.Vector3(towerLen + 0.06, 0.22, zOff),
      ]);
      addMesh(tracker, group, new THREE.TubeGeometry(pipeCurveTop, 12, 0.024, 8, false), copperMat, [0, 0, 0], undefined, { castShadow: false });
    }

    // 14 stacked brushed-aluminum cooling fins
    const finCount = 14;
    const finStartX = 0.2;
    const finSpan = towerLen - 0.16;
    for (let i = 0; i < finCount; i += 1) {
      const fx = finStartX + (i / (finCount - 1)) * finSpan;
      addMesh(tracker, group, new THREE.BoxGeometry(0.018, 0.66, 0.62), finMat, [fx, 0, 0]);
    }

    // Matte black brushed top aesthetic plate with copper pipe tips
    addMesh(tracker, group, new THREE.BoxGeometry(0.04, 0.68, 0.64), capMat, [towerLen + 0.04, 0, 0]);
    for (let i = 0; i < 4; i += 1) {
      const zOff = (i - 1.5) * 0.13;
      addMesh(tracker, group, new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10), copperMat, [towerLen + 0.065, -0.22, zOff], [0, 0, Math.PI / 2], { castShadow: false });
      addMesh(tracker, group, new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10), copperMat, [towerLen + 0.065, 0.22, zOff], [0, 0, Math.PI / 2], { castShadow: false });
    }

    // Side-mounted spinning 120mm PWM fan (intake toward +Z front side)
    const fan = buildSpinningFan(tracker, 0.29, 0.12, opts.accentHex);
    fan.group.position.set(finStartX + finSpan * 0.5, 0, 0.38);
    group.add(fan.group);
    fanRotors.push(...fan.fanRotors);
    accentMats.push(...fan.accentMats);
  } else {
    // AIO Liquid Cooler: sleek cylindrical pump block + glowing ring + 2 braided tubes + top radiator + fans
    const pumpMat = new THREE.MeshStandardMaterial({ color: 0x1a2228, metalness: 0.72, roughness: 0.22 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: opts.accentHex,
      emissive: opts.accentHex,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });
    accentMats.push(glowMat);
    bodyMats.push(pumpMat);

    addMesh(tracker, group, new THREE.CylinderGeometry(0.28, 0.3, 0.22, 24), pumpMat, [0.14, 0, 0], [0, 0, Math.PI / 2]);
    addMesh(tracker, group, new THREE.TorusGeometry(0.2, 0.025, 10, 28), glowMat, [0.255, 0, 0], [0, Math.PI / 2, 0], { castShadow: false });

    const [rx, ry, rz] = opts.radLocalOffset;
    // Radiator block mounted at roof
    addMesh(tracker, group, new THREE.BoxGeometry(0.68, 0.16, opts.radDepth), capMat, [rx, ry, rz]);
    const fanCount = opts.radDepth > 1.75 ? 3 : 2;
    const fRad = Math.min(0.31, (opts.radDepth / fanCount) * 0.44);
    for (let i = 0; i < fanCount; i += 1) {
      const fz = rz - opts.radDepth / 2 + (opts.radDepth / fanCount) * (i + 0.5);
      const fan = buildSpinningFan(tracker, fRad, 0.12, opts.accentHex);
      fan.group.position.set(rx, ry - 0.13, fz);
      fan.group.rotation.x = Math.PI / 2;
      group.add(fan.group);
      fanRotors.push(...fan.fanRotors);
      accentMats.push(...fan.accentMats);
    }

    // 2 smooth curved braided coolant tubes arching from pump block to front of radiator
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0x161a1e, roughness: 0.85, metalness: 0.1 });
    for (const offset of [-0.07, 0.07]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.18, 0.12, 0.22 + offset),
        new THREE.Vector3(0.58 + offset * 0.8, 0.45, 0.62 + offset),
        new THREE.Vector3(0.45, ry - 0.24, rz + opts.radDepth * 0.36 + offset),
        new THREE.Vector3(rx, ry - 0.04, rz + opts.radDepth * 0.42 + offset),
      ]);
      addMesh(tracker, group, new THREE.TubeGeometry(curve, 22, 0.036, 10, false), tubeMat, [0, 0, 0]);
    }
  }

  return { group, fanRotors, accentMats, bodyMats };
}

export function buildDetailedRam(
  tracker: ResourceTracker,
  opts: { stickCount: number; accentHex: number },
): BuiltPart {
  const group = new THREE.Group();
  const accentMats: THREE.MeshStandardMaterial[] = [];
  const bodyMats: THREE.MeshStandardMaterial[] = [];

  const spreaderMat = new THREE.MeshStandardMaterial({
    color: 0x2b343c,
    map: createBrushedMetalTexture(tracker, "#2a333b", "rgba(255,255,255,0.08)"),
    metalness: 0.72,
    roughness: 0.32,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, metalness: 0.9, roughness: 0.28 });
  const diffuserMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: opts.accentHex,
    emissiveIntensity: 0.88,
    roughness: 0.2,
  });
  accentMats.push(diffuserMat);
  bodyMats.push(spreaderMat);

  for (let i = 0; i < opts.stickCount; i += 1) {
    const zOff = i * 0.18;
    // Aluminum heatspreader fin body
    addMesh(tracker, group, new THREE.BoxGeometry(0.18, 0.78, 0.068), spreaderMat, [0.06, 0, zOff]);
    // Sleek glowing top light bar diffuser facing +X glass
    addMesh(tracker, group, new THREE.BoxGeometry(0.038, 0.74, 0.056), diffuserMat, [0.16, 0, zOff], undefined, { castShadow: false });
    // Subtle gold contact edge at bottom/back
    addMesh(tracker, group, new THREE.BoxGeometry(0.03, 0.72, 0.04), goldMat, [-0.03, 0, zOff], undefined, { castShadow: false });
  }

  return { group, fanRotors: [], accentMats, bodyMats };
}

export function buildDetailedSsd(tracker: ResourceTracker): BuiltPart {
  const group = new THREE.Group();
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x161f26, metalness: 0.25, roughness: 0.55 });
  const sinkMat = new THREE.MeshStandardMaterial({
    color: 0x3a4752,
    map: createBrushedMetalTexture(tracker, "#37434d", "rgba(255,255,255,0.1)"),
    metalness: 0.78,
    roughness: 0.28,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.9, roughness: 0.25 });
  const screwMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.22 });

  addMesh(tracker, group, new THREE.BoxGeometry(0.04, 0.17, 0.68), pcbMat, [0, 0, 0]);
  addMesh(tracker, group, new THREE.BoxGeometry(0.055, 0.14, 0.52), sinkMat, [0.03, 0, 0.01]);
  // Gold M-key contact strip
  addMesh(tracker, group, new THREE.BoxGeometry(0.045, 0.15, 0.06), goldMat, [0.005, 0, -0.32], undefined, { castShadow: false });
  // Silver standoff screw
  addMesh(tracker, group, new THREE.CylinderGeometry(0.025, 0.025, 0.07, 10), screwMat, [0.025, 0, 0.34], [0, 0, Math.PI / 2], { castShadow: false });

  return { group, fanRotors: [], accentMats: [], bodyMats: [pcbMat, sinkMat] };
}

export function buildDetailedGpu(
  tracker: ResourceTracker,
  opts: { lengthVisual: number; label: string; accentHex: number },
): BuiltPart {
  const { lengthVisual, label, accentHex } = opts;
  const group = new THREE.Group();
  const fanRotors: THREE.Object3D[] = [];
  const accentMats: THREE.MeshStandardMaterial[] = [];
  const bodyMats: THREE.MeshStandardMaterial[] = [];

  const shroudMat = new THREE.MeshStandardMaterial({
    color: 0x2a333b,
    map: createBrushedMetalTexture(tracker, "#2b343c", "rgba(255,255,255,0.08)"),
    metalness: 0.72,
    roughness: 0.32,
  });
  const backplateMat = new THREE.MeshStandardMaterial({
    color: 0x455059,
    map: createBrushedMetalTexture(tracker, "#445059", "rgba(255,255,255,0.1)"),
    metalness: 0.82,
    roughness: 0.28,
  });
  const finMat = new THREE.MeshStandardMaterial({ color: 0xadb7bf, metalness: 0.88, roughness: 0.28 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd17d4c, metalness: 0.9, roughness: 0.26 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });
  const badgeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createGpuBadgeTexture(tracker, label),
    metalness: 0.35,
    roughness: 0.35,
  });
  accentMats.push(ledMat);
  bodyMats.push(shroudMat, backplateMat);

  const w = 0.84;
  const h = 0.36;
  const d = lengthVisual;

  // Main aluminum cooling fin stack (visible from side!)
  addMesh(tracker, group, new THREE.BoxGeometry(w - 0.08, h - 0.09, d - 0.14), finMat, [0, -0.02, 0]);
  // 2 copper heatpipes running along side edge
  for (const hy of [-0.08, 0.02]) {
    addMesh(tracker, group, new THREE.CylinderGeometry(0.02, 0.02, d - 0.26, 8), copperMat, [w / 2 - 0.02, hy, 0], [Math.PI / 2, 0, 0], { castShadow: false });
  }

  // Sculpted brushed titanium top backplate
  addMesh(tracker, group, new THREE.BoxGeometry(w + 0.02, 0.048, d), backplateMat, [0, h / 2 - 0.024, 0]);
  // Subtle flow-through dark vent cutout on right end of backplate
  addMesh(tracker, group, new THREE.BoxGeometry(w * 0.65, 0.055, d * 0.22), new THREE.MeshStandardMaterial({ color: 0x0f1418, roughness: 0.7 }), [0.02, h / 2 - 0.02, d * 0.32], undefined, { castShadow: false });

  // Side shroud fascia (visible through tempered glass!)
  addMesh(tracker, group, new THREE.BoxGeometry(0.06, 0.16, d), shroudMat, [w / 2, 0.06, 0]);
  // Glowing LED trim strip along side
  addMesh(tracker, group, new THREE.BoxGeometry(0.072, 0.035, d * 0.88), ledMat, [w / 2 + 0.004, 0.11, 0], undefined, { castShadow: false });
  // Crisp GPU model badge plate
  addMesh(tracker, group, new THREE.BoxGeometry(0.074, 0.11, Math.min(1.05, d * 0.56)), badgeMat, [w / 2 + 0.005, 0.04, 0], undefined, { castShadow: false });

  // Front & rear shroud endcaps
  addMesh(tracker, group, new THREE.BoxGeometry(w, h * 0.72, 0.06), shroudMat, [0, -0.02, d / 2 - 0.03]);
  // Rear chrome PCIe I/O bracket + gold HDMI/DP port accents
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 });
  addMesh(tracker, group, new THREE.BoxGeometry(w + 0.06, h + 0.08, 0.05), chromeMat, [-0.02, -0.02, -d / 2 - 0.01]);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd99f32, metalness: 0.88, roughness: 0.25 });
  for (let i = 0; i < 3; i += 1) {
    addMesh(tracker, group, new THREE.BoxGeometry(0.11, 0.045, 0.06), goldMat, [-0.2 + i * 0.18, 0.04, -d / 2 - 0.025], undefined, { castShadow: false });
  }

  // 12V-2x6 power connector recessed on side edge
  addMesh(tracker, group, new THREE.BoxGeometry(0.1, 0.11, 0.16), new THREE.MeshStandardMaterial({ color: 0x0f1317, roughness: 0.6 }), [w / 2 - 0.06, 0.16, d * 0.12], undefined, { castShadow: false });

  // 2 or 3 recessed spinning axial fans underneath!
  const fanCount = d > 2.0 ? 3 : 2;
  const fRad = Math.min(0.32, (d / fanCount) * 0.42);
  for (let i = 0; i < fanCount; i += 1) {
    const fz = -d / 2 + (d / fanCount) * (i + 0.5);
    const fan = buildSpinningFan(tracker, fRad, 0.07, accentHex);
    fan.group.position.set(0, -h / 2 + 0.02, fz);
    fan.group.rotation.x = Math.PI / 2;
    group.add(fan.group);
    fanRotors.push(...fan.fanRotors);
    accentMats.push(...fan.accentMats);
  }

  return { group, fanRotors, accentMats, bodyMats };
}

export function buildDetailedPsu(
  tracker: ResourceTracker,
  opts: { width: number; height: number; depth: number; wattageLabel: string },
): BuiltPart {
  const { width, height, depth, wattageLabel } = opts;
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1a2026, metalness: 0.52, roughness: 0.44 });
  const stickerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createPsuStickerTexture(tracker, wattageLabel),
    metalness: 0.25,
    roughness: 0.45,
  });
  const bodyMats = [bodyMat];

  addMesh(tracker, group, new THREE.BoxGeometry(width, height, depth), bodyMat, [0, 0, 0]);
  // Crisp wattage sticker facing +X glass panel
  addMesh(tracker, group, new THREE.BoxGeometry(0.02, height * 0.72, depth * 0.84), stickerMat, [width / 2 + 0.008, 0, 0], undefined, { castShadow: false });

  // Rear AC inlet + red I/O rocker switch
  addMesh(tracker, group, new THREE.BoxGeometry(0.26, 0.2, 0.06), new THREE.MeshStandardMaterial({ color: 0x0b0e11 }), [-0.15, 0, -depth / 2 - 0.015], undefined, { castShadow: false });
  addMesh(tracker, group, new THREE.BoxGeometry(0.14, 0.16, 0.05), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }), [0.22, 0, -depth / 2 - 0.015], undefined, { castShadow: false });

  // Front modular connector sockets
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x0d1115, roughness: 0.65 });
  for (let i = 0; i < 4; i += 1) {
    addMesh(tracker, group, new THREE.BoxGeometry(0.18, 0.18, 0.05), socketMat, [-width * 0.28 + i * 0.26, 0.08, depth / 2 + 0.01], undefined, { castShadow: false });
  }

  return { group, fanRotors: [], accentMats: [], bodyMats };
}

/**
 * Adds sleek braided power cables connecting PSU -> 24-pin ATX, PSU -> GPU, and PSU -> 8-pin EPS.
 */
export function buildPowerCables(
  tracker: ResourceTracker,
  opts: {
    caseHalfDepth: number;
    moboX: number;
    gpuX: number;
    gpuY: number;
    gpuZ: number;
    gpuSocketZ: number;
    psuTopY: number;
    shroudTopY?: number;
    isItx?: boolean;
    accentHex?: number;
  },
): THREE.Group {
  const g = new THREE.Group();
  const sleeveMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e252c, roughness: 0.78, metalness: 0.15 }),
  );
  const accentCableMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: opts.accentHex ?? 0x26896d, roughness: 0.52, metalness: 0.2 }),
  );
  const grommetMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x11161a, roughness: 0.85, metalness: 0.1 }),
  );

  const makeCable = (pts: THREE.Vector3[], radius: number, mat: THREE.MeshStandardMaterial) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = tracker.trackGeo(new THREE.TubeGeometry(curve, 22, radius, 8, false));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.ignorePick = true;
    g.add(mesh);
  };

  // 24-pin ATX cable routing cleanly from header straight into motherboard-tray grommet
  const atxZ = opts.isItx ? 0.42 : 0.7;
  makeCable(
    [
      new THREE.Vector3(opts.moboX + 0.1, opts.isItx ? 0.28 : 0.52, atxZ),
      new THREE.Vector3(opts.moboX + 0.18, opts.isItx ? 0.22 : 0.42, atxZ + 0.18),
      new THREE.Vector3(opts.moboX + 0.04, opts.isItx ? 0.04 : 0.18, atxZ + 0.26),
      new THREE.Vector3(opts.moboX - 0.06, opts.isItx ? -0.18 : 0.02, atxZ + 0.24),
    ],
    0.042,
    sleeveMat,
  );

  // GPU 12V-2x6 braided cable snapped dead-center into recessed side-top connector
  const sockX = opts.gpuX + 0.36;
  const sockY = opts.gpuY + 0.16;
  const sockZ = opts.gpuSocketZ;
  if (!opts.isItx && opts.shroudTopY !== undefined) {
    const gromZ = sockZ + 0.08;
    const grommetGeo = tracker.trackGeo(new THREE.BoxGeometry(0.18, 0.03, 0.24));
    const grommet = new THREE.Mesh(grommetGeo, grommetMat);
    grommet.position.set(sockX + 0.04, opts.shroudTopY + 0.026, gromZ);
    grommet.userData.ignorePick = true;
    g.add(grommet);
    makeCable(
      [
        new THREE.Vector3(sockX, sockY, sockZ),
        new THREE.Vector3(sockX + 0.18, sockY - 0.06, sockZ + 0.04),
        new THREE.Vector3(sockX + 0.14, opts.gpuY - 0.26, gromZ),
        new THREE.Vector3(sockX + 0.04, opts.shroudTopY + 0.01, gromZ),
      ],
      0.034,
      accentCableMat,
    );
  } else {
    // Compact ITX: route gently out and forward beside the front of the SFX PSU
    makeCable(
      [
        new THREE.Vector3(sockX, sockY, sockZ),
        new THREE.Vector3(sockX + 0.2, sockY - 0.08, sockZ + 0.06),
        new THREE.Vector3(sockX + 0.24, opts.gpuY - 0.28, sockZ + 0.22),
        new THREE.Vector3(0.08, opts.psuTopY - 0.12, sockZ + 0.18),
      ],
      0.03,
      accentCableMat,
    );
  }

  // Top-left 8-pin EPS CPU cable curving up into upper tray corner
  const epsY = opts.isItx ? 0.88 : 1.44;
  makeCable(
    [
      new THREE.Vector3(opts.moboX + 0.06, epsY, -opts.caseHalfDepth + 0.45),
      new THREE.Vector3(opts.moboX - 0.06, epsY + 0.14, -opts.caseHalfDepth + 0.36),
      new THREE.Vector3(opts.moboX - 0.1, opts.psuTopY + 0.2, -opts.caseHalfDepth + 0.38),
    ],
    0.028,
    sleeveMat,
  );

  return g;
}

/**
 * Applies a crisp highlight/status tint to all body materials of a BuiltPart.
 */
export function applyPartStatusTint(
  part: BuiltPart,
  opts: { emissiveHex: number; emissiveIntensity: number; accentHex?: number; ghostOpacity?: number },
) {
  for (const m of part.bodyMats) {
    m.emissive.setHex(opts.emissiveHex);
    m.emissiveIntensity = opts.emissiveIntensity;
    if (opts.ghostOpacity !== undefined) {
      m.transparent = opts.ghostOpacity < 1;
      m.opacity = opts.ghostOpacity;
    }
  }
  if (opts.accentHex !== undefined) {
    for (const a of part.accentMats) {
      a.color.setHex(opts.accentHex);
      a.emissive.setHex(opts.accentHex);
    }
  }
}

/**
 * Detailed modern unibody laptop internals + open display lid for /explore Laptop 3D view.
 */
export function buildDetailedLaptopParts(tracker: ResourceTracker): {
  entries: { zone: string; built: BuiltPart; basePos: [number, number, number]; explodeOffset: [number, number, number] }[];
  fanRotors: THREE.Object3D[];
} {
  const fanRotors: THREE.Object3D[] = [];
  const alumTex = createBrushedMetalTexture(tracker, "#9aa6af", "rgba(255,255,255,0.12)");
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xbac3cb, map: alumTex, metalness: 0.78, roughness: 0.3 });

  // Lower CNC Aluminum Chassis
  const baseGroup = new THREE.Group();
  const baseMats = [alumMat];
  addMesh(tracker, baseGroup, new THREE.BoxGeometry(3.96, 0.14, 2.66), alumMat, [0, 0, 0]);
  // Perimeter lip rails
  addMesh(tracker, baseGroup, new THREE.BoxGeometry(3.96, 0.1, 0.12), alumMat, [0, 0.08, 1.27], undefined, { castShadow: false });
  addMesh(tracker, baseGroup, new THREE.BoxGeometry(3.96, 0.1, 0.12), alumMat, [0, 0.08, -1.27], undefined, { castShadow: false });
  addMesh(tracker, baseGroup, new THREE.BoxGeometry(0.12, 0.1, 2.66), alumMat, [-1.92, 0.08, 0], undefined, { castShadow: false });
  addMesh(tracker, baseGroup, new THREE.BoxGeometry(0.12, 0.1, 2.66), alumMat, [1.92, 0.08, 0], undefined, { castShadow: false });
  // Dark rear hinge bar
  addMesh(tracker, baseGroup, new THREE.CylinderGeometry(0.08, 0.08, 2.9, 14), new THREE.MeshStandardMaterial({ color: 0x1e252a, metalness: 0.6, roughness: 0.4 }), [0, 0.14, -1.28], [0, 0, Math.PI / 2]);

  // Display Lid & crisp Learn-It OS Screen
  const lidGroup = new THREE.Group();
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x222c32, metalness: 0.7, roughness: 0.32 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createLaptopScreenTexture(tracker),
    emissive: 0x0d2824,
    emissiveIntensity: 0.42,
    roughness: 0.62,
    metalness: 0.02,
  });
  addMesh(tracker, lidGroup, new THREE.BoxGeometry(3.92, 2.4, 0.1), lidMat, [0, 0, 0], [-0.2, 0, 0]);
  addMesh(tracker, lidGroup, new THREE.BoxGeometry(3.64, 2.12, 0.03), screenMat, [0, 0.02, 0.055], [-0.2, 0, 0], { castShadow: false });

  // Motherboard PCB
  const moboGroup = new THREE.Group();
  const moboPcb = new THREE.MeshStandardMaterial({ color: 0xffffff, map: createPcbTexture(tracker), metalness: 0.25, roughness: 0.58 });
  addMesh(tracker, moboGroup, new THREE.BoxGeometry(3.55, 0.06, 1.38), moboPcb, [0, 0, 0]);

  // Segmented multi-cell lithium battery pack
  const batGroup = new THREE.Group();
  const batMat = new THREE.MeshStandardMaterial({ color: 0x1a2026, roughness: 0.52, metalness: 0.22 });
  for (let i = 0; i < 4; i += 1) {
    addMesh(tracker, batGroup, new THREE.BoxGeometry(0.7, 0.13, 0.82), batMat, [-1.14 + i * 0.76, 0, 0]);
  }
  addMesh(tracker, batGroup, new THREE.BoxGeometry(0.42, 0.04, 0.16), new THREE.MeshStandardMaterial({ color: 0xd97706 }), [0, 0.06, -0.45], undefined, { castShadow: false });

  // Mirror-polished CPU & GPU dies
  const cpuGroup = new THREE.Group();
  const dieMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.96, roughness: 0.12 });
  const subMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 });
  addMesh(tracker, cpuGroup, new THREE.BoxGeometry(0.56, 0.05, 0.56), subMat, [0, 0, 0]);
  addMesh(tracker, cpuGroup, new THREE.BoxGeometry(0.32, 0.06, 0.24), dieMat, [0, 0.03, 0], undefined, { castShadow: false });

  const gpuGroup = new THREE.Group();
  const gpuSub = new THREE.MeshStandardMaterial({ color: 0x3b6e94, roughness: 0.45 });
  addMesh(tracker, gpuGroup, new THREE.BoxGeometry(0.62, 0.05, 0.52), gpuSub, [0, 0, 0]);
  addMesh(tracker, gpuGroup, new THREE.BoxGeometry(0.34, 0.06, 0.26), dieMat, [0, 0.03, 0], undefined, { castShadow: false });

  // Dual blower fans + copper vapor-chamber coldplates + twin curved copper heatpipes
  const coolGroup = new THREE.Group();
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd17d4c, metalness: 0.92, roughness: 0.26 });
  for (const fx of [-1.24, 1.24]) {
    const f = buildSpinningFan(tracker, 0.34, 0.1, 0x22c58b);
    f.group.position.set(fx, 0, -0.14);
    f.group.rotation.x = Math.PI / 2;
    coolGroup.add(f.group);
    fanRotors.push(...f.fanRotors);
  }
  // Copper coldplates seated directly over the CPU (-0.32) & GPU (+0.46) dies
  addMesh(tracker, coolGroup, new THREE.BoxGeometry(0.46, 0.035, 0.38), copperMat, [-0.32, 0.02, 0.06]);
  addMesh(tracker, coolGroup, new THREE.BoxGeometry(0.5, 0.035, 0.38), copperMat, [0.46, 0.02, 0.06]);
  const hpCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.14, 0.04, -0.12),
    new THREE.Vector3(-0.32, 0.055, 0.06),
    new THREE.Vector3(0.46, 0.055, 0.06),
    new THREE.Vector3(1.14, 0.04, -0.12),
  ]);
  addMesh(tracker, coolGroup, new THREE.TubeGeometry(hpCurve1, 22, 0.04, 8, false), copperMat, [0, 0, 0]);
  const hpCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.14, 0.04, -0.26),
    new THREE.Vector3(-0.32, 0.05, -0.06),
    new THREE.Vector3(0.46, 0.05, -0.06),
    new THREE.Vector3(1.14, 0.04, -0.26),
  ]);
  addMesh(tracker, coolGroup, new THREE.TubeGeometry(hpCurve2, 20, 0.034, 8, false), copperMat, [0, 0, 0]);

  // SO-DIMM RAM
  const ramGroup = new THREE.Group();
  const ramMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5, metalness: 0.25 });
  const chipMat = new THREE.MeshStandardMaterial({ color: 0x161b20, roughness: 0.6 });
  addMesh(tracker, ramGroup, new THREE.BoxGeometry(0.92, 0.05, 0.34), ramMat, [0, 0, 0]);
  for (let i = 0; i < 4; i += 1) {
    addMesh(tracker, ramGroup, new THREE.BoxGeometry(0.16, 0.065, 0.16), chipMat, [-0.3 + i * 0.2, 0.01, 0], undefined, { castShadow: false });
  }

  // M.2 NVMe SSD
  const ssdBuilt = buildDetailedSsd(tracker);
  ssdBuilt.group.rotation.set(0, Math.PI / 2, Math.PI / 2);

  // Wi-Fi card
  const wifiGroup = new THREE.Group();
  const wifiMat = new THREE.MeshStandardMaterial({ color: 0x22c58b, roughness: 0.45 });
  addMesh(tracker, wifiGroup, new THREE.BoxGeometry(0.32, 0.05, 0.28), wifiMat, [0, 0, 0]);

  // Flush machined side USB-C & HDMI ports nestled into the aluminum edge
  const usbcGroup = new THREE.Group();
  const portChrome = new THREE.MeshStandardMaterial({ color: 0x73a5c2, metalness: 0.85, roughness: 0.24 });
  addMesh(tracker, usbcGroup, new THREE.BoxGeometry(0.08, 0.065, 0.36), portChrome, [0, 0, 0]);

  const hdmiGroup = new THREE.Group();
  const hdmiGold = new THREE.MeshStandardMaterial({ color: 0xd9a13b, metalness: 0.85, roughness: 0.24 });
  addMesh(tracker, hdmiGroup, new THREE.BoxGeometry(0.08, 0.07, 0.4), hdmiGold, [0, 0, 0]);

  return {
    fanRotors,
    entries: [
      { zone: "case", built: { group: baseGroup, fanRotors: [], accentMats: [], bodyMats: baseMats }, basePos: [0, -0.58, 0.25], explodeOffset: [0, -0.45, 0] },
      { zone: "display", built: { group: lidGroup, fanRotors: [], accentMats: [], bodyMats: [lidMat] }, basePos: [0, 0.66, -1.2], explodeOffset: [0, 0.32, -0.48] },
      { zone: "motherboard", built: { group: moboGroup, fanRotors: [], accentMats: [], bodyMats: [moboPcb] }, basePos: [0, -0.44, -0.18], explodeOffset: [0, -0.05, 0] },
      { zone: "battery", built: { group: batGroup, fanRotors: [], accentMats: [], bodyMats: [batMat] }, basePos: [0, -0.36, 0.94], explodeOffset: [0, 0.28, 0.32] },
      { zone: "cpu", built: { group: cpuGroup, fanRotors: [], accentMats: [], bodyMats: [subMat] }, basePos: [-0.32, -0.36, -0.22], explodeOffset: [0, 0.56, -0.1] },
      { zone: "gpu", built: { group: gpuGroup, fanRotors: [], accentMats: [], bodyMats: [gpuSub] }, basePos: [0.46, -0.36, -0.22], explodeOffset: [0.18, 0.56, -0.1] },
      { zone: "cooler", built: { group: coolGroup, fanRotors, accentMats: [], bodyMats: [copperMat] }, basePos: [0, -0.32, -0.28], explodeOffset: [0, 0.92, -0.22] },
      { zone: "ram", built: { group: ramGroup, fanRotors: [], accentMats: [], bodyMats: [ramMat] }, basePos: [0.38, -0.36, 0.26], explodeOffset: [0.28, 0.38, 0.1] },
      { zone: "ssd", built: ssdBuilt, basePos: [-0.74, -0.36, 0.25], explodeOffset: [-0.32, 0.38, 0.1] },
      { zone: "wifi", built: { group: wifiGroup, fanRotors: [], accentMats: [], bodyMats: [wifiMat] }, basePos: [-1.42, -0.36, 0.28], explodeOffset: [-0.42, 0.3, 0.14] },
      { zone: "usbc", built: { group: usbcGroup, fanRotors: [], accentMats: [], bodyMats: [portChrome] }, basePos: [-1.96, -0.49, 0.12], explodeOffset: [-0.38, 0.1, 0.08] },
      { zone: "hdmi", built: { group: hdmiGroup, fanRotors: [], accentMats: [], bodyMats: [hdmiGold] }, basePos: [1.96, -0.49, 0.12], explodeOffset: [0.38, 0.1, 0.08] },
    ],
  };
}
