/**
 * Fitting lettering onto a plate.
 *
 * @module
 */

/**
 * How much to shrink lettering so it fits the room it has: never enlarged.
 *
 * @param width - the lettering's width at its own font size
 * @param room - the width it may take
 * @returns the factor (1 when it fits)
 */
export function fitScale(width: number, room: number): number {
  return Math.min(1, room / width);
}
