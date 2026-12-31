/**
 * The ground before the senior citizens' home, built after the aerial photos:
 * it lies about a meter higher than the car park. From the paved yard at the
 * lane a ramp leads up beside the car park to the striped forecourt, and
 * further back, between two concrete walls, stairs to the walk along the
 * home's front and its main entrance; planted beds lie between the lower and
 * the higher ground, and beyond the second one the walk comes down to the
 * yard. In the scene's centimeters, measured from two photos; how the walk
 * comes down at its far end is only roughly to be seen in them.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, Vec3 } from "./box-model";
import { bar, beam, type Spot } from "./festival-shapes";

/** Where the slope beside the car park is (across the tent) and how high the higher ground lies. */
export interface HomeSlope {
  /** Where it begins to rise. */
  foot: number;
  /** Where it has come up. */
  edge: number;
  /** How high the higher ground is. */
  h: number;
  /** Where along the tent it begins to rise from the street (`foot`) and where it has come up (`edge`). */
  street: { foot: number; edge: number };
}

/** The ramp beside the car park: where along the tent it begins to rise and where it has come up. */
const RAMP = { from: -4300, to: -2950 };

/** The walk along the home's front: where along the tent it begins to come down beyond the stairs, and where it is down. */
const WALK = { from: -5400, to: -6300 };

/**
 * The stairs to the main entrance, in a frame of their own (turned like the
 * home, x up the stairs): the far wall's foot `at` its end at the yard; the
 * two `walls` (each from .. to along it, `z` its middle, `h` high, `t` thick);
 * the `steps` between them, `from` .. `to`; the `rail` (`r` round, `up` over
 * the steps, `off` the far wall's middle, on `posts`).
 */
export const HOME_STAIRS = {
  at: { x: 4950, y: 0, z: -4843, turn: -0.222 },
  walls: [
    { from: 0, to: 350, z: 0, h: 200 },
    { from: 185, to: 350, z: 280, h: 160 },
  ],
  t: 20,
  steps: { count: 6, from: 185, to: 350, z0: 10, z1: 270 },
  rail: { r: 2.5, up: 85, off: 28, posts: 2 },
};

/** The beds between the lower and the higher ground: their lower and their upper edge, towards the map's far end. */
const BEDS: readonly { low: readonly Spot[]; high: readonly Spot[] }[] = [
  {
    low: [
      { x: 4830, z: -2950 },
      { x: 4830, z: -3800 },
      { x: 4855, z: -4455 },
      { x: 5069, z: -4529 },
    ],
    high: [
      { x: 4860, z: -2950 },
      { x: 5087, z: -3800 },
      { x: 5200, z: -4350 },
      { x: 5229, z: -4493 },
    ],
  },
  {
    low: [
      { x: 4950, z: -4870 },
      { x: 5000, z: -5400 },
      { x: 5110, z: -5800 },
      { x: 5241, z: -6300 },
    ],
    high: [
      { x: 5115, z: -4810 },
      { x: 5250, z: -5400 },
      { x: 5457, z: -6300 },
    ],
  },
];

/** The home's front, from its corner towards the street to its far one, and its far end. */
const FRONT: readonly Spot[] = [
  { x: 5080, z: -2830 },
  { x: 5873, z: -6342 },
];
const FAR_CORNER: Spot = { x: 7336, z: -6012 };

/** Where the home's end towards the street meets the striped forecourt. */
const GABLE_END: Spot = { x: 6011, z: -2620 };

/** The lane's edge along the yard, from the map's far edge to the bicycle racks. */
const LANE_SIDE: readonly Spot[] = [
  { x: 4860, z: -7374 },
  { x: 4584, z: -6245 },
  { x: 4470, z: -5727 },
  { x: 4418, z: -5519 },
  { x: 4377, z: -5312 },
  { x: 4294, z: -4897 },
  { x: 4200, z: -4650 },
  { x: 4250, z: -4600 },
  { x: 4220, z: -4300 },
];

/** What grows in the beds: bushes `r` round and `h` high (up to `vary` bigger or smaller, `shoulder` as wide half way up, a share `sunk`), one `every` so far along and `across`; a `stone` in place of `every` seventh. */
const PLANTS = {
  every: 130,
  across: 75,
  r: 48,
  h: 62,
  vary: 0.25,
  shoulder: 0.9,
  sunk: 0.25,
  stone: { r: 30, h: 26, every: 7 },
};

/** How thick the dark edging between the second bed and the walk is (its radius). */
const EDGING = 4;

/** How thick the paving is. */
const PAVING = 0.6;

/**
 * A share between 0 and 1.
 *
 * @param v - any number
 * @returns the nearest number from 0 to 1
 */
function share(v: number): number {
  return Math.min(Math.max(v, 0), 1);
}

/**
 * Where a line running away along the tent is across it.
 *
 * @param line - its points, towards the map's far end
 * @param z - how far along the tent
 * @returns where across it is there (at its ends: as there)
 */
function acrossAt(line: readonly Spot[], z: number): number {
  const next = line.findIndex((p) => p.z <= z);
  const [first, last] = [line[0], line[line.length - 1]];
  let x = next === 0 ? first.x : last.x;
  if (next > 0) {
    const [a, b] = [line[next - 1], line[next]];
    x = a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x);
  }
  return x;
}

/**
 * A place on the stairs in the scene.
 *
 * @param x - how far up them
 * @param z - how far across them
 * @returns the place
 */
function onStairs(x: number, z: number): Spot {
  const { at } = HOME_STAIRS;
  return {
    x: at.x + x * Math.cos(at.turn) + z * Math.sin(at.turn),
    z: at.z - x * Math.sin(at.turn) + z * Math.cos(at.turn),
  };
}

/**
 * How far up someone is on the way from the yard to the higher ground.
 *
 * @param x - where across the tent
 * @param z - where along it, beyond the forecourt's far end
 * @param slope - the slope beside the car park
 * @returns 0 on the yard, 1 on the higher ground
 */
function farRiseAt(x: number, z: number, slope: HomeSlope): number {
  const { at, steps, walls } = HOME_STAIRS;
  const [dx, dz] = [x - at.x, z - at.z];
  // (where that is in the stairs' frame)
  const up = dx * Math.cos(at.turn) - dz * Math.sin(at.turn);
  const across = dx * Math.sin(at.turn) + dz * Math.cos(at.turn);
  const ramp = share((z - RAMP.from) / (RAMP.to - RAMP.from));
  const walk = share((z - WALK.to) / (WALK.from - WALK.to));
  let rise: number;
  if (across >= 0 && across <= walls[1].z) {
    // (evenly up through the middle of the steps: nobody has to climb two at once)
    rise = share((up - steps.from) / (steps.to - steps.from) + 1 / (2 * steps.count));
  } else {
    const before = across > 0;
    const { low, high } = BEDS[before ? 0 : 1];
    const [from, to] = [acrossAt(low, z), acrossAt(high, z)];
    const bottom = before ? ramp : 0;
    const top = before ? 1 : walk;
    const beside = before ? share((x - slope.foot) / (slope.edge - slope.foot)) : 1;
    rise = x < from ? bottom * beside : bottom + (top - bottom) * share((x - from) / Math.max(to - from, 1));
  }
  // (the home itself stands on the higher ground all along)
  return x > acrossAt(FRONT, z) && z > FRONT[1].z ? 1 : rise;
}

/**
 * How high the ground lies beside the car park and before the home.
 *
 * @param x - where across the tent
 * @param z - where along it
 * @param slope - the slope beside the car park
 * @returns how much higher than the car park, the stairs as an even slope
 */
export function homeRiseAt(x: number, z: number, slope: HomeSlope): number {
  const { foot, edge, h, street } = slope;
  const besideRow = share((x - foot) / (edge - foot));
  const fromStreet = share((street.foot - z) / (street.foot - street.edge));
  return h * (z > RAMP.to ? Math.min(besideRow, fromStreet) : farRiseAt(x, z, slope));
}

/** Along the tent, from where on (towards the map's far end) the ground before the home is more than one straight slope. */
export const HOME_GROUND_FROM = RAMP.to;

/**
 * The ground before the home: the slope beside the car park, tapering off
 * along the ramp and running gently down to the street's pavement, the higher ground, the yard, the ramp, the beds with what
 * grows in them, and the walk with its far end coming down.
 *
 * @param ground - the car park's height
 * @param slope - the slope beside the car park
 * @param right - where across the tent the map ends
 * @returns its parts
 */
export function homeGround(ground: number, slope: HomeSlope, right: number): BoxPart[] {
  const { foot, edge, h, street: near } = slope;
  const { steps, walls } = HOME_STAIRS;
  const [first, second] = BEDS;
  const up = (p: Spot, rise: number): Vec3 => ({ x: p.x, y: ground + rise * h, z: p.z });
  const quad = (name: string, material: BoxMaterial, points: Vec3[], lift = 0): BoxPart => ({
    kind: "quad",
    name: `outside-${name}`,
    material,
    points,
    position: { x: 0, y: lift, z: 0 },
  });
  const flat = (name: string, material: BoxMaterial, outline: Spot[], from: number, t: number): BoxPart => ({
    kind: "flat",
    name: `outside-${name}`,
    material,
    thickness: t,
    outline,
    position: { x: 0, y: from + t / 2, z: 0 },
  });
  const rampAt = (z: number): number => share((z - RAMP.from) / (RAMP.to - RAMP.from));
  const walkAt = (z: number): number => share((z - WALK.to) / (WALK.from - WALK.to));
  const at = (line: readonly Spot[], z: number): Spot => ({ x: acrossAt(line, z), z });
  // the higher ground's edge from the ramp's upper end to where the walk begins to come down
  const [top, bottom] = [onStairs(steps.to, walls[1].z), onStairs(steps.to, 0)];
  const crest = [...first.high.slice(0, -1), top, bottom, second.high[0], second.high[1], at(FRONT, WALK.from)];
  // a bed's surface between two places along the tent
  const bed = (name: string, k: number, far: [Spot, Spot], close: [Spot, Spot]): BoxPart => {
    const bottomAt = k === 0 ? rampAt : (): number => 0;
    const topAt = k === 0 ? (): number => 1 : walkAt;
    return quad(name, "hedge", [
      up(far[0], bottomAt(far[0].z)),
      up(close[0], bottomAt(close[0].z)),
      up(close[1], topAt(close[1].z)),
      up(far[1], topAt(far[1].z)),
    ]);
  };
  const stretches = second.low.slice(1).map((p, i) => ({ close: second.low[i], far: p }));
  const [toRamp, middle, corner, wall] = first.low;
  return [
    flat(
      "embankment",
      "grass",
      [
        { x: edge, z: near.edge },
        { x: edge, z: RAMP.to },
        ...crest,
        FRONT[1],
        FAR_CORNER,
        { x: right, z: FAR_CORNER.z },
        { x: right, z: near.edge },
      ],
      ground,
      h,
    ),
    quad("embankment-slope-1", "grass", [
      up({ x: foot, z: RAMP.to }, 0),
      up({ x: foot, z: near.foot }, 0),
      up({ x: edge, z: near.edge }, 1),
      up({ x: edge, z: RAMP.to }, 1),
    ]),
    // (along the ramp it is as high as that)
    quad("embankment-slope-2", "grass", [
      up({ x: foot, z: RAMP.from }, 0),
      up({ x: foot, z: RAMP.to }, 0),
      up({ x: edge, z: RAMP.to }, 1),
      up({ x: edge, z: RAMP.from }, 0),
    ]),
    quad("embankment-end", "grass", [
      up({ x: foot, z: near.foot }, 0),
      up({ x: right, z: near.foot }, 0),
      up({ x: right, z: near.edge }, 1),
      up({ x: edge, z: near.edge }, 1),
    ]),
    // the yard, level with the lane
    flat(
      "home-yard",
      "paving",
      [
        { x: edge, z: RAMP.from },
        at(first.low, RAMP.from),
        corner,
        wall,
        onStairs(steps.from + 1, walls[1].z),
        onStairs(steps.from + 1, 0),
        onStairs(0, 0),
        ...second.low,
        second.high[2],
        at(FRONT, WALK.to),
        FRONT[1],
        { x: 6115, z: LANE_SIDE[0].z },
        ...LANE_SIDE,
      ],
      ground,
      PAVING,
    ),
    quad(
      "embankment-ramp",
      "paving",
      [
        up({ x: edge, z: RAMP.from }, 0),
        up({ x: edge, z: RAMP.to }, 1),
        up(toRamp, 1),
        up(at(first.low, RAMP.from), 0),
      ],
      PAVING,
    ),
    // the walk along the home's front, and its far end coming down
    flat(
      "home-walk",
      "paving",
      [{ x: edge, z: RAMP.to }, ...crest, FRONT[0], GABLE_END, { x: edge, z: GABLE_END.z }],
      ground + h,
      PAVING,
    ),
    quad(
      "embankment-walk",
      "paving",
      [up(second.high[2], 0), up(second.high[1], 1), up(at(FRONT, WALK.from), 1), up(at(FRONT, WALK.to), 0)],
      PAVING,
    ),
    // the beds: before the stairs, and behind them along the walk
    bed("embankment-bed-1", 0, [middle, first.high[1]], [toRamp, first.high[0]]),
    bed("embankment-bed-2", 0, [corner, first.high[2]], [middle, first.high[1]]),
    bed("embankment-bed-3", 0, [wall, first.high[3]], [corner, first.high[2]]),
    ...stretches.map(({ close, far }, i) =>
      bed(
        `embankment-bed-${i + BEDS.length + 2}`,
        1,
        [far, at(second.high, far.z)],
        [close, i === 0 ? second.high[0] : at(second.high, close.z)],
      ),
    ),
    // a dark edging between the second bed and the walk
    bar(
      "outside-home-edging-1",
      "charcoal",
      { ...second.high[0], y: ground + h },
      { ...second.high[1], y: ground + h },
      EDGING,
    ),
    bar(
      "outside-home-edging-2",
      "charcoal",
      { ...second.high[1], y: ground + h },
      { ...second.high[2], y: ground },
      EDGING,
    ),
    ...plants(ground, slope),
  ];
}

/**
 * What grows in the beds before the home, with some stones among it.
 *
 * @param ground - the car park's height
 * @param slope - the slope beside the car park
 * @returns its parts
 */
function plants(ground: number, slope: HomeSlope): BoxPart[] {
  const { every, across, r, h, vary, shoulder, sunk, stone } = PLANTS;
  const places = BEDS.flatMap(({ low, high }) => {
    const [from, to] = [low[0].z - r, low[low.length - 1].z + r];
    return Array.from({ length: Math.floor((from - to) / every) + 1 }, (_, i) => from - i * every).flatMap((z) => {
      const [left, right] = [acrossAt(low, z) + r, acrossAt(high, z) - r];
      const count = right < left ? 0 : Math.floor((right - left) / across) + 1;
      return Array.from({ length: count }, (_, k) => ({ x: left + ((k + 1 / 2) * (right - left)) / count, z }));
    });
  });
  return places.map((at, i): BoxPart => {
    const isStone = i % stone.every === stone.every - 1;
    const size = 1 + vary * Math.sin(i * i);
    const look = isStone ? stone : { r, h };
    const looks: BoxMaterial[] = ["hedge", "leavesDark", "lindenLeaves"];
    return {
      kind: "lathe",
      name: `outside-home-${isStone ? "stone" : "plant"}-${i + 1}`,
      material: isStone ? "plaster" : looks[i % looks.length],
      axis: "y",
      profile: [
        { r: look.r * size, along: 0 },
        { r: look.r * size * shoulder, along: (look.h * size) / 2 },
        { r: 0, along: look.h * size },
      ],
      position: { x: at.x, y: ground + homeRiseAt(at.x, at.z, slope) - look.h * sunk, z: at.z },
    };
  });
}

/**
 * The stairs to the main entrance in their own frame: the two concrete walls,
 * the steps between them, the handrail at the far wall.
 *
 * @param ground - the yard's height
 * @param h - how much higher the walk before the home lies
 * @returns the walls with the rail (someone goes round them), and the steps
 */
export function homeStairs(ground: number, h: number): { walls: BoxPart[]; steps: BoxPart[] } {
  const { walls, t, steps, rail } = HOME_STAIRS;
  const run = (steps.to - steps.from) / steps.count;
  const railAt = (x: number, up: number): Vec3 => ({ x, y: ground + up, z: rail.off });
  const [from, to] = [railAt(steps.from, rail.up), railAt(steps.to, h + rail.up)];
  return {
    walls: [
      ...walls.map((wall, i) =>
        beam(
          `outside-home-stairs-wall-${i + 1}`,
          "concrete",
          [
            { x: wall.from, z: wall.z },
            { x: wall.to, z: wall.z },
          ],
          ground,
          wall.h,
          t,
        ),
      ),
      bar("outside-home-stairs-rail", "stainless", from, to, rail.r),
      ...[
        { foot: 0, top: from },
        { foot: h, top: to },
      ].map(({ foot, top }, i) =>
        bar(`outside-home-stairs-rail-post-${i + 1}`, "stainless", { ...top, y: ground + foot }, top, rail.r),
      ),
    ],
    steps: Array.from({ length: steps.count }, (_, i) =>
      beam(
        `outside-home-stairs-step-${i + 1}`,
        i % 2 ? "concrete" : "plaster",
        [
          { x: steps.from + i * run, z: (steps.z0 + steps.z1) / 2 },
          { x: steps.from + (i + 1) * run, z: (steps.z0 + steps.z1) / 2 },
        ],
        ground,
        (h * (i + 1)) / steps.count + PAVING,
        steps.z1 - steps.z0,
      ),
    ),
  };
}
