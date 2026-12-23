/**
 * Hook telling whether the page is scrolled down past a given point.
 *
 * @module
 */
"use client";

import { useSyncExternalStore } from "react";

/**
 * Listens to the window's scrolling.
 *
 * @param notify - called on every scroll
 * @returns stops listening
 */
function subscribe(notify: () => void): () => void {
  window.addEventListener("scroll", notify, { passive: true });
  return () => window.removeEventListener("scroll", notify);
}

/**
 * Tells whether the page is scrolled further down than a given point.
 *
 * @param afterPx - how far down (px) counts as scrolled
 * @returns whether the page is scrolled past that point (false while rendering on the server)
 */
export function useScrolled(afterPx: number): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > afterPx,
    () => false,
  );
}
