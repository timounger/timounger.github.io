/**
 * The small things round the festival tent that the aerial photos show: the
 * lamps before the senior citizens' home, the signs
 * at the car park, the three-sided board on the lawn, the manhole
 * covers in the tarmac, the gratings in the striped forecourt and the
 * plates for the blind where the pavement meets the way in. Measured in the photos, in the
 * scene's centimeters; what is written on the small signs
 * cannot be read there.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, Vec3 } from "./box-model";
import { GUIDE_PLATE } from "./festival-guide-paving";
import { homeRiseAt } from "./festival-home-ground";
import { block, FESTIVAL_GROUNDS_SPOTS, post, streetLamp } from "./festival-scene";
import { beam, between, coverFace, picture, type Spot } from "./festival-shapes";
import { LAMPS, lineAt, PARK_WALK, streetAt } from "./festival-survey";

const { ground: GROUND, paved: PAVED, bank, way, street: STREET } = FESTIVAL_GROUNDS_SPOTS;

/** The lamps on the higher ground before the home and beside the ramp up to it. */
const HOME_LAMPS: readonly Spot[] = [
  { x: 4400, z: 200 },
  { x: 4430, z: -1810 },
  { x: 6050, z: 580 },
  { x: 4406, z: -4060 },
];

/** The blue parking sign at the way in (cm): its `post`, the "P" and under it the smaller white plate. */
const PARKING = {
  at: { x: 2135, z: 690 },
  post: { r: 3, h: 260 },
  p: { s: 60, up: 198 },
  plate: { h: 42, up: 153 },
  t: 1.5,
};

/** The sign in the verge past the car park (cm): on its `post` plates one over the other, seen along the street. */
const VERGE_SIGN = {
  at: { x: 3900, z: 1085 },
  post: { r: 3, h: 290 },
  plates: [
    { look: "containerBlue" as BoxMaterial, w: 42, h: 42, up: 245 },
    { look: "sumupWhite" as BoxMaterial, w: 42, h: 32, up: 200 },
    { look: "sumupWhite" as BoxMaterial, w: 42, h: 28, up: 168 },
  ],
  t: 1.5,
};

/** The poster on the lamp by the way in (cm): white over a green foot. */
const POSTER = { lamp: 3, w: 60, h: 84, up: 110, t: 2, foot: 20, off: 8 };

/** The three-sided board on the lawn (cm): its corners, how high; on each side a sign, `in` from its edges. */
const BOARD = {
  corners: [
    { x: 6830, z: -440 },
    { x: 6980, z: -120 },
    { x: 7200, z: -435 },
  ],
  h: 190,
  t: 4,
  in: 4,
  proud: 2.5,
};

/**
 * The manhole covers in the tarmac (cm): `big` ones and `small` ones, each `r`
 * in radius; the iron just `over` the paving, its `face` (see `drawManholeCover`) on it.
 */
const COVERS = {
  big: [
    { x: 3293, z: -4140 },
    { x: 3293, z: -4304 },
    { x: 3292, z: -4455 },
    { x: 3738, z: -4310 },
    { x: 3439, z: -2556 },
    { x: 3550, z: -2659 },
    { x: 1671, z: 1690 },
    { x: -2589, z: 2150 },
  ],
  small: [
    { x: 3295, z: -3656 },
    { x: 3294, z: -3813 },
    { x: 3294, z: -3976 },
    { x: 3909, z: -3745 },
  ],
  r: { big: 42, small: 29 },
  over: { iron: 0.05, face: 0.25 },
};

/** The dark gratings in the forecourt (cm), green in their middle (`hole`), just `over` its paving. */
const GRATINGS = {
  at: [
    { x: 5239, z: -1058 },
    { x: 5230, z: 111 },
  ],
  s: 105,
  hole: 48,
  over: { grating: 1, green: 1.2 },
};

/** The plates for the blind across the pavements at the way in (cm): so many side by side along the corners' curve (`r`, as drawn there), beginning under its kerb stones, `in` from their front, in the middle between the pavement's `edge` stones. */
const SLABS = { r: 540, in: 8, edge: 14, plates: 3, over: 0.25 };

/** The small things round the tent, in the scene's own place. */
export const FESTIVAL_SURROUNDINGS_PARTS: readonly BoxPart[] = [
  ...HOME_LAMPS.flatMap((at, i) => streetLamp(`outside-home-lamp-${i + 1}`, at, groundAt(at))),
  ...parkingSign(),
  ...vergeSign(),
  ...poster(),
  ...board(),
  ...covers(),
  ...gratings(),
  ...slabs(),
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
 * The parking sign, seen from the street.
 *
 * @returns its parts
 */
function parkingSign(): BoxPart[] {
  const { at, post: pole, p, plate, t } = PARKING;
  const z = at.z + pole.r;
  const back = (part: string, up: number, h: number): BoxPart =>
    block(
      `outside-parking-sign-${part}`,
      "sumupWhite",
      { x: at.x, y: GROUND + up + h / 2, z: z + t / 2 },
      { w: p.s, h, d: t },
    );
  return [
    post("outside-parking-sign-post", "stainless", at, GROUND, GROUND + pole.h, pole.r),
    back("board", p.up, p.s),
    back("plate", plate.up, plate.h),
    picture(
      "outside-parking-sign-face",
      "signParking",
      [
        { x: at.x - p.s / 2, z: z + 2 * t },
        { x: at.x + p.s / 2, z: z + 2 * t },
      ],
      GROUND + p.up,
      p.s,
    ),
  ];
}

/**
 * The sign in the verge.
 *
 * @returns its parts
 */
function vergeSign(): BoxPart[] {
  const { at, post: pole, plates, t } = VERGE_SIGN;
  return [
    post("outside-verge-sign-post", "stainless", at, GROUND, GROUND + pole.h, pole.r),
    ...plates.map(({ look, w, h, up }, i) =>
      block(
        `outside-verge-sign-plate-${i + 1}`,
        look,
        { x: at.x + pole.r + t / 2, y: GROUND + up + h / 2, z: at.z },
        { w: t, h, d: w },
      ),
    ),
  ];
}

/**
 * The poster on the lamp by the way in, towards the street.
 *
 * @returns its parts
 */
function poster(): BoxPart[] {
  const { lamp, w, h, up, t, foot, off } = POSTER;
  const { x, z } = LAMPS[lamp];
  const piece = (part: string, look: BoxMaterial, from: number, tall: number): BoxPart =>
    block(`outside-poster-${part}`, look, { x, y: GROUND + up + from + tall / 2, z: z + off }, { w, h: tall, d: t });
  return [piece("sheet", "sumupWhite", foot, h - foot), piece("foot", "tarpGreen", 0, foot)];
}

/**
 * The three-sided board; on each side the same sign, that its space is free.
 *
 * @returns its parts
 */
function board(): BoxPart[] {
  const { corners, h, t, in: inside, proud } = BOARD;
  // (upright on the lawn, its foot in the ground where that lies higher)
  const heights = corners.map(groundAt);
  const foot = Math.min(...heights);
  const tall = Math.max(...heights) - foot + h;
  return corners.flatMap((left, i) => {
    const right = corners[(i + 1) % corners.length];
    const l = Math.hypot(right.x - left.x, right.z - left.z);
    const out = { x: (-(right.z - left.z) / l) * proud, z: ((right.x - left.x) / l) * proud };
    const before = (share: number): Spot => {
      const at = between(left, right, share);
      return { x: at.x + out.x, z: at.z + out.z };
    };
    return [
      beam(`outside-board-side-${i + 1}`, "sumupWhite", [left, right], foot, tall, t),
      picture(
        `outside-board-ad-${i + 1}`,
        "printBoardAd",
        [before(inside / l), before(1 - inside / l)],
        foot + tall - h + inside,
        h - 2 * inside,
      ),
    ];
  });
}

/**
 * The manhole covers, flush with the tarmac.
 *
 * @returns their parts
 */
function covers(): BoxPart[] {
  const { big, small, r, over } = COVERS;
  return [...big.map((at) => ({ at, r: r.big })), ...small.map((at) => ({ at, r: r.small }))].flatMap((cover, i) => [
    post(`outside-cover-${i + 1}-iron`, "walkTarmac", cover.at, GROUND, PAVED + over.iron, cover.r),
    coverFace(`outside-cover-${i + 1}-face`, cover.at, cover.r, PAVED + over.face),
  ]);
}

/**
 * The gratings in the forecourt, lying on its slope.
 *
 * @returns their parts
 */
function gratings(): BoxPart[] {
  const { at, s, hole, over } = GRATINGS;
  const patch = (name: string, material: BoxMaterial, { x, z }: Spot, side: number, up: number): BoxPart => ({
    kind: "quad",
    name,
    material,
    points: [
      { x: x - side / 2, z: z - side / 2 },
      { x: x - side / 2, z: z + side / 2 },
      { x: x + side / 2, z: z + side / 2 },
      { x: x + side / 2, z: z - side / 2 },
    ].map((p): Vec3 => ({ ...p, y: groundAt(p) })),
    position: { x: 0, y: up, z: 0 },
  });
  return at.flatMap((spot, i) => [
    patch(`outside-grating-${i + 1}`, "charcoal", spot, s, over.grating),
    patch(`outside-grating-${i + 1}-green`, "grass", spot, hole, over.green),
  ]);
}

/**
 * The ribbed plates for the blind across the pavement either side of the way
 * in, row by row along the rounded corners, each row set off by half a plate;
 * their ribs run along the pavement and so show the way across.
 *
 * @returns their parts
 */
function slabs(): BoxPart[] {
  const { r, in: behind, edge, plates, over } = SLABS;
  const { s, across } = GUIDE_PLATE;
  const shown = s * across;
  return [
    { x: way.from, side: -1, outer: (x: number): number => streetAt(x) - STREET.verge },
    { x: way.to, side: 1, outer: (x: number): number => lineAt(PARK_WALK.outer, x) },
  ].flatMap(({ x, side, outer }, i) => {
    // (the curve's place across the tent at a place along it; the street hardly bends there)
    const curve = (z: number): number => {
      const down = (z - streetAt(x) + r) / r;
      return x + side * (behind + r * (1 - Math.sqrt(1 - Math.max(down, 0) ** 2)));
    };
    // (the pavement runs a little aslant: no plate reaches over its edge stones at either end of the rows)
    const ends = [x + side, curve(outer(x + side)) + side * plates * s];
    const low = Math.max(...ends.map(STREET.inner)) + edge;
    const high = Math.min(...ends.map(outer)) - edge;
    // (whole plates, as many as fit, as far from the one edge as from the other)
    const count = Math.floor((high - low) / s);
    const from = (low + high - count * s) / 2;
    return Array.from({ length: count }, (_, k): BoxPart => {
      const [near, far] = [from + k * s, from + (k + 1) * s];
      // (from the curve away from the way in, given from the left to the right)
      const row = (z: number): [number, number] => {
        const [a, b] = [curve(z), curve(z) + side * plates * s];
        return [Math.min(a, b), Math.max(a, b)];
      };
      const [[nearLeft, nearRight], [farLeft, farRight]] = [row(near), row(far)];
      const shift = (k % across) * (s / 2);
      // the picture lies on its side: its ribs along the pavement, its light still from the sun's side
      return {
        kind: "quad",
        name: `outside-corner-slabs-${i + 1}-${k + 1}`,
        material: "guideRibs",
        picture: true,
        clip: {
          left: (k * s) / shown,
          right: (k * s + far - near) / shown,
          bottom: shift / shown,
          top: (shift + plates * s) / shown,
        },
        points: [
          { x: nearLeft, z: near },
          { x: farLeft, z: far },
          { x: farRight, z: far },
          { x: nearRight, z: near },
        ].map((p) => ({ ...p, y: PAVED + over })),
        position: { x: 0, y: 0, z: 0 },
      };
    });
  });
}
