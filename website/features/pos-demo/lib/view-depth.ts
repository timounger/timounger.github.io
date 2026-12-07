/**
 * The 3D view's depth range: how near and how far the camera draws (cm).
 *
 * The depth buffer is finest near the camera and coarse far away, the more
 * so the closer its near plane. Thin layers lying on something (the hanging
 * signs' lettering, the monitors' screens) fight with it in the distance and
 * flicker. So the near plane moves out with the camera's distance from the
 * view's middle: close to the box it stays near, for close-ups.
 *
 * @module
 */

/**
 * The near plane at its nearest (for close-ups of the box), its share of the
 * camera's distance from the view's middle, and the far plane (the stage at
 * the far end of the festival tent).
 */
export const VIEW_DEPTH = { near: 0.5, share: 0.025, far: 6000 };

/** The depth buffer's bits. */
const DEPTH_BITS = 24;

/**
 * The near plane for a camera this far from the view's middle.
 *
 * @param distance - the camera's distance from the view's middle
 * @returns the near plane's distance
 */
export function nearPlane(distance: number): number {
  return Math.max(VIEW_DEPTH.near, distance * VIEW_DEPTH.share);
}

/**
 * The smallest depth the depth buffer tells apart at a distance from the
 * camera (a perspective camera's depth, stored in {@link DEPTH_BITS} bits).
 *
 * @param z - the distance from the camera
 * @param near - the near plane's distance
 * @param far - the far plane's distance
 * @returns the depth step there
 */
export function depthStep(z: number, near: number, far: number): number {
  return (z * z * (far - near)) / (far * near * 2 ** DEPTH_BITS);
}
