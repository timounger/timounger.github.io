/**
 * The festival tent the 3D view can show around the box: the box stands on a
 * beer table, a person sits on a chair in front of it and works the register
 * (one hand on the monitor, the other on the table), and around them the tent
 * with beer table sets, beer mugs, bunting and string lights.
 *
 * Built from the same kinds of parts as the box (centimeters, the box's floor
 * is y = 0, its front faces +z), so the 3D view turns them into meshes the
 * same way. Kept free of three.js so it can be unit-tested.
 *
 * @module
 */

import { BOX_PARTS, modelBounds, roundedRectangle, type BoxMaterial, type BoxPart, type Vec3 } from "./box-model";
import type { SmoothShape } from "./smooth-mesh";

/** Height of a beer table: its top is the box's floor, so the tent floor lies this far below. */
const TABLE_HEIGHT = 75;
/** The tent floor, below the box's floor. */
export const FESTIVAL_FLOOR = -TABLE_HEIGHT;

/** A point on the floor: across (x) and along (z). */
interface FloorSpot {
  /** Across, to the right. */
  x: number;
  /** Along, towards the viewer. */
  z: number;
}

/**
 * A beer table (`table`: long along x, its top `top` thick, standing on
 * steel tube legs `legInset` from its ends, each `legRadius` thick and
 * `legApart` from the middle along z), its benches (`bench`: seat `h` above
 * the floor, `apart` from the table's middle, on the same kind of legs) and
 * where the mugs stand on every other table (from its middle).
 */
const BEER_SET = {
  table: { w: 220, d: 50, top: 3, legInset: 30, legRadius: 1.5, legApart: 18 },
  bench: { w: 220, d: 25, h: 47, top: 3, apart: 45, legInset: 30, legRadius: 1.2, legApart: 8 },
  mugs: [
    { x: -70, z: -10 },
    { x: -20, z: 12 },
    { x: 55, z: -10 },
  ],
};

/**
 * The chair the person sits on, in front of the box (`z` its middle): seat
 * (`w` × `d`, `h` above the floor, `top` thick, `corner` rounded), four legs
 * (`legRadius`, `legInset` from the seat's edges), the back legs reaching up
 * to `backTop` (above the box's floor) and carrying two slats (their
 * middles at `low` and `high`).
 */
const CHAIR = {
  z: 62,
  seat: { w: 42, d: 40, h: 45, top: 3, corner: 3, arcSteps: 3 },
  legRadius: 1.6,
  legInset: 3,
  backTop: 14,
  slat: { h: 10, d: 2, low: -14, high: 3 },
};

/** Top of the chair's seat (y). */
const SEAT_TOP = FESTIVAL_FLOOR + CHAIR.seat.h;

/**
 * The person on the chair, facing the box (-z): hips in trousers with a belt,
 * the shirt with buttons, rounded shoulders and a collar (its middle `back`
 * behind the chair's middle), neck, head (`r`, `h` high) with a face and
 * ears, hair, arms in short sleeves, hands with fingers, legs (`r`, the knee
 * `knee` in front of the hip) and shoes with soles.
 */
const PERSON = {
  // the shirt from `from` above the seat to the torso's top, `h` above the seat
  torso: { w: 33, d: 21, h: 56, corner: 8, arcSteps: 4, rounding: 5, back: 4, from: 11 },
  pelvis: { w: 34, d: 23, h: 14, corner: 8, rounding: 5 },
  belt: { w: 35, d: 24, corner: 8.5, h: 3.5, up: 12, buckle: { w: 4.5, h: 3, d: 0.6 } },
  // the shirt's buttons down the chest, the first `top` below the collar
  buttons: { r: 0.6, d: 0.3, count: 3, top: 9, every: 9 },
  shoulder: { x: 16, below: 6, r: 6.5 },
  collar: { r: 1.3, out: 1.2 },
  // the neck reaches `overlap` into the torso and the head
  neck: { r: 5, h: 8, overlap: 2 },
  // the head a little ahead of the shoulders
  head: { r: 10, h: 24, forward: 1 },
  // the face: each feature `up` from the head's middle, sunk `sunk` into the head's surface
  face: {
    eye: { x: 3.6, up: 1.5, r: 1.3, pupil: 0.8, sunk: 0.5 },
    brow: { up: 4.3, w: 3.6, h: 0.7, d: 0.8, sunk: 0.3 },
    nose: { up: -1.8, out: 2.6, r: 1.6, tip: 0.9, sunk: 0.6 },
    mouth: { up: -5.2, w: 4.4, h: 0.8, d: 0.8, sunk: 0.4 },
    ear: { r: 1.7, h: 5.5, up: 0, back: 1, sunk: 0.8 },
  },
  // the hair: a cap from `from` up the head, and the back of the head (`nape`) down to the neck
  hair: { from: 17, r: 10.2, h: 10, back: 1.2, nape: { r: 9.6, h: 18, up: 3, back: 3 } },
  // short sleeves over `sleeveTo` of the upper arm; the elbows sag below the line from shoulder
  // to wrist, and stick out a little
  arm: { upper: 4.4, elbow: 3.6, lower: 3.5, wrist: 2.5, sleeve: 5.8, cuff: 5.2, sleeveTo: 0.6, sag: 12, out: 3 },
  // the right hand: the palm `palmLift` in front of the screen, the index finger touching it
  // (`touch`: right of and below the screen's middle), the other fingers curled into a `fist`,
  // the thumb beside them; the left one flat on the table (`flat`: `out` left of the box,
  // `z` from back to front, its fingers spread from the palm towards the box's back)
  hand: {
    r: 3.4,
    h: 7,
    palmLift: 7,
    finger: 0.85,
    fist: { r: 2.3, out: 2.4, down: 1.8 },
    thumb: { r: 0.95, across: 2.2, out: 3.2 },
    touch: { right: 5.7, down: 3.2 },
    flat: {
      r: 4,
      h: 2.6,
      edge: 0.8,
      out: 22,
      z: 19,
      finger: 0.85,
      fingers: { count: 4, apart: 1.75 },
      spread: 1.15,
      length: 6.5,
      thumb: { across: 3, along: 3.5 },
    },
  },
  // the thigh from the hip (`hipUp` above the seat) to the knee (`knee` in front of the hip),
  // the shin down to the ankle (`shin` further forward), sunk `sunk` into the shoe
  leg: { thigh: 7.6, kneeRadius: 5.9, ankle: 4.3, hipX: 10, kneeX: 11, hipUp: 8.2, knee: 32, shin: 3, sunk: 2.5 },
  // stand-ins for the head and hands, which the neck and arms flow into: a little smaller, so the
  // head's and hands' own surfaces stay on top
  inside: 0.95,
  // how wide the fillets between the shapes of the skin, the shirt and the trousers are, and the
  // grid each is meshed on (the thin wrists finer than the clothes)
  blend: { skin: 3, shirt: 5, trousers: 5 },
  cell: { skin: 0.7, shirt: 0.9, trousers: 0.9 },
  shoe: { w: 11, d: 27, h: 7, sole: 1.5, rounding: 1.5, corner: 4, arcSteps: 3, forward: 6 },
};

/**
 * The tent (`w` across, `d` long, its middle at `z`): side walls `wall`
 * high, the ridge at `ridge`, side poles `pole` thick every `poleStep` with a
 * roof truss each (`truss`), canvas `canvas` thick.
 */
const TENT = {
  w: 1200,
  d: 1600,
  z: -300,
  wall: 300,
  ridge: 500,
  canvas: 1,
  pole: 5,
  poleStep: 400,
  truss: 4,
  floor: 2,
};

/** How far the camera may move from the scene's middle: it stays inside the tent. */
export const FESTIVAL_CAMERA_REACH = 420;

/**
 * Where the beer table sets stand (their middles), around the box's table:
 * `columns` × `rows` behind it (from `x`, `z`, every `across`, `along`), and
 * two in front, left and right (`front`).
 */
const BEER_SET_ROWS = { columns: 4, rows: 5, x: -420, z: -950, across: 280, along: 160, front: { x: 420, z: 260 } };

/**
 * A beer mug (Maßkrug): glass full of beer (`r`, `h`, its bottom edge
 * rounded by `edge`), the foam on top (`foam` high) and the handle
 * (`handle`: `out` from the glass, from `top` to `bottom` below its rim).
 */
const MUG = { r: 5, h: 13, foam: 2.5, handle: { r: 1, out: 4, top: 2, bottom: 9 }, edge: 0.4 };

/**
 * Bunting across the tent: `strings` strings, the first at `from`, then every
 * `every` towards the front, `below` the eaves' height and sagging `drop` in
 * the middle, a pennant every `step` (`w` wide, `h` long).
 */
const BUNTING = {
  strings: 3,
  from: -850,
  every: 350,
  below: 20,
  drop: 40,
  step: 40,
  w: 20,
  h: 24,
  print: 0.3,
  string: 0.3,
};
/** Colors of the pennants, in turn. */
const PENNANT_COLORS: BoxMaterial[] = ["tagRed", "pennantYellow", "tagBlue", "tagGreen", "sumupWhite"];

/** String lights along both side walls: `in` from the wall, `below` the eaves, a bulb every `step`. */
const LIGHTS = { in: 40, below: 50, sag: 15, step: 50, bulb: 2.4, cable: 0.4 };

/** Where parts given by absolute points (tubes) are placed. */
const ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/** Points along a sagging string or a smooth path. */
const PATH_STEPS = 16;

/**
 * An upright cylinder from one height to another.
 *
 * @param name - the part's name
 * @param material - its look
 * @param at - its middle across (x) and along (z)
 * @param from - its lower end
 * @param to - its upper end
 * @param radius - its radius
 * @returns the part
 */
function post(name: string, material: BoxMaterial, at: FloorSpot, from: number, to: number, radius: number): BoxPart {
  return {
    kind: "cylinder",
    name,
    material,
    axis: "y",
    radius,
    length: to - from,
    position: { x: at.x, y: (from + to) / 2, z: at.z },
  };
}

/**
 * An upright turned ellipsoid (a head, a hand, a bulb).
 *
 * @param name - the part's name
 * @param material - its look
 * @param bottom - its lowest point
 * @param r - its radius
 * @param h - its height
 * @returns the part
 */
function ellipsoid(name: string, material: BoxMaterial, bottom: Vec3, r: number, h: number): BoxPart {
  return {
    kind: "lathe",
    name,
    material,
    axis: "y",
    profile: Array.from({ length: PATH_STEPS + 1 }, (_, i) => {
      const angle = (i / PATH_STEPS) * Math.PI;
      return { r: r * Math.sin(angle), along: (h / 2) * (1 - Math.cos(angle)) };
    }),
    position: bottom,
  };
}

/**
 * Four steel tube legs under a table or bench, `inset` from its ends and
 * `apart` from its middle along z.
 *
 * @param prefix - the start of their names
 * @param at - the middle of the table or bench
 * @param w - its length across
 * @param leg - where the legs stand and how thick they are
 * @param leg.inset - from the ends
 * @param leg.apart - from the middle along z
 * @param leg.radius - their radius
 * @param top - the underside of its top
 * @returns the legs
 */
function tubeLegs(
  prefix: string,
  at: FloorSpot,
  w: number,
  leg: { inset: number; apart: number; radius: number },
  top: number,
): BoxPart[] {
  return [-1, 1].flatMap((side) =>
    [-1, 1].map((end) =>
      post(
        `${prefix}-leg-${side < 0 ? "left" : "right"}-${end < 0 ? "back" : "front"}`,
        "metal",
        { x: at.x + side * (w / 2 - leg.inset), z: at.z + end * leg.apart },
        FESTIVAL_FLOOR,
        top,
        leg.radius,
      ),
    ),
  );
}

/** The legs of a beer table, for {@link tubeLegs}. */
const TABLE_LEGS = { inset: BEER_SET.table.legInset, apart: BEER_SET.table.legApart, radius: BEER_SET.table.legRadius };
/** The legs of a bench, for {@link tubeLegs}. */
const BENCH_LEGS = { inset: BEER_SET.bench.legInset, apart: BEER_SET.bench.legApart, radius: BEER_SET.bench.legRadius };

/**
 * The beer table under the box: its top at the box's floor, on four legs.
 *
 * @returns its parts
 */
function boxTable(): BoxPart[] {
  const { table } = BEER_SET;
  return [
    {
      name: "table-top",
      material: "spruce",
      size: { w: table.w, h: table.top, d: table.d },
      position: { x: 0, y: -table.top / 2, z: 0 },
    },
    ...tubeLegs("table", { x: 0, z: 0 }, table.w, TABLE_LEGS, -table.top),
  ];
}

/**
 * The chair in front of the box.
 *
 * @returns its parts
 */
function chair(): BoxPart[] {
  const { z, seat, legRadius, legInset, backTop, slat } = CHAIR;
  const legX = seat.w / 2 - legInset;
  const legZ = seat.d / 2 - legInset;
  return [
    {
      kind: "flat",
      name: "chair-seat",
      material: "beechWood",
      thickness: seat.top,
      outline: roundedRectangle(seat.w, seat.d, seat.corner, seat.arcSteps),
      position: { x: 0, y: SEAT_TOP - seat.top / 2, z },
    },
    ...[-1, 1].flatMap((side) => [
      post(
        `chair-leg-${side}-front`,
        "beechWood",
        { x: side * legX, z: z - legZ },
        FESTIVAL_FLOOR,
        SEAT_TOP - seat.top,
        legRadius,
      ),
      // the back legs go on up and carry the backrest
      post(`chair-leg-${side}-back`, "beechWood", { x: side * legX, z: z + legZ }, FESTIVAL_FLOOR, backTop, legRadius),
    ]),
    ...[slat.low, slat.high].map((y, i): BoxPart => ({
      name: `chair-slat-${i + 1}`,
      material: "beechWood",
      size: { w: 2 * legX, h: slat.h, d: slat.d },
      position: { x: 0, y, z: z + legZ },
    })),
  ];
}

/**
 * Where the right hand touches the monitor's screen (a little right of and
 * below its middle, on its face), and the screen's directions there.
 *
 * @returns the point, up the screen and out of it
 */
function screenTouch(): { point: Vec3; up: Vec3; out: Vec3 } {
  const screen = BOX_PARTS.find((p) => p.name === "screen");
  if (!screen || (screen.kind !== undefined && screen.kind !== "cuboid")) {
    throw new Error("the monitor's screen is missing");
  }
  const { touch } = PERSON.hand;
  const tilt = screen.tilt ?? 0;
  const up = { x: 0, y: Math.cos(tilt), z: Math.sin(tilt) };
  const out = { x: 0, y: -Math.sin(tilt), z: Math.cos(tilt) };
  const middle = { ...screen.position, x: screen.position.x + touch.right };
  return { point: moved(middle, [out, screen.size.d / 2], [up, -touch.down]), up, out };
}

/**
 * A point a given distance from `from` towards `to`.
 *
 * @param from - the start
 * @param to - the direction's end
 * @param distance - how far to go
 * @returns the point
 */
function towards(from: Vec3, to: Vec3, distance: number): Vec3 {
  const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const t = distance / length;
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t };
}

/**
 * A point moved along directions.
 *
 * @param from - the start
 * @param steps - each a direction and how far to go along it
 * @returns the point
 */
function moved(from: Vec3, ...steps: [Vec3, number][]): Vec3 {
  return steps.reduce((p, [d, by]) => ({ x: p.x + d.x * by, y: p.y + d.y * by, z: p.z + d.z * by }), from);
}

/**
 * A round ball (a joint, an eye).
 *
 * @param name - the part's name
 * @param material - its look
 * @param middle - its middle
 * @param r - its radius
 * @returns the part
 */
function ball(name: string, material: BoxMaterial, middle: Vec3, r: number): BoxPart {
  return ellipsoid(name, material, { ...middle, y: middle.y - r }, r, 2 * r);
}

/**
 * The person's body as shapes blended into smooth surfaces, one per look
 * (bare skin, the shirt, the trousers), and the separate parts on it.
 */
interface Body {
  /** Neck and arms, and stand-ins for the head and hands they flow into. */
  skin: SmoothShape[];
  /** Torso, shoulders, sleeves and collar. */
  shirt: SmoothShape[];
  /** Hips and legs. */
  trousers: SmoothShape[];
  /** The parts that are not blended (head, face, hands, belt, shoes …). */
  parts: BoxPart[];
}

/**
 * An arm from the shoulder to the wrist: the bare arm tapering from the
 * shoulder over the elbow to the wrist (the elbow sagging below the line
 * between shoulder and wrist), the short shirt sleeve over its upper part.
 *
 * @param shoulder - where it starts
 * @param wrist - where the hand starts
 * @returns its shapes
 */
function arm(shoulder: Vec3, wrist: Vec3): Pick<Body, "skin" | "shirt"> {
  const { arm: a } = PERSON;
  const elbow = {
    x: (shoulder.x + wrist.x) / 2 + Math.sign(shoulder.x) * a.out,
    y: (shoulder.y + wrist.y) / 2 - a.sag,
    z: (shoulder.z + wrist.z) / 2,
  };
  const upper = Math.hypot(elbow.x - shoulder.x, elbow.y - shoulder.y, elbow.z - shoulder.z);
  return {
    skin: [
      { type: "cone", from: shoulder, to: elbow, r: a.upper, rTo: a.elbow },
      { type: "cone", from: elbow, to: wrist, r: a.lower, rTo: a.wrist },
    ],
    shirt: [
      { type: "cone", from: shoulder, to: towards(shoulder, elbow, upper * a.sleeveTo), r: a.sleeve, rTo: a.cuff },
    ],
  };
}

/**
 * The person's legs: the thigh forward on the seat, the knee bent, the shin
 * down into the shoe (with its sole) on the floor.
 *
 * @param z - the middle of the hips, from back to front
 * @returns their shapes and the shoes
 */
function legs(z: number): Pick<Body, "trousers" | "parts"> {
  const { leg, shoe } = PERSON;
  const sides = [-1, 1].map((s) => {
    const side = s < 0 ? "left" : "right";
    const hip = { x: s * leg.hipX, y: SEAT_TOP + leg.hipUp, z };
    const knee = { x: s * leg.kneeX, y: hip.y, z: z - leg.knee };
    const ankle = { x: s * leg.kneeX, y: FESTIVAL_FLOOR + shoe.h - leg.sunk, z: knee.z - leg.shin };
    const outline = roundedRectangle(shoe.w, shoe.d, shoe.corner, shoe.arcSteps);
    const toe = { x: ankle.x, z: ankle.z - shoe.forward };
    const trousers: SmoothShape[] = [
      { type: "cone", from: hip, to: knee, r: leg.thigh, rTo: leg.kneeRadius },
      { type: "cone", from: knee, to: ankle, r: leg.kneeRadius, rTo: leg.ankle },
    ];
    const parts: BoxPart[] = [
      {
        kind: "flat",
        name: `person-shoe-${side}`,
        material: "black",
        thickness: shoe.h - shoe.sole,
        outline,
        rounding: shoe.rounding,
        position: { x: toe.x, y: FESTIVAL_FLOOR + shoe.sole + (shoe.h - shoe.sole) / 2, z: toe.z },
      },
      {
        kind: "flat",
        name: `person-sole-${side}`,
        material: "leverGrey",
        thickness: shoe.sole,
        outline,
        position: { x: toe.x, y: FESTIVAL_FLOOR + shoe.sole / 2, z: toe.z },
      },
    ];
    return { trousers, parts };
  });
  return { trousers: sides.flatMap((s) => s.trousers), parts: sides.flatMap((s) => s.parts) };
}

/**
 * The person's face on the front of the head (facing -z): eyes with pupils,
 * eyebrows, nose, mouth, and the ears on the sides.
 *
 * @param middle - the middle of the head
 * @returns its parts
 */
function face(middle: Vec3): BoxPart[] {
  const { head, face: f } = PERSON;
  // how far in front of the head's middle its surface lies, at a point across and up from it
  const front = (x: number, up: number): number =>
    middle.z - head.r * Math.sqrt(Math.max(0, 1 - (x / head.r) ** 2 - (up / (head.h / 2)) ** 2));
  const { eye, brow, nose, mouth, ear } = f;
  const eyes = [-1, 1].flatMap((s): BoxPart[] => {
    const side = s < 0 ? "left" : "right";
    const x = middle.x + s * eye.x;
    const y = middle.y + eye.up;
    const eyeZ = front(s * eye.x, eye.up) + eye.sunk;
    return [
      ball(`person-eye-${side}`, "sumupWhite", { x, y, z: eyeZ }, eye.r),
      ball(`person-pupil-${side}`, "black", { x, y, z: eyeZ - eye.r + eye.pupil / 2 }, eye.pupil),
      {
        name: `person-brow-${side}`,
        material: "hair",
        size: { w: brow.w, h: brow.h, d: brow.d },
        position: { x, y: middle.y + brow.up, z: front(s * eye.x, brow.up) - brow.d / 2 + brow.sunk },
      },
      ellipsoid(
        `person-ear-${side}`,
        "skin",
        { x: middle.x + s * (head.r - ear.sunk), y: middle.y + ear.up - ear.h / 2, z: middle.z + ear.back },
        ear.r,
        ear.h,
      ),
    ];
  });
  const noseBase = front(0, nose.up);
  return [
    ...eyes,
    {
      kind: "lathe",
      name: "person-nose",
      material: "skin",
      profile: [
        { r: 0, along: 0 },
        { r: nose.tip, along: nose.tip / 2 },
        { r: nose.r, along: nose.out },
        { r: 0, along: nose.out + nose.r },
      ],
      position: { x: middle.x, y: middle.y + nose.up, z: noseBase - nose.out + nose.sunk },
    },
    {
      name: "person-mouth",
      material: "lips",
      size: { w: mouth.w, h: mouth.h, d: mouth.d },
      position: { x: middle.x, y: middle.y + mouth.up, z: front(0, mouth.up) - mouth.d / 2 + mouth.sunk },
    },
  ];
}

/**
 * The person's head: the head with its face and hair, and the neck flowing
 * into it (into a stand-in a little smaller than the head, so the head's own
 * surface stays on top and only the join is filled).
 *
 * @param z - the middle of the shoulders, from back to front
 * @param torsoTop - the top of the torso
 * @returns the neck's shapes and the head's parts
 */
function head(z: number, torsoTop: number): Pick<Body, "skin" | "parts"> {
  const { neck, head: h, hair, inside } = PERSON;
  const headBottom = torsoTop + neck.h - neck.overlap;
  const headZ = z - h.forward;
  const middle = { x: 0, y: headBottom + h.h / 2, z: headZ };
  return {
    skin: [
      { type: "cone", from: { x: 0, y: torsoTop - neck.overlap, z }, to: { x: 0, y: middle.y, z: headZ }, r: neck.r },
      { type: "ellipsoid", centre: middle, radii: { x: h.r * inside, y: (h.h / 2) * inside, z: h.r * inside } },
    ],
    parts: [
      ellipsoid("person-head", "skin", { x: 0, y: headBottom, z: headZ }, h.r, h.h),
      ...face(middle),
      {
        kind: "lathe",
        name: "person-hair",
        material: "hair",
        axis: "y",
        profile: Array.from({ length: PATH_STEPS + 1 }, (_, i) => {
          const angle = (i / PATH_STEPS) * (Math.PI / 2);
          return { r: hair.r * Math.cos(angle), along: hair.h * Math.sin(angle) };
        }),
        position: { x: 0, y: headBottom + hair.from, z: headZ + hair.back },
      },
      ellipsoid(
        "person-hair-back",
        "hair",
        { x: 0, y: headBottom + hair.nape.up, z: headZ + hair.nape.back },
        hair.nape.r,
        hair.nape.h,
      ),
    ],
  };
}

/**
 * The person's upper body: the shirt's torso with rounded shoulders and the
 * collar, the trousers over the hips, and the belt, its buckle and the
 * shirt's buttons.
 *
 * @param z - its middle, from back to front
 * @param torsoTop - the top of the torso
 * @param shoulders - height of the shoulders
 * @returns its shapes and parts
 */
function body(z: number, torsoTop: number, shoulders: number): Pick<Body, "shirt" | "trousers" | "parts"> {
  const { torso, pelvis, belt, buttons, shoulder, collar, neck } = PERSON;
  const shirtBottom = SEAT_TOP + torso.from;
  const beltY = SEAT_TOP + belt.up;
  const chest = z - torso.d / 2;
  return {
    shirt: [
      {
        type: "box",
        centre: { x: 0, y: (shirtBottom + torsoTop) / 2, z },
        half: { x: torso.w / 2, y: (torsoTop - shirtBottom) / 2, z: torso.d / 2 },
        round: torso.rounding,
      },
      {
        type: "cone",
        from: { x: -shoulder.x, y: shoulders, z },
        to: { x: shoulder.x, y: shoulders, z },
        r: shoulder.r,
      },
      { type: "ring", centre: { x: 0, y: torsoTop + collar.r, z }, major: neck.r + collar.out, minor: collar.r },
    ],
    trousers: [
      {
        type: "box",
        centre: { x: 0, y: SEAT_TOP + pelvis.h / 2, z },
        half: { x: pelvis.w / 2, y: pelvis.h / 2, z: pelvis.d / 2 },
        round: pelvis.rounding,
      },
    ],
    parts: [
      {
        kind: "flat",
        name: "person-belt",
        material: "black",
        thickness: belt.h,
        outline: roundedRectangle(belt.w, belt.d, belt.corner, torso.arcSteps),
        position: { x: 0, y: beltY, z },
      },
      {
        name: "person-buckle",
        material: "stainless",
        size: belt.buckle,
        position: { x: 0, y: beltY, z: z - belt.d / 2 - belt.buckle.d / 2 },
      },
      ...Array.from({ length: buttons.count }, (_, i): BoxPart => ({
        kind: "cylinder",
        name: `person-button-${i + 1}`,
        material: "sumupWhite",
        radius: buttons.r,
        length: buttons.d,
        position: { x: 0, y: torsoTop - buttons.top - i * buttons.every, z: chest - buttons.d / 2 },
      })),
    ],
  };
}

/**
 * The right hand on the screen: the palm in front of it, the index finger
 * stretched out to touch it, the other fingers curled, the thumb beside them.
 *
 * @param shoulder - the right shoulder, where the arm comes from
 * @returns the arm's shapes (with a stand-in for the palm) and the hand's parts
 */
function pointingHand(shoulder: Vec3): Pick<Body, "skin" | "shirt" | "parts"> {
  const { hand, inside } = PERSON;
  const { point, up, out } = screenTouch();
  const left = { x: -1, y: 0, z: 0 };
  const palm = moved(point, [out, hand.palmLift]);
  const tip = moved(point, [out, hand.finger]);
  const fist = moved(palm, [out, hand.fist.out], [up, -hand.fist.down]);
  const thumbFrom = moved(palm, [left, hand.thumb.across]);
  const limb = arm(shoulder, towards(palm, shoulder, hand.h / 2));
  return {
    skin: [
      ...limb.skin,
      { type: "ellipsoid", centre: palm, radii: { x: hand.r * inside, y: (hand.h / 2) * inside, z: hand.r * inside } },
    ],
    shirt: limb.shirt,
    parts: [
      ellipsoid("person-hand-right", "skin", { ...palm, y: palm.y - hand.h / 2 }, hand.r, hand.h),
      {
        kind: "tube",
        name: "person-finger-right-index",
        material: "skin",
        radius: hand.finger,
        points: [palm, tip],
        position: ORIGIN,
      },
      ball("person-fist-right", "skin", fist, hand.fist.r),
      {
        kind: "tube",
        name: "person-thumb-right",
        material: "skin",
        radius: hand.thumb.r,
        points: [thumbFrom, moved(thumbFrom, [out, hand.thumb.out], [up, -hand.fist.down])],
        position: ORIGIN,
      },
    ],
  };
}

/**
 * The left hand lying flat on the table: the palm, four fingers towards the
 * box's back, the thumb spread towards the box.
 *
 * @param shoulder - the left shoulder, where the arm comes from
 * @returns the arm's shapes (with a stand-in for the palm) and the hand's parts
 */
function restingHand(shoulder: Vec3): Pick<Body, "skin" | "shirt" | "parts"> {
  const { hand, inside } = PERSON;
  const { flat } = hand;
  const boxLeft = modelBounds(BOX_PARTS.filter((p) => p.name === "side-left")).min.x;
  const rest = { x: boxLeft - flat.out, y: 0, z: flat.z };
  const lying = flat.finger;
  const across = Array.from(
    { length: flat.fingers.count },
    (_, i) => (i - (flat.fingers.count - 1) / 2) * flat.fingers.apart,
  );
  const fingers = across.map((x, i): BoxPart => ({
    kind: "tube",
    name: `person-finger-left-${i + 1}`,
    material: "skin",
    radius: lying,
    points: [
      { x: rest.x + x, y: lying, z: rest.z - flat.r / 2 },
      { x: rest.x + x * flat.spread, y: lying, z: rest.z - flat.r / 2 - flat.length },
    ],
    position: ORIGIN,
  }));
  const limb = arm(shoulder, { x: rest.x, y: flat.h, z: rest.z + flat.r });
  return {
    skin: [
      ...limb.skin,
      {
        type: "ellipsoid",
        centre: { ...rest, y: flat.h / 2 },
        radii: { x: flat.r * inside, y: (flat.h / 2) * inside, z: flat.r * inside },
      },
    ],
    shirt: limb.shirt,
    parts: [
      {
        kind: "lathe",
        name: "person-hand-left",
        material: "skin",
        axis: "y",
        profile: [
          { r: 0, along: 0 },
          { r: flat.r, along: flat.edge },
          { r: flat.r, along: flat.h - flat.edge },
          { r: 0, along: flat.h },
        ],
        position: rest,
      },
      ...fingers,
      {
        kind: "tube",
        name: "person-finger-left-thumb",
        material: "skin",
        radius: lying,
        points: [
          { x: rest.x + flat.r / 2, y: lying, z: rest.z },
          { x: rest.x + flat.r / 2 + flat.thumb.across, y: lying, z: rest.z - flat.thumb.along },
        ],
        position: ORIGIN,
      },
    ],
  };
}

/**
 * The person on the chair, working the register: the right hand on the
 * monitor's screen, the left one flat on the table beside the box. Skin,
 * shirt and trousers are each one smooth surface, so the limbs flow into
 * each other without seams.
 *
 * @returns its parts
 */
function person(): BoxPart[] {
  const { torso, shoulder, blend, cell } = PERSON;
  const z = CHAIR.z + torso.back;
  const torsoTop = SEAT_TOP + torso.h;
  const shoulders = torsoTop - shoulder.below;
  const pieces = [
    body(z, torsoTop, shoulders),
    head(z, torsoTop),
    pointingHand({ x: shoulder.x, y: shoulders, z }),
    restingHand({ x: -shoulder.x, y: shoulders, z }),
    legs(z),
  ];
  const smooth = (name: string, material: BoxMaterial, look: "skin" | "shirt" | "trousers"): BoxPart => ({
    kind: "smooth",
    name,
    material,
    shapes: pieces.flatMap((p: Partial<Body>) => p[look] ?? []),
    blend: blend[look],
    cell: cell[look],
    position: ORIGIN,
  });
  return [
    smooth("person-skin", "skin", "skin"),
    smooth("person-shirt", "shirt", "shirt"),
    smooth("person-trousers", "trousers", "trousers"),
    ...pieces.flatMap((p) => p.parts),
  ];
}

/**
 * A beer mug standing at a point.
 *
 * @param name - the mug's name
 * @param at - where its bottom stands
 * @returns its parts
 */
function mug(name: string, at: Vec3): BoxPart[] {
  const { r, h, foam, handle, edge } = MUG;
  return [
    {
      kind: "lathe",
      name: `${name}-beer`,
      material: "beer",
      axis: "y",
      profile: [
        { r: 0, along: 0 },
        { r: r - edge, along: 0 },
        { r, along: edge },
        { r, along: h },
        { r: 0, along: h },
      ],
      position: at,
    },
    ellipsoid(`${name}-foam`, "foam", { x: at.x, y: at.y + h - foam, z: at.z }, r, 2 * foam),
    {
      kind: "tube",
      name: `${name}-handle`,
      material: "beer",
      radius: handle.r,
      points: [
        { x: r - handle.r, y: h - handle.top, z: 0 },
        { x: r + handle.out, y: h - handle.top, z: 0 },
        { x: r + handle.out, y: h - handle.bottom, z: 0 },
        { x: r - handle.r, y: h - handle.bottom, z: 0 },
      ],
      position: at,
    },
  ];
}

/**
 * A beer table set: the table with its two benches, a few mugs on every other one.
 *
 * @param index - its number
 * @param at - its middle on the floor
 * @returns its parts
 */
function beerSet(index: number, at: FloorSpot): BoxPart[] {
  const { table, bench, mugs } = BEER_SET;
  const name = `beer-set-${index}`;
  const tableTop = FESTIVAL_FLOOR + TABLE_HEIGHT;
  const benchTop = FESTIVAL_FLOOR + bench.h;
  const benches = [-1, 1].flatMap((side): BoxPart[] => {
    const middle = { x: at.x, z: at.z + side * bench.apart };
    const prefix = `${name}-bench-${side < 0 ? "back" : "front"}`;
    return [
      {
        name: `${prefix}-top`,
        material: "spruce",
        size: { w: bench.w, h: bench.top, d: bench.d },
        position: { x: middle.x, y: benchTop - bench.top / 2, z: middle.z },
      },
      ...tubeLegs(prefix, middle, bench.w, BENCH_LEGS, benchTop - bench.top),
    ];
  });
  const full = index % 2 === 0;
  return [
    {
      name: `${name}-table-top`,
      material: "spruce",
      size: { w: table.w, h: table.top, d: table.d },
      position: { x: at.x, y: tableTop - table.top / 2, z: at.z },
    },
    ...tubeLegs(`${name}-table`, at, table.w, TABLE_LEGS, tableTop - table.top),
    ...benches,
    ...(full ? mugs.flatMap((m, i) => mug(`mug-${index}-${i}`, { x: at.x + m.x, y: tableTop, z: at.z + m.z })) : []),
  ];
}

/**
 * The tent: floor, side and end walls, the two roof halves, poles and trusses.
 *
 * @returns its parts
 */
function tent(): BoxPart[] {
  const { w, d, z, wall, ridge, canvas, pole, poleStep, truss, floor } = TENT;
  const eaves = FESTIVAL_FLOOR + wall;
  const top = FESTIVAL_FLOOR + ridge;
  const gable = [
    { x: -w / 2, y: 0 },
    { x: w / 2, y: 0 },
    { x: w / 2, y: wall },
    { x: 0, y: ridge },
    { x: -w / 2, y: wall },
  ];
  const roof = (side: number): BoxPart => ({
    kind: "section",
    name: `tent-roof-${side < 0 ? "left" : "right"}`,
    material: "tentCanvas",
    thickness: d,
    outline:
      side < 0
        ? [
            { x: -w / 2, y: eaves },
            { x: 0, y: top },
            { x: 0, y: top + canvas },
            { x: -w / 2, y: eaves + canvas },
          ]
        : [
            { x: w / 2, y: eaves },
            { x: w / 2, y: eaves + canvas },
            { x: 0, y: top + canvas },
            { x: 0, y: top },
          ],
    position: { x: 0, y: 0, z },
  });
  const poleZ = Array.from({ length: Math.floor(d / poleStep) + 1 }, (_, i) => z - d / 2 + i * poleStep);
  const inside = w / 2 - pole;
  return [
    {
      name: "tent-floor",
      material: "floorBoards",
      size: { w, h: floor, d },
      position: { x: 0, y: FESTIVAL_FLOOR - floor / 2, z },
    },
    ...[-1, 1].map((side): BoxPart => ({
      name: `tent-wall-${side < 0 ? "left" : "right"}`,
      material: "tentCanvas",
      size: { w: canvas, h: wall, d },
      position: { x: (side * w) / 2, y: FESTIVAL_FLOOR + wall / 2, z },
    })),
    ...[-1, 1].map((end): BoxPart => ({
      kind: "section",
      name: `tent-wall-${end < 0 ? "back" : "front"}`,
      material: "tentCanvas",
      thickness: canvas,
      outline: gable,
      position: { x: 0, y: FESTIVAL_FLOOR, z: z + (end * d) / 2 },
    })),
    roof(-1),
    roof(1),
    ...poleZ.flatMap((pz, i): BoxPart[] => [
      post(`tent-pole-${i}-left`, "stainless", { x: -inside, z: pz }, FESTIVAL_FLOOR, eaves, pole),
      post(`tent-pole-${i}-right`, "stainless", { x: inside, z: pz }, FESTIVAL_FLOOR, eaves, pole),
      {
        kind: "tube",
        name: `tent-truss-${i}`,
        material: "stainless",
        radius: truss,
        points: [
          { x: -inside, y: eaves - truss, z: pz },
          { x: -inside / 2, y: (eaves + top) / 2 - 2 * truss, z: pz },
          { x: 0, y: top - 2 * truss, z: pz },
          { x: inside / 2, y: (eaves + top) / 2 - 2 * truss, z: pz },
          { x: inside, y: eaves - truss, z: pz },
        ],
        position: ORIGIN,
      },
    ]),
  ];
}

/**
 * The bunting strings across the tent, pennants hanging from them in turn.
 *
 * @returns their parts
 */
function bunting(): BoxPart[] {
  const { strings, from, every, below, drop, step, w, h, print, string } = BUNTING;
  const half = TENT.w / 2 - TENT.pole;
  const eaves = FESTIVAL_FLOOR + TENT.wall - below;
  const sagAt = (x: number): number => eaves - drop * (1 - (x / half) ** 2);
  const count = Math.floor((2 * half) / step);
  const rows = Array.from({ length: strings }, (_, i) => from + i * every);
  return rows.flatMap((sz, row): BoxPart[] => [
    {
      kind: "tube",
      name: `bunting-${row}`,
      material: "sumupWhite",
      radius: string,
      points: Array.from({ length: PATH_STEPS + 1 }, (_, i) => {
        const x = -half + (2 * half * i) / PATH_STEPS;
        return { x, y: sagAt(x), z: sz };
      }),
      position: ORIGIN,
    },
    ...Array.from({ length: count }, (_, i): BoxPart => {
      const x = -half + step / 2 + i * step;
      return {
        kind: "section",
        name: `pennant-${row}-${i}`,
        material: PENNANT_COLORS[(i + row) % PENNANT_COLORS.length],
        thickness: print,
        outline: [
          { x: -w / 2, y: 0 },
          { x: 0, y: -h },
          { x: w / 2, y: 0 },
        ],
        position: { x, y: sagAt(x), z: sz },
      };
    }),
  ]);
}

/**
 * String lights along both side walls, sagging between the poles.
 *
 * @returns their parts
 */
function stringLights(): BoxPart[] {
  const { in: inset, below, sag, step, bulb, cable } = LIGHTS;
  const height = FESTIVAL_FLOOR + TENT.wall - below;
  const from = TENT.z - TENT.d / 2;
  const sagAt = (z: number): number => {
    const t = ((((z - from) % TENT.poleStep) + TENT.poleStep) % TENT.poleStep) / TENT.poleStep;
    // a parabola through both poles, `sag` deep in the middle
    return height - sag * (1 - (2 * t - 1) ** 2);
  };
  const count = Math.floor(TENT.d / step);
  return [-1, 1].flatMap((side): BoxPart[] => {
    const x = side * (TENT.w / 2 - inset);
    const name = side < 0 ? "left" : "right";
    return [
      {
        kind: "tube",
        name: `lights-${name}`,
        material: "black",
        radius: cable,
        points: Array.from({ length: count * 2 + 1 }, (_, i) => {
          const z = from + (i * step) / 2;
          return { x, y: sagAt(z), z };
        }),
        position: ORIGIN,
      },
      ...Array.from({ length: count - 1 }, (_, i): BoxPart => {
        const z = from + (i + 1) * step;
        return ellipsoid(`bulb-${name}-${i}`, "bulb", { x, y: sagAt(z) - 2 * bulb - cable, z }, bulb, 2 * bulb);
      }),
    ];
  });
}

/**
 * The beer table sets in rows behind the box's table, and two in front of it.
 *
 * @returns their parts
 */
function beerSets(): BoxPart[] {
  const { columns, rows, x, z, across, along, front } = BEER_SET_ROWS;
  const spots = [
    ...Array.from({ length: columns * rows }, (_, i) => ({
      x: x + Math.floor(i / rows) * across,
      z: z + (i % rows) * along,
    })),
    { x: -front.x, z: front.z },
    { x: front.x, z: front.z },
  ];
  return spots.flatMap((spot, i) => beerSet(i, spot));
}

/** The chair and the person on it, near the box. */
const NEAR_PARTS: BoxPart[] = [...chair(), ...person()];

/** The parts the camera frames in the festival tent: the box, the chair and the person on it. */
export const FESTIVAL_FRAME_PARTS: readonly BoxPart[] = [...BOX_PARTS, ...NEAR_PARTS];

/**
 * Names of the parts that cast shadows: only those near the box, so the tent's
 * roof does not darken everything below it.
 */
export const FESTIVAL_SHADOW_CASTERS: ReadonlySet<string> = new Set([...boxTable(), ...NEAR_PARTS].map((p) => p.name));

/** Every part of the festival tent scene. */
export const FESTIVAL_PARTS: readonly BoxPart[] = [
  ...boxTable(),
  ...NEAR_PARTS,
  ...tent(),
  ...beerSets(),
  ...bunting(),
  ...stringLights(),
];
