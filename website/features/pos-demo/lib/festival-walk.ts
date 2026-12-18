/**
 * Walking through the festival tent on foot: what is solid there (every part
 * of the scene as the box round it), where someone can stand and how they
 * move: round tables, benches and walls, up and down steps (the stage's
 * stairs), not over anything higher.
 *
 * @module
 */
import { partBounds, type Bounds, type BoxPart, type Vec3 } from "./box-model";
import { carBounds, FESTIVAL_CARS } from "./festival-cars";
import { FESTIVAL_PEOPLE_REPEATS } from "./festival-people";
import {
  FESTIVAL_FLOOR,
  FESTIVAL_HOME,
  FESTIVAL_OUTSIDE_PARTS,
  FESTIVAL_PARTS,
  FESTIVAL_PLAY,
  FESTIVAL_REPEATS,
  type Placement,
} from "./festival-scene";

/**
 * Someone walking through the tent: `radius` round and `height` high, the
 * eyes `eye` above the feet; they step up or down `step` at most, onto things
 * at least `tread` wide and deep; they walk `speed` a second (running: `run`),
 * turning `turn` (radians a second) with the keys; a move is tried every
 * `stride`. What begins `clear` above the tent's floor or higher is over
 * their head. The solid things are sorted into squares `cell` wide.
 */
export const WALKER = {
  radius: 20,
  height: 175,
  eye: 165,
  step: 30,
  tread: 25,
  speed: 600,
  run: 3000,
  turn: 1.8,
  stride: 10,
  clear: 185,
  cell: 100,
};

/** A place on the floor plan. */
interface Spot {
  /** Across the tent. */
  x: number;
  /** Along the tent. */
  z: number;
}

/** Where someone can stand and how they move among solid things. */
export interface WalkWorld {
  /**
   * The ground someone stands on at a place, coming from a height.
   *
   * @param x - the place (across)
   * @param z - the place (along)
   * @param feet - how high their feet are now
   * @returns the ground's height there, or null where they cannot stand
   */
  stand: (x: number, z: number, feet: number) => number | null;
  /**
   * Moves someone as far as they get: sliding along what is in the way.
   *
   * @param from - where their feet are
   * @param by - how far they want to go
   * @returns where their feet are then
   */
  move: (from: Vec3, by: Spot) => Vec3;
}

/**
 * The boxes round a part's solid pieces: a tube stretch by stretch (a rail
 * running up a slope is not a wall), every other part as a whole.
 *
 * @param part - the part
 * @returns the boxes
 */
function solidsOf(part: BoxPart): Bounds[] {
  let solids = [partBounds(part)];
  if (part.kind === "tube" && part.points.length > 1) {
    const r = Math.max(part.radius, ...(part.radii ?? []));
    const { x, y, z } = part.position;
    solids = part.points.slice(1).map((end, k) => {
      const start = part.points[k];
      return {
        min: {
          x: x + Math.min(start.x, end.x) - r,
          y: y + Math.min(start.y, end.y) - r,
          z: z + Math.min(start.z, end.z) - r,
        },
        max: {
          x: x + Math.max(start.x, end.x) + r,
          y: y + Math.max(start.y, end.y) + r,
          z: z + Math.max(start.z, end.z) + r,
        },
      };
    });
  }
  return solids;
}

/**
 * A box of a repeat's part where one of its copies stands: turned round the
 * upright axis and moved there.
 *
 * @param b - the box round the origin
 * @param at - where the copy stands
 * @returns the box round the turned one
 */
function placed(b: Bounds, at: Placement): Bounds {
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
}

/**
 * Everything solid in and round the festival tent, as boxes: the scene's
 * parts, the copies of what is set up many times, the senior citizens' home
 * and the wobble bridge standing aslant, the parked cars, the people sitting
 * and standing (not those walking about); without what is over a walker's head.
 *
 * @returns the boxes
 */
export function festivalSolids(): Bounds[] {
  const single = [...FESTIVAL_PARTS, ...FESTIVAL_OUTSIDE_PARTS].flatMap(solidsOf);
  const copies = [...FESTIVAL_REPEATS, ...FESTIVAL_PEOPLE_REPEATS].flatMap((repeat) => {
    const own = repeat.parts.flatMap(solidsOf);
    return repeat.at.flatMap((at) => own.map((b) => placed(b, at)));
  });
  const home = [FESTIVAL_HOME, FESTIVAL_PLAY].flatMap((turned) =>
    turned.parts.flatMap(solidsOf).map((b) => placed(b, turned.at)),
  );
  return [...single, ...copies, ...home, ...FESTIVAL_CARS.map(carBounds)].filter(
    (b) => b.min.y < FESTIVAL_FLOOR + WALKER.clear,
  );
}

/**
 * Where someone can stand and how they move among solid things (see
 * {@link WALKER}).
 *
 * @param solids - the solid things, as boxes
 * @returns the world to walk in
 */
export function walkWorld(solids: readonly Bounds[]): WalkWorld {
  const { radius, height, step, tread, cell, stride } = WALKER;
  const squares = new Map<string, Bounds[]>();
  const square = (v: number): number => Math.floor(v / cell);
  for (const solid of solids) {
    for (let i = square(solid.min.x); i <= square(solid.max.x); i++) {
      for (let j = square(solid.min.z); j <= square(solid.max.z); j++) {
        const key = `${i}:${j}`;
        const known = squares.get(key);
        if (known) known.push(solid);
        else squares.set(key, [solid]);
      }
    }
  }
  const around = (x: number, z: number): Bounds[] => {
    const found: Bounds[] = [];
    for (let i = square(x - radius); i <= square(x + radius); i++) {
      for (let j = square(z - radius); j <= square(z + radius); j++) found.push(...(squares.get(`${i}:${j}`) ?? []));
    }
    return found;
  };
  const stand = (x: number, z: number, feet: number): number | null => {
    const near = around(x, z);
    // the ground: the highest thing under the feet they can step onto (wide enough to stand on)
    const grounds = near
      .filter(
        (s) =>
          x >= s.min.x &&
          x <= s.max.x &&
          z >= s.min.z &&
          z <= s.max.z &&
          s.max.y <= feet + step &&
          Math.min(s.max.x - s.min.x, s.max.z - s.min.z) >= tread,
      )
      .map((s) => s.max.y);
    const ground = grounds.length > 0 ? Math.max(...grounds) : null;
    // in the way: what stands higher than a step within their body's reach
    const blocked =
      ground === null ||
      near.some(
        (s) =>
          s.max.y > ground + step &&
          s.min.y < ground + height &&
          Math.hypot(Math.max(s.min.x - x, 0, x - s.max.x), Math.max(s.min.z - z, 0, z - s.max.z)) < radius,
      );
    return blocked ? null : ground;
  };
  const move = (from: Vec3, by: Spot): Vec3 => {
    const strides = Math.max(1, Math.ceil(Math.hypot(by.x, by.z) / stride));
    const dx = by.x / strides;
    const dz = by.z / strides;
    let at = from;
    for (let i = 0; i < strides; i++) {
      // straight on, or sliding along what is in the way: only across, only along
      const tries: Spot[] = [
        { x: at.x + dx, z: at.z + dz },
        { x: at.x + dx, z: at.z },
        { x: at.x, z: at.z + dz },
      ];
      const feet = at.y;
      const next = tries
        .map((t): Vec3 | null => {
          const ground = stand(t.x, t.z, feet);
          return ground === null ? null : { x: t.x, y: ground, z: t.z };
        })
        .find((t) => t !== null);
      if (next) at = next;
    }
    return at;
  };
  return { stand, move };
}

/** The festival tent to walk in, built once it is asked for. */
let festivalWorld: WalkWorld | null = null;

/**
 * The festival tent to walk in (built the first time, then kept).
 *
 * @returns the world to walk in
 */
export function festivalWalkWorld(): WalkWorld {
  festivalWorld ??= walkWorld(festivalSolids());
  return festivalWorld;
}
