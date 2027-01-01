/**
 * The lorry with its trailer, the vans and the tractor standing round the
 * festival tent as in the aerial photos: plain parts in centimeters, each
 * vehicle in a frame of its own with its nose towards +z and the ground at 0,
 * placed where it was measured in the photos.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, SidePoint, Vec3 } from "./box-model";
import { clubStripClip, fenceClip } from "./festival-fences";
import { block, FESTIVAL_GROUNDS_SPOTS, type Placement, type TurnedParts } from "./festival-scene";
import type { Reach } from "./festival-houses";
import { ORIGIN, picture, type Spot } from "./festival-shapes";

const { paved: PAVED, ground: GROUND } = FESTIVAL_GROUNDS_SPOTS;

/** A wheel: how thick it is all round (its radius), how wide, and its hub's share of that radius. */
const WHEEL = { w: 24, hub: 0.55, proud: 1 };

/** A van (cm): how wide, its wheels, its body, windows and bumper from the side (z along it, its nose at +z), its lights; the `sign` one has on its bonnet. */
export const VAN = {
  w: 192,
  nose: 252,
  wheel: { r: 33, at: [{ z: -155 }, { z: 160 }] },
  body: [
    { z: -248, y: 32 },
    { z: -248, y: 192 },
    { z: -238, y: 198 },
    { z: 95, y: 198 },
    { z: 118, y: 190 },
    { z: 178, y: 122 },
    { z: 240, y: 100 },
    { z: 250, y: 82 },
    { z: 250, y: 32 },
  ],
  side: [
    { z: 62, y: 118 },
    { z: 62, y: 176 },
    { z: 112, y: 176 },
    { z: 160, y: 118 },
  ],
  sill: [
    { z: -250, y: 30 },
    { z: -250, y: 52 },
    { z: 252, y: 52 },
    { z: 252, y: 30 },
  ],
  screen: { w: 160, from: { z: 174, y: 128 }, to: { z: 122, y: 187 }, proud: 1 },
  head: { z: 247, y: 86, w: 30, h: 14, d: 8 },
  tail: { z: -248, y: 105, w: 10, h: 36, d: 4 },
  sign: { x: 18, w: 38.2, from: { z: 226, y: 105 }, to: { z: 190, y: 117.7 }, over: 0.6 },
  proud: 1.5,
};

/** What a van measures. */
export type VanLook = typeof VAN;

/** The lorry (cm): its cab from the side, its box and its frame along it; its wheels. */
const LORRY = {
  w: 250,
  cab: [
    { z: 145, y: 55 },
    { z: 145, y: 300 },
    { z: 310, y: 300 },
    { z: 345, y: 170 },
    { z: 350, y: 55 },
  ],
  screen: { w: 216, from: { z: 343, y: 180 }, to: { z: 315, y: 282 }, proud: 2 },
  window: [
    { z: 225, y: 175 },
    { z: 225, y: 262 },
    { z: 305, y: 262 },
    { z: 328, y: 175 },
  ],
  grille: { w: 190, from: 75, to: 150, z: 350 },
  box: { from: -350, to: 130 },
  up: { from: 105, to: 370 },
  frame: { w: 90, from: 60, to: 105 },
  wheel: { r: 48, at: [{ z: -235 }, { z: 245 }] },
  proud: 1.5,
};

/** Its trailer (cm): likewise, with the bar it is drawn by. */
const TRAILER = {
  w: 250,
  box: { from: -390, to: 390 },
  up: { from: 105, to: 370 },
  frame: { w: 90, from: 60, to: 105 },
  wheel: { r: 48, at: [{ z: -230 }, { z: 230 }] },
  bar: { w: 14, l: 90, up: 60 },
};

/**
 * The music club's small box trailer (cm): its white box on two axles close
 * together, the locksmith's banner on both its sides, over it the green `strip`
 * with the club's logo and name, on its back a smaller one (`rear`); the `bar`
 * it is drawn by.
 */
const BOX_TRAILER = {
  w: 140,
  box: { from: -125, to: 125 },
  up: { from: 45, to: 215 },
  wheel: { r: 28, w: 18, at: [{ z: -32 }, { z: 30 }] },
  banner: { from: 82, h: 74, in: 10 },
  strip: { from: 159, h: 44 },
  rear: { from: 180, h: 23 },
  proud: 1,
  bar: { w: 8, l: 105, up: 42 },
};

/** The tractor (cm): its big and its small wheels, bonnet, cab and roof, and the light frame of the implement behind it. */
const TRACTOR = {
  back: { r: 72, w: 42, z: -55, out: 62 },
  front: { r: 48, w: 32, z: 120, out: 60 },
  body: { w: 52, up: { from: 50, to: 95 }, along: { from: -80, to: 150 } },
  bonnet: { w: 66, up: { from: 80, to: 142 }, along: { from: 28, to: 172 } },
  cab: { w: 120, up: { from: 95, to: 222 }, along: { from: -85, to: 28 } },
  post: 8,
  roof: { w: 136, h: 12, along: { from: -98, to: 40 } },
  beam: { s: 10, up: 32, l: 170, rails: [{ z: -150 }, { z: -235 }], x: [{ at: -50 }, { at: 50 }], from: -240, to: -80 },
};

/** How far the fence before the kitchen end runs aslant (radians): the van there stands along it. */
const FENCE_SLANT = 0.088;

/** Where they stand: the lorry before its trailer beside the car park's lane, the vans in their bays and the silver one by the tree before the kitchen end, along the fence there, the tractor behind the containers. */
const PLACES = {
  lorry: { x: 3800, y: PAVED, z: -3310, turn: Math.PI },
  trailer: { x: 3800, y: PAVED, z: -2475, turn: Math.PI },
  vans: [
    { paint: "sumupWhite" as BoxMaterial, at: { x: 3892, y: PAVED, z: -122, turn: Math.PI / 2 } },
    { paint: "rubber" as BoxMaterial, at: { x: 3892, y: PAVED, z: -380, turn: Math.PI / 2 } },
    { paint: "sumupWhite" as BoxMaterial, at: { x: 2266, y: PAVED, z: -2630, turn: Math.PI / 2 } },
    { paint: "sumupWhite" as BoxMaterial, at: { x: 2266, y: PAVED, z: -3130, turn: -Math.PI / 2 } },
    {
      paint: "routerSilver" as BoxMaterial,
      at: { x: 578, y: PAVED, z: 768, turn: FENCE_SLANT - Math.PI / 2 },
      sign: true,
    },
  ],
  boxTrailer: { x: 2700, y: PAVED, z: -3690, turn: Math.PI / 2 },
  tractor: { x: -30, y: GROUND, z: -4705, turn: Math.PI / 2 },
};

/** The lorry, its trailer, the vans and the tractor, each in its frame. */
export const FESTIVAL_VEHICLES: readonly TurnedParts[] = [
  { parts: lorry(), at: PLACES.lorry },
  { parts: trailer(), at: PLACES.trailer },
  ...PLACES.vans.map(({ paint, at, sign }: { paint: BoxMaterial; at: Placement; sign?: boolean }, i) => ({
    parts: [...van(`outside-van-${i + 1}`, paint), ...(sign ? [bonnetSign(`outside-van-${i + 1}`)] : [])],
    at,
  })),
  { parts: tractor(), at: PLACES.tractor },
  { parts: boxTrailer(), at: PLACES.boxTrailer },
];

/**
 * A piece as seen from the side, all across a vehicle.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param w - how wide it is
 * @param outline - its edge from the side
 * @returns the part
 */
export function across(name: string, material: BoxMaterial, w: number, outline: SidePoint[]): BoxPart {
  return { kind: "profile", name, material, thickness: w, outline, position: { x: 0, y: 0, z: 0 } };
}

/**
 * A box in the middle of a vehicle.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param w - how wide it is
 * @param up - from what height to what height
 * @param along - from where to where along the vehicle
 * @returns the part
 */
export function piece(name: string, material: BoxMaterial, w: number, up: Reach, along: Reach): BoxPart {
  return block(
    name,
    material,
    { x: 0, y: (up.from + up.to) / 2, z: (along.from + along.to) / 2 },
    { w, h: up.to - up.from, d: along.to - along.from },
  );
}

/**
 * The windscreen: a dark pane leaning back between its lower and its upper
 * edge.
 *
 * @param name - its name
 * @param screen - its measures
 * @param screen.w - how wide it is
 * @param screen.from - its lower edge
 * @param screen.to - its upper edge
 * @param screen.proud - how far it lies before the body
 * @returns the part
 */
export function windscreen(
  name: string,
  { w, from, to, proud }: { w: number; from: SidePoint; to: SidePoint; proud: number },
): BoxPart {
  return {
    kind: "quad",
    name,
    material: "charcoal",
    points: [
      { x: -w / 2, ...from },
      { x: w / 2, ...from },
      { x: w / 2, ...to },
      { x: -w / 2, ...to },
    ],
    position: { x: 0, y: proud, z: proud },
  };
}

/**
 * The two wheels of an axle, each with its light hub outside.
 *
 * @param name - the start of their names
 * @param r - how big they are (their radius)
 * @param z - where along the vehicle
 * @param outer - how far from the vehicle's middle their outer side is
 * @param w - how wide a wheel is
 * @returns the parts
 */
export function axle(name: string, r: number, z: number, outer: number, w = WHEEL.w): BoxPart[] {
  return ([-1, 1] as const).flatMap((side, i): BoxPart[] => [
    {
      kind: "cylinder",
      name: `${name}-wheel-${i + 1}`,
      material: "rubber",
      axis: "x",
      radius: r,
      length: w,
      position: { x: side * (outer - w / 2), y: r, z },
    },
    {
      kind: "cylinder",
      name: `${name}-hub-${i + 1}`,
      material: "crateGrey",
      axis: "x",
      radius: r * WHEEL.hub,
      length: WHEEL.proud,
      position: { x: side * (outer + WHEEL.proud / 2), y: r, z },
    },
  ]);
}

/**
 * The square sign with the butcher's logo on a van's bonnet, to be read from
 * before the van.
 *
 * @param name - the van's name
 * @returns the sign
 */
function bonnetSign(name: string): BoxPart {
  const { x, w, from, to, over } = VAN.sign;
  const at = (side: number, end: { z: number; y: number }): Vec3 => ({
    x: x + (side * w) / 2,
    y: end.y + over,
    z: end.z,
  });
  return {
    kind: "quad",
    name: `${name}-sign`,
    material: "printVan",
    points: [at(-1, from), at(1, from), at(1, to), at(-1, to)],
    picture: true,
    position: ORIGIN,
  };
}

/**
 * A van.
 *
 * @param name - the start of its parts' names
 * @param paint - its paint
 * @param look - its measures
 * @returns its parts
 */
export function van(name: string, paint: BoxMaterial, look: VanLook = VAN): BoxPart[] {
  const { w, wheel, body, side, sill, screen, head, tail, proud } = look;
  const lights = ([-1, 1] as const).flatMap((way, i) =>
    [
      { which: "head", look: "crateGrey" as BoxMaterial, ...head },
      { which: "tail", look: "vestRed" as BoxMaterial, ...tail },
    ].map((light) =>
      block(
        `${name}-${light.which}-light-${i + 1}`,
        light.look,
        { x: way * (w / 2 - light.w / 2 - proud), y: light.y, z: light.z },
        { w: light.w, h: light.h, d: light.d },
      ),
    ),
  );
  return [
    across(`${name}-body`, paint, w, body),
    across(`${name}-side-windows`, "charcoal", w + proud, side),
    across(`${name}-sill`, "charcoal", w + proud, sill),
    windscreen(`${name}-windscreen`, screen),
    ...lights,
    ...wheel.at.flatMap(({ z }, i) => axle(`${name}-axle-${i + 1}`, wheel.r, z, w / 2 + proud)),
  ];
}

/**
 * The lorry with its white box.
 *
 * @returns its parts
 */
function lorry(): BoxPart[] {
  const { w, cab, screen, window: pane, grille, box, up, frame, wheel, proud } = LORRY;
  const name = (part: string): string => `outside-lorry-${part}`;
  return [
    piece(name("box"), "sumupWhite", w, up, box),
    piece(name("frame"), "charcoal", frame.w, frame, { from: box.from, to: cab[0].z }),
    across(name("cab"), "sumupWhite", w, cab),
    across(name("side-windows"), "charcoal", w + proud, pane),
    windscreen(name("windscreen"), screen),
    piece(name("grille"), "charcoal", grille.w, grille, { from: grille.z - proud, to: grille.z + proud }),
    ...wheel.at.flatMap(({ z }, i) => axle(name(`axle-${i + 1}`), wheel.r, z, w / 2 + proud)),
  ];
}

/**
 * The lorry's trailer, coupled to it by a bar.
 *
 * @returns its parts
 */
function trailer(): BoxPart[] {
  const { w, box, up, frame, wheel, bar } = TRAILER;
  const name = (part: string): string => `outside-lorry-trailer-${part}`;
  return [
    piece(name("box"), "sumupWhite", w, up, box),
    piece(name("frame"), "charcoal", frame.w, frame, box),
    piece(
      name("bar"),
      "charcoal",
      bar.w,
      { from: bar.up, to: bar.up + bar.w },
      {
        from: box.to,
        to: box.to + bar.l,
      },
    ),
    ...wheel.at.flatMap(({ z }, i) => axle(name(`axle-${i + 1}`), wheel.r, z, w / 2)),
  ];
}

/**
 * The music club's box trailer.
 *
 * @returns its parts
 */
function boxTrailer(): BoxPart[] {
  const { w, box, up, wheel, banner, strip, rear, proud, bar } = BOX_TRAILER;
  const name = (part: string): string => `outside-box-trailer-${part}`;
  const inside = w / 2 - banner.in;
  const back = box.from - proud;
  return [
    piece(name("box"), "sumupWhite", w, up, box),
    ...([-1, 1] as const).flatMap((side, i) => {
      const at = (z: number): Spot => ({ x: side * (w / 2 + proud), z });
      const ends: [Spot, Spot] = [at(side * (box.to - banner.in)), at(-side * (box.to - banner.in))];
      return [
        picture(name(`banner-${i + 1}`), "printFences", ends, banner.from, banner.h, fenceClip("kuebert")),
        picture(name(`strip-${i + 1}`), "printFences", ends, strip.from, strip.h, clubStripClip()),
      ];
    }),
    picture(
      name("strip-back"),
      "printFences",
      [
        { x: inside, z: back },
        { x: -inside, z: back },
      ],
      rear.from,
      rear.h,
      clubStripClip(),
    ),
    piece(name("bar"), "charcoal", bar.w, { from: bar.up, to: bar.up + bar.w }, { from: box.to, to: box.to + bar.l }),
    ...wheel.at.flatMap(({ z }, i) => axle(name(`axle-${i + 1}`), wheel.r, z, w / 2 + wheel.w, wheel.w)),
  ];
}

/**
 * The red tractor with the light frame of its implement behind it.
 *
 * @returns its parts
 */
function tractor(): BoxPart[] {
  const { back, front, body, bonnet, cab, post: s, roof, beam } = TRACTOR;
  const name = (part: string): string => `outside-tractor-${part}`;
  const { along, up } = cab;
  return [
    piece(name("body"), "charcoal", body.w, body.up, body.along),
    piece(name("bonnet"), "vestRed", bonnet.w, bonnet.up, bonnet.along),
    piece(name("seat"), "rubber", body.w, { from: body.up.to, to: bonnet.up.to }, { from: along.from + s, to: 0 }),
    ...([-1, 1] as const).flatMap((side, i) =>
      [along.from + s / 2, along.to - s / 2].map((z, k) =>
        block(
          name(`cab-post-${i + 1}-${k + 1}`),
          "rubber",
          { x: side * (cab.w / 2 - s / 2), y: (up.from + up.to) / 2, z },
          { w: s, h: up.to - up.from, d: s },
        ),
      ),
    ),
    piece(name("roof"), "charcoal", roof.w, { from: up.to, to: up.to + roof.h }, roof.along),
    ...axle(name("back"), back.r, back.z, back.out + back.w / 2, back.w),
    ...axle(name("front"), front.r, front.z, front.out + front.w / 2, front.w),
    ...beam.rails.map(({ z }, i) =>
      piece(
        name(`rail-${i + 1}`),
        "stainless",
        beam.l,
        { from: beam.up, to: beam.up + beam.s },
        { from: z, to: z + beam.s },
      ),
    ),
    ...beam.x.map(({ at }, i) =>
      block(
        name(`arm-${i + 1}`),
        "stainless",
        { x: at, y: beam.up - beam.s / 2, z: (beam.from + beam.to) / 2 },
        { w: beam.s, h: beam.s, d: beam.to - beam.from },
      ),
    ),
  ];
}
