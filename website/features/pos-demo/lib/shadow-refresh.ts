/**
 * When the 3D view's shadows are drawn anew: drawing them takes nearly as many
 * draw calls as half the picture, though they only show round the box.
 *
 * @module
 */

/** How often the shadows are drawn anew while nothing near the box moves (milliseconds). */
export const SHADOW_IDLE_MS = 250;
/**
 * How near someone walking must be to the box for their shadow to matter
 * (centimeters on the floor): beyond it they are outside the area the key
 * light's shadow covers in the tent, their height included.
 */
export const SHADOW_NEAR = 300;

/** Someone or something at a place on the floor (centimeters, the box at the origin). */
interface FloorPlace {
  /** Across. */
  x: number;
  /** Along. */
  z: number;
}

/**
 * Whether the shadows are drawn anew for the next picture: in every one while
 * the box's parts move or someone walks near it, else now and then (what
 * changes at once, like a model just loaded, is caught up with then).
 *
 * @param boxMoves - whether a part of the box is moving
 * @param sinceMs - how long ago they were last drawn (milliseconds)
 * @param walkers - where those walking about are
 * @returns whether to draw them
 */
export function shadowsDue(boxMoves: boolean, sinceMs: number, walkers: readonly FloorPlace[]): boolean {
  return boxMoves || sinceMs >= SHADOW_IDLE_MS || walkers.some(({ x, z }) => Math.hypot(x, z) < SHADOW_NEAR);
}
