/**
 * Helpers for the festival tent's tests: finding its parts and repeats and
 * the bounds of their copies.
 *
 * @module
 */
import { modelBounds, type BoxPart, type Bounds } from "./box-model";
import { FESTIVAL_PARTS, FESTIVAL_REPEATS, type FestivalRepeat } from "./festival-scene";

/**
 * A part of the scene by name.
 *
 * @param name - the part's name
 * @param parts - where to look (the scene's parts by default)
 * @returns the part
 */
export function part(name: string, parts: readonly BoxPart[] = FESTIVAL_PARTS): BoxPart {
  const found = parts.find((p) => p.name === name);
  if (!found) throw new Error(`missing part ${name}`);
  return found;
}

/**
 * Parts set up many times by name (their parts and where each copy stands).
 *
 * @param name - the repeat's name
 * @param repeats - where to look (the scene's repeats by default)
 * @returns the repeat
 */
export function repeat(name: string, repeats: readonly FestivalRepeat[] = FESTIVAL_REPEATS): FestivalRepeat {
  const found = repeats.find((r) => r.name === name);
  if (!found) throw new Error(`missing repeat ${name}`);
  return found;
}

/**
 * Bounds of every copy of a repeat, each turned and moved to where it stands.
 *
 * @param name - the repeat's name
 * @param repeats - where to look (the scene's repeats by default)
 * @returns the bounds of each copy
 */
export function copies(name: string, repeats: readonly FestivalRepeat[] = FESTIVAL_REPEATS): Bounds[] {
  const r = repeat(name, repeats);
  const b = modelBounds(r.parts);
  return r.at.map((at) => {
    // turned round the upright axis: x' = x cos + z sin, z' = -x sin + z cos
    const turn = at.turn ?? 0;
    const corners = [b.min.x, b.max.x].flatMap((x) =>
      [b.min.z, b.max.z].map((z) => ({
        x: x * Math.cos(turn) + z * Math.sin(turn),
        z: -x * Math.sin(turn) + z * Math.cos(turn),
      })),
    );
    const xs = corners.map((c) => c.x + at.x);
    const zs = corners.map((c) => c.z + at.z);
    return {
      min: { x: Math.min(...xs), y: b.min.y + at.y, z: Math.min(...zs) },
      max: { x: Math.max(...xs), y: b.max.y + at.y, z: Math.max(...zs) },
    };
  });
}

/**
 * Whether two boxes overlap (seen from above).
 *
 * @param a - one box
 * @param b - the other
 * @returns true if they overlap
 */
export function overlap(a: Bounds, b: Bounds): boolean {
  // things that only touch (tables joined end to end) do not overlap
  const touch = 0.01;
  return (
    a.min.x < b.max.x - touch && b.min.x < a.max.x - touch && a.min.z < b.max.z - touch && b.min.z < a.max.z - touch
  );
}

/**
 * Bounds of the parts whose names start with a prefix.
 *
 * @param prefix - the start of their names
 * @returns their bounds
 */
export function group(prefix: string): Bounds {
  const parts = FESTIVAL_PARTS.filter((p) => p.name.startsWith(prefix));
  if (parts.length === 0) throw new Error(`no parts ${prefix}`);
  return modelBounds(parts);
}
