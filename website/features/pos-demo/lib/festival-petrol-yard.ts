/**
 * What stands round the petrol station across the street, built after two
 * aerial photos and one from the street: the timber shed with the mossy roof
 * beside the car wash, the hedges, bushes and trees, the flat-roofed carport on
 * the way to the back and the neighbours' house behind it, the island with
 * the vacuum cleaner and air, the flagpole and the signs on the meadow by the
 * crossing. In the scene's centimeters, measured from the photos; the backs of
 * the house and the shed are not to be seen in them.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, Vec3 } from "./box-model";
import { block, ellipsoid, FESTIVAL_GROUNDS_SPOTS, outsideTree, post } from "./festival-scene";
import { bar, beam, picture, type Spot } from "./festival-shapes";

const { ground: GROUND } = FESTIVAL_GROUNDS_SPOTS;

/** Something round that grows: where it stands, how wide (its radius) and how high it is. */
interface Plant extends Spot {
  /** Its radius. */
  r: number;
  /** Its height. */
  h: number;
  /** Its leaves (a dark hedge's when left out). */
  look?: BoxMaterial;
}

/**
 * The clipped bushes in the green strip before the station, the silvery one at
 * its end, the stone at the verge's end.
 */
const STRIP: readonly Plant[] = [
  { x: 1560, z: 2275, r: 92, h: 105 },
  { x: 1690, z: 2235, r: 78, h: 90 },
  { x: 1705, z: 2375, r: 95, h: 110 },
  { x: 1545, z: 2410, r: 70, h: 80 },
  { x: 1410, z: 2265, r: 60, h: 45, look: "leavesDark" },
  { x: 2360, z: 2310, r: 122, h: 130 },
  { x: 2850, z: 2235, r: 55, h: 55, look: "leverGrey" },
  { x: 3010, z: 1965, r: 38, h: 34, look: "plaster" },
];

/** The hedges and bushes beside and behind the station, and those on the stream's far bank. */
const BUSHES: readonly Plant[] = [
  // by the shed: a round shrub at its corner, the clipped conifers at the street
  { x: 3700, z: 2790, r: 125, h: 230, look: "leavesDark" },
  { x: 4215, z: 2590, r: 85, h: 110 },
  { x: 4345, z: 2660, r: 95, h: 130 },
  { x: 4290, z: 2790, r: 95, h: 150 },
  { x: 4420, z: 2860, r: 105, h: 170 },
  { x: 4500, z: 2660, r: 90, h: 120 },
  // between the shed, the car wash and the house
  { x: 3790, z: 3700, r: 150, h: 260, look: "lindenLeaves" },
  { x: 4060, z: 3800, r: 175, h: 300, look: "lindenLeaves" },
  { x: 4420, z: 3700, r: 190, h: 330, look: "leavesDark" },
  { x: 3800, z: 4060, r: 160, h: 300, look: "leavesDark" },
  { x: 3520, z: 4560, r: 200, h: 340, look: "leavesDark" },
  { x: 3150, z: 4760, r: 210, h: 380, look: "lindenLeaves" },
  { x: 2800, z: 4830, r: 200, h: 340, look: "leavesDark" },
  { x: 2450, z: 4820, r: 170, h: 270 },
  { x: 2120, z: 4800, r: 150, h: 230 },
  { x: 3320, z: 5200, r: 220, h: 420, look: "leavesDark" },
  { x: 2920, z: 5260, r: 190, h: 330, look: "lindenLeaves" },
  { x: 1560, z: 4870, r: 130, h: 200, look: "leavesDark" },
  { x: 1800, z: 4860, r: 140, h: 220 },
  // at the house's corner
  { x: 2460, z: 6230, r: 70, h: 110 },
  { x: 2620, z: 6260, r: 60, h: 90 },
  // on the stream's far bank
  { x: -1640, z: 2850, r: 150, h: 260, look: "leavesDark" },
  { x: -1570, z: 3180, r: 130, h: 220 },
  { x: -1560, z: 3560, r: 170, h: 300, look: "leavesDark" },
  { x: -1460, z: 3960, r: 160, h: 280, look: "lindenLeaves" },
  { x: -1370, z: 4350, r: 170, h: 310, look: "leavesDark" },
  { x: -1260, z: 4760, r: 150, h: 270, look: "lindenLeaves" },
  { x: -1180, z: 5160, r: 170, h: 320, look: "leavesDark" },
  { x: -1070, z: 5570, r: 150, h: 270, look: "lindenLeaves" },
  { x: -990, z: 6500, r: 180, h: 340, look: "leavesDark" },
  { x: -860, z: 6950, r: 170, h: 310, look: "lindenLeaves" },
];

/** The trees: on the meadow at the parked cars, behind the station, on the stream's far bank, the shrub at the flagpole. */
const TREES: readonly { at: Spot; trunk: { r: number; h: number }; crown: { r: number; h: number } }[] = [
  { at: { x: 554, z: 5745 }, trunk: { r: 16, h: 230 }, crown: { r: 270, h: 600 } },
  { at: { x: 640, z: 6480 }, trunk: { r: 18, h: 260 }, crown: { r: 240, h: 560 } },
  { at: { x: 2020, z: 5480 }, trunk: { r: 14, h: 130 }, crown: { r: 250, h: 480 } },
  { at: { x: -1960, z: 3500 }, trunk: { r: 24, h: 250 }, crown: { r: 340, h: 760 } },
  { at: { x: -1130, z: 6050 }, trunk: { r: 22, h: 260 }, crown: { r: 300, h: 650 } },
  { at: { x: 385, z: 2650 }, trunk: { r: 4, h: 60 }, crown: { r: 80, h: 200 } },
];

/** The copper beech behind the shed: its trunk and its dark red crown, in overlapping balls (`up` from the ground). */
const BEECH = {
  at: { x: 4120, z: 4480 },
  trunk: { r: 26, h: 240 },
  crowns: [
    { x: 0, z: 0, up: 170, r: 330, h: 740 },
    { x: -190, z: -130, up: 200, r: 210, h: 480 },
    { x: 200, z: 90, up: 230, r: 230, h: 500 },
    { x: 60, z: -230, up: 160, r: 200, h: 430 },
  ],
};

/** A bush's outline from its foot to its top: shares of its radius and height. */
const BUSH_SHAPE = [
  { r: 0.7, at: 0 },
  { r: 1, at: 0.4 },
  { r: 0.72, at: 0.8 },
  { r: 0, at: 1 },
];

/**
 * The timber shed beside the car wash (its corners on the ground, from the
 * front one at the wash round): open towards the street behind its `posts`, a
 * white lattice under the eaves (`band` high, of `slats`), a mossy flat roof
 * (`out` over the walls), its wall towards the car wash white.
 */
const SHED = {
  corners: [
    { x: 3580, z: 2850 },
    { x: 4270, z: 2970 },
    { x: 4170, z: 3560 },
    { x: 3560, z: 3460 },
  ],
  h: 260,
  t: 12,
  roof: { h: 22, out: 1.05 },
  band: { h: 45, slats: 8, t: 6 },
  posts: 3,
  post: 6,
};

/** The flat-roofed carport on the way to the back: round its middle, on four posts, a wall at its back. */
const CARPORT = { x: 1540, z: 5520, w: 400, d: 560, up: 225, h: 18, in: 20, post: 6, wall: 8 };

/**
 * The neighbours' house (cm), its long side towards the station: its `front`
 * from `from` to `to`, two floors up to the eaves (`h`), the saddle roof
 * (`ridge` over them, `out` over the walls); the staircase tower standing out
 * before it (`from` .. `to`, higher than the eaves, a strip of `panes` up its
 * middle); the `windows` (`w` × `h`: where across and how far up).
 */
const HOUSE = {
  front: 6370,
  d: 1000,
  from: 2556,
  to: 4650,
  h: 465,
  roof: { ridge: 380, out: 45, t: 12 },
  tower: { from: 3400, to: 3770, out: 90, h: 760, cap: 14, panes: { w: 75, h: 150, count: 4, up: 60, apart: 172 } },
  windows: {
    w: 95,
    h: 115,
    t: 4,
    frame: 8,
    at: [
      { x: 2700, up: 45 },
      { x: 2700, up: 300 },
      { x: 3000, up: 300 },
      { x: 3000, up: 45 },
      { x: 3950, up: 300 },
      { x: 4250, up: 300 },
      { x: 4500, up: 300 },
    ],
  },
};

/**
 * The island with the vacuum cleaner and the air for tyres: a low concrete
 * `base`, the white column with its arm (its middle `aside`), the two cream machines, a bollard at
 * its end.
 */
const VACUUM = {
  base: { from: { x: 130, z: 3215 }, to: { x: 616, z: 3205 }, h: 12, t: 150 },
  column: { x: 300, z: 3210, w: 38, h: 225, arm: { w: 165, h: 28, d: 42, aside: 41 } },
  machines: [
    { x: 385, z: 3210, w: 60, h: 140, d: 60 },
    { x: 460, z: 3210, w: 60, h: 120, d: 55 },
  ],
  bollard: { x: 590, z: 3207, r: 6, h: 75 },
};

/** The flagpole at the meadow's edge. */
const FLAGPOLE = { at: { x: 346, z: 2772 }, r: 5, h: 600 };

/**
 * The old timber board with the mill's white sign (seen from the street and
 * the station): its two edges on the ground, how high and thick it is, the
 * sign on its face (`in` from its edges, `up` from the ground, `off` it).
 */
const MILL = {
  ends: [
    { x: 190, z: 2500 },
    { x: 85, z: 2440 },
  ] as [Spot, Spot],
  h: 290,
  t: 22,
  sign: { in: 0.13, up: 62, h: 195, off: 1.5 },
  bush: { x: 100, z: 2375, r: 70, h: 55 },
};

/** The advertising board on its post, the round no-entry sign on its pole, the low lamp at the path. */
const POSTER = { x: 480, z: 2590, up: 75, w: 90, h: 90, d: 14, r: 5, print: { w: 58, h: 62, t: 1 } };
const NO_ENTRY = { x: 505, z: 2470, r: 3, h: 235, disc: { r: 30, in: 22, t: 2 } };
const PATH_LAMP = { x: 2812, z: 2015, r: 5, h: 262, head: { w: 85, h: 8, d: 18 } };

/**
 * A bush.
 *
 * @param name - its name
 * @param plant - where it stands, how big it is and its leaves
 * @returns the part
 */
function bush(name: string, plant: Plant): BoxPart {
  return {
    kind: "lathe",
    name,
    material: plant.look ?? "hedge",
    axis: "y",
    profile: BUSH_SHAPE.map((p) => ({ r: p.r * plant.r, along: p.at * plant.h })),
    position: { x: plant.x, y: GROUND, z: plant.z },
  };
}

/**
 * All that grows round the station.
 *
 * @returns its parts
 */
function greenery(): BoxPart[] {
  const { at, trunk, crowns } = BEECH;
  return [
    ...STRIP.map((plant, i) => bush(`outside-petrol-bush-${i + 1}`, plant)),
    ...BUSHES.map((plant, i) => bush(`outside-petrol-hedge-${i + 1}`, plant)),
    ...TREES.flatMap((tree, i) => outsideTree(`outside-petrol-tree-${i + 1}`, tree.at, tree.trunk, tree.crown)),
    post("outside-petrol-beech-trunk", "barkBrown", at, GROUND, GROUND + trunk.h, trunk.r),
    ...crowns.map((crown, i): BoxPart => ({
      kind: "lathe",
      name: `outside-petrol-beech-crown-${i + 1}`,
      material: "leavesCopper",
      axis: "y",
      profile: BUSH_SHAPE.map((p) => ({ r: p.r * crown.r, along: p.at * crown.h })),
      position: { x: at.x + crown.x, y: GROUND + crown.up, z: at.z + crown.z },
    })),
  ];
}

/**
 * The timber shed beside the car wash.
 *
 * @returns its parts
 */
function timberShed(): BoxPart[] {
  const { corners, h, t, roof, band, posts, post: thick } = SHED;
  const [right, left, leftBack, rightBack] = corners;
  const middle = {
    x: corners.reduce((sum, p) => sum + p.x, 0) / corners.length,
    z: corners.reduce((sum, p) => sum + p.z, 0) / corners.length,
  };
  const name = (part: string): string => `outside-petrol-timber-${part}`;
  const along = (share: number): Spot => ({
    x: right.x + (left.x - right.x) * share,
    z: right.z + (left.z - right.z) * share,
  });
  const top = GROUND + h;
  return [
    beam(name("wall-back"), "wagonBrown", [leftBack, rightBack], GROUND, h, t),
    beam(name("wall-left"), "wagonBrown", [left, leftBack], GROUND, h, t),
    beam(name("wall-right"), "sumupWhite", [rightBack, right], GROUND, h, t),
    // open towards the street: its posts, under the eaves the lattice
    ...Array.from({ length: posts }, (_, k) =>
      post(name(`post-${k + 1}`), "wagonBrown", along(k / (posts - 1)), GROUND, top, thick),
    ),
    ...[top - band.t, top - band.h].map((y, k) =>
      beam(name(`rail-${k + 1}`), "sumupWhite", [right, left], y, band.t, band.t),
    ),
    ...Array.from({ length: band.slats + 1 }, (_, k) => {
      const at = along(k / band.slats);
      return bar(
        name(`slat-${k + 1}`),
        "sumupWhite",
        { ...at, y: top - band.h },
        { ...at, y: top - band.t },
        band.t / 2,
      );
    }),
    {
      kind: "flat",
      name: name("roof"),
      material: "playWood",
      thickness: roof.h,
      outline: corners.map((p) => ({ x: (p.x - middle.x) * roof.out, z: (p.z - middle.z) * roof.out })),
      position: { x: middle.x, y: top + roof.h / 2, z: middle.z },
    },
  ];
}

/**
 * The carport on the way to the back.
 *
 * @returns its parts
 */
function carport(): BoxPart[] {
  const { x, z, w, d, up, h, in: inset, post: thick, wall } = CARPORT;
  const name = (part: string): string => `outside-petrol-carport-${part}`;
  const sides = [-1, 1];
  return [
    block(name("roof"), "steelSheet", { x, y: GROUND + up + h / 2, z }, { w, h, d }),
    ...sides.flatMap((across, i) =>
      sides.map((along, k) =>
        post(
          name(`post-${2 * i + k + 1}`),
          "wagonBrown",
          { x: x + across * (w / 2 - inset), z: z + along * (d / 2 - inset) },
          GROUND,
          GROUND + up,
          thick,
        ),
      ),
    ),
    block(
      name("wall"),
      "wagonBrown",
      { x: x + w / 2 - inset, y: GROUND + up / 2, z },
      { w: wall, h: up, d: d - 2 * inset },
    ),
  ];
}

/**
 * The neighbours' house behind the station.
 *
 * @returns its parts
 */
function neighbours(): BoxPart[] {
  const { front, d, from, to, h, roof, tower, windows } = HOUSE;
  const { panes } = tower;
  const name = (part: string): string => `outside-petrol-house-${part}`;
  const eaves = GROUND + h;
  const middle = { x: (from + to) / 2, z: front + d / 2 };
  const towerX = (tower.from + tower.to) / 2;
  const towerD = d / 2 + tower.out;
  const face = front - tower.out;
  // how far the roof comes down over the walls' tops where it reaches out over them
  const down = (roof.ridge * roof.out) / (d / 2);
  return [
    block(name("walls"), "houseGrey", { x: middle.x, y: GROUND + h / 2, z: middle.z }, { w: to - from, h, d }),
    // the gables under the roof, and the roof over them
    {
      kind: "profile",
      name: name("gables"),
      material: "houseGrey",
      thickness: to - from,
      outline: [
        { z: -d / 2, y: 0 },
        { z: d / 2, y: 0 },
        { z: 0, y: roof.ridge },
      ],
      position: { x: middle.x, y: eaves, z: middle.z },
    },
    {
      kind: "profile",
      name: name("roof"),
      material: "terracotta",
      thickness: to - from + 2 * roof.out,
      outline: [
        { z: -d / 2 - roof.out, y: -down },
        { z: 0, y: roof.ridge },
        { z: d / 2 + roof.out, y: -down },
        { z: d / 2 + roof.out, y: -down + roof.t },
        { z: 0, y: roof.ridge + roof.t },
        { z: -d / 2 - roof.out, y: -down + roof.t },
      ],
      position: { x: middle.x, y: eaves, z: middle.z },
    },
    // the staircase tower, its strip of panes
    block(
      name("tower"),
      "houseBlue",
      { x: towerX, y: GROUND + tower.h / 2, z: face + towerD / 2 },
      { w: tower.to - tower.from, h: tower.h, d: towerD },
    ),
    block(
      name("tower-cap"),
      "steelSheet",
      { x: towerX, y: GROUND + tower.h + tower.cap / 2, z: face + towerD / 2 },
      { w: tower.to - tower.from + tower.cap, h: tower.cap, d: towerD + tower.cap },
    ),
    ...Array.from({ length: panes.count }, (_, k) =>
      block(
        name(`pane-${k + 1}`),
        "tentWindow",
        { x: towerX, y: GROUND + panes.up + k * panes.apart + panes.h / 2, z: face - windows.t / 2 },
        { w: panes.w, h: panes.h, d: windows.t },
      ),
    ),
    ...windows.at.flatMap(({ x, up }, k) => {
      const y = GROUND + up + windows.h / 2;
      return [
        block(
          name(`window-${k + 1}-frame`),
          "sumupWhite",
          { x, y, z: front - windows.t / 2 },
          { w: windows.w + 2 * windows.frame, h: windows.h + 2 * windows.frame, d: windows.t },
        ),
        ...[-1, 1].map((side) =>
          block(
            name(`window-${k + 1}-pane-${side < 0 ? 1 : 2}`),
            "denimGrey",
            { x: x + (side * (windows.w + windows.frame)) / (2 * 2), y, z: front - windows.t - windows.t / 2 },
            { w: (windows.w - windows.frame) / 2, h: windows.h, d: windows.t },
          ),
        ),
      ];
    }),
  ];
}

/**
 * The island with the vacuum cleaner and the air, and the flagpole beside it.
 *
 * @returns their parts
 */
function vacuum(): BoxPart[] {
  const { base, column, machines, bollard } = VACUUM;
  const name = (part: string): string => `outside-petrol-vacuum-${part}`;
  const top = GROUND + base.h;
  return [
    beam(name("base"), "concrete", [base.from, base.to], GROUND, base.h, base.t),
    block(
      name("column"),
      "sumupWhite",
      { x: column.x, y: top + column.h / 2, z: column.z },
      { w: column.w, h: column.h, d: column.w },
    ),
    block(
      name("arm"),
      "sumupWhite",
      { x: column.x + column.arm.aside, y: top + column.h + column.arm.h / 2, z: column.z },
      { w: column.arm.w, h: column.arm.h, d: column.arm.d },
    ),
    ...machines.map(({ x, z, w, h, d }, k) =>
      block(name(`machine-${k + 1}`), "plaster", { x, y: top + h / 2, z }, { w, h, d }),
    ),
    post(name("bollard"), "charcoal", bollard, top, top + bollard.h, bollard.r),
    post("outside-petrol-flagpole", "sumupWhite", FLAGPOLE.at, GROUND, GROUND + FLAGPOLE.h, FLAGPOLE.r),
  ];
}

/**
 * The signs on the meadow by the crossing, and the lamp at the path before
 * the station.
 *
 * @returns their parts
 */
function signs(): BoxPart[] {
  const name = (part: string): string => `outside-petrol-${part}`;
  const { ends, h, t, sign } = MILL;
  const [a, b] = ends;
  const l = Math.hypot(b.x - a.x, b.z - a.z);
  // (out of the board's face, towards the street)
  const off = t / 2 + sign.off;
  const out = { x: (-(b.z - a.z) / l) * off, z: ((b.x - a.x) / l) * off };
  const on = (share: number): Spot => ({
    x: a.x + (b.x - a.x) * share + out.x,
    z: a.z + (b.z - a.z) * share + out.z,
  });
  const disc = (part: string, material: BoxMaterial, radius: number, length: number): BoxPart => ({
    kind: "cylinder",
    name: name(`no-entry-${part}`),
    material,
    axis: "z",
    radius,
    length,
    position: { x: NO_ENTRY.x, y: GROUND + NO_ENTRY.h - NO_ENTRY.disc.r, z: NO_ENTRY.z - NO_ENTRY.r - length / 2 },
  });
  const poster: Vec3 = { x: POSTER.x, y: GROUND + POSTER.up + POSTER.h / 2, z: POSTER.z };
  return [
    beam(name("mill-board"), "feltGrey", ends, GROUND, h, t),
    picture(name("mill-sign"), "signMill", [on(sign.in), on(1 - sign.in)], GROUND + sign.up, sign.h),
    ellipsoid(name("mill-bush"), "hedge", { x: MILL.bush.x, y: GROUND, z: MILL.bush.z }, MILL.bush.r, MILL.bush.h),
    post(name("poster-post"), "stainless", POSTER, GROUND, GROUND + POSTER.up, POSTER.r),
    block(name("poster"), "crateGrey", poster, { w: POSTER.w, h: POSTER.h, d: POSTER.d }),
    block(
      name("poster-print"),
      "shirtPink",
      { ...poster, z: POSTER.z - POSTER.d / 2 - POSTER.print.t / 2 },
      { w: POSTER.print.w, h: POSTER.print.h, d: POSTER.print.t },
    ),
    post(name("no-entry-pole"), "stainless", NO_ENTRY, GROUND, GROUND + NO_ENTRY.h, NO_ENTRY.r),
    disc("ring", "tagRed", NO_ENTRY.disc.r, NO_ENTRY.disc.t),
    disc("middle", "sumupWhite", NO_ENTRY.disc.in, 2 * NO_ENTRY.disc.t),
    post(name("path-lamp-pole"), "stainless", PATH_LAMP, GROUND, GROUND + PATH_LAMP.h, PATH_LAMP.r),
    block(
      name("path-lamp-head"),
      "crateGrey",
      { x: PATH_LAMP.x, y: GROUND + PATH_LAMP.h + PATH_LAMP.head.h / 2, z: PATH_LAMP.z },
      PATH_LAMP.head,
    ),
  ];
}

/** Everything round the petrol station, each at its own place in the scene. */
export const FESTIVAL_PETROL_YARD_PARTS: readonly BoxPart[] = [
  ...greenery(),
  ...timberShed(),
  ...carport(),
  ...neighbours(),
  ...vacuum(),
  ...signs(),
];
