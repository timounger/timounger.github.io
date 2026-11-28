/**
 * Which way the wood's grain runs in each part, and on which faces it shows:
 * where the wood is cut across the grain (square or at a slant) there are no
 * growth rings to see, only the wood's color.
 *
 * @module
 */
import { type BoxPart, partBounds } from "./box-model";

/** An axis of the box: across (x), up (y) or from back to front (z). */
export type Axis = "x" | "y" | "z";

/** A face cuts across the grain once the grain leaves it at more than this (the cosine; about 25°). */
const ACROSS_GRAIN = 0.42;

/**
 * Which way the grain runs in a wooden part: as given, or up a standing board
 * and from back to front on a lying one (its thinnest side is its height).
 *
 * @param part - the part
 * @returns the axis along the grain
 */
export function grainAxis(part: BoxPart): Axis {
  if (part.grain) return part.grain;
  const { min, max } = partBounds(part);
  const height = max.y - min.y;
  const lying = height <= max.x - min.x && height <= max.z - min.z;
  return lying ? "z" : "y";
}

/**
 * Tells whether a face cuts across the grain (an end, or a slanted cut), so
 * no grain shows on it.
 *
 * @param normal - the face's normal (unit length)
 * @param normal.x - across
 * @param normal.y - up
 * @param normal.z - from back to front
 * @param axis - the axis along the grain
 * @returns true if the grain leaves the face
 */
export function cutAcrossGrain(normal: { x: number; y: number; z: number }, axis: Axis): boolean {
  return Math.abs(normal[axis]) > ACROSS_GRAIN;
}

/** A face points down (the underside) once its normal is lower than this (the cosine; 60° from straight down). */
const POINTS_DOWN = -0.5;

/**
 * Tells whether a face of the varnished lid has the boat varnish on it: the
 * top and the four edges are, the underside is not.
 *
 * @param normal - the face's normal (unit length), as the lid lies shut
 * @param normal.x - across
 * @param normal.y - up
 * @param normal.z - from back to front
 * @returns true if varnished
 */
export function varnished(normal: { x: number; y: number; z: number }): boolean {
  return normal.y > POINTS_DOWN;
}
