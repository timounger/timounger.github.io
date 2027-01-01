/**
 * The grounds round the festival tent, built after the aerial photos: the
 * trees and bushes along the stream, the young trees on the car park, the
 * shrubs in pots at the entrance, the rounded corners where the way in meets
 * the street, and the striped forecourt of the senior citizens' home with the
 * stairs up to it. Plain parts like the tent's (centimeters), set where
 * `FESTIVAL_GROUNDS_SPOTS` says; few and simple shapes, they are only looked
 * at from afar.
 *
 * @module
 */
import { partBounds, type BoxMaterial, type BoxPart } from "./box-model";
import { FESTIVAL_DETAIL_PARTS } from "./festival-details";
import { FESTIVAL_FENCE_PARTS } from "./festival-fences";
import { FESTIVAL_MEADOW_PATH, FESTIVAL_NEIGHBOUR_GROUND_PARTS } from "./festival-neighbours";
import { homeRiseAt } from "./festival-home-ground";
import { FESTIVAL_KERB_PARTS } from "./festival-kerbs";
import { FESTIVAL_PETROL_YARD_PARTS } from "./festival-petrol-yard";
import { FESTIVAL_ROADSIDE_PARTS } from "./festival-roadside";
import {
  block,
  FESTIVAL_GROUND,
  FESTIVAL_GROUNDS_SPOTS,
  FESTIVAL_OUTSIDE_PARTS,
  outsideTree,
  post,
} from "./festival-scene";
import { bar, type Spot } from "./festival-shapes";
import { FESTIVAL_SURROUNDINGS_PARTS } from "./festival-surroundings";
import { ribbon, streetAt } from "./festival-survey";
import { FESTIVAL_TURNED, turnedBounds } from "./festival-turned";

const { ground: GROUND, paved, wall, entrance, way, bank, stream, street: STREET } = FESTIVAL_GROUNDS_SPOTS;

/**
 * The big trees along the stream (cm), in the stream's frame: rows of them,
 * each `x` from its middle, `from` .. `to` along it, one `every` so far; their
 * trunks and crowns, each up to `vary` bigger or smaller and `stray` off its
 * place; `clear` of whatever else stands there.
 */
const WOOD = {
  rows: [
    { x: 660, from: -2000, to: 2300 },
    { x: 1000, from: -1100, to: 2300 },
    { x: -680, from: -6000, to: 2300 },
    { x: -1040, from: -5800, to: 2300 },
  ],
  every: 430,
  trunk: { r: 17, h: 250 },
  crown: { r: 230, h: 560 },
  vary: 0.2,
  stray: 90,
  clear: 60,
};

/** The bushes on both banks of the stream (cm), likewise; `out` from the trench's edge, in turns of these looks. */
const BUSHES: {
  out: number;
  from: number;
  to: number;
  every: number;
  r: number;
  h: number;
  vary: number;
  stray: number;
  clear: number;
  looks: BoxMaterial[];
} = {
  out: 60,
  from: -6100,
  to: 2400,
  every: 290,
  r: 95,
  h: 170,
  vary: 0.3,
  stray: 35,
  clear: 90,
  looks: ["hedge", "leavesDark", "lindenLeaves"],
};

/**
 * The thicket behind the fences at the table tennis table and the football
 * pitch (cm), in the stream's frame: bushes on the bank's slope, `in` from the
 * trench's edge, likewise.
 */
const THICKET = { in: 85, from: -4350, to: -2050, every: 125, r: 75, h: 230, vary: 0.25, stray: 20 };

/** A bush's outline from its foot to its top: shares of its radius and height. */
const BUSH_SHAPE = [
  { r: 0.7, at: 0 },
  { r: 1, at: 0.35 },
  { r: 0.7, at: 0.8 },
  { r: 0, at: 1 },
];

/** The bushes beside the small trailer at the tent's corner, on the way down to the stream (cm). */
const CORNER_BUSHES = [
  { x: -880, z: 830, r: 105, h: 190 },
  { x: -865, z: 640, r: 95, h: 170 },
  { x: -1200, z: 890, r: 120, h: 200 },
  { x: -1250, z: 660, r: 115, h: 180 },
  { x: -1085, z: 985, r: 90, h: 150 },
];

/** The low plants in the bed at the car park's far end (cm): `rows` of them, the green ones before the darker lavender. */
const BED = {
  from: 2140,
  to: 3080,
  every: 62,
  up: 4,
  stray: 12,
  rows: [
    { z: -3835, r: 30, h: 26, look: "lindenLeaves" as BoxMaterial },
    { z: -3925, r: 34, h: 34, look: "leavesDark" as BoxMaterial },
  ],
};

/** A young tree (cm), and where they stand: two between the rows of bays, one on the lawn past the bend. */
const YOUNG = {
  trunk: { r: 5, h: 240 },
  crown: { r: 62, h: 200 },
  at: [
    { x: 2520, z: -2950 },
    { x: 2520, z: -1665 },
    { x: 3343, z: -6290 },
  ],
};

/** The stakes round a young tree (cm): three, `out` from its trunk, a rail from one to the next at their tops. */
const STAKES = { count: 3, out: 42, h: 150, r: 3.5, rail: 2.5 };

/** The shrubs in pots beside the entrance (cm): `out` from the wall, `aside` of the open field. */
const POTS = { out: 75, aside: 45, pot: { r: 24, h: 45 }, shrub: { r: 42, h: 130 } };

/** The corners at the street (cm): the radius of their curve, drawn in `steps`, the tarmac just over the pavement, the light kerb. */
const CORNER = { r: 540, steps: 12, h: 0.3, kerb: 14, over: 0.2 };

/**
 * The forecourt on the higher ground (cm), as measured: from `x` on, from the
 * place `far` along the tent `count` dark stripes `every` so far; the first
 * `wide` of them reach on before the home's side (from its corner on, back in
 * its line, at most up to `end`), the others to `edge` (further on by `aslant`
 * a step along the tent); the young trees and benches at the edge towards the
 * car park; the `stairs` up from there.
 */
const FORECOURT = {
  x: 4450,
  far: -2620,
  count: 13,
  wide: { count: 3, from: { x: 5110, z: -2830 }, rise: 0.2257, end: 7900 },
  edge: 5290,
  aslant: -0.083,
  h: 0.6,
  stripe: { every: 255, w: 118, h: 0.2 },
  trees: { x: 4500, at: [{ z: -2270 }, { z: -1060 }, { z: -230 }, { z: 610 }] },
  benches: { x: 4490, at: [{ z: -2000 }, { z: -1330 }, { z: -690 }], l: 220, w: 45, h: 45, t: 9 },
  stairs: { z: -1560, w: 220, steps: 6, t: 4 },
};

/** Steps between -1 and 1 that look like chance but are always the same. */
const CHANCE = { a: 12.9898, b: 78.233, scale: 43758.5453 };

/**
 * A number between -1 and 1 that looks drawn by chance.
 *
 * @param i - which one
 * @param of - of which row of numbers
 * @returns the number, always the same one
 */
function strewn(i: number, of: number): number {
  const v = Math.sin(i * CHANCE.a + of * CHANCE.b) * CHANCE.scale;
  return (v - Math.floor(v)) * 2 - 1;
}

/** What lies low enough or far enough down that greenery may stand beside it as close as it likes. */
const NO_ROOM_TAKEN = /^outside-(grass|manhole|river)/;

/** Everything else outside that is in its own place, but for the ground plans drawn below. */
const OTHERS = [...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_FENCE_PARTS, FESTIVAL_MEADOW_PATH].filter(
  (p) => !NO_ROOM_TAKEN.test(p.name),
);

/** The ground that takes: its flat pieces by their outline (the street runs in a bend), all else by its box. */
const TAKEN = {
  plots: OTHERS.flatMap((p) => (p.kind === "flat" && p.position.x === 0 && p.position.z === 0 ? [p.outline] : [])),
  boxes: [
    ...OTHERS.filter((p) => p.kind !== "flat" || p.position.x !== 0 || p.position.z !== 0).map(partBounds),
    ...FESTIVAL_TURNED.flatMap((turned) =>
      turnedBounds({ ...turned, parts: turned.parts.filter((p) => !NO_ROOM_TAKEN.test(p.name)) }),
    ),
  ],
};

/**
 * How far a point is from a piece of ground.
 *
 * @param at - the point
 * @param outline - the ground's corners
 * @returns how far off its edge the point is, 0 on it
 */
function offPlot(at: Spot, outline: readonly Spot[]): number {
  const sides = outline.map((a, i) => ({ a, b: outline[(i + 1) % outline.length] }));
  const inside =
    sides.filter(({ a, b }) => a.z > at.z !== b.z > at.z && at.x < a.x + ((at.z - a.z) / (b.z - a.z)) * (b.x - a.x))
      .length %
      2 ===
    1;
  const off = sides.map(({ a, b }) => {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const share = ((at.x - a.x) * dx + (at.z - a.z) * dz) / (dx * dx + dz * dz || 1);
    const along = Math.min(Math.max(share, 0), 1);
    return Math.hypot(at.x - a.x - along * dx, at.z - a.z - along * dz);
  });
  return inside ? 0 : Math.min(...off);
}

/**
 * Whether there is room for something round on the ground.
 *
 * @param at - its middle
 * @param r - how much room it needs all round
 * @returns whether nothing else is there and it is on the ground there is
 */
function free(at: Spot, r: number): boolean {
  const { min, max } = FESTIVAL_GROUND;
  return (
    at.x - r > min.x &&
    at.x + r < max.x &&
    at.z - r > min.z &&
    at.z + r < max.z &&
    TAKEN.boxes.every((b) => at.x + r < b.min.x || at.x - r > b.max.x || at.z + r < b.min.z || at.z - r > b.max.z) &&
    TAKEN.plots.every((outline) => offPlot(at, outline) > r)
  );
}

/**
 * The big trees along the stream.
 *
 * @returns their parts
 */
function wood(): BoxPart[] {
  const { rows, every, trunk, crown, vary, stray, clear } = WOOD;
  return rows.flatMap((row, k) =>
    Array.from({ length: Math.floor((row.to - row.from) / every) + 1 }, (_, i): BoxPart[] => {
      const size = 1 + vary * strewn(i, k);
      // (every other row stands in the gaps of the one before)
      const along = row.from + (i + (k % 2) / 2) * every;
      const at = stream.world(row.x + stray * strewn(i, k + rows.length), along + stray * strewn(k, i));
      const room = crown.r * size + clear;
      return free(at, room)
        ? outsideTree(
            `outside-wood-${k + 1}-${i + 1}`,
            at,
            { r: trunk.r * size, h: trunk.h * size },
            { r: crown.r * size, h: crown.h * size },
          )
        : [];
    }).flat(),
  );
}

/**
 * A bush.
 *
 * @param name - its name
 * @param material - its leaves
 * @param at - where it stands
 * @param r - its radius
 * @param h - how high it is
 * @param from - what it stands on
 * @returns the part
 */
function bush(name: string, material: BoxMaterial, at: Spot, r: number, h: number, from = GROUND): BoxPart {
  return {
    kind: "lathe",
    name,
    material,
    axis: "y",
    profile: BUSH_SHAPE.map((p) => ({ r: p.r * r, along: p.at * h })),
    position: { ...at, y: from },
  };
}

/**
 * The bushes on the stream's banks.
 *
 * @returns them
 */
function bushes(): BoxPart[] {
  const { out, from, to, every, r, h, vary, stray, clear, looks } = BUSHES;
  return [-1, 1].flatMap((side, k) =>
    Array.from({ length: Math.floor((to - from) / every) + 1 }, (_, i): BoxPart[] => {
      const size = 1 + vary * strewn(i, k);
      const at = stream.world(
        side * (stream.half + out + r * size + stray * strewn(i, k + 2)),
        from + i * every + stray * strewn(k, i),
      );
      return free(at, r * size + clear)
        ? [bush(`outside-bush-${k + 1}-${i + 1}`, looks[(i + k) % looks.length], at, r * size, h * size)]
        : [];
    }).flat(),
  );
}

/**
 * The thicket on the bank's slope behind the fences.
 *
 * @returns its bushes
 */
function thicket(): BoxPart[] {
  const { from, to, every, r, h, vary, stray } = THICKET;
  const { looks } = BUSHES;
  return Array.from({ length: Math.floor((to - from) / every) + 1 }, (_, i) => {
    const size = 1 + vary * strewn(i, 1);
    const inside = THICKET.in + stray * strewn(i, 2);
    const at = stream.world(stream.half - inside, from + i * every);
    const foot = GROUND - stream.depth(inside);
    return bush(`outside-thicket-${i + 1}`, looks[i % looks.length], at, r * size, h * size, foot);
  });
}

/**
 * The stakes that hold a young tree.
 *
 * @param name - the tree's name
 * @param at - where it stands
 * @param foot - the ground's height
 * @returns their parts
 */
function stakes(name: string, at: Spot, foot: number): BoxPart[] {
  const { count, out, h, r, rail } = STAKES;
  const places = Array.from({ length: count }, (_, i): Spot => {
    const angle = (2 * Math.PI * i) / count;
    return { x: at.x + out * Math.cos(angle), z: at.z + out * Math.sin(angle) };
  });
  return places.flatMap((place, i) => [
    post(`${name}-stake-${i + 1}`, "barkBrown", place, foot, foot + h, r),
    bar(
      `${name}-stake-rail-${i + 1}`,
      "barkBrown",
      { ...place, y: foot + h - r },
      { ...places[(i + 1) % count], y: foot + h - r },
      rail,
    ),
  ]);
}

/**
 * The low plants in the bed at the car park's far end, but where its stones
 * lie.
 *
 * @returns them
 */
function bedPlants(): BoxPart[] {
  const { from, to, every, up, stray, rows } = BED;
  const stones = FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-park-end-(rock|tuft)/.test(p.name)).map(partBounds);
  return rows.flatMap(({ z, r, h, look }, k) =>
    Array.from({ length: Math.floor((to - from) / every) + 1 }, (_, i): BoxPart[] => {
      const at: Spot = { x: from + i * every + stray * strewn(i, k), z: z + stray * strewn(k, i) };
      const clear = stones.every(
        ({ min, max }) => at.x + r < min.x || at.x - r > max.x || at.z + r < min.z || at.z - r > max.z,
      );
      return clear ? [bush(`outside-bed-plant-${k + 1}-${i + 1}`, look, at, r, h, GROUND + up)] : [];
    }).flat(),
  );
}

/**
 * The young trees between the rows of bays, and the shrubs in pots on both
 * sides of the entrance from the street beside the tent.
 *
 * @returns their parts
 */
function carParkGreen(): BoxPart[] {
  const { trunk, crown } = YOUNG;
  const { out, aside, pot, shrub } = POTS;
  return [
    ...YOUNG.at.flatMap((at, i) => [
      ...outsideTree(`outside-young-tree-${i + 1}`, at, trunk, crown),
      ...stakes(`outside-young-tree-${i + 1}`, at, GROUND),
    ]),
    ...CORNER_BUSHES.map(({ x, z, r, h }, i) =>
      bush(`outside-corner-bush-${i + 1}`, BUSHES.looks[i % BUSHES.looks.length], { x, z }, r, h),
    ),
    ...bedPlants(),
    ...[-1, 1].flatMap((side, i) => {
      const at: Spot = { x: wall + out, z: entrance.z + side * (entrance.w / 2 + aside) };
      return [
        post(`outside-pot-${i + 1}`, "charcoal", at, GROUND, GROUND + pot.h, pot.r),
        bush(`outside-pot-shrub-${i + 1}`, "hedge", at, shrub.r, shrub.h, GROUND + pot.h),
      ];
    }),
  ];
}

/**
 * The way in's rounded corners at the street: tarmac over the pavement's
 * corner, a light kerb along the curve.
 *
 * @returns their parts
 */
function streetCorners(): BoxPart[] {
  const { r, steps, h, kerb, over } = CORNER;
  return [
    { x: way.from, side: -1 },
    { x: way.to, side: 1 },
  ].flatMap(({ x, side }, i): BoxPart[] => {
    const middle = x + side * r;
    // (a quarter circle from the way's edge round to the street's kerb, which it follows aslant)
    const curve = (radius: number): Spot[] =>
      Array.from({ length: steps + 1 }, (_, k) => {
        const angle = ((k / steps) * Math.PI) / 2;
        const at = middle - side * radius * Math.cos(angle);
        return { x: at, z: streetAt(at) - r + radius * Math.sin(angle) };
      });
    const flat = (part: string, material: BoxMaterial, outline: Spot[], top: number): BoxPart => ({
      kind: "flat",
      name: `outside-corner-${i + 1}-${part}`,
      material,
      thickness: h,
      outline,
      position: { x: 0, y: paved + top - h / 2, z: 0 },
    });
    return [
      flat("tarmac", "asphalt", [...curve(r), { x, z: streetAt(x) }], over),
      flat("kerb", "concrete", [...curve(r), ...curve(r - kerb).reverse()], over + h),
    ];
  });
}

/**
 * How far a stripe of the forecourt reaches away from the car park: before the
 * home's side far on, elsewhere as wide as it is.
 *
 * @param i - which stripe, from the home on
 * @param z - where along the tent
 * @returns its edge there
 */
function forecourtEdge(i: number, z: number): number {
  const { wide, edge, aslant } = FORECOURT;
  return i < wide.count ? Math.min(wide.from.x + (z - wide.from.z) / wide.rise, wide.end) : edge + aslant * z;
}

/**
 * The home's striped forecourt, running gently down to the pavement at the
 * street, with its young trees and benches, and the stairs up to it.
 *
 * @returns its parts
 */
function forecourt(): BoxPart[] {
  const { x, far, count, h, stripe, trees, benches, stairs } = FORECOURT;
  const top = GROUND + bank.h;
  const flat = (name: string, material: BoxMaterial, outline: Spot[], t: number, y: number): BoxPart => ({
    kind: "flat",
    name,
    material,
    thickness: t,
    outline,
    position: { x: 0, y: y + t / 2, z: 0 },
  });
  // a field of it: level as far as the higher ground is, then aslant down towards the street
  const field = (name: string, material: BoxMaterial, outline: Spot[], t: number, over: number): BoxPart =>
    outline.some((p) => p.z > bank.street.edge)
      ? {
          kind: "quad",
          name,
          material,
          points: outline.map((p) => ({ ...p, y: GROUND + homeRiseAt(p.x, p.z, bank) })).reverse(),
          position: { x: 0, y: over + t, z: 0 },
        }
      : flat(name, material, outline, t, top + over);
  const end = far + count * stripe.every;
  const run = (bank.edge - bank.foot) / stairs.steps;
  const landing = x - bank.edge;
  return [
    ...Array.from({ length: count }, (_, i) => {
      const z = far + i * stripe.every;
      const across = (to: number): Spot[] => [
        { x, z },
        { x: forecourtEdge(i, z), z },
        { x: forecourtEdge(i, to), z: to },
        { x, z: to },
      ];
      return [
        field(`outside-forecourt-${i + 1}`, "paving", across(z + stripe.every), h, 0),
        field(`outside-forecourt-stripe-${i + 1}`, "crateGrey", across(z + stripe.w), stripe.h, h),
      ];
    }).flat(),
    // the last bit, level with the pavement
    ribbon("outside-forecourt-foot", "paving", [x, forecourtEdge(count, end)], [() => end, STREET.inner], GROUND, h),
    // (they stand as much higher as the ground there)
    ...trees.at.flatMap(({ z }, i) =>
      outsideTree(`outside-forecourt-tree-${i + 1}`, { x: trees.x, z }, YOUNG.trunk, YOUNG.crown).map((p) => ({
        ...p,
        position: { ...p.position, y: p.position.y + homeRiseAt(trees.x, z, bank) },
      })),
    ),
    ...trees.at.flatMap(({ z }, i) =>
      stakes(`outside-forecourt-tree-${i + 1}`, { x: trees.x, z }, GROUND + homeRiseAt(trees.x, z, bank)),
    ),
    // (a dark seat on two upright plates)
    ...benches.at.flatMap(({ z }, i) => {
      const { l, w, h: high, t } = benches;
      const foot = GROUND + homeRiseAt(benches.x, z + l / 2, bank) + h;
      const name = `outside-forecourt-bench-${i + 1}`;
      return [
        block(`${name}-seat`, "charcoal", { x: benches.x, y: foot + high - t / 2, z }, { w, h: t, d: l }),
        ...[-1, 1].map((side, k) =>
          block(
            `${name}-leg-${k + 1}`,
            "charcoal",
            { x: benches.x, y: foot + (high - t) / 2, z: z + side * (l / 2 - w / 2) },
            { w, h: high - t, d: t },
          ),
        ),
      ];
    }),
    // (the steps up the slope, then a landing over to the forecourt)
    ...Array.from({ length: stairs.steps }, (_, i) => {
      const rise = (bank.h * (i + 1)) / stairs.steps;
      return block(
        `outside-stairs-${i + 1}`,
        "concrete",
        { x: bank.foot + (i + 1 / 2) * run, y: GROUND + (rise + stairs.t) / 2, z: stairs.z },
        { w: run, h: rise + stairs.t, d: stairs.w },
      );
    }),
    block(
      "outside-stairs-landing",
      "concrete",
      { x: bank.edge + landing / 2, y: top + stairs.t / 2, z: stairs.z },
      { w: landing, h: stairs.t, d: stairs.w },
    ),
  ];
}

/** The grounds round the festival tent: trees, bushes, the way in's corners and the home's forecourt. */
export const FESTIVAL_GROUNDS_PARTS: readonly BoxPart[] = [
  ...wood(),
  ...bushes(),
  ...thicket(),
  ...carParkGreen(),
  ...streetCorners(),
  ...forecourt(),
  ...FESTIVAL_ROADSIDE_PARTS,
  ...FESTIVAL_KERB_PARTS,
  ...FESTIVAL_SURROUNDINGS_PARTS,
  ...FESTIVAL_DETAIL_PARTS,
  ...FESTIVAL_PETROL_YARD_PARTS,
  ...FESTIVAL_NEIGHBOUR_GROUND_PARTS,
];
