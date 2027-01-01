/**
 * What is fenced off round the festival tent, built after the aerial photos:
 * the construction fences with the sponsors' banners along the street and
 * round the yard behind the stage, the signs before the barriers across the way in, the ball
 * fence at the football pitch, the table tennis table, the containers for
 * clothes and glass and the grey one behind the tent. Plain parts like the
 * tent's (centimeters), set where `FESTIVAL_FENCE_SPOTS` says.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, PictureClip } from "./box-model";
import { block, FESTIVAL_FENCE_SPOTS, FESTIVAL_GROUNDS_SPOTS, post, type TurnedParts } from "./festival-scene";
import { bar, beam, between, picture, type Spot } from "./festival-shapes";

/** Everything printed for the fences, in the order it lies on their one picture (row by row from the top left). */
export const FENCE_PRINTS = [
  "maultaschenfest",
  "kuebert",
  "adamczyk",
  "musikverein",
  "lutz",
  "events",
  "amrein",
  "clothes",
  "glass",
  "club",
] as const;

/** One of the prints. */
export type FencePrint = (typeof FENCE_PRINTS)[number];

/** How the prints lie on their picture: so many side by side, so many rows. */
export const FENCE_SHEET = { columns: 4, rows: 3 };

/** How big each print is laid out (in units of its own): every label on a container has these proportions. */
export const PRINT_SIZE = { width: 512, height: 280 };

/** How much of its place (from the top) the music club's strip for its trailer takes up. */
export const CLUB_STRIP = 0.35;

/** The heights and places everything goes by. */
const { ground: GROUND, wall, stageEnd, pitch } = FESTIVAL_FENCE_SPOTS;

/**
 * A panel of a construction fence (cm): its frame's `tube`s, as `high` as it
 * is, its lower one `up` from the ground, clear of the `foot` (a block across
 * the fence, one at each joint) whose holes its uprights stand in; the `banner`
 * on it (`low` and `high` edge, `in` from its uprights, `out` before the frame).
 */
const PANEL = {
  tube: 2,
  up: 17,
  high: 200,
  foot: { l: 70, w: 24, h: 14 },
  banner: { low: 20, high: 196, in: 2, out: 3 },
};

/**
 * A fence's foot, a cast concrete block after its photo (cm, `PANEL.foot` in
 * size): its upright edges cut off by `cut`; through it three `pairs` of holes
 * (`r` round, each `aside` from its middle line), the panels' uprights in the
 * middle one, a small `notch` in its long edges beside each; a finer hole
 * (`vent`). It is solid but for a hollow at both ends to grip it by, `deep`
 * into it, `up` to there and `w` wide, narrower at the bottom (the `lip`).
 */
const FOOT = {
  cut: 2.5,
  pairs: [{ along: -22.5 }, { along: 0 }, { along: 22.5 }],
  hole: { r: 2.5, aside: 5.2, corners: 12 },
  notch: { w: 1, d: 0.6 },
  vent: { along: -13.8, across: -2.2, r: 1 },
  grip: { deep: 8, up: 7.5, w: 12 },
  lip: { w: 8, h: 1.8 },
};

/**
 * The fence along the street: right along the pavement's edge, its feet just
 * `clear` of it on the grass. From the stream's side (`from`) one panel to where the
 * pavement is as wide as it gets (`bend`), so many `panels` of the same length on `to` the
 * barriers across the way in and one more `back` beside those; and what hangs on the panels.
 */
const STREET_FENCE: {
  clear: number;
  from: number;
  bend: number;
  to: number;
  panels: number;
  back: Spot;
  prints: FencePrint[];
} = {
  clear: 3,
  from: -945,
  bend: -810,
  to: 1262,
  panels: 6,
  back: { x: 1305, z: 520 },
  prints: ["musikverein", "maultaschenfest", "kuebert", "adamczyk", "musikverein", "lutz", "events", "amrein"],
};

/** The fence round the yard behind the stage: likewise, its first foot right at the tent's right corner, its last one beside the toilet trailer. */
const YARD_FENCE: { joints: Spot[]; prints: FencePrint[] } = {
  joints: [
    { x: 1330, z: -3556 },
    { x: 1290, z: -3890 },
    { x: 960, z: -3985 },
    { x: 600, z: -3990 },
    { x: 270, z: -3950 },
    { x: -90, z: -3820 },
    { x: -400, z: -3700 },
    { x: -727, z: -3692 },
  ],
  prints: ["musikverein", "musikverein", "amrein", "lutz", "kuebert", "musikverein", "musikverein"],
};

/**
 * What lies in that yard (cm, across from the tent's right `corner`, out from
 * its end): a pile of `boards` one on the other, the orange `crate`, the grey
 * uprights (`posts`) leaning on nothing.
 */
const YARD = {
  corner: 1345,
  boards: [
    { from: { in: 190, out: 160 }, to: { in: 430, out: 270 }, t: 60 },
    { from: { in: 180, out: 200 }, to: { in: 440, out: 220 }, t: 70 },
    { from: { in: 210, out: 270 }, to: { in: 410, out: 170 }, t: 25 },
  ],
  board: 12,
  crate: { in: 525, out: 276, w: 90, h: 70, d: 150 },
  posts: { from: { in: 650, out: 200 }, every: 65, count: 6, s: 14, h: 110 },
};

/**
 * The two signs before the barriers across the way in (cm), as measured in the
 * photos: at the tent's side `noEntry`, at the car park's `noStopping`; each on
 * a `pole` in its `foot`, a round face (`r`) with a red ring round its inner
 * field (`inner`), a small `plate` below it; the no-stopping sign's `cross`.
 */
const SIGNS = {
  noEntry: { x: 1409, z: 875 },
  noStopping: { x: 2012, z: 740 },
  h: 215,
  pole: 3,
  r: 30,
  inner: 21,
  t: 1.5,
  cross: 6,
  plate: { w: 38, h: 24, below: 4 },
  foot: { w: 78, h: 12, d: 42 },
};

/**
 * The ball fence (cm), in the pitch's frame: along the slope's upper edge,
 * `off` it, from `from` on so many `fields` of `l`; its square posts (`s`)
 * `high`.
 */
const BALL_FENCE = {
  from: -1157,
  off: 45,
  fields: 9,
  l: 250,
  s: 8,
  high: 535,
  up: 6,
};

/**
 * The bare construction fences at the stream, their joints as measured: `on`
 * from the ball fence's end past the table tennis table, then slanting to the
 * bank and back right along its edge towards the tent.
 */
const BANK_FENCE: Spot[] = [
  { x: -1521, z: -4708 },
  { x: -1869, z: -4672 },
  { x: -2222, z: -4622 },
  { x: -2575, z: -4530 },
  { x: -2880, z: -4335 },
  { x: -3204, z: -4169 },
  { x: -3081, z: -3852 },
  { x: -2959, z: -3540 },
];

/**
 * The concrete table tennis table (cm): the paved spot it stands on (along the
 * line between its `ends`, `w` wide), its `top` along that line (the grey
 * `field` `in` from its light edge, proud of it), three `legs` under it (one in the
 * middle, the others `out` from it, `t` thick; each a slab with the outline of
 * its one half, `out` from the middle and so far `up`: the spreading foot, the
 * upright, the arm under the top) and the steel `net` across its middle
 * (`h` high, a `rail` along its upper edge).
 */
const TABLE = {
  ends: [
    { x: -2260, z: -3900 },
    { x: -2617, z: -4508 },
  ] as [Spot, Spot],
  w: 400,
  h: 1,
  top: { l: 274, w: 152, h: 76, t: 6 },
  field: { in: 4, over: 0.2 },
  legs: {
    out: 98,
    t: 16,
    half: [
      { out: 55, up: 0 },
      { out: 55, up: 11 },
      { out: 21, up: 24 },
      { out: 16, up: 34 },
      { out: 16, up: 58 },
      { out: 66, up: 61 },
      { out: 66, up: 70 },
    ],
    rounding: 1,
  },
  net: { h: 15, rail: 0.8 },
};

/**
 * The containers beyond the yard (cm, across from the tent's left wall, out
 * from its end): the white ones for clothes and shoes in a row (their widths,
 * heights and the gap before each), then the dark blue ones for glass (`count`,
 * `every` so far; upright sides up to `side`, a round lid over them), each
 * with its label (`in` from the sides, its upper edge at `top` of the height; as
 * high as its print is, so that nothing on it is stretched).
 */
const CONTAINERS = {
  clothes: {
    from: -60,
    out: 823,
    d: 115,
    lid: 6,
    row: [
      { gap: 0, w: 118, h: 205 },
      { gap: 2, w: 118, h: 205 },
      { gap: 10, w: 118, h: 205 },
      { gap: 2, w: 118, h: 205 },
      { gap: 4, w: 85, h: 130 },
    ],
  },
  glass: { from: 622, out: 846, count: 4, every: 121, w: 104, d: 120, side: 100, rise: 45, steps: 10 },
  label: { proud: 0.5, in: 8, top: 0.9 },
};

/** The grey open container behind the tent (cm): its middle from the tent's left wall and stage end, its walls. */
const GREY_BOX = { out: 585, along: 1042, s: 118, h: 100, t: 5 };

/**
 * Which part of their picture a print is.
 *
 * @param print - the print
 * @returns its place there
 */
export function fenceClip(print: FencePrint): PictureClip {
  const { columns, rows } = FENCE_SHEET;
  const at = FENCE_PRINTS.indexOf(print);
  const column = at % columns;
  const row = Math.floor(at / columns);
  return {
    left: column / columns,
    right: (column + 1) / columns,
    bottom: 1 - (row + 1) / rows,
    top: 1 - row / rows,
  };
}

/**
 * Which part of the prints' picture the music club's strip for its trailer is.
 *
 * @returns its place there: the upper part of its print's
 */
export function clubStripClip(): PictureClip {
  const whole = fenceClip("club");
  return { ...whole, bottom: whole.top - CLUB_STRIP * (whole.top - whole.bottom) };
}

/**
 * A point moved off a line, towards whoever sees its first end on the left.
 *
 * @param at - the point
 * @param ends - the line's ends
 * @param out - how far
 * @returns the moved point
 */
function before(at: Spot, ends: [Spot, Spot], out: number): Spot {
  const [a, b] = ends;
  const l = Math.hypot(b.x - a.x, b.z - a.z);
  return { x: at.x - ((b.z - a.z) / l) * out, z: at.z + ((b.x - a.x) / l) * out };
}

/**
 * The way along the fence at one of its joints: there its foot lies across it.
 * Where the fence turns, that is halfway between the two panels.
 *
 * @param joints - the fence's joints
 * @param i - which of them
 * @returns the way, 1 long
 */
function alongAt(joints: readonly Spot[], i: number): Spot {
  const ways = [joints.slice(i - 1, i + 1), joints.slice(i, i + 2)]
    .filter((pair) => pair.length > 1)
    .map(([a, b]) => {
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      return { x: (b.x - a.x) / l, z: (b.z - a.z) / l };
    });
  const sum = { x: ways.reduce((s, way) => s + way.x, 0), z: ways.reduce((s, way) => s + way.z, 0) };
  const l = Math.hypot(sum.x, sum.z);
  return { x: sum.x / l, z: sum.z / l };
}

/**
 * A fence's foot (see {@link FOOT}), lying across the fence.
 *
 * @param name - the start of the fence's parts' names
 * @param which - which of its feet
 * @param joint - its middle
 * @param on - the way along the fence there
 * @returns its parts
 */
function siteFoot(name: string, which: number, joint: Spot, on: Spot): BoxPart[] {
  const { l, w, h } = PANEL.foot;
  const { cut, pairs, hole, notch, vent, grip, lip } = FOOT;
  // a point so far along the block (before the fence) and across it (along the fence)
  const at = (along: number, across: number): Spot => ({
    x: joint.x - on.z * along + on.x * across,
    z: joint.z + on.x * along + on.z * across,
  });
  const round = (along: number, across: number, r: number): Spot[] =>
    Array.from({ length: hole.corners }, (_, i) => {
      const angle = (i * 2 * Math.PI) / hole.corners;
      return at(along + r * Math.cos(angle), across + r * Math.sin(angle));
    });
  // one long edge with its notches, from the one end to the other
  const edge = (side: number): Spot[] => [
    at(-l / 2 + cut, (side * w) / 2),
    ...pairs.flatMap(({ along }) => [
      at(along - notch.w / 2, (side * w) / 2),
      at(along, side * (w / 2 - notch.d)),
      at(along + notch.w / 2, (side * w) / 2),
    ]),
    at(l / 2 - cut, (side * w) / 2),
  ];
  // one end, from its corner on the side the long edge before it ends at, round the hollow in it
  const end = (way: number, hollow: number): Spot[] => [
    at((way * l) / 2, way * (cut - w / 2)),
    ...(hollow > 0
      ? [
          at((way * l) / 2, (-way * hollow) / 2),
          at(way * (l / 2 - grip.deep), (-way * hollow) / 2),
          at(way * (l / 2 - grip.deep), (way * hollow) / 2),
          at((way * l) / 2, (way * hollow) / 2),
        ]
      : []),
    at((way * l) / 2, way * (w / 2 - cut)),
  ];
  const holes = [
    ...pairs.flatMap(({ along }) => [-1, 1].map((side) => round(along, side * hole.aside, hole.r))),
    round(vent.along, vent.across, vent.r),
  ];
  const layer = (part: string, hollow: number, from: number, to: number): BoxPart => ({
    kind: "flat",
    name: `${name}-${part}`,
    material: "roughConcrete",
    thickness: to - from,
    outline: [...edge(-1), ...end(1, hollow), ...edge(1).reverse(), ...end(-1, hollow)],
    holes,
    position: { x: 0, y: GROUND + (from + to) / 2, z: 0 },
  });
  return [
    layer(`foot-${which}`, 0, grip.up, h),
    layer(`base-${which}-middle`, grip.w, lip.h, grip.up),
    layer(`base-${which}-lip`, lip.w, 0, lip.h),
  ];
}

/**
 * A construction fence from joint to joint: at each joint a foot, between two
 * of them a panel, wire or with a banner over it, its uprights in the feet's
 * holes.
 *
 * @param name - the start of its parts' names
 * @param joints - where its joints are, from the left to the right as its banners are read
 * @param prints - what hangs on its panels (nothing: the bare wire)
 * @returns its parts
 */
function siteFence(name: string, joints: readonly Spot[], prints: readonly (FencePrint | undefined)[]): BoxPart[] {
  const { tube, up, high, banner } = PANEL;
  return joints.flatMap((joint, i): BoxPart[] => {
    const next = joints[i + 1] as Spot | undefined;
    const parts = siteFoot(name, i + 1, joint, alongAt(joints, i));
    if (next) {
      // the hole of a foot's middle pair on the one or the other side of its middle
      const holeAt = (k: number, side: number): Spot => {
        const on = alongAt(joints, k);
        return { x: joints[k].x + on.x * side * FOOT.hole.aside, z: joints[k].z + on.z * side * FOOT.hole.aside };
      };
      const uprights: [Spot, Spot] = [holeAt(i, 1), holeAt(i + 1, -1)];
      const [left, right] = uprights;
      const print = prints[i];
      const panel = `${name}-panel-${i + 1}`;
      parts.push(
        ...uprights.map((at, k) => post(`${panel}-upright-${k + 1}`, "stainless", at, GROUND, GROUND + high, tube)),
        ...[up, high].map((y, k) =>
          bar(`${panel}-bar-${k + 1}`, "stainless", { ...left, y: GROUND + y }, { ...right, y: GROUND + y }, tube),
        ),
      );
      if (print) {
        const share = banner.in / Math.hypot(right.x - left.x, right.z - left.z);
        const [from, to] = [between(left, right, share), between(left, right, 1 - share)];
        const front: [Spot, Spot] = [before(from, uprights, banner.out), before(to, uprights, banner.out)];
        const size = { low: GROUND + banner.low, h: banner.high - banner.low };
        parts.push(picture(`${panel}-banner`, "printFences", front, size.low, size.h, fenceClip(print)));
      } else parts.push(picture(`${panel}-wire`, "fenceMesh", uprights, GROUND + up, high - up));
    }
    return parts;
  });
}

/**
 * A point beside the pavement's edge, on the tent's side: as far off that a
 * fence's foot there ends just clear of it.
 *
 * @param x - where across the tent the edge is left
 * @returns the point
 */
function besidePavement(x: number): Spot {
  const { inner } = FESTIVAL_GROUNDS_SPOTS.street;
  const off = PANEL.foot.l / 2 + STREET_FENCE.clear;
  // the edge's slope to the left and to the right of there: where it bends, the point lies off both
  const [left, right] = [inner(x) - inner(x - 1), inner(x + 1) - inner(x)];
  const [a, b] = [left, right].map((slope) => ({ x: slope / Math.hypot(1, slope), z: -1 / Math.hypot(1, slope) }));
  const by = off / (1 + a.x * b.x + a.z * b.z);
  return { x: x + (a.x + b.x) * by, z: inner(x) + (a.z + b.z) * by };
}

/**
 * The fence with the sponsors' banners along the street.
 *
 * @returns its parts
 */
function streetFence(): BoxPart[] {
  const { from, bend, to, panels, back, prints } = STREET_FENCE;
  const along = Array.from({ length: panels + 1 }, (_, i) => besidePavement(bend + ((to - bend) * i) / panels));
  const joints = [besidePavement(from), ...along, back];
  return siteFence("outside-fence-street", joints, prints);
}

/**
 * A place in the yard behind the stage.
 *
 * @param at - where it is
 * @param at.in - how far from the tent's right corner towards the left
 * @param at.out - how far beyond the tent's end
 * @returns the point
 */
function inYard(at: { in: number; out: number }): Spot {
  return { x: YARD.corner - at.in, z: stageEnd - at.out };
}

/**
 * The yard behind the stage: its fence and what lies in it.
 *
 * @returns its parts
 */
function stageYard(): BoxPart[] {
  const { boards, board, crate, posts } = YARD;
  const box = inYard(crate);
  return [
    ...siteFence("outside-fence-yard", YARD_FENCE.joints, YARD_FENCE.prints),
    ...boards.map(({ from, to, t }, i) =>
      beam(`outside-fence-board-${i + 1}`, "playWood", [inYard(from), inYard(to)], GROUND + i * board, board, t),
    ),
    block(
      "outside-fence-crate",
      "stationOrange",
      { x: box.x, y: GROUND + crate.h / 2, z: box.z },
      { w: crate.w, h: crate.h, d: crate.d },
    ),
    ...Array.from({ length: posts.count }, (_, i) => {
      const at = inYard({ in: posts.from.in + i * posts.every, out: posts.from.out });
      return block(
        `outside-fence-prop-${i + 1}`,
        "crateGrey",
        { x: at.x, y: GROUND + posts.h / 2, z: at.z },
        { w: posts.s, h: posts.h, d: posts.s },
      );
    }),
  ];
}

/**
 * One of the signs before the barriers across the way in, seen from the street.
 *
 * @param name - the start of its parts' names
 * @param at - where it stands
 * @param field - what is inside its red ring
 * @returns its parts
 */
function waySign(name: string, at: Spot, field: BoxMaterial): BoxPart[] {
  const { h, pole, r, inner, t, plate, foot } = SIGNS;
  const middle = GROUND + h - r;
  const disc = (which: string, material: BoxMaterial, radius: number, out: number): BoxPart => ({
    kind: "cylinder",
    name: `${name}-${which}`,
    material,
    radius,
    length: t,
    position: { x: at.x, y: middle, z: at.z + pole + out },
  });
  return [
    block(`${name}-foot`, "black", { x: at.x, y: GROUND + foot.h / 2, z: at.z }, { w: foot.w, h: foot.h, d: foot.d }),
    post(`${name}-pole`, "stainless", at, GROUND, GROUND + h, pole),
    disc("ring", "tagRed", r, t / 2),
    disc("field", field, inner, t),
    block(
      `${name}-plate`,
      "sumupWhite",
      { x: at.x, y: middle - r - plate.below - plate.h / 2, z: at.z + pole + t / 2 },
      { w: plate.w, h: plate.h, d: t },
    ),
  ];
}

/**
 * The signs before the barriers across the way in: no entry, and no stopping.
 *
 * @returns their parts
 */
function waySigns(): BoxPart[] {
  const { noEntry, noStopping, h, pole, r, inner, t, cross } = SIGNS;
  const reach = inner * Math.SQRT1_2;
  const middle = { x: noStopping.x, y: GROUND + h - r, z: noStopping.z + pole + 2 * t };
  return [
    ...waySign("outside-barrier-sign", noEntry, "sumupWhite"),
    ...waySign("outside-stopping-sign", noStopping, "tagBlue"),
    ...[-1, 1].map((side, i): BoxPart => ({
      kind: "quad",
      name: `outside-stopping-sign-cross-${i + 1}`,
      material: "tagRed",
      points: [
        { x: side * (cross / 2 - reach), y: -reach - cross / 2, z: 0 },
        { x: side * (reach + cross / 2), y: reach - cross / 2, z: 0 },
        { x: side * (reach - cross / 2), y: reach + cross / 2, z: 0 },
        { x: side * (-reach - cross / 2), y: cross / 2 - reach, z: 0 },
      ],
      position: middle,
    })),
  ];
}

/**
 * The green ball fence along the football pitch, and the construction fences
 * from its end on to the stream and along its bank.
 *
 * @returns their parts
 */
function ballFence(): BoxPart[] {
  const { from, off, fields, l, s, high, up } = BALL_FENCE;
  const at = (x: number): Spot => pitch.world(x, pitch.top + off);
  const name = "outside-ball-fence";
  return [
    ...Array.from({ length: fields + 1 }, (_, i) => {
      const x = from + i * l;
      return beam(`${name}-post-${i + 1}`, "tarpGreen", [at(x - s / 2), at(x + s / 2)], GROUND, high, s);
    }),
    ...Array.from({ length: fields }, (_, i) =>
      picture(`${name}-wire-${i + 1}`, "ballMesh", [at(from + i * l), at(from + (i + 1) * l)], GROUND + up, high - up),
    ),
    ...siteFence("outside-fence-pitch", BANK_FENCE, []),
  ];
}

/**
 * The table tennis table: its top, legs and net, laid out along x round its
 * middle.
 *
 * @returns its parts
 */
function tennisTable(): BoxPart[] {
  const { top, field, legs, net } = TABLE;
  const name = (part: string): string => `outside-tennis-${part}`;
  const face = GROUND + top.h;
  const slab = face - field.over;
  // a leg's outline: its one half, and back down the other
  const outline = [
    ...legs.half.map(({ out, up }) => ({ z: out, y: up })),
    ...[...legs.half].reverse().map(({ out, up }) => ({ z: -out, y: up })),
  ];
  const ends: [Spot, Spot] = [
    { x: 0, z: top.w / 2 },
    { x: 0, z: -top.w / 2 },
  ];
  const upper = face + net.h;
  return [
    block(name("top"), "paving", { x: 0, y: slab - top.t / 2, z: 0 }, { w: top.l, h: top.t, d: top.w }),
    block(
      name("field"),
      "crateGrey",
      { x: 0, y: slab, z: 0 },
      { w: top.l - 2 * field.in, h: 2 * field.over, d: top.w - 2 * field.in },
    ),
    ...[-legs.out, 0, legs.out].map((x, i): BoxPart => ({
      kind: "profile",
      name: name(`leg-${i + 1}`),
      material: "concrete",
      thickness: legs.t,
      outline,
      rounding: legs.rounding,
      position: { x, y: GROUND, z: 0 },
    })),
    picture(name("net"), "tableNet", ends, face, net.h),
    bar(name("net-rail"), "stainless", { ...ends[0], y: upper }, { ...ends[1], y: upper }, net.rail),
  ];
}

/** The table tennis table, turned along its paved spot. */
export const FESTIVAL_TENNIS: TurnedParts = (() => {
  const [a, b] = TABLE.ends;
  return {
    parts: tennisTable(),
    at: { ...between(a, b, 1 / 2), y: 0, turn: Math.atan2(a.z - b.z, b.x - a.x) },
  };
})();

/**
 * A label on a container's front (towards the tent).
 *
 * @param name - the container's name
 * @param print - what is on it
 * @param box - the container
 * @param box.x - its middle across
 * @param box.w - how wide it is
 * @param box.front - its front
 * @param box.h - how high the front is
 * @returns the label
 */
function label(name: string, print: FencePrint, box: { x: number; w: number; front: number; h: number }): BoxPart {
  const { proud, in: inside, top } = CONTAINERS.label;
  const half = box.w / 2 - inside;
  const h = (2 * half * PRINT_SIZE.height) / PRINT_SIZE.width;
  const z = box.front + proud;
  return picture(
    `${name}-label`,
    "printFences",
    [
      { x: box.x - half, z },
      { x: box.x + half, z },
    ],
    GROUND + box.h * top - h,
    h,
    fenceClip(print),
  );
}

/**
 * The containers for clothes and shoes, and those for glass beside them.
 *
 * @returns their parts
 */
function containers(): BoxPart[] {
  const { clothes, glass } = CONTAINERS;
  const clothesZ = stageEnd - clothes.out;
  const glassZ = stageEnd - glass.out;
  // the clothes containers' flap: over the half away from the tent
  const flap = clothes.d / 2;
  // the lid: half an ellipse over the upright sides
  const lid = Array.from({ length: glass.steps + 1 }, (_, i) => {
    const angle = (i / glass.steps) * Math.PI;
    return { x: (Math.cos(angle) * glass.w) / 2, y: glass.side + Math.sin(angle) * glass.rise };
  });
  return [
    ...clothes.row.flatMap(({ w, h }, i): BoxPart[] => {
      const taken = clothes.row.slice(0, i + 1).reduce((sum, one, k) => sum + one.gap + (k < i ? one.w : 0), 0);
      const x = wall + clothes.from + taken + w / 2;
      const name = `outside-container-clothes-${i + 1}`;
      return [
        block(name, "sumupWhite", { x, y: GROUND + h / 2, z: clothesZ }, { w, h, d: clothes.d }),
        block(
          `${name}-flap`,
          "crateGrey",
          { x, y: GROUND + h + clothes.lid / 2, z: clothesZ - (clothes.d - flap) / 2 },
          { w: w - clothes.lid, h: clothes.lid, d: flap },
        ),
        label(name, "clothes", { x, w, front: clothesZ + clothes.d / 2, h }),
      ];
    }),
    ...Array.from({ length: glass.count }, (_, i): BoxPart[] => {
      const x = wall + glass.from + i * glass.every;
      const name = `outside-container-glass-${i + 1}`;
      return [
        block(
          name,
          "crateGrey",
          { x, y: GROUND + glass.side / 2, z: glassZ },
          { w: glass.w, h: glass.side, d: glass.d },
        ),
        {
          kind: "section",
          name: `${name}-lid`,
          material: "containerBlue",
          thickness: glass.d,
          outline: lid,
          position: { x, y: GROUND, z: glassZ },
        },
        label(name, "glass", { x, w: glass.w, front: glassZ + glass.d / 2, h: glass.side }),
      ];
    }).flat(),
  ];
}

/**
 * The grey open container on the gravel behind the tent.
 *
 * @returns its walls and its bottom
 */
function greyBox(): BoxPart[] {
  const { out, along, s, h, t } = GREY_BOX;
  const at: Spot = { x: wall - out, z: stageEnd + along };
  const off = (s - t) / 2;
  const y = GROUND + h / 2;
  return [
    block("outside-container-grey-bottom", "crateGrey", { ...at, y: GROUND + t }, { w: s, h: t, d: s }),
    ...[-off, off].flatMap((by, i) => [
      block(`outside-container-grey-end-${i + 1}`, "crateGrey", { x: at.x, y, z: at.z + by }, { w: s, h, d: t }),
      block(
        `outside-container-grey-side-${i + 1}`,
        "crateGrey",
        { x: at.x + by, y, z: at.z },
        { w: t, h, d: s - 2 * t },
      ),
    ]),
  ];
}

/** The fences, signs and containers round the festival tent, and the table tennis table's paved spot. */
export const FESTIVAL_FENCE_PARTS: readonly BoxPart[] = [
  ...streetFence(),
  ...stageYard(),
  ...waySigns(),
  ...ballFence(),
  beam("outside-tennis-spot", "paving", TABLE.ends, GROUND, TABLE.h, TABLE.w),
  ...containers(),
  ...greyBox(),
];
