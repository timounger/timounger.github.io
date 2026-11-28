/**
 * Size of the 3D view, shared by the view itself, its loading placeholder and
 * the message for browsers without WebGL (kept apart from the 3D code, so the
 * placeholder does not pull three.js into the page).
 *
 * @module
 */

/**
 * Tailwind classes for the 3D view's size: as high as the window allows below
 * the page header (up to 820 px, at least 360 px), and on wide screens wider
 * than the 1000 px page column the register sits in.
 */
export const VIEW_3D_SIZE = "h-[min(calc(100dvh-9rem),820px)] min-h-[360px] xl:-mx-24";
