export type OrbitPointerOptions = {
  /** Drag delta in CSS pixels since the previous event. */
  onRotate: (dx: number, dy: number) => void;
  /** Multiply the camera distance by this factor (>1 = zoom out). */
  onPinch: (distanceFactor: number) => void;
  /** Pointer pressed and released without dragging. */
  onTap: (clientX: number, clientY: number) => void;
  /** Return true when the press lands on something draggable; it then moves instead of the view. */
  onGrab?: (clientX: number, clientY: number) => boolean;
  onGrabMove?: (clientX: number, clientY: number) => void;
  onGrabEnd?: () => void;
};

/** Fingers jitter far more than a mouse, so taps need a larger allowance. */
const TAP_SLOP_PX = { mouse: 4, touch: 10 };

/**
 * One-finger / mouse drag to rotate, two-finger pinch to zoom, tap to pick.
 * `touch-action: none` stops the browser from claiming the gesture as a page
 * scroll, which would otherwise fire `pointercancel` moments into the drag.
 */
export function attachOrbitPointerControls(element: HTMLElement, options: OrbitPointerOptions) {
  const pointers = new Map<number, { x: number; y: number }>();
  let startX = 0;
  let startY = 0;
  let moved = false;
  let grabbed = false;

  const endGrab = () => {
    if (!grabbed) return;
    grabbed = false;
    options.onGrabEnd?.();
  };

  const pinchDistance = () => {
    const [a, b] = Array.from(pointers.values());
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (pointers.size >= 2) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    element.setPointerCapture(e.pointerId);
    if (pointers.size === 1) {
      startX = e.clientX;
      startY = e.clientY;
      moved = false;
      grabbed = options.onGrab?.(e.clientX, e.clientY) ?? false;
    } else {
      endGrab();
      moved = true; // A two-finger gesture never counts as a tap.
    }
  };

  const onMove = (e: PointerEvent) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };

    if (pointers.size === 2) {
      const before = pinchDistance();
      pointers.set(e.pointerId, next);
      const after = pinchDistance();
      if (before > 0 && after > 0) options.onPinch(before / after);
      return;
    }

    if (!moved) {
      const slop = e.pointerType === "mouse" ? TAP_SLOP_PX.mouse : TAP_SLOP_PX.touch;
      if (Math.hypot(next.x - startX, next.y - startY) < slop) return;
      moved = true;
    }
    pointers.set(e.pointerId, next);
    if (grabbed) {
      options.onGrabMove?.(next.x, next.y);
      return;
    }
    options.onRotate(next.x - prev.x, next.y - prev.y);
  };

  const onUp = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    endGrab();
    if (!moved) options.onTap(e.clientX, e.clientY);
  };

  const onCancel = (e: PointerEvent) => {
    if (pointers.delete(e.pointerId)) endGrab();
  };

  element.style.touchAction = "none";
  element.addEventListener("pointerdown", onDown);
  element.addEventListener("pointermove", onMove);
  element.addEventListener("pointerup", onUp);
  element.addEventListener("pointercancel", onCancel);

  return {
    isActive: () => pointers.size > 0,
    dispose: () => {
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerup", onUp);
      element.removeEventListener("pointercancel", onCancel);
    },
  };
}
