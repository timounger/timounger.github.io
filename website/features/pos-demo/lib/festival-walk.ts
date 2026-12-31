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
import { FESTIVAL_FAIR_PARTS } from "./festival-fair";
import { FESTIVAL_FENCE_PARTS } from "./festival-fences";
import { FESTIVAL_GROUNDS_PARTS } from "./festival-grounds";
import { FESTIVAL_PEOPLE_REPEATS } from "./festival-people";
import {
  FESTIVAL_FLOOR,
  FESTIVAL_GROUND,
  FESTIVAL_GROUNDS_SPOTS,
  FESTIVAL_OUTSIDE_PARTS,
  FESTIVAL_PARTS,
  FESTIVAL_REPEATS,
} from "./festival-scene";
import { HOME_GROUND_FROM, homeRiseAt } from "./festival-home-ground";
import { FESTIVAL_TURNED_SOLIDS, placed, turnedBounds } from "./festival-turned";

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

/** How far (cm) a long level thing standing aslant reaches in one box at most, both across and along. */
const PIECE = 40;

/**
 * The boxes round a straight stretch between two points, piece by piece where
 * it runs aslant (a fence is no block as wide as it is long); one that rises
 * is a single box, no stairs.
 *
 * @param from - where it begins
 * @param to - where it ends
 * @param r - how far it reaches out all round
 * @param rise - how much higher than its points it reaches
 * @returns the boxes
 */
function stretch(from: Vec3, to: Vec3, r: number, rise: number): Bounds[] {
  const aslant = Math.min(Math.abs(to.x - from.x), Math.abs(to.z - from.z));
  const count = from.y === to.y ? Math.max(1, Math.ceil(aslant / PIECE)) : 1;
  const at = (k: number): Vec3 => ({
    x: from.x + ((to.x - from.x) * k) / count,
    y: from.y + ((to.y - from.y) * k) / count,
    z: from.z + ((to.z - from.z) * k) / count,
  });
  return Array.from({ length: count }, (_, k) => {
    const [a, b] = [at(k), at(k + 1)];
    return {
      min: { x: Math.min(a.x, b.x) - r, y: Math.min(a.y, b.y) - r, z: Math.min(a.z, b.z) - r },
      max: { x: Math.max(a.x, b.x) + r, y: Math.max(a.y, b.y) + r + rise, z: Math.max(a.z, b.z) + r },
    };
  });
}

/** A ramp's even slope: walked up, not a block as high as its upper end. */
const RAMP = /-ramp$/;

/**
 * How many low boxes a ramp's slope is followed by, up it and across it (one
 * box round its whole width reaches too far aslant).
 */
const RAMP_PIECES = { up: 24, across: 5 };

/**
 * An even slope as boxes, each a little higher than the one before.
 *
 * @param corners - its lower edge's corners, then those of its upper edge, in turn round it
 * @returns the boxes
 */
function slope(corners: readonly Vec3[]): Bounds[] {
  const [left, right, upperRight, upperLeft] = corners;
  const on = (a: Vec3, b: Vec3, share: number): Vec3 => ({
    x: a.x + (b.x - a.x) * share,
    y: a.y + (b.y - a.y) * share,
    z: a.z + (b.z - a.z) * share,
  });
  const { up, across } = RAMP_PIECES;
  const spot = (i: number, j: number): Vec3 =>
    on(on(left, upperLeft, i / up), on(right, upperRight, i / up), j / across);
  return Array.from({ length: up * across }, (_, n) => {
    const [i, j] = [Math.floor(n / across), n % across];
    const ends = [spot(i, j), spot(i, j + 1), spot(i + 1, j), spot(i + 1, j + 1)];
    const [xs, zs] = [ends.map((p) => p.x), ends.map((p) => p.z)];
    return {
      min: { x: Math.min(...xs), y: left.y, z: Math.min(...zs) },
      max: { x: Math.max(...xs), y: (ends[0].y + ends[2].y) / 2, z: Math.max(...zs) },
    };
  });
}

/** A wall is no thicker (cm) than this. */
const WALL = 60;

/** A wall stands aslant where the box round it is this many times as thick as itself. */
const ASLANT_WALL = 1.5;

/** How many corners a straight wall has on the ground. */
const CORNERS = 4;

/**
 * The boxes along a long thin wall, a hedge or a board standing upright (see
 * `beam`), piece by piece: one box round a wall aslant would be as wide as it
 * is long.
 *
 * @param outline - its corners on the ground: one long side, then the other one back
 * @param whole - the box round all of it
 * @returns the boxes, or null where it is no such wall
 */
function wallPieces(outline: readonly Vec3[], whole: Bounds): Bounds[] | null {
  const [a, b, c, d] = outline;
  const middle = (p: Vec3, q: Vec3): Vec3 => ({ x: (p.x + q.x) / 2, y: p.y, z: (p.z + q.z) / 2 });
  const t = outline.length === CORNERS ? Math.hypot(d.x - a.x, d.z - a.z) : Infinity;
  const narrow = Math.min(whole.max.x - whole.min.x, whole.max.z - whole.min.z);
  // (one standing straight fills the box round it already)
  const isWall = t <= WALL && narrow > t * ASLANT_WALL && whole.max.y - whole.min.y > WALKER.step;
  return isWall
    ? stretch(middle(a, d), middle(b, c), t / 2, 0).map((box) => ({
        min: { ...box.min, y: whole.min.y },
        max: { ...box.max, y: whole.max.y },
      }))
    : null;
}

/**
 * The boxes round a part's solid pieces: a tube stretch by stretch (a rail
 * running up a slope is not a wall), a ramp as its slope, a thin wall aslant
 * piece by piece, an upright picture (a banner, a fence's wire) along its lower
 * edge, every other part as a whole.
 *
 * @param part - the part
 * @returns the boxes
 */
function solidsOf(part: BoxPart): Bounds[] {
  let solids = [partBounds(part)];
  const moved = (p: Vec3): Vec3 => ({
    x: p.x + part.position.x,
    y: p.y + part.position.y,
    z: p.z + part.position.z,
  });
  if (part.kind === "tube" && part.points.length > 1) {
    const r = Math.max(part.radius, ...(part.radii ?? []));
    solids = part.points.slice(1).flatMap((end, k) => stretch(moved(part.points[k]), moved(end), r, 0));
  } else if (part.kind === "flat") {
    solids =
      wallPieces(
        part.outline.map((p) => moved({ x: p.x, y: 0, z: p.z })),
        solids[0],
      ) ?? solids;
  } else if (part.kind === "quad" && RAMP.test(part.name)) {
    solids = slope(part.points.map(moved));
  } else if (part.kind === "quad" && part.picture) {
    const [left, right, , upper] = part.points;
    solids = stretch(moved(left), moved(right), 0, upper.y - left.y);
  }
  return solids;
}

/**
 * The embankment's parts and the ground before the home: walked on as high as
 * the ground is there (see `embankmentSolids`), not on the boxes round its
 * aslant paving (nor on those round the forecourt's); nor does anyone stand on its plants.
 */
const EMBANKMENT = /^outside-(embankment|home-|forecourt-(stripe-)?\d+$)/;

/** How long (cm) the pieces along the tent are in which the ground before the home is followed. */
const SLOPE_PIECE = 50;

/** The slope as low steps this wide (cm) at least: wide enough to stand on, each lower than a step. */
const SLOPE_STEP = 28;

/** Ground no more than this (cm) higher or lower is level. */
const LEVEL = 0.01;

/**
 * The embankment as boxes: its slope as a flight of low steps, behind that the
 * higher ground, running down to the street; before the home, piece by piece along the tent, the ramp, the
 * beds, the stairs and the walk as high as they are there.
 *
 * @returns the boxes
 */
function embankmentSolids(): Bounds[] {
  const { bank, ground: low } = FESTIVAL_GROUNDS_SPOTS;
  const { min, max } = FESTIVAL_GROUND;
  const count = Math.ceil((max.x - bank.foot) / SLOPE_STEP);
  const slice = (from: number, to: number): Bounds[] => {
    const boxes: Bounds[] = [];
    for (let i = 0; i < count; i++) {
      const left = bank.foot + i * SLOPE_STEP;
      const up = low + homeRiseAt(left + SLOPE_STEP / 2, (from + to) / 2, bank);
      const last = boxes.at(-1);
      // (what is level is one box)
      if (last && Math.abs(last.max.y - up) < LEVEL) last.max.x = left + SLOPE_STEP;
      else boxes.push({ min: { x: left, y: low, z: from }, max: { x: left + SLOPE_STEP, y: up, z: to } });
    }
    return boxes.filter((b) => b.max.y > low + LEVEL);
  };
  const pieces = Math.ceil((HOME_GROUND_FROM - min.z) / SLOPE_PIECE);
  const { foot, edge } = bank.street;
  const down = Math.ceil((foot - edge) / SLOPE_PIECE);
  return [
    ...slice(HOME_GROUND_FROM, edge),
    ...Array.from({ length: down }, (_, i) =>
      slice(edge + i * SLOPE_PIECE, Math.min(edge + (i + 1) * SLOPE_PIECE, foot)),
    ).flat(),
    ...Array.from({ length: pieces }, (_, i) =>
      slice(HOME_GROUND_FROM - (i + 1) * SLOPE_PIECE, HOME_GROUND_FROM - i * SLOPE_PIECE),
    ).flat(),
  ];
}

/**
 * Everything solid in and round the festival tent, as boxes: the scene's
 * parts, the copies of what is set up many times, the houses and trailers
 * standing aslant, the parked cars, the people sitting
 * and standing (not those walking about); without what is over a walker's head.
 *
 * @returns the boxes
 */
export function festivalSolids(): Bounds[] {
  const single = [
    ...FESTIVAL_PARTS,
    ...FESTIVAL_OUTSIDE_PARTS,
    ...FESTIVAL_FAIR_PARTS,
    ...FESTIVAL_FENCE_PARTS,
    ...FESTIVAL_GROUNDS_PARTS,
  ]
    .filter((part) => !EMBANKMENT.test(part.name))
    .flatMap(solidsOf);
  const copies = [...FESTIVAL_REPEATS, ...FESTIVAL_PEOPLE_REPEATS].flatMap((repeat) => {
    const own = repeat.parts.flatMap(solidsOf);
    return repeat.at.flatMap((at) => own.map((b) => placed(b, at)));
  });
  const turned = FESTIVAL_TURNED_SOLIDS.flatMap((group) => turnedBounds(group, solidsOf));
  return [...single, ...embankmentSolids(), ...copies, ...turned, ...FESTIVAL_CARS.map(carBounds)].filter(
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
