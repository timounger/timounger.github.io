/**
 * What is fenced off round the festival tent, built after the aerial photos:
 * the construction fences with the sponsors' banners along the street and
 * round the yard behind the stage, the barriers across the way in, the ball
 * fence at the football pitch, the table tennis table, the containers for
 * clothes and glass and the grey one behind the tent. Plain parts like the
 * tent's (centimeters), set where `FESTIVAL_FENCE_SPOTS` says.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, PictureClip } from "./box-model";
import { block, FESTIVAL_FENCE_SPOTS, post } from "./festival-scene";
import { bar, beam, between, picture, type Spot } from "./festival-shapes";

/** Everything printed for the fences, in the order it lies on their one picture (row by row from the top left). */
export const FENCE_PRINTS = [
  "kkl",
  "maultaschenfest",
  "kuebert",
  "adamczyk",
  "musikverein",
  "lutz",
  "events",
  "amrein",
  "meadow",
  "clothes",
  "glass",
  "barrier",
] as const;

/** One of the prints. */
export type FencePrint = (typeof FENCE_PRINTS)[number];

/** How the prints lie on their picture: so many side by side, so many rows. */
export const FENCE_SHEET = { columns: 4, rows: 3 };

/** The heights and places everything goes by. */
const { ground: GROUND, wall, stageEnd, way, pitch } = FESTIVAL_FENCE_SPOTS;

/**
 * A panel of a construction fence (cm): its frame's `tube`s, as `high` as it
 * is, `up` from the ground on its `foot` (a block across the fence, one at
 * each joint), its uprights `in` from the joint; the `banner` on it (`low`
 * and `high` edge, `in` from its ends, `out` before the frame).
 */
const PANEL = {
  tube: 2,
  up: 14,
  high: 200,
  in: 5,
  foot: { l: 70, w: 24, h: 14 },
  banner: { low: 20, high: 196, in: 7, out: 3 },
};

/**
 * The fence along the street: its joints as measured, from the stream's side
 * to the way in and back round to the tent's corner, and what hangs on the
 * panels between them.
 */
const STREET_FENCE: { joints: Spot[]; prints: FencePrint[] } = {
  joints: [
    { x: -973, z: 1272 },
    { x: -759, z: 1116 },
    { x: -397, z: 1055 },
    { x: -50, z: 1040 },
    { x: 298, z: 1034 },
    { x: 617, z: 1040 },
    { x: 1008, z: 1015 },
    { x: 1349, z: 833 },
    { x: 1395, z: 545 },
  ],
  prints: ["kkl", "maultaschenfest", "kuebert", "adamczyk", "musikverein", "lutz", "events", "amrein"],
};

/** The fence round the yard behind the stage: likewise, from the tent's right corner to its left one. */
const YARD_FENCE: { joints: Spot[]; prints: (FencePrint | undefined)[] } = {
  joints: [
    { x: 1400, z: -3570 },
    { x: 1290, z: -3890 },
    { x: 960, z: -3985 },
    { x: 600, z: -3990 },
    { x: 270, z: -3950 },
    { x: -90, z: -3820 },
    { x: -400, z: -3700 },
    { x: -700, z: -3700 },
  ],
  prints: ["musikverein", "musikverein", undefined, "lutz", "meadow", undefined, undefined],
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
 * The barriers across the way in (cm): so many of them, each `l` long and `h`
 * high, `gap` apart, its striped `board` on top, a `rail` below, its
 * uprights and its black feet; beside them the no-entry `sign` on its pole.
 * They stand across the way at `z`, the first `in` from its edge at the tent,
 * and leave a way for people on foot at the car park's side.
 */
const BARRIER = {
  z: 690,
  in: 20,
  count: 4,
  l: 114,
  gap: 4,
  h: 100,
  board: { h: 28, t: 5 },
  rail: { up: 14, h: 8 },
  bars: { count: 6, w: 6, t: 3 },
  foot: { in: 20, l: 60, w: 12, h: 6 },
  sign: { in: 45, out: 75, h: 215, pole: 3, r: 30, white: 21, t: 1.5, foot: { w: 70, h: 12, d: 40 } },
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
 * bank and back along it towards the tent; and, after a gap, along the bank
 * `behind` the football pitch's second goal.
 */
const BANK_FENCE: { on: Spot[]; behind: Spot[] } = {
  on: [
    { x: -1521, z: -4708 },
    { x: -1869, z: -4672 },
    { x: -2222, z: -4622 },
    { x: -2553, z: -4540 },
    { x: -2855, z: -4348 },
    { x: -3150, z: -4190 },
    { x: -2945, z: -3904 },
    { x: -2782, z: -3614 },
  ],
  behind: [
    { x: -3305, z: -4490 },
    { x: -3432, z: -4820 },
    { x: -3480, z: -5165 },
    { x: -3565, z: -5515 },
  ],
};

/**
 * The table tennis table (cm): the paved spot it stands on (along the line
 * between its `ends`, `w` wide), its stone `top` along it and two
 * `legs` across under it.
 */
const TABLE = {
  ends: [
    { x: -2260, z: -3900 },
    { x: -2617, z: -4508 },
  ] as [Spot, Spot],
  w: 400,
  h: 1,
  top: { l: 274, w: 152, h: 76, t: 8 },
  legs: { out: 75, l: 110, t: 14 },
};

/**
 * The containers beyond the yard (cm, across from the tent's left wall, out
 * from its end): the white ones for clothes and shoes in a row (their widths,
 * heights and the gap before each), then the dark blue ones for glass (`count`,
 * `every` so far; upright sides up to `side`, a round lid over them), each
 * with its label.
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
  label: { proud: 0.5, in: 8, low: 0.35, high: 0.9 },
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
 * A construction fence from joint to joint: at each joint a foot, between two
 * of them a panel, wire or with a banner over it.
 *
 * @param name - the start of its parts' names
 * @param joints - where its joints are, from the left to the right as its banners are read
 * @param prints - what hangs on its panels (nothing: the bare wire)
 * @returns its parts
 */
function siteFence(name: string, joints: readonly Spot[], prints: readonly (FencePrint | undefined)[]): BoxPart[] {
  const { tube, up, high, foot, banner } = PANEL;
  return joints.flatMap((joint, i): BoxPart[] => {
    const next = joints[i + 1] as Spot | undefined;
    const ends: [Spot, Spot] = next ? [joint, next] : [joints[i - 1], joint];
    const across: [Spot, Spot] = [before(joint, ends, -foot.l / 2), before(joint, ends, foot.l / 2)];
    const parts = [beam(`${name}-foot-${i + 1}`, "concrete", across, GROUND, foot.h, foot.w)];
    if (next) {
      const l = Math.hypot(next.x - joint.x, next.z - joint.z);
      const inside = (by: number): [Spot, Spot] => [between(joint, next, by / l), between(joint, next, 1 - by / l)];
      const uprights = inside(PANEL.in);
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
        const [from, to] = inside(banner.in);
        const front: [Spot, Spot] = [before(from, ends, banner.out), before(to, ends, banner.out)];
        const size = { low: GROUND + banner.low, h: banner.high - banner.low };
        parts.push(picture(`${panel}-banner`, "printFences", front, size.low, size.h, fenceClip(print)));
      } else parts.push(picture(`${panel}-wire`, "fenceMesh", uprights, GROUND + up, high - up));
    }
    return parts;
  });
}

/**
 * The fence with the sponsors' banners along the street.
 *
 * @returns its parts
 */
function streetFence(): BoxPart[] {
  return siteFence("outside-fence-street", STREET_FENCE.joints, STREET_FENCE.prints);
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
 * One of the barriers across the way in.
 *
 * @param name - the start of its parts' names
 * @param x - its left end
 * @returns its parts
 */
function barrier(name: string, x: number): BoxPart[] {
  const { l, h, board, rail, bars, foot } = BARRIER;
  const { z } = BARRIER;
  const middle = x + l / 2;
  const face: [Spot, Spot] = [
    { x, z: z + board.t / 2 + CONTAINERS.label.proud },
    { x: x + l, z: z + board.t / 2 + CONTAINERS.label.proud },
  ];
  const low = GROUND + h - board.h;
  return [
    block(`${name}-board`, "sumupWhite", { x: middle, y: low + board.h / 2, z }, { w: l, h: board.h, d: board.t }),
    picture(`${name}-stripes`, "printFences", face, low, board.h, fenceClip("barrier")),
    block(
      `${name}-rail`,
      "sumupWhite",
      { x: middle, y: GROUND + rail.up + rail.h / 2, z },
      { w: l, h: rail.h, d: board.t },
    ),
    ...Array.from({ length: bars.count }, (_, i) =>
      block(
        `${name}-bar-${i + 1}`,
        "sumupWhite",
        { x: x + bars.w / 2 + (i * (l - bars.w)) / (bars.count - 1), y: GROUND + (rail.up + h - board.h) / 2, z },
        { w: bars.w, h: h - board.h - rail.up, d: bars.t },
      ),
    ),
    ...[x + foot.in, x + l - foot.in].map((at, i) =>
      block(
        `${name}-foot-${i + 1}`,
        "black",
        { x: at, y: GROUND + foot.h / 2, z },
        { w: foot.w, h: foot.h, d: foot.l },
      ),
    ),
  ];
}

/**
 * The barriers across the way in, and the no-entry sign before them.
 *
 * @returns their parts
 */
function wayIn(): BoxPart[] {
  const { count, l, gap, sign, z, in: inside } = BARRIER;
  const at: Spot = { x: way.from + sign.in, z: z + sign.out };
  const disc = (which: string, material: BoxMaterial, radius: number, out: number): BoxPart => ({
    kind: "cylinder",
    name: `outside-barrier-sign-${which}`,
    material,
    radius,
    length: sign.t,
    position: { x: at.x, y: GROUND + sign.h - sign.r, z: at.z + sign.pole + out },
  });
  return [
    ...Array.from({ length: count }, (_, i) =>
      barrier(`outside-barrier-${i + 1}`, way.from + inside + i * (l + gap)),
    ).flat(),
    block(
      "outside-barrier-sign-foot",
      "black",
      { x: at.x, y: GROUND + sign.foot.h / 2, z: at.z },
      { w: sign.foot.w, h: sign.foot.h, d: sign.foot.d },
    ),
    post("outside-barrier-sign-pole", "stainless", at, GROUND, GROUND + sign.h, sign.pole),
    disc("ring", "tagRed", sign.r, sign.t / 2),
    disc("white", "sumupWhite", sign.white, sign.t),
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
    ...siteFence("outside-fence-pitch", BANK_FENCE.on, []),
    ...siteFence("outside-fence-goal", BANK_FENCE.behind, []),
  ];
}

/**
 * The table tennis table on its paved spot.
 *
 * @returns its parts
 */
function tennisTable(): BoxPart[] {
  const { ends, w, h, top, legs } = TABLE;
  const [a, b] = ends;
  const l = Math.hypot(b.x - a.x, b.z - a.z);
  const along = { x: (b.x - a.x) / l, z: (b.z - a.z) / l };
  const middle = between(a, b, 1 / 2);
  // (so far along the table and so far across it from its middle)
  const at = (by: number, across = 0): Spot => ({
    x: middle.x + by * along.x - across * along.z,
    z: middle.z + by * along.z + across * along.x,
  });
  return [
    beam("outside-tennis-spot", "paving", ends, GROUND, h, w),
    beam("outside-tennis-top", "concrete", [at(-top.l / 2), at(top.l / 2)], GROUND + top.h - top.t, top.t, top.w),
    ...[-legs.out, legs.out].map((dx, i) =>
      beam(
        `outside-tennis-leg-${i + 1}`,
        "concrete",
        [at(dx, -legs.l / 2), at(dx, legs.l / 2)],
        GROUND,
        top.h - top.t,
        legs.t,
      ),
    ),
  ];
}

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
  const { proud, in: inside, low, high } = CONTAINERS.label;
  const half = box.w / 2 - inside;
  const z = box.front + proud;
  return picture(
    `${name}-label`,
    "printFences",
    [
      { x: box.x - half, z },
      { x: box.x + half, z },
    ],
    GROUND + box.h * low,
    box.h * (high - low),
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

/** The fences, barriers and containers round the festival tent, and the table tennis table. */
export const FESTIVAL_FENCE_PARTS: readonly BoxPart[] = [
  ...streetFence(),
  ...stageYard(),
  ...wayIn(),
  ...ballFence(),
  ...tennisTable(),
  ...containers(),
  ...greyBox(),
];
