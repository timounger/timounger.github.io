/**
 * The ground plan round the festival tent as measured from the aerial photos:
 * where the street, the ways, the car park's far end and the slope really run.
 * The cameras of five photos were worked out from the tent (20 m x 40 m, a
 * binder every 5 m) and the photos laid flat onto the ground at the scene's
 * scale; near the tent these lines are right to about 20 cm, at the map's
 * edges (where only one photo shows the ground, or none) they are roughly
 * continued. All in the scene's centimeters: x across the tent (towards the
 * car park), z along it (towards the street).
 *
 * @module
 */
import type { BoxMaterial, BoxPart } from "./box-model";
import type { Spot } from "./festival-shapes";

/** The street's kerb on the tent's side, from the bank past the tent to the home's end: it runs in a wide bend. */
const STREET_KERB: readonly Spot[] = [
  { x: -10700, z: 5030 },
  { x: -7600, z: 3480 },
  { x: -6430, z: 2896 },
  { x: -5974, z: 2690 },
  { x: -5200, z: 2360 },
  { x: -4500, z: 2160 },
  { x: -3726, z: 1985 },
  { x: -3000, z: 1795 },
  { x: -2600, z: 1715 },
  { x: -2200, z: 1650 },
  { x: -1600, z: 1570 },
  { x: -1200, z: 1520 },
  { x: -800, z: 1480 },
  { x: -400, z: 1435 },
  { x: 0, z: 1405 },
  { x: 400, z: 1370 },
  { x: 800, z: 1335 },
  { x: 1200, z: 1300 },
  { x: 1600, z: 1284 },
  { x: 2000, z: 1276 },
  { x: 2400, z: 1276 },
  { x: 2800, z: 1285 },
  { x: 3200, z: 1305 },
  { x: 3600, z: 1335 },
  { x: 4000, z: 1365 },
  { x: 4400, z: 1400 },
  { x: 4800, z: 1455 },
  { x: 5200, z: 1515 },
  { x: 8300, z: 2000 },
];

/** How wide the street is between its kerbs. */
export const STREET_WIDTH = 575;

/** The pavement past the car park (its edge towards the car park and the one towards the street): straight. */
export const PARK_WALK: { inner: readonly Spot[]; outer: readonly Spot[] } = {
  inner: [
    { x: 2003, z: 865 },
    { x: 3030, z: 820 },
    { x: 4000, z: 780 },
    { x: 4500, z: 760 },
    { x: 8300, z: 740 },
  ],
  outer: [
    { x: 2003, z: 1070 },
    { x: 3000, z: 1035 },
    { x: 4400, z: 990 },
    { x: 8300, z: 940 },
  ],
};

/**
 * The street beside the tent and its bend behind the stage: from the tent's
 * corner at the kitchen end round the lane to the toilet trailer, the wide
 * bend past the football pitch to the map's far edge, back along the home's
 * side and the plant bed, and down the car park's lane to its end.
 */
export const LANE: readonly Spot[] = [
  { x: 1400, z: 476 },
  { x: 1400, z: -3880 },
  { x: 1370, z: -3920 },
  { x: 1270, z: -3990 },
  { x: 1080, z: -4030 },
  { x: -735, z: -4030 },
  { x: -735, z: -4275 },
  { x: 1000, z: -4275 },
  { x: 1200, z: -4300 },
  { x: 1400, z: -4345 },
  { x: 1600, z: -4425 },
  { x: 1750, z: -4530 },
  { x: 1900, z: -4585 },
  { x: 2100, z: -4615 },
  { x: 2600, z: -4640 },
  { x: 3000, z: -4670 },
  { x: 3300, z: -4720 },
  { x: 3500, z: -4790 },
  { x: 3650, z: -4900 },
  { x: 3770, z: -5050 },
  { x: 3850, z: -5250 },
  { x: 3930, z: -5550 },
  { x: 4040, z: -6000 },
  { x: 4150, z: -6400 },
  { x: 4400, z: -7374 },
  { x: 4860, z: -7374 },
  { x: 4584, z: -6245 },
  { x: 4470, z: -5727 },
  { x: 4418, z: -5519 },
  { x: 4377, z: -5312 },
  { x: 4294, z: -4897 },
  { x: 4200, z: -4650 },
  { x: 4100, z: -4500 },
  { x: 3980, z: -4400 },
  { x: 3800, z: -4300 },
  { x: 3600, z: -4160 },
  { x: 3400, z: -4080 },
  { x: 3205, z: -4055 },
  { x: 2500, z: -4010 },
  { x: 2180, z: -3985 },
  { x: 2080, z: -3940 },
  { x: 2020, z: -3870 },
  { x: 2003, z: -3770 },
  { x: 3640, z: -3770 },
  { x: 3640, z: 645 },
  { x: 2003, z: 645 },
  { x: 2003, z: 476 },
];

/** The plant bed at the car park's far end. */
export const PLANT_BED: readonly Spot[] = [
  { x: 2003, z: -3770 },
  { x: 2020, z: -3870 },
  { x: 2080, z: -3940 },
  { x: 2180, z: -3985 },
  { x: 2500, z: -4010 },
  { x: 3205, z: -4055 },
  { x: 3205, z: -3770 },
];

/** The paved corner beside it, with the bicycle racks. */
export const PAVED_CORNER: readonly Spot[] = [
  { x: 3205, z: -3770 },
  { x: 3205, z: -4055 },
  { x: 3400, z: -4080 },
  { x: 3600, z: -4160 },
  { x: 3800, z: -4300 },
  { x: 3980, z: -4400 },
  { x: 4100, z: -4500 },
  { x: 4200, z: -4650 },
  { x: 4250, z: -4600 },
  { x: 4190, z: -4000 },
  { x: 4155, z: -3770 },
];

/** Where the lane and the gravel along it run off the map's far edge. */
const GRAVEL_END = -7374;

/** The gravel along the lane's bend, where cars stand: its edge towards the meadow (the other one is the lane). */
export const GRAVEL_BAYS: readonly Spot[] = [
  { x: 3250, z: -4712 },
  { x: 3300, z: -4720 },
  { x: 3500, z: -4790 },
  { x: 3650, z: -4900 },
  { x: 3770, z: -5050 },
  { x: 3850, z: -5250 },
  { x: 3930, z: -5550 },
  { x: 4040, z: -6000 },
  { x: 4150, z: -6400 },
  { x: 4400, z: -7374 },
  { x: 3900, z: -7374 },
  { x: 3590, z: -6400 },
  { x: 3480, z: -5800 },
  { x: 3390, z: -5500 },
  { x: 3330, z: -5000 },
];

/**
 * The gravel behind the stage: from the strip along the tent's end wall to the
 * lane, and the patch beyond the lane on which the containers stand.
 */
export const STAGE_GRAVEL: { yard: readonly Spot[]; containers: readonly Spot[] } = {
  yard: [
    { x: -735, z: -3579 },
    { x: 1400, z: -3579 },
    { x: 1400, z: -3880 },
    { x: 1370, z: -3920 },
    { x: 1270, z: -3990 },
    { x: 1080, z: -4030 },
    { x: -735, z: -4030 },
  ],
  containers: [
    { x: -735, z: -4275 },
    { x: 600, z: -4275 },
    { x: 480, z: -4420 },
    { x: 420, z: -4470 },
    { x: -735, z: -4470 },
  ],
};

/** The dots along the crossing's edges: how many, how far apart, how long and wide, and how far aside a step they run. */
const DOTS = { count: 11, every: 50, l: 25, w: 14, aside: 0.083 };

/** The white bars at which the cars stop before the crossing: each between its `ends`, `w` wide, for the cars driving `way` (along x). */
export const STOP_BARS: readonly { ends: [Spot, Spot]; w: number; way: 1 | -1 }[] = [
  {
    ends: [
      { x: -1010, z: 1815 },
      { x: -985, z: 2060 },
    ],
    w: 50,
    way: 1,
  },
  {
    ends: [
      { x: -275, z: 1465 },
      { x: -248, z: 1735 },
    ],
    w: 50,
    way: -1,
  },
];

/**
 * The white lines on the street, each between its `ends` and `w` wide: its
 * middle line before and after the crossing at the bridge, the bars to stop
 * at, and the dotted edges of the crossing.
 */
export const STREET_LINES: readonly { ends: [Spot, Spot]; w: number }[] = [
  ...(
    [
      [
        { x: -1510, z: 1870 },
        { x: -1030, z: 1820 },
      ],
      [
        { x: -200, z: 1725 },
        { x: 270, z: 1680 },
      ],
    ] as [Spot, Spot][]
  ).map((ends) => ({ ends, w: 14 })),
  ...STOP_BARS,
  // (every other dot left out)
  ...[
    { x: -820, z: 1500 },
    { x: -400, z: 1455 },
  ].flatMap((from) =>
    Array.from({ length: DOTS.count }, (_, k): { ends: [Spot, Spot]; w: number } => {
      const dot = (z: number): Spot => ({ x: from.x + z * DOTS.aside, z: from.z + z });
      return { ends: [dot(k * DOTS.every), dot(k * DOTS.every + DOTS.l)], w: DOTS.w };
    }),
  ),
];

/**
 * The rounded corner between the street's far pavement and the tarmac of the
 * way beside the petrol station: from the street's kerb round to that way.
 */
export const WAY_CORNER: readonly Spot[] = [
  { x: 60, z: 1975 },
  { x: 170, z: 2025 },
  { x: 250, z: 2110 },
  { x: 310, z: 2210 },
  { x: 350, z: 2300 },
];

/**
 * The petrol station's ground, measured from the aerial photos: its concrete
 * `forecourt` (the canopy, the shop and the car wash stand on it), the tarmac
 * of the `way` back past it (on from {@link WAY_CORNER}'s last point, up to
 * the forecourt's corner at the green strip), the tarmac `apron` before the
 * forecourt at the entrance from the street, and the `gravel` bed beside it.
 */
export const PETROL_YARD = {
  forecourt: [
    { x: 1250, z: 2850 },
    { x: 1556, z: 2526 },
    { x: 1900, z: 2490 },
    { x: 2571, z: 2443 },
    { x: 3546, z: 2475 },
    { x: 3560, z: 3490 },
    { x: 3620, z: 4130 },
    { x: 1273, z: 4446 },
    { x: 1215, z: 3818 },
    { x: 1300, z: 3593 },
  ],
  way: [
    { x: 430, z: 2480 },
    { x: 600, z: 2560 },
    { x: 600, z: 2822 },
    { x: 130, z: 2870 },
    { x: 170, z: 3700 },
    { x: 264, z: 4150 },
    { x: 790, z: 4150 },
    { x: 852, z: 5034 },
    { x: 918, z: 5739 },
    { x: 1014, z: 6345 },
    { x: 1108, z: 6899 },
    { x: 1270, z: 7726 },
    { x: 1560, z: 7726 },
    { x: 1482, z: 7505 },
    { x: 1349, z: 6955 },
    { x: 1235, z: 6273 },
    { x: 1165, z: 5900 },
    { x: 1090, z: 5503 },
    { x: 1140, z: 4463 },
    { x: 1215, z: 3818 },
    { x: 1300, z: 3593 },
    { x: 1250, z: 2850 },
    { x: 1556, z: 2526 },
    { x: 1400, z: 2420 },
    { x: 1241, z: 2223 },
  ],
  apron: [
    { x: 3546, z: 2475 },
    { x: 2571, z: 2443 },
    { x: 2800, z: 2330 },
    { x: 2925, z: 2255 },
  ],
  gravel: [
    { x: 4110, z: 2800 },
    { x: 3546, z: 2800 },
  ],
} satisfies Record<string, readonly Spot[]>;

/** The white lines on the petrol station's forecourt: each between its `ends` and `w` wide. */
export const PETROL_LINES: readonly { ends: [Spot, Spot]; w: number }[] = [
  {
    ends: [
      { x: 1330, z: 2765 },
      { x: 1596, z: 2746 },
    ],
    w: 12,
  },
  {
    ends: [
      { x: 1596, z: 2746 },
      { x: 2492, z: 2711 },
    ],
    w: 12,
  },
  {
    ends: [
      { x: 2590, z: 2716 },
      { x: 2574, z: 2460 },
    ],
    w: 30,
  },
  {
    ends: [
      { x: 2060, z: 2604 },
      { x: 2190, z: 2600 },
    ],
    w: 12,
  },
  {
    ends: [
      { x: 3315, z: 2490 },
      { x: 3318, z: 2900 },
    ],
    w: 12,
  },
  {
    ends: [
      { x: 3318, z: 2900 },
      { x: 3540, z: 2912 },
    ],
    w: 15,
  },
];

/** The paving behind the far pavement at the crossing: its edge towards the meadow, from the stream to that corner. */
export const CROSSING_PAVING: readonly Spot[] = [
  { x: -850, z: 2290 },
  { x: -690, z: 2380 },
  { x: -400, z: 2365 },
  { x: 0, z: 2325 },
  { x: 350, z: 2300 },
];

/** The street lamps. */
export const LAMPS: readonly Spot[] = [
  { x: 1700, z: -4640 },
  { x: -1015, z: -4645 },
  { x: 3706, z: 672 },
  { x: 2610, z: 1140 },
  { x: -945, z: 1350 },
  { x: -4040, z: 1945 },
];

/**
 * A line's place along the tent somewhere across it: straight on between its
 * points and beyond its ends.
 *
 * @param line - the line, its points from -x to +x
 * @param x - where across
 * @returns how far along the tent it runs there
 */
export function lineAt(line: readonly Spot[], x: number): number {
  const found = line.findIndex((p) => p.x > x);
  const next = found < 0 ? line.length - 1 : Math.max(found, 1);
  const [a, b] = [line[next - 1], line[next]];
  return a.z + ((x - a.x) / (b.x - a.x)) * (b.z - a.z);
}

/**
 * The street's kerb on the tent's side.
 *
 * @param x - where across the tent
 * @returns how far along the tent it runs there
 */
export function streetAt(x: number): number {
  return lineAt(STREET_KERB, x);
}

/**
 * Where the lane's bend ends towards the meadow, along the gravel bays.
 *
 * @param z - how far along the tent
 * @returns how far across it ends there
 */
export function laneEdgeAt(z: number): number {
  // (the gravel's edge from its corner at the bend on to the map's far end, seen the other way round)
  const edge = GRAVEL_BAYS.slice(0, GRAVEL_BAYS.findIndex((p) => p.z === GRAVEL_END) + 1);
  return lineAt(
    edge.map((p) => ({ x: -p.z, z: p.x })),
    -z,
  );
}

/** How far apart the points of a stretch along the street are drawn. */
const RIBBON_STEP = 200;

/**
 * Where an edge of a {@link ribbon} runs at a place: straight between the
 * places it is sampled at.
 *
 * @param edge - the edge: how far along the tent it runs at each place across
 * @param x - where across the tent
 * @returns how far along the tent
 */
export function ribbonAt(edge: (x: number) => number, x: number): number {
  const from = Math.floor(x / RIBBON_STEP) * RIBBON_STEP;
  const share = (x - from) / RIBBON_STEP;
  return edge(from) + share * (edge(from + RIBBON_STEP) - edge(from));
}

/**
 * A flat stretch along the street between two edges that may bend (tarmac, a
 * pavement, a kerb).
 *
 * @param name - its name
 * @param material - what it is made of
 * @param across - from where to where it runs across the tent
 * @param edges - its edge towards the tent and the other one, at each place across
 * @param from - its underside
 * @param h - how thick it is
 * @returns the part
 */
export function ribbon(
  name: string,
  material: BoxMaterial,
  across: [number, number],
  edges: [(x: number) => number, (x: number) => number],
  from: number,
  h: number,
): BoxPart {
  const [start, end] = across;
  // (always at the same places across, so that stretches lying side by side meet)
  const first = Math.floor(start / RIBBON_STEP) + 1;
  const count = Math.max(0, Math.ceil(end / RIBBON_STEP) - first);
  const xs = [start, ...Array.from({ length: count }, (_, i) => (first + i) * RIBBON_STEP), end];
  const [near, far] = edges;
  return {
    kind: "flat",
    name,
    material,
    thickness: h,
    outline: [...xs.map((x) => ({ x, z: near(x) })), ...[...xs].reverse().map((x) => ({ x, z: far(x) }))],
    position: { x: 0, y: from + h / 2, z: 0 },
  };
}
