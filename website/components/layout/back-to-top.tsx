/**
 * Floating button that scrolls back to the top of the page.
 *
 * @module
 */
"use client";

import { ArrowUp } from "lucide-react";
import { useSyncExternalStore, type ReactElement } from "react";

/** How far down the page (px) the button appears. */
const SHOW_AFTER_PX = 600;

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
 * Round button above the WhatsApp button, shown once the page is scrolled down
 * a good way; a click scrolls back to the top (smoothly, unless the visitor
 * prefers reduced motion - see globals.css).
 *
 * @returns the button
 */
export default function BackToTop(): ReactElement {
  const shown = useSyncExternalStore(
    subscribe,
    () => window.scrollY > SHOW_AFTER_PX,
    () => false,
  );

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0 })}
      aria-label="Zurück nach oben"
      title="Zurück nach oben"
      aria-hidden={!shown}
      tabIndex={shown ? 0 : -1}
      className={`fixed bottom-24 right-5 z-50 inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white/90 text-slate-700 shadow-lg backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:bg-white hover:text-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-500/40 active:scale-95 sm:right-6 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-900 dark:hover:text-brand-300 ${
        shown ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <ArrowUp size={20} aria-hidden />
    </button>
  );
}
