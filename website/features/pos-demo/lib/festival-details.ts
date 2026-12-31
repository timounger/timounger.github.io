/**
 * More small things round the festival tent, found when going through the
 * aerial photos once more: the drinking fountain on the forecourt of the
 * senior citizens' home with the handrails of the stairs beside it, the paved
 * yard before the kitchen end with its bicycle stands and the standpipe, the
 * lamp behind the tent, the slabs, gratings and the bin on the lawn, the
 * drains in the tarmac and the benches. Measured in the photos, in the
 * scene's centimeters.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, Vec3 } from "./box-model";
import { homeRiseAt } from "./festival-home-ground";
import { block, FESTIVAL_GROUNDS_SPOTS, post, streetLamp } from "./festival-scene";
import { bar, beam, ORIGIN, type Spot } from "./festival-shapes";
import { ribbon, STREET_WIDTH, streetAt } from "./festival-survey";

const { ground: GROUND, paved: PAVED, bank, street: STREET } = FESTIVAL_GROUNDS_SPOTS;

/**
 * The drinking fountain (cm): an upright pointed `stone` as seen from the
 * side (z along it, `t` thick), the light `slab` it stands on with the
 * drain's grating before it, and the `spout` with its button over that.
 */
const FOUNTAIN = {
  at: { x: 4492, z: -1742 },
  stone: {
    t: 24,
    rounding: 3,
    outline: [
      { z: -24, y: 0 },
      { z: 24, y: 0 },
      { z: 22, y: 62 },
      { z: 12, y: 118 },
      { z: -3, y: 146 },
      { z: -13, y: 116 },
      { z: -22, y: 58 },
    ],
  },
  slab: { from: 4456, to: 4640, w: 126, h: 1.2 },
  drain: { off: 58, s: 64, h: 1.6, bars: 7, bar: 4 },
  spout: { up: 88, out: 16, down: 7, r: 1.6 },
  button: { up: 98, r: 3, t: 2 },
};

/**
 * The handrails either side of the stairs up to the forecourt (cm): `in` from
 * their sides, `high` over the slope, one more `mid` way up; the light slab
 * across the stairs' upper end.
 */
const STAIRS = { z: -1560, w: 220, in: 6, high: 90, mid: 48, r: 2, beyond: 25, slab: { from: 4450, to: 4512, h: 1 } };

/** The trolley under its blue tarpaulin at the stairs' foot (cm). */
const TROLLEY = { at: { x: 4120, z: -1772 }, l: 110, w: 70, up: 18, h: 12, load: { l: 84, w: 58, h: 52 }, wheel: 9 };

/**
 * The yard before the kitchen end (cm): gravel beside the tent, from the
 * stream's side to the transformer light concrete, past it tarmac; all of it
 * up to the pavement (or as far as said).
 */
const YARD = {
  from: 531,
  gravel: { from: -640, to: 835, h: 0.3 },
  fields: [
    { name: "slab", material: "paving", from: -600, to: 60, near: 625 },
    { name: "tarmac", material: "asphalt", from: 300, to: 835, near: 655 },
    { name: "front", material: "asphalt", from: 60, to: 300, near: 850 },
  ] as { name: string; material: BoxMaterial; from: number; to: number; near: number }[],
  h: 0.6,
};

/** The bicycle stands in that yard (cm), across it one beside the other. */
const STANDS = { x: [{ at: -375 }, { at: -270 }, { at: -165 }], from: 725, to: 840, h: 85, mid: 42, r: 2.5 };

/** The green standpipe there (cm), its red lever; the metal cover lying beside it. */
const STANDPIPE = { at: { x: -30, z: 862 }, r: 7, h: 95, head: { r: 11, h: 16 }, lever: { l: 34, r: 1.6 } };
const COVER = { at: { x: -10, z: 722 }, w: 62, d: 104, h: 3 };

/** The slatted doors in the transformer house's front (cm): two, light slats across the dark metal. */
const DOORS = { x: [{ at: 137 }, { at: 233 }], z: 844, w: 88, up: 22, h: 92, t: 1.5, slats: 5, slat: 8 };

/** The lamp behind the tent, its head over the beer's trailer. */
const TENT_LAMP: Spot = { x: -1285, z: -1247 };

/** The line of slabs across the lawn to the stream (cm). */
const SLABS = { from: -2400, to: -1675, z: -3100, w: 56, every: 60, gap: 3, h: 1 };

/** The gratings in the lawn by the hedge (cm). */
const DRAINS = {
  lawn: [
    { x: -1385, z: -3960 },
    { x: -1290, z: -4120 },
  ],
  s: 46,
  over: 1,
  bars: 5,
  bar: 4,
};

/**
 * The street drains (cm), as measured in the photos, each right at the kerb,
 * `l` along it and `w` wide: in the gutter along the street's other side
 * (`street`: where across the tent), and along the other tarmac's edges
 * (`edges`: its middle at the `kerb`, the kerb's side seen from it as an angle,
 * `side`, in parts of a turn from +x towards +z). Their iron lies just `over`
 * the paving, the picture (see `drawStreetDrain`) on it.
 */
export const STREET_DRAIN = {
  l: 52,
  w: 36,
  street: [{ x: -2450 }, { x: 1488 }, { x: 4048 }],
  edges: [
    { kerb: { x: 1400.4, z: -1370 }, side: 0.5 },
    { kerb: { x: 2400, z: -4630 }, side: 0.742 },
    { kerb: { x: 3066, z: 645 }, side: 0.25 },
    { kerb: { x: 3861.5, z: -5293 }, side: 0.541 },
    { kerb: { x: 2911, z: 2264 }, side: 0.5 },
  ],
  over: { iron: 0.05, face: 0.25 },
};

/** The litter bin by the big tree (cm). */
const BIN = { at: { x: -1950, z: -3565 }, r: 3, h: 105, box: { w: 34, d: 28, h: 52, up: 48 } };

/** The benches with a back (cm), seen from the front from their left to their right end: on the gravel bays and by the home. */
const BENCHES: { ends: [Spot, Spot] }[] = [
  {
    ends: [
      { x: 3890, z: -5465 },
      { x: 3790, z: -5655 },
    ],
  },
];
const BENCH = { seat: { h: 43, t: 5, d: 42 }, back: { from: 54, h: 32, t: 4, off: 24 }, leg: { in: 22, t: 6 } };

/** The white name board before the home's entrance (cm), and the planter at its corner. */
const NAME_BOARD = { at: { x: 4868, z: -2900 }, w: 58, h: 205, t: 14, stripe: { up: 160, h: 18 } };

/** All of it. */
export const FESTIVAL_DETAIL_PARTS: readonly BoxPart[] = [
  ...fountain(),
  ...handrails(),
  ...trolley(),
  ...kitchenYard(),
  ...streetLamp("outside-tent-lamp", TENT_LAMP, GROUND, 1),
  ...slabs(),
  ...drains(),
  ...bin(),
  ...BENCHES.flatMap(({ ends }, i) => bench(`outside-bench-${i + 1}`, ends, PAVED)),
  ...nameBoard(),
];

/**
 * How high the ground lies somewhere on the home's side of the car park.
 *
 * @param at - the place
 * @returns its height
 */
function groundAt(at: Spot): number {
  return GROUND + homeRiseAt(at.x, at.z, bank);
}

/**
 * The drinking fountain: the pointed stone, its spout towards the drain.
 *
 * @returns its parts
 */
function fountain(): BoxPart[] {
  const { at, stone, slab, drain, spout, button } = FOUNTAIN;
  const foot = groundAt(at);
  const name = (part: string): string => `outside-fountain-${part}`;
  const face = at.x + stone.t / 2;
  const grate = { x: at.x + drain.off, z: at.z };
  return [
    block(
      name("slab"),
      "plaster",
      { x: (slab.from + slab.to) / 2, y: foot + slab.h / 2, z: at.z },
      { w: slab.to - slab.from, h: slab.h, d: slab.w },
    ),
    {
      kind: "profile",
      name: name("stone"),
      material: "concrete",
      thickness: stone.t,
      outline: stone.outline,
      rounding: stone.rounding,
      position: { x: at.x, y: foot, z: at.z },
    },
    ...grating(name("drain"), grate, drain.s, foot, drain.h, drain),
    {
      kind: "tube",
      name: name("spout"),
      material: "stainless",
      radius: spout.r,
      points: [
        { x: face - spout.r, y: spout.up, z: 0 },
        { x: face + spout.out, y: spout.up, z: 0 },
        { x: face + spout.out, y: spout.up - spout.down, z: 0 },
      ],
      position: { x: 0, y: foot, z: at.z },
    },
    {
      kind: "cylinder",
      name: name("button"),
      material: "stainless",
      axis: "x",
      radius: button.r,
      length: button.t,
      position: { x: face + button.t / 2, y: foot + button.up, z: at.z },
    },
  ];
}

/**
 * A grating in the ground: a dark hole, light bars across it.
 *
 * @param name - the start of its parts' names
 * @param at - its middle
 * @param s - how wide it is
 * @param from - the ground's height
 * @param h - how far it stands over that
 * @param bars - its bars
 * @param bars.bars - how many
 * @param bars.bar - how wide each is
 * @returns its parts
 */
function grating(
  name: string,
  at: Spot,
  s: number,
  from: number,
  h: number,
  { bars, bar: w }: { bars: number; bar: number },
): BoxPart[] {
  const hole = h / 2;
  return [
    block(name, "charcoal", { ...at, y: from + hole / 2 }, { w: s, h: hole, d: s }),
    ...Array.from({ length: bars }, (_, i) =>
      block(
        `${name}-bar-${i + 1}`,
        "walkTarmac",
        { x: at.x, y: from + h / 2, z: at.z - s / 2 + w / 2 + (i * (s - w)) / (bars - 1) },
        { w: s, h, d: w },
      ),
    ),
  ];
}

/**
 * The handrails of the stairs up to the forecourt, and the light slab at
 * their upper end.
 *
 * @returns their parts
 */
function handrails(): BoxPart[] {
  const { z, w, in: inside, high, mid, r, beyond, slab } = STAIRS;
  const [low, top] = [
    { x: bank.foot + beyond, y: groundAt({ x: bank.foot + beyond, z }) },
    { x: bank.edge, y: GROUND + bank.h },
  ];
  return [
    ...[-1, 1].flatMap((side, i): BoxPart[] => {
      const at = z + side * (w / 2 - inside);
      const name = `outside-stair-rail-${i + 1}`;
      const over = (p: { x: number; y: number }, up: number): Vec3 => ({ x: p.x, y: p.y + up, z: at });
      return [
        bar(`${name}-low`, "stainless", over(low, 0), over(low, high), r),
        bar(`${name}-top`, "stainless", over(top, 0), over(top, high), r),
        bar(`${name}-hand`, "stainless", over(low, high), over(top, high), r),
        bar(`${name}-mid`, "stainless", over(low, mid), over(top, mid), r),
      ];
    }),
    block(
      "outside-stair-slab",
      "plaster",
      { x: (slab.from + slab.to) / 2, y: GROUND + bank.h + slab.h / 2, z },
      { w: slab.to - slab.from, h: slab.h, d: w },
    ),
  ];
}

/**
 * The trolley at the stairs' foot under its blue tarpaulin.
 *
 * @returns its parts
 */
function trolley(): BoxPart[] {
  const { at, l, w, up, h, load, wheel } = TROLLEY;
  const floor = PAVED + up + h;
  return [
    block("outside-trolley-bed", "charcoal", { ...at, y: floor - h / 2 }, { w: l, h, d: w }),
    {
      kind: "lathe",
      name: "outside-trolley-load",
      material: "tagBlue",
      axis: "y",
      profile: [
        { r: load.w / 2, along: 0 },
        { r: load.w / 2 + h / 2, along: load.h / 2 },
        { r: load.w / 2 - h, along: load.h },
        { r: 0, along: load.h + h / 2 },
      ],
      position: { ...at, y: floor },
    },
    ...[-1, 1].flatMap((side, i) =>
      [-1, 1].map((way, k): BoxPart => ({
        kind: "cylinder",
        name: `outside-trolley-wheel-${2 * i + k + 1}`,
        material: "rubber",
        radius: wheel,
        length: h / 2,
        position: { x: at.x + side * (l / 2 - wheel), y: PAVED + wheel, z: at.z + way * (w / 2 - h / 2) },
      })),
    ),
  ];
}

/**
 * The yard before the kitchen end: its grounds and what stands on them.
 *
 * @returns its parts
 */
function kitchenYard(): BoxPart[] {
  const { from, gravel, fields, h } = YARD;
  const { x, from: near, to: far, h: high, mid, r } = STANDS;
  const { at: pipe, head, lever } = STANDPIPE;
  const top = GROUND + h;
  const crown = top + STANDPIPE.h + head.h;
  return [
    ribbon("outside-kitchen-gravel", "gravel", [gravel.from, gravel.to], [() => from, STREET.inner], GROUND, gravel.h),
    ...fields.map((field) =>
      ribbon(
        `outside-kitchen-${field.name}`,
        field.material,
        [field.from, field.to],
        [() => field.near, STREET.inner],
        GROUND,
        h,
      ),
    ),
    ...x.flatMap(({ at }, i): BoxPart[] => [
      {
        kind: "tube",
        name: `outside-kitchen-stand-${i + 1}`,
        material: "stainless",
        radius: r,
        points: [
          { x: at, y: r, z: near },
          { x: at, y: high, z: near },
          { x: at, y: high, z: far },
          { x: at, y: r, z: far },
        ],
        position: { x: 0, y: top, z: 0 },
      },
      bar(
        `outside-kitchen-stand-${i + 1}-mid`,
        "stainless",
        { x: at, y: top + mid, z: near },
        { x: at, y: top + mid, z: far },
        r,
      ),
    ]),
    post("outside-standpipe", "tarpGreen", pipe, top, top + STANDPIPE.h, STANDPIPE.r),
    post("outside-standpipe-head", "tarpGreen", pipe, top + STANDPIPE.h, crown, head.r),
    bar(
      "outside-standpipe-lever",
      "tagRed",
      { ...pipe, y: crown },
      { x: pipe.x + lever.l, y: crown + head.r, z: pipe.z },
      lever.r,
    ),
    block(
      "outside-kitchen-cover",
      "steelSheet",
      { ...COVER.at, y: top + COVER.h / 2 },
      { w: COVER.w, h: COVER.h, d: COVER.d },
    ),
    ...louvres(),
  ];
}

/**
 * The slatted doors of the transformer house.
 *
 * @returns their parts
 */
function louvres(): BoxPart[] {
  const { x, z, w, up, h, t, slats, slat } = DOORS;
  return x.flatMap(({ at }, i) => {
    const name = `outside-transformer-door-${i + 1}`;
    return [
      block(name, "charcoal", { x: at, y: GROUND + up + h / 2, z: z + t / 2 }, { w, h, d: t }),
      ...Array.from({ length: slats }, (_, k) =>
        block(
          `${name}-slat-${k + 1}`,
          "sumupWhite",
          { x: at, y: GROUND + up + ((k + 1) * h) / (slats + 1), z: z + t },
          { w: w - slat, h: slat, d: t },
        ),
      ),
    ];
  });
}

/**
 * The line of slabs across the lawn.
 *
 * @returns the slabs
 */
function slabs(): BoxPart[] {
  const { from, to, z, w, every, gap, h } = SLABS;
  return Array.from({ length: Math.floor((to - from) / every) }, (_, i) =>
    block(
      `outside-lawn-slab-${i + 1}`,
      "paving",
      { x: to - (i + 1 / 2) * every, y: GROUND + h / 2, z },
      { w: every - gap, h, d: w },
    ),
  );
}

/**
 * A street drain right at a kerb.
 *
 * @param name - the start of its parts' names
 * @param kerb - the middle of its edge at the kerb
 * @param side - which way the kerb is, seen from it (radians from +x towards +z)
 * @returns its parts
 */
function streetDrain(name: string, kerb: Spot, side: number): BoxPart[] {
  const { l, w, over } = STREET_DRAIN;
  const to = { x: Math.cos(side), z: Math.sin(side) };
  // a point so far to the right of its middle, seen looking at the kerb, and so far before the kerb
  const at = (right: number, before: number): Spot => ({
    x: kerb.x - to.z * right - to.x * before,
    z: kerb.z + to.x * right - to.z * before,
  });
  const corners = [at(-l / 2, w), at(l / 2, w), at(l / 2, 0), at(-l / 2, 0)];
  const h = PAVED + over.iron - GROUND;
  return [
    {
      kind: "flat",
      name: `${name}-iron`,
      material: "walkTarmac",
      thickness: h,
      outline: corners,
      position: { x: 0, y: GROUND + h / 2, z: 0 },
    },
    {
      kind: "quad",
      name: `${name}-face`,
      material: "streetDrain",
      picture: true,
      points: corners.map((p) => ({ ...p, y: PAVED + over.face })),
      position: ORIGIN,
    },
  ];
}

/**
 * The gratings in the lawn and the street drains.
 *
 * @returns their parts
 */
function drains(): BoxPart[] {
  const { lawn, s, over } = DRAINS;
  const { street, edges } = STREET_DRAIN;
  const places = [
    ...street.map(({ x }) => {
      const slope = streetAt(x + 1) - streetAt(x);
      return { kerb: { x, z: streetAt(x) + STREET_WIDTH }, side: Math.atan2(1, -slope) };
    }),
    ...edges.map(({ kerb, side }) => ({ kerb, side: side * 2 * Math.PI })),
  ];
  return [
    ...lawn.flatMap((at, i) => grating(`outside-lawn-grating-${i + 1}`, at, s, GROUND, over, DRAINS)),
    ...places.flatMap(({ kerb, side }, i) => streetDrain(`outside-drain-${i + 1}`, kerb, side)),
  ];
}

/**
 * The litter bin by the big tree.
 *
 * @returns its parts
 */
function bin(): BoxPart[] {
  const { at, r, h, box } = BIN;
  return [
    post("outside-bin-post", "stainless", at, GROUND, GROUND + h, r),
    block(
      "outside-bin",
      "crateGrey",
      { x: at.x, y: GROUND + box.up + box.h / 2, z: at.z + box.d / 2 + r },
      { w: box.w, h: box.h, d: box.d },
    ),
  ];
}

/**
 * A wooden bench with a back, any way round.
 *
 * @param name - the start of its parts' names
 * @param ends - its left and its right end as seen from its front
 * @param foot - the ground's height
 * @returns its parts
 */
function bench(name: string, ends: [Spot, Spot], foot: number): BoxPart[] {
  const { seat, back, leg } = BENCH;
  const [a, b] = ends;
  const l = Math.hypot(b.x - a.x, b.z - a.z);
  const along = { x: (b.x - a.x) / l, z: (b.z - a.z) / l };
  // (so far along it from its left end, so far behind its middle)
  const at = (by: number, behind = 0): Spot => ({
    x: a.x + along.x * by + along.z * behind,
    z: a.z + along.z * by - along.x * behind,
  });
  return [
    beam(`${name}-seat`, "beechWood", ends, foot + seat.h, seat.t, seat.d),
    beam(`${name}-back`, "beechWood", [at(0, back.off), at(l, back.off)], foot + back.from, back.h, back.t),
    ...[leg.in, l - leg.in].map((by, i) =>
      beam(`${name}-leg-${i + 1}`, "charcoal", [at(by, -seat.d / 2 + leg.t), at(by, back.off)], foot, seat.h, leg.t),
    ),
  ];
}

/**
 * The white name board before the home's entrance, a blue stripe across it
 * (what is written there cannot be read in the photos).
 *
 * @returns its parts
 */
function nameBoard(): BoxPart[] {
  const { at, w, h, t, stripe } = NAME_BOARD;
  const foot = groundAt(at);
  return [
    block("outside-name-board", "sumupWhite", { ...at, y: foot + h / 2 }, { w, h, d: t }),
    block("outside-name-board-stripe", "tagBlue", { ...at, y: foot + stripe.up }, { w: w + 1, h: stripe.h, d: t + 1 }),
  ];
}
