/**
 * Scroll progress: a thin line that grows as the page is scrolled down.
 *
 * @module
 */
"use client";

import { useEffect, useRef, type ReactElement } from "react";

/**
 * Thin line along the lower edge of its positioned parent (the header), as wide
 * as the share of the page scrolled so far.
 *
 * @returns the line
 */
export default function ScrollProgress(): ReactElement {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    /** Sets the line's width to the share of the page scrolled so far. */
    const update = (): void => {
      const way = document.documentElement.scrollHeight - window.innerHeight;
      const share = way > 0 ? Math.min(Math.max(window.scrollY / way, 0), 1) : 0;
      if (ref.current) ref.current.style.transform = `scaleX(${share})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-brand-600 dark:bg-brand-400"
    />
  );
}
