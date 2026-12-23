/**
 * Hook telling which of a page's sections the visitor is reading.
 *
 * @module
 */
"use client";

import { useSyncExternalStore } from "react";

/** How far below the window's top (px) the line lies that tells the section: just under the sticky header. */
const READING_LINE_PX = 160;

/**
 * Listens to what moves the sections: scrolling and resizing.
 *
 * @param notify - called on every change
 * @returns stops listening
 */
function subscribe(notify: () => void): () => void {
  window.addEventListener("scroll", notify, { passive: true });
  window.addEventListener("resize", notify);
  return () => {
    window.removeEventListener("scroll", notify);
    window.removeEventListener("resize", notify);
  };
}

/**
 * Tells which section lies under the reading line just below the header.
 *
 * @param ids - the sections' element ids
 * @returns the id of the section being read, or "" between them and on pages without them
 */
export function useActiveSection(ids: readonly string[]): string {
  return useSyncExternalStore(
    subscribe,
    () =>
      ids.find((id) => {
        const box = document.getElementById(id)?.getBoundingClientRect();
        return box !== undefined && box.top <= READING_LINE_PX && box.bottom > READING_LINE_PX;
      }) ?? "",
    () => "",
  );
}
