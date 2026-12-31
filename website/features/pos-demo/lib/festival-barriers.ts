/**
 * The barriers across the way in beside the festival tent: white plastic ones
 * with two striped sheets each, drawn after a photo of one (2 m long, 1 m
 * high), and where they stand as measured in the aerial photos.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, SidePoint } from "./box-model";
import { block, FESTIVAL_FENCE_SPOTS, post, type TurnedParts } from "./festival-scene";
import { ORIGIN } from "./festival-shapes";

/** The heights and places they go by. */
const { ground: GROUND, way } = FESTIVAL_FENCE_SPOTS;

/** How the photo is measured: its pixels per centimetre, the barrier's middle and the ground in it. */
const PHOTO = { scale: 5, middle: 523, ground: 760 };

/** A stretch in the photo (pixels). */
interface Stretch {
  /** Where it begins: its left or its upper end. */
  from: number;
  /** Where it ends. */
  to: number;
}

/** A sheet of red and white stripes in the photo: from top to bottom, its red fields; how far it bulges out (cm). */
interface Sheet {
  /** Its upper and its lower edge. */
  down: Stretch;
  /** Its left and its right end. */
  across: Stretch;
  /** Where it is red. */
  red: readonly Stretch[];
  /** How far its middle stands out before its edges. */
  bulge: number;
}

/**
 * One barrier, in the photo's pixels (its depths in centimetres): the `body`,
 * the slits in it (`openings`, all from `slits.from` down to `slits.to`, and the
 * two in its middle), the upper `edge` with its round `studs`, the two
 * striped `sheets`, the `ribs` along it, the `posts` at both ends with their
 * `sleeve`, `cap` and grey `pin`, the wire `handle` and the two black `feet`.
 */
const BARRIER = {
  body: { across: { from: 44, to: 1002 }, down: { from: 303, to: 712 }, t: 4.4 },
  slits: { from: 462, to: 610 },
  openings: [
    { from: 52, to: 78 },
    { from: 118, to: 148 },
    { from: 210, to: 242 },
    { from: 295, to: 327 },
    { from: 384, to: 417 },
    { from: 457, to: 480 },
    { from: 570, to: 593 },
    { from: 632, to: 662 },
    { from: 722, to: 755 },
    { from: 803, to: 836 },
    { from: 897, to: 927 },
    { from: 968, to: 994 },
  ],
  middle: {
    across: { from: 500, to: 548 },
    down: [
      { from: 465, to: 510 },
      { from: 565, to: 610 },
    ],
  },
  edge: { across: { from: 88, to: 960 }, down: { from: 265, to: 303 }, t: 3 },
  studs: {
    at: [{ x: 195 }, { x: 290 }, { x: 384 }, { x: 479 }, { x: 573 }, { x: 667 }, { x: 761 }, { x: 855 }],
    y: 281,
    r: 1.8,
    t: 3.8,
  },
  sheets: [
    {
      down: { from: 310, to: 425 },
      across: { from: 50, to: 992 },
      red: [
        { from: 50, to: 102 },
        { from: 196, to: 290 },
        { from: 384, to: 479 },
        { from: 573, to: 667 },
        { from: 761, to: 856 },
        { from: 948, to: 992 },
      ],
      bulge: 1.6,
    },
    {
      down: { from: 648, to: 693 },
      across: { from: 62, to: 986 },
      red: [
        { from: 62, to: 108 },
        { from: 200, to: 293 },
        { from: 385, to: 478 },
        { from: 570, to: 663 },
        { from: 754, to: 847 },
        { from: 939, to: 986 },
      ],
      bulge: 0.8,
    },
  ] as Sheet[],
  ribs: {
    down: [
      { from: 430, to: 446 },
      { from: 449, to: 462 },
      { from: 612, to: 627 },
      { from: 630, to: 645 },
    ],
    t: 5.8,
  },
  posts: { at: [{ x: 43 }, { x: 1003 }], r: 1.8, top: 272, sleeve: { down: { from: 605, to: 712 }, w: 5.2, d: 5.4 } },
  cap: { down: { from: 263, to: 273 }, r: 2.4 },
  pin: { r: 1.7 },
  handle: {
    r: 0.4,
    at: [
      { x: 35, y: 286 },
      { x: 27, y: 281 },
      { x: 19, y: 296 },
      { x: 2, y: 348 },
      { x: 8, y: 352 },
      { x: 34, y: 292 },
    ],
  },
  feet: { at: [{ x: 227 }, { x: 820 }], t: 4, reach: 32, low: 2.5, neck: 5 },
};

/** How far (cm) a sheet's red fields stand before its white ones. */
const PROUD = 0.2;

/** In how many straight pieces a sheet's bulge is drawn. */
const BULGE_PIECES = 6;

/**
 * A place across in the photo.
 *
 * @param px - the place (pixels)
 * @returns how far from the barrier's middle it is (cm)
 */
const across = (px: number): number => (px - PHOTO.middle) / PHOTO.scale;

/**
 * A place down in the photo.
 *
 * @param py - the place (pixels)
 * @returns its height in the scene (cm)
 */
const height = (py: number): number => GROUND + (PHOTO.ground - py) / PHOTO.scale;

/**
 * Both ends of a stretch in the scene.
 *
 * @param stretch - the stretch
 * @param place - where in the scene a place in the photo is
 * @returns its ends (cm)
 */
function ends(stretch: Stretch, place: (px: number) => number): [number, number] {
  return [place(stretch.from), place(stretch.to)];
}

/**
 * The corners of a rectangle in the photo.
 *
 * @param x - from its left to its right edge
 * @param y - from its upper to its lower edge
 * @returns its corners (cm)
 */
function rectangle(x: Stretch, y: Stretch): { x: number; y: number }[] {
  const [left, right] = ends(x, across);
  const [top, bottom] = ends(y, height);
  return [
    { x: left, y: bottom },
    { x: right, y: bottom },
    { x: right, y: top },
    { x: left, y: top },
  ];
}

/**
 * A plate between two stretches of the photo.
 *
 * @param name - its name
 * @param x - from its left to its right edge
 * @param y - from its upper to its lower edge
 * @param d - how thick it is (cm)
 * @returns the part
 */
function plate(name: string, x: Stretch, y: Stretch, d: number): BoxPart {
  const [left, right] = ends(x, across);
  const [top, bottom] = ends(y, height);
  return block(
    name,
    "sumupWhite",
    { x: (left + right) / 2, y: (top + bottom) / 2, z: 0 },
    { w: right - left, h: top - bottom, d },
  );
}

/**
 * A piece of a striped sheet, bulging out on both sides of the barrier.
 *
 * @param name - its name
 * @param material - its colour
 * @param sheet - the sheet it is of
 * @param x - from its left to its right edge in the photo
 * @param proud - how far it stands before the sheet's white
 * @returns the part
 */
function sheetPiece(name: string, material: BoxMaterial, sheet: Sheet, x: Stretch, proud: number): BoxPart {
  const [left, right] = ends(x, across);
  const [top, bottom] = ends(sheet.down, height);
  const side = (way: number): SidePoint[] =>
    Array.from({ length: BULGE_PIECES + 1 }, (_, i) => {
      const share = i / BULGE_PIECES;
      const out = BARRIER.body.t / 2 + proud + sheet.bulge * Math.sin(Math.PI * share);
      return { z: way * out, y: bottom + (top - bottom) * share };
    });
  return {
    kind: "profile",
    name,
    material,
    thickness: right - left,
    outline: [...side(1), ...side(-1).reverse()],
    position: { x: (left + right) / 2, y: 0, z: 0 },
  };
}

/**
 * One of the barriers, straight, its middle at the origin, its front towards +z.
 *
 * @param name - the start of its parts' names
 * @returns its parts
 */
function barrier(name: string): BoxPart[] {
  const { body, slits, openings, middle, edge, studs, sheets, ribs, posts, cap, pin, handle, feet } = BARRIER;
  const under = height(body.down.to);
  return [
    {
      kind: "section",
      name: `${name}-body`,
      material: "sumupWhite",
      thickness: body.t,
      outline: rectangle(body.across, body.down),
      holes: [
        ...openings.map((opening) => rectangle(opening, slits)),
        ...middle.down.map((down) => rectangle(middle.across, down)),
      ],
      position: ORIGIN,
    },
    plate(`${name}-edge`, edge.across, edge.down, edge.t),
    ...studs.at.map(({ x }, i): BoxPart => ({
      kind: "cylinder",
      name: `${name}-stud-${i + 1}`,
      material: "sumupWhite",
      radius: studs.r,
      length: studs.t,
      position: { x: across(x), y: height(studs.y), z: 0 },
    })),
    ...sheets.flatMap((sheet, k) => [
      sheetPiece(`${name}-sheet-${k + 1}`, "sumupWhite", sheet, sheet.across, 0),
      ...sheet.red.map((red, i) => sheetPiece(`${name}-red-${k + 1}-${i + 1}`, "tagRed", sheet, red, PROUD)),
    ]),
    ...ribs.down.map((down, i) => plate(`${name}-rib-${i + 1}`, body.across, down, ribs.t)),
    ...posts.at.flatMap(({ x: px }, i): BoxPart[] => {
      const at = { x: across(px), z: 0 };
      const [from, to] = ends(posts.sleeve.down, height);
      return [
        post(`${name}-post-${i + 1}`, "sumupWhite", at, under, height(posts.top), posts.r),
        block(
          `${name}-sleeve-${i + 1}`,
          "sumupWhite",
          { ...at, y: (from + to) / 2 },
          { w: posts.sleeve.w, h: from - to, d: posts.sleeve.d },
        ),
        post(`${name}-cap-${i + 1}`, "sumupWhite", at, height(cap.down.to), height(cap.down.from), cap.r),
        post(`${name}-pin-${i + 1}`, "charcoal", at, GROUND, under, pin.r),
      ];
    }),
    {
      kind: "tube",
      name: `${name}-handle`,
      material: "stainless",
      radius: handle.r,
      points: handle.at.map(({ x, y }) => ({ x: across(x), y: height(y), z: 0 })),
      position: ORIGIN,
      segments: { along: handle.at.length * 2, round: 5 },
    },
    ...feet.at.map(({ x: px }, i): BoxPart => ({
      kind: "profile",
      name: `${name}-foot-${i + 1}`,
      material: "black",
      thickness: feet.t,
      outline: [
        { z: -feet.reach, y: GROUND },
        { z: feet.reach, y: GROUND },
        { z: feet.reach, y: GROUND + feet.low },
        { z: feet.neck, y: under },
        { z: -feet.neck, y: under },
        { z: -feet.reach, y: GROUND + feet.low },
      ],
      position: { x: across(px), y: 0, z: 0 },
    })),
  ];
}

/** How long (cm) a barrier is. */
export const BARRIER_LENGTH = 200;

/**
 * How they stand across the way in: so many in one straight row, the `gap`
 * between two of them, and how far along the tent. The row stands in the
 * middle of the street.
 */
const ROW = { count: 4, gap: 3, z: 700 };

/** The barriers across the way in, from the tent's side to the car park's. */
export const FESTIVAL_BARRIERS: readonly TurnedParts[] = Array.from({ length: ROW.count }, (_, i) => ({
  parts: barrier(`outside-barrier-${i + 1}`),
  at: {
    x: (way.from + way.to) / 2 + (i - (ROW.count - 1) / 2) * (BARRIER_LENGTH + ROW.gap),
    y: 0,
    z: ROW.z,
    turn: 0,
  },
}));

/** The fifth of them, not needed: put aside on the gravel past the bend. */
export const FESTIVAL_SPARE_BARRIER: TurnedParts = {
  parts: barrier("outside-barrier-spare"),
  at: { x: 4080, y: 0, z: -6740, turn: 1.25 },
};
