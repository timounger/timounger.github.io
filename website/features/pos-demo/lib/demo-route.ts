/**
 * The demo page's views and their addresses: each view has its own fragment
 * in the page's URL, so reloading the page shows the same view again.
 *
 * @module
 */

/** A view of the demo: the usable register, the 3D box alone, the box in the festival tent, walking through it. */
export type DemoRoute = "app" | "box" | "tent" | "walk";

/** The fragment of each view in the page's URL (the register: none). */
export const DEMO_FRAGMENTS: Record<DemoRoute, string> = {
  app: "",
  box: "3d",
  tent: "festzelt",
  walk: "rundgang",
};

/**
 * Reads the view an address stands for.
 *
 * @param hash - the URL's fragment, with or without its leading `#`
 * @returns the view; the register for an unknown fragment
 */
export function demoRoute(hash: string): DemoRoute {
  const fragment = hash.replace(/^#/, "").toLowerCase();
  const known = (Object.keys(DEMO_FRAGMENTS) as DemoRoute[]).find((route) => DEMO_FRAGMENTS[route] === fragment);
  return known ?? "app";
}

/**
 * The fragment of a view, as it stands in the URL.
 *
 * @param route - the view
 * @returns the fragment with its leading `#`, or nothing for the register
 */
export function demoHash(route: DemoRoute): string {
  const fragment = DEMO_FRAGMENTS[route];
  return fragment === "" ? "" : `#${fragment}`;
}
