/**
 * The kerb stones along the street past the festival: high where a pavement or
 * a green verge lies behind them, low where cars drive over them and people
 * cross, a slanting stone at every change; and what rises up to the high ones
 * behind them. Measures in centimeters, in the scene's own place.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, Vec3 } from "./box-model";
import { FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS } from "./festival-scene";
import type { Spot } from "./festival-shapes";
import { ribbonAt, streetAt, STREET_WIDTH } from "./festival-survey";

const { ground: GROUND, way: WAY, bridge: BRIDGE, petrol: PETROL } = FESTIVAL_GROUNDS_SPOTS;

/**
 * A kerb stone: how long (`l`) and wide (`w`, the bus stop's `broad`), the
 * `gap` to the next one, its filling `sunk` between them; how `high` and how `low` it stands over the ground,
 * its back by the paving at a low place (`flush`); its edge at the street
 * broken by `edge`, its face leaning back by `lean`.
 */
export const KERB_STONE = {
  l: 100,
  w: 12,
  broad: 30,
  gap: 1,
  sunk: 0.4,
  high: 12,
  low: 3,
  flush: 0.75,
  edge: 3,
  lean: 1.5,
};

/** The corners at the way in: the radius of their curve, and in how many stones and steps it is laid. */
const CORNER = { r: 540, stones: 9, steps: 12 };

/** A stretch across the tent. */
interface Stretch {
  /** Where it begins. */
  from: number;
  /** Where it ends. */
  to: number;
}

/** What rises from the ground to the high kerb behind it. */
interface Rise extends Stretch {
  /** What it is made of. */
  look: BoxMaterial;
  /** How far from the street it comes down to the ground. */
  deep: number;
}

/** One side of the street. */
interface StreetSide {
  /** The start of its parts' names. */
  name: string;
  /** How far off the street's line on the tent's side its kerb is. */
  off: number;
  /** Which way the pavement lies from the kerb. */
  way: 1 | -1;
  /** Where stones lie. */
  stones: readonly (Stretch & { w: number })[];
  /** Where they are low: where cars cross them, and at the crossing. */
  low: readonly Stretch[];
  /** What rises behind the high ones. */
  rises: readonly Rise[];
}

/** How far from the street what rises behind the kerb comes down: the pavements (narrower at the bridge), the verges, the bus stop. */
const DEEP = { walk: 195, bridge: BRIDGE.walk, verge: 200, petrol: PETROL.verge, stop: 215 };

/** The map's edges, a hair within them. */
const MAP: Stretch = { from: FESTIVAL_GROUND.min.x + KERB_STONE.gap, to: FESTIVAL_GROUND.max.x - KERB_STONE.gap };

/** The bus stop, where the stones are broad. */
const STOP: Stretch = { from: 5900, to: 7600 };

/** Where the way in's corners leave the street. */
const CORNERS: Stretch = { from: WAY.from - CORNER.r, to: WAY.to + CORNER.r };

/** The street's two sides: the tent's, and the petrol station's. */
export const KERB_SIDES: readonly StreetSide[] = [
  {
    name: "outside-kerbstone-1",
    off: 0,
    way: -1,
    stones: [
      { from: MAP.from, to: CORNERS.from, w: KERB_STONE.w },
      { from: CORNERS.to, to: STOP.from, w: KERB_STONE.w },
      { ...STOP, w: KERB_STONE.broad },
      { from: STOP.to, to: MAP.to, w: KERB_STONE.w },
    ],
    low: [
      // the bank's car park, the crossing, the drive-in with the bollards
      { from: -3600, to: -2800 },
      { from: -900, to: -400 },
      { from: 4400, to: 5400 },
    ],
    rises: [
      { from: MAP.from, to: BRIDGE.from, look: "walkTarmac", deep: DEEP.walk },
      { from: BRIDGE.from, to: BRIDGE.to, look: "concrete", deep: DEEP.bridge },
      { from: BRIDGE.to, to: -900, look: "walkTarmac", deep: DEEP.bridge },
      // (from the edging across the verge's end on)
      { from: -388, to: CORNERS.from, look: "grass", deep: DEEP.verge },
      { from: CORNERS.to, to: STOP.from, look: "grass", deep: DEEP.verge },
      { ...STOP, look: "walkTarmac", deep: DEEP.stop },
      { from: STOP.to, to: MAP.to, look: "grass", deep: DEEP.verge },
    ],
  },
  {
    name: "outside-kerbstone-2",
    off: STREET_WIDTH,
    way: 1,
    stones: [{ ...MAP, w: KERB_STONE.w }],
    low: [
      // the fire station's yard with the way beside it, the crossing, the petrol station's way and its entrance
      { from: -5800, to: -2400 },
      { from: -800, to: -300 },
      { from: 0, to: 1400 },
      { from: 2900, to: 4100 },
    ],
    rises: [
      { from: MAP.from, to: -5800, look: "walkTarmac", deep: DEEP.walk },
      { from: -2400, to: BRIDGE.from, look: "walkTarmac", deep: DEEP.bridge },
      { from: BRIDGE.from, to: BRIDGE.to, look: "concrete", deep: DEEP.bridge },
      { from: BRIDGE.to, to: -800, look: "walkTarmac", deep: DEEP.bridge },
      { from: -300, to: 0, look: "walkTarmac", deep: DEEP.walk },
      { from: 1400, to: 2900, look: "grass", deep: DEEP.petrol },
      { from: 4100, to: MAP.to, look: "grass", deep: DEEP.petrol },
    ],
  },
];

/** The kerb stones along both sides of the street and round the corners, and what rises behind them. */
export const FESTIVAL_KERB_PARTS: readonly BoxPart[] = [
  ...KERB_SIDES.flatMap((side) => [...straightStones(side), ...rises(side)]),
  ...wayInCorner(1),
  ...wayInCorner(2),
  ...vergeEnd(1, PETROL.from, 1),
  ...vergeEnd(2, PETROL.entrance.from, -1),
];

/**
 * How high the kerb stands at a place: low where it is lowered, high
 * elsewhere, slanting over one stone's length between the two.
 *
 * @param side - the side of the street
 * @param x - where across the tent
 * @returns how high over the ground
 */
export function kerbHeightAt(side: StreetSide, x: number): number {
  const away = Math.min(...side.low.map(({ from, to }) => Math.max(from - x, x - to, 0)));
  return KERB_STONE.low + Math.min(away / KERB_STONE.l, 1) * (KERB_STONE.high - KERB_STONE.low);
}

/**
 * How high the ground right behind the kerb stands at a place: level with a
 * high stone, down at the paving behind a low one.
 *
 * @param side - the side of the street
 * @param x - where across the tent
 * @returns how high over the ground
 */
function backHeightAt(side: StreetSide, x: number): number {
  const share = (kerbHeightAt(side, x) - KERB_STONE.low) / (KERB_STONE.high - KERB_STONE.low);
  return KERB_STONE.flush + share * (KERB_STONE.high - KERB_STONE.flush);
}

/**
 * The places across the tent a stretch is laid at: its ends and every stone's
 * length between them, always at the same places.
 *
 * @param stretch - the stretch
 * @param stretch.from - where it begins
 * @param stretch.to - where it ends
 * @returns the places
 */
function joints({ from, to }: Stretch): number[] {
  const first = Math.floor(from / KERB_STONE.l) + 1;
  const count = Math.max(0, Math.ceil(to / KERB_STONE.l) - first);
  return [from, ...Array.from({ length: count }, (_, i) => (first + i) * KERB_STONE.l), to];
}

/**
 * A point beside the street.
 *
 * @param side - the side of the street
 * @param x - where across the tent
 * @param back - how far behind the kerb's line
 * @param up - how high over the ground
 * @returns the point
 */
function beside(side: StreetSide, x: number, back: number, up: number): Vec3 {
  return { x, y: GROUND + up, z: ribbonAt(streetAt, x) + side.off + side.way * back };
}

/**
 * A four-cornered face.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param points - its corners, in turn round it
 * @returns the part
 */
function face(name: string, material: BoxMaterial, points: Vec3[]): BoxPart {
  return { kind: "quad", name, material, points, position: { x: 0, y: 0, z: 0 } };
}

/** One end of a kerb stone: its foot at the street, its back, and how high it stands at both. */
interface StoneEnd {
  /** Its foot at the street. */
  front: Spot;
  /** Its back, away from the street. */
  back: Spot;
  /** How high it stands at the street. */
  high: number;
  /** How high it stands at its back. */
  behind: number;
}

/**
 * A kerb stone between its two ends: its face, the broken edge over it and its
 * top.
 *
 * @param name - the start of its parts' names
 * @param ends - its two ends
 * @param look - what it is made of
 * @returns its parts
 */
function stone(name: string, ends: readonly [StoneEnd, StoneEnd], look: BoxMaterial = "kerbStone"): BoxPart[] {
  const { edge, lean } = KERB_STONE;
  const lines = ends.map(({ front, back, high, behind }): Vec3[] => {
    const wide = Math.hypot(back.x - front.x, back.z - front.z);
    const at = (by: number, up: number): Vec3 => ({
      x: front.x + ((back.x - front.x) * by) / wide,
      y: GROUND + up,
      z: front.z + ((back.z - front.z) * by) / wide,
    });
    const broken = Math.min(edge, high / 2);
    return [at(0, 0), at(lean, high - broken), at(lean + broken, high), at(wide, behind)];
  });
  const [one, other] = lines;
  return ["face", "edge", "top"].map((part, k) =>
    face(`${name}-${part}`, look, [one[k], other[k], other[k + 1], one[k + 1]]),
  );
}

/**
 * The stones along one side of the street.
 *
 * @param side - the side
 * @returns their parts
 */
function straightStones(side: StreetSide): BoxPart[] {
  const end = (x: number, w: number, sunk = 0): StoneEnd => ({
    front: beside(side, x, sunk, 0),
    back: beside(side, x, w, 0),
    high: kerbHeightAt(side, x) - sunk,
    behind: backHeightAt(side, x) - sunk,
  });
  return side.stones.flatMap((stretch, i) => {
    const places = joints(stretch);
    return places.slice(1).flatMap((to, k) => {
      const { gap, sunk } = KERB_STONE;
      const name = `${side.name}-${i + 1}-${k + 1}`;
      const joint = [to - gap, to].map((x) => end(x, stretch.w, sunk));
      return [
        ...stone(name, [end(places[k], stretch.w), end(to - gap, stretch.w)]),
        ...stone(`${name}-joint`, [joint[0], joint[1]], "asphalt"),
      ];
    });
  });
}

/**
 * What rises behind the high stones along one side of the street, each up to
 * the stones' backs; nothing where the kerb is low.
 *
 * @param side - the side
 * @returns their parts
 */
function rises(side: StreetSide): BoxPart[] {
  const { w, low, flush } = KERB_STONE;
  return side.rises.flatMap(({ look, deep, ...stretch }, i) => {
    const places = joints(stretch);
    return places.slice(1).flatMap((to, k) => {
      const from = places[k];
      const flat = [from, to].every((x) => kerbHeightAt(side, x) === low);
      const sheet = face(`${side.name}-rise-${i + 1}-${k + 1}`, look, [
        beside(side, from, w, backHeightAt(side, from)),
        beside(side, to, w, backHeightAt(side, to)),
        beside(side, to, deep, flush),
        beside(side, from, deep, flush),
      ]);
      return flat ? [] : [sheet];
    });
  });
}

/**
 * One of the way in's corners: the stones along its curve, coming down from
 * the street to the pavement, and the verge rising to them.
 *
 * @param which - the corner: 1 towards the tent, 2 towards the car park
 * @returns its parts
 */
function wayInCorner(which: 1 | 2): BoxPart[] {
  const { r, stones, steps } = CORNER;
  const { w, high, low, flush } = KERB_STONE;
  const [side] = KERB_SIDES;
  const name = `outside-kerbstone-corner-${which}`;
  const away = which === 1 ? 1 : -1;
  const middle = which === 1 ? CORNERS.from : CORNERS.to;
  // (the verge comes down towards the pavement, and the kerb with it)
  const upAt = (back: number): number => Math.max(flush, high - ((high - flush) * (back - w)) / (DEEP.verge - w));
  const backAt = (radius: number, along: number): number => r - Math.sqrt(radius ** 2 - along ** 2);
  const end = (k: number): StoneEnd => {
    const angle = ((k / stones) * Math.PI) / 2;
    const at = (radius: number): { x: number; back: number } => ({
      x: middle + away * radius * Math.sin(angle),
      back: r - radius * Math.cos(angle),
    });
    const [front, back] = [at(r), at(r - w)];
    const behind = upAt(back.back);
    return {
      front: beside(side, front.x, front.back, 0),
      back: beside(side, back.x, back.back, 0),
      high: Math.max(low, behind),
      behind,
    };
  };
  // how far along the street the verge still rises behind the curve
  const reach = Math.sqrt((r - w) ** 2 - (r - DEEP.verge) ** 2);
  const edge = (k: number): [Vec3, Vec3] => {
    const along = (k / steps) * reach;
    const back = backAt(r - w, along);
    const x = middle + away * along;
    return [beside(side, x, back, upAt(back)), beside(side, x, DEEP.verge, flush)];
  };
  return [
    ...Array.from({ length: stones }, (_, k) => stone(`${name}-${k + 1}`, [end(k), end(k + 1)])).flat(),
    ...Array.from({ length: steps }, (_, k) => {
      const [[a, b], [c, d]] = [edge(k), edge(k + 1)];
      return face(`${name}-rise-${k + 1}`, "grass", [a, c, d, b]);
    }),
  ];
}

/**
 * The low stones round an end of the petrol station's verge, from the path
 * round to the street.
 *
 * @param which - the end's number, for its name
 * @param x - where the verge ends
 * @param to - which way the verge lies from there
 * @returns their parts
 */
function vergeEnd(which: number, x: number, to: 1 | -1): BoxPart[] {
  const { w, low, flush } = KERB_STONE;
  const [, side] = KERB_SIDES;
  const ends = PETROL.round.map((p): StoneEnd => {
    const back = p.by * PETROL.verge;
    return {
      front: beside(side, x + to * p.in, back, 0),
      back: beside(side, x + to * (p.in + w * p.by), back + w * (1 - p.by), 0),
      high: low,
      behind: flush,
    };
  });
  return ends.slice(1).flatMap((end, k) => stone(`outside-kerbstone-end-${which}-${k + 1}`, [ends[k], end]));
}
