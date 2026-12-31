/**
 * The bank on the tent's side of the street beyond the stream, measured from
 * the aerial photos and the photos from the street: the white flat-roofed
 * building with its broad roof edge, the balcony round its corner, the round
 * stair tower at its back and the lower part with the solar panels; before it
 * the entrance under a curved canopy, broad steps, a ramp and the tree behind
 * its concrete wall; beside it the car park with a row of cars before the
 * hedges and one towards the stream. In its own frame: its origin is the roof's
 * back corner towards the stream, x towards the stream, z towards the street.
 * The building's side away from the stream is hardly to be seen in the photos.
 *
 * @module
 */
import type { BoxMaterial, BoxPart } from "./box-model";
import { followed, meets, onWall, slab, solid, windowIn, type Reach, type Wall } from "./festival-houses";
import { block, ellipsoid, FESTIVAL_GROUNDS_SPOTS, outsideTree, post } from "./festival-scene";
import type { Placement, TurnedParts } from "./festival-scene";
import { bar, beam, between, ORIGIN, type Spot } from "./festival-shapes";

const { ground: GROUND, street: STREET } = FESTIVAL_GROUNDS_SPOTS;

/** Where the roof's back corner towards the stream is and how the bank is turned, as measured. */
export const BANK_FRAME: Placement = { x: -5812, y: 0, z: -289, turn: 0.334 };

/** The heights from the ground: the ground floor's floor, the balcony's slab and parapet, the roof's broad edge. */
const UP = { floor: 70, slab: { from: 372, to: 392 }, parapet: { from: 372, to: 518 }, roof: { from: 680, to: 800 } };

/** The round stair tower's corners at the back, part of every floor. */
const TOWER: readonly Spot[] = [
  { x: -560, z: -330 },
  { x: -580, z: -368 },
  { x: -620, z: -390 },
  { x: -940, z: -390 },
  { x: -995, z: -372 },
  { x: -1030, z: -330 },
  { x: -1040, z: -300 },
];

/** The outlines: the ground floor, the upper floor and the roof, from the front corner towards the stream round. */
const PLANS: Record<"ground" | "upper" | "roof", readonly Spot[]> = {
  ground: [
    { x: -60, z: 1260 },
    { x: -60, z: 30 },
    { x: -560, z: 30 },
    ...TOWER,
    { x: -1040, z: -170 },
    { x: -1850, z: -170 },
    { x: -1850, z: 330 },
    { x: -1330, z: 330 },
    { x: -1330, z: 1150 },
    { x: -560, z: 1150 },
    { x: -560, z: 1260 },
  ],
  upper: [
    { x: -130, z: 1100 },
    { x: -130, z: 130 },
    { x: -560, z: 130 },
    ...TOWER,
    { x: -1040, z: -170 },
    { x: -1820, z: -170 },
    { x: -1820, z: 300 },
    { x: -1170, z: 300 },
    { x: -1170, z: 1000 },
    { x: -560, z: 1000 },
    { x: -560, z: 1100 },
  ],
  roof: [
    { x: 0, z: 1377 },
    { x: 0, z: 0 },
    { x: -560, z: 0 },
    ...TOWER,
    { x: -1950, z: -300 },
    { x: -1950, z: 420 },
    { x: -1300, z: 420 },
    { x: -1300, z: 1110 },
    { x: -560, z: 1110 },
    { x: -560, z: 1377 },
  ],
};

/** The dark gravel on the roof within its rim: rectangles side by side, a thin layer. */
const ROOF_GRAVEL: readonly { across: Reach; along: Reach }[] = [
  { across: { from: -560, to: -35 }, along: { from: 35, to: 1342 } },
  { across: { from: -1265, to: -560 }, along: { from: -300, to: 1075 } },
  { across: { from: -1915, to: -1265 }, along: { from: -265, to: 385 } },
];
const GRAVEL_H = 3;

/** On the roof: the dark bars across it (rows of them, `every` so far along), the round domes, the chimneys. */
const BARS: readonly { across: Reach; first: number; every: number; count: number }[] = [
  { across: { from: -470, to: -110 }, first: 560, every: 150, count: 5 },
  { across: { from: -1090, to: -680 }, first: 130, every: 150, count: 6 },
  { across: { from: -1800, to: -1450 }, first: -150, every: 150, count: 3 },
];
const BAR = { w: 16, h: 24 };
const DOMES: readonly Spot[] = [
  { x: -300, z: 330 },
  { x: -400, z: 250 },
  { x: -330, z: 120 },
  { x: -480, z: 60 },
  { x: -620, z: 60 },
  { x: -760, z: -180 },
];
const DOME = { r: 32, h: 24 };
const CHIMNEYS: readonly (Spot & { w: number; h: number; look: BoxMaterial })[] = [
  { x: -200, z: 420, w: 62, h: 130, look: "stainless" },
  { x: -170, z: 130, w: 66, h: 100, look: "charcoal" },
];
const CHIMNEY_CAP = { over: 8, h: 10 };

/** The balconies' floors: round the corner towards the stream, the lower terrace on the other side, the one at the back. */
const BALCONIES: readonly (readonly Spot[])[] = [
  [
    { x: 90, z: 1380 },
    { x: 90, z: -60 },
    { x: -560, z: -60 },
    { x: -560, z: 1380 },
  ],
  [
    { x: -560, z: 1250 },
    { x: -560, z: 300 },
    { x: -1400, z: 300 },
    { x: -1400, z: 1250 },
  ],
  [
    { x: -1040, z: -170 },
    { x: -1040, z: -315 },
    { x: -1980, z: -315 },
    { x: -1980, z: -170 },
  ],
];

/** Their parapets, each along a line, `t` thick. */
const PARAPETS: readonly [Spot, Spot][] = [
  [
    { x: -566, z: 1380 },
    { x: 96, z: 1380 },
  ],
  [
    { x: 90, z: 1374 },
    { x: 90, z: -54 },
  ],
  [
    { x: 96, z: -60 },
    { x: -560, z: -60 },
  ],
  [
    { x: -566, z: 1250 },
    { x: -1406, z: 1250 },
  ],
  [
    { x: -1400, z: 1244 },
    { x: -1400, z: 300 },
  ],
  [
    { x: -1040, z: -315 },
    { x: -1986, z: -315 },
  ],
  [
    { x: -1980, z: -309 },
    { x: -1980, z: -170 },
  ],
];
const PARAPET_T = 12;

/** The flower boxes on the balcony's parapet: their places, their flowers' colours in turn. */
const FLOWERS = {
  front: { z: 1366, x: { from: -520, every: 44, count: 13 } },
  side: { x: 76, z: { from: 900, every: 44, count: 10 } },
  r: 27,
  h: 32,
  looks: [
    { look: "leavesDark" },
    { look: "tagRed" },
    { look: "leavesDark" },
    { look: "lindenLeaves" },
    { look: "stationOrange" },
  ],
};

/** The solar panels: on the roof's edge and on the lower terrace's parapet, each row side by side on a wall. */
const SOLAR: readonly { at: number; from: number; to: number; up: Reach }[] = [
  { at: 1110, from: -1290, to: -600, up: { from: 700, to: 790 } },
  { at: 1256, from: -1395, to: -600, up: { from: 412, to: 508 } },
];
const SOLAR_PANELS = { count: 5, gap: 8, t: 5 };

/** The windows, row by row: the wall, the floor they are on, where the first one is, how far apart how many. */
const WINDOWS: readonly {
  part: string;
  wall: Wall;
  up: number;
  first: number;
  every: number;
  count: number;
  look: { w: number; h: number; columns: number };
}[] = [
  // towards the stream: the row in the ground floor, the balcony's doors over it
  {
    part: "side",
    wall: { axis: "x", at: -60, way: 1 },
    up: 150,
    first: 200,
    every: 215,
    count: 5,
    look: { w: 180, h: 170, columns: 2 },
  },
  {
    part: "balcony-side",
    wall: { axis: "x", at: -130, way: 1 },
    up: 480,
    first: 420,
    every: 330,
    count: 2,
    look: { w: 150, h: 125, columns: 1 },
  },
  // towards the street
  {
    part: "front",
    wall: { axis: "z", at: 1260, way: 1 },
    up: 130,
    first: -430,
    every: 240,
    count: 2,
    look: { w: 190, h: 190, columns: 2 },
  },
  {
    part: "balcony-front",
    wall: { axis: "z", at: 1100, way: 1 },
    up: 400,
    first: -430,
    every: 210,
    count: 2,
    look: { w: 180, h: 225, columns: 2 },
  },
  {
    part: "terrace-front",
    wall: { axis: "z", at: 1000, way: 1 },
    up: 400,
    first: -1050,
    every: 260,
    count: 2,
    look: { w: 210, h: 225, columns: 2 },
  },
  // the back
  {
    part: "back",
    wall: { axis: "z", at: -170, way: -1 },
    up: 140,
    first: -1650,
    every: 260,
    count: 3,
    look: { w: 170, h: 150, columns: 2 },
  },
  {
    part: "back-upper",
    wall: { axis: "z", at: -170, way: -1 },
    up: 450,
    first: -1650,
    every: 260,
    count: 3,
    look: { w: 170, h: 150, columns: 2 },
  },
];

/** The stair tower's two round windows. */
const PORTHOLES = { x: -780, r: 38, rim: 7, t: 4, ups: [{ up: 250 }, { up: 540 }] };

/** The glass entrance under the canopy: its panes side by side, the canopy's bow and its thin posts. */
const ENTRANCE = { z: 1150, across: { from: -1310, to: -580 }, to: 325, count: 7, post: 8, t: 4 };
const CANOPY = {
  from: -1290,
  to: -470,
  z: 1250,
  bow: 270,
  up: { from: 328, to: 346 },
  steps: 12,
  post: { r: 5, in: 90, count: 4 },
};

/** The terrace before the entrance and the steps down from it, each lower one further out. */
const TERRACE = { across: { from: -1286, to: -600 }, along: { from: 1150, to: 1740 }, side: { to: -100, z: 1590 } };
const STEPS = { count: 4, rise: 14, tread: 36 };

/**
 * The ramp from the terrace down behind the wall towards the car park, one even
 * slope for wheelchairs: its foot, its upper end, the terrace's corner cut for
 * it; the wall before it with its railing.
 */
const RAMP = {
  foot: [
    { x: -237, z: 2250 },
    { x: -73, z: 2135 },
  ],
  top: [
    { x: -594, z: 1740 },
    { x: -430, z: 1625 },
  ],
  landing: [
    { x: -600, z: 1590 },
    { x: -380, z: 1590 },
    { x: -594, z: 1740 },
    { x: -600, z: 1740 },
  ],
  wall: [
    { x: -596, z: 1760 },
    { x: -230, z: 2280 },
  ] as [Spot, Spot],
  h: 112,
  t: 22,
  rail: { h: 48, r: 2.2, posts: 5 },
};

/** Before the steps: the tree behind its wall, a clipped hedge in a bed of pebbles before the wall. */
const TREE = {
  at: { x: -1035, z: 2130 },
  trunk: { r: 11, h: 190 },
  crown: { r: 185, h: 390 },
  wall: { from: -1205, to: -856 },
  z: { from: 2288, to: 2312 },
  h: 100,
  hedge: { from: -1110, to: -960, d: 60, h: 62 },
  bed: { from: -1135, to: -935, d: 100, h: 2 },
};

/** The bank's sign beside that wall: on its post the cash machine's and the bank's emblem on white. */
const SIGN = {
  x: -838,
  z: 2325,
  r: 3,
  w: 46,
  t: 14,
  up: { from: 88, to: 208 },
  marks: [
    { look: "tagBlue" as BoxMaterial, side: { from: -16, to: 0 }, up: { from: 168, to: 196 } },
    { look: "tagRed" as BoxMaterial, side: { from: 0, to: 16 }, up: { from: 168, to: 196 } },
    { look: "tagBlue" as BoxMaterial, side: { from: -15, to: 15 }, up: { from: 104, to: 118 } },
    { look: "stationOrange" as BoxMaterial, side: { from: -15, to: 15 }, up: { from: 118, to: 130 } },
  ],
};

/** The flag: a blue banner on its pole, white and orange at its foot. */
const FLAG = {
  x: -418,
  z: 2330,
  r: 5,
  h: 820,
  w: 105,
  t: 1.5,
  strips: [
    { look: "tagBlue" as BoxMaterial, up: { from: 500, to: 800 } },
    { look: "sumupWhite" as BoxMaterial, up: { from: 430, to: 500 } },
    { look: "stationOrange" as BoxMaterial, up: { from: 410, to: 430 } },
  ],
};

/** The hedges left of the steps: each along a line, on a low concrete wall. */
const HEDGES: readonly { ends: [Spot, Spot]; wall: number; h: number; t: number }[] = [
  {
    ends: [
      { x: -1335, z: 1780 },
      { x: -1830, z: 1860 },
    ],
    wall: 55,
    h: 60,
    t: 95,
  },
  {
    ends: [
      { x: -1330, z: 2060 },
      { x: -1740, z: 2190 },
    ],
    wall: 8,
    h: 55,
    t: 85,
  },
];

/** The thin posts that keep cars off the forecourt. */
const POSTS = {
  r: 5,
  h: 90,
  at: [
    { x: -690, z: 2380 },
    { x: -520, z: 2420 },
    { x: -330, z: 2400 },
  ],
};

/** The clipped bushes and conifers between the building and the car park. */
const BUSHES: readonly (Spot & { r: number; h: number; look: BoxMaterial })[] = [
  { x: 10, z: 1640, r: 90, h: 120, look: "hedge" },
  { x: 150, z: 1800, r: 95, h: 115, look: "hedge" },
  { x: 120, z: 2010, r: 80, h: 95, look: "hedge" },
  { x: 260, z: 2140, r: 75, h: 90, look: "hedge" },
  { x: 330, z: 1950, r: 100, h: 170, look: "leavesDark" },
  { x: 420, z: 1560, r: 95, h: 330, look: "leavesDark" },
  { x: 440, z: 1240, r: 90, h: 310, look: "leavesDark" },
  { x: 430, z: 930, r: 95, h: 340, look: "leavesDark" },
  { x: 450, z: 620, r: 90, h: 300, look: "leavesDark" },
  { x: 420, z: 300, r: 100, h: 330, look: "leavesDark" },
  { x: 400, z: -20, r: 130, h: 260, look: "lindenLeaves" },
  { x: 210, z: -300, r: 150, h: 280, look: "leavesDark" },
  { x: -180, z: -420, r: 140, h: 250, look: "lindenLeaves" },
];

/** The low hedge along the car park before the row of cars. */
const LOT_HEDGE: { ends: [Spot, Spot]; h: number; t: number } = {
  ends: [
    { x: 900, z: -650 },
    { x: 900, z: 2330 },
  ],
  h: 85,
  t: 110,
};

/** The car park's tarmac from its back end round, up to where its entrance opens to the pavement (`entrance`). */
const LOT: { outline: readonly Spot[]; entrance: Reach } = {
  outline: [
    { x: 2764, z: 2560 },
    { x: 2764, z: 1300 },
    { x: 2550, z: 1150 },
    { x: 2141, z: 1074 },
    { x: 2037, z: -86 },
    { x: 1847, z: -668 },
    { x: 1700, z: -750 },
    { x: 1000, z: -750 },
    { x: 1000, z: 2420 },
    { x: 1450, z: 2420 },
  ],
  entrance: { from: 1450, to: 2170 },
};

/** Its rows of bays: across it the cars' length, from the first line on `every` so far another one. */
const BAYS: readonly { across: Reach; first: number; count: number }[] = [
  { across: { from: 1005, to: 1485 }, first: -640, count: 13 },
  { across: { from: 2280, to: 2760 }, first: 1330, count: 6 },
];
const BAY = { every: 245, w: 10 };

/** The bed at the pavement beside the entrance with its three young trees, each between two stakes. */
const BED = {
  from: 400,
  to: 1440,
  back: 2440,
  in: 25,
  h: 4,
  trees: [{ x: 540 }, { x: 860 }, { x: 1180 }],
  z: 2545,
  trunk: { r: 4, h: 170 },
  crown: { r: 62, h: 400 },
  stake: { r: 3, h: 190, off: 32 },
};

/** The forecourt's paving from the building to the pavement, the dark lines of its bays on its far end. */
const FORECOURT = {
  from: -2700,
  to: -40,
  back: 1120,
  lines: { from: -2640, every: 260, count: 4, l: 480, w: 10, in: 100 },
};

const name = (part: string): string => `outside-bank-${part}`;

const pavement = (from: number, to: number): Spot[] => followed(BANK_FRAME, STREET.inner, from, to);

/**
 * The building's floors, balconies and roof.
 *
 * @returns their parts
 */
function building(): BoxPart[] {
  const top = UP.roof.to;
  const on = { from: top + GRAVEL_H, to: top + GRAVEL_H + BAR.h };
  const { front, side, r, h, looks } = FLOWERS;
  const flowers = [
    ...Array.from({ length: front.x.count }, (_, k) => ({ x: front.x.from + k * front.x.every, z: front.z })),
    ...Array.from({ length: side.z.count }, (_, k) => ({ x: side.x, z: side.z.from + k * side.z.every })),
  ];
  return [
    slab(name("body"), "sumupWhite", PLANS.ground, { from: 0, to: UP.slab.from }),
    slab(name("upper"), "sumupWhite", PLANS.upper, { from: UP.slab.from, to: UP.roof.from }),
    slab(name("roof"), "sumupWhite", PLANS.roof, UP.roof),
    ...ROOF_GRAVEL.map(({ across, along }, k) =>
      solid(name(`roof-gravel-${k + 1}`), "asphalt", across, { from: top, to: top + GRAVEL_H }, along),
    ),
    ...BARS.flatMap(({ across, first, every, count }, row) =>
      Array.from({ length: count }, (_, k) =>
        solid(name(`roof-bar-${row + 1}-${k + 1}`), "charcoal", across, on, {
          from: first + k * every,
          to: first + k * every + BAR.w,
        }),
      ),
    ),
    ...DOMES.map((at, k) =>
      ellipsoid(
        name(`dome-${k + 1}`),
        "sumupWhite",
        { ...at, y: GROUND + top + GRAVEL_H - DOME.h / 2 },
        DOME.r,
        2 * DOME.h,
      ),
    ),
    ...CHIMNEYS.flatMap(({ x, z, w, h: high, look }, k) => [
      block(name(`chimney-${k + 1}`), look, { x, y: GROUND + top + high / 2, z }, { w, h: high, d: w }),
      block(
        name(`chimney-cap-${k + 1}`),
        "sumupWhite",
        { x, y: GROUND + top + high + CHIMNEY_CAP.h / 2, z },
        { w: w + 2 * CHIMNEY_CAP.over, h: CHIMNEY_CAP.h, d: w + 2 * CHIMNEY_CAP.over },
      ),
    ]),
    ...BALCONIES.map((outline, k) => slab(name(`balcony-${k + 1}`), "concrete", outline, UP.slab)),
    ...PARAPETS.map((ends, k) =>
      beam(
        name(`parapet-${k + 1}`),
        "sumupWhite",
        ends,
        GROUND + UP.parapet.from,
        UP.parapet.to - UP.parapet.from,
        PARAPET_T,
      ),
    ),
    ...flowers.map((at, k) =>
      ellipsoid(
        name(`flowers-${k + 1}`),
        looks[k % looks.length].look as BoxMaterial,
        { ...at, y: GROUND + UP.parapet.to - h / 2 },
        r,
        h,
      ),
    ),
    ...SOLAR.flatMap(({ at, from, to, up }, row) => {
      const w = (to - from) / SOLAR_PANELS.count;
      return Array.from({ length: SOLAR_PANELS.count }, (_, k) =>
        onWall(
          name(`solar-${row + 1}-${k + 1}`),
          "charcoal",
          { axis: "z", at, way: 1 },
          { from: from + k * w, to: from + (k + 1) * w - SOLAR_PANELS.gap },
          up,
          { from: 0, to: SOLAR_PANELS.t },
        ),
      );
    }),
    ...WINDOWS.flatMap(({ part, wall, up, first, every, count, look }) =>
      Array.from({ length: count }, (_, k) =>
        windowIn(name(`window-${part}-${k + 1}`), wall, { side: first + k * every, up }, look),
      ).flat(),
    ),
    ...PORTHOLES.ups.flatMap(({ up }, k) => {
      const back = TOWER[2].z;
      const round = (part: string, look: BoxMaterial, radius: number, out: number): BoxPart => ({
        kind: "cylinder",
        name: name(`porthole-${part}${k + 1}`),
        material: look,
        axis: "z",
        radius,
        length: PORTHOLES.t,
        position: { x: PORTHOLES.x, y: GROUND + up, z: back - out },
      });
      return [
        round("rim-", "steelSheet", PORTHOLES.r + PORTHOLES.rim, 0),
        round("", "tentWindow", PORTHOLES.r, PORTHOLES.t / 2),
      ];
    }),
  ];
}

/**
 * The way in: the glass front under the curved canopy, the terrace, the steps
 * and the ramp with its wall.
 *
 * @returns their parts
 */
function entrance(): BoxPart[] {
  const wall: Wall = { axis: "z", at: ENTRANCE.z, way: 1 };
  const pane = (ENTRANCE.across.to - ENTRANCE.across.from) / ENTRANCE.count;
  const half = (CANOPY.to - CANOPY.from) / 2;
  const middle = (CANOPY.to + CANOPY.from) / 2;
  const bow = (across: number, out: number): Spot => ({
    x: middle + across,
    z: CANOPY.z + (CANOPY.bow - out) * Math.sqrt(Math.max(0, 1 - (across / half) ** 2)),
  });
  const { post: pole } = CANOPY;
  const reach = half - pole.in;
  const { across, along, side } = TERRACE;
  const [from, to] = RAMP.wall;
  const railTop = RAMP.h + RAMP.rail.h;
  const at = (spot: Spot, up: number): { x: number; y: number; z: number } => ({ ...spot, y: GROUND + up });
  return [
    ...Array.from({ length: ENTRANCE.count }, (_, k) =>
      onWall(
        name(`entrance-${k + 1}`),
        "denimGrey",
        wall,
        {
          from: ENTRANCE.across.from + k * pane + ENTRANCE.post / 2,
          to: ENTRANCE.across.from + (k + 1) * pane - ENTRANCE.post / 2,
        },
        { from: UP.floor, to: ENTRANCE.to },
        { from: 0, to: ENTRANCE.t },
      ),
    ),
    slab(
      name("canopy"),
      "leverGrey",
      Array.from({ length: CANOPY.steps + 1 }, (_, k) => bow(-half + (2 * half * k) / CANOPY.steps, 0)),
      CANOPY.up,
    ),
    ...Array.from({ length: pole.count }, (_, k) =>
      post(
        name(`canopy-post-${k + 1}`),
        "stainless",
        bow(-reach + (2 * reach * k) / (pole.count - 1), pole.in / 2),
        GROUND + UP.floor,
        GROUND + CANOPY.up.from,
        pole.r,
      ),
    ),
    solid(name("terrace"), "concrete", across, { from: 0, to: UP.floor }, along),
    solid(
      name("terrace-side"),
      "concrete",
      { from: across.to, to: side.to },
      { from: 0, to: UP.floor },
      { from: PLANS.ground[0].z, to: side.z },
    ),
    ...Array.from({ length: STEPS.count }, (_, k) =>
      solid(
        name(`step-${k + 1}`),
        "concrete",
        across,
        { from: 0, to: UP.floor - (k + 1) * STEPS.rise },
        { from: along.to + k * STEPS.tread, to: along.to + (k + 1) * STEPS.tread },
      ),
    ),
    slab(name("terrace-landing"), "concrete", RAMP.landing, { from: 0, to: UP.floor }),
    {
      kind: "quad",
      name: name("ramp"),
      material: "paving",
      points: [
        at(RAMP.foot[0], STREET.h),
        at(RAMP.foot[1], STREET.h),
        at(RAMP.top[1], UP.floor),
        at(RAMP.top[0], UP.floor),
      ],
      position: ORIGIN,
    },
    // (its open side: a face only, nothing to run into beside the slope)
    {
      kind: "quad",
      name: name("side-ramp"),
      material: "concrete",
      points: [at(RAMP.foot[1], 0), at(RAMP.foot[1], STREET.h), at(RAMP.top[1], UP.floor), at(RAMP.top[1], 0)],
      position: ORIGIN,
    },
    beam(name("ramp-wall"), "concrete", RAMP.wall, GROUND, RAMP.h, RAMP.t),
    bar(name("ramp-rail"), "stainless", at(from, railTop), at(to, railTop), RAMP.rail.r),
    ...Array.from({ length: RAMP.rail.posts }, (_, k) =>
      post(
        name(`ramp-rail-post-${k + 1}`),
        "stainless",
        between(from, to, k / (RAMP.rail.posts - 1)),
        GROUND + RAMP.h,
        GROUND + railTop,
        RAMP.rail.r,
      ),
    ),
  ];
}

/**
 * What stands before the building: the paving, the tree behind its wall, the
 * sign, the flag, the hedges and bushes.
 *
 * @returns their parts
 */
function forecourt(): BoxPart[] {
  const { from, to, back, lines } = FORECOURT;
  const { wall, hedge, bed } = TREE;
  const paved = STREET.h;
  const signFront: Wall = { axis: "z", at: SIGN.z + SIGN.t / 2, way: 1 };
  return [
    slab(name("forecourt"), "paving", [...pavement(from, to), { x: to, z: back }, { x: from, z: back }], {
      from: 0,
      to: paved,
    }),
    ...Array.from({ length: lines.count }, (_, k) => {
      const x = lines.from + k * lines.every;
      const { z } = meets(BANK_FRAME, STREET.inner, x);
      return solid(
        name(`forecourt-line-${k + 1}`),
        "crateGrey",
        { from: x, to: x + lines.w },
        { from: paved, to: paved + STREET.line },
        { from: z - lines.in - lines.l, to: z - lines.in },
      );
    }),
    ...outsideTree(name("tree"), TREE.at, TREE.trunk, TREE.crown),
    solid(name("tree-wall"), "concrete", wall, { from: 0, to: TREE.h }, TREE.z),
    solid(name("tree-wall-bed"), "gravel", bed, { from: 0, to: bed.h }, { from: TREE.z.to, to: TREE.z.to + bed.d }),
    solid(
      name("tree-wall-hedge"),
      "hedge",
      hedge,
      { from: 0, to: hedge.h },
      {
        from: TREE.z.to,
        to: TREE.z.to + hedge.d,
      },
    ),
    post(name("sign-post"), "stainless", SIGN, GROUND, GROUND + SIGN.up.from, SIGN.r),
    solid(name("sign"), "sumupWhite", { from: SIGN.x - SIGN.w / 2, to: SIGN.x + SIGN.w / 2 }, SIGN.up, {
      from: SIGN.z - SIGN.t / 2,
      to: SIGN.z + SIGN.t / 2,
    }),
    ...SIGN.marks.map(({ look, side, up }, k) =>
      onWall(name(`sign-mark-${k + 1}`), look, signFront, { from: SIGN.x + side.from, to: SIGN.x + side.to }, up, {
        from: 0,
        to: 1,
      }),
    ),
    post(name("flag-pole"), "stainless", FLAG, GROUND, GROUND + FLAG.h, FLAG.r),
    ...FLAG.strips.map(({ look, up }, k) =>
      solid(name(`flag-${k + 1}`), look, { from: FLAG.x + FLAG.r, to: FLAG.x + FLAG.r + FLAG.w }, up, {
        from: FLAG.z,
        to: FLAG.z + FLAG.t,
      }),
    ),
    ...HEDGES.flatMap(({ ends, wall: low, h, t }, k) => [
      beam(name(`hedge-wall-${k + 1}`), "concrete", ends, GROUND, low, t),
      beam(name(`hedge-${k + 1}`), "hedge", ends, GROUND + low, h, t),
    ]),
    ...POSTS.at.map((at, k) => post(name(`post-${k + 1}`), "leverGrey", at, GROUND, GROUND + POSTS.h, POSTS.r)),
    ...BUSHES.map(({ x, z, r, h, look }, k) => ellipsoid(name(`bush-${k + 1}`), look, { x, y: GROUND, z }, r, h)),
  ];
}

/**
 * The car park beside the building: its tarmac out to the pavement, its rows
 * of bays, the hedge before the cars and the bed with the young trees.
 *
 * @returns their parts
 */
function carPark(): BoxPart[] {
  const { h, line } = STREET;
  const { stake } = BED;
  return [
    slab(name("lot"), "asphalt", [...pavement(LOT.entrance.from, LOT.entrance.to), ...LOT.outline], {
      from: 0,
      to: h,
    }),
    ...BAYS.flatMap(({ across, first, count }, row) =>
      Array.from({ length: count }, (_, k) =>
        solid(
          name(`lot-line-${row + 1}-${k + 1}`),
          "sumupWhite",
          across,
          { from: h, to: h + line },
          { from: first + k * BAY.every, to: first + k * BAY.every + BAY.w },
        ),
      ),
    ),
    beam(name("lot-hedge"), "hedge", LOT_HEDGE.ends, GROUND, LOT_HEDGE.h, LOT_HEDGE.t),
    slab(
      name("bed"),
      "gravel",
      [
        ...pavement(BED.from, BED.to).map(({ x, z }) => ({ x, z: z - BED.in })),
        { x: BED.to, z: BED.back },
        { x: BED.from, z: BED.back },
      ],
      { from: 0, to: BED.h },
    ),
    ...BED.trees.flatMap(({ x }, k) => [
      ...outsideTree(name(`bed-tree-${k + 1}`), { x, z: BED.z }, BED.trunk, BED.crown),
      ...[-1, 1].map((way, i) =>
        post(
          name(`bed-stake-${k + 1}-${i + 1}`),
          "barkBrown",
          { x: x + way * stake.off, z: BED.z },
          GROUND,
          GROUND + stake.h,
          stake.r,
        ),
      ),
    ]),
  ];
}

/** The bank with its forecourt and its car park, in its own frame. */
export const FESTIVAL_BANK: TurnedParts = {
  parts: [...carPark(), ...forecourt(), ...building(), ...entrance()],
  at: BANK_FRAME,
};
