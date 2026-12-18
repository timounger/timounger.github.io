/**
 * The demo view in the page's URL: read from its fragment and written to it,
 * so reloading the page shows the same view again.
 *
 * @module
 */
"use client";

import { useSyncExternalStore } from "react";
import { demoHash, demoRoute, type DemoRoute } from "../lib/demo-route";

/** The event a changed fragment is told by. */
const CHANGE = "hashchange";

/**
 * Listens for the fragment changing.
 *
 * @param onChange - called when it has changed
 * @returns stops listening
 */
function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE, onChange);
  return () => window.removeEventListener(CHANGE, onChange);
}

/**
 * The view the page's URL stands for now.
 *
 * @returns the view
 */
export function currentDemoRoute(): DemoRoute {
  return demoRoute(window.location.hash);
}

/**
 * Writes a view into the page's URL (without a new entry in the history).
 *
 * @param route - the view
 */
export function writeDemoRoute(route: DemoRoute): void {
  if (currentDemoRoute() !== route) {
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, "", `${pathname}${search}${demoHash(route)}`);
    window.dispatchEvent(new Event(CHANGE));
  }
}

/**
 * The view the page's URL stands for, following its changes.
 *
 * @returns the view (the register while the page is built on the server)
 */
export function useDemoRoute(): DemoRoute {
  return useSyncExternalStore(subscribe, currentDemoRoute, () => "app");
}
