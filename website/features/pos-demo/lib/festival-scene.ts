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

/** Height of a beer table (76 cm): its top is the box's floor, so the tent floor lies this far below. */
const TABLE_HEIGHT = 76;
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
 * A beer table set as in the drawing: the table (`table`: 180 × 60 cm, its
 * top `top` thick, of two boards with a `seam` between them) and two benches
 * (`bench`: 180 × 25 cm, the seat `h` (46 cm) above the floor, `apart` from
 * the table's middle). Each stands on two folding frames of square steel
 * (`frame`, `bar` thick), `inset` from its ends: two legs (`edge` in from the
 * long sides) and a foot along the floor, and under the top two rails (the
 * lower one `brace` below the upper one) with two diagonals crossing between
 * them. Also where the mugs stand
 * on every other table (from its middle).
 */
const BEER_SET = {
  table: { w: 180, d: 60, top: 3, seam: 0.4, frame: { inset: 25, edge: 4, bar: 2.5, brace: 14 } },
  bench: {
    w: 180,
    d: 25,
    h: 46,
    top: 3,
    apart: 55,
    frame: { inset: 15, edge: 2.5, bar: 2, brace: 8 },
  },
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
  seat: { w: 42, d: 40, h: 46, top: 3, corner: 3, arcSteps: 3 },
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
  // the hips `lift` above the seat, so the seat does not show through where they rest on it
  pelvis: { w: 34, d: 23, h: 14, corner: 8, rounding: 5, lift: 0.5 },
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
  arm: {
    upper: 4.4,
    elbow: 3.6,
    lower: 3.5,
    wrist: 2.5,
    sleeve: 5.8,
    cuff: 5.2,
    sleeveTo: 0.6,
    sag: { right: 12, left: 4 },
    out: 3,
  },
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

/** The tent's binders: one every `step` (5 m), of a `w` × `d` aluminum profile (202 × 122 mm). */
const BINDER = { step: 500, w: 20.2, d: 12.2 };

/**
 * The festival tent (an aluminum frame tent; data sheet: 20 m wide, 3 m
 * sides, the ridge 6.40 m high inside, a binder every 5 m; here 45 m long).
 * Its end wall behind the kitchen lies at `end` (z), so that the second
 * binder's posts are flush with the food counter's front, and the long side
 * wall with the drinks bar at `side` (x). The binders' profile is 202 × 122 mm (`binder.w` across,
 * `binder.d` along); purlins (`purlin` thick) run along the eaves and the
 * ridge, three gable posts stand at each end, steel wind bracing (`bracing`
 * thick) crosses the roof's end fields; the second and the last but one
 * field of both side walls are open as entrances, their canvas drawn aside and
 * gathered at both edges (`gathered`: round at its `foot`, tied in to its
 * `waist` at `tie`, full at the `top`), every other field has an arched window (`window`: `w` wide, `h` high to the arch's top,
 * from `sill` above the floor, a cross of `bar` thick bars).
 */
const TENT = {
  w: 2000,
  d: 4500,
  wall: 300,
  ridge: 640,
  // the second binder's posts flush with the food counter's front (its customer side)
  end: BINDER.step - BEER_SET.table.d / 2 + BINDER.d / 2,
  side: -730,
  canvas: 1,
  floor: 2,
  binder: BINDER,
  purlin: 10,
  gablePosts: 3,
  bracing: 0.8,
  gathered: { foot: 16, waist: 9, tie: 110, top: 18 },
  window: { w: 120, h: 160, sill: 80, bar: 3, depth: 3, arcSteps: 12 },
};
/** The tent's fields: the stretches between two binders. */
const FIELDS = Math.round(TENT.d / TENT.binder.step);
/** The fields whose side panels are rolled up as entrances: the second and the last but one. */
const OPEN_FIELDS = [1, FIELDS - 2];

/** The middle of the tent's floor. */
const TENT_MIDDLE = { x: TENT.side + TENT.w / 2, z: TENT.end - TENT.d / 2 };

/** How far the camera may move from the box: far enough to look down the hall (it is held inside the tent). */
export const FESTIVAL_CAMERA_REACH = 2500;
/** How far from the walls the view's middle may be moved in the tent. */
const PAN_CLEARANCE = 10;

/** Where the view's middle may be moved in the festival tent: all over it, up to the eaves. */
export const FESTIVAL_PAN = {
  min: { x: TENT.side + PAN_CLEARANCE, y: FESTIVAL_FLOOR, z: TENT.end - TENT.d + PAN_CLEARANCE },
  max: { x: TENT.side + TENT.w - PAN_CLEARANCE, y: FESTIVAL_FLOOR + TENT.wall, z: TENT.end - PAN_CLEARANCE },
};

/** How far the camera stays off the tent's walls, roof and floor. */
const CAMERA_CLEARANCE = 40;

/**
 * Holds a camera position inside the tent: off the walls and the floor, and
 * below the roof (lower towards the side walls).
 *
 * @param p - where the camera would be
 * @returns where it may be
 */
export function holdCameraInTent(p: Vec3): Vec3 {
  const clamp = (v: number, min: number, max: number): number => Math.min(Math.max(v, min), max);
  const x = clamp(p.x, TENT.side + CAMERA_CLEARANCE, TENT.side + TENT.w - CAMERA_CLEARANCE);
  const held = {
    x,
    y: clamp(p.y, FESTIVAL_FLOOR + CAMERA_CLEARANCE, FESTIVAL_FLOOR + roofHeight(x) - CAMERA_CLEARANCE),
    z: clamp(p.z, TENT.end - TENT.d + CAMERA_CLEARANCE, TENT.end - CAMERA_CLEARANCE),
  };
  return outOfTrailer(held);
}

/**
 * Moves a camera position out of the dish trailer in the corner (and its
 * clearance), by the shortest way: to its side towards the hall or its front
 * (not above it: the roof is too low there).
 *
 * @param p - where the camera would be
 * @returns where it may be
 */
function outOfTrailer(p: Vec3): Vec3 {
  const { d, w, h, fromSide, fromEnd, lift } = LAYOUT.trailer;
  const side = TENT.side + fromSide + d + CAMERA_CLEARANCE;
  const front = TENT.end - fromEnd - w - CAMERA_CLEARANCE;
  if (p.x >= side || p.z <= front || p.y >= FESTIVAL_FLOOR + lift + h + CAMERA_CLEARANCE) return p;
  return side - p.x < p.z - front ? { ...p, x: side } : { ...p, z: front };
}

/**
 * Where things stand in the tent, after the sketch (cm):
 * - `counter`: the food counter, beer tables joined in a row from the box's
 *   table to the side wall opposite the bar, under a green tarp (`tarp`:
 *   `over` past the tables, `top` thick, hanging down the front to `hem` above
 *   the floor); on the table right of the box a second register, the last
 *   `chickenTables` serve half chickens, the others sausages and fries
 *   (`food`: `count` dishes per table, `every` apart, `z` from its middle);
 *   behind it a `second` row of white folding tables;
 * - `kitchen`: behind the counter, `fromEnd` from the end wall: a chicken
 *   grill along the right side wall, `fromWall` from it, in front of its first
 *   window (`chicken`: `spits` spits `every` apart above its `base`, `perSpit`
 *   chickens on each, in front of its glowing back), a grill (`grill`: `bars`
 *   bars in its grate, `sausages` on them) and a fryer (`fryer`: its oil, two
 *   baskets with handles);
 * - `trailer`: the dish trailer in the corner of the end wall and the bar's
 *   side wall, along the side wall (`fromSide`, `fromEnd` from the walls, its
 *   body `lift` above the floor on two wheels, a frame of `rod` thick rods
 *   under black tarp `wall` thick, open on the kitchen's side with
 *   `washer.count` dishwashers inside, the drawbar with its `coupling` and the
 *   `jockey` wheel towards the hall);
 * - `bar`: the drinks bar along the side wall, from `from` to `to` (from the
 *   end wall), `depth` deep: beer tables joined in a row at its front, closed
 *   off towards the counter by two more tables across with the waiters'
 *   registers on them; behind it fridges, crates of drinks, and towards the
 *   stage, close to the fridges, a tap counter (`tapCounter`, `gap` behind the
 *   tables, its middle `from` the bar's near end) with the beer taps on it,
 *   the `glassWasher` beside it and the kegs; beyond the bar's tables a bar
 *   built in with wooden boards (`lounge`: `length` long, `h` high, an
 *   entrance `door` wide in its front, a counter inside); the bar's tables
 *   under a green tarp like the counter's; the waiters' registers close
 *   together towards the wall (`waiters`: `edge` from the table's end, `gap`
 *   apart);
 * - `stage`: at the far end, from `fromEnd` to `toEnd` (from the end wall)
 *   and from `fromSide` to `toSide` (from the side wall), `h` high, with
 *   stairs, two speakers and a microphone stand;
 * - `sets`: the beer table sets for the guests, turned along the tent and
 *   joined into long rows `across` apart, `queue` in front of the counter,
 *   `barGap` from the bar, `wallGap` from the far side wall; after the
 *   `first` sets of each row a wide aisle (`aisle`) crosses the hall, the
 *   rows end `stageGap` before the stage.
 */
const LAYOUT = {
  counter: {
    tarp: { over: 2, top: 0.3, hem: 5 },
    chickenTables: 2,
    // the second row: white folding tables from the `from`th table's place on, and one askew
    second: { count: 3, from: 1.5, z: 160, askew: { x: 900, z: 200, turn: 0.35 } },
    food: {
      z: -8,
      count: 3,
      every: 50,
      plate: { r: 12, h: 1.5 },
      chicken: { r: 7, h: 6 },
      sausage: { r: 1.6, length: 15, off: 3 },
      fries: { r: 5, h: 4 },
      tray: { w: 14, h: 4, d: 10 },
    },
  },
  kitchen: {
    fromEnd: 50,
    chicken: {
      w: 140,
      d: 70,
      h: 170,
      base: 60,
      wall: 3,
      spits: 3,
      every: 30,
      spit: 0.6,
      perSpit: 4,
      r: 8,
      fromWall: 20,
    },
    grill: { x: 430, w: 150, d: 70, h: 85, bars: 8, bar: 1, sausages: 8 },
    fryer: {
      x: 650,
      w: 60,
      d: 70,
      h: 90,
      rim: 5,
      oil: 1,
      basketApart: 15,
      basket: { w: 22, h: 14, d: 30 },
      handle: { r: 1, up: 12, out: 10 },
    },
  },
  trailer: {
    w: 330,
    d: 160,
    h: 170,
    fromSide: 20,
    fromEnd: 20,
    lift: 35,
    wheel: { r: 30, w: 18 },
    wall: 4,
    washer: { w: 65, d: 65, h: 65, hood: 40, count: 2, every: 110 },
    rod: 3,
    coupling: { w: 10, h: 8, d: 18 },
    jockey: { r: 8, w: 6, post: 2.5, back: 30 },
    drawbar: { length: 120, r: 3, up: 45, apart: 50 },
  },
  bar: {
    from: 1260,
    to: 2160,
    depth: 400,
    tapCounter: { w: 300, d: 60, h: 100, gap: 80, from: 595 },
    lounge: { length: 600, h: 220, board: 3, door: 120, counter: { w: 250, d: 50, h: 105, out: 60 } },
    glassWasher: { w: 60, h: 82, d: 60, gap: 5, door: 1, frame: 6 },
    waiters: { edge: 10, gap: 8 },
    fridge: { w: 70, h: 200, d: 70, count: 3, every: 90, from: 200, door: 2 },
    crate: { w: 40, h: 28, d: 30, stack: 4, stacks: 3, every: 60, from: 520, out: 120 },
    tap: {
      count: 2,
      every: 150,
      post: 4,
      h: 35,
      head: 36,
      apart: 12,
      spout: 1,
      handle: 1.5,
      handleH: 12,
      tray: 2,
      trayW: 16,
    },
    keg: { r: 20, h: 60, count: 4, from: 700, every: 50, out: 100 },
  },
  stage: {
    fromEnd: 3880,
    toEnd: 4450,
    fromSide: 520,
    toSide: 1580,
    h: 100,
    step: { w: 120, h: 25, d: 30, count: 3, x: 430 },
    speaker: { w: 50, h: 90, d: 45, in: 60, back: 40 },
    mic: { r: 1, h: 150, ball: 2.5, back: 80 },
  },
  sets: { queue: 250, barGap: 150, wallGap: 30, across: 200, first: 8, aisle: 250, stageGap: 300 },
};

/**
 * A beer mug (Maßkrug): glass full of beer (`r`, `h`, its bottom edge
 * rounded by `edge`), the foam on top (`foam` high) and the handle
 * (`handle`: `out` from the glass, from `top` to `bottom` below its rim).
 */
const MUG = { r: 5, h: 13, foam: 2.5, handle: { r: 1, out: 4, top: 2, bottom: 9 }, edge: 0.4 };

/**
 * The steel cables over the counter and the bar (`cable` thick, `below` the
 * eaves or the rafters; the bar's reaching `past` its tables) and the wooden
 * signs hanging from them on two wires (`hang` below, `inset` from the
 * sign's ends): `h` high, `board` thick (the lettering `print` on it),
 * `widths` wide each; "Getränke"
 * `drinksFrom` along the bar.
 */
const SIGNS = {
  cable: 0.4,
  below: 20,
  hang: 30,
  h: 35,
  board: 2,
  print: 0.05,
  wire: 0.2,
  inset: 15,
  past: 20,
  drinksFrom: 300,
  widths: { dishes: 160, register: 100, food: 100, chicken: 150, drinks: 130, beer: 90 },
};

/**
 * The register's power in the festival tent: a power strip (`strip`, its
 * middle at `x`) on the bench under the box's table, the box's plug in it
 * (`plug`, at `x`, `z`), the cable's way (`route`: at `x`, `over` the table
 * and `past` its back edge, dropping by `drop`), and the strip's own cord
 * (`out` from the strip, `away` along the floor).
 */
const POWER = {
  strip: { x: 30, w: 32, h: 4, d: 6 },
  plug: { x: 22, z: 0, w: 4, h: 4, d: 3.5 },
  route: { x: 28, over: 0.8, past: 2, drop: 10 },
  cord: { out: 12, away: 120 },
};

/**
 * The green cloth threaded along the rafters of every binder: `width` wide
 * (wrapping the rafter), hanging `band` below it and sagging `drop` more
 * between the points it is tied up at, every `swag` (drawn with `steps`
 * points per swag).
 */
const DRAPE = { width: 30, band: 6, drop: 22, swag: 100, steps: 8 };

/**
 * The folding LED lamps along the ridge: `count` of them, spread evenly, hanging
 * `hang` below the ridge on a cord (`panel.cord` thick); a body (`r` round,
 * `h` high) and four panels (`l` long, `w` wide, `t` thick, `up` above the
 * body's bottom) folded out round it, slanting down by `slant`.
 */
const LAMP = {
  count: 2,
  hang: 40,
  body: { r: 6, h: 14 },
  // slanting down at 45°
  panel: { l: 22, w: 14, t: 1.5, up: 4, slant: 0.785, cord: 0.4 },
};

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

/** A folding frame under a beer table or bench (see {@link BEER_SET}). */
interface Frame {
  /** From the ends of the table or bench. */
  inset: number;
  /** How far in from the long sides its legs stand. */
  edge: number;
  /** Thickness of the square legs, foot, rails and diagonals. */
  bar: number;
  /** Distance from the upper rail to the lower one. */
  brace: number;
}

/**
 * The two folding frames under a table or bench, of square steel: each two
 * legs up to the top and a foot along the floor, and under the top two rails
 * with two diagonals crossing between them.
 *
 * @param prefix - the start of their names
 * @param at - the middle of the table or bench
 * @param w - its length across
 * @param d - its depth
 * @param top - the underside of its top
 * @param frame - the frames' measures
 * @returns their parts
 */
function frames(prefix: string, at: FloorSpot, w: number, d: number, top: number, frame: Frame): BoxPart[] {
  const half = d / 2 - frame.edge;
  const upper = top - frame.bar / 2;
  const lower = upper - frame.brace;
  const diagonal = Math.hypot(2 * half, frame.brace);
  const slope = Math.atan2(frame.brace, 2 * half);
  const legTop = top;
  const legBottom = FESTIVAL_FLOOR + frame.bar;
  return [-1, 1].flatMap((s): BoxPart[] => {
    const side = s < 0 ? "left" : "right";
    const x = at.x + s * (w / 2 - frame.inset);
    const bar = (name: string, y: number, length: number, tilt?: number): BoxPart => ({
      name: `${prefix}-brace-${side}-${name}`,
      material: "stainless",
      size: { w: frame.bar, h: frame.bar, d: length },
      position: { x, y, z: at.z },
      tilt,
    });
    return [
      // the two legs and the foot along the floor, square steel with square corners
      ...[-1, 1].map((end) =>
        block(
          `${prefix}-leg-${side}-post-${end < 0 ? "back" : "front"}`,
          "stainless",
          { x, y: (legTop + legBottom) / 2, z: at.z + end * half },
          { w: frame.bar, h: legTop - legBottom, d: frame.bar },
        ),
      ),
      block(
        `${prefix}-leg-${side}-foot`,
        "stainless",
        { x, y: FESTIVAL_FLOOR + frame.bar / 2, z: at.z },
        {
          w: frame.bar,
          h: frame.bar,
          d: 2 * half + frame.bar,
        },
      ),
      bar("upper", upper, 2 * half),
      bar("lower", lower, 2 * half),
      bar("cross-1", (upper + lower) / 2, diagonal, slope),
      bar("cross-2", (upper + lower) / 2, diagonal, -slope),
    ];
  });
}

/**
 * A beer table: its top of two boards with a seam in the middle, on its
 * folding frames.
 *
 * @param prefix - the start of its parts' names
 * @param at - its middle on the floor
 * @param look - its top's look (spruce, or a white folding table's)
 * @returns its parts
 */
function beerTable(prefix: string, at: FloorSpot, look: BoxMaterial = "tableWood"): BoxPart[] {
  const { table } = BEER_SET;
  const tableTop = FESTIVAL_FLOOR + TABLE_HEIGHT;
  const board = (table.w - table.seam) / 2;
  return [
    ...[-1, 1].map((s): BoxPart => ({
      name: `${prefix}-top-${s < 0 ? "left" : "right"}`,
      material: look,
      grain: "x",
      size: { w: board, h: table.top, d: table.d },
      position: { x: at.x + (s * (table.w - board)) / 2, y: tableTop - table.top / 2, z: at.z },
    })),
    ...frames(prefix, at, table.w, table.d, tableTop - table.top, table.frame),
  ];
}

/**
 * The beer table under the box: its top at the box's floor.
 *
 * @returns its parts
 */
function boxTable(): BoxPart[] {
  return beerTable("table", { x: 0, z: 0 });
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
 * @param sag - how far the elbow sags below the line from shoulder to wrist
 * @returns its shapes
 */
function arm(shoulder: Vec3, wrist: Vec3, sag: number): Pick<Body, "skin" | "shirt"> {
  const { arm: a } = PERSON;
  const elbow = {
    x: (shoulder.x + wrist.x) / 2 + Math.sign(shoulder.x) * a.out,
    y: (shoulder.y + wrist.y) / 2 - sag,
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
        centre: { x: 0, y: SEAT_TOP + pelvis.lift + pelvis.h / 2, z },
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
  const limb = arm(shoulder, towards(palm, shoulder, hand.h / 2), PERSON.arm.sag.right);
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
  // the forearm lies over the table's edge, so the elbow hardly sags
  const limb = arm(shoulder, { x: rest.x, y: flat.h, z: rest.z + flat.r }, PERSON.arm.sag.left);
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
 * A beer table set standing round the origin: the table with its two
 * benches, three mugs on the table if `withMugs`.
 *
 * @param withMugs - whether mugs stand on the table
 * @returns its parts
 */
function beerSet(withMugs: boolean): BoxPart[] {
  const { bench, mugs } = BEER_SET;
  const tableTop = FESTIVAL_FLOOR + TABLE_HEIGHT;
  const benchTop = FESTIVAL_FLOOR + bench.h;
  const benches = [-1, 1].flatMap((side): BoxPart[] => {
    const middle = { x: 0, z: side * bench.apart };
    const prefix = `beer-set-bench-${side < 0 ? "back" : "front"}`;
    return [
      {
        name: `${prefix}-top`,
        material: "tableWood",
        grain: "x",
        size: { w: bench.w, h: bench.top, d: bench.d },
        position: { x: middle.x, y: benchTop - bench.top / 2, z: middle.z },
      },
      ...frames(prefix, middle, bench.w, bench.d, benchTop - bench.top, bench.frame),
    ];
  });
  return [
    ...beerTable("beer-set-table", { x: 0, z: 0 }),
    ...benches,
    ...(withMugs ? mugs.flatMap((m, i) => mug(`mug-${i}`, { x: m.x, y: tableTop, z: m.z })) : []),
  ];
}

/** A cuboid's width (x), height (y) and depth (z). */
interface Size {
  /** Across. */
  w: number;
  /** Up. */
  h: number;
  /** Along, towards the viewer. */
  d: number;
}

/**
 * A cuboid round its middle.
 *
 * @param name - the part's name
 * @param material - its look
 * @param middle - its middle
 * @param size - its width (x), height (y) and depth (z)
 * @returns the part
 */
function block(name: string, material: BoxMaterial, middle: Vec3, size: Size): BoxPart {
  return { name, material, size, position: middle };
}

/**
 * A rectangle across (x) and up (y), for a section drawn out along z.
 *
 * @param x0 - its left edge
 * @param x1 - its right edge
 * @param y0 - its bottom
 * @param y1 - its top
 * @returns its outline
 */
function rectangleXY(x0: number, x1: number, y0: number, y1: number): { x: number; y: number }[] {
  return [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
}

/**
 * Height of the roof's underside above the floor at a point across the tent.
 *
 * @param x - the point across
 * @returns the height
 */
function roofHeight(x: number): number {
  return TENT.wall + (TENT.ridge - TENT.wall) * (1 - Math.abs(x - TENT_MIDDLE.x) / (TENT.w / 2));
}

/**
 * The tent's canvas: the wooden floor, the side walls, the gables and the two
 * roof halves.
 *
 * @returns its parts
 */
function tentCanvas(): BoxPart[] {
  const { w, d, wall, ridge, canvas, floor } = TENT;
  const left = TENT.side;
  const right = TENT.side + w;
  const mid = TENT_MIDDLE.x;
  const eaves = FESTIVAL_FLOOR + wall;
  const top = FESTIVAL_FLOOR + ridge;
  const gable = [
    { x: -w / 2, y: 0 },
    { x: w / 2, y: 0 },
    { x: w / 2, y: wall },
    { x: 0, y: ridge },
    { x: -w / 2, y: wall },
  ];
  const roof = (s: number): BoxPart => ({
    kind: "section",
    name: `tent-roof-${s < 0 ? "left" : "right"}`,
    material: "tentCanvas",
    thickness: d,
    outline:
      s < 0
        ? [
            { x: left, y: eaves },
            { x: mid, y: top },
            { x: mid, y: top + canvas },
            { x: left, y: eaves + canvas },
          ]
        : [
            { x: right, y: eaves },
            { x: right, y: eaves + canvas },
            { x: mid, y: top + canvas },
            { x: mid, y: top },
          ],
    position: { x: 0, y: 0, z: TENT_MIDDLE.z },
  });
  const { step } = TENT.binder;
  const { gathered } = TENT;
  // the side walls field by field: at two of them the canvas is drawn aside to both edges as entrances
  const sides = [left, right].flatMap((x, i) => {
    const side = i === 0 ? "left" : "right";
    const inward = i === 0 ? 1 : -1;
    return Array.from({ length: FIELDS }, (_, k): BoxPart[] => {
      const z = TENT.end - (k + 1 / 2) * step;
      if (!OPEN_FIELDS.includes(k)) {
        return [
          block(
            `tent-wall-${side}-${k}`,
            "tentCanvas",
            { x, y: FESTIVAL_FLOOR + wall / 2, z },
            { w: canvas, h: wall, d: step },
          ),
        ];
      }
      return [-1, 1].map((s, j): BoxPart => ({
        kind: "lathe",
        name: `tent-gathered-${side}-${k}-${j + 1}`,
        material: "tentCanvas",
        axis: "y",
        // gathered at the edge of the field: full at the top, tied in a little lower, flaring at the floor
        profile: [
          { r: 0, along: 0 },
          { r: gathered.foot, along: 0 },
          { r: gathered.waist, along: gathered.tie },
          { r: gathered.top, along: wall - gathered.top },
          { r: gathered.top / 2, along: wall },
          { r: 0, along: wall },
        ],
        position: {
          x: x + inward * gathered.top,
          y: FESTIVAL_FLOOR,
          z: z + s * (step / 2 - TENT.binder.d / 2 - gathered.top),
        },
      }));
    }).flat();
  });
  return [
    block("tent-floor", "floorBoards", { x: mid, y: FESTIVAL_FLOOR - floor / 2, z: TENT_MIDDLE.z }, { w, h: floor, d }),
    ...sides,
    // over the kitchen the gable is canvas up to the eaves and clear above, letting the daylight in
    {
      kind: "section",
      name: "tent-wall-front",
      material: "tentCanvas",
      thickness: canvas,
      outline: rectangleXY(-w / 2, w / 2, 0, wall),
      position: { x: mid, y: FESTIVAL_FLOOR, z: TENT.end },
    },
    {
      kind: "section",
      name: "tent-gable-front",
      material: "gableClear",
      thickness: canvas,
      outline: [
        { x: -w / 2, y: wall },
        { x: w / 2, y: wall },
        { x: 0, y: ridge },
      ],
      position: { x: mid, y: FESTIVAL_FLOOR, z: TENT.end },
    },
    {
      kind: "section",
      name: "tent-wall-back",
      material: "tentCanvas",
      thickness: canvas,
      outline: gable,
      position: { x: mid, y: FESTIVAL_FLOOR, z: TENT.end - d },
    },
    roof(-1),
    roof(1),
  ];
}

/**
 * The tent's aluminum frame: a binder every 5 m (two posts, two rafters),
 * purlins along the eaves and the ridge, three gable posts and a beam at the
 * eaves at each end, and steel wind bracing crossing the roof's end fields.
 *
 * @returns its parts
 */
function tentFrame(): BoxPart[] {
  const { w, d, wall, ridge, binder, purlin, gablePosts, bracing } = TENT;
  const left = TENT.side;
  const right = TENT.side + w;
  const mid = TENT_MIDDLE.x;
  const eaves = FESTIVAL_FLOOR + wall;
  const top = FESTIVAL_FLOOR + ridge;
  const count = Math.round(d / binder.step) + 1;
  const binderZ = Array.from({ length: count }, (_, k) => TENT.end - k * binder.step);
  const section = (name: string, outline: { x: number; y: number }[], z: number): BoxPart => ({
    kind: "section",
    name,
    material: "stainless",
    thickness: binder.d,
    outline,
    position: { x: 0, y: 0, z },
  });
  const binders = binderZ.flatMap((z, k): BoxPart[] => [
    section(`tent-binder-${k}-post-left`, rectangleXY(left, left + binder.w, FESTIVAL_FLOOR, eaves), z),
    section(`tent-binder-${k}-post-right`, rectangleXY(right - binder.w, right, FESTIVAL_FLOOR, eaves), z),
    section(
      `tent-binder-${k}-rafter-left`,
      [
        { x: left, y: eaves - binder.w },
        { x: mid, y: top - binder.w },
        { x: mid, y: top },
        { x: left, y: eaves },
      ],
      z,
    ),
    section(
      `tent-binder-${k}-rafter-right`,
      [
        { x: right, y: eaves - binder.w },
        { x: right, y: eaves },
        { x: mid, y: top },
        { x: mid, y: top - binder.w },
      ],
      z,
    ),
  ]);
  const purlins = [
    { name: "left", x: left + binder.w / 2, y: eaves - purlin / 2 },
    { name: "right", x: right - binder.w / 2, y: eaves - purlin / 2 },
    { name: "ridge", x: mid, y: top - binder.w - purlin / 2 },
  ].map((p) =>
    block(`tent-purlin-${p.name}`, "stainless", { x: p.x, y: p.y, z: TENT_MIDDLE.z }, { w: purlin, h: purlin, d }),
  );
  // the gable posts every binder step across, the middle one under the ridge
  const ends = [
    { name: "front", z: TENT.end - binder.d },
    { name: "back", z: TENT.end - d + binder.d },
  ];
  const gables = ends.flatMap((end): BoxPart[] => [
    ...Array.from({ length: gablePosts }, (_, i) => {
      const x = mid + (i - (gablePosts - 1) / 2) * binder.step;
      return section(
        `tent-gable-post-${end.name}-${i + 1}`,
        rectangleXY(x - binder.w / 2, x + binder.w / 2, FESTIVAL_FLOOR, FESTIVAL_FLOOR + roofHeight(x) - binder.w),
        end.z,
      );
    }),
    block(
      `tent-gable-beam-${end.name}`,
      "stainless",
      { x: mid, y: eaves - purlin / 2, z: end.z },
      {
        w,
        h: purlin,
        d: purlin,
      },
    ),
  ]);
  // wind bracing: two diagonals in each roof half of both end fields, just under the canvas
  const fields = [
    { name: "front", from: binderZ[0], to: binderZ[1] },
    { name: "back", from: binderZ[count - 2], to: binderZ[count - 1] },
  ];
  const braces = fields.flatMap((field) =>
    [left, right].flatMap((x) =>
      [
        [field.from, field.to],
        [field.to, field.from],
      ].map(([z0, z1], i): BoxPart => ({
        kind: "tube",
        name: `tent-bracing-${field.name}-${x === left ? "left" : "right"}-${i + 1}`,
        material: "stainless",
        radius: bracing,
        points: [
          { x, y: eaves - binder.w, z: z0 },
          { x: mid, y: top - binder.w, z: z1 },
        ],
        position: ORIGIN,
      })),
    ),
  );
  return [...binders, ...purlins, ...gables, ...braces];
}

/**
 * The arched windows in the side walls, one in the middle of every field,
 * with a cross of bars.
 *
 * @returns their parts
 */
function tentWindows(): BoxPart[] {
  const { window: win, binder } = TENT;
  const r = win.w / 2;
  const straight = win.h - r;
  const arch = Array.from({ length: win.arcSteps + 1 }, (_, i) => {
    const angle = (i / win.arcSteps) * Math.PI;
    return { dz: r * Math.cos(angle), dy: straight + r * Math.sin(angle) };
  });
  return Array.from({ length: FIELDS }, (_, k) => TENT.end - (k + 1 / 2) * binder.step).flatMap((z, k) =>
    [TENT.side, TENT.side + TENT.w].flatMap((x, s): BoxPart[] => {
      if (OPEN_FIELDS.includes(k)) return [];
      const name = `tent-window-${k}-${s === 0 ? "left" : "right"}`;
      const bottom = FESTIVAL_FLOOR + win.sill;
      return [
        {
          kind: "profile",
          name,
          material: "tentWindow",
          thickness: win.depth,
          outline: [
            { z: z - r, y: bottom },
            { z: z + r, y: bottom },
            ...arch.map((p) => ({ z: z + p.dz, y: bottom + p.dy })),
          ],
          position: { x, y: 0, z: 0 },
        },
        block(
          `${name}-bar-1`,
          "sumupWhite",
          { x, y: bottom + win.h / 2, z },
          {
            w: win.depth + win.bar / 2,
            h: win.h,
            d: win.bar,
          },
        ),
        block(
          `${name}-bar-2`,
          "sumupWhite",
          { x, y: bottom + straight, z },
          {
            w: win.depth + win.bar / 2,
            h: win.bar,
            d: win.w,
          },
        ),
      ];
    }),
  );
}

/** A place for a copy of repeated parts: where it stands, turned round the upright axis by `turn`. */
interface Placement extends Vec3 {
  /** Turn round the upright axis (radians; a quarter turn puts the front, +z, to +x). */
  turn?: number;
}

/**
 * The register as it stands on a table: the box with everything on it, closed
 * and ready (no person, no SumUp), round the origin like the box itself.
 */
const REGISTER_PARTS: readonly BoxPart[] = BOX_PARTS.filter(
  (p) =>
    !p.name.startsWith("sumup-") &&
    (p.printer ?? "closed") === "closed" &&
    (p.holder ?? "mounted") === "mounted" &&
    (p.cable ?? "out") === "out" &&
    (p.display ?? "lid") === "lid" &&
    p.lid === undefined &&
    p.chainLink === undefined &&
    p.swingsWithCover !== true,
);

/** The food counter's tables: joined from the box's table to the side wall. */
const COUNTER_TABLES = Math.floor((TENT.side + TENT.w - BEER_SET.table.w / 2) / BEER_SET.table.w);

/**
 * The food counter: beer tables joined in a row from the box's table to the
 * side wall, under a green tarp hanging down their front. On the table right
 * of the box a second register; on the others the dishes as they are served:
 * on the "Essen" tables sausages with fries on plates and fries in trays, on
 * the "1/2 Hähnchen" tables half chickens on plates.
 *
 * @returns its parts
 */
function foodCounter(): BoxPart[] {
  const { tarp, food } = LAYOUT.counter;
  const { table } = BEER_SET;
  const surface = FESTIVAL_FLOOR + TABLE_HEIGHT + tarp.top;
  const from = -table.w / 2 - tarp.over;
  const to = COUNTER_TABLES * table.w + table.w / 2 + tarp.over;
  const front = -table.d / 2 - tarp.over;
  const plate = (name: string, x: number): BoxPart => ({
    kind: "cylinder",
    name,
    material: "sumupWhite",
    axis: "y",
    radius: food.plate.r,
    length: food.plate.h,
    position: { x, y: surface + food.plate.h / 2, z: food.z },
  });
  const pile = (name: string, x: number, bottom: number): BoxPart =>
    ellipsoid(name, "fries", { x, y: bottom, z: food.z }, food.fries.r, food.fries.h);
  const dishes = (k: number, x: number): BoxPart[] => {
    const name = `food-${k + 1}`;
    const spots = Array.from({ length: food.count }, (_, i) => x + (i - (food.count - 1) / 2) * food.every);
    const onPlate = surface + food.plate.h;
    if (k >= COUNTER_TABLES - LAYOUT.counter.chickenTables) {
      return spots.flatMap((at, i): BoxPart[] => [
        plate(`${name}-plate-${i + 1}`, at),
        ellipsoid(
          `${name}-chicken-${i + 1}`,
          "chickenBrown",
          { x: at, y: onPlate, z: food.z },
          food.chicken.r,
          food.chicken.h,
        ),
      ]);
    }
    return spots.flatMap((at, i): BoxPart[] =>
      i % 2 === 0
        ? [
            plate(`${name}-plate-${i + 1}`, at),
            {
              kind: "cylinder",
              name: `${name}-sausage-${i + 1}`,
              material: "sausage",
              axis: "x",
              radius: food.sausage.r,
              length: food.sausage.length,
              position: { x: at, y: onPlate + food.sausage.r, z: food.z - food.sausage.off },
            },
            pile(`${name}-fries-${i + 1}`, at, onPlate),
          ]
        : [
            block(`${name}-tray-${i + 1}`, "paper", { x: at, y: surface + food.tray.h / 2, z: food.z }, food.tray),
            pile(`${name}-fries-${i + 1}`, at, surface + food.tray.h),
          ],
    );
  };
  const tables = Array.from({ length: COUNTER_TABLES }, (_, k) => (k + 1) * table.w).flatMap((x, k): BoxPart[] => [
    ...beerTable(`counter-${k + 1}`, { x, z: 0 }),
    // the table right of the box carries the second register
    ...(k === 0 ? [] : dishes(k, x)),
  ]);
  return [
    ...tables,
    block(
      "counter-tarp-top",
      "tarpGreen",
      { x: (from + to) / 2, y: surface - tarp.top / 2, z: 0 },
      {
        w: to - from,
        h: tarp.top,
        d: table.d + 2 * tarp.over,
      },
    ),
    block(
      "counter-tarp-front",
      "tarpGreen",
      { x: (from + to) / 2, y: (surface + FESTIVAL_FLOOR + tarp.hem) / 2, z: front - tarp.top / 2 },
      { w: to - from, h: surface - FESTIVAL_FLOOR - tarp.hem, d: tarp.top },
    ),
  ];
}

/**
 * Middle (x) of some of the counter's tables, counting the box's table as 0.
 *
 * @param first - the first of them
 * @param last - the last of them
 * @returns their middle
 */
function counterMiddle(first: number, last: number): number {
  return ((first + last) / 2) * BEER_SET.table.w;
}

/** Where the signs over the food counter hang (x): over their part of the counter, and over the dish trailer. */
const COUNTER_SIGNS = {
  register: 0,
  food: counterMiddle(2, COUNTER_TABLES - LAYOUT.counter.chickenTables),
  chicken: counterMiddle(COUNTER_TABLES - LAYOUT.counter.chickenTables + 1, COUNTER_TABLES),
  dishes: TENT.side + LAYOUT.trailer.fromSide + LAYOUT.trailer.d / 2,
};

/**
 * Benches under the food counter's tables (and the box's), hidden behind the
 * tarp from the hall.
 *
 * @returns their parts
 */
function counterBenches(): BoxPart[] {
  const { bench, table } = BEER_SET;
  const seat = FESTIVAL_FLOOR + bench.h;
  return Array.from({ length: COUNTER_TABLES + 1 }, (_, k): BoxPart[] => {
    const at = { x: k * table.w, z: 0 };
    return [
      {
        name: `under-bench-${k}-top`,
        material: "tableWood",
        grain: "x",
        size: { w: bench.w, h: bench.top, d: bench.d },
        position: { x: at.x, y: seat - bench.top / 2, z: at.z },
      },
      ...frames(`under-bench-${k}`, at, bench.w, bench.d, seat - bench.top, bench.frame),
    ];
  }).flat();
}

/**
 * The table in front of the dish trailer, where the dishes are given back:
 * under a green tarp hanging down its front, like the counter's.
 *
 * @returns its parts
 */
function returnTable(): BoxPart[] {
  const { tarp } = LAYOUT.counter;
  const { table } = BEER_SET;
  const x = COUNTER_SIGNS.dishes;
  const surface = FESTIVAL_FLOOR + TABLE_HEIGHT;
  const front = -table.d / 2 - tarp.over;
  return [
    ...beerTable("return-table", { x, z: 0 }),
    block(
      "return-tarp-top",
      "tarpGreen",
      { x, y: surface + tarp.top / 2, z: 0 },
      {
        w: table.w + 2 * tarp.over,
        h: tarp.top,
        d: table.d + 2 * tarp.over,
      },
    ),
    block(
      "return-tarp-front",
      "tarpGreen",
      { x, y: (surface + tarp.top + FESTIVAL_FLOOR + tarp.hem) / 2, z: front - tarp.top / 2 },
      { w: table.w + 2 * tarp.over, h: surface + tarp.top - FESTIVAL_FLOOR - tarp.hem, d: tarp.top },
    ),
  ];
}

/**
 * Where the white folding tables stand in a second row behind the food
 * counter: joined behind the "Essen" part, a walk away from the counter, and
 * one askew behind the chicken.
 *
 * @returns their places
 */
function whiteTables(): Placement[] {
  const { count, from, z, askew } = LAYOUT.counter.second;
  return [
    ...Array.from({ length: count }, (_, i) => ({ x: (from + i) * BEER_SET.table.w, y: 0, z })),
    { x: askew.x, y: 0, z: askew.z, turn: askew.turn },
  ];
}

/**
 * The kitchen behind the counter: a chicken grill along the side wall right
 * of the "1/2 Hähnchen" part (chickens turning on spits in front of its
 * glowing back), and behind
 * the "Essen" part a grill with sausages on its grate and a fryer with two
 * baskets of fries in its oil.
 *
 * @returns its parts
 */
function kitchen(): BoxPart[] {
  const { fromEnd, chicken, grill, fryer } = LAYOUT.kitchen;
  const deep = (d: number): number => TENT.end - fromEnd - d / 2;
  const floor = FESTIVAL_FLOOR;
  // the chicken grill along the right side wall, in front of its first window: base, roof, ends and
  // glowing back against the wall, spits with chickens along it, open towards the kitchen
  const cx = TENT.side + TENT.w - chicken.fromWall - chicken.d / 2;
  const cz = TENT.end - TENT.binder.step / 2;
  const inner = chicken.w - 2 * chicken.wall;
  const chickenGrill: BoxPart[] = [
    block(
      "kitchen-chicken-grill-base",
      "stainless",
      { x: cx, y: floor + chicken.base / 2, z: cz },
      {
        w: chicken.d,
        h: chicken.base,
        d: chicken.w,
      },
    ),
    block(
      "kitchen-chicken-grill-roof",
      "stainless",
      { x: cx, y: floor + chicken.h - chicken.wall / 2, z: cz },
      {
        w: chicken.d,
        h: chicken.wall,
        d: chicken.w,
      },
    ),
    ...[-1, 1].map((s) =>
      block(
        `kitchen-chicken-grill-side-${s < 0 ? "back" : "front"}`,
        "stainless",
        { x: cx, y: floor + chicken.h / 2, z: cz + (s * (chicken.w - chicken.wall)) / 2 },
        { w: chicken.d, h: chicken.h, d: chicken.wall },
      ),
    ),
    block(
      "kitchen-chicken-grill-back",
      "ledOrange",
      { x: cx + chicken.d / 2 - chicken.wall / 2, y: floor + (chicken.base + chicken.h) / 2, z: cz },
      { w: chicken.wall, h: chicken.h - chicken.base, d: inner },
    ),
    ...Array.from({ length: chicken.spits }, (_, i): BoxPart[] => {
      const y = floor + chicken.base + (i + 1) * chicken.every;
      return [
        {
          kind: "cylinder",
          name: `kitchen-chicken-grill-spit-${i + 1}`,
          material: "chrome",
          axis: "z",
          radius: chicken.spit,
          length: inner,
          position: { x: cx, y, z: cz },
        },
        ...Array.from({ length: chicken.perSpit }, (_, j) =>
          ellipsoid(
            `kitchen-chicken-grill-chicken-${i * chicken.perSpit + j + 1}`,
            "chickenBrown",
            { x: cx, y: y - chicken.r, z: cz + (j - (chicken.perSpit - 1) / 2) * (inner / chicken.perSpit) },
            chicken.r,
            2 * chicken.r,
          ),
        ),
      ];
    }).flat(),
  ];
  // the grill: its body, the grate's bars along it, sausages across them
  const gz = deep(grill.d);
  const gTop = floor + grill.h;
  const grillParts: BoxPart[] = [
    block("kitchen-grill-body", "stainless", { x: grill.x, y: floor + grill.h / 2, z: gz }, grill),
    ...Array.from({ length: grill.bars }, (_, i) =>
      block(
        `kitchen-grill-bar-${i + 1}`,
        "black",
        {
          x: grill.x,
          y: gTop + grill.bar / 2,
          z: gz + (i - (grill.bars - 1) / 2) * (grill.d / grill.bars),
        },
        { w: grill.w - grill.bar * 2, h: grill.bar, d: grill.bar },
      ),
    ),
    ...Array.from({ length: grill.sausages }, (_, i): BoxPart => ({
      kind: "cylinder",
      name: `kitchen-grill-sausage-${i + 1}`,
      material: "sausage",
      axis: "z",
      radius: LAYOUT.counter.food.sausage.r,
      length: LAYOUT.counter.food.sausage.length,
      position: {
        x: grill.x + (i - (grill.sausages - 1) / 2) * (grill.w / (grill.sausages + 1)),
        y: gTop + grill.bar + LAYOUT.counter.food.sausage.r,
        z: gz,
      },
    })),
  ];
  // the fryer: its body, the oil, two baskets of fries hanging in it with their handles
  const fz = deep(fryer.d);
  const fTop = floor + fryer.h;
  const fryerParts: BoxPart[] = [
    block("kitchen-fryer-body", "stainless", { x: fryer.x, y: floor + fryer.h / 2, z: fz }, fryer),
    block(
      "kitchen-fryer-oil",
      "beer",
      { x: fryer.x, y: fTop + fryer.oil / 2, z: fz },
      {
        w: fryer.w - 2 * fryer.rim,
        h: fryer.oil,
        d: fryer.d - 2 * fryer.rim,
      },
    ),
    ...[-1, 1].flatMap((s, i): BoxPart[] => {
      const x = fryer.x + s * fryer.basketApart;
      return [
        block(`kitchen-fryer-basket-${i + 1}`, "charcoal", { x, y: fTop + fryer.basket.h / 2, z: fz }, fryer.basket),
        {
          kind: "tube",
          name: `kitchen-fryer-handle-${i + 1}`,
          material: "black",
          radius: fryer.handle.r,
          points: [
            { x, y: fTop + fryer.basket.h, z: fz - fryer.basket.d / 2 },
            { x, y: fTop + fryer.basket.h + fryer.handle.up, z: fz - fryer.basket.d / 2 - fryer.handle.out },
          ],
          position: ORIGIN,
        },
      ];
    }),
  ];
  return [...chickenGrill, ...grillParts, ...fryerParts];
}

/**
 * A wooden sign hanging from a cable on two wires: a plain board, its
 * lettering only on the side the customers see (towards the hall: -z, or
 * with `along` hanging along z, +x).
 *
 * @param name - what it says (its part's name, `sign-…`)
 * @param lettering - its lettering
 * @param middle - its middle
 * @param w - its width
 * @param along - whether it hangs along z (over the bar) instead of across
 * @returns its parts
 */
function hangingSign(name: string, lettering: BoxMaterial, middle: Vec3, w: number, along = false): BoxPart[] {
  const { h, board, wire, hang, inset, print } = SIGNS;
  const top = middle.y + h / 2;
  const face = along
    ? block(`sign-${name}-face`, lettering, { ...middle, x: middle.x + board / 2 + print / 2 }, { w: print, h, d: w })
    : block(`sign-${name}-face`, lettering, { ...middle, z: middle.z - board / 2 - print / 2 }, { w, h, d: print });
  return [
    block(`sign-${name}`, "signWood", middle, along ? { w: board, h, d: w } : { w, h, d: board }),
    face,
    ...[-1, 1].map((s, i): BoxPart => ({
      kind: "tube",
      name: `sign-${name}-wire-${i + 1}`,
      material: "stainless",
      radius: wire,
      points: [
        along
          ? { ...middle, y: top, z: middle.z + s * (w / 2 - inset) }
          : { ...middle, y: top, x: middle.x + s * (w / 2 - inset) },
        along
          ? { ...middle, y: top + hang, z: middle.z + s * (w / 2 - inset) }
          : { ...middle, y: top + hang, x: middle.x + s * (w / 2 - inset) },
      ],
      position: ORIGIN,
    })),
  ];
}

/**
 * The steel cables over the food counter (across the tent, from post to post
 * at its binder) and over the drinks bar (along its tables, between the
 * binders), with their wooden signs.
 *
 * @returns their parts
 */
function cablesAndSigns(): BoxPart[] {
  const { cable, below, hang, h, widths } = SIGNS;
  const counterZ = -BEER_SET.table.d / 2 + TENT.binder.d / 2;
  const counterY = FESTIVAL_FLOOR + TENT.wall - below;
  const signY = counterY - hang - h / 2;
  const barX = BAR.front - BEER_SET.table.d / 2;
  const barY = FESTIVAL_FLOOR + roofHeight(barX) - TENT.binder.w - below;
  const barSignY = barY - hang - h / 2;
  return [
    {
      kind: "tube",
      name: "counter-cable",
      material: "stainless",
      radius: cable,
      points: [
        { x: TENT.side + TENT.binder.w, y: counterY, z: counterZ },
        { x: TENT.side + TENT.w - TENT.binder.w, y: counterY, z: counterZ },
      ],
      position: ORIGIN,
    },
    ...hangingSign("dishes", "signDishes", { x: COUNTER_SIGNS.dishes, y: signY, z: counterZ }, widths.dishes),
    ...hangingSign("register", "signRegister", { x: COUNTER_SIGNS.register, y: signY, z: counterZ }, widths.register),
    ...hangingSign("food", "signFood", { x: COUNTER_SIGNS.food, y: signY, z: counterZ }, widths.food),
    ...hangingSign("chicken", "signChicken", { x: COUNTER_SIGNS.chicken, y: signY, z: counterZ }, widths.chicken),
    {
      kind: "tube",
      name: "bar-cable",
      material: "stainless",
      radius: cable,
      points: [
        { x: barX, y: barY, z: BAR.near + SIGNS.past },
        { x: barX, y: barY, z: BAR.far - SIGNS.past },
      ],
      position: ORIGIN,
    },
    ...hangingSign(
      "drinks",
      "signDrinks",
      { x: barX, y: barSignY, z: BAR.near - SIGNS.drinksFrom },
      widths.drinks,
      true,
    ),
    ...hangingSign(
      "beer",
      "signBeer",
      { x: barX, y: barSignY, z: BAR.near - LAYOUT.bar.tapCounter.from },
      widths.beer,
      true,
    ),
  ];
}

/**
 * The dish trailer in the corner of the end wall and the bar's side wall,
 * along the side wall, on two wheels: a frame of rods covered with black
 * tarp, open on the kitchen's side, two industrial dishwashers inside against
 * its back, and towards the hall a car's drawbar (an A-frame to the coupling)
 * with the jockey wheel under it.
 *
 * @returns its parts
 */
function dishTrailer(): BoxPart[] {
  const { w, d, h, fromSide, fromEnd, lift, wheel, drawbar, wall, washer, jockey, coupling, rod } = LAYOUT.trailer;
  const x = TENT.side + fromSide + d / 2;
  const z = TENT.end - fromEnd - w / 2;
  const bottom = FESTIVAL_FLOOR + lift;
  const front = z - w / 2;
  const back = x - d / 2;
  const tip = { x, y: FESTIVAL_FLOOR + drawbar.up, z: front - drawbar.length };
  const body = (name: string, middle: Vec3, size: Size): BoxPart =>
    block(`dish-trailer-body-${name}`, "black", middle, size);
  // its frame of rods: the twelve edges of its body
  const corners = { x: [back, x + d / 2], y: [bottom, bottom + h], z: [front, z + w / 2] };
  const frame: BoxPart[] = [
    ...corners.x.flatMap((cx, i) =>
      corners.z.map((cz, j) =>
        block(
          `dish-trailer-frame-post-${i + 1}-${j + 1}`,
          "metal",
          { x: cx, y: bottom + h / 2, z: cz },
          { w: rod, h, d: rod },
        ),
      ),
    ),
    ...corners.y.flatMap((cy, i) => [
      ...corners.x.map((cx, j) =>
        block(`dish-trailer-frame-long-${i + 1}-${j + 1}`, "metal", { x: cx, y: cy, z }, { w: rod, h: rod, d: w }),
      ),
      ...corners.z.map((cz, j) =>
        block(`dish-trailer-frame-cross-${i + 1}-${j + 1}`, "metal", { x, y: cy, z: cz }, { w: d, h: rod, d: rod }),
      ),
    ]),
  ];
  const washers = Array.from({ length: washer.count }, (_, i): BoxPart[] => {
    const wz = z + (i - (washer.count - 1) / 2) * washer.every;
    const wx = back + wall + washer.d / 2;
    const floor = bottom + wall;
    return [
      block(`dish-trailer-dishwasher-${i + 1}`, "stainless", { x: wx, y: floor + washer.h / 2, z: wz }, washer),
      block(
        `dish-trailer-dishwasher-${i + 1}-hood`,
        "stainless",
        {
          x: wx,
          y: floor + washer.h + washer.hood / 2,
          z: wz,
        },
        { w: washer.d, h: washer.hood, d: washer.w },
      ),
    ];
  }).flat();
  return [
    body("floor", { x, y: bottom + wall / 2, z }, { w: d, h: wall, d: w }),
    body("roof", { x, y: bottom + h - wall / 2, z }, { w: d, h: wall, d: w }),
    body("back", { x: back + wall / 2, y: bottom + h / 2, z }, { w: wall, h, d: w }),
    ...[-1, 1].map((s) =>
      body(
        `end-${s < 0 ? "front" : "back"}`,
        { x, y: bottom + h / 2, z: z + s * (w / 2 - wall / 2) },
        { w: d, h, d: wall },
      ),
    ),
    ...frame,
    ...washers,
    ...[-1, 1].map((s): BoxPart => ({
      kind: "cylinder",
      name: `dish-trailer-wheel-${s < 0 ? "left" : "right"}`,
      material: "rubber",
      axis: "x",
      radius: wheel.r,
      length: wheel.w,
      position: { x: x + s * (d / 2 + wheel.w / 2), y: FESTIVAL_FLOOR + wheel.r, z },
    })),
    ...[-1, 1].map((s): BoxPart => ({
      kind: "tube",
      name: `dish-trailer-drawbar-${s < 0 ? "left" : "right"}`,
      material: "metal",
      radius: drawbar.r,
      points: [
        { x: x + s * drawbar.apart, y: bottom + drawbar.r, z: front + drawbar.r },
        { ...tip, z: tip.z + coupling.d / 2 },
      ],
      position: ORIGIN,
    })),
    block("dish-trailer-coupling", "black", tip, coupling),
    post(
      "dish-trailer-jockey-post",
      "metal",
      { x, z: tip.z + jockey.back },
      FESTIVAL_FLOOR + jockey.r,
      tip.y,
      jockey.post,
    ),
    {
      kind: "cylinder",
      name: "dish-trailer-jockey-wheel",
      material: "rubber",
      axis: "x",
      radius: jockey.r,
      length: jockey.w,
      position: { x, y: FESTIVAL_FLOOR + jockey.r, z: tip.z + jockey.back },
    },
  ];
}

/** Where the drinks bar runs along the side wall (z), and its front (x). */
const BAR = {
  near: TENT.end - LAYOUT.bar.from,
  far: TENT.end - LAYOUT.bar.to,
  front: TENT.side + LAYOUT.bar.depth,
  tables: Math.floor((LAYOUT.bar.to - LAYOUT.bar.from) / BEER_SET.table.w),
};

/** The two tables closing off the bar towards the counter: across it, just beyond its nearest table. */
const BAR_ENDS: FloorSpot[] = [1, 2].map((k) => ({
  x: BAR.front - (k - 1 / 2) * BEER_SET.table.w,
  z: BAR.near + BEER_SET.table.d / 2,
}));

/**
 * The drinks bar along the side wall, behind its row of beer tables (see
 * {@link FESTIVAL_REPEATS}): fridges and crates of drinks, and towards the
 * stage the beer taps on the tables with the kegs behind.
 *
 * @returns its parts
 */
function drinksBar(): BoxPart[] {
  const { fridge, crate, tap, keg, tapCounter, glassWasher } = LAYOUT.bar;
  const { near, far, front } = BAR;
  const counterX = front - BEER_SET.table.d - tapCounter.gap - tapCounter.d / 2;
  const counterZ = near - tapCounter.from;
  const tapTop = FESTIVAL_FLOOR + tapCounter.h;
  const wall = TENT.side;
  const crateColors: BoxMaterial[] = ["tagRed", "tagBlue", "pennantYellow"];
  const { tarp } = LAYOUT.counter;
  const surface = FESTIVAL_FLOOR + TABLE_HEIGHT;
  const tarpBack = front - BEER_SET.table.d - tarp.over;
  const tarpFront = front + tarp.over;
  return [
    // two tables across, closing off the bar towards the counter
    ...BAR_ENDS.flatMap((at, k) => beerTable(`bar-end-${k + 1}`, at)),
    // a green tarp over the bar's tables (not the closing ones), hanging down their front
    block(
      "bar-tarp-top",
      "tarpGreen",
      { x: (tarpBack + tarpFront) / 2, y: surface + tarp.top / 2, z: (near + far - tarp.over) / 2 },
      {
        w: tarpFront - tarpBack,
        h: tarp.top,
        d: near - far + tarp.over,
      },
    ),
    block(
      "bar-tarp-front",
      "tarpGreen",
      {
        x: tarpFront + tarp.top / 2,
        y: (surface + tarp.top + FESTIVAL_FLOOR + tarp.hem) / 2,
        z: (near + far - tarp.over) / 2,
      },
      { w: tarp.top, h: surface + tarp.top - FESTIVAL_FLOOR - tarp.hem, d: near - far + tarp.over },
    ),
    // the glass washer beside the tap counter
    block(
      "bar-glass-washer",
      "stainless",
      {
        x: counterX,
        y: FESTIVAL_FLOOR + glassWasher.h / 2,
        z: counterZ + tapCounter.w / 2 + glassWasher.gap + glassWasher.d / 2,
      },
      glassWasher,
    ),
    block(
      "bar-glass-washer-door",
      "charcoal",
      {
        x: counterX + glassWasher.w / 2 + glassWasher.door / 2,
        y: FESTIVAL_FLOOR + glassWasher.h / 2,
        z: counterZ + tapCounter.w / 2 + glassWasher.gap + glassWasher.d / 2,
      },
      { w: glassWasher.door, h: glassWasher.h - 2 * glassWasher.frame, d: glassWasher.d - 2 * glassWasher.frame },
    ),
    ...Array.from({ length: fridge.count }, (_, i): BoxPart[] => {
      const z = near - fridge.from - i * fridge.every;
      const x = wall + fridge.d / 2;
      return [
        block(`bar-fridge-${i + 1}`, "charcoal", { x, y: FESTIVAL_FLOOR + fridge.h / 2, z }, fridge),
        block(
          `bar-fridge-${i + 1}-door`,
          "fridgeGlass",
          { x: x + fridge.d / 2 + fridge.door / 2, y: FESTIVAL_FLOOR + fridge.h / 2, z },
          { w: fridge.door, h: fridge.h - fridge.door * 2, d: fridge.w - fridge.door * 2 },
        ),
      ];
    }).flat(),
    ...Array.from({ length: crate.stacks * crate.stack }, (_, i): BoxPart => {
      const stack = Math.floor(i / crate.stack);
      const level = i % crate.stack;
      return block(
        `bar-crate-${stack + 1}-${level + 1}`,
        crateColors[stack % crateColors.length],
        {
          x: wall + crate.out,
          y: FESTIVAL_FLOOR + (level + 1 / 2) * crate.h,
          z: near - crate.from - stack * crate.every,
        },
        crate,
      );
    }),
    block(
      "bar-tap-counter",
      "beechWood",
      { x: counterX, y: FESTIVAL_FLOOR + tapCounter.h / 2, z: counterZ },
      {
        w: tapCounter.d,
        h: tapCounter.h,
        d: tapCounter.w,
      },
    ),
    ...Array.from({ length: tap.count }, (_, i): BoxPart[] => {
      const z = counterZ + (i - (tap.count - 1) / 2) * tap.every;
      const x = counterX;
      const head = tapTop + tap.h;
      return [
        post(`bar-tap-${i + 1}-post`, "chrome", { x, z }, tapTop, head, tap.post),
        {
          kind: "cylinder",
          name: `bar-tap-${i + 1}-head`,
          material: "chrome",
          radius: tap.post,
          length: tap.head,
          position: { x, y: head, z },
        },
        ...[-1, 0, 1].flatMap((s): BoxPart[] => [
          post(
            `bar-tap-${i + 1}-spout-${s + 2}`,
            "chrome",
            { x: x + tap.post, z: z + s * tap.apart },
            head - tap.handleH / 2,
            head,
            tap.spout,
          ),
          post(
            `bar-tap-${i + 1}-handle-${s + 2}`,
            "black",
            { x, z: z + s * tap.apart },
            head,
            head + tap.handleH,
            tap.handle,
          ),
        ]),
        block(
          `bar-tap-${i + 1}-tray`,
          "stainless",
          { x: x + tap.post, y: tapTop + tap.tray / 2, z },
          {
            w: tap.trayW,
            h: tap.tray,
            d: tap.head,
          },
        ),
      ];
    }).flat(),
    ...Array.from({ length: keg.count }, (_, i) =>
      post(
        `bar-keg-${i + 1}`,
        "stainless",
        { x: wall + keg.out, z: near - keg.from - i * keg.every },
        FESTIVAL_FLOOR,
        FESTIVAL_FLOOR + keg.h,
        keg.r,
      ),
    ),
  ];
}

/**
 * The bar beyond the drinks bar's tables, built in with wooden boards against
 * the side wall: its two ends and its front with the entrance in the middle,
 * a counter inside along the wall.
 *
 * @returns its parts
 */
function woodenBar(): BoxPart[] {
  const { depth, lounge } = LAYOUT.bar;
  const { length, h, board, door, counter } = lounge;
  const near = BAR.far;
  const far = near - length;
  const wall = TENT.side;
  const front = wall + depth;
  const y = FESTIVAL_FLOOR + h / 2;
  const boards = (name: string, middle: Vec3, size: Size): BoxPart => ({
    ...block(`bar-lounge-${name}`, "tableWood", middle, size),
    grain: "y",
  });
  const side = (length - door) / 2;
  return [
    boards("end-near", { x: (wall + front) / 2, y, z: near - board / 2 }, { w: depth, h, d: board }),
    boards("end-far", { x: (wall + front) / 2, y, z: far + board / 2 }, { w: depth, h, d: board }),
    boards("front-1", { x: front - board / 2, y, z: near - side / 2 }, { w: board, h, d: side }),
    boards("front-2", { x: front - board / 2, y, z: far + side / 2 }, { w: board, h, d: side }),
    block(
      "bar-lounge-counter",
      "beechWood",
      { x: wall + counter.out + counter.d / 2, y: FESTIVAL_FLOOR + counter.h / 2, z: (near + far) / 2 },
      { w: counter.d, h: counter.h, d: counter.w },
    ),
  ];
}

/**
 * The stage at the far end: the deck, stairs at its front, two speakers and
 * a microphone stand.
 *
 * @returns its parts
 */
function stage(): BoxPart[] {
  const { fromEnd, toEnd, fromSide, toSide, h, step, speaker, mic } = LAYOUT.stage;
  const front = TENT.end - fromEnd;
  const back = TENT.end - toEnd;
  const left = TENT.side + fromSide;
  const right = TENT.side + toSide;
  const deck = FESTIVAL_FLOOR + h;
  const middle = (left + right) / 2;
  return [
    block(
      "stage-deck",
      "charcoal",
      { x: middle, y: FESTIVAL_FLOOR + h / 2, z: (front + back) / 2 },
      {
        w: right - left,
        h,
        d: front - back,
      },
    ),
    ...Array.from({ length: step.count }, (_, i): BoxPart => {
      const height = (i + 1) * step.h;
      const out = (step.count - i) * step.d;
      return block(
        `stage-step-${i + 1}`,
        "black",
        { x: middle + step.x, y: FESTIVAL_FLOOR + height / 2, z: front + out / 2 },
        {
          w: step.w,
          h: height,
          d: out,
        },
      );
    }),
    ...[left + speaker.in, right - speaker.in].map((x, i) =>
      block(`stage-speaker-${i + 1}`, "black", { x, y: deck + speaker.h / 2, z: front - speaker.back }, speaker),
    ),
    post("stage-mic-stand", "chrome", { x: middle, z: front - mic.back }, deck, deck + mic.h, mic.r),
    ellipsoid("stage-mic", "black", { x: middle, y: deck + mic.h, z: front - mic.back }, mic.ball, 2 * mic.ball),
  ];
}

/**
 * Where the beer table sets for the guests stand: turned along the tent,
 * joined end to end into long rows side by side, a wide aisle crossing the
 * hall a little past the middle, clear of the bar, the counter and the stage.
 *
 * @returns the sets' places, alternately with and without mugs
 */
function hallSpots(): { withMugs: Placement[]; plain: Placement[] } {
  const { queue, barGap, wallGap, across, first, aisle, stageGap } = LAYOUT.sets;
  const { table, bench } = BEER_SET;
  const half = bench.apart + bench.d / 2;
  const turn = Math.PI / 2;
  const right = TENT.side + TENT.w - wallGap;
  const start = -table.d / 2 - queue - table.w / 2;
  const stageFront = TENT.end - LAYOUT.stage.fromEnd + stageGap;
  const rowZ: number[] = [];
  for (let z = start; z - table.w / 2 >= stageFront; z -= table.w) {
    rowZ.push(rowZ.length === first ? z - aisle : z);
    if (rowZ.length === first + 1) z -= aisle;
  }
  const spots = { withMugs: [] as Placement[], plain: [] as Placement[] };
  for (let i = 0, x = BAR.front + barGap + half; x + half <= right; i++, x += across) {
    rowZ.forEach((z, j) => ((i + j) % 2 === 0 ? spots.withMugs : spots.plain).push({ x, y: 0, z, turn }));
  }
  return spots;
}

/**
 * The green cloth threaded along both rafters of every binder, sagging
 * between the points it is tied up at.
 *
 * @returns its parts
 */
function drapes(): BoxPart[] {
  const { width, band, drop, swag, steps } = DRAPE;
  const { binder } = TENT;
  const mid = TENT_MIDDLE.x;
  const count = Math.round(TENT.d / binder.step) + 1;
  return Array.from({ length: count }, (_, k) => TENT.end - k * binder.step).flatMap((z, k) =>
    [TENT.side + binder.w, TENT.side + TENT.w - binder.w].map((wall): BoxPart => {
      const along = Math.abs(mid - wall);
      const n = Math.round(along / swag) * steps;
      const at = (t: number): number => wall + (mid - wall) * t;
      const roof = (x: number): number => FESTIVAL_FLOOR + roofHeight(x);
      const top = Array.from({ length: n + 1 }, (_, i) => ({ x: at(i / n), y: roof(at(i / n)) }));
      const bottom = Array.from({ length: n + 1 }, (_, i) => {
        const t = 1 - i / n;
        const sag = Math.sin(Math.PI * (((t * along) / swag) % 1));
        return { x: at(t), y: roof(at(t)) - binder.w - band - drop * sag };
      });
      return {
        kind: "section",
        name: `drape-${k}-${wall < mid ? "left" : "right"}`,
        material: "drapeGreen",
        thickness: width,
        outline: wall < mid ? [...top, ...bottom] : [...top, ...bottom].reverse(),
        position: { x: 0, y: 0, z },
      };
    }),
  );
}

/**
 * The two folding LED lamps along the ridge: each a body
 * hanging on its cord with four panels folded out round it, slanting down
 * to light every way.
 *
 * @returns their parts
 */
function lamps(): BoxPart[] {
  const { count, hang, body, panel } = LAMP;
  const { binder } = TENT;
  const x = TENT_MIDDLE.x;
  const ridge = FESTIVAL_FLOOR + TENT.ridge - binder.w;
  const top = ridge - hang;
  const low = top - body.h;
  const c = Math.cos(panel.slant);
  const s = Math.sin(panel.slant);
  // a panel: from the body's lower edge outwards and down, `panel.t` thick
  const outline = (out: number): { a: number; y: number }[] => [
    { a: out * body.r, y: low + panel.up },
    { a: out * (body.r + panel.l * c), y: low + panel.up - panel.l * s },
    { a: out * (body.r + panel.l * c + panel.t * s), y: low + panel.up - panel.l * s + panel.t * c },
    { a: out * (body.r + panel.t * s), y: low + panel.up + panel.t * c },
  ];
  const zs = Array.from({ length: count }, (_, i) => TENT.end - ((i + 1) * TENT.d) / (count + 1));
  return zs.flatMap((z, i): BoxPart[] => {
    const name = `lamp-${i + 1}`;
    const flip = <T>(points: T[], out: number): T[] => (out > 0 ? points : [...points].reverse());
    return [
      post(`${name}-cord`, "black", { x, z }, top, ridge, panel.cord),
      post(`${name}-body`, "black", { x, z }, low, top, body.r),
      // two panels folded out across (x), two along (z)
      ...[-1, 1].flatMap((out): BoxPart[] => [
        {
          kind: "section",
          name: `${name}-panel-${out < 0 ? "left" : "right"}`,
          material: "ledPanel",
          thickness: panel.w,
          outline: flip(outline(out), out).map((p) => ({ x: x + p.a, y: p.y })),
          position: { x: 0, y: 0, z },
        },
        {
          kind: "profile",
          name: `${name}-panel-${out < 0 ? "back" : "front"}`,
          material: "ledPanel",
          thickness: panel.w,
          outline: flip(outline(out), -out).map((p) => ({ z: z + p.a, y: p.y })),
          position: { x, y: 0, z: 0 },
        },
      ]),
    ];
  });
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

/** Every part of the festival tent scene that stands only once. */
export const FESTIVAL_PARTS: readonly BoxPart[] = [
  ...boxTable(),
  ...NEAR_PARTS,
  ...tentCanvas(),
  ...tentFrame(),
  ...tentWindows(),
  ...foodCounter(),
  ...counterBenches(),
  ...returnTable(),
  ...kitchen(),
  ...dishTrailer(),
  ...drinksBar(),
  ...woodenBar(),
  ...stage(),
  ...drapes(),
  ...cablesAndSigns(),
  ...lamps(),
];

/** Parts set up many times alike (the 3D view draws each once and repeats it). */
export interface FestivalRepeat {
  /** What it is. */
  name: string;
  /** Its parts, round the origin. */
  parts: readonly BoxPart[];
  /** Where each copy stands (added to its parts' positions, turned first). */
  at: readonly Placement[];
}

/**
 * Where the two registers for the waiters stand on the tables closing off the
 * bar: side by side, close together towards the tent's wall (the hall's side
 * stays free), facing the counter's side, where the waiters come from.
 *
 * @returns their places
 */
function waiterRegisters(): Placement[] {
  const { edge, gap } = LAYOUT.bar.waiters;
  const b = modelBounds(REGISTER_PARTS);
  const width = b.max.x - b.min.x;
  const start = BAR.front - BAR_ENDS.length * BEER_SET.table.w + edge - b.min.x;
  const z = BAR_ENDS[0].z;
  return [
    { x: start, y: 0, z },
    { x: start + width + gap, y: 0, z },
  ];
}

/**
 * In the festival tent the register's power cable runs from the box over the
 * table's back edge down to a power strip on the bench under it (instead of
 * lying beside the box with its plug): the cable, the plug in the strip, the
 * strip and its own cord away along the floor.
 */
export const FESTIVAL_POWER_PARTS: readonly BoxPart[] = (() => {
  const cable = BOX_PARTS.find((p) => p.name === "power-cable");
  if (cable?.kind !== "tube") throw new Error("the register's power cable is missing");
  const { strip, plug, route, cord } = POWER;
  const seat = FESTIVAL_FLOOR + BEER_SET.bench.h;
  const stripTop = seat + strip.h;
  const plugTop = stripTop + plug.h;
  const edge = BEER_SET.table.d / 2;
  return [
    {
      kind: "tube",
      name: "power-festival-cable",
      material: cable.material,
      radius: cable.radius,
      // out of the box, over the table to its back edge, down behind it and in under it to the plug
      points: [
        ...cable.points.slice(0, 2),
        { x: route.x, y: route.over, z: edge + route.past },
        { x: route.x, y: route.over - route.drop, z: edge + 2 * route.past },
        { x: route.x, y: plugTop + route.drop, z: plug.z + route.past },
        { x: plug.x, y: plugTop, z: plug.z },
      ],
      position: cable.position,
    },
    block("power-strip", "sumupWhite", { x: strip.x, y: seat + strip.h / 2, z: plug.z }, strip),
    block("power-strip-plug", "black", { x: plug.x, y: stripTop + plug.h / 2, z: plug.z }, plug),
    {
      kind: "tube",
      name: "power-strip-cord",
      material: cable.material,
      radius: cable.radius,
      points: [
        { x: strip.x + strip.w / 2, y: seat + strip.h / 2, z: plug.z },
        { x: strip.x + strip.w / 2 + cord.out, y: seat - cord.out, z: plug.z },
        { x: strip.x + strip.w / 2 + 2 * cord.out, y: FESTIVAL_FLOOR + cable.radius, z: plug.z + cord.out },
        { x: strip.x + strip.w / 2 + cord.away, y: FESTIVAL_FLOOR + cable.radius, z: plug.z + cord.away },
      ],
      position: ORIGIN,
    },
  ];
})();

/** The beer table sets, the bar's tables and the other registers. */
export const FESTIVAL_REPEATS: readonly FestivalRepeat[] = (() => {
  const spots = hallSpots();
  const quarter = Math.PI / 2;
  return [
    { name: "beer-set-mugs", parts: beerSet(true), at: spots.withMugs },
    { name: "beer-set", parts: beerSet(false), at: spots.plain },
    {
      name: "bar-table",
      parts: beerTable("bar-table", { x: 0, z: 0 }),
      at: Array.from({ length: BAR.tables }, (_, i) => ({
        x: BAR.front - BEER_SET.table.d / 2,
        y: 0,
        z: BAR.near - (i + 1 / 2) * BEER_SET.table.w,
        turn: quarter,
      })),
    },
    { name: "white-table", parts: beerTable("white-table", { x: 0, z: 0 }, "tableWhite"), at: whiteTables() },
    {
      name: "register",
      parts: REGISTER_PARTS,
      at: [{ x: BEER_SET.table.w, y: LAYOUT.counter.tarp.top, z: 0 }, ...waiterRegisters()],
    },
  ];
})();
