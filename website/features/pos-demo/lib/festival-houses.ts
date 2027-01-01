/**
 * What the houses round the festival tent are built of: solids given by their
 * edges, walls and slabs of any outline, windows in a wall, houses under a
 * saddle roof. Each in the frame of its own house, all heights from the ground.
 *
 * @module
 */
import type { BoxMaterial, BoxPart } from "./box-model";
import { FESTIVAL_GROUNDS_SPOTS, type Placement } from "./festival-scene";
import type { Spot } from "./festival-shapes";

const { ground: GROUND } = FESTIVAL_GROUNDS_SPOTS;

/** From where to where something reaches. */
export interface Reach {
  /** Its lower end. */
  from: number;
  /** Its upper end. */
  to: number;
}

/** A wall something is fixed on: the wall across (`z`) or along (`x`) the frame at a place, looking this `way`. */
export interface Wall {
  /** The axis it looks along. */
  axis: "x" | "z";
  /** Where on this axis it stands. */
  at: number;
  /** Which way along the axis it looks. */
  way: -1 | 1;
}

/** Windows all alike: their size, how many panes side by side, how high the row of small panes at the bottom is. */
export interface WindowLook {
  /** Width. */
  w: number;
  /** Height. */
  h: number;
  /** How many panes side by side. */
  columns: number;
  /** Height of a row of small panes at the bottom (none when left out). */
  low?: number;
  /** What its panes look like (light ones when left out). */
  glass?: BoxMaterial;
}

/** A house under a saddle roof, its ridge along z. */
export interface SaddleHouse {
  /** From where to where across. */
  across: Reach;
  /** From where to where along the ridge. */
  along: Reach;
  /** Height of the eaves. */
  eaves: number;
  /** Height of the ridge. */
  ridge: number;
  /** What its walls look like. */
  walls: BoxMaterial;
}

/** How far a window stands out of its wall, its frame's width, how far the panes stand out of the frame. */
const WINDOW = { t: 4, frame: 7, pane: 2 };

/** A saddle roof: how far it reaches out over the walls, how thick it is. */
const ROOF = { out: 45, t: 16 };

/** How far apart the points are at which ground follows a bent line. */
const BEND_STEP = 200;

/** How often a point is moved nearer to a line until it lies on it. */
const NEARER = 12;

/**
 * A solid given by its edges.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param across - from where to where across
 * @param up - from where to where up from the ground
 * @param along - from where to where along
 * @returns the part
 */
export function solid(name: string, material: BoxMaterial, across: Reach, up: Reach, along: Reach): BoxPart {
  return {
    name,
    material,
    size: { w: across.to - across.from, h: up.to - up.from, d: along.to - along.from },
    position: {
      x: (across.from + across.to) / 2,
      y: GROUND + (up.from + up.to) / 2,
      z: (along.from + along.to) / 2,
    },
  };
}

/**
 * A wall or a slab of any outline.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param outline - its corners seen from above
 * @param up - from where to where up from the ground
 * @returns the part
 */
export function slab(name: string, material: BoxMaterial, outline: readonly Spot[], up: Reach): BoxPart {
  return {
    kind: "flat",
    name,
    material,
    thickness: up.to - up.from,
    outline: [...outline],
    position: { x: 0, y: GROUND + (up.from + up.to) / 2, z: 0 },
  };
}

/**
 * A plate fixed on a wall.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param wall - the wall
 * @param side - from where to where along the wall
 * @param up - from where to where up from the ground
 * @param out - from where to where out of the wall
 * @returns the part
 */
export function onWall(
  name: string,
  material: BoxMaterial,
  wall: Wall,
  side: Reach,
  up: Reach,
  out: Reach = { from: 0, to: WINDOW.t },
): BoxPart {
  const ends = [wall.at + wall.way * out.from, wall.at + wall.way * out.to];
  const deep = { from: Math.min(...ends), to: Math.max(...ends) };
  return wall.axis === "x" ? solid(name, material, deep, up, side) : solid(name, material, side, up, deep);
}

/**
 * The two ends of a balcony's railing, from the wall out to its front.
 *
 * @param name - the start of their names
 * @param material - what they are made of
 * @param wall - the wall the balcony is on
 * @param side - from where to where the balcony reaches along the wall
 * @param up - from where to where they reach up from the ground
 * @param out - how far out the railing's front begins
 * @param t - how thick they are
 * @returns the parts
 */
export function balconyEnds(
  name: string,
  material: BoxMaterial,
  wall: Wall,
  side: Reach,
  up: Reach,
  out: number,
  t: number,
): BoxPart[] {
  return [
    { from: side.from, to: side.from + t },
    { from: side.to - t, to: side.to },
  ].map((end, k) => onWall(`${name}-${k + 1}`, material, wall, end, up, { from: 0, to: out }));
}

/**
 * A window with its white frame, its panes side by side.
 *
 * @param name - the start of its parts' names
 * @param wall - the wall it is in
 * @param at - the middle of its lower edge: where along the wall, how high up
 * @param at.side - where along the wall
 * @param at.up - how high up from the ground
 * @param look - what it is like
 * @returns its parts, the frame first
 */
export function windowIn(name: string, wall: Wall, at: { side: number; up: number }, look: WindowLook): BoxPart[] {
  const { w, h, columns, low = 0, glass = "tentWindow" } = look;
  const { t, frame, pane } = WINDOW;
  const from = at.side - w / 2;
  const every = w / columns;
  const out = { from: t, to: t + pane };
  return [
    onWall(name, "sumupWhite", wall, { from, to: from + w }, { from: at.up, to: at.up + h }),
    ...Array.from({ length: columns }, (_, k): BoxPart[] => {
      const side = { from: from + k * every + frame / 2, to: from + (k + 1) * every - frame / 2 };
      const upper = { from: at.up + low + frame / 2, to: at.up + h - frame / 2 };
      const lower = { from: at.up + frame / 2, to: at.up + low - frame / 2 };
      return [
        onWall(`${name}-pane-${k + 1}`, glass, wall, side, upper, out),
        ...(low > 0 ? [onWall(`${name}-low-${k + 1}`, glass, wall, side, lower, out)] : []),
      ];
    }).flat(),
  ];
}

/**
 * A house under a saddle roof of red tiles: its walls with both gables, the
 * roof over them.
 *
 * @param name - the start of its parts' names
 * @param house - the house
 * @returns its parts
 */
export function saddleHouse(name: string, house: SaddleHouse): BoxPart[] {
  const { across, along, eaves, ridge, walls } = house;
  const half = (across.to - across.from) / 2;
  const rise = ridge - eaves;
  // how far the roof comes down over the walls' tops where it reaches out over them
  const edge = { x: half + ROOF.out, y: eaves - (rise * ROOF.out) / half };
  const l = along.to - along.from;
  const position = { x: across.from + half, y: GROUND, z: (along.from + along.to) / 2 };
  return [
    {
      kind: "section",
      name: `${name}-walls`,
      material: walls,
      thickness: l,
      outline: [
        { x: -half, y: 0 },
        { x: half, y: 0 },
        { x: half, y: eaves },
        { x: 0, y: ridge },
        { x: -half, y: eaves },
      ],
      position,
    },
    {
      kind: "section",
      name: `${name}-roof`,
      material: "roofTiles",
      thickness: l + 2 * ROOF.out,
      outline: [
        { x: -edge.x, y: edge.y },
        { x: 0, y: ridge },
        { x: edge.x, y: edge.y },
        { x: edge.x, y: edge.y + ROOF.t },
        { x: 0, y: ridge + ROOF.t },
        { x: -edge.x, y: edge.y + ROOF.t },
      ],
      position,
    },
  ];
}

/**
 * Where a place in a frame lies in the scene.
 *
 * @param frame - where the frame lies and how it is turned
 * @param spot - the place in it
 * @returns the place in the scene
 */
export function outOf(frame: Placement, spot: Spot): Spot {
  const turn = frame.turn ?? 0;
  return {
    x: frame.x + spot.x * Math.cos(turn) + spot.z * Math.sin(turn),
    z: frame.z - spot.x * Math.sin(turn) + spot.z * Math.cos(turn),
  };
}

/**
 * Where a place in the scene lies in a frame.
 *
 * @param frame - where the frame lies and how it is turned
 * @param spot - the place in the scene
 * @returns the place in the frame
 */
export function into(frame: Placement, spot: Spot): Spot {
  const turn = frame.turn ?? 0;
  const [dx, dz] = [spot.x - frame.x, spot.z - frame.z];
  return { x: dx * Math.cos(turn) - dz * Math.sin(turn), z: dx * Math.sin(turn) + dz * Math.cos(turn) };
}

/**
 * Where a line running across the scene (a pavement's edge) meets a line along
 * a frame.
 *
 * @param frame - where the frame lies and how it is turned
 * @param line - the line: how far along the scene it runs at each place across
 * @param x - where across the frame
 * @returns the place in the frame
 */
export function meets(frame: Placement, line: (x: number) => number, x: number): Spot {
  let z = 0;
  for (let k = 0; k < NEARER; k++) {
    const at = outOf(frame, { x, z });
    z += line(at.x) - at.z;
  }
  return { x, z };
}

/**
 * The points along a line running across the scene (a pavement's edge), from
 * one place across a frame to another.
 *
 * @param frame - where the frame lies and how it is turned
 * @param line - the line: how far along the scene it runs at each place across
 * @param from - from where across the frame
 * @param to - to where across the frame
 * @returns the points in the frame
 */
export function followed(frame: Placement, line: (x: number) => number, from: number, to: number): Spot[] {
  const count = Math.ceil(Math.abs(to - from) / BEND_STEP);
  return Array.from({ length: count + 1 }, (_, k) => meets(frame, line, from + ((to - from) * k) / count));
}
