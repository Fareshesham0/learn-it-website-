import * as THREE from "three";
import type { ResourceTracker } from "@/lib/three/detailed-pc-models";

/** A part being unplugged comes loose once the pointer is this far (scene units) from its slot. */
const LOOSE_DISTANCE = 0.3;
/** How close to its slot a loose part must be aimed to go in, on top of aiming inside the slot. */
const FIT_DISTANCE = 0.45;
const MAX_DISTANCE = 7;
/** Keeps a held part's grab point this far (fraction of the view) inside the frame. */
const EDGE_MARGIN = 0.06;

const SLOT_COLOR = 0x4d8dff;
const RIGHT_COLOR = 0x2fd07a;
const WRONG_COLOR = 0xff3b30;

/** Displacement of each loose part from its place in the assembled machine. */
export type PartOffsets = Map<string, THREE.Vector3>;

export type PlacementHint =
  | { state: "holding" | "right" | "placed"; part: string }
  /** `over` is the slot being pointed at, if any; `reason` explains the other cases. */
  | { state: "wrong"; part: string; over?: string; reason?: "wrong-side" | "blocked" };

type Slot = {
  key: string;
  group: THREE.Object3D;
  /** Part bounds relative to its own position. */
  center: THREE.Vector3;
  size: THREE.Vector3;
};

/**
 * Lets visitors unplug parts and fit them back by hand. A held part comes out through the
 * machine's open side and follows the pointer; its slot is outlined, and turns green when the
 * part would go in or red when it is over the wrong place.
 */
export function createPartDragger(options: {
  element: HTMLElement;
  scene: THREE.Scene;
  camera: THREE.Camera;
  tracker: ResourceTracker;
  /** Owned by the caller so it survives a scene rebuild. */
  offsets: PartOffsets;
  /** Which way, and how far, parts lift out of the machine. */
  exit: THREE.Vector3;
  parts: { key: string; group: THREE.Object3D }[];
  /** Writes a part's position in the assembled machine, in its parent's space. */
  homeOf: (key: string, target: THREE.Vector3) => THREE.Vector3;
  /** Parts plugged into the motherboard, which travel with it. */
  onBoard: ReadonlySet<string>;
  /** The machine's body: pointing at it, but not at the right slot, is the wrong place. */
  body: THREE.Object3D;
  /** Another fitted part that has to come out before this one can go in. */
  blockedBy: (key: string) => string | null;
  pick: (raycaster: THREE.Raycaster) => { key: string; point: THREE.Vector3 } | null;
  onHint: (hint: PlacementHint) => void;
  onChange: (removed: string[]) => void;
}) {
  const { element, camera, offsets, exit, tracker } = options;
  const raycaster = new THREE.Raycaster();
  const exitDirection = exit.clone().normalize();
  const plane = new THREE.Plane();
  const view = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const box = new THREE.Box3();

  const bounds = new THREE.Box3();
  const slots = new Map<string, Slot>(
    options.parts.map(({ key, group }) => {
      bounds.setFromObject(group);
      const world = group.getWorldPosition(new THREE.Vector3());
      return [key, { key, group, center: bounds.getCenter(new THREE.Vector3()).sub(world), size: bounds.getSize(new THREE.Vector3()) }];
    }),
  );
  const bodyBounds = new THREE.Box3().setFromObject(options.body);
  const bodyStart = options.body.position.clone();

  /** Position of a part's slot in its parent's space, following the motherboard if it is out. */
  const slotHome = (key: string, target: THREE.Vector3) => {
    options.homeOf(key, target);
    const boardOffset = options.onBoard.has(key) ? offsets.get("motherboard") : undefined;
    return boardOffset ? target.add(boardOffset) : target;
  };
  const toWorld = (slot: Slot, local: THREE.Vector3) => (slot.group.parent ? slot.group.parent.localToWorld(local) : local);
  const slotBox = (slot: Slot, target: THREE.Box3, grow = 0) =>
    target.setFromCenterAndSize(toWorld(slot, slotHome(slot.key, new THREE.Vector3())).add(slot.center), slot.size).expandByScalar(grow);

  // Outlined, see-through blocks marking slots and the held part
  const makeMarker = (color: number) => {
    const geo = tracker.trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const fill = tracker.trackMat(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthTest: false, depthWrite: false }));
    const line = tracker.trackMat(new THREE.LineBasicMaterial({ color, transparent: true, depthTest: false }));
    const mesh = new THREE.Mesh(geo, fill);
    mesh.add(new THREE.LineSegments(tracker.trackGeo(new THREE.EdgesGeometry(geo)), line));
    mesh.renderOrder = 10;
    mesh.children[0].renderOrder = 11;
    mesh.visible = false;
    options.scene.add(mesh);
    return {
      hide: () => { mesh.visible = false; },
      show: (at: THREE.Box3, tint: number, opacity: number) => {
        mesh.visible = true;
        at.getCenter(mesh.position);
        at.getSize(mesh.scale);
        fill.color.setHex(tint);
        line.color.setHex(tint);
        fill.opacity = opacity;
      },
    };
  };
  const slotMarker = makeMarker(SLOT_COLOR);
  const wrongMarker = makeMarker(WRONG_COLOR);

  type Held = {
    slot: Slot;
    /** World position of the grabbed point when the part sits in its slot. */
    slotPoint: THREE.Vector3;
    loose: boolean;
    /** Set once the pointer has left the machine, so pulling a part out never counts as a wrong try. */
    armed: boolean;
    hint: PlacementHint;
    /** Where a fan would go if it is over another empty fan mount. */
    fitsInto: string | null;
  };
  let held: Held | null = null;

  const aim = (x: number, y: number) => {
    const rect = element.getBoundingClientRect();
    const inside = (v: number) => THREE.MathUtils.clamp(v, EDGE_MARGIN, 1 - EDGE_MARGIN);
    const u = inside((x - rect.left) / rect.width);
    const v = inside((y - rect.top) / rect.height);
    raycaster.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), camera);
  };
  const aimedAt = (target: THREE.Box3) => raycaster.ray.intersectBox(target, hit) !== null;
  const overBody = () => aimedAt(box.copy(bodyBounds).translate(view.copy(options.body.position).sub(bodyStart)));

  const setHint = (hint: PlacementHint) => {
    if (!held) return;
    const before = held.hint;
    held.hint = hint;
    if (JSON.stringify(before) !== JSON.stringify(hint)) options.onHint(hint);
  };

  /** Works out what the held part is over. */
  const judge = (h: Held): PlacementHint => {
    const part = h.slot.key;
    h.fitsInto = null;
    const nearSlot = raycaster.ray.distanceToPoint(h.slotPoint) < FIT_DISTANCE;
    let target: string | null = nearSlot || aimedAt(slotBox(h.slot, box)) ? part : null;
    let over: Slot | null = null;
    if (!target) {
      for (const slot of slots.values()) {
        // Slots on the motherboard move with it, so they are never in its way
        if (part === "motherboard" && options.onBoard.has(slot.key)) continue;
        if (slot === h.slot || !aimedAt(slotBox(slot, box))) continue;
        // Any front fan fits any empty front fan mount
        const sameFan = /^fan-\d/.test(part) && /^fan-\d/.test(slot.key);
        if (sameFan && offsets.has(slot.key)) {
          target = slot.key;
          break;
        }
        // Small slots sit in front of big ones such as the motherboard
        if (!over || slot.size.lengthSq() < over.size.lengthSq()) over = slot;
      }
    }
    if (!target && !over && !overBody()) return { state: "holding", part };

    slotHome(part, view);
    const openSide = toWorld(h.slot, view.clone()).sub(camera.position).dot(exitDirection) < 0;
    if (!openSide) return { state: "wrong", part, reason: "wrong-side" };
    if (target) {
      const blocker = options.blockedBy(part);
      if (blocker) return { state: "wrong", part, over: blocker, reason: "blocked" };
      h.fitsInto = target;
      return { state: "right", part };
    }
    return { state: "wrong", part, over: over?.key };
  };

  const pointOnPlane = (h: Held, target: THREE.Vector3) => {
    // Seen edge-on, the exit plane can't be aimed at, so slide across the screen instead
    const facesExit = Math.abs(camera.getWorldDirection(view).dot(exitDirection)) > 0.3;
    plane.setFromNormalAndCoplanarPoint(facesExit ? exitDirection : view, target.copy(h.slotPoint).add(exit));
    return raycaster.ray.intersectPlane(plane, target);
  };

  return {
    grab: (x: number, y: number): boolean => {
      aim(x, y);
      const target = options.pick(raycaster);
      const slot = target && slots.get(target.key);
      if (!target || !slot) return false;
      const now = slot.group.getWorldPosition(new THREE.Vector3());
      const home = toWorld(slot, slotHome(slot.key, new THREE.Vector3()));
      const loose = offsets.has(slot.key);
      held = {
        slot,
        slotPoint: target.point.clone().sub(now).add(home),
        loose,
        armed: loose,
        hint: { state: "holding", part: slot.key },
        fitsInto: null,
      };
      return true;
    },

    move: (x: number, y: number) => {
      if (!held) return;
      aim(x, y);
      if (!held.loose && raycaster.ray.distanceToPoint(held.slotPoint) < LOOSE_DISTANCE) return;
      held.loose = true;
      if (!held.armed) held.armed = !overBody();

      const point = pointOnPlane(held, new THREE.Vector3());
      if (point) {
        const slide = point.sub(held.slotPoint).sub(exit).clampLength(0, MAX_DISTANCE).add(exit);
        const boardOffset = options.onBoard.has(held.slot.key) ? offsets.get("motherboard") : undefined;
        if (boardOffset) slide.add(boardOffset);
        offsets.set(held.slot.key, slide);
      }

      // Back at the exact spot it came from always means "leave it in"
      const undone = raycaster.ray.distanceToPoint(held.slotPoint) < LOOSE_DISTANCE;
      setHint(held.armed || undone ? judge(held) : { state: "holding", part: held.slot.key });
    },

    release: () => {
      if (!held) return;
      const { slot, fitsInto, hint, loose } = held;
      if (loose && hint.state === "right" && fitsInto) {
        const other = slots.get(fitsInto);
        if (fitsInto !== slot.key && other) {
          // The two fans are identical, so trade places: this one is now the fitted one
          const mine = slot.group.position.clone();
          const otherOffset = offsets.get(fitsInto);
          const delta = options.homeOf(fitsInto, new THREE.Vector3()).sub(options.homeOf(slot.key, new THREE.Vector3()));
          slot.group.position.copy(other.group.position);
          other.group.position.copy(mine);
          if (otherOffset) offsets.set(slot.key, otherOffset.clone().add(delta));
        }
        offsets.delete(fitsInto);
        options.onHint({ state: "placed", part: slot.key });
      } else if (loose && hint.state === "holding") {
        options.onHint(hint);
      }
      held = null;
      slotMarker.hide();
      wrongMarker.hide();
      options.onChange([...offsets.keys()]);
    },

    /** Moves every part toward where it belongs and refreshes the markers. Call once a frame. */
    update: (time: number) => {
      const fitting = held?.loose && held.hint.state === "right" ? held.fitsInto : null;
      for (const slot of slots.values()) {
        const goal = view;
        const offset = offsets.get(slot.key);
        if (held?.slot === slot && fitting) {
          // Slides in as a preview while the pointer is over the right slot
          const into = slots.get(fitting)!;
          slot.group.position.lerp(slotHome(into.key, goal), 0.3);
          continue;
        }
        if (offset) options.homeOf(slot.key, goal).add(offset);
        else slotHome(slot.key, goal);
        slot.group.position.lerp(goal, held?.slot === slot ? 0.45 : 0.18);
      }

      if (!held?.loose) return;
      const pulse = 0.16 + Math.sin(time * 5) * 0.07;
      const goalSlot = (fitting && slots.get(fitting)) || held.slot;
      slotMarker.show(slotBox(goalSlot, box, 0.03), fitting ? RIGHT_COLOR : SLOT_COLOR, pulse);
      if (held.hint.state === "wrong") {
        const at = held.slot.group.getWorldPosition(new THREE.Vector3()).add(held.slot.center);
        wrongMarker.show(box.setFromCenterAndSize(at, held.slot.size).expandByScalar(0.04), WRONG_COLOR, 0.3);
      } else {
        wrongMarker.hide();
      }
    },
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
