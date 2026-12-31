/**
 * Finds the wheels in a car's model, whose files hold them in one mesh with
 * the windows and the lights: what hangs together and reaches down to the
 * ground is a wheel. So a driving car's wheels can be turned apart.
 *
 * @module
 */

/** Numbers of a place or a triangle. */
const THREE_EACH = 3;

/** How far (m) above the car's lowest point a wheel's lowest one may be. */
const ON_GROUND = 0.01;

/** Points this close (m) are the same: parts per metre. */
const SAME = 1000;

/** An axle: its two wheels. */
export interface Axle {
  /** Its wheels' triangles (their corners' numbers). */
  index: number[];
  /** How high its middle is. */
  y: number;
  /** Where along the car it is. */
  z: number;
  /** Its wheels' radius. */
  r: number;
}

/**
 * Splits a mesh into its wheels, axle by axle, and the rest.
 *
 * @param places - the points' places (x, y, z one after the other), the car's front along +z
 * @param index - the triangles' corners
 * @returns the front axle, the rear one, and the triangles of all the rest
 */
export function splitWheels(places: ArrayLike<number>, index: ArrayLike<number>): { axles: Axle[]; rest: number[] } {
  const count = places.length / THREE_EACH;
  const parent = Array.from({ length: count }, (_, i) => i);
  const root = (i: number): number => {
    let at = i;
    while (parent[at] !== at) {
      parent[at] = parent[parent[at]];
      at = parent[at];
    }
    return at;
  };
  // points at the same place belong together (a sharp edge has its points twice), and a triangle's corners do
  const known = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const key = [0, 1, 2].map((axis) => Math.round(places[i * THREE_EACH + axis] * SAME)).join(" ");
    const same = known.get(key);
    if (same === undefined) known.set(key, i);
    else parent[root(i)] = root(same);
  }
  for (let i = 0; i < index.length; i += THREE_EACH) {
    parent[root(index[i + 1])] = root(index[i]);
    parent[root(index[i + 2])] = root(index[i]);
  }
  const pieces = new Map<number, { low: number; high: number; from: number; to: number }>();
  for (let i = 0; i < count; i++) {
    const [y, z] = [places[i * THREE_EACH + 1], places[i * THREE_EACH + 2]];
    const piece = pieces.get(root(i)) ?? { low: y, high: y, from: z, to: z };
    pieces.set(root(i), {
      low: Math.min(piece.low, y),
      high: Math.max(piece.high, y),
      from: Math.min(piece.from, z),
      to: Math.max(piece.to, z),
    });
  }
  const ground = Math.min(...[...pieces.values()].map((piece) => piece.low));
  const axles: Axle[] = [];
  const axleOf = new Map<number, Axle>();
  for (const [at, { low, high, from, to }] of pieces) {
    if (low < ground + ON_GROUND) {
      const [z, r] = [(from + to) / 2, (high - low) / 2];
      const other = axles.find((axle) => Math.abs(axle.z - z) < axle.r);
      const axle = other ?? { index: [], y: (low + high) / 2, z, r };
      if (!other) axles.push(axle);
      axleOf.set(at, axle);
    }
  }
  const rest: number[] = [];
  for (let i = 0; i < index.length; i += THREE_EACH) {
    (axleOf.get(root(index[i]))?.index ?? rest).push(index[i], index[i + 1], index[i + 2]);
  }
  return { axles: axles.sort((a, b) => b.z - a.z), rest };
}
