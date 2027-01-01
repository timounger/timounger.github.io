/**
 * Simple shapes set up outside the festival tent any way round: upright boards,
 * bars and pictures between two points on the ground.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, PictureClip, Vec3 } from "./box-model";

/** A point on the ground: across the tent (x) and along it (z). */
export interface Spot {
  /** Across. */
  x: number;
  /** Along. */
  z: number;
}

/** Where parts that lie at their place already are set. */
export const ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/** The segments of the many thin tubes: straight, few faces round. */
export const THIN = { along: 1, round: 5 };

/**
 * An upright board or a beam standing between two points on the ground, any
 * way round.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param ends - its two ends
 * @param from - its lower edge
 * @param h - how high it is
 * @param t - how thick it is
 * @returns the part
 */
export function beam(
  name: string,
  material: BoxMaterial,
  ends: [Spot, Spot],
  from: number,
  h: number,
  t: number,
): BoxPart {
  const [a, b] = ends;
  const l = Math.hypot(b.x - a.x, b.z - a.z);
  const out = { x: (-(b.z - a.z) / l) * (t / 2), z: ((b.x - a.x) / l) * (t / 2) };
  return {
    kind: "flat",
    name,
    material,
    thickness: h,
    outline: [
      { x: a.x + out.x, z: a.z + out.z },
      { x: b.x + out.x, z: b.z + out.z },
      { x: b.x - out.x, z: b.z - out.z },
      { x: a.x - out.x, z: a.z - out.z },
    ],
    position: { x: 0, y: from + h / 2, z: 0 },
  };
}

/**
 * A straight thin bar between two points.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param from - where it begins
 * @param to - where it ends
 * @param radius - how thick it is
 * @returns the part
 */
export function bar(name: string, material: BoxMaterial, from: Vec3, to: Vec3, radius: number): BoxPart {
  return { kind: "tube", name, material, radius, points: [from, to], position: ORIGIN, segments: THIN };
}

/**
 * A point between two others.
 *
 * @param a - the one
 * @param b - the other
 * @param share - how far on the way to the other
 * @returns the point
 */
export function between(a: Spot, b: Spot, share: number): Spot {
  return { x: a.x + (b.x - a.x) * share, z: a.z + (b.z - a.z) * share };
}

/**
 * An upright picture between two points on the ground, seen the right way
 * round with its first end on the left.
 *
 * @param name - its name
 * @param material - what is on it
 * @param ends - its left and its right end
 * @param from - its lower edge
 * @param h - how high it is
 * @param clip - which part of the picture it shows (all of it when left out)
 * @returns the part
 */
export function picture(
  name: string,
  material: BoxMaterial,
  ends: [Spot, Spot],
  from: number,
  h: number,
  clip?: PictureClip,
): BoxPart {
  const [left, right] = ends;
  return {
    kind: "quad",
    name,
    material,
    picture: true,
    clip,
    points: [
      { ...left, y: from },
      { ...right, y: from },
      { ...right, y: from + h },
      { ...left, y: from + h },
    ],
    position: ORIGIN,
  };
}

/**
 * Which part of a picture with several signs on it one of them is.
 *
 * @param size - how big the picture is (pixels)
 * @param size.w - across
 * @param size.h - down
 * @param sign - the sign's place on it
 * @param sign.x - its left edge
 * @param sign.y - its upper edge
 * @param sign.w - how wide it is
 * @param sign.h - how high it is
 * @returns the part shown
 */
export function sheetClip(
  size: { w: number; h: number },
  { x, y, w, h }: { x: number; y: number; w: number; h: number },
): PictureClip {
  return { left: x / size.w, right: (x + w) / size.w, bottom: 1 - (y + h) / size.h, top: 1 - y / size.h };
}

/**
 * The face of a manhole cover, lying flat.
 *
 * @param name - its name
 * @param at - its middle
 * @param r - its radius
 * @param y - how high it lies
 * @returns the part
 */
export function coverFace(name: string, at: Spot, r: number, y: number): BoxPart {
  return {
    kind: "quad",
    name,
    material: "manholeCover",
    picture: true,
    points: [
      { x: -r, y: 0, z: r },
      { x: r, y: 0, z: r },
      { x: r, y: 0, z: -r },
      { x: -r, y: 0, z: -r },
    ],
    position: { ...at, y },
  };
}
