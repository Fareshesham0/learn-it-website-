import * as THREE from "three";

/** How far (scene units) a dragged part must end up from its slot to stay out. */
const SNAP_DISTANCE = 0.45;
const MAX_DISTANCE = 2.6;

export type PartOffsets = Map<string, THREE.Vector3>;

/** Drags parts out of a model along the screen, and snaps them back near their slot. */
export function createPartDragger(options: {
  element: HTMLElement;
  camera: THREE.Camera;
  /** Drag distance per part; owned by the caller so it survives a scene rebuild. */
  offsets: PartOffsets;
  /** Direction parts lift out of the machine, e.g. through the glass side. */
  exit: THREE.Vector3;
  /** Returns the removable part under the pointer, if any. */
  pick: (raycaster: THREE.Raycaster) => { key: string; point: THREE.Vector3 } | null;
  onChange: (removed: string[]) => void;
}) {
  const { element, camera, offsets, exit } = options;
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const grabPoint = new THREE.Vector3();
  const startOffset = new THREE.Vector3();
  const hit = new THREE.Vector3();
  let held: string | null = null;

  const aim = (x: number, y: number) => {
    const rect = element.getBoundingClientRect();
    raycaster.setFromCamera(
      new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1),
      camera,
    );
  };

  return {
    grab: (x: number, y: number): boolean => {
      aim(x, y);
      const target = options.pick(raycaster);
      if (!target) return false;
      held = target.key;
      grabPoint.copy(target.point);
      startOffset.copy(offsets.get(held) ?? hit.set(0, 0, 0));
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), grabPoint);
      return true;
    },
    move: (x: number, y: number) => {
      if (!held) return;
      aim(x, y);
      if (!raycaster.ray.intersectPlane(plane, hit)) return;
      offsets.set(held, hit.clone().sub(grabPoint).add(startOffset).clampLength(0, MAX_DISTANCE));
    },
    release: () => {
      if (!held) return;
      if ((offsets.get(held)?.length() ?? 0) < SNAP_DISTANCE) offsets.delete(held);
      held = null;
      options.onChange([...offsets.keys()]);
    },
    /** Adds a part's displacement to `target`, lifting it clear of the machine first. */
    applyOffset: (key: string, target: THREE.Vector3) => {
      const offset = offsets.get(key);
      if (offset) target.add(offset).addScaledVector(exit, Math.min(1, offset.length() / 0.7));
    },
    isHolding: () => held !== null,
  };
}

/** Fades lights and spins fans up or down when the machine is switched on or off. */
export function createPowerState(materials: THREE.MeshStandardMaterial[], fans: THREE.Object3D[], initialLevel: number) {
  const lights = [...new Set(materials)].map((mat) => ({ mat, full: mat.emissiveIntensity }));
  let fanLevel = initialLevel;
  let lightLevel = initialLevel;
  return {
    update: (dt: number, on: boolean) => {
      const goal = on ? 1 : 0;
      fanLevel += (goal - fanLevel) * (1 - Math.exp(-dt * 1.8));
      lightLevel += (goal - lightLevel) * (1 - Math.exp(-dt * 9));
      for (const { mat, full } of lights) mat.emissiveIntensity = full * lightLevel;
      for (const fan of fans) fan.rotation.z -= dt * 3.8 * fanLevel;
    },
    /** A failed start: everything twitches, then dies again. */
    stutter: () => {
      fanLevel = Math.max(fanLevel, 0.45);
      lightLevel = 0.8;
    },
  };
}
