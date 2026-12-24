import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/** Accent colour meaning "no problem": parts glow with the shared multicolour light strip. */
export const ARGB_ACCENT = 0xffffff;

export class ResourceTracker {
  geometries: THREE.BufferGeometry[] = [];
  materials: THREE.Material[] = [];
  textures: THREE.Texture[] = [];
  renderTargets: THREE.WebGLRenderTarget[] = [];
  private argb: THREE.CanvasTexture | null = null;
  private brushed: THREE.CanvasTexture | null = null;

  /** Shared light-strip gradient. Shift `offset.x` over time to make the colours flow. */
  get argbTexture(): THREE.CanvasTexture {
    this.argb ??= createArgbTexture(this);
    return this.argb;
  }

  get brushedTexture(): THREE.CanvasTexture {
    this.brushed ??= createBrushedMetalTexture(this);
    return this.brushed;
  }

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
    this.argb = null;
    this.brushed = null;
  }
}

/** Box with softened edges, so parts catch highlights like moulded or machined pieces. */
function box(w: number, h: number, d: number, radius = 0.022): THREE.BufferGeometry {
  const thinnest = Math.min(w, h, d);
  if (thinnest < 0.045) return new THREE.BoxGeometry(w, h, d);
  return new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, thinnest * 0.3));
}

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const x = w / 2;
  const y = h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  return shape;
}

/** Rounded plate standing in the XY plane, centred on its own thickness. */
function plate(w: number, h: number, thickness: number, r: number, hole?: THREE.Path): THREE.BufferGeometry {
  const shape = roundedRect(w, h, r);
  if (hole) shape.holes.push(hole);
  const bevel = Math.min(0.015, thickness * 0.25, w * 0.01);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness - bevel * 2,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geo.translate(0, 0, -(thickness - bevel * 2) / 2);
  return geo;
}

/** Material that glows multicolour when healthy, or in one flat status colour otherwise. */
function lightMaterial(tracker: ResourceTracker, accentHex: number, intensity: number): THREE.MeshStandardMaterial {
  const isArgb = accentHex === ARGB_ACCENT;
  return new THREE.MeshStandardMaterial({
    color: isArgb ? 0x111111 : accentHex,
    emissive: accentHex,
    emissiveMap: isArgb ? tracker.argbTexture : null,
    emissiveIntensity: intensity,
    roughness: 0.3,
  });
}

/** `userData.part` of the invisible, finger-sized target around a machine's power button. */
export const POWER_BUTTON = "power-button";

function addPowerButtonTarget(tracker: ResourceTracker, parent: THREE.Object3D, size: [number, number, number], pos: [number, number, number]) {
  const mesh = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(...size)), tracker.trackMat(new THREE.MeshBasicMaterial()));
  mesh.position.set(...pos);
  mesh.visible = false; // Raycasts still hit it
  mesh.userData.part = POWER_BUTTON;
  parent.add(mesh);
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

function createArgbTexture(tracker: ResourceTracker): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 8);
  const stops = ["#00b8d9", "#1f5bff", "#7c2bff", "#f0187a", "#ff6a1a", "#f0187a", "#7c2bff", "#1f5bff", "#00b8d9"];
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 8);
  const tex = finalizeTexture(tracker, canvas);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export function createPcbTexture(tracker: ResourceTracker): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  ctx.fillStyle = "#15171c";
  ctx.fillRect(0, 0, 1024, 1024);

  // Routed traces: straight runs joined by 45-degree jogs, in bundles like a real board
  const bundle = (x: number, y: number, count: number, run: number, jog: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < count; i += 1) {
      const o = i * 9;
      ctx.beginPath();
      ctx.moveTo(x, y + o);
      ctx.lineTo(x + run - o * 0.4, y + o);
      ctx.lineTo(x + run + jog - o * 0.4, y + o + jog);
      ctx.lineTo(x + run * 1.9, y + o + jog);
      ctx.stroke();
    }
  };
  bundle(40, 110, 9, 260, 70, "rgba(146, 158, 184, 0.3)");
  bundle(430, 330, 12, 210, 90, "rgba(214, 170, 92, 0.34)");
  bundle(60, 520, 10, 240, 60, "rgba(146, 158, 184, 0.28)");
  bundle(360, 690, 11, 250, 80, "rgba(214, 170, 92, 0.28)");
  bundle(90, 830, 7, 330, 40, "rgba(146, 158, 184, 0.26)");

  // Solder vias
  ctx.fillStyle = "rgba(222, 184, 112, 0.6)";
  for (let i = 0; i < 260; i += 1) {
    ctx.beginPath();
    ctx.arc(((i * 173) % 960) + 32, ((i * 337) % 960) + 32, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Plated mounting holes
  for (const hx of [56, 512, 968]) {
    for (const hy of [56, 512, 968]) {
      ctx.fillStyle = "#c9ccd2";
      ctx.beginPath();
      ctx.arc(hx, hy, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#08090b";
      ctx.beginPath();
      ctx.arc(hx, hy, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = "rgba(235, 238, 244, 0.75)";
  ctx.font = "700 34px system-ui, sans-serif";
  ctx.fillText("LEARN-IT PRO", 100, 940);

  return finalizeTexture(tracker, canvas);
}

/** White panel with real see-through holes; tinted by the material colour. */
export function createMeshTexture(tracker: ResourceTracker, repeatX = 1.4, repeatY = 2): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 256);
  ctx.globalCompositeOperation = "destination-out";
  const step = 256 / 12;
  for (let row = 0; row < 12; row += 1) {
    for (let col = -1; col < 13; col += 1) {
      ctx.beginPath();
      ctx.arc(col * step + (row % 2 ? step / 2 : 0), row * step + step / 2, step * 0.41, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(tracker, canvas, repeatX, repeatY);
}

/** Near-white brushed grain, so each material's own colour decides how it looks. */
export function createBrushedMetalTexture(tracker: ResourceTracker): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#f1f1f1";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i += 1) {
    ctx.fillStyle = i % 2 ? "#ffffff" : "#d9d9d9";
    ctx.globalAlpha = 0.2 + ((i * 7) % 10) * 0.04;
    ctx.fillRect(0, (i * 19) % 256, 256, (i % 2) + 1);
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(tracker, canvas);
}

export function createPsuStickerTexture(
  tracker: ResourceTracker,
  wattageLabel: string,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 220);
  ctx.fillStyle = "#17191d";
  ctx.fillRect(0, 0, 512, 220);

  // Sleek outer border
  ctx.strokeStyle = "#4a4e58";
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
  ctx.fillStyle = "#1a1c20";
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 38px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(label.replace(/^GeForce |^Radeon /i, "").toUpperCase().slice(0, 20), 22, 50);
  return finalizeTexture(tracker, canvas);
}

export function createLaptopScreenTexture(tracker: ResourceTracker): THREE.CanvasTexture {
  const W = 1024;
  const H = 640;
  const [canvas, ctx] = makeCanvas(W, H);
  const base = ctx.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, "#0b1440");
  base.addColorStop(1, "#1d2f86");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  // Overlapping ribbons of light sweeping up from the lower left
  const ribbon = (y0: number, y1: number, thickness: number, from: string, to: string) => {
    const grad = ctx.createLinearGradient(0, H, W, 0);
    grad.addColorStop(0, from);
    grad.addColorStop(1, to);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-20, y0);
    ctx.bezierCurveTo(W * 0.35, y0 + 60, W * 0.55, y1 - 40, W + 20, y1);
    ctx.lineTo(W + 20, y1 + thickness * 1.7);
    ctx.bezierCurveTo(W * 0.6, y1 + thickness, W * 0.35, y0 + thickness * 1.5, -20, y0 + thickness);
    ctx.fill();
  };
  ribbon(330, 40, 150, "#2447d6", "#4f8cff");
  ribbon(430, 150, 130, "#5b2fd6", "#8f6bff");
  ribbon(510, 270, 110, "#c22d86", "#ff7d6b");
  ribbon(580, 380, 120, "#f0642e", "#ffc062");

  // Open lesson window
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.beginPath();
  ctx.roundRect(70, 84, 440, 320, 18);
  ctx.fill();
  ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(100 + i * 24, 112, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#15171c";
  ctx.font = "700 34px system-ui, sans-serif";
  ctx.fillText("What does RAM do?", 100, 184);
  ctx.fillStyle = "#c9ced8";
  [360, 330, 250].forEach((w, i) => ctx.fillRect(100, 214 + i * 28, w, 13));
  ctx.fillStyle = "#2f5bea";
  ctx.beginPath();
  ctx.roundRect(100, 322, 170, 50, 10);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 22px system-ui, sans-serif";
  ctx.fillText("Next lesson", 126, 354);

  // Dock
  ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
  ctx.beginPath();
  ctx.roundRect(W / 2 - 190, H - 74, 380, 58, 16);
  ctx.fill();
  ["#2f5bea", "#f26b3a", "#e5484d", "#8b5cf6", "#f5b82e", "#ffffff"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 176 + i * 60, H - 65, 40, 40, 10);
    ctx.fill();
  });

  return finalizeTexture(tracker, canvas);
}

/** Key legends for the laptop deck; key positions come from LAPTOP_KEY_ROWS. */
const LAPTOP_KEY_ROWS: [label: string, width: number][][] = [
  ["esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", "power"].map((k): [string, number] => [k, 1]),
  [..."`1234567890-=".split("").map((k): [string, number] => [k, 1]), ["back", 1.8]],
  [["tab", 1.5], ..."QWERTYUIOP[]\\".split("").map((k): [string, number] => [k, 1])],
  [["caps", 1.8], ..."ASDFGHJKL;'".split("").map((k): [string, number] => [k, 1]), ["enter", 1.9]],
  [["shift", 2.4], ..."ZXCVBNM,./".split("").map((k): [string, number] => [k, 1]), ["shift", 2.4]],
  [["ctrl", 1.2], ["fn", 1], ["alt", 1.2], ["", 6.1], ["alt", 1.2], ["ctrl", 1.2], ["<", 1.3], [">", 1.3]],
];
/** The function row is shorter than the others, as on real laptops. */
const FUNCTION_ROW_SCALE = 0.6;

function layoutLaptopKeys(width: number, height: number) {
  const fullRow = height / (LAPTOP_KEY_ROWS.length - 1 + FUNCTION_ROW_SCALE);
  const gap = 0.032;
  return LAPTOP_KEY_ROWS.flatMap((row, r) => {
    const rowH = r === 0 ? fullRow * FUNCTION_ROW_SCALE : fullRow;
    const rowTop = r === 0 ? 0 : fullRow * (r - 1 + FUNCTION_ROW_SCALE);
    const unit = width / row.reduce((sum, [, w]) => sum + w, 0);
    let x = -width / 2;
    return row.map(([label, w]) => {
      const key = { label, x: x + (w * unit) / 2, z: -height / 2 + rowTop + rowH / 2, w: w * unit - gap, d: rowH - gap };
      x += w * unit;
      return key;
    });
  });
}

function createKeyLegendTexture(tracker: ResourceTracker, width: number, height: number): THREE.CanvasTexture {
  const scale = 1024 / width;
  const [canvas, ctx] = makeCanvas(1024, Math.round(height * scale));
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const key of layoutLaptopKeys(width, height)) {
    ctx.font = `600 ${key.label.length > 1 ? 15 : 25}px system-ui, sans-serif`;
    ctx.fillText(key.label, (key.x + width / 2) * scale, (key.z + height / 2) * scale);
  }
  return finalizeTexture(tracker, canvas);
}

function createBatteryLabelTexture(tracker: ResourceTracker): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 256);
  ctx.fillStyle = "#24262c";
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = "#4a4e58";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(10, 10, 1004, 236, 18);
  ctx.stroke();
  ctx.fillStyle = "#f4f5f7";
  ctx.font = "700 62px system-ui, sans-serif";
  ctx.fillText("80 Wh", 44, 96);
  ctx.font = "600 27px system-ui, sans-serif";
  ctx.fillText("Rechargeable Li-ion battery", 44, 150);
  ctx.font = "500 22px system-ui, sans-serif";
  ctx.fillStyle = "#aab0bc";
  ctx.fillText("Model LT-16B    15.4 V    5200 mAh", 44, 190);
  ctx.fillText("Do not puncture, crush or heat.", 530, 190);
  // Serial barcode
  ctx.fillStyle = "#d5d8de";
  for (let i = 0; i < 46; i += 1) ctx.fillRect(530 + i * 6, 60, (i * 7) % 3 === 0 ? 4 : 2, 76);
  // Warning triangle
  ctx.fillStyle = "#f5b82e";
  ctx.beginPath();
  ctx.moveTo(918, 52);
  ctx.lineTo(972, 144);
  ctx.lineTo(864, 144);
  ctx.fill();
  ctx.fillStyle = "#24262c";
  ctx.font = "800 58px system-ui, sans-serif";
  ctx.fillText("!", 908, 134);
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
  floorY: number,
  opts: { interiorLight?: boolean } = {},
) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  // Procedural studio lightboxes for crisp metallic reflections (zero external HDRI fetch)
  const envScene = new THREE.Scene();
  const envBg = new THREE.Mesh(
    new THREE.SphereGeometry(20, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x4a4e57, side: THREE.BackSide }),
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
  addSoftbox(16, 16, [0, 12, 0], [Math.PI / 2, 0, 0], 0xffffff);
  addSoftbox(14, 10, [12, 4, 8], [0, -Math.PI * 0.65, 0], 0xffffff);
  addSoftbox(12, 8, [-12, 4, -6], [0, Math.PI * 0.6, 0], 0xe6ebf5);
  addSoftbox(10, 8, [4, 2, 14], [0, Math.PI, 0], 0xffe2c4);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTarget = tracker.trackTarget(pmrem.fromScene(envScene, 0.04));
  scene.environment = envTarget.texture;
  pmrem.dispose();
  softboxGeos.forEach((g) => g.dispose());
  softboxMats.forEach((m) => m.dispose());

  // Studio lights
  scene.add(new THREE.HemisphereLight(0xffffff, 0x5b5f6b, 0.7));

  const key = new THREE.DirectionalLight(0xfff6ea, 1.55);
  key.position.set(6, 8, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  scene.add(key);

  // Cool rim against the warm key separates the model from the backdrop
  const rim = new THREE.DirectionalLight(0xe3e9f7, 1.1);
  rim.position.set(-6, 4, -5);
  scene.add(rim);

  const front = new THREE.DirectionalLight(0xffffff, 0.7);
  front.position.set(-1, 2, 8);
  scene.add(front);

  // Soft contact shadow, so the model stands on something instead of floating
  const [canvas, ctx] = makeCanvas(256, 256);
  const pool = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
  pool.addColorStop(0, "rgba(0, 0, 0, 0.62)");
  pool.addColorStop(0.5, "rgba(0, 0, 0, 0.32)");
  pool.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, 256, 256);
  const floor = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(7.4, 7.4)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ map: finalizeTexture(tracker, canvas), transparent: true, depthWrite: false })),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = floorY;
  scene.add(floor);

  if (opts.interiorLight === false) return;

  // Interior light so parts behind glass stay readable
  const interior = new THREE.PointLight(0xffffff, 1.6, 8, 1.45);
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

/** Swept, pitched fan blade reaching from the hub to just inside the frame. */
function bladeGeometry(radius: number, depth: number): THREE.BufferGeometry {
  const steps = 8;
  const sweep = 0.75;
  const edge = (offset: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const r = radius * (0.26 + t * 0.56);
      const a = sweep * t * t + offset * (0.8 + t * 0.2);
      return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
    });
  const shape = new THREE.Shape([...edge(-0.27), ...edge(0.27).reverse()]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: depth * 0.08, bevelEnabled: false });
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = (Math.hypot(x, y) / radius - 0.26) / 0.56;
    pos.setZ(i, pos.getZ(i) + (Math.atan2(y, x) - sweep * t * t) * depth * 1.1);
  }
  geo.computeVertexNormals();
  return geo;
}

function addInstances(
  tracker: ResourceTracker,
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  transforms: { pos?: [number, number, number]; rot?: [number, number, number]; scale?: [number, number, number] }[],
): THREE.InstancedMesh {
  tracker.trackGeo(geo);
  tracker.trackMat(mat);
  const mesh = new THREE.InstancedMesh(geo, mat, transforms.length);
  const dummy = new THREE.Object3D();
  transforms.forEach((t, i) => {
    dummy.position.set(...(t.pos ?? [0, 0, 0]));
    dummy.rotation.set(...(t.rot ?? [0, 0, 0]));
    dummy.scale.set(...(t.scale ?? [1, 1, 1]));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

type Vec3 = [number, number, number];

/** Rotation for artwork facing the glass side (+X) and the top (+Y, read from the glass side). */
const FACE_SIDE: Vec3 = [0, Math.PI / 2, 0];
const FACE_TOP: Vec3 = [-Math.PI / 2, 0, Math.PI / 2];
const FACE_REAR: Vec3 = [0, Math.PI, 0];

/** Printed text on a transparent plate, first line larger than the rest. */
function addPrint(
  tracker: ResourceTracker,
  parent: THREE.Object3D,
  lines: string[],
  size: [number, number],
  pos: Vec3,
  rot: Vec3,
  color = "#f3f4f6",
  background?: string,
) {
  const [w, h] = size;
  const [canvas, ctx] = makeCanvas(512, Math.max(32, Math.round((512 * h) / w)));
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  const rowH = canvas.height / (lines.length + 0.4);
  lines.forEach((line, i) => {
    let px = rowH * (i === 0 ? 0.95 : 0.62);
    ctx.font = `700 ${px}px system-ui, sans-serif`;
    px *= Math.min(1, 470 / Math.max(1, ctx.measureText(line).width));
    ctx.font = `700 ${px}px system-ui, sans-serif`;
    ctx.fillText(line, 20, rowH * (i + 0.72));
  });
  const mat = new THREE.MeshStandardMaterial({ map: finalizeTexture(tracker, canvas), transparent: !background, depthWrite: Boolean(background), roughness: 0.5 });
  addMesh(tracker, parent, new THREE.PlaneGeometry(w, h), mat, pos, rot, { castShadow: false });
}

export type PortKind = "usb-a" | "usb-c" | "hdmi" | "displayport" | "ethernet" | "audio" | "antenna" | "charger" | "sd-card";

/**
 * A connector socket facing local +Z, wide along X: metal rim, dark opening and the
 * tongue or contacts you see inside a real one.
 */
export function buildPort(tracker: ResourceTracker, kind: PortKind, tint = 0x2f6fe0): BuiltPart {
  const group = new THREE.Group();
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc6cad2, metalness: 0.85, roughness: 0.28 });
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.7 });
  const tintMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe0b04a, metalness: 0.9, roughness: 0.3 });
  const quiet = { castShadow: false };

  /** Rim with a matching opening, cut from the given outline. */
  const socket = (w: number, h: number, r: number, wall = 0.012) => {
    const hole = new THREE.Path(roundedRect(w - wall * 2, h - wall * 2, Math.max(0.002, r - wall)).getPoints(4).reverse());
    addMesh(tracker, group, plate(w, h, 0.03, r, hole), rimMat, [0, 0, 0], undefined, quiet);
    addMesh(tracker, group, new THREE.PlaneGeometry(w - wall, h - wall), holeMat, [0, 0, -0.006], undefined, quiet);
  };
  const contacts = (count: number, spread: number, y: number) =>
    addInstances(
      tracker,
      group,
      new THREE.BoxGeometry((spread / count) * 0.5, 0.004, 0.02),
      goldMat,
      Array.from({ length: count }, (_, i) => ({ pos: [((i + 0.5) / count - 0.5) * spread, y, 0.004] as Vec3 })),
    );

  if (kind === "usb-a") {
    socket(0.15, 0.07, 0.008);
    addMesh(tracker, group, new THREE.BoxGeometry(0.112, 0.016, 0.02), tintMat, [0, 0.01, 0.002], undefined, quiet);
    contacts(4, 0.09, 0);
  } else if (kind === "usb-c") {
    socket(0.1, 0.044, 0.021, 0.008);
    addMesh(tracker, group, new THREE.BoxGeometry(0.056, 0.009, 0.02), rimMat, [0, 0, 0.002], undefined, quiet);
  } else if (kind === "hdmi" || kind === "displayport") {
    // HDMI narrows toward the bottom; DisplayPort has one clipped corner
    const outline = (inset: number) => {
      const x = 0.082 - inset;
      const y = 0.032 - inset;
      return kind === "hdmi"
        ? [[-x, y], [x, y], [x, -y * 0.2], [x - 0.02, -y], [-x + 0.02, -y], [-x, -y * 0.2]]
        : [[-x, y], [x, y], [x, -y], [-x + 0.024, -y], [-x, -y + 0.024]];
    };
    const toPoints = (inset: number) => outline(inset).map(([x, y]) => new THREE.Vector2(x, y));
    const shape = new THREE.Shape(toPoints(0));
    shape.holes.push(new THREE.Path(toPoints(0.009)));
    addMesh(tracker, group, new THREE.ExtrudeGeometry(shape, { depth: 0.028, bevelEnabled: false }), rimMat, [0, 0, -0.012], undefined, quiet);
    addMesh(tracker, group, new THREE.ShapeGeometry(new THREE.Shape(toPoints(0.004))), new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.7, side: THREE.DoubleSide }), [0, 0, -0.004], undefined, quiet);
    addMesh(tracker, group, new THREE.BoxGeometry(0.1, 0.012, 0.02), new THREE.MeshStandardMaterial({ color: 0x2b2d33, roughness: 0.5 }), [0, 0.004, 0.002], undefined, quiet);
    contacts(9, 0.09, -0.004);
  } else if (kind === "ethernet") {
    socket(0.15, 0.13, 0.008);
    addMesh(tracker, group, new THREE.BoxGeometry(0.05, 0.024, 0.006), holeMat, [0, -0.055, 0.0135], undefined, quiet);
    contacts(8, 0.1, 0.036);
    for (const [x, color] of [[-0.052, 0x35c46a], [0.052, 0xf0a52e]]) {
      addMesh(tracker, group, new THREE.BoxGeometry(0.022, 0.014, 0.008), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7 }), [x, -0.056, 0.0125], undefined, quiet);
    }
  } else if (kind === "audio") {
    addMesh(tracker, group, new THREE.TorusGeometry(0.026, 0.009, 10, 24), tintMat, [0, 0, 0.01], undefined, quiet);
    addMesh(tracker, group, new THREE.CircleGeometry(0.024, 24), holeMat, [0, 0, 0.008], undefined, quiet);
  } else if (kind === "antenna") {
    addMesh(tracker, group, new THREE.CylinderGeometry(0.036, 0.036, 0.02, 6), goldMat, [0, 0, 0.008], [Math.PI / 2, 0, 0], quiet);
    addMesh(tracker, group, new THREE.CylinderGeometry(0.022, 0.022, 0.07, 16), goldMat, [0, 0, 0.035], [Math.PI / 2, 0, 0], quiet);
  } else if (kind === "charger") {
    socket(0.17, 0.068, 0.02, 0.008);
    addMesh(tracker, group, new THREE.BoxGeometry(0.13, 0.03, 0.012), new THREE.MeshStandardMaterial({ color: 0x33363d, roughness: 0.4 }), [0, 0, 0], undefined, quiet);
    contacts(5, 0.11, 0);
  } else {
    socket(0.27, 0.036, 0.006, 0.006);
  }
  return { group, fanRotors: [], accentMats: [], bodyMats: [rimMat] };
}

/** Where each socket sits on the motherboard's rear plate: [kind, up, across, tint]. */
export const REAR_IO_LAYOUT: [kind: PortKind, up: number, across: number, tint?: number][] = [
  ["antenna", 0.5, -0.07],
  ["antenna", 0.5, 0.07],
  ["hdmi", 0.33, 0.09],
  ["displayport", 0.33, -0.04],
  ["usb-a", 0.14, 0.11, 0x1b1d21],
  ["usb-a", 0.14, 0.01, 0x1b1d21],
  ["usb-a", 0.14, -0.09, 0x2f6fe0],
  ["ethernet", -0.06, 0.08],
  ["usb-a", -0.06, -0.06, 0xd43c32],
  ["usb-c", -0.24, 0.11],
  ["usb-a", -0.24, 0.02, 0x2f6fe0],
  ["usb-a", -0.24, -0.08, 0x2f6fe0],
  ["audio", -0.39, 0.1, 0x4f8fe8],
  ["audio", -0.39, 0, 0x43b86a],
  ["audio", -0.39, -0.1, 0xf08aa6],
  ["audio", -0.49, 0.1, 0x1b1d21],
  ["audio", -0.49, 0, 0xe58a35],
  ["audio", -0.49, -0.1, 0x9aa0aa],
];

/** Turns a socket to face out of the case's back, standing on end like a real tower. */
export const REAR_PORT_ROTATION: Vec3 = [Math.PI, 0, Math.PI / 2];

/** A block connector with a grid of pin holes on its +X face. */
function addPinConnector(tracker: ResourceTracker, parent: THREE.Object3D, rows: number, cols: number, pos: Vec3) {
  const pitch = 0.046;
  addMesh(tracker, parent, box(0.12, rows * pitch + 0.03, cols * pitch + 0.03), new THREE.MeshStandardMaterial({ color: 0xe9eaed, roughness: 0.5 }), pos, undefined, { castShadow: false });
  addInstances(
    tracker,
    parent,
    new THREE.BoxGeometry(0.01, 0.028, 0.028),
    new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.6 }),
    Array.from({ length: rows * cols }, (_, i) => ({
      pos: [pos[0] + 0.058, pos[1] + (Math.floor(i / cols) - (rows - 1) / 2) * pitch, pos[2] + ((i % cols) - (cols - 1) / 2) * pitch] as Vec3,
    })),
  );
}

/**
 * Axial cooling fan: square frame, light ring, swept blades and hub.
 * Fan blows along its local +Z axis; rotate the returned group to orient.
 */
export function buildSpinningFan(
  tracker: ResourceTracker,
  radius: number,
  depth: number,
  accentHex: number,
  frameColor = 0x1b1d21,
): BuiltPart {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, metalness: 0.1, roughness: 0.5 });
  const opening = new THREE.Path().absarc(0, 0, radius * 0.9, 0, Math.PI * 2, true);
  addMesh(tracker, group, plate(radius * 2.06, radius * 2.06, depth, radius * 0.2, opening), frameMat, [0, 0, 0]);

  const ledMat = lightMaterial(tracker, accentHex, 1.1);
  addMesh(tracker, group, new THREE.TorusGeometry(radius * 0.9, radius * 0.045, 8, 48), ledMat, [0, 0, depth * 0.3], undefined, { castShadow: false });

  const screwMat = new THREE.MeshStandardMaterial({ color: 0xc3c7ce, metalness: 0.9, roughness: 0.25 });
  const corner = radius * 0.88;
  addInstances(
    tracker,
    group,
    new THREE.CylinderGeometry(radius * 0.055, radius * 0.055, depth * 1.06, 10),
    screwMat,
    [-1, 1].flatMap((x) => [-1, 1].map((y) => ({ pos: [x * corner, y * corner, 0] as [number, number, number], rot: [Math.PI / 2, 0, 0] as [number, number, number] }))),
  );

  const rotor = new THREE.Group();
  group.add(rotor);
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f47,
    metalness: 0.05,
    roughness: 0.38,
    side: THREE.DoubleSide,
  });
  const bladeCount = 9;
  addInstances(
    tracker,
    rotor,
    bladeGeometry(radius, depth),
    bladeMat,
    Array.from({ length: bladeCount }, (_, i) => ({ rot: [0, 0, (i / bladeCount) * Math.PI * 2] as [number, number, number] })),
  );
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x24262b, metalness: 0.2, roughness: 0.4 });
  addMesh(tracker, rotor, new THREE.CylinderGeometry(radius * 0.29, radius * 0.29, depth * 0.8, 28), hubMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addMesh(tracker, rotor, new THREE.CylinderGeometry(radius * 0.17, radius * 0.17, depth * 0.84, 28), screwMat, [0, 0, 0], [Math.PI / 2, 0, 0], { castShadow: false });

  return { group, fanRotors: [rotor], accentMats: [ledMat], bodyMats: [frameMat, bladeMat, hubMat] };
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

  const meshTex = createMeshTexture(tracker);

  const frameColor = opts.caseColor ?? 0xe6e8ec;
  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColor,
    metalness: 0.08,
    roughness: 0.42,
  });
  bodyMats.push(frameMat);

  // Slightly darker inside, so the parts stand out from the panels behind them
  const interiorMat = frameMat.clone();
  interiorMat.color.multiplyScalar(0.42);
  bodyMats.push(interiorMat);

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d21,
    metalness: 0.05,
    roughness: 0.5,
  });
  bodyMats.push(darkTrimMat);

  const meshMat = new THREE.MeshStandardMaterial({
    color: frameColor,
    map: meshTex,
    alphaTest: 0.5,
    metalness: 0.08,
    roughness: 0.45,
  });
  bodyMats.push(meshMat);

  const hw = width / 2;
  const hh = height / 2;
  const hd = depth / 2;
  const t = 0.09;

  // Bottom deck, top deck, motherboard spine tray, rear frame wall
  addMesh(tracker, group, box(width, t, depth), frameMat, [0, -hh + t / 2, 0]);
  addMesh(tracker, group, box(width, t, depth), frameMat, [0, hh - t / 2, 0]);
  // Top magnetic mesh dust filter
  addMesh(tracker, group, box(width * 0.68, 0.03, depth * 0.72), meshMat, [0, hh + 0.01, -0.05]);
  // Motherboard backing tray (left side X-)
  addMesh(tracker, group, box(t - 0.02, height - t * 2, depth - t), interiorMat, [-hw + t / 2, 0, 0]);
  // Outer skins in the case colour
  addMesh(tracker, group, box(0.03, height, depth), frameMat, [-hw - 0.005, 0, 0]);
  addMesh(tracker, group, box(width, height, 0.03), frameMat, [0, 0, -hd - 0.005]);
  // Rear wall (Z-)
  addMesh(tracker, group, box(width - t, height - t * 2, t - 0.02), interiorMat, [0, 0, -hd + t / 2 + 0.01]);

  // Front structural bezel rails + perforated airflow mesh
  const railW = 0.14;
  addMesh(tracker, group, box(railW, height, railW), frameMat, [-hw + railW / 2, 0, hd - railW / 2]);
  addMesh(tracker, group, box(railW, height, railW), frameMat, [hw - railW / 2, 0, hd - railW / 2]);
  addMesh(tracker, group, box(width, railW, railW), frameMat, [0, hh - railW / 2, hd - railW / 2]);
  addMesh(tracker, group, box(width, railW, railW), frameMat, [0, -hh + railW / 2, hd - railW / 2]);

  // Semi-open perforated front mesh so intake fan glow peeks straight through!
  const frontMeshMat = new THREE.MeshStandardMaterial({
    color: 0x2a2c32,
    map: createMeshTexture(tracker, 1.6, 3.2),
    alphaTest: 0.5,
    metalness: 0.08,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  bodyMats.push(frontMeshMat);
  const frontPanel = addMesh(tracker, group, box(width - 0.24, height - 0.26, 0.05), frontMeshMat, [0, 0, hd - 0.02], undefined, { castShadow: false });
  frontPanel.userData.ignorePick = true;

  // Front-top I/O panel (glowing power button + USB-C + USB-A + audio)
  const pwrLedMat = lightMaterial(tracker, accentHex, 1.1);
  accentMats.push(pwrLedMat);
  addMesh(tracker, group, new THREE.CylinderGeometry(0.065, 0.065, 0.04, 16), pwrLedMat, [hw - 0.28, hh + 0.01, hd - 0.26], undefined, { castShadow: false });
  addMesh(tracker, group, box(0.14, 0.04, 0.08), darkTrimMat, [hw - 0.52, hh + 0.01, hd - 0.26], undefined, { castShadow: false });
  addMesh(tracker, group, box(0.11, 0.04, 0.05), darkTrimMat, [hw - 0.72, hh + 0.01, hd - 0.26], undefined, { castShadow: false });

  addPowerButtonTarget(tracker, group, [0.26, 0.12, 0.26], [hw - 0.28, hh + 0.05, hd - 0.26]);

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
    addMesh(tracker, group, box(0.06, 0.38, 0.22), darkTrimMat, [-hw + 0.11, gy, hd - 0.82], undefined, { castShadow: false });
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
    const winFrontZ = -hd + 1.44;

    // Top deck with subtle perforated airflow strip
    addMesh(tracker, group, box(width - 0.22, 0.05, shroudLen), frameMat, [0.02, shroudTopY, shroudZC]);
    addInstances(
      tracker,
      group,
      new THREE.BoxGeometry(0.42, 0.008, 0.032),
      darkTrimMat,
      Array.from({ length: 32 }, (_, i) => ({ pos: [-0.5 + (i % 2) * 0.52, shroudTopY + 0.025, shroudZC - 0.42 + Math.floor(i / 2) * 0.082] as Vec3 })),
    );
    addPrint(tracker, group, ["LEARN IT"], [0.78, 0.16], [sideX + 0.028, floorTopY + shroudH / 2, winFrontZ + 0.62], FACE_SIDE, "#2a2c32");
    // Two 2.5-inch drives mounted on the tray beside the motherboard
    for (const [i, y] of [0.62, -0.1].entries()) {
      addMesh(tracker, group, box(0.07, 0.6, 0.42), darkTrimMat, [-hw + 0.15, y, hd - 0.52], undefined, { castShadow: false });
      addPrint(tracker, group, [`SSD ${i + 1} TB`, "SATA 6 Gb/s"], [0.32, 0.14], [-hw + 0.187, y + 0.12, hd - 0.52], FACE_SIDE);
    }
    // Front vertical closing wall (grounds the shroud onto the floor)
    addMesh(tracker, group, box(width - 0.22, shroudH, 0.05), frameMat, [0.02, floorTopY + shroudH / 2, zFront - 0.025]);
    // Side fascia wall in front of the PSU cutout window
    const winBack = -hd + 0.22;
    const winFront = -hd + 1.44;
    const frontWallLen = zFront - winFront;
    addMesh(tracker, group, box(0.05, shroudH, frontWallLen), frameMat, [sideX, floorTopY + shroudH / 2, winFront + frontWallLen / 2], undefined, { castShadow: false });
    // Thin top & bottom bezel lips framing the PSU cutout window (keeps full wattage label unobstructed)
    const winLen = winFront - winBack;
    const winZC = (winBack + winFront) / 2;
    addMesh(tracker, group, box(0.05, 0.04, winLen), frameMat, [sideX, floorTopY + 0.02, winZC], undefined, { castShadow: false });
    // Rear vertical pillar closing the cutout window edge
    const rearPillarLen = winBack - zBack;
    addMesh(tracker, group, box(0.05, shroudH, rearPillarLen), frameMat, [sideX, floorTopY + shroudH / 2, zBack + rearPillarLen / 2], undefined, { castShadow: false });
  }

  const rear = new THREE.Group();
  rear.name = REAR_DETAIL;
  group.add(rear);
  let rearStart = group.children.length;

  // Back panel: port plate, expansion slots, exhaust grille and the power supply's own back
  const backZ = -hd - 0.03;
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xb4b9c2, metalness: 0.8, roughness: 0.36 });
  const ioY = isItx ? 0.6 : 1.0;
  const ioX = -hw + 0.36;
  const ioScale = isItx ? 0.82 : 1;
  addMesh(tracker, group, box(0.4 * ioScale, 1.2 * ioScale, 0.03, 0.01), steelMat, [ioX, ioY, backZ]);
  for (const [kind, up, across, tint] of REAR_IO_LAYOUT) {
    const socket = buildPort(tracker, kind, tint).group;
    socket.position.set(ioX + across * ioScale, ioY + up * ioScale, backZ - 0.02);
    socket.rotation.set(...REAR_PORT_ROTATION);
    socket.scale.setScalar(ioScale);
    group.add(socket);
    if (kind === "antenna") {
      addMesh(tracker, group, new THREE.CylinderGeometry(0.02, 0.028, 0.42, 14), darkTrimMat, [ioX + across * ioScale * 1.9, ioY + up * ioScale + 0.17, backZ - 0.1], [0, 0, across > 0 ? -0.22 : 0.22], { castShadow: false });
    }
  }

  // Slot covers around the opening the graphics card's bracket fills
  const gpuSlotY = isItx ? -0.35 : -0.2;
  addMesh(tracker, group, box(0.74, 0.32, 0.02, 0.006), darkTrimMat, [-0.33, gpuSlotY, backZ + 0.012], undefined, { castShadow: false });
  const coverYs = isItx ? [] : [0.05, 0.19, -0.45, -0.59, -0.73, -0.87];
  for (const y of coverYs) {
    addMesh(tracker, group, box(0.74, 0.11, 0.025, 0.008), steelMat, [-0.33, y, backZ], undefined, { castShadow: false });
    addMesh(tracker, group, new THREE.CylinderGeometry(0.026, 0.026, 0.03, 16), steelMat, [0.12, y, backZ - 0.006], [Math.PI / 2, 0, 0], { castShadow: false });
  }
  if (coverYs.length > 0) {
    addInstances(
      tracker,
      group,
      new THREE.BoxGeometry(0.05, 0.05, 0.004),
      darkTrimMat,
      coverYs.flatMap((y) => Array.from({ length: 8 }, (_, i) => ({ pos: [-0.6 + i * 0.077, y, backZ - 0.013] as Vec3 }))),
    );
  }

  // Vent holes beside the fan, side-panel thumbscrews and case screws
  if (!isItx) {
    addInstances(
      tracker,
      group,
      new THREE.CircleGeometry(0.026, 6),
      darkTrimMat,
      Array.from({ length: 64 }, (_, i) => ({ pos: [0.55 + (i % 4) * 0.075 + (Math.floor(i / 4) % 2) * 0.037, 1.42 - Math.floor(i / 4) * 0.068, -hd - 0.022] as Vec3, rot: FACE_REAR })),
    );
  }
  addInstances(
    tracker,
    group,
    new THREE.CylinderGeometry(0.05, 0.05, 0.07, 18),
    new THREE.MeshStandardMaterial({ color: 0x2a2c32, metalness: 0.5, roughness: 0.4 }),
    [-hh + 0.95, hh - 0.3].flatMap((y) => [-hw + 0.06, hw - 0.06].map((x) => ({ pos: [x, y, backZ - 0.02] as Vec3, rot: [Math.PI / 2, 0, 0] as Vec3 }))),
  );

  rear.add(...group.children.slice(rearStart));

  // Closed side panel: seam, pull handle and vents, plus the filter under the power supply
  const panelX = -hw - 0.021;
  addInstances(
    tracker,
    group,
    new THREE.BoxGeometry(0.004, 0.012, depth - 0.24),
    darkTrimMat,
    [hh - 0.12, -hh + 0.12].map((y) => ({ pos: [panelX, y, 0] as Vec3 })),
  );
  addMesh(tracker, group, box(0.012, 0.56, 0.12), darkTrimMat, [panelX, 0, -hd + 0.2], undefined, { castShadow: false });
  addInstances(
    tracker,
    group,
    new THREE.BoxGeometry(0.004, 0.2, 0.03),
    darkTrimMat,
    Array.from({ length: 48 }, (_, i) => ({ pos: [panelX, -hh + 0.42 + Math.floor(i / 16) * 0.25, -0.62 + (i % 16) * 0.085] as Vec3, rot: [0.4, 0, 0] as Vec3 })),
  );
  addPrint(tracker, group, ["LEARN IT"], [0.7, 0.16], [panelX - 0.002, hh - 0.42, hd - 0.62], [0, -Math.PI / 2, 0], "#6b7180");
  addMesh(tracker, group, box(width * 0.7, 0.03, depth * 0.42), darkTrimMat, [0, -hh - 0.01, -hd + depth * 0.27], undefined, { castShadow: false });
  addInstances(
    tracker,
    group,
    new THREE.BoxGeometry(width * 0.62, 0.006, 0.02),
    steelMat,
    Array.from({ length: 16 }, (_, i) => ({ pos: [0, -hh - 0.027, -hd + 0.28 + i * 0.09] as Vec3 })),
  );

  rearStart = group.children.length;
  const grille = (x: number, y: number, r: number) => {
    addMesh(tracker, group, new THREE.CircleGeometry(r, 36), darkTrimMat, [x, y, backZ + 0.008], FACE_REAR, { castShadow: false });
    for (const k of [0.3, 0.52, 0.74, 0.97]) {
      addMesh(tracker, group, new THREE.TorusGeometry(r * k, 0.011, 6, 40), steelMat, [x, y, backZ], undefined, { castShadow: false });
    }
    addInstances(
      tracker,
      group,
      new THREE.BoxGeometry(r * 2, 0.018, 0.012),
      steelMat,
      [0, Math.PI / 2].map((a) => ({ pos: [x, y, backZ + 0.002] as Vec3, rot: [0, 0, a + Math.PI / 4] as Vec3 })),
    );
  };
  grille(0.05, isItx ? 0.38 : 0.82, isItx ? 0.3 : 0.38);
  const psuX = isItx ? -0.14 : 0.06;
  addMesh(tracker, group, box(isItx ? 1.2 : 1.48, 0.66, 0.02), darkTrimMat, [psuX, -hh + 0.45, backZ + 0.012], undefined, { castShadow: false });
  grille(psuX - 0.3, -hh + 0.45, 0.27);
  // Mains socket with its three pins, rocker switch, rating label and corner screws
  const mainsY = -hh + 0.55;
  addMesh(tracker, group, box(0.26, 0.19, 0.03, 0.02), steelMat, [psuX + 0.36, mainsY, backZ - 0.004], undefined, { castShadow: false });
  addMesh(tracker, group, box(0.2, 0.13, 0.035, 0.02), new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.6 }), [psuX + 0.36, mainsY, backZ - 0.006], undefined, { castShadow: false });
  addInstances(
    tracker,
    group,
    new THREE.BoxGeometry(0.014, 0.045, 0.03),
    steelMat,
    [[-0.05, -0.012], [0, 0.022], [0.05, -0.012]].map(([dx, dy]) => ({ pos: [psuX + 0.36 + dx, mainsY + dy, backZ - 0.02] as Vec3 })),
  );
  addMesh(tracker, group, box(0.13, 0.09, 0.05, 0.012), new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.45 }), [psuX + 0.28, -hh + 0.35, backZ - 0.008], [0.12, 0, 0], { castShadow: false });
  addPrint(tracker, group, ["I   O"], [0.11, 0.05], [psuX + 0.28, -hh + 0.35, backZ - 0.037], [Math.PI + 0.12, 0, Math.PI], "#f3f4f6");
  addPrint(tracker, group, ["AC 100-240 V", "50/60 Hz"], [0.2, 0.07], [psuX + 0.47, -hh + 0.35, backZ - 0.002], FACE_REAR, "#c9ced8");
  addInstances(
    tracker,
    group,
    new THREE.CylinderGeometry(0.028, 0.028, 0.02, 14),
    steelMat,
    [-1, 1].flatMap((sx) => [-1, 1].map((sy) => ({ pos: [psuX + sx * (isItx ? 0.54 : 0.68), -hh + 0.45 + sy * 0.27, backZ - 0.004] as Vec3, rot: [Math.PI / 2, 0, 0] as Vec3 }))),
  );

  rear.add(...group.children.slice(rearStart));

  // Front spinning intake fans (3× ATX, 2× ITX)
  const frontFanCount = isItx ? 2 : 3;
  const fanRadius = isItx ? 0.42 : 0.48;
  const span = (height - 0.72) / frontFanCount;
  for (let i = 0; i < frontFanCount; i += 1) {
    const fy = -hh + 0.36 + span * (i + 0.5);
    const fan = buildSpinningFan(tracker, fanRadius, 0.16, accentHex);
    fan.group.position.set(0.04, fy, hd - 0.16);
    fan.group.traverse((o) => { o.userData.part = `fan-${i + 1}`; });
    group.add(fan.group);
    fanRotors.push(...fan.fanRotors);
    accentMats.push(...fan.accentMats);
  }

  // Rear spinning exhaust fan
  const rearFan = buildSpinningFan(tracker, isItx ? 0.34 : 0.42, 0.14, accentHex, 0xf1f2f4);
  rearFan.group.position.set(0.05, isItx ? 0.38 : 0.82, -hd + 0.16);
  rearFan.group.traverse((o) => { o.userData.part = "fan-rear"; });
  group.add(rearFan.group);
  fanRotors.push(...rearFan.fanRotors);
  accentMats.push(...rearFan.accentMats);

  // Crystal-clear tinted tempered glass side panel (non-pickable!)
  if (showGlass) {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbfc8d6,
      transparent: true,
      opacity: 0.1,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      depthWrite: false,
    });
    const glass = addMesh(
      tracker,
      group,
      box(0.03, height - 0.18, depth - 0.18),
      glassMat as unknown as THREE.MeshStandardMaterial,
      [hw + 0.01, 0, 0],
      undefined,
      { castShadow: false, receiveShadow: false },
    );
    glass.userData.ignorePick = true;
    glass.name = GLASS_PANEL;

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
  const alumTex = tracker.brushedTexture;

  const pcbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pcbTex,
    metalness: 0.22,
    roughness: 0.62,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x9a9fa8,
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
    color: 0x1a1c21,
    metalness: 0.2,
    roughness: 0.5,
  });
  const bodyMats = [pcbMat, armorMat];

  // Main PCB plate (vertical in YZ plane, facing +X)
  addMesh(tracker, group, box(0.06, height, depth), pcbMat, [0, 0, 0]);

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
  addMesh(tracker, group, box(0.24, height * 0.42, 0.3), armorMat, [0.13, hy - height * 0.24, -hz + 0.18]);
  // Rear metallic I/O jacks sticking slightly backward
  const portColors = [0x3b82f6, 0x22c55e, 0xdc2626, 0xcbd5e1];
  for (let i = 0; i < 4; i += 1) {
    addMesh(
      tracker,
      group,
      box(0.14, 0.14, 0.12),
      new THREE.MeshStandardMaterial({ color: portColors[i], metalness: 0.7, roughness: 0.3 }),
      [0.08, hy - 0.22 - i * 0.19, -hz - 0.03],
      undefined,
      { castShadow: false },
    );
  }

  // Top VRM heatsink with cooling fin grooves
  addMesh(tracker, group, box(0.16, 0.2, depth * 0.36), armorMat, [0.1, hy - 0.15, -hz + depth * 0.38]);
  for (let i = 0; i < 6; i += 1) {
    addMesh(tracker, group, box(0.19, 0.03, depth * 0.34), darkSlotMat, [0.11, hy - 0.22 + i * 0.035, -hz + depth * 0.38], undefined, { castShadow: false });
  }

  // Row of metallic power chokes & solid capacitors beside CPU socket
  const chokeY = hy - height * 0.26;
  for (let i = 0; i < 6; i += 1) {
    const cy = chokeY - (i - 2.5) * 0.13;
    addMesh(tracker, group, box(0.08, 0.09, 0.09), darkSlotMat, [0.06, cy, -hz + 0.42], undefined, { castShadow: false });
    addMesh(tracker, group, new THREE.CylinderGeometry(0.028, 0.028, 0.08, 10), chromeMat, [0.06, cy, -hz + 0.53], [0, 0, Math.PI / 2], { castShadow: false });
  }

  // Metallic CPU Socket ILM Frame & Retention Arm
  const sockZ = -hz + depth * 0.42;
  const sockY = hy - height * 0.28;
  addMesh(tracker, group, box(0.07, 0.62, 0.62), darkSlotMat, [0.05, sockY, sockZ]);
  addMesh(tracker, group, box(0.085, 0.54, 0.54), chromeMat, [0.055, sockY, sockZ]);

  // DIMM RAM Slots (4× ATX, 2× ITX) with crisp top/bottom clips
  const dimmCount = isItx ? 2 : 4;
  for (let i = 0; i < dimmCount; i += 1) {
    const dz = sockZ + 0.44 + i * 0.1;
    const isPrimary = dimmCount === 4 ? (i === 1 || i === 3) : true;
    const slotMat = isPrimary ? new THREE.MeshStandardMaterial({ color: 0x565b66, metalness: 0.4, roughness: 0.45 }) : darkSlotMat;
    addMesh(tracker, group, box(0.09, 0.88, 0.05), slotMat, [0.065, sockY, dz], undefined, { castShadow: false });
    addMesh(tracker, group, box(0.11, 0.06, 0.06), chromeMat, [0.075, sockY + 0.47, dz], undefined, { castShadow: false });
    addMesh(tracker, group, box(0.11, 0.06, 0.06), chromeMat, [0.075, sockY - 0.47, dz], undefined, { castShadow: false });
  }

  // Metal-reinforced Primary PCIe x16 Slot (and secondary slot on ATX)
  const pcieY = isItx ? -0.45 : -0.22;
  addMesh(tracker, group, box(0.12, 0.09, 0.88), chromeMat, [0.07, pcieY, -hz + 0.62]);
  if (!isItx) {
    addMesh(tracker, group, box(0.1, 0.08, 0.84), darkSlotMat, [0.065, pcieY - 0.48, -hz + 0.62], undefined, { castShadow: false });
  }

  // Chipset heatsink (bottom right)
  addMesh(tracker, group, box(0.14, isItx ? 0.34 : 0.48, isItx ? 0.4 : 0.56), armorMat, [0.085, -hy + 0.42, hz - 0.48]);

  // Clock battery
  const coinCell = buildCoinCell(tracker).group;
  coinCell.position.set(0.05, pcieY - 0.24, -hz + 0.36);
  group.add(coinCell);

  // Bottom front-panel headers
  addMesh(tracker, group, box(0.08, 0.1, 0.56), darkSlotMat, [0.06, -hy + 0.09, 0.1], undefined, { castShadow: false });

  // Printed model name, chipset badge and slot labels
  addPrint(tracker, group, ["LI", "GAMING"], [0.36, 0.2], [0.158, -hy + (isItx ? 0.42 : 0.44), hz - 0.48], FACE_SIDE, "#24262c");
  addPrint(tracker, group, ["PRO WIFI"], [0.24, 0.1], [0.254, hy - height * 0.2, -hz + 0.18], FACE_SIDE, "#24262c");

  // Power connectors with real pin rows
  addPinConnector(tracker, group, 12, 2, [0.08, sockY - 0.14, hz - 0.11]);
  addPinConnector(tracker, group, 2, 4, [0.08, hy - 0.08, -hz + 0.42]);

  // Solid capacitors around the socket and along the memory slots
  addInstances(
    tracker,
    group,
    new THREE.CylinderGeometry(0.03, 0.03, 0.09, 14),
    chromeMat,
    Array.from({ length: 14 }, (_, i) => ({
      pos: (i < 8 ? [0.07, sockY - 0.4, sockZ - 0.3 + i * 0.085] : [0.07, sockY + 0.42, sockZ - 0.24 + (i - 8) * 0.085]) as Vec3,
      rot: [0, 0, Math.PI / 2] as Vec3,
    })),
  );

  // SATA ports, fan headers and a status light on the free edges
  if (!isItx) {
    addInstances(
      tracker,
      group,
      box(0.12, 0.1, 0.17),
      darkSlotMat,
      [0, 1, 2, 3].map((i) => ({ pos: [0.07, -0.18 - i * 0.12, hz - 0.09] as Vec3 })),
    );
    addMesh(tracker, group, box(0.07, 0.17, 0.98), armorMat, [0.075, pcieY - 0.72, -0.28]);
    addPrint(tracker, group, ["M.2 HEATSINK"], [0.42, 0.07], [0.112, pcieY - 0.72, -0.1], FACE_SIDE, "#24262c");
    addInstances(
      tracker,
      group,
      new THREE.BoxGeometry(0.012, 0.012, 0.9),
      darkSlotMat,
      [-0.055, 0.055].map((dy) => ({ pos: [0.111, pcieY - 0.72 + dy, -0.28] as Vec3 })),
    );
  }
  addInstances(
    tracker,
    group,
    box(0.08, 0.05, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xeef0f3, roughness: 0.5 }),
    [[hy - 0.07, 0.1], [hy - 0.07, 0.5], [-hy + 0.2, -0.75]].map(([y, z]) => ({ pos: [0.06, y, z] as Vec3 })),
  );
  // Heatsink screws
  addInstances(
    tracker,
    group,
    new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10),
    darkSlotMat,
    [[-hy + 0.26, hz - 0.68], [-hy + 0.26, hz - 0.28], [-hy + 0.58, hz - 0.68], [-hy + 0.58, hz - 0.28]].map(([y, z]) => ({ pos: [0.158, y, z] as Vec3, rot: [0, 0, Math.PI / 2] as Vec3 })),
  );

  // Small surface-mount parts scattered over the lower half of the board
  addInstances(
    tracker,
    group,
    box(0.03, 0.035, 0.055),
    new THREE.MeshStandardMaterial({ color: 0x6d6557, roughness: 0.6 }),
    Array.from({ length: isItx ? 24 : 60 }, (_, i) => ({
      pos: [0.04, -hy + 0.12 + (((i * 47) % 100) / 100) * height * 0.42, -hz + 0.12 + (((i * 71) % 100) / 100) * (depth - 0.24)] as [number, number, number],
      rot: [i % 2 ? Math.PI / 2 : 0, 0, 0] as [number, number, number],
    })),
  );

  return { group, fanRotors: [], accentMats: [], bodyMats };
}

/** CR2032 clock battery in its socket, as found on every motherboard. */
export function buildCoinCell(tracker: ResourceTracker): BuiltPart {
  const group = new THREE.Group();
  const holderMat = new THREE.MeshStandardMaterial({ color: 0x1a1c21, roughness: 0.5 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd3d7de, metalness: 0.9, roughness: 0.24 });
  const flat: Vec3 = [0, 0, Math.PI / 2];
  addMesh(tracker, group, new THREE.CylinderGeometry(0.13, 0.13, 0.05, 40), holderMat, [0, 0, 0], flat);
  addMesh(tracker, group, box(0.05, 0.12, 0.3), holderMat, [0, 0, 0]);
  addMesh(tracker, group, new THREE.CylinderGeometry(0.105, 0.108, 0.03, 48), steelMat, [0.03, 0, 0], flat);
  addMesh(tracker, group, box(0.012, 0.05, 0.06, 0.004), steelMat, [0.05, 0, 0.1], [0, 0.15, 0], { castShadow: false });
  addPrint(tracker, group, ["CR2032  +", "3 V lithium"], [0.13, 0.05], [0.0455, 0, -0.01], FACE_SIDE, "#5a616d");
  return { group, fanRotors: [], accentMats: [], bodyMats: [holderMat, steelMat] };
}

export function buildDetailedCpu(tracker: ResourceTracker): BuiltPart {
  const group = new THREE.Group();
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1d5c3f, metalness: 0.25, roughness: 0.55 });
  const ihsMat = new THREE.MeshStandardMaterial({
    color: 0xd8e0e6,
    map: tracker.brushedTexture,
    metalness: 0.9,
    roughness: 0.24,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.9, roughness: 0.25 });

  // Substrate green PCB
  addMesh(tracker, group, box(0.05, 0.48, 0.48), pcbMat, [0, 0, 0]);
  // Stepped nickel-plated IHS heat spreader
  addMesh(tracker, group, box(0.06, 0.4, 0.4), ihsMat, [0.045, 0, 0]);
  // Pin-1 golden corner triangle marker
  addMesh(tracker, group, box(0.065, 0.06, 0.06), goldMat, [0.025, -0.19, -0.19], undefined, { castShadow: false });

  // Laser-etched lid, tiny capacitors around it and the gold contact pads underneath
  addPrint(tracker, group, ["LEARN IT", "8 cores  5.0 GHz", "Made for lessons"], [0.3, 0.17], [0.0755, 0.03, 0], FACE_SIDE, "#5a616d");
  addInstances(
    tracker,
    group,
    new THREE.BoxGeometry(0.012, 0.014, 0.022),
    new THREE.MeshStandardMaterial({ color: 0xb9a27a, metalness: 0.4, roughness: 0.4 }),
    Array.from({ length: 28 }, (_, i) => {
      const along = -0.17 + (i % 14) * 0.026;
      return { pos: [0.03, i < 14 ? 0.22 : -0.22, along] as Vec3 };
    }),
  );
  addInstances(
    tracker,
    group,
    new THREE.BoxGeometry(0.004, 0.014, 0.014),
    goldMat,
    Array.from({ length: 400 }, (_, i) => ({ pos: [-0.026, -0.209 + Math.floor(i / 20) * 0.022, -0.209 + (i % 20) * 0.022] as Vec3 })),
  );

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
  const capMat = new THREE.MeshStandardMaterial({ color: 0x1b1d21, metalness: 0.4, roughness: 0.38 });
  bodyMats.push(copperMat, finMat, capMat);

  if (!opts.isAio) {
    // Air Tower Cooler: copper coldplate + 4 U-shaped copper heatpipes + 14 aluminum fins + spinning fan
    const towerLen = Math.max(0.46, Math.min(1.02, opts.heightScale * 0.78));
    addMesh(tracker, group, box(0.09, 0.42, 0.42), copperMat, [0.04, 0, 0]);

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
      addMesh(tracker, group, box(0.018, 0.66, 0.62), finMat, [fx, 0, 0]);
    }

    // Matte black brushed top aesthetic plate with copper pipe tips
    addMesh(tracker, group, box(0.04, 0.68, 0.64), capMat, [towerLen + 0.04, 0, 0]);
    for (let i = 0; i < 4; i += 1) {
      const zOff = (i - 1.5) * 0.13;
      addMesh(tracker, group, new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10), copperMat, [towerLen + 0.065, -0.22, zOff], [0, 0, Math.PI / 2], { castShadow: false });
      addMesh(tracker, group, new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10), copperMat, [towerLen + 0.065, 0.22, zOff], [0, 0, Math.PI / 2], { castShadow: false });
    }

    addPrint(tracker, group, ["LEARN IT", "DUAL HEATPIPE"], [0.44, 0.16], [towerLen + 0.063, 0, 0], FACE_SIDE);
    // Wire clips holding the fan to the fins
    for (const y of [-0.24, 0.24]) {
      addMesh(tracker, group, new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), finMat, [towerLen * 0.9, y, 0.2], [Math.PI / 2, 0, 0], { castShadow: false });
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
    const glowMat = lightMaterial(tracker, opts.accentHex, 1.1);
    accentMats.push(glowMat);
    bodyMats.push(pumpMat);

    addMesh(tracker, group, new THREE.CylinderGeometry(0.28, 0.3, 0.22, 24), pumpMat, [0.14, 0, 0], [0, 0, Math.PI / 2]);
    addMesh(tracker, group, new THREE.TorusGeometry(0.2, 0.025, 10, 28), glowMat, [0.255, 0, 0], [0, Math.PI / 2, 0], { castShadow: false });

    const [rx, ry, rz] = opts.radLocalOffset;
    // Radiator block mounted at roof
    addMesh(tracker, group, box(0.68, 0.16, opts.radDepth), capMat, [rx, ry, rz]);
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
    color: 0xeceef1,
    map: tracker.brushedTexture,
    metalness: 0.35,
    roughness: 0.32,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, metalness: 0.9, roughness: 0.28 });
  const diffuserMat = lightMaterial(tracker, opts.accentHex, 0.95);
  accentMats.push(diffuserMat);
  bodyMats.push(spreaderMat);

  for (let i = 0; i < opts.stickCount; i += 1) {
    const zOff = i * 0.18;
    // Aluminum heatspreader fin body
    addMesh(tracker, group, box(0.18, 0.78, 0.068), spreaderMat, [0.06, 0, zOff]);
    // Sleek glowing top light bar diffuser facing +X glass
    addMesh(tracker, group, new THREE.BoxGeometry(0.74, 0.038, 0.06), diffuserMat, [0.165, 0, zOff], [0, 0, Math.PI / 2], { castShadow: false });
    // Stepped cut-outs in the heat spreader
    addInstances(
      tracker,
      group,
      new THREE.BoxGeometry(0.05, 0.018, 0.074),
      new THREE.MeshStandardMaterial({ color: 0x3a3d45, metalness: 0.4, roughness: 0.4 }),
      [-0.26, -0.13, 0.13, 0.26].map((y) => ({ pos: [0.1, y, zOff] as Vec3 })),
    );
    addPrint(tracker, group, ["DDR5-6000  16 GB"], [0.36, 0.045], [0.03, 0, zOff + 0.0365], [0, 0, -Math.PI / 2], "#24262c");
    // Circuit board peeking out below the spreader, with its row of contacts and the key notch
    addMesh(tracker, group, new THREE.BoxGeometry(0.06, 0.78, 0.018), new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.55 }), [-0.045, 0, zOff], undefined, { castShadow: false });
    addInstances(
      tracker,
      group,
      new THREE.BoxGeometry(0.03, 0.007, 0.021),
      goldMat,
      Array.from({ length: 60 }, (_, k) => k).filter((k) => k < 31 || k > 33).map((k) => ({ pos: [-0.062, -0.36 + k * 0.0122, zOff] as Vec3 })),
    );
  }

  return { group, fanRotors: [], accentMats, bodyMats };
}

export function buildDetailedSsd(tracker: ResourceTracker): BuiltPart {
  const group = new THREE.Group();
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x17191d, metalness: 0.25, roughness: 0.55 });
  const sinkMat = new THREE.MeshStandardMaterial({
    color: 0x8f959f,
    map: tracker.brushedTexture,
    metalness: 0.78,
    roughness: 0.28,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.9, roughness: 0.25 });
  const screwMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.22 });

  addMesh(tracker, group, box(0.04, 0.17, 0.68), pcbMat, [0, 0, 0]);
  addMesh(tracker, group, box(0.055, 0.14, 0.52), sinkMat, [0.03, 0, 0.01]);
  addPrint(tracker, group, ["NVMe SSD  2 TB"], [0.46, 0.09], [0.0585, 0, 0.01], FACE_SIDE, "#1b1d21");
  // Gold M-key contact strip
  addMesh(tracker, group, box(0.045, 0.15, 0.06), goldMat, [0.005, 0, -0.32], undefined, { castShadow: false });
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
    color: 0x2b2e34,
    map: tracker.brushedTexture,
    metalness: 0.72,
    roughness: 0.32,
  });
  const backplateMat = new THREE.MeshStandardMaterial({
    color: 0x565b64,
    map: tracker.brushedTexture,
    metalness: 0.82,
    roughness: 0.28,
  });
  const finMat = new THREE.MeshStandardMaterial({ color: 0xadb7bf, metalness: 0.88, roughness: 0.28 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd17d4c, metalness: 0.9, roughness: 0.26 });
  const ledMat = lightMaterial(tracker, accentHex, 1.1);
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
  addMesh(tracker, group, box(w - 0.08, h - 0.09, d - 0.14), finMat, [0, -0.02, 0]);
  // 2 copper heatpipes running along side edge
  for (const hy of [-0.08, 0.02]) {
    addMesh(tracker, group, new THREE.CylinderGeometry(0.02, 0.02, d - 0.26, 8), copperMat, [w / 2 - 0.02, hy, 0], [Math.PI / 2, 0, 0], { castShadow: false });
  }

  // Sculpted brushed titanium top backplate
  addMesh(tracker, group, box(w + 0.02, 0.048, d), backplateMat, [0, h / 2 - 0.024, 0]);
  // Subtle flow-through dark vent cutout on right end of backplate
  addMesh(tracker, group, box(w * 0.65, 0.055, d * 0.22), new THREE.MeshStandardMaterial({ color: 0x0f1418, roughness: 0.7 }), [0.02, h / 2 - 0.02, d * 0.32], undefined, { castShadow: false });

  // Fins showing through the vent, screws, and printed name on the backplate
  addInstances(
    tracker,
    group,
    new THREE.BoxGeometry(w * 0.62, 0.02, 0.008),
    finMat,
    Array.from({ length: 18 }, (_, i) => ({ pos: [0.02, h / 2 + 0.004, d * 0.32 - d * 0.1 + i * ((d * 0.2) / 17)] as Vec3 })),
  );
  addInstances(
    tracker,
    group,
    new THREE.CylinderGeometry(0.016, 0.016, 0.012, 10),
    finMat,
    [-0.47, -0.2, 0.08, 0.47].flatMap((k) => [-1, 1].map((side) => ({ pos: [side * (w / 2 - 0.05), h / 2 + 0.003, k * d] as Vec3 }))),
  );
  addPrint(tracker, group, [label.replace(/^GeForce |^Radeon /i, "").toUpperCase()], [d * 0.42, 0.2], [0.05, h / 2 + 0.003, -d * 0.16], FACE_TOP, "#e8eaee");
  addInstances(
    tracker,
    group,
    new THREE.BoxGeometry(w * 0.8, 0.006, 0.014),
    shroudMat,
    [-0.44, -0.41, 0.11].map((k) => ({ pos: [0, h / 2 + 0.002, k * d] as Vec3, rot: [0, 0.35, 0] as Vec3 })),
  );

  // Side shroud fascia (visible through tempered glass!)
  addMesh(tracker, group, box(0.06, 0.16, d), shroudMat, [w / 2, 0.06, 0]);
  // Glowing LED trim strip along side
  addMesh(tracker, group, new THREE.BoxGeometry(d * 0.88, 0.035, 0.072), ledMat, [w / 2 + 0.004, 0.115, 0], [0, Math.PI / 2, 0], { castShadow: false });
  // Crisp GPU model badge plate
  addMesh(tracker, group, box(0.074, 0.11, Math.min(1.05, d * 0.56)), badgeMat, [w / 2 + 0.005, 0.04, 0], undefined, { castShadow: false });

  // Front & rear shroud endcaps
  addMesh(tracker, group, box(w, h * 0.72, 0.06), shroudMat, [0, -0.02, d / 2 - 0.03]);
  // Rear chrome PCIe I/O bracket + gold HDMI/DP port accents
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 });
  addMesh(tracker, group, box(w + 0.06, h + 0.08, 0.05), chromeMat, [-0.02, -0.02, -d / 2 - 0.01]);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd99f32, metalness: 0.88, roughness: 0.25 });
  for (let i = 0; i < 3; i += 1) {
    addMesh(tracker, group, box(0.11, 0.045, 0.06), goldMat, [-0.2 + i * 0.18, 0.04, -d / 2 - 0.025], undefined, { castShadow: false });
  }

  // The bracket reaches through the case's back wall, with the monitor sockets on it
  const bracketZ = -d / 2 - 0.262;
  addMesh(tracker, group, box(0.6, 0.24, 0.24), shroudMat, [0, -0.02, -d / 2 - 0.14], undefined, { castShadow: false });
  addMesh(tracker, group, box(0.72, 0.3, 0.02, 0.006), chromeMat, [0, -0.02, bracketZ], undefined, { castShadow: false });
  (["displayport", "displayport", "displayport", "hdmi"] as const).forEach((kind, i) => {
    const socket = buildPort(tracker, kind).group;
    socket.position.set(-0.25 + i * 0.165, 0.055, bracketZ - 0.016);
    socket.rotation.y = Math.PI;
    socket.scale.setScalar(0.85);
    group.add(socket);
  });
  addInstances(
    tracker,
    group,
    new THREE.BoxGeometry(0.024, 0.11, 0.004),
    new THREE.MeshStandardMaterial({ color: 0x0f1013, roughness: 0.7 }),
    Array.from({ length: 14 }, (_, i) => ({ pos: [-0.29 + i * 0.045, -0.08, bracketZ - 0.0115] as Vec3 })),
  );

  // 12V-2x6 power connector recessed on side edge
  addMesh(tracker, group, box(0.1, 0.11, 0.16), new THREE.MeshStandardMaterial({ color: 0x0f1317, roughness: 0.6 }), [w / 2 - 0.06, 0.16, d * 0.12], undefined, { castShadow: false });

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
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1f2126, metalness: 0.4, roughness: 0.44 });
  const stickerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createPsuStickerTexture(tracker, wattageLabel),
    metalness: 0.25,
    roughness: 0.45,
  });
  const bodyMats = [bodyMat];

  addMesh(tracker, group, box(width, height, depth), bodyMat, [0, 0, 0]);
  // Crisp wattage sticker facing +X glass panel
  addMesh(tracker, group, box(0.02, height * 0.72, depth * 0.84), stickerMat, [width / 2 + 0.008, 0, 0], undefined, { castShadow: false });

  // Fan opening with its wire guard on top, and ribbed vents on the front face
  const guardR = Math.min(width, depth) * 0.42;
  addMesh(tracker, group, new THREE.CircleGeometry(guardR, 44), new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.8 }), [0, height / 2 + 0.002, 0], [-Math.PI / 2, 0, 0], { castShadow: false });
  const psuFan = buildSpinningFan(tracker, guardR * 0.96, 0.03, 0x1b1d21);
  psuFan.group.position.set(0, height / 2 - 0.008, 0);
  psuFan.group.rotation.x = -Math.PI / 2;
  group.add(psuFan.group);
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xaeb4bf, metalness: 0.9, roughness: 0.3 });
  for (const k of [0.25, 0.45, 0.65, 0.85, 1]) {
    addMesh(tracker, group, new THREE.TorusGeometry(guardR * k, 0.008, 6, 44), wireMat, [0, height / 2 + 0.018, 0], [Math.PI / 2, 0, 0], { castShadow: false });
  }
  addInstances(
    tracker,
    group,
    new THREE.BoxGeometry(guardR * 2, 0.01, 0.014),
    wireMat,
    [0, Math.PI / 2].map((a) => ({ pos: [0, height / 2 + 0.012, 0] as Vec3, rot: [0, a + Math.PI / 4, 0] as Vec3 })),
  );
  addPrint(tracker, group, ["CPU   PCIe   24-PIN   SATA"], [width * 0.86, 0.05], [0, -0.06, depth / 2 + 0.012], [0, 0, 0], "#c9ced8");

  // Rear AC inlet + red I/O rocker switch
  addMesh(tracker, group, box(0.26, 0.2, 0.06), new THREE.MeshStandardMaterial({ color: 0x0b0e11 }), [-0.15, 0, -depth / 2 - 0.015], undefined, { castShadow: false });
  addMesh(tracker, group, box(0.14, 0.16, 0.05), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }), [0.22, 0, -depth / 2 - 0.015], undefined, { castShadow: false });

  // Front modular connector sockets
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x0d1115, roughness: 0.65 });
  for (let i = 0; i < 4; i += 1) {
    const x = -width * 0.28 + i * 0.26;
    addMesh(tracker, group, box(0.2, 0.14, 0.05), socketMat, [x, 0.08, depth / 2 + 0.01], undefined, { castShadow: false });
    addInstances(
      tracker,
      group,
      new THREE.BoxGeometry(0.03, 0.03, 0.01),
      wireMat,
      Array.from({ length: 8 }, (_, k) => ({ pos: [x - 0.063 + (k % 4) * 0.042, 0.06 + Math.floor(k / 4) * 0.042, depth / 2 + 0.032] as Vec3 })),
    );
  }

  return { group, fanRotors: psuFan.fanRotors, accentMats: [], bodyMats };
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
    new THREE.MeshStandardMaterial({ color: 0xf0f1f3, roughness: 0.78, metalness: 0.15 }),
  );
  const accentCableMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: opts.accentHex ?? 0xffffff, roughness: 0.75 }),
  );
  const grommetMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x11161a, roughness: 0.85, metalness: 0.1 }),
  );

  const makeCable = (pts: THREE.Vector3[], radius: number, mat: THREE.MeshStandardMaterial) => {
    // Four individually sleeved strands lying side by side
    const strand = radius * 0.5;
    for (let i = 0; i < 4; i += 1) {
      const offset = (i - 1.5) * strand * 2.05;
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, p.z + offset)));
      const mesh = new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(curve, 26, strand, 7, false)), mat);
      mesh.castShadow = true;
      mesh.userData.ignorePick = true;
      if (mat === accentCableMat) mesh.name = GPU_CABLE;
      g.add(mesh);
    }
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
    const grommetGeo = tracker.trackGeo(box(0.18, 0.03, 0.24));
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
      0.042,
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
      const isArgb = opts.accentHex === ARGB_ACCENT;
      a.color.setHex(isArgb ? 0x111111 : opts.accentHex);
      a.emissive.setHex(opts.accentHex);
      if (!isArgb) a.emissiveMap = null;
    }
  }
}

/** Everything on the case's back wall; viewers hide it while the camera is in front. */
export const REAR_DETAIL = "rear-detail";
export const GLASS_PANEL = "glass-panel";
export const GPU_CABLE = "gpu-cable";
export const LAPTOP_DECK_ZONE = "keyboard-deck";

/** Centrifugal laptop blower: flat metal housing with a round intake and many short blades. */
function buildBlower(tracker: ResourceTracker, radius: number): BuiltPart {
  const group = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x3a3d44, metalness: 0.6, roughness: 0.4 });
  const intake = new THREE.Path().absarc(0, 0, radius * 0.82, 0, Math.PI * 2, true);
  addMesh(tracker, group, plate(radius * 2.2, radius * 2.2, 0.1, radius * 0.5, intake), housingMat, [0, 0, 0], [-Math.PI / 2, 0, 0]);

  const rotor = new THREE.Group();
  rotor.rotation.x = -Math.PI / 2;
  group.add(rotor);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.45 });
  const count = 34;
  addInstances(
    tracker,
    rotor,
    new THREE.BoxGeometry(radius * 0.4, 0.012, 0.07),
    bladeMat,
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      return {
        pos: [Math.cos(a) * radius * 0.56, Math.sin(a) * radius * 0.56, 0] as [number, number, number],
        rot: [0, 0, a + 0.55] as [number, number, number],
      };
    }),
  );
  addMesh(tracker, rotor, new THREE.CylinderGeometry(radius * 0.36, radius * 0.36, 0.085, 28), new THREE.MeshStandardMaterial({ color: 0x9ca1ab, metalness: 0.85, roughness: 0.3 }), [0, 0, 0], [Math.PI / 2, 0, 0]);
  return { group, fanRotors: [rotor], accentMats: [], bodyMats: [housingMat] };
}

/**
 * Open laptop for /explore. `deck` is the keyboard cover, returned separately so the viewer
 * can fade it away to show the internals.
 */
export function buildDetailedLaptopParts(tracker: ResourceTracker): {
  entries: { zone: string; built: BuiltPart; basePos: [number, number, number]; explodeOffset: [number, number, number] }[];
  deck: { group: THREE.Group; mats: THREE.MeshStandardMaterial[]; basePos: [number, number, number] };
  /** Screen, key legends and indicator lights, which go dark when the laptop is off. */
  lights: THREE.MeshStandardMaterial[];
} {
  const W = 3.96;
  const D = 2.66;
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xc4c8cf, metalness: 0.75, roughness: 0.36 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x131418, metalness: 0.2, roughness: 0.5 });
  const plain = (group: THREE.Group, bodyMats: THREE.MeshStandardMaterial[], fanRotors: THREE.Object3D[] = []): BuiltPart => ({
    group,
    fanRotors,
    accentMats: [],
    bodyMats,
  });
  const flat: [number, number, number] = [-Math.PI / 2, 0, 0];

  // The parts are modelled at a readable thickness, then flattened to fit a slim body.
  const FLOOR_Y = -0.58;
  const SLIM = 0.5;
  const slimY = (y: number) => FLOOR_Y + (y - FLOOR_Y) * SLIM;
  const slim = (built: BuiltPart): BuiltPart => {
    const outer = new THREE.Group();
    outer.scale.y = SLIM;
    outer.add(built.group);
    return { ...built, group: outer };
  };

  // Machined tub: floor plate plus a rounded wall
  const baseGroup = new THREE.Group();
  addMesh(tracker, baseGroup, plate(W, D, 0.04, 0.2), alumMat, [0, -0.02, 0], flat);
  const cavity = new THREE.Path(roundedRect(W - 0.16, D - 0.16, 0.13).getPoints(8).reverse());
  addMesh(tracker, baseGroup, plate(W, D, 0.16, 0.2, cavity), alumMat, [0, 0.08, 0], flat);
  // Ports along both sides; the USB-C and HDMI you can inspect are separate parts below
  const sidePorts: [kind: PortKind, side: number, z: number, tint?: number][] = [
    ["charger", -1, -0.24],
    ["usb-c", -1, 0.3],
    ["audio", -1, 0.52, 0x5b606b],
    ["usb-a", 1, 0.42],
    ["usb-a", 1, 0.68],
    ["sd-card", 1, 1.0],
  ];
  for (const [kind, side, z, tint] of sidePorts) {
    const socket = buildPort(tracker, kind, tint).group;
    socket.position.set(side * 1.982, 0.075, z);
    socket.rotation.y = (side * Math.PI) / 2;
    baseGroup.add(socket);
  }
  // Hot air leaves through the sides and the back edge
  addInstances(
    tracker,
    baseGroup,
    new THREE.BoxGeometry(0.012, 0.085, 0.024),
    blackMat,
    [-1, 1].flatMap((side) => Array.from({ length: 14 }, (_, i) => ({ pos: [side * 1.981, 0.08, -1.08 + i * 0.048] as Vec3 }))),
  );
  addInstances(
    tracker,
    baseGroup,
    new THREE.BoxGeometry(0.03, 0.09, 0.012),
    blackMat,
    [-1, 1].flatMap((side) => Array.from({ length: 18 }, (_, i) => ({ pos: [side * (0.75 + i * 0.055), 0.08, -1.331] as Vec3 }))),
  );
  // Underside: intake vents below both fans, speaker slots, screws, feet and rating label
  addInstances(
    tracker,
    baseGroup,
    new THREE.BoxGeometry(0.62, 0.004, 0.02),
    blackMat,
    [-1.3, 1.3].flatMap((x) => Array.from({ length: 15 }, (_, i) => ({ pos: [x, -0.041, -0.92 + i * 0.05] as Vec3 }))),
  );
  addInstances(
    tracker,
    baseGroup,
    new THREE.BoxGeometry(0.018, 0.004, 0.16),
    blackMat,
    [-1.62, 1.62].flatMap((x) => Array.from({ length: 10 }, (_, i) => ({ pos: [x - 0.16 + i * 0.035, -0.041, 0.72] as Vec3 }))),
  );
  addInstances(
    tracker,
    baseGroup,
    new THREE.CylinderGeometry(0.036, 0.036, 0.008, 5),
    new THREE.MeshStandardMaterial({ color: 0x5b606b, metalness: 0.8, roughness: 0.35 }),
    [[-1.84, -1.18], [0, -1.18], [1.84, -1.18], [-1.84, 0], [1.84, 0], [-1.84, 1.18], [-0.62, 1.18], [0.62, 1.18], [1.84, 1.18]].map(([x, z]) => ({ pos: [x, -0.04, z] as Vec3 })),
  );
  for (const [z, w] of [[-1.06, 3.1], [1.04, 2.6]]) {
    addMesh(tracker, baseGroup, box(w, 0.04, 0.09, 0.02), blackMat, [0, -0.055, z], undefined, { castShadow: false });
  }
  addPrint(
    tracker,
    baseGroup,
    ["Learn It LT-16", "Input 20 V, 5 A. Contains a Li-ion battery.", "No user-serviceable parts. Recycle responsibly."],
    [1.2, 0.3],
    [0, -0.0415, 0.35],
    [Math.PI / 2, 0, 0],
    "#5b606b",
  );
  // Screw posts in the corners and speaker boxes either side of the battery
  addInstances(
    tracker,
    baseGroup,
    new THREE.CylinderGeometry(0.045, 0.055, 0.12, 16),
    alumMat,
    [-1.78, 0, 1.78].flatMap((x) => [-1.13, 1.17].map((z) => ({ pos: [x, 0.06, z] as Vec3 }))),
  );
  for (const x of [-1.74, 1.74]) {
    addMesh(tracker, baseGroup, box(0.24, 0.09, 0.78, 0.03), blackMat, [x, 0.05, 0.66], undefined, { castShadow: false });
    addMesh(tracker, baseGroup, new THREE.CylinderGeometry(0.07, 0.07, 0.01, 24), new THREE.MeshStandardMaterial({ color: 0x8c929d, metalness: 0.8, roughness: 0.35 }), [x, 0.098, 0.82], undefined, { castShadow: false });
  }
  addMesh(tracker, baseGroup, new THREE.CylinderGeometry(0.045, 0.045, 3.0, 20), blackMat, [0, 0.18, -1.27], [0, 0, Math.PI / 2]);

  // Lid with thin bezel, webcam and glowing logo on the back
  const lidGroup = new THREE.Group();
  const lid = new THREE.Group();
  lid.rotation.x = -0.36;
  lidGroup.add(lid);
  const lidMat = alumMat.clone();
  const screenTex = createLaptopScreenTexture(tracker);
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 0.95, roughness: 0.45, envMapIntensity: 0.35 });
  addMesh(tracker, lid, plate(W, 2.5, 0.05, 0.18), lidMat, [0, 0, 0]);
  addMesh(tracker, lid, plate(W - 0.05, 2.45, 0.012, 0.16), blackMat, [0, 0, 0.025], undefined, { castShadow: false });
  addMesh(tracker, lid, new THREE.PlaneGeometry(3.76, 2.27), screenMat, [0, 0.01, 0.033], undefined, { castShadow: false, receiveShadow: false });
  addMesh(tracker, lid, new THREE.CircleGeometry(0.018, 16), new THREE.MeshStandardMaterial({ color: 0x3b5bdb, roughness: 0.2 }), [0, 1.185, 0.034], undefined, { castShadow: false });
  const logoMat = new THREE.MeshStandardMaterial({ color: 0x9da2ab, emissive: 0xffffff, emissiveIntensity: 0.8 });
  addMesh(tracker, lid, new THREE.CircleGeometry(0.2, 40), logoMat, [0, 0.1, -0.028], [0, Math.PI, 0], { castShadow: false });

  // Keyboard cover
  const deckGroup = new THREE.Group();
  const deckMat = alumMat.clone();
  const wellMat = blackMat.clone();
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x24262c, roughness: 0.6 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xb9bdc5, metalness: 0.6, roughness: 0.42 });
  const kbW = 3.24;
  const kbH = 1.3;
  const kbZ = -0.36;
  addMesh(tracker, deckGroup, plate(W, D, 0.03, 0.2), deckMat, [0, 0, 0], flat);
  addMesh(tracker, deckGroup, plate(kbW + 0.07, kbH + 0.07, 0.006, 0.06), wellMat, [0, 0.014, kbZ], flat, { castShadow: false });
  addInstances(
    tracker,
    deckGroup,
    box(1, 0.045, 1, 0.012),
    keyMat,
    layoutLaptopKeys(kbW, kbH).map((k) => ({
      pos: [k.x, 0.016, kbZ + k.z] as [number, number, number],
      scale: [k.w, 1, k.d] as [number, number, number],
    })),
  );
  const legendMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createKeyLegendTexture(tracker, kbW, kbH),
    emissive: 0xffffff,
    emissiveIntensity: 0.35,
    transparent: true,
    depthWrite: false,
  });
  addMesh(tracker, deckGroup, new THREE.PlaneGeometry(kbW, kbH), legendMat, [0, 0.0395, kbZ], flat, { castShadow: false });
  // Trackpad: a dark hairline gap around a flush glass pad
  addMesh(tracker, deckGroup, plate(1.56, 0.86, 0.004, 0.08), wellMat, [0, 0.0142, 0.8], flat, { castShadow: false });
  addMesh(tracker, deckGroup, plate(1.54, 0.84, 0.006, 0.075), padMat, [0, 0.0145, 0.8], flat, { castShadow: false });
  const grilleMat = blackMat.clone();
  addInstances(
    tracker,
    deckGroup,
    new THREE.CylinderGeometry(0.011, 0.011, 0.004, 8),
    grilleMat,
    [-1.8, 1.8].flatMap((x) =>
      Array.from({ length: 48 }, (_, i) => ({ pos: [x + ((i % 3) - 1) * 0.05, 0.0145, -0.95 + Math.floor(i / 3) * 0.074] as [number, number, number] })),
    ),
  );
  // Power key light and two status lights on the front edge
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x55585f, emissive: 0xffffff, emissiveIntensity: 1 });
  addInstances(
    tracker,
    deckGroup,
    new THREE.BoxGeometry(0.05, 0.004, 0.012),
    ledMat,
    [[1.52, 0.041, kbZ - 0.6], [-1.6, 0.016, 1.26], [-1.5, 0.016, 1.26]].map((pos) => ({ pos: pos as Vec3 })),
  );
  addPowerButtonTarget(tracker, deckGroup, [0.34, 0.1, 0.24], [1.5, 0.05, kbZ - 0.57]);
  const deckMats = [deckMat, wellMat, keyMat, legendMat, padMat, grilleMat, ledMat];

  // Motherboard with scattered small parts
  const moboGroup = new THREE.Group();
  const moboPcb = new THREE.MeshStandardMaterial({ color: 0xffffff, map: createPcbTexture(tracker), metalness: 0.15, roughness: 0.55 });
  addMesh(tracker, moboGroup, box(3.6, 0.05, 1.42), moboPcb, [0, 0, 0]);
  addInstances(
    tracker,
    moboGroup,
    box(0.07, 0.05, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x7a705e, roughness: 0.55 }),
    Array.from({ length: 80 }, (_, i) => ({
      pos: [-1.7 + (((i * 61) % 100) / 100) * 3.4, 0.035, -0.6 + (((i * 37) % 100) / 100) * 1.2] as [number, number, number],
      rot: [0, i % 2 ? Math.PI / 2 : 0, 0] as [number, number, number],
    })),
  );

  // Shielded chips, board connectors and the flat cable to the trackpad
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0xa9aeb8, metalness: 0.85, roughness: 0.35 });
  const chipMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.5 });
  addInstances(
    tracker,
    moboGroup,
    box(1, 0.06, 1, 0.01),
    shieldMat,
    [[-0.9, 0.05, 0.2, 0.16], [1.05, 0.5, 0.3, 0.2]].map(([x, z, w, d]) => ({ pos: [x, 0.04, z] as Vec3, scale: [w, 1, d] as Vec3 })),
  );
  addInstances(
    tracker,
    moboGroup,
    box(0.16, 0.05, 0.13, 0.01),
    chipMat,
    [-0.62, -0.42, 0.02, 0.86, 1.04].map((x, i) => ({ pos: [x, 0.045, i > 2 ? 0.2 : -0.5] as Vec3 })),
  );
  addMesh(tracker, moboGroup, box(0.34, 0.012, 0.5), new THREE.MeshStandardMaterial({ color: 0xd9b26a, roughness: 0.5 }), [-0.12, 0.06, 0.62], undefined, { castShadow: false });
  addPrint(tracker, moboGroup, ["LEARN IT  LT-16"], [0.6, 0.08], [1.25, 0.028, 0.33], flat);

  // Battery: one sealed pack with a printed label
  const batGroup = new THREE.Group();
  const batMat = new THREE.MeshStandardMaterial({ color: 0x24262c, roughness: 0.55 });
  addMesh(tracker, batGroup, box(3.12, 0.13, 0.86, 0.04), batMat, [0, 0, 0]);
  const labelMat = new THREE.MeshStandardMaterial({ map: createBatteryLabelTexture(tracker), roughness: 0.6 });
  addMesh(tracker, batGroup, new THREE.PlaneGeometry(3.0, 0.74), labelMat, [0, 0.069, 0], flat, { castShadow: false });
  addMesh(tracker, batGroup, box(0.4, 0.06, 0.12), new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.5 }), [0.9, 0.03, -0.46], undefined, { castShadow: false });

  // CPU and GPU packages
  const dieMat = new THREE.MeshStandardMaterial({ color: 0xaeb6c4, metalness: 0.95, roughness: 0.12 });
  const chipPackage = (w: number, d: number, dieW: number, dieD: number, color: number) => {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
    addMesh(tracker, group, box(w, 0.05, d), mat, [0, 0, 0]);
    addMesh(tracker, group, box(dieW, 0.06, dieD), dieMat, [0, 0.03, 0], undefined, { castShadow: false });
    return plain(group, [mat]);
  };

  // Cooling: two blowers, copper plates over the chips, heatpipes and fin stacks
  const coolGroup = new THREE.Group();
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd8854f, metalness: 0.9, roughness: 0.28 });
  const coolRotors: THREE.Object3D[] = [];
  const coolBody = [copperMat];
  for (const fx of [-1.32, 1.32]) {
    const f = buildBlower(tracker, 0.38);
    f.group.position.set(fx, -0.02, 0);
    coolGroup.add(f.group);
    coolRotors.push(...f.fanRotors);
    coolBody.push(...f.bodyMats);
    addInstances(
      tracker,
      coolGroup,
      new THREE.BoxGeometry(0.01, 0.09, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xb9bec7, metalness: 0.9, roughness: 0.3 }),
      Array.from({ length: 36 }, (_, i) => ({ pos: [fx - 0.38 + i * 0.0217, -0.01, -0.54] as [number, number, number] })),
    );
  }
  addMesh(tracker, coolGroup, box(0.52, 0.04, 0.42), copperMat, [-0.32, 0.02, 0.06]);
  addMesh(tracker, coolGroup, box(0.56, 0.04, 0.42), copperMat, [0.46, 0.02, 0.06]);
  for (const [z, r] of [[0.1, 0.036], [0, 0.036], [-0.1, 0.03]]) {
    const pipe = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.62, 0.045, -0.54 + z * 0.4),
      new THREE.Vector3(-0.98, 0.05, -0.5 + z * 0.4),
      new THREE.Vector3(-0.42, 0.06, 0.04 + z),
      new THREE.Vector3(0.52, 0.06, 0.04 + z),
      new THREE.Vector3(1.0, 0.05, -0.5 + z * 0.4),
      new THREE.Vector3(1.62, 0.045, -0.54 + z * 0.4),
    ]);
    const tube = addMesh(tracker, coolGroup, new THREE.TubeGeometry(pipe, 60, r, 10, false), copperMat, [0, 0, 0]);
    tube.scale.y = 0.75;
    tube.position.y = 0.012;
  }

  // Memory stick
  const ramGroup = new THREE.Group();
  const ramMat = new THREE.MeshStandardMaterial({ color: 0x1d5c3f, roughness: 0.5 });
  addMesh(tracker, ramGroup, box(0.96, 0.045, 0.36), ramMat, [0, 0, 0]);
  addInstances(
    tracker,
    ramGroup,
    box(0.17, 0.05, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.55 }),
    [-0.33, -0.11, 0.11, 0.33].map((x) => ({ pos: [x, 0.025, -0.03] as [number, number, number] })),
  );
  addPrint(tracker, ramGroup, ["16 GB  DDR5-5600"], [0.5, 0.11], [0.05, 0.052, -0.03], flat, "#1b1d21", "#f4f5f7");
  addMesh(tracker, ramGroup, box(0.9, 0.046, 0.03), new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.85, roughness: 0.3 }), [0, 0.001, 0.165], undefined, { castShadow: false });

  const ssdBuilt = buildDetailedSsd(tracker);
  ssdBuilt.group.rotation.set(0, Math.PI / 2, Math.PI / 2);

  // Wi-Fi card with its shield and two antenna leads
  const wifiGroup = new THREE.Group();
  const wifiMat = new THREE.MeshStandardMaterial({ color: 0x1b3f7a, roughness: 0.5 });
  addMesh(tracker, wifiGroup, box(0.34, 0.045, 0.3), wifiMat, [0, 0, 0]);
  addMesh(tracker, wifiGroup, box(0.24, 0.05, 0.18), dieMat, [0, 0.02, 0.02], undefined, { castShadow: false });
  for (const x of [-0.06, 0.06]) {
    const lead = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0.04, -0.11),
      new THREE.Vector3(x - 0.12, 0.08, -0.26),
      new THREE.Vector3(x - 0.3, 0.03, -0.3),
    ]);
    addMesh(tracker, wifiGroup, new THREE.TubeGeometry(lead, 14, 0.011, 6, false), blackMat, [0, 0, 0], undefined, { castShadow: false });
  }

  // The two side ports visitors can select, made a little larger so they are easy to tap
  const sidePort = (kind: PortKind, side: number) => {
    const built = buildPort(tracker, kind);
    built.group.rotation.y = (side * Math.PI) / 2;
    built.group.scale.setScalar(1.12);
    return built;
  };

  return {
    lights: [screenMat, legendMat, ledMat, logoMat],
    deck: { group: deckGroup, mats: deckMats, basePos: [0, -0.405, 0.25] },
    entries: [
      { zone: "case", built: plain(baseGroup, [alumMat]), basePos: [0, -0.58, 0.25], explodeOffset: [0, -0.45, 0] },
      { zone: "display", built: plain(lidGroup, [lidMat]), basePos: [0, 0.775, -1.45], explodeOffset: [0, 0.32, -0.48] },
      { zone: "motherboard", built: slim(plain(moboGroup, [moboPcb])), basePos: [0, slimY(-0.5), -0.22], explodeOffset: [0, -0.05, 0] },
      { zone: "battery", built: slim(plain(batGroup, [batMat])), basePos: [0, slimY(-0.46), 1.0], explodeOffset: [0, 0.28, 0.32] },
      { zone: "cpu", built: slim(chipPackage(0.58, 0.5, 0.32, 0.24, 0x1d5c3f)), basePos: [-0.32, slimY(-0.44), -0.24], explodeOffset: [0, 0.56, -0.1] },
      { zone: "gpu", built: slim(chipPackage(0.62, 0.54, 0.34, 0.28, 0x23406e)), basePos: [0.46, slimY(-0.44), -0.24], explodeOffset: [0.18, 0.56, -0.1] },
      { zone: "cooler", built: slim(plain(coolGroup, coolBody, coolRotors)), basePos: [0, slimY(-0.38), -0.3], explodeOffset: [0, 0.92, -0.22] },
      { zone: "ram", built: slim(plain(ramGroup, [ramMat])), basePos: [0.46, slimY(-0.44), 0.24], explodeOffset: [0.28, 0.38, 0.1] },
      { zone: "ssd", built: slim(ssdBuilt), basePos: [-0.66, slimY(-0.44), 0.27], explodeOffset: [-0.32, 0.38, 0.1] },
      { zone: "wifi", built: slim(plain(wifiGroup, [wifiMat])), basePos: [-1.4, slimY(-0.44), 0.3], explodeOffset: [-0.42, 0.3, 0.14] },
      { zone: "usbc", built: sidePort("usb-c", -1), basePos: [-1.985, -0.505, 0.33], explodeOffset: [-0.38, 0.1, 0.08] },
      { zone: "hdmi", built: sidePort("hdmi", 1), basePos: [1.985, -0.505, 0.4], explodeOffset: [0.38, 0.1, 0.08] },
    ],
  };
}
