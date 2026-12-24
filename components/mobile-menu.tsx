"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Phone navigation menu. Closes when a link is chosen, on Escape, or on a tap elsewhere. */
export function MobileMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    const close = () => {
      const menu = ref.current;
      if (!menu?.open) return;
      // The focused link is about to disappear, so keyboard users go back to the button
      if (menu.contains(document.activeElement)) menu.querySelector("summary")?.focus();
      menu.removeAttribute("open");
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <details className="mobile-menu" ref={ref}>
      <summary aria-label="Open navigation menu"><span /><span /></summary>
      <nav
        aria-label="Mobile navigation"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) ref.current?.removeAttribute("open");
        }}
      >
        {children}
      </nav>
    </details>
  );
}
