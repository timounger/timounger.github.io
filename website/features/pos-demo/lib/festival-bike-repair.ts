/**
 * The bicycle repair station in the yard before the festival tent's kitchen
 * end, drawn after its photo: a green steel cabinet, open in front, in which
 * the tools hang on cables, a board on top, and beside it the
 * lower cabinet of the air pump with its handle and hose. In centimeters.
 *
 * @module
 */
import type { BoxPart, Vec3 } from "./box-model";
import { block, FESTIVAL_GROUNDS_SPOTS, post, type TurnedParts } from "./festival-scene";
import { bar, ORIGIN, picture, sheetClip } from "./festival-shapes";

/** What the picture of its signs is made of: where on it (pixels) each of them is, and how big it is on the station (cm). */
export const REPAIR_SIGNS = {
  size: { w: 1024, h: 1024 },
  /** The board on top: a white field, what it is and three small pictures. */
  board: { x: 0, y: 0, w: 620, h: 720 },
  /** The plates on the pump: a bicycle, a pram, a wheelchair and how to use it. */
  pump: { x: 640, y: 0, w: 168, h: 720 },
  /** What is printed on the tall cabinet's side: a table and the warning. */
  side: { x: 828, y: 0, w: 196, h: 720 },
};

/**
 * The station (cm), its front towards +z: the tall `cabinet` (walls `t`
 * thick, its posts in front `post` wide) under the `head` with the board; the
 * folded `base` plate; the `pump`'s cabinet with cut corners, its `neck`,
 * `grip` and `hose`; the plates on both, each in the middle of its face.
 */
const STATION = {
  base: { w: 62, d: 42, h: 1.2, lip: 5, x: 6, z: -6 },
  cabinet: { w: 30, d: 22, t: 2, post: 5.5, h: 104 },
  head: { w: 31, d: 23, h: 36, rim: 1.2 },
  pump: { x: 19, z: 3, w: 23, d: 25, cut: 6, h: 72 },
  neck: { r: 1.8, h: 12, collar: { r: 2.8, h: 3 } },
  grip: { l: 32, r: 2, rise: 2.4 },
  hose: {
    r: 1.1,
    x: 9,
    y: 39,
    across: 21,
    up: 26,
    steps: 18,
    from: 0.3,
    turn: 1.78,
    out: 2.4,
    end: { x: 32, y: 60, z: 2 },
  },
  plates: { pump: { w: 7, h: 30, up: 32 }, side: { w: 17, h: 62, up: 74 } },
  off: 0.15,
};

/** What hangs in the cabinet: each on its cable, `x` across and `z` in, from the head down to `y`. */
const TOOLS = [
  { x: -6, z: -8, y: 24, look: "tagRed", r: 1.7, l: 11 },
  { x: -3, z: -14, y: 28, look: "tarpGreen", r: 1.4, l: 10 },
  { x: 0, z: -9, y: 33, look: "stainless", r: 0.9, l: 13 },
  { x: 3, z: -15, y: 30, look: "stainless", r: 0.9, l: 14 },
  { x: 6, z: -11, y: 26, look: "black", r: 1.5, l: 12 },
] as const;

/** The spanner hanging at the cabinet's foot (cm): its outline, its jaws up, `t` thick. */
const SPANNER = {
  at: { x: 4, y: 7, z: -5 },
  t: 0.8,
  outline: [
    { x: -1.1, y: 0 },
    { x: 1.1, y: 0 },
    { x: 1.3, y: 11 },
    { x: 3.2, y: 13 },
    { x: 3, y: 16.5 },
    { x: 1.2, y: 17.5 },
    { x: 1, y: 14.5 },
    { x: -1, y: 14.5 },
    { x: -1.2, y: 17.5 },
    { x: -3, y: 16.5 },
    { x: -3.2, y: 13 },
    { x: -1.3, y: 11 },
  ],
};

/** How thick the tools' cables are. */
const CABLE = 0.35;

const name = (part: string): string => `outside-repair-${part}`;

/**
 * The tall cabinet with its head, and the tools in it.
 *
 * @returns its parts
 */
function cabinet(): BoxPart[] {
  const { cabinet: body, head, base, plates, off } = STATION;
  const [half, in1] = [body.w / 2, body.w / 2 - body.post];
  const top = base.h + body.h;
  const front = head.rim;
  return [
    {
      kind: "flat",
      name: name("cabinet"),
      material: "repairGreen",
      thickness: body.h,
      // (open in front between its two posts, hollow behind them)
      outline: [
        { x: -half, z: 0 },
        { x: -in1, z: 0 },
        { x: -in1, z: -body.t },
        { x: -half + body.t, z: -body.t },
        { x: -half + body.t, z: -body.d + body.t },
        { x: half - body.t, z: -body.d + body.t },
        { x: half - body.t, z: -body.t },
        { x: in1, z: -body.t },
        { x: in1, z: 0 },
        { x: half, z: 0 },
        { x: half, z: -body.d },
        { x: -half, z: -body.d },
      ],
      position: { x: 0, y: base.h + body.h / 2, z: 0 },
    },
    block(
      name("head"),
      "repairGreen",
      { x: 0, y: top + head.h / 2, z: front - head.d / 2 },
      { w: head.w, h: head.h, d: head.d },
    ),
    picture(
      name("board"),
      "repairSigns",
      [
        { x: -head.w / 2, z: front + off },
        { x: head.w / 2, z: front + off },
      ],
      top,
      head.h,
      sheetClip(REPAIR_SIGNS.size, REPAIR_SIGNS.board),
    ),
    picture(
      name("side"),
      "repairSigns",
      [
        { x: head.w / 2 + off, z: front - head.d / 2 + plates.side.w / 2 },
        { x: head.w / 2 + off, z: front - head.d / 2 - plates.side.w / 2 },
      ],
      plates.side.up,
      plates.side.h,
      sheetClip(REPAIR_SIGNS.size, REPAIR_SIGNS.side),
    ),
    block(
      name("floor"),
      "charcoal",
      { x: 0, y: base.h + 1, z: -body.d / 2 },
      { w: body.w - 2 * body.t, h: 2, d: body.d - 2 * body.t },
    ),
    ...TOOLS.flatMap(({ x, z, y, look, r, l }, i): BoxPart[] => [
      bar(name(`cable-${i + 1}`), "rubber", { x: x / 2, y: top, z }, { x, y: y + l, z }, CABLE),
      post(name(`tool-${i + 1}`), look, { x, z }, y, y + l, r),
      post(name(`clasp-${i + 1}`), "stainless", { x, z }, y + l, y + l + 2, r / 2),
    ]),
    {
      kind: "section",
      name: name("spanner"),
      material: "stainless",
      thickness: SPANNER.t,
      outline: SPANNER.outline,
      position: SPANNER.at,
    },
  ];
}

/**
 * The air pump's cabinet beside it, with its handle and the hose in a big
 * loop before it.
 *
 * @returns its parts
 */
function pump(): BoxPart[] {
  const { pump: body, neck, grip, hose, base, plates, off } = STATION;
  const [w, d] = [body.w / 2, body.d / 2];
  const top = base.h + body.h;
  const middle: Vec3 = { x: body.x, y: top + neck.h, z: body.z };
  const face = body.z + d;
  return [
    {
      kind: "flat",
      name: name("pump"),
      material: "repairGreen",
      thickness: body.h,
      outline: [
        { x: -w, z: -d },
        { x: w - body.cut, z: -d },
        { x: w, z: -d + body.cut },
        { x: w, z: d - body.cut },
        { x: w - body.cut, z: d },
        { x: -w, z: d },
      ],
      position: { x: body.x, y: base.h + body.h / 2, z: body.z },
    },
    picture(
      name("plates"),
      "repairSigns",
      [
        { x: body.x - body.cut / 2 - plates.pump.w / 2, z: face + off },
        { x: body.x - body.cut / 2 + plates.pump.w / 2, z: face + off },
      ],
      plates.pump.up,
      plates.pump.h,
      sheetClip(REPAIR_SIGNS.size, REPAIR_SIGNS.pump),
    ),
    post(name("neck"), "stainless", middle, top, middle.y, neck.r),
    post(name("collar"), "stainless", middle, top, top + neck.collar.h, neck.collar.r),
    bar(
      name("grip"),
      "black",
      { ...middle, x: middle.x - grip.l / 2, y: middle.y - grip.rise / 2 },
      { ...middle, x: middle.x + grip.l / 2, y: middle.y + grip.rise / 2 },
      grip.r,
    ),
    {
      kind: "tube",
      name: name("hose"),
      material: "rubber",
      radius: hose.r,
      // (out of the pump's front, to the left, down and round to its right side)
      points: [
        { x: hose.x + hose.across * Math.cos(hose.from * Math.PI), y: hose.y + hose.up, z: face },
        ...Array.from({ length: hose.steps + 1 }, (_, i) => {
          const angle = Math.PI * (hose.from + (hose.turn * i) / hose.steps);
          return {
            x: hose.x + body.cut + hose.across * Math.cos(angle),
            y: hose.y + hose.up * Math.sin(angle),
            z: face + hose.out,
          };
        }),
        hose.end,
      ],
      position: ORIGIN,
      segments: { along: 2 * hose.steps, round: 7 },
    },
  ];
}

/**
 * The folded plate it is bolted to.
 *
 * @returns its parts
 */
function basePlate(): BoxPart[] {
  const { w, d, h, lip, x, z } = STATION.base;
  return [
    block(name("base"), "repairGreen", { x, y: h / 2, z }, { w, h, d }),
    ...[-1, 1].map((side, i): BoxPart => ({
      kind: "profile",
      name: name(`base-lip-${i + 1}`),
      material: "repairGreen",
      thickness: w,
      outline: [
        { z: side * (d / 2 - lip), y: h },
        { z: side * (d / 2 - lip / 2), y: lip },
        { z: side * (d / 2), y: h },
      ],
      position: { x, y: 0, z },
    })),
  ];
}

/** How thick the yard's paving under it is (cm). */
const PAVING = 0.6;

/** The station where it stands: behind the banners along the street, its front towards the tent. */
export const FESTIVAL_BIKE_REPAIR: TurnedParts = {
  parts: [...basePlate(), ...cabinet(), ...pump()],
  at: { x: -30, y: FESTIVAL_GROUNDS_SPOTS.ground + PAVING, z: 862, turn: Math.PI },
};
