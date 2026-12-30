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

import {
  BOX_PARTS,
  KITCHEN_PRINTER_PARTS,
  MAINS,
  modelBounds,
  partBounds,
  powerStrip,
  rectangle,
  roundedRectangle,
  type Bounds,
  type BoxMaterial,
  type BoxPart,
  type Vec3,
} from "./box-model";
import type { ArmPose } from "./person-model";
import {
  GRAVEL_BAYS,
  LAMPS,
  LANE,
  CROSSING_PAVING,
  GUIDE_STRIPS,
  laneEdgeAt,
  lineAt,
  PARK_WALK,
  PAVED_CORNER,
  PETROL_LINES,
  PETROL_YARD,
  PLANT_BED,
  ribbon,
  STAGE_GRAVEL,
  STREET_LINES,
  STREET_WIDTH,
  streetAt,
  WAY_CORNER,
} from "./festival-survey";
import { homeGround, homeRiseAt, homeStairs, HOME_STAIRS } from "./festival-home-ground";
import { bar, beam } from "./festival-shapes";
import type { SmoothShape } from "./smooth-mesh";

/** Height of a beer table (76 cm): its top is the box's floor, so the tent floor lies this far below. */
export const TABLE_HEIGHT = 76;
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
 * top one board `top` thick) and two benches
 * (`bench`: 180 × 25 cm, the seat `h` (46 cm) above the floor, `apart` from
 * the table's middle). Their tops are `joint` shorter than they stand apart
 * when joined end to end, so a joint shows where one ends and the next begins.
 * Each stands on two folding frames of square steel
 * (`frame`, `bar` thick), `inset` from its ends: two legs (`edge` in from the
 * long sides) and a foot along the floor, and under the top two rails (the
 * lower one `brace` below the upper one) with two diagonals crossing between
 * them.
 */
export const BEER_SET = {
  joint: 0.4,
  table: { w: 180, d: 60, top: 3, frame: { inset: 25, edge: 4, bar: 2.5, brace: 14 } },
  bench: {
    w: 180,
    d: 25,
    h: 46,
    top: 3,
    apart: 55,
    frame: { inset: 15, edge: 2.5, bar: 2, brace: 8 },
  },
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
 * sides, the ridge 6.40 m high inside, a binder every 5 m; here 40 m long).
 * Its end wall behind the kitchen lies at `end` (z), so that the second
 * binder's posts are flush with the food counter's front, and the long side
 * wall with the drinks bar at `side` (x). The binders' profile is 202 × 122 mm (`binder.w` across,
 * `binder.d` along); purlins (`purlin` thick) run along the eaves and the
 * ridge, three gable posts stand at each end, steel wind bracing (`bracing`
 * thick) crosses the roof's end fields; the second and the last but one
 * field of both side walls are open as entrances, their canvas drawn aside and
 * gathered at both edges (`gathered`: round at its `foot`, tied in to its
 * `waist` at `tie`, full at the `top`), every other field of the right one (towards the car park) has an arched window
 * (`window`: `w` wide, `h` high to the arch's top,
 * from `sill` above the floor, a cross of `bar` thick bars).
 */
const TENT = {
  w: 2000,
  d: 4000,
  wall: 300,
  ridge: 640,
  // the second binder's posts flush with the food counter's front (its customer side)
  end: BINDER.step - BEER_SET.table.d / 2 + BINDER.d / 2,
  side: -654.6,
  canvas: 1,
  // where two fields' roof canvases meet, at every binder, a grey rail over both slopes (as in the aerial
  // photos): `w` along the tent, `h` proud of the canvas
  roofSeam: { w: 10, h: 2 },
  floor: 2,
  // the gravel this far below the boards (what stands on it sinks in a little)
  sink: 0.5,
  // the wooden floor lies on the gravel and reaches `lift` over the tent's floor level; it leaves `footGap`
  // free round the plate of each post's foot (the feet stand on their concrete pads, the floor over those).
  // It is laid of elements (as in the photo), each `element` long: single slats (`slat`: `w` wide, `t` thick,
  // a `gap` of air between two) all along it, lying on `bearers` across (`count` to an element, spread evenly,
  // the outer ones `in` from its ends, each `w` wide, lying on the gravel and as thick as the slats on them:
  // the floor's `lift` is two such boards over the gravel); a `joint` between two elements
  // end to end. The elements are never cut: none lies in the strips the feet stand in, along the walls; there
  // one plank lies from each foot to the next, as wide as the strip. The elements lie `apart` from the planks,
  // and so do those turned a quarter from the others. Behind the counter, `crossAfter` elements from the far
  // side wall (the chicken grill's), room is left for one plank across, which lies there (in three boards end to end: a short one under the
  // counter's table, the rest in two)
  boards: {
    lift: 3.5,
    footGap: 2,
    element: 500,
    joint: 1,
    apart: 2,
    crossAfter: 2,
    slat: { w: 12, gap: 3, t: 2 },
    bearers: { count: 7, w: 8, in: 10 },
  },
  binder: BINDER,
  purlin: 10,
  // purlins on each roof slope between the eaves' and the ridge's, thinner
  slopePurlins: 3,
  slopePurlin: 6,
  gablePosts: 3,
  // under every post a galvanised steel foot (as in the photos): a base plate `w` across × `d` along the tent, `t` thick, with holes for
  // the ground nails along its two long edges (`hole`: `r` round, drawn with `steps` points, `in` from the
  // edges, `count` along each edge), a `nail`'s big hexagon head on each (`r` to its corners, `h` high); in its middle an upright
  // `lug` (`w` wide along the binder, `h` high, `t` thick) with two eyes in a line at the ends of its top (`eye`:
  // `r` round, `l` long each). The post ends in a steel `shoe` (`w` × `d`, `h` high, `gap` over the eyes) with a
  // tongue down between the two eyes; a `pin` through the eyes and the tongue holds it (`r` round, `over` the
  // eyes at both ends, a `head` on one: `r` round, `l` long): the binder is tilted up round it. Under each foot a
  // square concrete `pad` set into the ground (`s` square, drawn `h` thick as only its top shows, that `proud` of
  // the gravel: no street, gravel or grass shows there)
  foot: {
    w: 40,
    d: 48,
    t: 1.5,
    pad: { s: 100, h: 2, proud: 0.3 },
    hole: { r: 1.6, steps: 12, in: 5, count: 3 },
    nail: { r: 3.4, h: 2 },
    // (a round hole through the lug's middle, in every foot: `bore`, `r` round, drawn with `steps` points - a wind
    // brace's eye bolt goes through it where one is fastened, see `brace`)
    lug: { w: 11, h: 11, t: 2.5, bore: { r: 1.15, steps: 16 } },
    eye: { r: 2.2, l: 3 },
    shoe: { w: 15, d: 9, h: 3, gap: 1.5 },
    pin: { r: 0.9, over: 2, head: { r: 1.6, l: 0.8 } },
  },
  // along each side wall's top a round steel pipe for the tarps (`rail`: `r` round, its middle `below`
  // the eaves, `out` beyond the posts' outer faces, held at every post by a `bracket` `t` thick and `h` high);
  // a little over it the square purlin at the eaves, its middle `eaveOut` further out than the pipe's
  rail: { r: 2.4, below: 14, out: 1, bracket: { t: 1, h: 6 } },
  eaveOut: 2,
  // the side walls' tarps hang from that pipe (as in the photo), two halves to a field: plain white outside,
  // inside with faint `stripe`s (`count` to a half, `proud` of the white), their top a `gap` under the pipe, on `ring`s (`count`
  // to a half, of `wire` this thick, each through an eyelet `in` below the tarp's top and `over` the pipe, drawn
  // with `steps` points), a dark `patch` round each eyelet (`s` square, `proud` of the tarp); the two halves
  // are closed in the field's middle (`closure`, as in the photo): outside the one's edge laps `overlap`
  // over the other's (`proud` of its stripes), nothing else to see there; the fasteners are inside, beside the
  // inner tarp's edge (a dark green `edge` band along it): `every` so far, from `up` above the floor to
  // `below` the top, a rectangular metal `staple` of the outer tarp (`w` wide, standing `out`, of wire `r`
  // thick) comes in through an `eyelet` of the inner one (a metal plate `w` x `h`, `t` thick), a `tab` of
  // the inner one (`w` wide, `t` thick, `l` long, sewn on `above` the staple) put through it from above
  sideTarp: {
    stripe: { count: 11, proud: 0.3 },
    gap: 1.5,
    ring: { count: 11, wire: 0.3, in: 2, over: 0.3, steps: 12 },
    patch: { s: 5, proud: 0.4 },
    closure: {
      overlap: 8,
      edge: 2,
      proud: 0.3,
      up: 15,
      below: 12,
      every: 28,
      staple: { w: 2.4, out: 2.2, r: 0.3 },
      eyelet: { w: 4.5, h: 3, t: 0.2 },
      tab: { w: 1.6, t: 0.3, l: 8, above: 5 },
    },
  },
  bracing: 0.8,
  // each of those steel rods is hooked into an eye bolt at both ends (`brace`): the `eye` a ring (`r` to its
  // wire's middle, of `wire` this thick, drawn with `steps` points) on a `neck` before the profile, its threaded
  // `bolt` (thick: `r` round) through a hole in the steel and `over` its back, held there by a big hexagon `nut`
  // (`r` to its corners, `h` high); the rod's `hook` round the ring's far side, its end `back` along the rod (the
  // bend drawn with `steps` points). In the side walls the rods run in the posts' middle: the lower eye bolt
  // through a hole in the middle of the foot's upright lug (see `foot`), the upper one through the post under
  // the eaves; under the roof through the rafters, `in` over their undersides, `eave` from the wall and `ridge`
  // from the tent's middle
  brace: {
    eye: { r: 3, wire: 0.6, neck: 1, steps: 16 },
    bolt: { r: 1, over: 1.5 },
    nut: { r: 1.9, h: 1.4 },
    hook: { back: 5, steps: 6 },
    in: 4,
    eave: 40,
    ridge: 15,
  },
  gathered: { foot: 16, waist: 9, tie: 110, top: 18 },
  // two in each panel, their middles `apart` either side of its middle
  window: { w: 120, h: 160, sill: 80, bar: 3, depth: 3, arcSteps: 12, apart: 125 },
};
/** The tent's fields: the stretches between two binders. */
const FIELDS = Math.round(TENT.d / TENT.binder.step);
/** The fields whose side panels are rolled up as entrances: the second and the last but one. */
const OPEN_FIELDS = [1, FIELDS - 2];

/** How far outside the posts' outer faces the side walls' pipes run, and their tarps hang (see `TENT.rail`). */
const RAIL_OUT = TENT.rail.out + TENT.rail.r;
/** How high over the floor the middle of the side walls' pipes is. */
const RAIL_HEIGHT = TENT.wall - TENT.rail.below;
/** How high the side walls' tarps reach: a little under their pipe. */
const SIDE_TARP_TOP = RAIL_HEIGHT - TENT.rail.r - TENT.sideTarp.gap;

/** The middle of the tent's floor. */
const TENT_MIDDLE = { x: TENT.side + TENT.w / 2, z: TENT.end - TENT.d / 2 };

/** How far the camera may move from the view's middle: far enough to see most of the map from above. */
export const FESTIVAL_CAMERA_REACH = 7000;

/** How far the camera stays off the ground, the map's edges and the dish trailer. */
const CAMERA_CLEARANCE = 40;

/**
 * Where the camera starts in the tent: high in the middle by the counter's end
 * (`back` from it, `high` above the floor), looking down the hall at its
 * middle (`look` above the floor), the stage at the far end in the picture.
 */
const START_VIEW = { back: 250, high: 400, look: 100 };

/** The tent's start view: the camera `from` where, looking `at` what. */
export const FESTIVAL_START_VIEW: { from: Vec3; at: Vec3 } = {
  from: { x: TENT_MIDDLE.x, y: FESTIVAL_FLOOR + START_VIEW.high, z: TENT.end - START_VIEW.back },
  at: { x: TENT_MIDDLE.x, y: FESTIVAL_FLOOR + START_VIEW.look, z: TENT_MIDDLE.z },
};

/** How far before the food counter's middle someone starts who walks through the tent. */
const WALK_START_BEFORE = 200;

/**
 * Where someone starts who walks through the tent on foot: on the floor in
 * the middle of the hall before the food counter, facing the stage (-z).
 */
export const FESTIVAL_WALK_START: Vec3 = { x: TENT_MIDDLE.x, y: FESTIVAL_FLOOR, z: -WALK_START_BEFORE };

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
  const back = TENT.end - fromEnd + CAMERA_CLEARANCE;
  if (p.x >= side || p.z <= front || p.z >= back || p.y >= FESTIVAL_FLOOR + lift + h + CAMERA_CLEARANCE) return p;
  return side - p.x < p.z - front ? { ...p, x: side } : { ...p, z: front };
}

/** The food's tables at the counter, joined to the box's table. */
const FOOD_TABLES = 4;

/** How long the dish trailer's body is (cm). */
const DISH_TRAILER_LENGTH = 330;

/** How many of the tent's fields the stage reaches into the hall from the back end wall. */
const STAGE_FIELDS = 1.5;

/**
 * How far the stage's back stays before the back end wall's gable posts (cm),
 * which stand a binder's depth further in than the binder's posts: room for
 * the railing clamped outside its edge, a little gap left.
 */
const STAGE_BACK_GAP = 8;

/**
 * Where things stand in the tent, after the sketch (cm):
 * - `counter`: the food counter, beer tables joined in a row from the box's
 *   table to the side wall opposite the bar, under a green tarp (`tarp`:
 *   `over` past the tables, `top` thick, hanging down the front to `hem` above
 *   the floor and `back` down over their back edge); on the table right of the box a second register, the last
 *   `chickenTables` serve half chickens (right at the side wall, `wallGap` from it, a small aisle before them, under a tarp of
 *   their own), the others sausages and fries
 *   (`food`: `count` dishes per table, `every` apart, `z` from its middle, on the `tables` tables at which
 *   someone serves: those `after` so many from the box, not right beside the registers);
 *   behind it `white` tables (beer tables with a white board laid on) as an
 *   E;
 * - `kitchen`: behind the counter: a chicken grill along the right side wall,
 *   `fromWall` from it, in front of its first window (`chicken`, as in the
 *   photo: a tall stainless cabinet on castors, its opening towards the
 *   kitchen above a `base`, a plain `side` at the one end and the `control`
 *   column at the other with a gas `knob` for each spit; in the opening
 *   `spits` spits `every` apart, by turns `stagger` to the front and to the back of its middle, `perSpit` chickens on each (`bird`: body,
 *   legs and wings), foil
 *   at its back, a drip `tray` under the lowest; on it the `hood`: a `rim`
 *   reaching `over` it, the roof sloping up by `roof` to its `flat` top; no
 *   on its top the `flue` pipe out through the canvas of the side wall); beside it along
 *   the wall two big gas bottles (`gas`: `h` high, `r` round, `apart`, on a
 *   `foot` ring, rounding in towards the top (`dome`), their valves under a
 *   collar, joined by hoses at a changeover valve `rise` above
 *   them, one hose from it to the grill's back); in the second row a grill
 *   (`grill`: `bars` bars in its grate, `sausages` on them) and a fryer
 *   (`fryer`: its oil, two baskets with handles); against the end wall two
 *   fridges for the food (`fridge`, from `x` on, `gap` apart), and behind
 *   the registers beside the end wall's post a double sink (`basin`: a
 *   stainless cabinet `long` along the tent, `deep` and `h` high, two
 *   `bowl`s `apart` in its top, one swivel `tap` between them reaching either,
 *   a wooden `wall` behind it, `gap` from the post, with a `soap` dispenser
 *   over each bowl on it; following on towards the counter a `single` sink
 *   with one bowl, `long` and only `h` high, its own tap, the wall on behind
 *   it with the paper `towels` on it);
 * - `trailer`: the dish trailer along the bar's side wall, its end towards
 *   the hall at the first binder's posts (`fromSide`, `fromEnd` from the walls, its
 *   body `lift` above the floor on two `wheel`s each side, set back under
 *   it, a frame of `rod` thick rods under black tarp `wall` thick, open on
 *   the kitchen's side, its board there folded down (`flap`), with
 *   `washer.count` dishwashers at that edge (front loaders: a dark blue
 *   control strip with buttons, the door folding down, the `open` one's rack
 *   of plates showing) and a work `table` between them, the drawbar with its
 *   `coupling` and the `jockey` wheel towards the tent's end wall);
 * - `returns`: the table where the dishes are given back, and the waste bin;
 * - `bar`: the drinks bar along the side wall, `depth` deep: from the posts of
 *   the `fromBinder`th binder (5 m from the counter, like the beer sets) two
 *   tables across with the waiters' registers on them closing it off towards
 *   the counter, then beer tables joined in a row at its front, `fields`
 *   fields long; behind it fridges of drinks, and towards the
 *   stage, close to the fridges, a tap counter (`tapCounter`, `gap` behind the
 *   tables, its middle `from` the bar's near end) with the beer taps on it,
 *   the `glassWasher` beyond it by the wooden bar's wall (behind the table
 *   where the glasses come back), crates of glasses stacked against the wall
 *   behind it (`crate`); beyond the bar's tables a bar
 *   built in with wooden boards, open towards the stage (`lounge`: `fields` fields long, "BAR" on a
 *   wooden `sign` over the entrance, `h` high, an
 *   entrance `door` wide in its front, a counter inside); the bar's tables
 *   under a green tarp like the counter's, `drinks` ready on them; the waiters' registers close
 *   together in the middle of the closing table by the wall (`waiters`: `gap`
 *   apart);
 * - `stage`: at the far end, from `fromEnd` to `toEnd` (from the end wall)
 *   and from `fromSide` to `toSide` (from the side wall), one and a half fields deep, `h`
 *   high, with a stair at each side, two speaker stacks, two wedge monitors, the conductor's music stand, the
 *   orchestra's chairs round the conductor's podium (`orchestra`), a flower
 *   bed at each side of its front edge (`flowers`), a drum kit at the back
 *   (`drums`) and a little linden
 *   tree at each corner (`linden`);
 * - `sets`: the beer table sets for the guests, turned along the tent, in
 *   `rows` rows side by side close together, from `barGap` beside the bar
 *   (a wide aisle without sets) to `wallGap` from the far side wall; each row
 *   begins at the posts of the `fromBinder`th binder (5 m from the counter)
 *   and has `pairs` pairs of sets joined end to end, alike aisles across the
 *   hall between them, the last pair up to the posts of the `toBinder`th
 *   binder (the last one before the stage).
 */
const LAYOUT = {
  counter: {
    tarp: { over: 2, top: 0.3, hem: 5, back: 10 },
    // the box's table `shift` from the box: the food's tables joined to it end at the far side of the end wall's
    // gable post right of the tent's middle; the second register stands on it too, on the box's other side
    shift: TENT_MIDDLE.x + BINDER.step + BINDER.w / 2 - (FOOD_TABLES + 1 / 2) * BEER_SET.table.w,
    chickenTables: 2,
    // the chicken's tables right at the side wall, `wallGap` from it (clear of the binder's post there); the
    // food's tables end at the end wall's gable post before them, a gap between
    wallGap: 25,
    // the white tables behind it as an E: its last arm (turned across) at `x` by the chicken grill, its arms'
    // middles at `z`, its closed side towards the counter; the grill and the fryer in its bays, `gap` behind it;
    // more white tables: `sink` of them one after the other right behind the sink's wall (`gap` from it and from
    // the foot of the end wall's gable post), and one alone behind the chicken's tables, turned across as the E's arms (as far back)
    white: { x: 650, z: 190, gap: 10, cover: 1.6, sink: 2 },
    // the food warmer on the white table by the chicken grill: a stainless tray (`l` long, `d` deep, `base`
    // thick), a hood (`hood` thick) on two end plates (`side` thick) `h` over it, heat lamps under the hood
    // (`lamp`: two strips `w` × `h`, `apart`), and `plates` plates of chicken `every` apart under it
    warmer: { l: 110, d: 46, base: 2, h: 38, side: 2, hood: 6, lamp: { w: 5, h: 1, apart: 18 }, plates: 3, every: 32 },
    // the dishes ready on the counter: `count` of them `every` apart before each of those serving, `z` from the
    // table's middle
    food: {
      z: -8,
      after: 1,
      tables: 2,
      count: 2,
      every: 40,
      plate: { r: 12, h: 1.5 },
      chicken: { r: 7, h: 6 },
      sausage: { r: 1.6, length: 15, off: 3 },
      fries: { r: 5, h: 4 },
      tray: { w: 14, h: 4, d: 10 },
    },
  },
  kitchen: {
    chicken: {
      w: 130,
      d: 70,
      h: 208,
      base: 55,
      wall: 3,
      fromWall: 20,
      spits: 7,
      every: 19,
      stagger: 9,
      rod: 0.6,
      perSpit: 6,
      bird: { r: 7, length: 14, leg: { r: 2, length: 7, out: 2, apart: 2.5, up: 0.5 }, wing: { r: 1.8, length: 6 } },
      castor: { r: 4, w: 3, inset: 8 },
      side: 10,
      control: 18,
      knob: { r: 2.2, d: 2.5 },
      tray: { h: 3, inset: 4 },
      hood: { over: 5, rim: 6, roof: 14, flat: 30 },
      // the flue pipe from the hood's top: `r` round, up by `rise`, round an elbow (`bend`) out through the
      // side wall's canvas and `out` beyond it, a `collar` round its foot
      flue: { r: 7, rise: 54, bend: 10, out: 25, collar: { r: 8.5, h: 5 } },
    },
    gas: {
      r: 16,
      h: 130,
      foot: { r: 13, h: 4, flare: 7 },
      dome: { r: 12, from: 8, to: 2 },
      collar: { r: 9, h: 14, t: 1 },
      valve: { r: 1.5, h: 6 },
      from: 70,
      apart: 40,
      fromWall: 10,
      hose: 0.6,
      rise: 12,
      changeover: { w: 10, h: 6, d: 4 },
      run: 40,
      into: 15,
    },
    // the grill; its `turned` sausage drawn apart (the cook turns it over now and then), grill `marks` under it
    grill: {
      w: 150,
      d: 70,
      h: 85,
      bars: 8,
      bar: 1,
      sausages: 8,
      turned: 3,
      marks: { count: 2, t: 0.6, apart: 5, across: 0.8 },
    },
    fryer: {
      w: 60,
      d: 70,
      h: 90,
      rim: 5,
      oil: 1,
      basketApart: 15,
      basket: { w: 22, h: 14, d: 30 },
      handle: { r: 1, up: 12, out: 10 },
    },
    basin: {
      long: 100,
      deep: 50,
      h: 85,
      gap: 2,
      bowl: { w: 38, d: 36, depth: 18, apart: 46, floor: 0.5 },
      tap: { r: 1.2, up: 30, back: 8, down: 5 },
      wall: { t: 2, h: 190 },
      soap: { w: 8, h: 18, out: 10, up: 30 },
      towels: { w: 28, h: 30, out: 12, up: 55 },
      single: { long: 60, h: 75 },
    },
    fridge: {
      w: 70,
      d: 80,
      h: 200,
      door: 3,
      handle: { r: 1, h: 60, out: 3, in: 6, up: 10 },
      x: 425,
      gap: 10,
      fromEnd: 5,
    },
    // at the end wall's post beside the fridges the fire extinguisher sign (`sign`: `w` square, `t` thick, its
    // print `print` thick, its lower edge `up` over the floor) on the post's side towards the hall, under it
    // on the floor `count` extinguishers `apart`, `gap` before the post's foot: a `boot` under the red `body`
    // (`r` round, straight up to `h`, a `dome` rounding in to the `neck`), on it the brass `valve` with its
    // pressure `gauge`, the red `lever` over the black `grip` (each `w` wide, `t` thick, `long`, the lever
    // sloping up by `slope`), and the `hose` (`r` round, from the valve `out` to the side, down along the body
    // into a `clip` `up` over the floor, its `nozzle` thicker)
    fire: {
      sign: { w: 20, t: 0.3, print: 0.1, up: 160 },
      count: 2,
      apart: 19,
      gap: 4,
      boot: { r: 8.2, h: 5 },
      body: { r: 7.5, h: 37, dome: 8, steps: 8 },
      neck: { r: 2.4, h: 2 },
      valve: { r: 1.7, h: 5.5 },
      gauge: { r: 1.4, t: 1.2 },
      lever: { w: 2.4, t: 0.7, long: 11, slope: 0.32, back: 2 },
      grip: { w: 2, t: 0.7, long: 9, down: 3 },
      hose: { r: 0.9, out: 3.5, bow: 4, nozzle: { r: 1.3, l: 7 }, clip: { w: 1.2, h: 2, d: 4, up: 13 } },
    },
  },
  trailer: {
    w: DISH_TRAILER_LENGTH,
    d: 160,
    h: 150,
    fromSide: 20,
    // its end towards the hall flush with the kitchen's side of the first binder's posts
    fromEnd: BINDER.step - BINDER.d / 2 - DISH_TRAILER_LENGTH,
    lift: 55,
    // two wheels on each side under its floor, in the middle of its length: `r` round, `w` wide, `in` from its
    // long sides, their axles `apart`
    wheel: { r: 25, w: 16, in: 12, apart: 56 },
    // the open side's board, hinged at the floor's edge and folded down, hanging: `h` high, `t` thick
    flap: { h: 35, t: 2 },
    wall: 4,
    // the dishwashers at the open side's edge, `every` apart along it: `w` wide, `d` deep, `h` high up to the top
    // of their lid; a lower front `plinth` high with a little sight `glass` (`w` × `h`, `up` from the floor), the
    // door over it up to the dark blue control strip (`panel`: `h` high, `d` deep) at the top of the front, its
    // buttons and display on the strip's face, the `lid` (`t` thick) on top reaching `over` the front and sides
    washer: {
      w: 60,
      d: 60,
      h: 88,
      plinth: 22,
      t: 2,
      count: 2,
      every: 160,
      open: 0,
      glass: { w: 3, h: 9, up: 6, t: 0.3 },
      panel: { h: 8, d: 3 },
      lid: { t: 2, over: 1 },
      button: { r: 1.4, h: 0.8, every: 4.5, from: 10, looks: ["tagGreen", "tagRed", "sumupWhite"] as BoxMaterial[] },
      display: { w: 10, h: 3, t: 0.3, from: 8 },
      door: { t: 2, handle: { r: 1, out: 2, below: 4, share: 0.6 } },
      rack: { h: 1.5, inset: 3, lift: 2 },
      plate: { r: 10, t: 0.6, count: 6, every: 6 },
    },
    // between the dishwashers a work table at the open side's edge: its stainless `top` (`w` along the trailer,
    // `d` deep, `t` thick, `h` high) on four red square `leg`s; on it a green `rack` (a crate, `wall` thick) and a
    // white wire one (its wires `wire` round, `every` apart), side by side, `s` square and `h` high; under it
    // `canister`s of cleaner (`w` × `d`, `h` high, `apart` along the table, each with a `cap`)
    table: {
      top: { w: 90, d: 55, h: 62, t: 2 },
      leg: 3,
      rack: { s: 42, h: 10, wall: 0.8, wire: 0.3, every: 7 },
      canister: {
        w: 20,
        d: 14,
        h: 26,
        apart: 40,
        looks: ["sumupWhite", "tagBlue"] as BoxMaterial[],
        cap: { r: 2.5, h: 3 },
      },
    },
    rod: 3,
    coupling: { w: 10, h: 8, d: 18 },
    jockey: { r: 8, w: 6, post: 2.5, back: 30 },
    drawbar: { length: 120, r: 3, up: 45, apart: 50 },
    // on the drawbar (flush with the trailer's open side) a big square stainless rinsing basin: `s` square, `h` deep, its walls `t` thick, `from` the
    // trailer's end; a rinsing arm fastened under it at its back (away from the trailer): a pipe `r` round, `gap`
    // behind the basin, up to `rise` above its rim, over to the basin's middle and hanging down to `above` its
    // rim, there its spray `head` (`r` round, `h` long)
    basin: { s: 90, h: 30, t: 1.5, from: 6 },
    sprayArm: { r: 1.2, gap: 2, rise: 75, above: 22, head: { r: 3, h: 10 } },
  },
  // the one table in a row with the dish trailer, `gap` beside its open side at its end towards the hall;
  // before the trailer's end towards the hall two 240 l waste bins side by side, `apart` (each `w` × `d`, `h`
  // high with its lid, `bottom` wide at the floor, `gap` from the trailer; the lid `t` thick, `over` its body;
  // the wheels and the handle `below` the lid at its back)
  // on the table what came back: empty plates (a `stack` of them and single ones), each `x` along the table
  // and `z` across it from its middle
  returns: {
    gap: 6,
    plates: {
      stack: 3,
      at: [
        { x: -55, z: 4 },
        { x: -22, z: -8 },
        { x: 30, z: 6 },
      ],
    },
    bin: {
      w: 58,
      d: 73,
      h: 107,
      bottom: 46,
      gap: 10,
      apart: 4,
      lid: { t: 4, over: 2 },
      wheel: { r: 10, w: 5 },
      handle: { r: 1.5, below: 3 },
      // hollow: its walls and its floor `wall` thick; a `rim` round its top (`h` high, standing `out`); the ledge
      // it is lifted by at its front (`lip`: `w` wide, `h` high, `out` of the front, `below` the top); the
      // handle's two brackets (`w` × `h`, `in` from its sides); the wheels' hub caps (`hub`: `r`
      // round, `t` thick); the lid's two hinges (`r` round, `l` long, `in` from the sides) and its thicker front
      // edge (`edge`: `h` high, `t` thicker)
      wall: 1.5,
      rim: { h: 4, out: 1.5 },
      lip: { w: 44, h: 5, out: 3, below: 7 },
      bracket: { w: 3, h: 3, in: 6 },
      hub: { r: 4.5, t: 0.6 },
      hinge: { r: 1.6, l: 10, in: 10 },
      edge: { h: 3, t: 2 },
    },
  },
  bar: {
    fromBinder: 2,
    fields: 2,
    depth: 400,
    // a way in behind the bar is left at its end by the wooden bar: so many tables wide
    entrance: 1,
    tapCounter: { w: 300, d: 60, h: 100, gap: 80, from: 595 },
    lounge: {
      fields: 2,
      // a wooden sign over the entrance (`board`: `h` high, `t` thick, from the beam across it up, as wide as the
      // entrance), "BAR" on it (`w` × `h`, `t` thick) in its middle
      sign: { w: 105, h: 35, t: 0.2, board: { h: 50, t: 3 } },
      h: 220,
      board: 3,
      // its boards single upright slats, `w` wide, about `gap` apart
      slat: { w: 10, gap: 4 },
      // behind the slats, inside, a black wooden panel all in one (`t` thick): from `from` above the floor up to
      // `below` the slats' top; under it a cross `rail` (`t` thick, `h` high, `up` above the floor) the slats are
      // nailed to
      backing: { t: 1.5, from: 50, below: 10, rail: { t: 4, h: 8, up: 18 } },
      // light green cloths spread over it, `w` wide, their middles `at` these parts of its length from its end
      // towards the drinks bar (clear of its posts): from the side wall's eaves (`eave` below them) sagging by
      // `sag` up to the tent's first aluminum purlin on the roof's slope, laid over it, and from it hanging down
      // loosely (sagging by `hang`) to the slats' top edge, fastened there; as in the photo two between the bar's
      // first posts, two beyond the entrance on the wood towards the stage (none over the entrance); `t` thick
      cloth: {
        at: { first: 0.22, second: 0.385, third: 0.727, fourth: 0.897 },
        w: 110,
        eave: 10,
        sag: 15,
        hang: 30,
        t: 0.5,
        steps: 8,
      },
      door: 150,
      // a black waste bin in the hall before its front, its wheels towards it, `gap` from it, right at its corner
      // towards the drinks bar (where the wooden bar begins)
      bin: { gap: 12 },
      // a way through to the drinks bar in the corner of the tent's wall and the end towards it, `passage` wide
      passage: 100,
      // a square wooden post (`post` thick) at each corner and each end of its boards, inside them, up to the tent's
      // roof, fastened under it
      post: 8,
      // the entrance's side away from the stage under the binder nearest the bar's middle (its post fastened to the
      // rafter there); its other side's post only `up` above the boards, a beam (as thick as the posts) across from
      // it at that height
      lintel: { up: 30 },
      // the counter inside, round a corner: along the wall (`long`, its guests' face `out` from the wall), and at
      // its end towards the drinks bar (its corner `from` the bar's near end) towards the hall up to the front; clad
      // with wooden boards `t` thick towards the guests, the narrow `upper` ledge (`d` deep, reaching `over` the
      // cladding towards the guests, its top `top` high, `t` thick) on them, the wider `lower` shelf under it on the
      // bartender's side, the cladding round its open ends too; standing on dark wine red square `post`s down to the
      // floor: behind the cladding up to the ledge, and at the shelf's back edge up to the shelf, a pair at each end,
      // at the corner and in the long part's middle
      counter: {
        long: 400,
        out: 150,
        from: 160,
        t: 2.5,
        upper: { d: 30, over: 8, top: 112, t: 4 },
        lower: { d: 60, top: 78, t: 4 },
        post: 5,
      },
    },
    // the glass washers (as in the photo: stainless front loaders): `count` of them `apart`, `gap` before the wooden
    // bar's wall, each `w` × `d`, `h` high (no feet: it sits right on its stand); at its
    // front (towards the taps) the control `panel` (`h` high) at the top with its `lights` (`r` round, `every`
    // apart, `from` its end) and a `knob`, under it the door (`door` proud, `frame` in from the edges) with its
    // `handle` bar (`r` round, `out` before the door, `below` its top edge, on two `stud`s); each stands on a metal
    // `stand` of its own, `h` high: four square legs (`leg` thick) at its corners, joined by rails (`rail` high)
    // round its top and again `low` above the floor
    glassWasher: {
      count: 2,
      apart: 4,
      w: 60,
      h: 75,
      d: 60,
      gap: 5,
      door: 1,
      frame: 3,
      stand: { h: 50, leg: 4, rail: 4, low: 12 },
      panel: { h: 9 },
      lights: { count: 3, r: 0.8, every: 4, from: 8 },
      knob: { r: 2, h: 1.5, from: 10 },
      handle: { r: 1, out: 4, below: 5, in: 6, stud: 0.6 },
    },
    // empty mugs given back on the bar's last table, close together at its end towards the glass washers: each
    // `in` from its front edge, `along` it from its middle
    returned: [
      { in: 12, along: -78 },
      { in: 28, along: -74 },
      { in: 14, along: -60 },
      { in: 31, along: -56 },
      { in: 18, along: -43 },
    ],
    // grey crates of beer glasses stacked against the tent's wall behind the tap counter: `l` long, `w` wide, `h`
    // high, floor and sides `t` thick, the sides a lattice under a solid `rim` (`h` high, `t` thick); in each
    // `cols` × `rows` glasses upside down (`glass`: round `rim` on the crate's floor, widest `belly` `up` from it,
    // the `base` on top, `h` high); `high` crates in a stack, the stacks `deep` from the wall (`fromWall` off it)
    // and `along` it round the tap counter's middle, `gap` apart
    crate: {
      l: 60,
      w: 40,
      h: 24,
      t: 1,
      rim: { h: 3, t: 2 },
      cols: 6,
      rows: 4,
      glass: { rim: 4.1, belly: 4.4, up: 5, base: 3.3, h: 17 },
      high: 4,
      deep: 2,
      along: 2,
      fromWall: 1,
      gap: 1,
    },
    waiters: { gap: 8 },
    // drinks ready before each of those serving, `every` apart, `in` from the table's front edge: `count`
    // bottles (of the kinds in `bottles` in turn) on each table before the tap counter, `beers` Maß on the last
    // table by the tap counter, `beerAlong` from its middle towards the wooden bar (under the beer's sign; the one
    // serving the beer stands there too)
    drinks: {
      count: 4,
      beers: 3,
      beerAlong: 60,
      every: 15,
      in: 12,
      bottles: ["cola", "spezi", "apple"] as DrinkKind[],
    },
    fridge: { w: 70, h: 200, d: 70, count: 2, every: 90, from: 200, door: 2 },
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
      // mugs on the tap counter: an empty one `beside` each tap's tray on either side, `full` full ones in a
      // row `every` apart between the taps, `in` from the counter's edge towards the bar's tables
      mugs: { beside: 26, full: 4, every: 14, in: 13 },
    },
  },
  stage: {
    // its front edge one and a half fields before the back end wall, its back a little before that wall's
    // gable posts
    fromEnd: TENT.d - STAGE_FIELDS * BINDER.step,
    toEnd: TENT.d - BINDER.d / 2 - BINDER.d - STAGE_BACK_GAP,
    fromSide: 520,
    toSide: 1480,
    h: 100,
    // the deck of single stage elements, each about `w` × `d`: their dark boards `t` thick, `gap` apart, standing
    // `proud` of the aluminum `frame` under them (that deep), on aluminum legs `leg` round at their corners
    deck: { w: 200, d: 100, t: 2, gap: 1.2, proud: 0.2, frame: 10, leg: 2.5 },
    // an aluminum railing round the stage, clamped `out` outside its edge, `h` high with a `mid` and a `low` rail,
    // its posts and rails `r` round, the posts at most `every` apart: along the back and the sides (open where the
    // stairs come up) and at the front only a piece `front` long from each corner, by the speakers
    railing: { h: 100, mid: 50, low: 10, r: 2, out: 3, every: 100, front: 200 },
    // a black cloth along the front and the sides, hung straight on the outside of the frame from its top down to
    // the floor (so nobody sees under the stage, nor its legs): `t` thick
    skirt: { t: 0.4 },
    // a wide stair at each side, in its middle: `count` steps, each `h` high and `d` deep, `w` wide
    step: { w: 200, h: 25, d: 30, count: 4 },
    // a stack of speakers at each front corner, the same on both sides (mirrored): its middle `in` from the
    // stage's side, its front `from` the front edge; two `bass` boxes one on the other, two wedge-shaped `top`s
    // on them (`front` high at the front, `back` at the back, `d` deep), each tilted down towards the hall by
    // its `tilts` (hinged at their front edges, as a line array hangs), a `grille` on each front, `inset` from
    // its edges; each wedge held at the back, in its middle, by a metal `pin` (`in` from its back, `r` round)
    // down to the box below it; beside the stack on its inner side, `gap` from it, a small `monitor` on the deck, turned
    // towards the stage's middle by `turn`
    speakers: {
      in: 75,
      from: 30,
      bass: { w: 115, h: 75, d: 70 },
      top: { w: 105, front: 50, back: 30, d: 50, tilts: { lower: 0.12, upper: 0.3 } },
      pin: { in: 8, r: 1 },
      grille: { inset: 4, t: 1 },
      monitor: { w: 45, h: 80, d: 40, gap: 8, turn: 0.45 },
    },
    // two wedge monitors on the deck at its front edge, `apart` from the middle to either side, their middles
    // `from` the front edge: `w` wide, `d` deep, `h` high at the hall's side, their slanted face towards the
    // orchestra from a `lip` at the bottom up to `top` short of the back
    wedges: { apart: 110, from: 25, w: 55, d: 45, h: 35, lip: 8, top: 14 },
    // the conductor's music stand on the deck, `before` her podium's middle towards the band: three `legs`
    // (`out` from its foot, joining the post `lift` up), the post `r` round up to the desk's middle `h` high,
    // the black desk (`w` × `h`, `t` thick, leaning back by `lean`) facing her, its `ledge` at the bottom, the
    // white `score` on it
    musicStand: {
      before: 60,
      h: 112,
      r: 1,
      legs: { count: 3, out: 28, lift: 10, r: 0.8 },
      desk: { w: 50, h: 36, t: 0.8, lean: 0.5 },
      ledge: { h: 3, d: 3 },
      score: { w: 42, h: 30, t: 0.2 },
    },
    // a flower bed at the front edge on the left, on the right (`in` from the stage's side) and in the middle: a
    // wooden box (`w` × `d`, `h` high) `from` the front edge, soil on it, `leaves` (mounds) and `flower`s on them
    flowers: {
      w: 120,
      d: 30,
      h: 25,
      in: 220,
      from: 3,
      soil: 1,
      leaves: { count: 4, r: 14, h: 16, sink: 4 },
      flower: { count: 8, r: 3, up: 8, apart: 6, looks: ["tagRed", "pennantYellow", "sumupWhite"] as BoxMaterial[] },
    },
    // the drum kit at the back, in the middle, `from` the back edge (to the kit's middle), as in the photo, the
    // drummer's stool behind it (he faces the hall): every drum a red `shell` with chrome hoops round both its
    // heads (`hoop`: `h` high, `over` the shell) and white heads (`head` thick, within `rim`); the bass drum
    // lying in the middle (`kick`: `r` round, `d` deep, `lift` off the stage, on two `spur`s at its front, the
    // `pedal` with its `beater` at its back), two toms on a mount on it (their bottoms `up` over it, `z`
    // forward), the snare and the hi-hat with its pedal on the drummer's left, the floor tom on three legs on his
    // right, a cymbal on either side behind them, each with its `bell`; the stands on three legs (`tripod`:
    // reaching `spread` out from `knee` up the post, `leg` round); all sizes in cm. Beside the kit, on the hall's
    // left, the big drum upright on its legs (`x`, `z` from the kit's middle, its middle `up` high, `r` round,
    // `w` wide, its heads within a `rim`; four `leg`s round, at either end, `spread` of its radius before and
    // behind its bottom)
    drums: {
      from: 105,
      throne: { r: 17, t: 8, h: 46, back: 70 },
      shell: { hoop: { h: 2.5, over: 0.6 }, head: 0.4, rim: 1.2 },
      kick: {
        r: 28,
        d: 40,
        z: 5,
        lift: 1,
        spur: { r: 0.8, out: 14, drop: 6, fore: 8 },
        pedal: { w: 9, l: 26, h: 2, beater: { r: 2.5, l: 5, up: 30, rod: 0.4, off: 4 } },
      },
      tom: { r: 14, h: 20, apart: 17, up: 6, z: 12, mount: 1.2 },
      bigDrum: { x: -150, z: 20, up: 104, r: 29, w: 34, head: 0.6, rim: 1.5, spread: 0.5, leg: 1.2 },
      snare: { r: 18, h: 14, top: 64, x: 35, z: -30 },
      floorTom: { r: 20, h: 40, lift: 22, legs: 3, x: -48, z: -28, out: 1.5, grip: 14 },
      hiHat: { r: 18, t: 0.6, top: 88, gap: 1.5, x: 65, z: -15, pedal: { w: 8, l: 24, h: 2 } },
      cymbals: [
        { r: 20, t: 0.6, top: 125, x: 45, z: 40 },
        { r: 26, t: 0.6, top: 108, x: -55, z: 25 },
      ],
      bell: { r: 4.5, h: 2 },
      tripod: { spread: 20, knee: 24, leg: 0.7, legs: 3 },
      stand: 1,
      // a xylophone beside the kit, `x` from its middle, facing the hall: `naturals` wooden bars side by side
      // `apart` (low on the player's left), each `w` wide and `t` thick, from `longest` down to `shortest`; the
      // sharps between them in a second row, `behind` the naturals and `raise` higher; their tops `top` above the
      // stage; under each row two rails at its bars' nodes (`node` of their length from either end) `rail` round,
      // under each bar a metal resonator `resonator.r` round, from `resonator.longest` down to `shortest` long;
      // a leg at each of the frame's corners
      xylophone: {
        x: 130,
        naturals: 15,
        apart: 5.6,
        w: 4.6,
        t: 2,
        longest: 38,
        shortest: 24,
        behind: 36,
        raise: 2,
        top: 88,
        node: 0.28,
        rail: 1.2,
        resonator: { r: 1.8, longest: 34, shortest: 10 },
        leg: 1.5,
      },
      // the timpani beyond the xylophone, `x` from the kit's middle, lying (its head on top): the copper kettle
      // (`profile`: radius `r` at `along` above its bottom), its head, on `legs` legs `lift` high, `out` from its
      // middle
      timpani: {
        x: 300,
        lift: 45,
        legs: 3,
        out: 20,
        head: 0.6,
        profile: [
          { r: 0, along: 0 },
          { r: 6, along: 0 },
          { r: 22, along: 10 },
          { r: 31, along: 25 },
          { r: 33, along: 38 },
          { r: 0, along: 38 },
        ],
      },
    },
    // the orchestra's chairs in arcs round the conductor's podium (`from` behind the front edge), each arc
    // `r` round with `count` chairs, `apart` from each other along it; the rows wide apart, room for the
    // music stands between them; in the last row only the chairs taken stand (`only`: the stretches of its
    // places, counted from the hall's left): the tubas' on the left, the tenor horns' and the trombones' at
    // its right end, none between them (before the drum kit) nor at its left end
    orchestra: {
      from: 75,
      apart: 63,
      rows: [
        { r: 160, count: 7 },
        { r: 260, count: 11 },
        { r: 360, count: 14 },
        {
          r: 460,
          count: 17,
          only: [
            { from: 3, to: 5 },
            { from: 11, to: 16 },
          ],
        },
      ] as { r: number; count: number; only?: { from: number; to: number }[] }[],
      podium: { w: 60, h: 15, d: 50 },
      chair: { w: 42, d: 42, seat: 42, t: 3, leg: 1.8, back: { h: 38, t: 2, low: 16 } },
    },
    // a slim young tree right at each corner, its trunk `inset` from both edges: a tall thin trunk, from it
    // thin leafy branches up into a loose crown (each from `from` up the trunk, `angle` in parts of a turn from
    // straight out over the stage's side, past straight out over its front or back edge, round, reaching
    // `out` from the trunk, rising `rise` and drooping `droop` again at the tip; those over the stage start
    // above the speakers; at the back, before the tent's end wall, they keep to the wall), along each its
    // lobed leaves (`leaf`: `l` across the lobes, `w` across the notches
    // between them, `t` thick, every `every` along the branch from `from` of its length on, `side` to both
    // sides, a little `below` it); a branch may be `off` its smooth bend by that much (it is seen from below
    // the stage)
    linden: {
      inset: 4,
      trunk: { r: 2.5, h: 330 },
      branch: { r: 1, off: 0.1 },
      fronds: [
        { angle: 0, from: 110, out: 70, rise: 90, droop: 15 },
        { angle: 0.12, from: 150, out: 80, rise: 100, droop: 20 },
        { angle: 0.25, from: 130, out: 75, rise: 95, droop: 18 },
        { angle: 0.38, from: 265, out: 65, rise: 70, droop: 15 },
        { angle: 0.5, from: 270, out: 70, rise: 65, droop: 15 },
        { angle: 0.62, from: 268, out: 60, rise: 70, droop: 12 },
        { angle: 0.75, from: 160, out: 70, rise: 95, droop: 15 },
        { angle: 0.88, from: 140, out: 75, rise: 100, droop: 18 },
        { angle: 0.06, from: 240, out: 50, rise: 70, droop: 10 },
        { angle: 0.31, from: 275, out: 45, rise: 65, droop: 10 },
        { angle: 0.56, from: 285, out: 45, rise: 55, droop: 8 },
        { angle: 0.81, from: 245, out: 50, rise: 70, droop: 10 },
        { angle: 0.2, from: 300, out: 10, rise: 60, droop: 5 },
      ],
      leaf: { l: 10, w: 5.5, t: 0.3, every: 8, from: 0.3, side: 3, below: 1, steps: 10 },
    },
  },
  sets: { fromBinder: 2, toBinder: 6, rows: 9, barGap: 210, wallGap: 30, pairs: 4 },
  // beer benches alone (no tables) in the corner beside the stage on the bar's side, for the musicians' cases:
  // from the corner on both along the side wall and along the end wall `across` side by side (a wider top) and
  // `along` end to end, `wallGap` from the side wall and `endGap` from the end wall, the two stretches
  // `gap` apart; a little room between two benches (`apart` side by side, a `joint` end to end): seen as single
  // benches
  cornerBenches: { across: 2, along: 2, gap: 4, wallGap: 30, endGap: 20, apart: 2, joint: 0.5 },
  // between those benches and the stage, at the end wall, the big grey plastic box the tent's tarps came in: `w`
  // along the end wall, `d` deep and `h` high with its lid; the lid `lid` thick, reaching `over` the box all
  // round, a `rim` (that high, `over` out as well) round the box's top under it
  tarpBox: { w: 110, d: 160, h: 90, lid: 5, over: 2, rim: 6 },
  // on the same box on the stage's other side a big mixing desk (as in the photo): `l` along the tent, `w` deep,
  // `h` high, its user at the side away from the stage; along that edge `channels.count` channels `apart`, each
  // with a `fader` (`w` wide, `l` long, `h` high, its middle `from` the edge) and behind it `knob.rows` knobs
  // (`r` round, `h` high, the first `from` the edge, `apart`); at its back `screens.count` screens side by side
  // (`gap` between them), each `w` wide, `h` high and `t` thick, standing `from` the back edge, leaning back by
  // `tilt`, its lit face `inset` from its edges and `print` thick; and a gooseneck `lamp` (`r` thick) from the
  // back edge up by `up` and forward over the desk by `over`, its lit `head` that long
  mixer: {
    l: 130,
    w: 70,
    h: 10,
    channels: { count: 16, apart: 6.5 },
    fader: { w: 2, l: 5, h: 2, from: 10 },
    knob: { r: 1.2, h: 2.5, rows: 3, from: 22, apart: 6 },
    screens: { count: 2, gap: 4, w: 58, h: 34, t: 2.5, from: 6, tilt: 0.35, inset: 2, print: 0.2 },
    lamp: { r: 0.5, up: 38, over: 30, head: 10 },
  },
};

/**
 * A beer mug (Maß): thick glass (`r` round outside, `h` high, `wall` thick,
 * its bottom `bottom` thick, its edge rounded by `edge`) with rows of dimples
 * (`dimples`: `rows` rows from `from` up, `every` apart, `around` in each, `r`
 * round, standing `out` of the glass), the beer in it up to `fill`, a crown of
 * foam on it up to the rim and `dome` over it, and the glass handle
 * (`handle`: `out` from the glass, from `top` to `bottom` below its rim).
 */
const MUG = {
  r: 5.7,
  h: 20.5,
  wall: 0.7,
  bottom: 1.8,
  edge: 0.4,
  fill: 17,
  dome: 0.8,
  dimples: { rows: 4, around: 8, from: 4, every: 3.4, r: 0.9, out: 0.35 },
  handle: { r: 1.2, out: 4.5, top: 3, bottom: 15, bend: 0.7 },
  // the dimples' round lens (in parts of their `r`) and where the foam's dome rounds off (in parts of the glass's inside and the dome)
  lens: [
    { r: 0, along: 0 },
    { r: 0.7, along: 0.3 },
    { r: 1, along: 1 },
    { r: 0.7, along: 1.7 },
    { r: 0, along: 2 },
  ],
  crown: { r: 0.7, up: 0.7 },
};

/**
 * The lit emergency exit signs over the two exits on the chicken grill's
 * side (the one by the counter, the one by the stage): hanging from the
 * first purlin up the roof from the side wall, over the exit's field,
 * across it, their lit face (`print` thick) towards the tent's middle; `w`
 * wide, `h` high, `d` deep, `hang` below the purlin on two wires (`wire`
 * thick, `inset` from the sign's ends).
 */
const EXIT_SIGN = { w: 40, h: 20, d: 8, hang: 15, wire: 0.2, inset: 6, print: 0.2 };

/**
 * The wooden sign to the toilets beside the emergency exit sign by the
 * counter, on its side towards the stage (the exit sign stays where it is):
 * a board cut as an arrow pointing towards the stage, lower than the other
 * wooden signs (`h`), its lettered part `w` long and its point `tip`
 * long, `gap` from the exit sign, hanging like it on two wires.
 */
const TOILET_SIGN = { h: 24, w: 96, tip: 19, gap: 30 };

/**
 * The emergency exit signs (see {@link EXIT_SIGN}) and, beside the one by the
 * counter, the wooden arrow to the toilets (see {@link TOILET_SIGN}).
 *
 * @returns their parts
 */
function exitSigns(): BoxPart[] {
  const { w, h, d, hang, wire, inset, print } = EXIT_SIGN;
  const { binder, slopePurlin } = TENT;
  const mid = TENT_MIDDLE.x;
  // on the right, the chicken grill's side
  const eave = TENT.side + TENT.w - binder.w / 2;
  const inward = -1;
  // the first purlin up the roof from the wall
  const x = eave + (mid - eave) / (TENT.slopePurlins + 1);
  const under = purlinMiddle(x, slopePurlin) - slopePurlin / 2;
  const top = under - hang;
  // the arrow to the toilets: its point towards the stage (-z), beside the exit sign by the counter, on that
  // sign's side towards the stage (left of it, seen from inside the tent)
  const arrow = {
    tip: TENT.end - (OPEN_FIELDS[0] + 1 / 2) * binder.step - w / 2 - TOILET_SIGN.gap - TOILET_SIGN.w - TOILET_SIGN.tip,
    y: top - TOILET_SIGN.h / 2,
  };
  const arrowBody = { from: arrow.tip + TOILET_SIGN.tip, to: arrow.tip + TOILET_SIGN.tip + TOILET_SIGN.w };
  const toToilets: BoxPart[] = [
    {
      kind: "profile",
      name: "sign-toilets",
      material: "signWood",
      thickness: SIGNS.board,
      outline: [
        { z: arrow.tip, y: arrow.y },
        { z: arrowBody.from, y: top - TOILET_SIGN.h },
        { z: arrowBody.to, y: top - TOILET_SIGN.h },
        { z: arrowBody.to, y: top },
        { z: arrowBody.from, y: top },
      ],
      position: { x, y: 0, z: 0 },
    },
    // its lettering on the side towards the tent's middle
    block(
      "sign-toilets-face",
      "signToilets",
      { x: x + inward * (SIGNS.board / 2 + SIGNS.print / 2), y: arrow.y, z: (arrowBody.from + arrowBody.to) / 2 },
      { w: SIGNS.print, h: TOILET_SIGN.h, d: TOILET_SIGN.w },
    ),
    ...[arrowBody.from + inset, arrowBody.to - inset].map((z, k): BoxPart => ({
      kind: "tube",
      name: `sign-toilets-wire-${k + 1}`,
      material: "stainless",
      radius: wire,
      points: [
        { x, y: top, z },
        { x, y: under, z },
      ],
      position: ORIGIN,
    })),
  ];
  const exits = [
    { side: "counter", field: OPEN_FIELDS[0] },
    { side: "stage", field: OPEN_FIELDS[1] },
  ].flatMap(({ side, field }): BoxPart[] => {
    const z = TENT.end - (field + 1 / 2) * binder.step;
    const middle = { x, y: top - h / 2, z };
    return [
      block(`exit-sign-${side}`, "sumupWhite", middle, { w: d, h, d: w }),
      block(
        `exit-sign-${side}-face`,
        "exitSign",
        { ...middle, x: x + inward * (d / 2 + print / 2) },
        { w: print, h, d: w },
      ),
      ...[-1, 1].map((s, k): BoxPart => ({
        kind: "tube",
        name: `exit-sign-${side}-wire-${k + 1}`,
        material: "stainless",
        radius: wire,
        points: [
          { x, y: top, z: z + s * (w / 2 - inset) },
          { x, y: under, z: z + s * (w / 2 - inset) },
        ],
        position: ORIGIN,
      })),
    ];
  });
  return [...exits, ...toToilets];
}

/**
 * The fluorescent tube lights on the bar's side: fastened under the first
 * aluminum purlin up the roof from the side wall (the one the emergency exit
 * signs hang from on the other side), along it, each in the middle of its
 * field (between two binders): one over the exit to the site trailer, one in
 * the bar's field with the "drinks" sign and one in that with the "beer" sign. The
 * white housing `l` long, `w` wide and `h` high, the lit tube (`r` round,
 * `l` long) `gap` under it.
 */
const TUBE_LIGHT = { l: 125, w: 8, h: 5, tube: { r: 1.6, l: 118, gap: 0.5 } };

/**
 * The first aluminum purlin up the roof from the bar's side wall: the tube
 * lights are fastened under it, the bar's wooden signs hang from it.
 *
 * @returns its middle (across the tent and its height)
 */
function barPurlin(): { x: number; y: number } {
  const eave = TENT.side + TENT.binder.w / 2;
  const x = eave + (TENT_MIDDLE.x - eave) / (TENT.slopePurlins + 1);
  return { x, y: purlinMiddle(x, TENT.slopePurlin) };
}

/**
 * The fluorescent tube lights (see {@link TUBE_LIGHT}).
 *
 * @returns their parts
 */
function tubeLights(): BoxPart[] {
  const { h } = TUBE_LIGHT;
  const { binder, slopePurlin } = TENT;
  // right under the first purlin up the roof from the wall
  const purlin = barPurlin();
  const x = purlin.x;
  const y = purlin.y - slopePurlin / 2 - h / 2;
  const fieldOf = (z: number): number => Math.floor((TENT.end - z) / binder.step);
  return [
    { name: "exit", field: OPEN_FIELDS[0] },
    { name: "drinks", field: fieldOf(BAR.near - SIGNS.drinksFrom) },
    { name: "beer", field: fieldOf(BAR.near - LAYOUT.bar.tapCounter.from) },
  ].flatMap(({ name, field }): BoxPart[] => {
    const z = TENT.end - (field + 1 / 2) * binder.step;
    return tubeLight(name, { x, y, z });
  });
}

/**
 * One fluorescent tube light (see {@link TUBE_LIGHT}).
 *
 * @param name - what it is over
 * @param at - its housing's middle
 * @returns its parts
 */
function tubeLight(name: string, at: Vec3): BoxPart[] {
  const { l, w, h, tube } = TUBE_LIGHT;
  const { x, y, z } = at;
  return [
    block(`tube-light-${name}`, "sumupWhite", { x, y, z }, { w, h, d: l }),
    {
      kind: "cylinder",
      name: `tube-light-${name}-tube`,
      material: "ledPanel",
      axis: "z",
      radius: tube.r,
      length: tube.l,
      position: { x, y: y - h / 2 - tube.gap - tube.r, z },
    },
  ];
}

/**
 * The line for recording the orchestra: a string (`r` thick) stretched
 * across the tent over the stage's front edge, from the second aluminum
 * purlin up the roof on the one side to that on the other, sagging by `sag`
 * in its middle (drawn with `steps` stretches); in its middle two shotgun
 * microphones side by side, `apart`, each hanging `drop` below the string
 * on a `clip` (that thick): `l` long and `r` round, a foam `shield` on its
 * front end, aimed at the orchestra, slanting down by `tilt` and turned
 * outwards by `splay`.
 */
const MIC_LINE = {
  r: 0.25,
  sag: 12,
  steps: 16,
  mic: { apart: 30, drop: 6, clip: 0.4, l: 30, r: 1.1, shield: { l: 14, r: 2.2 }, tilt: 0.5, splay: 0.25 },
};

/**
 * The string with the two shotgun microphones over the stage's front edge
 * (see {@link MIC_LINE}).
 *
 * @returns its parts
 */
function micLine(): BoxPart[] {
  const { r, sag, steps, mic } = MIC_LINE;
  const { binder, slopePurlin, slopePurlins } = TENT;
  const mid = TENT_MIDDLE.x;
  const z = TENT.end - LAYOUT.stage.fromEnd;
  // from under the second purlin up the roof on the left to that on the right
  const eave = TENT.side + binder.w / 2;
  const left = eave + ((mid - eave) * 2) / (slopePurlins + 1);
  const span = 2 * (mid - left);
  const tied = purlinMiddle(left, slopePurlin) - slopePurlin / 2;
  // the string's height at `x`: sagging most in the middle
  const height = (x: number): number => tied - sag * (1 - ((2 * (x - mid)) / span) ** 2);
  return [
    {
      kind: "tube",
      name: "mic-line",
      material: "black",
      radius: r,
      points: Array.from({ length: steps + 1 }, (_, i) => {
        const x = left + (i / steps) * span;
        return { x, y: height(x), z };
      }),
      position: ORIGIN,
    },
    ...[-1, 1].flatMap((s, k): BoxPart[] => {
      const name = `mic-${k + 1}`;
      const x = mid + (s * mic.apart) / 2;
      const middle = { x, y: height(x) - mic.drop, z };
      // towards the stage and down, turned a little outwards
      const way = {
        x: s * Math.sin(mic.splay) * Math.cos(mic.tilt),
        y: -Math.sin(mic.tilt),
        z: -Math.cos(mic.splay) * Math.cos(mic.tilt),
      };
      const along = (d: number): Vec3 => ({
        x: middle.x + d * way.x,
        y: middle.y + d * way.y,
        z: middle.z + d * way.z,
      });
      const tube = (part: string, material: BoxMaterial, radius: number, points: Vec3[]): BoxPart => ({
        kind: "tube",
        name: `${name}${part}`,
        material,
        radius,
        points,
        position: ORIGIN,
      });
      return [
        tube("", "metal", mic.r, [along(-mic.l / 2), along(mic.l / 2)]),
        tube("-shield", "black", mic.shield.r, [along(mic.l / 2 - mic.shield.l), along(mic.l / 2)]),
        tube("-clip", "black", mic.clip, [{ x, y: height(x), z }, middle]),
      ];
    }),
  ];
}

/**
 * The steel cable over the counter (`cable` thick, `below` the
 * eaves or the rafters; the bar's reaching `past` its tables) and the wooden
 * signs hanging from them on two wires (`hang` below, `inset` from the
 * sign's ends): `h` high, `board` thick (the lettering `print` on it),
 * `widths` wide each; "Getränke"
 * `drinksFrom` along the bar.
 */
const SIGNS = {
  cable: 0.4,
  // the bar's signs hang on two cords each (`cord` thick) from the purlin the tube lights are under
  cord: 0.3,
  below: 20,
  hang: 30,
  h: 35,
  board: 2,
  print: 0.05,
  wire: 0.2,
  inset: 15,
  past: 20,
  drinksFrom: 300,
  // the beer's sign hangs this far back towards the counter from its even place between the posts
  beerBack: 80,
  widths: { dishes: 160, register: 100, food: 100, chicken: 150, drinks: 130, beer: 90, glasses: 150 },
};

/**
 * The registers' power in the festival tent: the black power strip (like the
 * one in the box) on the bench under the box's table, between where the two
 * cables come down; the plugs (`plug`: round, `h` high) down in its
 * sockets; the cables' way (`route`: `beside` the boxes, hanging down `ease`
 * beside them and bending `bend` round onto the tarp (each bend drawn with
 * `arcSteps` points), lying `settle` above it, round its back edge, down
 * behind the tarp hanging there and in under the table `below` its frames'
 * lower rails, the two cables `apart`), and the strip's own cord (`out` from
 * the strip along the bench, round its back edge, down and `away` along the
 * floor).
 */
const POWER = {
  plug: { r: 1.85, h: 3.2 },
  route: { beside: 3, past: 2, ease: 1.5, bend: 3, arcSteps: 6, settle: 0.1, below: 4, apart: 3 },
  cord: { out: 6, away: 120 },
};

/**
 * The green cloth threaded along the rafters of every binder: `width` wide
 * (wrapping the rafter), hanging `band` below it and sagging `drop` more
 * between the points it is tied up at, every `swag` (drawn with `steps`
 * points per swag).
 */
const DRAPE = { width: 30, band: 6, drop: 22, swag: 100, steps: 8 };

/**
 * The folding LED lamps along the ridge (as in the photo): two of them, each
 * at a binder (they can only be fastened there, not between two): one at the
 * `fromFront`th binder from the counter's end wall, the other at the
 * `fromBack`th from the stage's; each hanging from a `hook` (a ring `r` round of `wire`) under
 * the ridge on a chain of `links` (each `l` long, `w` wide, of `wire`, one
 * every `pitch`, turned every other way, drawn with `steps` points round);
 * under it a round black `cap`, the black `body` (`w` square, `h` high) with an
 * `led` face on each side (`w` × `h`, `t` thick), the black `hub` under it with
 * its `knob`; folded out from the hub `arms` LED tubes, one to each of the
 * tent's front, back, left and right (`l` long, `r` round, slanting up and out
 * by `slant` from upright, a black `cap` on each end, `rim`
 * thicker than the tube), and
 * the yellow `cable` (`r` round) from the hub, hanging `droop` below it, up to
 * the hook and `along` the ridge.
 */
const LAMP = {
  fromFront: 1,
  fromBack: 3,
  hook: { r: 2, wire: 0.5 },
  chain: { links: 18, l: 4, w: 2.2, wire: 0.35, pitch: 3.1, steps: 12 },
  cap: { r: 9, t: 1.5 },
  body: { w: 8, h: 24 },
  led: { w: 6, h: 21, t: 0.4 },
  hub: { r: 5.5, h: 4 },
  knob: { r: 1.5, h: 3 },
  arms: { count: 4, l: 30, r: 2.2, slant: 0.7, cap: 2.5, rim: 0.4 },
  cable: { r: 0.5, droop: 8, along: 150 },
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
export function post(
  name: string,
  material: BoxMaterial,
  at: FloorSpot,
  from: number,
  to: number,
  radius: number,
): BoxPart {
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
export function ellipsoid(name: string, material: BoxMaterial, bottom: Vec3, r: number, h: number): BoxPart {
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
 * The top board of a beer table or bench: `joint` shorter than its length, so
 * a joint shows between two joined end to end.
 *
 * @param name - its name
 * @param look - its look
 * @param at - its middle on the floor
 * @param size - its length (w), thickness (h) and depth (d)
 * @param top - its upper face (y)
 * @returns the board
 */
function topBoard(name: string, look: BoxMaterial, at: FloorSpot, size: Size, top: number): BoxPart {
  return {
    name,
    material: look,
    grain: "x",
    size: { ...size, w: size.w - BEER_SET.joint },
    position: { x: at.x, y: top - size.h / 2, z: at.z },
  };
}

/**
 * A beer table: its top one board from end to end, on its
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
  return [
    topBoard(`${prefix}-top-board`, look, at, { w: table.w, h: table.top, d: table.d }, tableTop),
    ...frames(prefix, at, table.w, table.d, tableTop - table.top, table.frame),
  ];
}

/**
 * The beer table under the box: its top at the box's floor, reaching right far
 * enough for the second register beside the box.
 *
 * @returns its parts
 */
function boxTable(): BoxPart[] {
  return beerTable("table", { x: LAYOUT.counter.shift, z: 0 });
}

/**
 * The chair in front of the box (or of the second register: nobody on it).
 *
 * @param prefix - the start of its parts' names
 * @param x - its middle across
 * @returns its parts
 */
function chair(prefix = "chair", x = 0): BoxPart[] {
  const { z, seat, legRadius, legInset, backTop, slat } = CHAIR;
  const legX = seat.w / 2 - legInset;
  const legZ = seat.d / 2 - legInset;
  return [
    {
      kind: "flat",
      name: `${prefix}-seat`,
      material: "beechWood",
      thickness: seat.top,
      outline: roundedRectangle(seat.w, seat.d, seat.corner, seat.arcSteps),
      position: { x, y: SEAT_TOP - seat.top / 2, z },
    },
    ...[-1, 1].flatMap((side) => [
      post(
        `${prefix}-leg-${side}-front`,
        "beechWood",
        { x: x + side * legX, z: z - legZ },
        FESTIVAL_FLOOR,
        SEAT_TOP - seat.top,
        legRadius,
      ),
      // the back legs go on up and carry the backrest
      post(
        `${prefix}-leg-${side}-back`,
        "beechWood",
        { x: x + side * legX, z: z + legZ },
        FESTIVAL_FLOOR,
        backTop,
        legRadius,
      ),
    ]),
    ...[slat.low, slat.high].map((y, i): BoxPart => ({
      name: `${prefix}-slat-${i + 1}`,
      material: "beechWood",
      size: { w: 2 * legX, h: slat.h, d: slat.d },
      position: { x, y, z: z + legZ },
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
 * Where an arm's elbow is: halfway from the shoulder to the wrist, sagging
 * below the line between them and sticking out a little to the side.
 *
 * @param shoulder - where the arm comes from
 * @param wrist - where the forearm ends
 * @param sag - how far the elbow sags below the line from shoulder to wrist
 * @returns the elbow
 */
function elbowOf(shoulder: Vec3, wrist: Vec3, sag: number): Vec3 {
  return {
    x: (shoulder.x + wrist.x) / 2 + Math.sign(shoulder.x) * PERSON.arm.out,
    y: (shoulder.y + wrist.y) / 2 - sag,
    z: (shoulder.z + wrist.z) / 2,
  };
}

/**
 * Where my hands are: the right palm before the monitor's screen (the index
 * finger on it), the left lying flat on the table beside the box (its
 * middle on the table's top).
 *
 * @returns the right palm's middle and the left hand's place on the table
 */
function handPlaces(): { palm: Vec3; rest: Vec3 } {
  const { hand } = PERSON;
  const { point, out } = screenTouch();
  const boxLeft = modelBounds(BOX_PARTS.filter((p) => p.name === "side-left")).min.x;
  return {
    palm: moved(point, [out, hand.palmLift]),
    rest: { x: boxLeft - hand.flat.out, y: 0, z: hand.flat.z },
  };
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
  const elbow = elbowOf(shoulder, wrist, sag);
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
  const { palm } = handPlaces();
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
  const { rest } = handPlaces();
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
    // dressed like the staff: a white T-shirt, black trousers
    smooth("person-shirt", "sumupWhite", "shirt"),
    smooth("person-trousers", "black", "trousers"),
    ...pieces.flatMap((p) => p.parts),
  ];
}

/** The drinks served: a Maß of beer, or a bottle of cola, spezi or apple spritzer. */
export type DrinkKind = "beer" | "cola" | "spezi" | "apple";

/** What's in each bottle, and the color of its cap and label. */
const BOTTLE_LOOKS: Record<Exclude<DrinkKind, "beer">, { drink: BoxMaterial; cap: BoxMaterial }> = {
  cola: { drink: "cola", cap: "tagRed" },
  spezi: { drink: "spezi", cap: "pennantYellow" },
  apple: { drink: "appleSpritzer", cap: "tagGreen" },
};

/**
 * The bottles: cola in a 0.33 l one, spezi and apple spritzer in 0.5 l ones
 * (`r` round, `h` high to the top of the neck, rounding in at `shoulder` to
 * the `neck`; the `cap` on it; a `label` round it; the drink in it up to
 * `fill`; the glass `wall` thick, its bottom's edge rounded by `edge`).
 */
const BOTTLES = {
  small: { r: 3.2, h: 21, shoulder: 13, neck: { r: 1.3, from: 16 }, label: { from: 6, to: 11 }, fill: 12 },
  half: { r: 3.6, h: 24, shoulder: 15, neck: { r: 1.4, from: 18 }, label: { from: 7, to: 13 }, fill: 14 },
  cap: { r: 1.5, h: 1 },
  wall: 0.4,
  edge: 0.3,
  over: 0.1,
};

/**
 * A drink standing at a point: a Maß of beer, or a bottle with the drink in it.
 *
 * @param name - the start of its parts' names
 * @param kind - which drink
 * @param at - where its bottom stands
 * @returns its parts
 */
export function drink(name: string, kind: DrinkKind, at: Vec3): BoxPart[] {
  if (kind === "beer") return mug(name, at);
  const bottle = kind === "cola" ? BOTTLES.small : BOTTLES.half;
  const { r, h, shoulder, neck, label, fill } = bottle;
  const { cap, wall, edge, over } = BOTTLES;
  const look = BOTTLE_LOOKS[kind];
  return [
    {
      kind: "lathe",
      name: `${name}-bottle`,
      material: "mugGlass",
      axis: "y",
      profile: [
        { r: 0, along: 0 },
        { r: r - edge, along: 0 },
        { r, along: edge },
        { r, along: shoulder },
        { r: neck.r, along: neck.from },
        { r: neck.r, along: h },
        { r: 0, along: h },
      ],
      position: at,
    },
    {
      kind: "lathe",
      name: `${name}-drink`,
      material: look.drink,
      axis: "y",
      profile: [
        { r: 0, along: wall },
        { r: r - wall, along: wall },
        { r: r - wall, along: fill },
        { r: 0, along: fill },
      ],
      position: at,
    },
    {
      kind: "lathe",
      name: `${name}-label`,
      material: look.cap,
      axis: "y",
      profile: [
        { r: 0, along: label.from },
        { r: r + over, along: label.from },
        { r: r + over, along: label.to },
        { r: 0, along: label.to },
      ],
      position: at,
    },
    {
      kind: "cylinder",
      name: `${name}-cap`,
      material: look.cap,
      axis: "y",
      radius: cap.r,
      length: cap.h,
      position: { ...at, y: at.y + h + cap.h / 2 },
    },
  ];
}

/**
 * A beer mug standing at a point.
 *
 * @param name - the mug's name
 * @param at - where its bottom stands
 * @param full - whether there is beer in it (or it is empty)
 * @returns its parts
 */
export function mug(name: string, at: Vec3, full = true): BoxPart[] {
  const { r, h, wall, bottom, edge, fill, dome, dimples, handle, lens: shape, crown } = MUG;
  const inside = r - wall;
  // a small round lens of glass (drawn with few points: there are many of them)
  const lens = (k: number, middle: Vec3): BoxPart => ({
    kind: "lathe",
    name: `${name}-dimple-${k}`,
    material: "mugGlass",
    axis: "y",
    profile: shape.map((q) => ({ r: q.r * dimples.r, along: q.along * dimples.r })),
    position: { x: middle.x, y: middle.y - dimples.r, z: middle.z },
  });
  const beer: BoxPart[] = [
    {
      kind: "lathe",
      name: `${name}-beer`,
      material: "beer",
      axis: "y",
      profile: [
        { r: 0, along: bottom },
        { r: inside, along: bottom },
        { r: inside, along: fill },
        { r: 0, along: fill },
      ],
      position: at,
    },
    // the foam's crown: from the beer up to the rim, a little dome over it
    {
      kind: "lathe",
      name: `${name}-foam`,
      material: "foam",
      axis: "y",
      profile: [
        { r: 0, along: fill },
        { r: inside, along: fill },
        { r: inside, along: h },
        { r: inside * crown.r, along: h + dome * crown.up },
        { r: 0, along: h + dome },
      ],
      position: at,
    },
  ];
  return [
    // the glass: its thick bottom and its wall, open at the top
    {
      kind: "lathe",
      name: `${name}-glass`,
      material: "mugGlass",
      axis: "y",
      profile: [
        { r: 0, along: 0 },
        { r: r - edge, along: 0 },
        { r, along: edge },
        { r, along: h },
        { r: inside, along: h },
        { r: inside, along: bottom },
        { r: 0, along: bottom },
      ],
      position: at,
    },
    ...Array.from({ length: dimples.rows * dimples.around }, (_, k) => {
      const row = Math.floor(k / dimples.around);
      // every other row turned by half a step, like the glass's pattern
      const angle = ((k % dimples.around) + (row % 2) / 2) * ((2 * Math.PI) / dimples.around);
      const out = r + dimples.out - dimples.r;
      return lens(k + 1, {
        x: at.x + out * Math.cos(angle),
        y: at.y + dimples.from + row * dimples.every,
        z: at.z + out * Math.sin(angle),
      });
    }),
    ...(full ? beer : []),
    {
      kind: "tube",
      name: `${name}-handle`,
      material: "mugGlass",
      radius: handle.r,
      points: [
        { x: r - handle.r, y: h - handle.top, z: 0 },
        { x: r + handle.out * handle.bend, y: h - handle.top + handle.r / 2, z: 0 },
        { x: r + handle.out, y: h - handle.top - handle.r * 2, z: 0 },
        { x: r + handle.out, y: h - handle.bottom + handle.r * 2, z: 0 },
        { x: r + handle.out * handle.bend, y: h - handle.bottom - handle.r / 2, z: 0 },
        { x: r - handle.r, y: h - handle.bottom, z: 0 },
      ],
      position: at,
    },
  ];
}

/**
 * A beer table set standing round the origin: the table with its two
 * benches (the drinks stand where guests sit: see the people).
 *
 * @returns its parts
 */
function beerSet(): BoxPart[] {
  const { bench } = BEER_SET;
  const benchTop = FESTIVAL_FLOOR + bench.h;
  const benches = [-1, 1].flatMap((side): BoxPart[] => {
    const middle = { x: 0, z: side * bench.apart };
    const prefix = `beer-set-bench-${side < 0 ? "back" : "front"}`;
    return [
      topBoard(`${prefix}-top`, "tableWood", middle, { w: bench.w, h: bench.top, d: bench.d }, benchTop),
      ...frames(prefix, middle, bench.w, bench.d, benchTop - bench.top, bench.frame),
    ];
  });
  return [...beerTable("beer-set-table", { x: 0, z: 0 }), ...benches];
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
export function block(name: string, material: BoxMaterial, middle: Vec3, size: Size): BoxPart {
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
 * How high the middle of a purlin under the roof is: it lies against the
 * roof's canvas, no gap, its upper edge towards the eaves right under it.
 *
 * @param x - its middle across the tent
 * @param size - how thick it is (square)
 * @returns the height of its middle
 */
function purlinMiddle(x: number, size: number): number {
  return FESTIVAL_FLOOR + roofHeight(x + (x > TENT_MIDDLE.x ? 1 : -1) * (size / 2)) - size / 2;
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
  const { gathered, roofSeam } = TENT;
  /**
   * The rail over one roof slope where two fields' canvases meet.
   *
   * @param s - the slope: -1 the left one, 1 the right one
   * @param k - at which binder
   * @returns the rail
   */
  const seam = (s: number, k: number): BoxPart => {
    const under = { x: s < 0 ? left : right, y: eaves + canvas };
    const ridgeTop = { x: mid, y: top + canvas };
    const over = [ridgeTop, under].map((p) => ({ ...p, y: p.y + roofSeam.h }));
    const outline = [under, ridgeTop, ...over];
    // (the first and the last one flush with the roof's ends)
    const ends = d / 2 - roofSeam.w / 2;
    const z = Math.max(-ends, Math.min(ends, d / 2 - k * step));
    return {
      kind: "section",
      name: `tent-roof-seam-${k}-${s < 0 ? "left" : "right"}`,
      material: "crateGrey",
      thickness: roofSeam.w,
      outline: s < 0 ? outline : outline.reverse(),
      position: { x: 0, y: 0, z: TENT_MIDDLE.z + z },
    };
  };
  // the side walls' open fields (the others' tarps hang spread out from the pipes, see `sideTarpHalf`): there
  // the two halves are drawn aside along the pipe to both edges as entrances, hanging from it bunched, their
  // rings close together
  const { ring } = TENT.sideTarp;
  const eyelet = FESTIVAL_FLOOR + SIDE_TARP_TOP - ring.in;
  const loop = (FESTIVAL_FLOOR + RAIL_HEIGHT + TENT.rail.r + ring.over - eyelet) / 2;
  const sides = [left - RAIL_OUT, right + RAIL_OUT].flatMap((x, i) => {
    const side = i === 0 ? "left" : "right";
    return OPEN_FIELDS.flatMap((k): BoxPart[] => {
      const z = TENT.end - (k + 1 / 2) * step;
      return [-1, 1].flatMap((s, j): BoxPart[] => {
        const bunch = z + s * (step / 2 - TENT.binder.d / 2 - gathered.top);
        return [
          {
            kind: "lathe",
            name: `tent-gathered-${side}-${k}-${j + 1}`,
            material: "tentCanvas",
            axis: "y",
            // gathered at the edge of the field: full under the pipe, tied in a little lower, flaring at the floor
            profile: [
              { r: 0, along: 0 },
              { r: gathered.foot, along: 0 },
              { r: gathered.waist, along: gathered.tie },
              { r: gathered.top, along: SIDE_TARP_TOP - gathered.top },
              { r: gathered.top, along: SIDE_TARP_TOP },
              { r: 0, along: SIDE_TARP_TOP },
            ],
            position: { x, y: FESTIVAL_FLOOR, z: bunch },
          },
          ...Array.from({ length: ring.count }, (_, n): BoxPart => {
            const ringZ = bunch + ((n + 1 / 2) / ring.count - 1 / 2) * 2 * gathered.top;
            return {
              kind: "tube",
              name: `tent-drawn-ring-${side}-${k}-${j + 1}-${n + 1}`,
              material: "metal",
              radius: ring.wire,
              points: Array.from({ length: ring.steps + 1 }, (_p, at) => {
                const angle = (at / ring.steps) * 2 * Math.PI;
                return { x: x + loop * Math.sin(angle), y: eyelet + loop - loop * Math.cos(angle), z: ringZ };
              }),
              position: ORIGIN,
            };
          }),
        ];
      });
    });
  });
  return [
    block(
      "tent-floor",
      "gravel",
      { x: mid, y: FESTIVAL_FLOOR - TENT.sink - floor / 2, z: TENT_MIDDLE.z },
      { w, h: floor, d },
    ),
    ...sides,
    // over the kitchen the gable is canvas up to the eaves and clear above, letting the daylight in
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
      // (below the eaves the end walls' tarps hang from their pipes like the side walls', see `sideTarpSpots`)
      outline: [
        { x: -w / 2, y: wall },
        { x: w / 2, y: wall },
        { x: 0, y: ridge },
      ],
      position: { x: mid, y: FESTIVAL_FLOOR, z: TENT.end - d },
    },
    roof(-1),
    roof(1),
    ...Array.from({ length: FIELDS + 1 }, (_, k) => [seam(-1, k), seam(1, k)]).flat(),
  ];
}

/**
 * One half of a side wall's tarp in a field (see `TENT.sideTarp`, as in the
 * photo), round the origin, its width along x, its outside towards +z: the
 * white sheet from the floor to just under the pipe (plain outside, as in the
 * aerial photos, faint stripes inside), and along its top the rings
 * round the pipe, each through an eyelet in a dark patch.
 *
 * @returns its parts
 */
function sideTarpHalf(): BoxPart[] {
  const { stripe, ring, patch } = TENT.sideTarp;
  const half = TENT.binder.step / 2;
  const pitch = half / stripe.count;
  const grey = pitch / 2;
  const top = FESTIVAL_FLOOR + SIDE_TARP_TOP;
  const middle = FESTIVAL_FLOOR + SIDE_TARP_TOP / 2;
  // each ring from its eyelet up round the pipe
  const eyelet = top - ring.in;
  const radius = (FESTIVAL_FLOOR + RAIL_HEIGHT + TENT.rail.r + ring.over - eyelet) / 2;
  const every = half / ring.count;
  return [
    block("tent-wall-sheet", "tentCanvas", { x: 0, y: middle, z: 0 }, { w: half, h: SIDE_TARP_TOP, d: TENT.canvas }),
    ...Array.from({ length: stripe.count }, (_, i) =>
      block(
        `tent-wall-stripe-${i + 1}-inside`,
        "tentStripeFaint",
        { x: -half / 2 + i * pitch + grey / 2, y: middle, z: -(TENT.canvas + stripe.proud) / 2 },
        { w: grey, h: SIDE_TARP_TOP, d: stripe.proud },
      ),
    ),
    ...Array.from({ length: ring.count }, (_, i): BoxPart[] => {
      const x = -half / 2 + (i + 1 / 2) * every;
      return [
        block(
          `tent-wall-patch-${i + 1}`,
          "tarpGreen",
          { x, y: top - patch.s / 2, z: 0 },
          { w: patch.s, h: patch.s, d: TENT.canvas + 2 * patch.proud },
        ),
        {
          kind: "tube",
          name: `tent-wall-ring-${i + 1}`,
          material: "metal",
          radius: ring.wire,
          points: Array.from({ length: ring.steps + 1 }, (_p, step) => {
            const angle = (step / ring.steps) * 2 * Math.PI;
            return { x, y: eyelet + radius - radius * Math.cos(angle), z: radius * Math.sin(angle) };
          }),
          position: ORIGIN,
        },
      ];
    }).flat(),
  ];
}

/**
 * What closes the two halves of a wall's tarp in a field's middle (see
 * `TENT.sideTarp.closure`, as in the photo), round the origin, its outside
 * towards +z: outside only the one half's edge lapping over the other's
 * (white); inside (-z) a dark green band along the inner tarp's edge and,
 * one over the other, the fasteners: a rectangular metal staple of the outer
 * tarp coming in through an eyelet of the inner one, the inner one's tab put
 * through it from above.
 *
 * @returns its parts
 */
function sideTarpClosure(): BoxPart[] {
  const { closure, stripe } = TENT.sideTarp;
  const { overlap, edge, proud, every, staple, eyelet, tab } = closure;
  const from = FESTIVAL_FLOOR + closure.up;
  const to = FESTIVAL_FLOOR + SIDE_TARP_TOP - closure.below;
  // the flap lies on the other half; the inner tarp's face is that far inside, with its stripes
  const under = TENT.canvas / 2;
  const face = -under - stripe.proud;
  const tall = { y: FESTIVAL_FLOOR + SIDE_TARP_TOP / 2, h: SIDE_TARP_TOP };
  // the fasteners up the overlap, beside the band along the inner tarp's edge
  const x = -(edge + overlap) / 2;
  return [
    block(
      "tent-wall-closure-flap",
      "tentCanvas",
      { x: -overlap / 2, y: tall.y, z: under + proud / 2 },
      { w: overlap, h: tall.h, d: proud },
    ),
    block(
      "tent-wall-closure-edge",
      "tentStripe",
      { x: -edge / 2, y: tall.y, z: face - proud / 2 },
      { w: edge, h: tall.h, d: proud },
    ),
    ...Array.from({ length: Math.floor((to - from) / every) + 1 }, (_, i): BoxPart[] => {
      const y = to - i * every;
      const name = `tent-wall-closure-${i + 1}`;
      return [
        block(`${name}-eyelet`, "metal", { x, y, z: face - eyelet.t / 2 }, { w: eyelet.w, h: eyelet.h, d: eyelet.t }),
        {
          kind: "tube",
          name: `${name}-staple`,
          material: "metal",
          radius: staple.r,
          points: [
            { x: x - staple.w / 2, y, z: face },
            { x: x - staple.w / 2, y, z: face - staple.out },
            { x: x + staple.w / 2, y, z: face - staple.out },
            { x: x + staple.w / 2, y, z: face },
          ],
          position: ORIGIN,
        },
        block(
          `${name}-tab`,
          "tentStripe",
          { x, y: y + tab.above - tab.l / 2, z: face - eyelet.t - (staple.out - eyelet.t - staple.r) / 2 },
          { w: tab.w, h: tab.l, d: tab.t },
        ),
      ];
    }).flat(),
  ];
}

/**
 * Where the walls' tarps hang: in every field of the side walls but the open
 * ones and in every field of the two end walls, under the pipes, two halves
 * and their closure in the middle.
 *
 * @returns the halves' and the closures' places
 */
function sideTarpSpots(): { halves: Placement[]; closures: Placement[] } {
  const { step } = TENT.binder;
  const quarter = Math.PI / 2;
  // each field: its middle, how its tarp is turned (its outside outwards) and the way along it
  const sides = [
    { x: TENT.side - RAIL_OUT, turn: -quarter },
    { x: TENT.side + TENT.w + RAIL_OUT, turn: quarter },
  ].flatMap((side) =>
    Array.from({ length: FIELDS }, (_, k) => k)
      .filter((k) => !OPEN_FIELDS.includes(k))
      .map((k) => ({ at: { x: side.x, y: 0, z: TENT.end - (k + 1 / 2) * step, turn: side.turn }, along: ALONG.back })),
  );
  // the end walls (behind the kitchen and behind the stage) alike, a field between every two gable posts
  const ends = [
    { z: TENT.end, turn: 0 },
    { z: TENT.end - TENT.d, turn: 2 * quarter },
  ].flatMap((end) =>
    Array.from({ length: Math.round(TENT.w / step) }, (_, k) => ({
      at: { x: TENT.side + (k + 1 / 2) * step, y: 0, z: end.z, turn: end.turn },
      along: ALONG.right,
    })),
  );
  const fields = [...sides, ...ends];
  return {
    halves: fields.flatMap((field) =>
      [-1, 1].map((s): Placement => ({
        ...field.at,
        x: field.at.x + (s * field.along.x * step) / 2 / 2,
        z: field.at.z + (s * field.along.z * step) / 2 / 2,
      })),
    ),
    closures: fields.map((field): Placement => field.at),
  };
}

/** The corners of a hexagon bolt head. */
const HEXAGON = 6;

/**
 * How high over the floor a tent post begins: on its steel shoe, over the foot's lug and eyes (see `TENT.foot`),
 * the foot on the gravel a little below the floor's level.
 */
const POST_STAND = TENT.foot.t + TENT.foot.lug.h + TENT.foot.shoe.gap + TENT.foot.shoe.h - TENT.sink;

/**
 * Where the tent's posts stand: the binders' at both side walls and the
 * gables' at both ends.
 *
 * @returns each foot's name and place
 */
function tentFeet(): { name: string; at: FloorSpot }[] {
  const { w, d, binder, gablePosts } = TENT;
  const left = TENT.side;
  const count = Math.round(d / binder.step) + 1;
  return [
    ...Array.from({ length: count }, (_, k) => TENT.end - k * binder.step).flatMap((z, k) => [
      { name: `post-foot-binder-${k}-left`, at: { x: left + binder.w / 2, z } },
      { name: `post-foot-binder-${k}-right`, at: { x: left + w - binder.w / 2, z } },
    ]),
    ...[
      { name: "front", z: TENT.end - binder.d },
      { name: "back", z: TENT.end - d + binder.d },
    ].flatMap((end) =>
      Array.from({ length: gablePosts }, (_, i) => ({
        name: `post-foot-gable-${end.name}-${i + 1}`,
        at: { x: TENT_MIDDLE.x + (i - (gablePosts - 1) / 2) * binder.step, z: end.z },
      })),
    ),
  ];
}

/**
 * The steel foot under a tent post (see `TENT.foot`, as in the photos): a
 * square concrete pad in the ground, on it its
 * base plate, nailed down through its holes; the upright lug
 * with its two eyes in the plate's middle; the post's steel shoe over it, its
 * tongue down between the eyes, and the pin through eyes and tongue (along
 * the binder: the binder was tilted up round it).
 *
 * @param name - the start of its parts' names
 * @param at - the post's middle on the floor
 * @returns its parts
 */
function postFoot(name: string, at: FloorSpot): BoxPart[] {
  const { w, d, t, hole, nail, lug, eye, shoe, pin, pad } = TENT.foot;
  // (it stands at the gravel's level, not on the boards: they are cut out round it)
  const ground = FESTIVAL_FLOOR - TENT.sink;
  const top = ground + t;
  const eyeY = top + lug.h - eye.r;
  const shoeBottom = top + lug.h + shoe.gap;
  const tongue = lug.w - 2 * eye.l;
  const holes = [-1, 1].flatMap((side) =>
    Array.from({ length: hole.count }, (_, i) => ({
      x: side * (w / 2 - hole.in),
      z: (i - (hole.count - 1) / 2) * ((d - 2 * hole.in) / (hole.count - 1)),
    })),
  );
  const steel = (part: string, x: number, radius: number, length: number, material: BoxMaterial): BoxPart => ({
    kind: "cylinder",
    name: `${name}-${part}`,
    material,
    axis: "x",
    radius,
    length,
    position: { x, y: eyeY, z: at.z },
  });
  return [
    block(
      `${name}-pad`,
      "concrete",
      { x: at.x, y: ground + pad.proud - pad.h / 2, z: at.z },
      { w: pad.s, h: pad.h, d: pad.s },
    ),
    {
      kind: "flat",
      name: `${name}-plate`,
      material: "steelSheet",
      thickness: t,
      outline: rectangle(w, d),
      holes: holes.map((middle) =>
        Array.from({ length: hole.steps }, (_, i) => {
          const angle = -(i / hole.steps) * 2 * Math.PI;
          return { x: middle.x + hole.r * Math.cos(angle), z: middle.z + hole.r * Math.sin(angle) };
        }),
      ),
      position: { x: at.x, y: ground + t / 2, z: at.z },
    },
    // the ground nails' big hexagon heads on the holes
    ...holes.map((middle, i): BoxPart => ({
      kind: "flat",
      name: `${name}-nail-${i + 1}`,
      material: "metal",
      thickness: nail.h,
      outline: Array.from({ length: HEXAGON }, (_, k) => {
        const angle = (k / HEXAGON) * 2 * Math.PI;
        return { x: nail.r * Math.cos(angle), z: nail.r * Math.sin(angle) };
      }),
      position: { x: at.x + middle.x, y: top + nail.h / 2, z: at.z + middle.z },
    })),
    // (the hole through its middle: for a wind brace's eye bolt)
    {
      kind: "section",
      name: `${name}-lug`,
      material: "steelSheet",
      thickness: lug.t,
      outline: rectangleXY(-lug.w / 2, lug.w / 2, -(lug.h - eye.r) / 2, (lug.h - eye.r) / 2),
      holes: [
        Array.from({ length: lug.bore.steps }, (_, i) => ({
          x: lug.bore.r * Math.cos((i * 2 * Math.PI) / lug.bore.steps),
          y: lug.bore.r * Math.sin((i * 2 * Math.PI) / lug.bore.steps),
        })),
      ],
      position: { x: at.x, y: top + (lug.h - eye.r) / 2, z: at.z },
    },
    ...[-1, 1].map((s, i) => steel(`eye-${i + 1}`, at.x + (s * (lug.w - eye.l)) / 2, eye.r, eye.l, "steelSheet")),
    // the post's shoe: a block closing its end, its tongue and the tongue's eye down between the foot's two
    block(
      `${name}-shoe`,
      "steelSheet",
      { x: at.x, y: shoeBottom + shoe.h / 2, z: at.z },
      { w: shoe.w, h: shoe.h, d: shoe.d },
    ),
    block(
      `${name}-tongue`,
      "steelSheet",
      { x: at.x, y: (eyeY + shoeBottom) / 2, z: at.z },
      { w: tongue, h: shoeBottom - eyeY, d: lug.t },
    ),
    steel("tongue-eye", at.x, eye.r, tongue, "steelSheet"),
    // the pin through all three, its head at one end
    steel("pin", at.x, pin.r, lug.w + 2 * pin.over, "metal"),
    steel("pin-head", at.x - lug.w / 2 - pin.over - pin.head.l / 2, pin.head.r, pin.head.l, "metal"),
  ];
}

/**
 * An end of a wind brace: where its eye bolt goes into the steel's face, which
 * way (along z) the field lies, and how thick the steel is there.
 */
interface BraceEnd {
  /** The bolt's hole in the face towards the field. */
  at: Vec3;
  /** Towards the field along z: 1 or -1. */
  field: number;
  /** How thick what the bolt goes through is (along z). */
  through: number;
}

/**
 * A steel rod of the wind bracing between two binders (see `TENT.brace`): at
 * each end an eye bolt - its ring before the steel (a binder's profile, a
 * foot's lug), its thread through it, a hexagon nut on the back - and the rod
 * with a hook at both ends, hooked into the two rings.
 *
 * @param name - the rod's name (the start of the other parts' names)
 * @param from - its one end
 * @param to - its other end
 * @returns its parts
 */
function windBrace(name: string, from: BraceEnd, to: BraceEnd): BoxPart[] {
  const { eye, bolt, nut, hook } = TENT.brace;
  // the rings' middles, and their far sides (the hooks' bends go round those)
  const middle = (end: BraceEnd): Vec3 => ({ ...end.at, z: end.at.z + end.field * (eye.neck + eye.r) });
  const far = (end: BraceEnd): Vec3 => ({ ...end.at, z: end.at.z + end.field * (eye.neck + 2 * eye.r) });
  const [a, b] = [far(from), far(to)];
  // the rod lies in the plane of z and `across` (level or up the wall, or up the roof's slope); the rings stand
  // square to it
  const reach = Math.hypot(b.x - a.x, b.y - a.y);
  const across = { x: (b.x - a.x) / reach, y: (b.y - a.y) / reach };
  const square = { x: -across.y, y: across.x };
  const length = Math.hypot(reach, b.z - a.z);
  // along the rod, and square to it in its plane
  const along: Vec3 = { x: (b.x - a.x) / length, y: (b.y - a.y) / length, z: (b.z - a.z) / length };
  const beside: Vec3 = {
    x: (-across.x * (b.z - a.z)) / length,
    y: (-across.y * (b.z - a.z)) / length,
    z: reach / length,
  };
  const off = (q: Vec3, u: number, n: number): Vec3 => ({
    x: q.x + u * along.x + n * beside.x,
    y: q.y + u * along.y + n * beside.y,
    z: q.z + u * along.z + n * beside.z,
  });
  // a hook's bend round the ring's wire: half a turn, from the rod's side through the ring to the other
  const bend = eye.wire + TENT.bracing;
  const turn = Array.from({ length: hook.steps + 1 }, (_, i) => (i * Math.PI) / hook.steps);
  const hexagon = Array.from({ length: HEXAGON }, (_, i) => ({
    x: nut.r * Math.cos((i * 2 * Math.PI) / HEXAGON),
    y: nut.r * Math.sin((i * 2 * Math.PI) / HEXAGON),
  }));
  const eyes = [from, to].flatMap((end, k): BoxPart[] => {
    const c = middle(end);
    return [
      {
        kind: "tube",
        name: `${name}-eye-${k + 1}`,
        material: "stainless",
        radius: eye.wire,
        points: Array.from({ length: eye.steps + 1 }, (_, i) => {
          const angle = (i * 2 * Math.PI) / eye.steps;
          return {
            x: c.x + eye.r * Math.sin(angle) * square.x,
            y: c.y + eye.r * Math.sin(angle) * square.y,
            z: c.z - end.field * eye.r * Math.cos(angle),
          };
        }),
        position: ORIGIN,
      },
      {
        kind: "cylinder",
        name: `${name}-eye-${k + 1}-bolt`,
        material: "stainless",
        axis: "z",
        radius: bolt.r,
        length: eye.neck + end.through + bolt.over,
        position: { ...end.at, z: end.at.z + (end.field * (eye.neck - end.through - bolt.over)) / 2 },
      },
      {
        kind: "section",
        name: `${name}-eye-${k + 1}-nut`,
        material: "stainless",
        thickness: nut.h,
        outline: hexagon,
        position: { ...end.at, z: end.at.z - end.field * (end.through + nut.h / 2) },
      },
    ];
  });
  return [
    {
      kind: "tube",
      name,
      material: "stainless",
      radius: TENT.bracing,
      points: [
        off(a, hook.back, -bend),
        ...turn.map((t) => off(a, -bend * Math.sin(t), -bend * Math.cos(t))),
        off(a, hook.back, bend),
        off(b, -hook.back, bend),
        ...turn.map((t) => off(b, bend * Math.sin(t), bend * Math.cos(t))),
        off(b, -hook.back, -bend),
      ],
      position: ORIGIN,
    },
    ...eyes,
  ];
}

/**
 * The tent's aluminum frame: a binder every 5 m (two posts, two rafters),
 * purlins along the eaves and the ridge, three gable posts and a beam at the
 * eaves at each end, a steel foot under every post, and steel wind bracing
 * crossing the roof's end fields.
 *
 * @returns its parts
 */
function tentFrame(): BoxPart[] {
  const { w, d, wall, ridge, binder, purlin, gablePosts } = TENT;
  const left = TENT.side;
  const right = TENT.side + w;
  const mid = TENT_MIDDLE.x;
  const eaves = FESTIVAL_FLOOR + wall;
  const top = FESTIVAL_FLOOR + ridge;
  // the posts begin on their feet's shoes, a little over the floor
  const stand = FESTIVAL_FLOOR + POST_STAND;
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
    section(`tent-binder-${k}-post-left`, rectangleXY(left, left + binder.w, stand, eaves), z),
    section(`tent-binder-${k}-post-right`, rectangleXY(right - binder.w, right, stand, eaves), z),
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
  // the purlins joining the binders: at both eaves, under the ridge, and on each roof slope three more
  // between them, evenly
  const eaveX = { left: left + binder.w / 2, right: right - binder.w / 2 };
  const slopes = (["left", "right"] as const).flatMap((side) =>
    Array.from({ length: TENT.slopePurlins }, (_, k) => {
      const x = eaveX[side] + ((k + 1) / (TENT.slopePurlins + 1)) * (mid - eaveX[side]);
      const size = TENT.slopePurlin;
      return { name: `${side}-${k + 1}`, x, y: purlinMiddle(x, size), size };
    }),
  );
  const purlins = [
    // at the eaves over the tarps' pipes, a little further out
    { name: "left", x: left - RAIL_OUT - TENT.eaveOut, y: eaves - purlin / 2, size: purlin },
    { name: "right", x: right + RAIL_OUT + TENT.eaveOut, y: eaves - purlin / 2, size: purlin },
    { name: "ridge", x: mid, y: purlinMiddle(mid, purlin), size: purlin },
    ...slopes,
  ].map((p) =>
    block(`tent-purlin-${p.name}`, "stainless", { x: p.x, y: p.y, z: TENT_MIDDLE.z }, { w: p.size, h: p.size, d }),
  );
  // along the side walls' tops a round pipe outside the posts, on a bracket at each: the tarps hang from it
  const rails = [
    { name: "left", x: left - RAIL_OUT },
    { name: "right", x: right + RAIL_OUT },
  ].flatMap((rail): BoxPart[] => [
    {
      kind: "cylinder",
      name: `tent-rail-${rail.name}`,
      material: "stainless",
      axis: "z",
      radius: TENT.rail.r,
      length: d,
      position: { x: rail.x, y: FESTIVAL_FLOOR + RAIL_HEIGHT, z: TENT_MIDDLE.z },
    },
    ...binderZ.map((z, k) =>
      block(
        `tent-rail-bracket-${rail.name}-${k}`,
        "steelSheet",
        { x: (rail.x + (rail.name === "left" ? left : right)) / 2, y: FESTIVAL_FLOOR + RAIL_HEIGHT, z },
        { w: RAIL_OUT, h: TENT.rail.bracket.h, d: TENT.rail.bracket.t },
      ),
    ),
  ]);
  // and one along each end wall's top, for its tarps
  const endRails = [
    { name: "front", z: TENT.end },
    { name: "back", z: TENT.end - d },
  ].map((rail): BoxPart => ({
    kind: "cylinder",
    name: `tent-rail-${rail.name}`,
    material: "stainless",
    axis: "x",
    radius: TENT.rail.r,
    length: w,
    position: { x: mid, y: FESTIVAL_FLOOR + RAIL_HEIGHT, z: rail.z },
  }));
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
        rectangleXY(x - binder.w / 2, x + binder.w / 2, stand, FESTIVAL_FLOOR + roofHeight(x) - binder.w),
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
  // wind bracing: two diagonals in each roof half of both end fields, under the rafters' tops, each rod hooked
  // into an eye bolt through the rafter at the eaves' end and at the ridge's
  const fields = [
    { name: "front", from: binderZ[0], to: binderZ[1] },
    { name: "back", from: binderZ[count - 2], to: binderZ[count - 1] },
  ];
  /**
   * An end of a brace at a binder: on the face (of its profile, or of its foot's lug) towards the other binder.
   *
   * @param x - where across
   * @param y - how high
   * @param z - the binder
   * @param other - the other binder
   * @param through - how thick the steel is there
   * @returns the end
   */
  const braceEnd = (x: number, y: number, z: number, other: number, through = binder.d): BraceEnd => {
    const field = Math.sign(other - z);
    return { at: { x, y, z: z + (field * through) / 2 }, field, through };
  };
  const { brace } = TENT;
  const underRoof = (x: number): number => FESTIVAL_FLOOR + roofHeight(x) - binder.w + brace.in;
  const braces = fields.flatMap((field) =>
    [
      { name: "left", eave: left + brace.eave, ridge: mid - brace.ridge },
      { name: "right", eave: right - brace.eave, ridge: mid + brace.ridge },
    ].flatMap((half) =>
      [
        [field.from, field.to],
        [field.to, field.from],
      ].flatMap(([z0, z1], i) =>
        windBrace(
          `tent-bracing-${field.name}-${half.name}-${i + 1}`,
          braceEnd(half.eave, underRoof(half.eave), z0, z1),
          braceEnd(half.ridge, underRoof(half.ridge), z1, z0),
        ),
      ),
    ),
  );
  // and crossed in the side walls of both end fields, from the posts' feet up to the eaves, in the posts' middle:
  // the lower eye bolt through the hole in the middle of the foot's upright lug, not through the post
  const { foot } = TENT;
  const lugHole = FESTIVAL_FLOOR - TENT.sink + foot.t + (foot.lug.h - foot.eye.r) / 2;
  const wallBraces = fields.flatMap((field) =>
    [
      { name: "left", x: left + binder.w / 2 },
      { name: "right", x: right - binder.w / 2 },
    ].flatMap((wallSide) =>
      [
        [field.from, field.to],
        [field.to, field.from],
      ].flatMap(([z0, z1], i) =>
        windBrace(
          `tent-bracing-wall-${field.name}-${wallSide.name}-${i + 1}`,
          braceEnd(wallSide.x, lugHole, z0, z1, foot.lug.t),
          braceEnd(wallSide.x, eaves - binder.w, z1, z0),
        ),
      ),
    ),
  );
  // a steel foot under every post: the binders' and the gables'
  const feet = tentFeet().flatMap((foot) => postFoot(foot.name, foot.at));
  return [...binders, ...purlins, ...rails, ...endRails, ...gables, ...feet, ...braces, ...wallBraces];
}

/**
 * The arched windows in the right side wall (towards the car park; the left one,
 * towards the site trailer, is plain canvas), two side by side in every
 * field's panel, each with a cross of bars.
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
  // in the tarp, which hangs a little outside the posts
  const x = TENT.side + TENT.w + RAIL_OUT;
  return Array.from({ length: FIELDS }, (_, k) => TENT.end - (k + 1 / 2) * binder.step).flatMap((middle, k) =>
    [-1, 1].flatMap((way, n): BoxPart[] => {
      // none in the open fields, nor in the end fields (their walls are braced)
      if (OPEN_FIELDS.includes(k) || k === 0 || k === FIELDS - 1) return [];
      const name = `tent-window-${k}-right-${n + 1}`;
      const z = middle + way * win.apart;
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
export interface Placement extends Vec3 {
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
    // its power cable does not lie out: in the tent it runs to the power strip under the table
    p.cable === undefined &&
    (p.display ?? "lid") === "lid" &&
    p.lid === undefined &&
    p.chainLink === undefined &&
    p.swingsWithCover !== true,
);

/** The waiters' registers: like the box, but their customer displays stowed inside. */
const WAITER_REGISTER_PARTS: readonly BoxPart[] = BOX_PARTS.filter(
  (p) =>
    !p.name.startsWith("sumup-") &&
    (p.printer ?? "closed") === "closed" &&
    (p.holder ?? "mounted") === "mounted" &&
    p.cable === undefined &&
    (p.display ?? "inside") === "inside" &&
    p.lid === undefined &&
    p.chainLink === undefined &&
    p.swingsWithCover !== true,
);

/**
 * The second register on the box's table, on the tarp: right of the box
 * (towards the food; the box is the outer one, at the counter's end), as far
 * from the table's middle as the box is (the two spread over the one table).
 */
const SECOND_REGISTER: Placement = (() => {
  const b = modelBounds(REGISTER_PARTS);
  return { x: 2 * LAYOUT.counter.shift - (b.min.x + b.max.x), y: LAYOUT.counter.tarp.top, z: 0 };
})();

/** Where the counter's last table ends (x): `wallGap` before the side wall. */
const COUNTER_END = TENT.side + TENT.w - LAYOUT.counter.wallGap;

/** The food counter's tables (without the box's): the food's and the chicken's. */
const COUNTER_TABLES = FOOD_TABLES + LAYOUT.counter.chickenTables;

/**
 * Middle (x) of one of the counter's tables, counting the box's table as 0:
 * the food's tables joined to it in a row up to the gable post, the chicken's
 * tables up to the side wall (a gap between them).
 *
 * @param k - which table
 * @returns its middle
 */
function counterX(k: number): number {
  const { w } = BEER_SET.table;
  return k <= FOOD_TABLES ? LAYOUT.counter.shift + k * w : COUNTER_END - (COUNTER_TABLES - k + 1 / 2) * w;
}

/**
 * The food counter: beer tables in a row from the box's table to the side
 * wall (the food's joined to it up to the end wall's gable post, the chicken's
 * at the side wall), under green tarps hanging down their front. On the table right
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
  const front = -table.d / 2 - tarp.over;
  const lastFood = COUNTER_TABLES - LAYOUT.counter.chickenTables;
  /**
   * A green tarp over some of the tables: on top, hanging down their front
   * and over their back edge.
   *
   * @param name - the start of its parts' names
   * @param first - the first table under it
   * @param last - the last
   * @returns its parts
   */
  const cover = (name: string, first: number, last: number): BoxPart[] => {
    const from = counterX(first) - table.w / 2 - tarp.over;
    const to = counterX(last) + table.w / 2 + tarp.over;
    const x = (from + to) / 2;
    return [
      block(
        `${name}-top`,
        "tarpGreen",
        { x, y: surface - tarp.top / 2, z: 0 },
        { w: to - from, h: tarp.top, d: table.d + 2 * tarp.over },
      ),
      block(
        `${name}-front`,
        "tarpGreen",
        { x, y: (surface + FESTIVAL_FLOOR + tarp.hem) / 2, z: front - tarp.top / 2 },
        { w: to - from, h: surface - FESTIVAL_FLOOR - tarp.hem, d: tarp.top },
      ),
      block(
        `${name}-back`,
        "tarpGreen",
        { x, y: surface - tarp.back / 2, z: -front + tarp.top / 2 },
        { w: to - from, h: tarp.back, d: tarp.top },
      ),
    ];
  };
  const dishes = (k: number, x: number): BoxPart[] => {
    const spots = Array.from({ length: food.count }, (_, i) => x + (i - (food.count - 1) / 2) * food.every);
    const chicken = k >= lastFood;
    // only before those serving: at some of the food's tables, at the chicken's first
    const served = chicken ? k === lastFood : k >= food.after && k < food.after + food.tables;
    return (served ? spots : []).flatMap((at, i) =>
      dish(`food-${k + 1}`, i + 1, chicken ? "chicken" : i % 2 === 0 ? "sausage" : "fries", {
        x: at,
        y: surface,
        z: food.z,
      }),
    );
  };
  const tables = Array.from({ length: COUNTER_TABLES }, (_, k) => counterX(k + 1)).flatMap((x, k): BoxPart[] => [
    ...beerTable(`counter-${k + 1}`, { x, z: 0 }),
    ...dishes(k, x),
  ]);
  return [
    ...tables,
    ...cover("counter-tarp", 0, lastFood),
    ...cover("counter-tarp-chicken", lastFood + 1, COUNTER_TABLES),
  ];
}

/** A dish as it is served: a sausage with fries on a plate, half a chicken on a plate, or a tray of fries. */
export type DishKind = "sausage" | "chicken" | "fries";

/**
 * A dish standing at a point (see {@link LAYOUT}'s `food`): its plate (or
 * tray) and what is on it.
 *
 * @param prefix - the start of its parts' names
 * @param n - its number (the end of its parts' names)
 * @param kind - which dish
 * @param at - where its bottom stands
 * @returns its parts
 */
export function dish(prefix: string, n: number, kind: DishKind, at: Vec3): BoxPart[] {
  const { food } = LAYOUT.counter;
  const name = (part: string): string => `${prefix}-${part}-${n}`;
  const pile = (bottom: number): BoxPart =>
    ellipsoid(name("fries"), "fries", { ...at, y: bottom }, food.fries.r, food.fries.h);
  if (kind === "fries") {
    return [block(name("tray"), "paper", { ...at, y: at.y + food.tray.h / 2 }, food.tray), pile(at.y + food.tray.h)];
  }
  const onPlate = at.y + food.plate.h;
  const plate: BoxPart = {
    kind: "cylinder",
    name: name("plate"),
    material: "sumupWhite",
    axis: "y",
    radius: food.plate.r,
    length: food.plate.h,
    position: { ...at, y: at.y + food.plate.h / 2 },
  };
  if (kind === "chicken") {
    return [plate, ellipsoid(name("chicken"), "chickenBrown", { ...at, y: onPlate }, food.chicken.r, food.chicken.h)];
  }
  return [
    plate,
    {
      kind: "cylinder",
      name: name("sausage"),
      material: "sausage",
      axis: "x",
      radius: food.sausage.r,
      length: food.sausage.length,
      position: { ...at, y: onPlate + food.sausage.r, z: at.z - food.sausage.off },
    },
    pile(onPlate),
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
  return (counterX(first) + counterX(last)) / 2;
}

/** Middle (x) of the dish trailer, and of the table in a row with it: `gap` beside its open side. */
const TRAILER_MIDDLE = TENT.side + LAYOUT.trailer.fromSide + LAYOUT.trailer.d / 2;
const RETURN_TABLE = TRAILER_MIDDLE + LAYOUT.trailer.d / 2 + LAYOUT.returns.gap + BEER_SET.table.w / 2;

/** Where the signs over the food counter hang (x): over their part of the counter, and over the dishes' table. */
const COUNTER_SIGNS = {
  register: counterMiddle(0, 0),
  food: counterMiddle(1, COUNTER_TABLES - LAYOUT.counter.chickenTables),
  chicken: counterMiddle(COUNTER_TABLES - LAYOUT.counter.chickenTables + 1, COUNTER_TABLES),
  // over the table beside the dish trailer
  dishes: RETURN_TABLE,
};

/**
 * A beer bench stowed under a table: its top board on its folding frames.
 *
 * @param prefix - the start of its parts' names
 * @param at - its middle on the floor
 * @returns its parts
 */
function stowedBench(prefix: string, at: FloorSpot): BoxPart[] {
  const { bench } = BEER_SET;
  const seat = FESTIVAL_FLOOR + bench.h;
  return [
    topBoard(`${prefix}-top`, "tableWood", at, { w: bench.w, h: bench.top, d: bench.d }, seat),
    ...frames(prefix, at, bench.w, bench.d, seat - bench.top, bench.frame),
  ];
}

/**
 * Benches under the food counter's tables (and the box's), hidden behind the
 * tarp from the hall.
 *
 * @returns their parts
 */
function counterBenches(): BoxPart[] {
  return Array.from({ length: COUNTER_TABLES + 1 }, (_, k) =>
    stowedBench(`under-bench-${k}`, { x: counterX(k), z: 0 }),
  ).flat();
}

/**
 * The wooden floor laid on the gravel, a little higher than the tent's floor
 * level (see `TENT.boards`): elements of single slats with air between them, on bearers across. Along the
 * food side from the counter's front towards the end wall - behind the counter laid across the tent, where
 * the dishes come back (towards the dish trailer's open side) turned a quarter, along the tent; none under
 * the dish trailer and from there to the side wall: gravel. And at the bar, beside the side wall over the
 * bar's depth, from the waiters' registers to the end of the wooden bar. No element is cut to fit: in the
 * strips along the walls where the posts' feet stand, planks lie instead: a single one from each foot to the
 * next, as wide as the strip.
 *
 * @returns their parts
 */
function floorBoards(): BoxPart[] {
  const { sink, boards, foot } = TENT;
  const { tarp } = LAYOUT.counter;
  const { element, joint, apart, crossAfter, slat, bearers } = boards;
  const to = FESTIVAL_FLOOR + boards.lift;
  const under = to - slat.t;
  const ground = FESTIVAL_FLOOR - sink;
  const foodFront = -BEER_SET.table.d / 2 - tarp.over - tarp.top;
  const barNear = BAR.near + BEER_SET.table.d;
  const barFar = BAR.far - LAYOUT.bar.lounge.fields * TENT.binder.step;
  // the dish trailer's open side: no floor under the trailer
  const trailerSide = TRAILER_MIDDLE + LAYOUT.trailer.d / 2;
  const pitch = slat.w + slat.gap;
  /** A stretch of the floor, or what is left free of it: from .. to across and along. */
  interface Area {
    /** Across, from. */
    x0: number;
    /** Across, to. */
    x1: number;
    /** Along, from. */
    z0: number;
    /** Along, to. */
    z1: number;
  }
  // what is left free round every post's foot (round its steel plate: its concrete pad is level with the
  // ground, the floor lies over it)
  const free = new Map(
    tentFeet().map(({ name, at }): [string, Area] => [
      name,
      {
        x0: at.x - foot.w / 2 - boards.footGap,
        x1: at.x + foot.w / 2 + boards.footGap,
        z0: at.z - foot.d / 2 - boards.footGap,
        z1: at.z + foot.d / 2 + boards.footGap,
      },
    ]),
  );
  const cuts = [...free.values()];
  /**
   * What is left free round a post's foot.
   *
   * @param name - the foot
   * @returns the stretch
   */
  const freeAt = (name: string): Area => {
    const found = free.get(name);
    if (!found) throw new Error(`the tent has no ${name}`);
    return found;
  };
  // the elements are not cut to fit round the feet: they lie beside the strips the feet stand in, along the
  // side walls and the end wall; in each strip one plank lies from foot to foot, as wide as the strip
  const left = freeAt("post-foot-binder-0-left").x1;
  const right = freeAt("post-foot-binder-0-right").x0;
  const back = freeAt("post-foot-gable-front-1").z0;
  /**
   * Pieces of wood, from a height up to another.
   *
   * @param name - the start of their names
   * @param grain - which way their grain runs
   * @param areas - where they lie
   * @param y0 - their underside
   * @param y1 - their top
   * @returns the parts
   */
  const wood = (name: string, grain: "x" | "z", areas: Area[], y0: number, y1: number): BoxPart[] =>
    areas.map((piece, i) => ({
      ...block(
        `${name}-${i + 1}`,
        "floorBoards",
        { x: (piece.x0 + piece.x1) / 2, y: (y0 + y1) / 2, z: (piece.z0 + piece.z1) / 2 },
        { w: piece.x1 - piece.x0, h: y1 - y0, d: piece.z1 - piece.z0 },
      ),
      grain,
    }));
  /**
   * The slats of a stretch, across it: only whole ones, counted from its one edge - as many as fit, or one
   * more, so that they reach its other edge.
   *
   * @param from - the stretch's near edge
   * @param until - its far edge
   * @param fromEnd - whether they are counted from the far edge (otherwise from the near one)
   * @param over - whether they reach the other edge (one more than fit)
   * @returns each slat's edges
   */
  const slats = (from: number, until: number, fromEnd: boolean, over: boolean): [number, number][] => {
    const fit = (until - from + slat.gap) / pitch;
    return Array.from({ length: over ? Math.ceil(fit) : Math.floor(fit) }, (_, k): [number, number] => {
      const start = fromEnd ? until - slat.w - k * pitch : from + k * pitch;
      return [start, start + slat.w];
    });
  };
  /**
   * How far slats lie across their stretch.
   *
   * @param rows - the slats
   * @returns from the first one's edge to the last one's
   */
  const reach = (rows: [number, number][]): [number, number] => [
    Math.min(...rows.map((row) => row[0])),
    Math.max(...rows.map((row) => row[1])),
  ];
  /**
   * A stretch of the floor: whole elements end to end along `grain`, their slats along them, their bearers
   * across under the slats.
   *
   * @param name - the start of its parts' names
   * @param grain - which way the elements and their slats run
   * @param starts - where each element begins, in turn
   * @param rows - its slats, across it
   * @returns its parts
   */
  const laid = (name: string, grain: "x" | "z", starts: number[], rows: [number, number][]): BoxPart[] => {
    // from .. to along the elements and across them, as a stretch of the floor
    const stretch = (along: [number, number], across: [number, number]): Area =>
      grain === "x"
        ? { x0: along[0], x1: along[1], z0: across[0], z1: across[1] }
        : { x0: across[0], x1: across[1], z0: along[0], z1: along[1] };
    // (a joint before an element that follows right away)
    const elements = starts.map((start, j): [number, number] => {
      const follows = j + 1 < starts.length && starts[j + 1] - start - element < joint;
      return [start, start + element - (follows ? joint : 0)];
    });
    const step = (element - joint - 2 * bearers.in - bearers.w) / (bearers.count - 1);
    return [
      ...wood(
        name,
        grain,
        elements.flatMap((along) => rows.map((row) => stretch(along, row))),
        under,
        to,
      ),
      ...wood(
        `${name}-bearer`,
        grain === "x" ? "z" : "x",
        elements.flatMap(([from]) =>
          Array.from({ length: bearers.count }, (_, i) =>
            stretch([from + bearers.in + i * step, from + bearers.in + i * step + bearers.w], reach(rows)),
          ),
        ),
        ground,
        under,
      ),
    ];
  };
  /**
   * The planks in a strip the feet stand in: a single board from each foot to the next, as wide as the strip.
   *
   * @param name - the start of their names
   * @param grain - which way the strip and its planks run
   * @param strip - the strip
   * @returns the planks
   */
  const planks = (name: string, grain: "x" | "z", strip: Area): BoxPart[] => {
    const [a0, a1, c0, c1] =
      grain === "x" ? [strip.x0, strip.x1, strip.z0, strip.z1] : [strip.z0, strip.z1, strip.x0, strip.x1];
    // what the feet leave free, as seen along the strip and across it
    const gaps = cuts
      .map((cut) =>
        grain === "x"
          ? { from: cut.x0, to: cut.x1, near: cut.z0, far: cut.z1 }
          : { from: cut.z0, to: cut.z1, near: cut.x0, far: cut.x1 },
      )
      .filter((gap) => gap.to > a0 && gap.from < a1)
      .sort((a, b) => a.from - b.from);
    // (the plank ends before a foot and the next one begins behind it)
    const stops = gaps.filter((gap) => gap.far > c0 && gap.near < c1);
    const starts = [a0, ...stops.map((gap) => gap.to)];
    const ends = [...stops.map((gap) => gap.from), a1];
    return wood(
      name,
      grain,
      starts.flatMap((from, n): Area[] => {
        const until = ends[n];
        const lying = grain === "x" ? { x0: from, x1: until, z0: c0, z1: c1 } : { x0: c0, x1: c1, z0: from, z1: until };
        return until > from ? [lying] : [];
      }),
      ground,
      to,
    );
  };
  // behind the counter: across the tent, an element to each field from the far side wall's strip, its slats
  // from the end wall's strip to the counter's front
  // (a little apart from the planks, and the turned element from the others: seen as laid on their own)
  // From the chicken grill's side two elements lie end to end; then room is left for just one plank across,
  // which lies there; the other elements follow behind it
  const plankWide = TENT.side + TENT.w - right;
  const crossPlank = right - apart - crossAfter * element - apart - plankWide;
  const foodStarts = Array.from({ length: TENT.gablePosts }, (_, k) =>
    k < crossAfter ? right - apart - (k + 1) * element : crossPlank - apart - (k + 1 - crossAfter) * element,
  ).reverse();
  const foodFrom = foodStarts[0];
  // (the counter's tables stand across the tent's middle line along z)
  const tableBack = BEER_SET.table.d / 2;
  const foodRows = slats(foodFront, back - apart, true, true);
  // where the dishes come back: turned a quarter, one element along the tent from the food floor's front edge, its
  // slats from the food's floor towards the dish trailer's open side (stopping before it)
  const returnRows = slats(trailerSide, foodFrom - apart, true, false);
  // at the bar: along the tent beside the side wall's strip, as many slats as it takes to reach under the
  // bar's tables
  const barRows = slats(left + apart, BAR.front, false, true);
  const barCount = Math.round((barNear - barFar) / element);
  return [
    // (no plank behind it at the end wall: its front edge in line with the food's floor)
    ...laid("floor-boards-return", "z", [reach(foodRows)[0]], returnRows),
    ...laid("floor-boards-food", "x", foodStarts, foodRows),
    ...laid(
      "floor-boards-bar",
      "z",
      Array.from({ length: barCount }, (_, k) => barFar + k * element),
      barRows,
    ),
    // the plank across between the food's elements: three boards end to end, a joint between two - a short
    // one under the counter's table, the rest in two halves
    ...wood(
      "floor-boards-plank-cross",
      "z",
      [
        [reach(foodRows)[0], tableBack],
        [tableBack + joint, (tableBack + back - apart) / 2],
        [(tableBack + back - apart) / 2 + joint, back - apart],
      ].map(([z0, z1]) => ({ x0: crossPlank, x1: crossPlank + plankWide, z0, z1 })),
      ground,
      to,
    ),
    // the planks between the feet: along the end wall, along the far side wall, and along the bar's side wall
    ...planks("floor-boards-plank-end", "x", { x0: foodFrom, x1: right, z0: back, z1: TENT.end }),
    ...planks("floor-boards-plank-side", "z", {
      x0: right,
      x1: TENT.side + TENT.w,
      z0: reach(foodRows)[0],
      z1: TENT.end,
    }),
    ...planks("floor-boards-plank-bar", "z", {
      x0: TENT.side,
      x1: left,
      z0: barFar,
      z1: barFar + barCount * element,
    }),
  ];
}

/**
 * A big black 240 l waste bin on two wheels, empty: its hollow body narrowing
 * towards the bottom (four walls and a floor), a rim round its top, the ledge
 * it is lifted by at its front, the lid open (flipped over, hanging down
 * behind its back on its hinges), the handle's bar on its brackets at its
 * back over the wheels (see
 * {@link LAYOUT}).
 *
 * @param name - the start of its parts' names
 * @param at - the middle of its footprint
 * @param turned - whether its back (wheels and handle) is towards -x (otherwise towards +z)
 * @returns its parts
 */
function wasteBin(name: string, at: FloorSpot, turned = false): BoxPart[] {
  const { w, d, h, bottom, lid, wheel, handle, wall, rim, lip, bracket, hub, hinge, edge } = LAYOUT.returns.bin;
  const tall = h - lid.t;
  const top = FESTIVAL_FLOOR + tall;
  // across its width, and from its middle towards its back: along x and z, or turned along z and -x
  const across = turned ? "z" : "x";
  const place = (side: number, back: number): Vec3 =>
    turned ? { x: at.x - back, y: 0, z: at.z + side } : { x: at.x + side, y: 0, z: at.z + back };
  // its body's front and back face (the lid reaches `over` behind it) and half its width at the top
  const front = -d / 2;
  const back = d / 2 - lid.over;
  const half = w / 2 - lid.over;
  const depth = back - front;
  const middle = (front + back) / 2;
  // behind the body: the handle's bar, and the open lid hanging behind it
  const bar = d / 2 + handle.r;
  const hanging = d / 2 + 2 * handle.r + lid.t / 2;
  /**
   * A slab standing on the floor: its outline seen from the front, so thick
   * from front to back.
   *
   * @param part - the end of its name
   * @param outline - its outline (across, up from the floor)
   * @param thick - how thick it is
   * @param behind - its middle from the bin's middle towards its back
   * @returns the part
   */
  const slab = (part: string, outline: { side: number; y: number }[], thick: number, behind: number): BoxPart =>
    turned
      ? {
          kind: "profile",
          name: `${name}-${part}`,
          material: "black",
          thickness: thick,
          outline: outline.map(({ side, y }) => ({ y, z: side })),
          position: { ...place(0, behind), y: FESTIVAL_FLOOR },
        }
      : {
          kind: "section",
          name: `${name}-${part}`,
          material: "black",
          thickness: thick,
          outline: outline.map(({ side, y }) => ({ x: side, y })),
          position: { ...place(0, behind), y: FESTIVAL_FLOOR },
        };
  /**
   * A block of the bin.
   *
   * @param part - the end of its name
   * @param middleAt - its middle: across, towards the back, and its height
   * @param middleAt.side - across
   * @param middleAt.behind - towards the back
   * @param middleAt.y - its height
   * @param size - how wide (across), high and deep (front to back) it is
   * @param size.side - across
   * @param size.h - high
   * @param size.deep - front to back
   * @returns the part
   */
  const piece = (
    part: string,
    middleAt: { side: number; behind: number; y: number },
    size: { side: number; h: number; deep: number },
  ): BoxPart =>
    block(
      `${name}-${part}`,
      "black",
      { ...place(middleAt.side, middleAt.behind), y: middleAt.y },
      { w: turned ? size.deep : size.side, h: size.h, d: turned ? size.side : size.deep },
    );
  /**
   * A round bar lying across the bin.
   *
   * @param part - the end of its name
   * @param material - what it is made of
   * @param middleAt - its middle: across, towards the back, and its height
   * @param middleAt.side - across
   * @param middleAt.behind - towards the back
   * @param middleAt.y - its height
   * @param radius - how thick it is
   * @param length - how long it is
   * @returns the part
   */
  const rod = (
    part: string,
    material: BoxMaterial,
    middleAt: { side: number; behind: number; y: number },
    radius: number,
    length: number,
  ): BoxPart => ({
    kind: "cylinder",
    name: `${name}-${part}`,
    material,
    axis: across,
    radius,
    length,
    position: { ...place(middleAt.side, middleAt.behind), y: middleAt.y },
  });
  const trapezoid = [
    { side: -bottom / 2, y: 0 },
    { side: bottom / 2, y: 0 },
    { side: half, y: tall },
    { side: -half, y: tall },
  ];
  // a side wall, leaning out towards the top
  const sideWall = (s: number): { side: number; y: number }[] => {
    const outline = [
      { side: (s * bottom) / 2, y: 0 },
      { side: s * (bottom / 2 - wall), y: 0 },
      { side: s * (half - wall), y: tall },
      { side: s * half, y: tall },
    ];
    return s < 0 ? outline : outline.reverse();
  };
  const sides = [
    { s: -1, which: "left" },
    { s: 1, which: "right" },
  ];
  const rimY = top - rim.h / 2;
  const rimIn = (wall - rim.out) / 2;
  return [
    // the body: hollow and empty, its four walls and its floor
    slab("body-front", trapezoid, wall, front + wall / 2),
    slab("body-back", trapezoid, wall, back - wall / 2),
    ...sides.map(({ s, which }) => slab(`body-${which}`, sideWall(s), depth, middle)),
    piece(
      "body-floor",
      { side: 0, behind: middle, y: FESTIVAL_FLOOR + wall / 2 },
      { side: bottom, h: wall, deep: depth },
    ),
    // the rim round its top, standing out a little
    piece(
      "rim-front",
      { side: 0, behind: front + rimIn, y: rimY },
      { side: 2 * (half + rim.out), h: rim.h, deep: wall + rim.out },
    ),
    piece(
      "rim-back",
      { side: 0, behind: back - rimIn, y: rimY },
      { side: 2 * (half + rim.out), h: rim.h, deep: wall + rim.out },
    ),
    ...sides.map(({ s, which }) =>
      piece(
        `rim-${which}`,
        { side: s * (half - rimIn), behind: middle, y: rimY },
        { side: wall + rim.out, h: rim.h, deep: depth },
      ),
    ),
    // the ledge at its front the truck lifts it by
    piece(
      "lip",
      { side: 0, behind: front - lip.out / 2, y: top - lip.below - lip.h / 2 },
      { side: lip.w, h: lip.h, deep: lip.out },
    ),
    // the lid open: flipped right over, hanging down behind the back (and the handle), its thicker front edge
    // at the bottom now, on its two hinges at the top
    piece("lid", { side: 0, behind: hanging, y: top + lid.t - d / 2 }, { side: w, h: d, deep: lid.t }),
    piece(
      "lid-edge",
      { side: 0, behind: hanging + edge.t / 2, y: top + lid.t - d + edge.h / 2 },
      { side: w, h: edge.h, deep: lid.t + edge.t },
    ),
    ...sides.map(({ s, which }) =>
      rod(
        `hinge-${which}`,
        "black",
        { side: s * (half - hinge.in), behind: bar, y: top + lid.t / 2 },
        hinge.r,
        hinge.l,
      ),
    ),
    // the handle's bar on its two brackets
    rod("handle", "black", { side: 0, behind: bar, y: top - handle.below }, handle.r, 2 * half),
    ...sides.map(({ s, which }) =>
      piece(
        `handle-bracket-${which}`,
        { side: s * (half - bracket.in), behind: (back + bar) / 2, y: top - handle.below },
        { side: bracket.w, h: bracket.h, deep: bar - back },
      ),
    ),
    // the two wheels right beside the body (their axle hidden in it), a hub cap on each
    ...sides.map(({ s, which }) =>
      rod(
        `wheel-${which}`,
        "black",
        { side: s * (bottom / 2 + wheel.w / 2), behind: d / 2 - wheel.r, y: FESTIVAL_FLOOR + wheel.r },
        wheel.r,
        wheel.w,
      ),
    ),
    ...sides.map(({ s, which }) =>
      rod(
        `hub-${which}`,
        "charcoal",
        { side: s * (bottom / 2 + wheel.w + hub.t / 2), behind: d / 2 - wheel.r, y: FESTIVAL_FLOOR + wheel.r },
        hub.r,
        hub.t,
      ),
    ),
  ];
}

/**
 * The table in a row with the dish trailer, beside its open side, where the
 * dishes are given back (their sign over it): under a green tarp hanging down
 * its front, like the counter's; before the trailer's end towards the hall
 * two waste bins side by side.
 *
 * @returns their parts
 */
function returnTable(): BoxPart[] {
  const { tarp } = LAYOUT.counter;
  const { table } = BEER_SET;
  const x = RETURN_TABLE;
  const w = table.w + 2 * tarp.over;
  const surface = FESTIVAL_FLOOR + TABLE_HEIGHT;
  const front = -table.d / 2 - tarp.over;
  const { bin } = LAYOUT.returns;
  // the bins before the trailer's end towards the hall, `gap` from it, their handles towards it
  const binZ = TENT.end - LAYOUT.trailer.fromEnd - LAYOUT.trailer.w - bin.gap - bin.d / 2;
  const { plates } = LAYOUT.returns;
  const { plate } = LAYOUT.counter.food;
  const onTarp = surface + tarp.top;
  // what came back: a stack of empty plates and single ones
  const emptyPlate = (n: number, at: FloorSpot, up: number): BoxPart => ({
    kind: "cylinder",
    name: `return-plate-${n}`,
    material: "sumupWhite",
    axis: "y",
    radius: plate.r,
    length: plate.h,
    position: { x: x + at.x, y: onTarp + (up + 1 / 2) * plate.h, z: at.z },
  });
  const [stacked, ...single] = plates.at;
  return [
    ...Array.from({ length: plates.stack }, (_, i) => emptyPlate(i + 1, stacked, i)),
    ...single.map((at, i) => emptyPlate(plates.stack + i + 1, at, 0)),
    ...beerTable("return-table-1", { x, z: 0 }),
    ...[-1, 1].flatMap((s, k) =>
      wasteBin(`waste-bin-${k + 1}`, { x: TRAILER_MIDDLE + (s * (bin.w + bin.apart)) / 2, z: binZ }),
    ),
    block(
      "return-tarp-top",
      "tarpGreen",
      { x, y: surface + tarp.top / 2, z: 0 },
      { w, h: tarp.top, d: table.d + 2 * tarp.over },
    ),
    block(
      "return-tarp-front",
      "tarpGreen",
      { x, y: (surface + tarp.top + FESTIVAL_FLOOR + tarp.hem) / 2, z: front - tarp.top / 2 },
      { w, h: surface + tarp.top - FESTIVAL_FLOOR - tarp.hem, d: tarp.top },
    ),
    block(
      "return-tarp-back",
      "tarpGreen",
      { x, y: surface + tarp.top - tarp.back / 2, z: -front + tarp.top / 2 },
      { w, h: tarp.back, d: tarp.top },
    ),
  ];
}

/**
 * The white tables behind the food counter, laid out as an E: three arms
 * turned across (the last by the chicken grill), joined at their front ends
 * by two straight tables (its closed side towards the counter); in its two
 * bays the grill (towards the box) and the fryer, behind its front; a beer
 * bench stowed under each of the two at its front.
 *
 * @returns where the tables, the benches, the grill and the fryer stand (their middles)
 */
function whiteE(): { tables: Placement[]; benches: Placement[]; grill: FloorSpot; fryer: FloorSpot } {
  const { x, z, gap } = LAYOUT.counter.white;
  const { w, d } = BEER_SET.table;
  const { grill, fryer } = LAYOUT.kitchen;
  const arms = [2, 1, 0].map((i) => x - i * (w + d));
  const spine = z - w / 2 + d / 2;
  const bays = [0, 1].map((k) => arms[k] + d / 2 + w / 2);
  const inBay = (depth: number): number => spine + d / 2 + gap + depth / 2;
  const front = bays.map((at) => ({ x: at, y: 0, z: spine }));
  return {
    tables: [...arms.map((at) => ({ x: at, y: 0, z, turn: Math.PI / 2 })), ...front],
    benches: front,
    grill: { x: bays[0], z: inBay(grill.d) },
    fryer: { x: bays[1], z: inBay(fryer.d) },
  };
}

/**
 * The white tables beside the E: lengthwise right behind the sink's wooden
 * wall (on the dish trailer's side), the first before the end wall's gable
 * post, the others following on towards the counter; and one alone behind
 * the chicken's tables, turned across them as the E's arms, halfway between
 * the E and the chicken grill.
 *
 * @returns where they stand (their middles)
 */
function whiteSideTables(): Placement[] {
  const { z, gap, sink } = LAYOUT.counter.white;
  const { w, d } = BEER_SET.table;
  const wall = modelBounds(washBasin().filter((p) => p.name === "wash-basin-wall"));
  // (clear of the end wall's gable post there and its foot)
  const far = TENT.end - TENT.binder.d - TENT.foot.d / 2 - gap;
  // the one alone: halfway between the white E's last arm and the chicken grill
  const arm = LAYOUT.counter.white.x + d / 2;
  const grill = CHICKEN_GRILL.x - LAYOUT.kitchen.chicken.d / 2;
  return [
    ...Array.from({ length: sink }, (_, i) => ({
      x: wall.min.x - gap - d / 2,
      y: 0,
      z: far - (i + 1 / 2) * w,
      turn: Math.PI / 2,
    })),
    { x: (arm + grill) / 2, y: 0, z, turn: Math.PI / 2 },
  ];
}

/**
 * The food warmer on the white table by the chicken grill (see
 * `LAYOUT.counter.warmer`): a stainless tray along the table, a hood with
 * heat lamps on two end plates over it, plates of half chickens kept warm
 * under it.
 *
 * @returns its parts
 */
function chickenWarmer(): BoxPart[] {
  const { l, d, base, h, side, hood, lamp, plates, every } = LAYOUT.counter.warmer;
  const tables = whiteSideTables();
  const { x, z } = tables[tables.length - 1];
  const top = FESTIVAL_FLOOR + TABLE_HEIGHT + LAYOUT.counter.white.cover;
  const under = top + base + h;
  return [
    block("kitchen-warmer-tray", "stainless", { x, y: top + base / 2, z }, { w: d, h: base, d: l }),
    ...[-1, 1].map((s, k) =>
      block(
        `kitchen-warmer-side-${k + 1}`,
        "stainless",
        { x, y: top + base + h / 2, z: z + (s * (l - side)) / 2 },
        { w: d, h, d: side },
      ),
    ),
    block("kitchen-warmer-hood", "stainless", { x, y: under + hood / 2, z }, { w: d, h: hood, d: l }),
    ...[-1, 1].map((s, k) =>
      block(
        `kitchen-warmer-lamp-${k + 1}`,
        "bulb",
        { x: x + (s * lamp.apart) / 2, y: under - lamp.h / 2, z },
        { w: lamp.w, h: lamp.h, d: l - 2 * side },
      ),
    ),
    ...Array.from({ length: plates }, (_, i) =>
      dish("kitchen-warmer", i + 1, "chicken", { x, y: top + base, z: z + (i - (plates - 1) / 2) * every }),
    ).flat(),
  ];
}

/**
 * A white table: a beer table with a white wooden board laid on its top.
 *
 * @returns its parts, round the origin
 */
function whiteTable(): BoxPart[] {
  const { table } = BEER_SET;
  const { cover } = LAYOUT.counter.white;
  return [
    ...beerTable("white-table", { x: 0, z: 0 }),
    block(
      "white-table-cover",
      "tableWhite",
      { x: 0, y: FESTIVAL_FLOOR + TABLE_HEIGHT + cover / 2, z: 0 },
      { w: table.w, h: cover, d: table.d },
    ),
  ];
}

/** Where the chicken grill stands: the middle of its footprint, along the right side wall in front of its first window. */
const CHICKEN_GRILL: FloorSpot = {
  x: TENT.side + TENT.w - LAYOUT.kitchen.chicken.fromWall - LAYOUT.kitchen.chicken.d / 2,
  z: TENT.end - TENT.binder.step / 2,
};

/** The chicken grill's flue pipe where it goes out through the side wall: its height (y) and where along the tent (z). */
const FLUE = { y: FESTIVAL_FLOOR + LAYOUT.kitchen.chicken.h + LAYOUT.kitchen.chicken.flue.rise, z: CHICKEN_GRILL.z };

/**
 * A chicken on a spit (along z): its body round the spit, the legs up on one
 * side sticking out at its back, the wings at its sides.
 *
 * @param name - the start of its parts' names
 * @param axis - the spit's axis at the chicken's middle
 * @returns its parts
 */
function chickenOnSpit(name: string, axis: Vec3): BoxPart[] {
  const { r, length, leg, wing } = LAYOUT.kitchen.chicken.bird;
  const oval = (part: string, at: Vec3, radius: number, long: number): BoxPart => ({
    kind: "lathe",
    name: `${name}-${part}`,
    material: "chickenBrown",
    axis: "z",
    profile: Array.from({ length: PATH_STEPS + 1 }, (_, i) => {
      const angle = (i / PATH_STEPS) * Math.PI;
      return { r: radius * Math.sin(angle), along: (long / 2) * (1 - Math.cos(angle)) };
    }),
    position: at,
  });
  return [
    oval("body", { ...axis, z: axis.z - length / 2 }, r, length),
    ...[-1, 1].map((s, k) =>
      oval(
        `leg-${k + 1}`,
        { x: axis.x + s * leg.apart, y: axis.y + r - leg.up, z: axis.z + length / 2 - leg.length + leg.out },
        leg.r,
        leg.length,
      ),
    ),
    ...[-1, 1].map((s, k) =>
      oval(
        `wing-${k + 1}`,
        { x: axis.x + s * (r - wing.r / 2), y: axis.y, z: axis.z - length / 2 + wing.r },
        wing.r,
        wing.length,
      ),
    ),
  ];
}

/** A spit of the chicken grill, with the chickens on it: drawn apart, so it can turn about its axis. */
export interface Spit {
  /** What it is. */
  name: string;
  /** A point on its axis (it turns about z through it). */
  axis: Vec3;
  /** Its rod and its chickens. */
  parts: readonly BoxPart[];
}

/** The chicken grill's spits (see {@link LAYOUT}), the chickens on them, turning slowly about their axes. */
export const FESTIVAL_SPITS: readonly Spit[] = (() => {
  const { chicken } = LAYOUT.kitchen;
  // in the opening between the plain side and the control column
  const inner = chicken.w - chicken.side - chicken.control;
  const middle = CHICKEN_GRILL.z + (chicken.side - chicken.control) / 2;
  return Array.from({ length: chicken.spits }, (_, i): Spit => {
    const name = `kitchen-chicken-grill-spit-${i + 1}`;
    // staggered: one further to the front, the next further back, and so on
    const axis = {
      x: CHICKEN_GRILL.x + (i % 2 === 0 ? -1 : 1) * chicken.stagger,
      y: FESTIVAL_FLOOR + chicken.base + (i + 1 / 2) * chicken.every,
      z: middle,
    };
    const parts: BoxPart[] = [
      {
        kind: "cylinder",
        name: `${name}-rod`,
        material: "chrome",
        axis: "z",
        radius: chicken.rod,
        length: inner - 2 * chicken.wall,
        position: axis,
      },
      ...Array.from({ length: chicken.perSpit }, (_, j) =>
        chickenOnSpit(`${name}-chicken-${j + 1}`, {
          ...axis,
          z: axis.z + (j - (chicken.perSpit - 1) / 2) * ((inner - 2 * chicken.wall) / chicken.perSpit),
        }),
      ).flat(),
    ];
    // (the grill stands on the wooden floor)
    const { lift } = TENT.boards;
    return { name, axis: { ...axis, y: axis.y + lift }, parts: parts.map((p) => raised(p, lift)) };
  });
})();

/** How fast the spits turn: turns per second. */
export const FESTIVAL_SPIN = 0.12;

/**
 * The chicken grill (see {@link LAYOUT}), as in the photo: a tall stainless
 * cabinet on castors, open towards the kitchen between its plain side and
 * its control column with a gas knob for each spit; the opening free (no
 * bars across it), foil at its back, a drip tray under the lowest
 * spit; a hood with a sloping roof on it, the flue pipe from its top out
 * through the side wall (its spits:
 * {@link FESTIVAL_SPITS}).
 *
 * @returns its parts
 */
function chickenGrill(): BoxPart[] {
  const { w, d, h, base, wall, castor, side, control, knob, tray, hood, flue, spits, every } = LAYOUT.kitchen.chicken;
  const { x: cx, z: cz } = CHICKEN_GRILL;
  const floor = FESTIVAL_FLOOR;
  const front = cx - d / 2;
  const bottom = floor + 2 * castor.r;
  const top = floor + base;
  const under = floor + h - hood.rim - hood.roof;
  // the opening: between the plain side (towards the end wall's far side) and the control column
  const open = { from: cz - w / 2 + side, to: cz + w / 2 - control };
  const openZ = (open.from + open.to) / 2;
  const name = (part: string): string => `kitchen-chicken-grill-${part}`;
  const upright = (part: string, material: BoxMaterial, z: number, thick: number): BoxPart =>
    block(name(part), material, { x: cx, y: (top + under) / 2, z }, { w: d, h: under - top, d: thick });
  const eaves = under + hood.rim;
  const reach = d / 2 + hood.over;
  return [
    block(name("base"), "stainless", { x: cx, y: (bottom + top) / 2, z: cz }, { w: d, h: top - bottom, d: w }),
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz): BoxPart => ({
        kind: "cylinder",
        name: name(`castor-${sx < 0 ? "front" : "back"}-${sz < 0 ? "left" : "right"}`),
        material: "black",
        axis: "x",
        radius: castor.r,
        length: castor.w,
        position: { x: cx + sx * (d / 2 - castor.inset), y: floor + castor.r, z: cz + sz * (w / 2 - castor.inset) },
      })),
    ),
    // the plain side and the control column, a gas knob for each spit on its front
    upright("side", "stainless", cz - w / 2 + side / 2, side),
    upright("control", "stainless", cz + w / 2 - control / 2, control),
    ...Array.from({ length: spits }, (_, k): BoxPart => ({
      kind: "cylinder",
      name: name(`knob-${k + 1}`),
      material: "black",
      axis: "x",
      radius: knob.r,
      length: knob.d,
      position: { x: front - knob.d / 2, y: top + (k + 1 / 2) * every, z: cz + w / 2 - control / 2 },
    })),

    // foil at its back, the back's sheet behind it
    block(
      name("back"),
      "steelSheet",
      { x: cx + d / 2 - wall - wall / 2, y: (top + under) / 2, z: openZ },
      { w: wall, h: under - top, d: open.to - open.from },
    ),
    block(
      name("back-sheet"),
      "stainless",
      { x: cx + d / 2 - wall / 2, y: (top + under) / 2, z: cz },
      { w: wall, h: under - top, d: w },
    ),
    // the drip tray under the lowest spit
    block(
      name("drip-tray"),
      "stainless",
      { x: cx, y: top + tray.h / 2, z: openZ },
      { w: d - 2 * tray.inset, h: tray.h, d: open.to - open.from },
    ),
    // the hood: its rim reaching over the cabinet all round, the roof sloping up to its flat top
    block(
      name("hood"),
      "stainless",
      { x: cx, y: under + hood.rim / 2, z: cz },
      { w: 2 * reach, h: hood.rim, d: w + 2 * hood.over },
    ),
    {
      kind: "section",
      name: name("hood-roof"),
      material: "stainless",
      thickness: w + 2 * hood.over,
      outline: [
        { x: cx - reach, y: eaves },
        { x: cx + reach, y: eaves },
        { x: cx + hood.flat / 2, y: eaves + hood.roof },
        { x: cx - hood.flat / 2, y: eaves + hood.roof },
      ],
      position: { x: 0, y: 0, z: cz },
    },
    // the flue pipe: from the hood's top up, round an elbow and out through the canvas of the side wall
    {
      kind: "cylinder",
      name: name("flue-collar"),
      material: "stainless",
      axis: "y",
      radius: flue.collar.r,
      length: flue.collar.h,
      position: { x: cx, y: floor + h + flue.collar.h / 2, z: cz },
    },
    {
      kind: "tube",
      name: name("flue"),
      material: "stainless",
      radius: flue.r,
      points: [
        { x: cx, y: floor + h, z: cz },
        { x: cx, y: FLUE.y - flue.bend, z: cz },
        { x: cx + flue.bend, y: FLUE.y, z: cz },
        { x: TENT.side + TENT.w + flue.out, y: FLUE.y, z: cz },
      ],
      position: ORIGIN,
    },
  ];
}

/**
 * The two gas bottles beside the chicken grill along the wall (see
 * {@link LAYOUT}): each with its foot ring, collar and valve, a hose from each
 * valve to the changeover valve above them, one hose from it down behind the
 * grill to its back.
 *
 * @returns their parts
 */
function gasBottles(): BoxPart[] {
  const { gas, chicken } = LAYOUT.kitchen;
  const { r, h, foot, dome, collar, valve, hose, rise, changeover } = gas;
  const floor = FESTIVAL_FLOOR;
  const x = TENT.side + TENT.w - gas.fromWall - r;
  const first = CHICKEN_GRILL.z + chicken.w / 2 + gas.from + r;
  const zs = [first, first + gas.apart];
  const middle = first + gas.apart / 2;
  const shoulder = h - collar.h;
  const valveTop = floor + shoulder + valve.h;
  const changeoverY = floor + h + rise;
  const behind = CHICKEN_GRILL.x + chicken.d / 2 + (TENT.side + TENT.w - CHICKEN_GRILL.x - chicken.d / 2) / 2;
  const connect = CHICKEN_GRILL.z + chicken.w / 2 - gas.into;
  return [
    ...zs.flatMap((z, i): BoxPart[] => {
      const name = `kitchen-gas-bottle-${i + 1}`;
      return [
        {
          kind: "lathe",
          name,
          material: "pennantYellow",
          axis: "y",
          profile: [
            { r: 0, along: 0 },
            { r: foot.r, along: 0 },
            { r: foot.r, along: foot.h },
            { r, along: foot.flare },
            { r, along: shoulder - dome.from },
            { r: dome.r, along: shoulder - dome.to },
            { r: collar.r, along: shoulder },
            { r: 0, along: shoulder },
          ],
          position: { x, y: floor, z },
        },
        // the collar round the valve: a ring
        {
          kind: "lathe",
          name: `${name}-collar`,
          material: "pennantYellow",
          axis: "y",
          profile: [
            { r: collar.r - collar.t, along: 0 },
            { r: collar.r, along: 0 },
            { r: collar.r, along: collar.h },
            { r: collar.r - collar.t, along: collar.h },
            { r: collar.r - collar.t, along: 0 },
          ],
          position: { x, y: floor + shoulder, z },
        },
        {
          kind: "cylinder",
          name: `${name}-valve`,
          material: "chrome",
          axis: "y",
          radius: valve.r,
          length: valve.h,
          position: { x, y: floor + shoulder + valve.h / 2, z },
        },
        // up out of the collar and over to the changeover valve
        {
          kind: "tube",
          name: `kitchen-gas-hose-${i + 1}`,
          material: "rubber",
          radius: hose,
          points: [
            { x, y: valveTop, z },
            { x, y: floor + h + rise / 2, z },
            { x, y: changeoverY, z: (z + middle) / 2 },
            { x, y: changeoverY, z: middle + Math.sign(z - middle) * (changeover.d / 2) },
          ],
          position: ORIGIN,
        },
      ];
    }),
    block("kitchen-gas-changeover", "chrome", { x, y: changeoverY, z: middle }, changeover),
    // down between the bottles, along the wall behind the grill, into its back
    {
      kind: "tube",
      name: "kitchen-gas-hose-grill",
      material: "rubber",
      radius: hose,
      points: [
        { x, y: changeoverY - changeover.h / 2, z: middle },
        { x, y: floor + gas.run + rise, z: middle },
        { x: behind, y: floor + gas.run, z: middle - gas.from },
        { x: behind, y: floor + gas.run, z: connect + gas.into / 2 },
        { x: behind, y: floor + gas.run, z: connect },
        { x: CHICKEN_GRILL.x + chicken.d / 2 - chicken.wall, y: floor + gas.run, z: connect },
      ],
      position: ORIGIN,
    },
  ];
}

/**
 * The two fridges for the food against the tent's end wall (see
 * {@link LAYOUT}): stainless, each with its door and handle.
 *
 * @returns their parts
 */
function foodFridges(): BoxPart[] {
  const { w, d, h, door, handle, x, gap, fromEnd } = LAYOUT.kitchen.fridge;
  const z = TENT.end - fromEnd - d / 2;
  const y = FESTIVAL_FLOOR + h / 2;
  const doorZ = z - d / 2 - door / 2;
  return [0, 1].flatMap((i): BoxPart[] => {
    const at = x + i * (w + gap);
    const name = `kitchen-fridge-${i + 1}`;
    return [
      block(name, "stainless", { x: at, y, z }, { w, h, d }),
      block(`${name}-door`, "steelSheet", { x: at, y, z: doorZ }, { w: w - door, h: h - 2 * door, d: door }),
      {
        kind: "cylinder",
        name: `${name}-handle`,
        material: "chrome",
        axis: "y",
        radius: handle.r,
        length: handle.h,
        position: { x: at + w / 2 - handle.in, y: y + handle.up, z: doorZ - door / 2 - handle.out },
      },
    ];
  });
}

/**
 * A fire extinguisher (see `LAYOUT.kitchen.fire`, as in the photo): a red
 * powder bottle on its black boot, the brass valve with its gauge, the red
 * lever over the black grip towards the hall, the black hose from the valve
 * down its side into a clip.
 *
 * @param name - its parts' name
 * @param at - where it stands
 * @param side - the side its hose hangs on: 1 towards +x, -1 towards -x
 * @returns its parts
 */
function fireExtinguisher(name: string, at: FloorSpot, side: number): BoxPart[] {
  const { boot, body, neck, valve, gauge, lever, grip, hose } = LAYOUT.kitchen.fire;
  const floor = FESTIVAL_FLOOR;
  const shoulder = floor + body.h;
  const neckTop = shoulder + body.dome + neck.h;
  const valveTop = neckTop + valve.h;
  const hoseX = at.x + side * (body.r + hose.r);
  const clipY = floor + hose.clip.up;
  return [
    post(`${name}-boot`, "black", at, floor, floor + boot.h, boot.r),
    {
      kind: "lathe",
      name,
      material: "tagRed",
      axis: "y",
      profile: [
        { r: 0, along: 0 },
        { r: body.r, along: 0 },
        // the dome: a quarter ellipse from the body's side in to the neck
        ...Array.from({ length: body.steps + 1 }, (_, i) => {
          const angle = (i / body.steps) * (Math.PI / 2);
          return {
            r: neck.r + (body.r - neck.r) * Math.cos(angle),
            along: body.h - boot.h / 2 + body.dome * Math.sin(angle),
          };
        }),
        { r: neck.r, along: body.h - boot.h / 2 + body.dome + neck.h },
        { r: 0, along: body.h - boot.h / 2 + body.dome + neck.h },
      ],
      position: { x: at.x, y: floor + boot.h / 2, z: at.z },
    },
    post(`${name}-valve`, "brass", at, neckTop, valveTop, valve.r),
    {
      kind: "cylinder",
      name: `${name}-gauge`,
      material: "chrome",
      axis: "x",
      radius: gauge.r,
      length: gauge.t,
      position: { x: at.x - side * (valve.r + gauge.t / 2), y: neckTop + valve.h / 2, z: at.z },
    },
    // the lever from behind the valve out towards the hall, sloping up; the grip under it, level
    {
      name: `${name}-lever`,
      material: "tagRed",
      size: { w: lever.w, h: lever.t, d: lever.long },
      position: {
        x: at.x,
        y: valveTop + lever.t / 2 + (Math.sin(lever.slope) * (lever.long / 2 - lever.back)) / 2,
        z: at.z - lever.long / 2 + lever.back,
      },
      tilt: lever.slope,
    },
    block(
      `${name}-grip`,
      "black",
      { x: at.x, y: valveTop - grip.down, z: at.z - valve.r - grip.long / 2 },
      { w: grip.w, h: grip.t, d: grip.long },
    ),
    {
      kind: "tube",
      name: `${name}-hose`,
      material: "rubber",
      radius: hose.r,
      points: [
        { x: at.x + side * valve.r, y: neckTop + valve.h / 2, z: at.z },
        { x: at.x + side * (valve.r + hose.out), y: neckTop + valve.h / 2, z: at.z },
        { x: hoseX, y: shoulder + body.dome / 2 - hose.bow / 2, z: at.z },
        { x: hoseX, y: shoulder - hose.bow, z: at.z },
        { x: hoseX, y: clipY + hose.nozzle.l, z: at.z },
      ],
      position: ORIGIN,
    },
    post(
      `${name}-nozzle`,
      "black",
      { x: at.x + side * (body.r + hose.nozzle.r), z: at.z },
      clipY - hose.clip.h,
      clipY + hose.nozzle.l,
      hose.nozzle.r,
    ),
    block(
      `${name}-clip`,
      "black",
      { x: at.x + side * (body.r + hose.clip.w / 2), y: clipY, z: at.z },
      { w: hose.clip.w, h: hose.clip.h, d: hose.clip.d },
    ),
  ];
}

/**
 * The fire extinguishers behind the food counter (see `LAYOUT.kitchen.fire`):
 * their sign on the end wall's post beside the fridges, on its side towards
 * the hall, and under it the extinguishers side by side on the floor before
 * the post's foot.
 *
 * @returns their parts
 */
function fireStation(): BoxPart[] {
  const { sign, count, apart, gap, boot } = LAYOUT.kitchen.fire;
  const { binder, gablePosts, foot, boards } = TENT;
  const fridge = LAYOUT.kitchen.fridge;
  // the end wall's post nearest the fridges
  const posts = Array.from({ length: gablePosts }, (_, i) => TENT_MIDDLE.x + (i - (gablePosts - 1) / 2) * binder.step);
  const x = posts.reduce((best, at) => (Math.abs(at - fridge.x) < Math.abs(best - fridge.x) ? at : best));
  const postZ = TENT.end - binder.d;
  const face = postZ - binder.d / 2;
  const y = FESTIVAL_FLOOR + sign.up + sign.w / 2;
  const z = postZ - foot.d / 2 - boards.footGap - gap - boot.r;
  return [
    block("fire-sign", "sumupWhite", { x, y, z: face - sign.t / 2 }, { w: sign.w, h: sign.w, d: sign.t }),
    block(
      "fire-sign-face",
      "fireSign",
      { x, y, z: face - sign.t - sign.print / 2 },
      { w: sign.w, h: sign.w, d: sign.print },
    ),
    ...Array.from({ length: count }, (_, i) => {
      const side = i < count / 2 ? -1 : 1;
      return fireExtinguisher(`fire-extinguisher-${i + 1}`, { x: x + (i - (count - 1) / 2) * apart, z }, side);
    }).flat(),
  ];
}

/**
 * The double sink behind the registers (see {@link LAYOUT}): beside the post
 * of the end wall nearest them a wooden wall, in front of it a stainless
 * cabinet along the tent with two bowls in its top and one swivel tap
 * between them (turned over the first, it reaches the second as well), a
 * soap dispenser over each bowl on the wall; following on towards the counter
 * the lower single sink (see {@link singleBasin}).
 *
 * @returns its parts
 */
function washBasin(): BoxPart[] {
  const { long, deep, h, gap, bowl, tap, wall, soap } = LAYOUT.kitchen.basin;
  const { binder, gablePosts } = TENT;
  const box = modelBounds(BOX_PARTS);
  const boxX = (box.min.x + box.max.x) / 2;
  const posts = Array.from({ length: gablePosts }, (_, i) => TENT_MIDDLE.x + (i - (gablePosts - 1) / 2) * binder.step);
  const post = posts.reduce((best, at) => (Math.abs(at - boxX) < Math.abs(best - boxX) ? at : best));
  // the wall beside the post, the cabinet in front of it (its user faces the wall)
  const wallX = post + binder.w / 2 + gap + wall.t / 2;
  const back = wallX + wall.t / 2;
  const x = back + deep / 2;
  const far = TENT.end - TENT.canvas - gap;
  const z = far - long / 2;
  const top = FESTIVAL_FLOOR + h;
  const bowlZ = [-1, 1].map((s) => z + (s * bowl.apart) / 2);
  // the tap: at the back between the bowls, its spout turned over the first, as long as it takes to reach
  // either bowl's middle
  const foot = { x: back + tap.back, z };
  const reach = Math.hypot(x - foot.x, bowl.apart / 2);
  const tip = { x: x, z: bowlZ[0] };
  return [
    block(
      "wash-basin-wall",
      "tableWood",
      { x: wallX, y: FESTIVAL_FLOOR + wall.h / 2, z },
      { w: wall.t, h: wall.h, d: long },
    ),
    block(
      "wash-basin-cabinet",
      "stainless",
      { x, y: FESTIVAL_FLOOR + (h - bowl.depth) / 2, z },
      { w: deep, h: h - bowl.depth, d: long },
    ),
    {
      kind: "flat",
      name: "wash-basin-top",
      material: "stainless",
      thickness: bowl.depth,
      outline: rectangle(deep, long),
      holes: bowlZ.map((bz) => rectangle(bowl.d, bowl.w, true).map((q) => ({ x: q.x, z: q.z + bz - z }))),
      position: { x, y: top - bowl.depth / 2, z },
    },
    // the bowls' bottoms
    ...bowlZ.map((bz, k) =>
      block(
        `wash-basin-bowl-${k + 1}`,
        "steelSheet",
        { x, y: top - bowl.depth + bowl.floor / 2, z: bz },
        { w: bowl.d, h: bowl.floor, d: bowl.w },
      ),
    ),
    {
      kind: "tube",
      name: "wash-basin-tap",
      material: "chrome",
      radius: tap.r,
      points: [
        { x: foot.x, y: top, z: foot.z },
        { x: foot.x, y: top + tap.up, z: foot.z },
        { x: foot.x + (tip.x - foot.x) / 2, y: top + tap.up, z: foot.z + (tip.z - foot.z) / 2 },
        {
          x: foot.x + ((tip.x - foot.x) / Math.hypot(tip.x - foot.x, tip.z - foot.z)) * reach,
          y: top + tap.up,
          z: tip.z,
        },
        { x: tip.x, y: top + tap.up - tap.down, z: tip.z },
      ],
      position: ORIGIN,
    },
    // on the wall, one over each bowl
    ...bowlZ.map((bz, k) =>
      block(
        `wash-basin-soap-${k + 1}`,
        "sumupWhite",
        { x: back + soap.out / 2, y: top + soap.up, z: bz },
        { w: soap.out, h: soap.h, d: soap.w },
      ),
    ),
    ...singleBasin(wallX, far - long),
  ];
}

/**
 * The single sink following on the double one (see `LAYOUT.kitchen.basin`):
 * a lower stainless cabinet with one bowl in its top and its own tap, the
 * wooden wall on behind it, the paper towels on that.
 *
 * @param wallX - the middle of the wooden wall (x)
 * @param from - where the double sink ends (z): it goes on from there
 * @returns its parts
 */
function singleBasin(wallX: number, from: number): BoxPart[] {
  const { deep, bowl, tap, wall, towels, single } = LAYOUT.kitchen.basin;
  const back = wallX + wall.t / 2;
  const x = back + deep / 2;
  const z = from - single.long / 2;
  const top = FESTIVAL_FLOOR + single.h;
  const footX = back + tap.back;
  return [
    block(
      "wash-basin-single-wall",
      "tableWood",
      { x: wallX, y: FESTIVAL_FLOOR + wall.h / 2, z },
      { w: wall.t, h: wall.h, d: single.long },
    ),
    block(
      "wash-basin-single-cabinet",
      "stainless",
      { x, y: FESTIVAL_FLOOR + (single.h - bowl.depth) / 2, z },
      { w: deep, h: single.h - bowl.depth, d: single.long },
    ),
    {
      kind: "flat",
      name: "wash-basin-single-top",
      material: "stainless",
      thickness: bowl.depth,
      outline: rectangle(deep, single.long),
      holes: [rectangle(bowl.d, bowl.w, true)],
      position: { x, y: top - bowl.depth / 2, z },
    },
    block(
      "wash-basin-single-bowl",
      "steelSheet",
      { x, y: top - bowl.depth + bowl.floor / 2, z },
      { w: bowl.d, h: bowl.floor, d: bowl.w },
    ),
    {
      kind: "tube",
      name: "wash-basin-single-tap",
      material: "chrome",
      radius: tap.r,
      points: [
        { x: footX, y: top, z },
        { x: footX, y: top + tap.up, z },
        { x, y: top + tap.up, z },
        { x, y: top + tap.up - tap.down, z },
      ],
      position: ORIGIN,
    },
    block(
      "wash-basin-towels",
      "sumupWhite",
      { x: back + towels.out / 2, y: top + towels.up, z },
      { w: towels.out, h: towels.h, d: towels.w },
    ),
  ];
}

/**
 * The kitchen behind the counter: the chicken grill along the side wall right
 * of the "1/2 Hähnchen" part with the gas bottles beside it, in the second
 * row behind the "Essen" part a grill with sausages on its grate and a fryer
 * with two baskets of fries in its oil, and the fridges for the food against
 * the end wall.
 *
 * @returns its parts
 */
function kitchen(): BoxPart[] {
  const { grill, fryer } = LAYOUT.kitchen;
  const e = whiteE();
  const floor = FESTIVAL_FLOOR;
  // the grill: its body, the grate's bars along it, sausages across them
  const gz = e.grill.z;
  const gx = e.grill.x;
  const gTop = floor + grill.h;
  const grillParts: BoxPart[] = [
    block("kitchen-grill-body", "stainless", { x: gx, y: floor + grill.h / 2, z: gz }, grill),
    ...Array.from({ length: grill.bars }, (_, i) =>
      block(
        `kitchen-grill-bar-${i + 1}`,
        "black",
        {
          x: gx,
          y: gTop + grill.bar / 2,
          z: gz + (i - (grill.bars - 1) / 2) * (grill.d / grill.bars),
        },
        { w: grill.w - grill.bar * 2, h: grill.bar, d: grill.bar },
      ),
    ),
    ...Array.from({ length: grill.sausages }, (_, i) => i)
      .filter((i) => i !== grill.turned)
      .map((i) => sausageOnGrill(`kitchen-grill-sausage-${i + 1}`, i)),
  ];
  // the fryer: its body, the oil, two baskets of fries hanging in it with their handles
  const fz = e.fryer.z;
  const fx = e.fryer.x;
  const fTop = floor + fryer.h;
  const fryerParts: BoxPart[] = [
    block("kitchen-fryer-body", "stainless", { x: fx, y: floor + fryer.h / 2, z: fz }, fryer),
    block(
      "kitchen-fryer-oil",
      "beer",
      { x: fx, y: fTop + fryer.oil / 2, z: fz },
      {
        w: fryer.w - 2 * fryer.rim,
        h: fryer.oil,
        d: fryer.d - 2 * fryer.rim,
      },
    ),
    ...[-1, 1].flatMap((s, i): BoxPart[] => {
      const x = fx + s * fryer.basketApart;
      return [
        // the first basket drawn apart: the cook shakes it now and then
        ...(i === 0 ? [] : fryerBasket(i, x)),
      ];
    }),
  ];
  return [...chickenGrill(), ...gasBottles(), ...grillParts, ...fryerParts, ...foodFridges(), ...fireStation()];
}

/**
 * A sausage on the grill (see {@link LAYOUT}), lying across the grate.
 *
 * @param name - its name
 * @param i - which one along the grill
 * @returns it
 */
function sausageOnGrill(name: string, i: number): BoxPart {
  const { grill } = LAYOUT.kitchen;
  const { sausage } = LAYOUT.counter.food;
  const e = whiteE();
  return {
    kind: "cylinder",
    name,
    material: "sausage",
    axis: "z",
    radius: sausage.r,
    length: sausage.length,
    position: {
      x: e.grill.x + (i - (grill.sausages - 1) / 2) * (grill.w / (grill.sausages + 1)),
      y: FESTIVAL_FLOOR + grill.h + grill.bar + sausage.r,
      z: e.grill.z,
    },
  };
}

/**
 * A basket of fries hanging in the fryer, with its handle towards the cook
 * behind the fryer (+z).
 *
 * @param i - which one
 * @param x - where across
 * @returns its parts
 */
function fryerBasket(i: number, x: number): BoxPart[] {
  const { fryer } = LAYOUT.kitchen;
  const e = whiteE();
  const top = FESTIVAL_FLOOR + fryer.h;
  const z = e.fryer.z;
  return [
    block(`kitchen-fryer-basket-${i + 1}`, "charcoal", { x, y: top + fryer.basket.h / 2, z }, fryer.basket),
    {
      kind: "tube",
      name: `kitchen-fryer-handle-${i + 1}`,
      material: "black",
      radius: fryer.handle.r,
      points: [
        { x, y: top + fryer.basket.h, z: z + fryer.basket.d / 2 },
        { x, y: top + fryer.basket.h + fryer.handle.up, z: z + fryer.basket.d / 2 + fryer.handle.out },
      ],
      position: ORIGIN,
    },
  ];
}

/**
 * The sausage the grill's cook turns over now and then: drawn apart, with
 * grill marks on its underside (they show when it is turned), and its axis
 * (it turns about z through it).
 */
export const FESTIVAL_GRILL_SAUSAGE: { parts: readonly BoxPart[]; axis: Vec3 } = (() => {
  const { grill } = LAYOUT.kitchen;
  const { sausage } = LAYOUT.counter.food;
  const turned = sausageOnGrill("kitchen-grill-sausage-turned", grill.turned);
  const axis = turned.position;
  const { marks } = grill;
  // (the grill stands on the wooden floor)
  const { lift } = TENT.boards;
  return {
    axis: { ...axis, y: axis.y + lift },
    parts: [
      turned,
      ...Array.from({ length: marks.count }, (_, k) =>
        block(
          `kitchen-grill-sausage-turned-mark-${k + 1}`,
          "charcoal",
          { x: axis.x, y: axis.y - sausage.r + marks.t / 2, z: axis.z + (k - (marks.count - 1) / 2) * marks.apart },
          { w: sausage.r * 2 * marks.across, h: marks.t, d: marks.t },
        ),
      ),
    ].map((p) => raised(p, lift)),
  };
})();

/**
 * The fryer's basket its cook shakes now and then: drawn apart (it is lifted
 * and shaken); the fryer stands on the wooden floor.
 */
export const FESTIVAL_FRYER_BASKET: readonly BoxPart[] = fryerBasket(
  0,
  whiteE().fryer.x - LAYOUT.kitchen.fryer.basketApart,
).map((p) => raised(p, TENT.boards.lift));

/**
 * A wooden sign: a plain board, its lettering only on the side the customers
 * see. Hanging across the tent from a cable on two wires (lettered towards
 * the hall, -z), or with `tie` along the tent on two cords from a purlin
 * (lettered towards +x): each cord straight up beside the purlin and tied to
 * it.
 *
 * @param name - what it says (its part's name, `sign-...`)
 * @param lettering - its lettering
 * @param middle - its middle
 * @param w - its width
 * @param tie - the purlin's middle its cords are tied to (the bar's signs)
 * @param tie.x - across the tent
 * @param tie.y - its height
 * @returns its parts
 */
function hangingSign(
  name: string,
  lettering: BoxMaterial,
  middle: Vec3,
  w: number,
  tie?: { x: number; y: number },
): BoxPart[] {
  const { h, board, wire, cord, hang, inset, print } = SIGNS;
  const along = tie !== undefined;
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
      material: along ? "cord" : "stainless",
      radius: along ? cord : wire,
      points: along
        ? [
            { ...middle, y: top, z: middle.z + s * (w / 2 - inset) },
            { ...middle, y: tie.y, z: middle.z + s * (w / 2 - inset) },
            { x: tie.x, y: tie.y, z: middle.z + s * (w / 2 - inset) },
          ]
        : [
            { ...middle, y: top, x: middle.x + s * (w / 2 - inset) },
            { ...middle, y: top + hang, x: middle.x + s * (w / 2 - inset) },
          ],
      position: ORIGIN,
    })),
  ];
}

/**
 * The steel cable over the food counter (across the tent, from post to post
 * at its binder) with its wooden signs, and the drinks bar's wooden signs:
 * those further back, where the tube lights are, each on two cords from the
 * purlin the lights are under (beside the lights, towards the hall).
 *
 * @returns their parts
 */
function cablesAndSigns(): BoxPart[] {
  const { cable, below, hang, h, widths } = SIGNS;
  const counterZ = -BEER_SET.table.d / 2 + TENT.binder.d / 2;
  const counterY = FESTIVAL_FLOOR + TENT.wall - below;
  const signY = counterY - hang - h / 2;
  const purlin = barPurlin();
  const barX = purlin.x + TUBE_LIGHT.w / 2 + SIGNS.board / 2;
  const barSignY = purlin.y - TENT.slopePurlin / 2 - below - hang - h / 2;
  const barFields: { name: string; lettering: BoxMaterial; w: number; back?: number }[][] = [
    [{ name: "drinks", lettering: "signDrinks", w: widths.drinks }],
    [
      { name: "beer", lettering: "signBeer", w: widths.beer, back: SIGNS.beerBack },
      { name: "glasses", lettering: "signGlasses", w: widths.glasses },
    ],
  ];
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
    // the bar's signs evenly between the binders' posts: in its first field the drinks' in the middle, in its
    // second the beer's (a little back towards its table) and, by the wooden bar, the one where the glasses are
    // given back
    ...barFields.flatMap((signs, field) =>
      signs.flatMap((sign, i) =>
        hangingSign(
          sign.name,
          sign.lettering,
          {
            x: barX,
            y: barSignY,
            z:
              TENT.end -
              (LAYOUT.bar.fromBinder + field + (i + 1) / (signs.length + 1)) * TENT.binder.step +
              (sign.back ?? 0),
          },
          sign.w,
          purlin,
        ),
      ),
    ),
  ];
}
/**
 * An industrial dishwasher (see `LAYOUT.trailer.washer`), a front loader
 * facing the trailer's open side (+x), as in the photo: its lower front
 * (named `name`) with a little sight glass, its sides and back, the door over
 * the lower front, folding down (the open one lies flat, its rack of plates
 * showing), the dark blue control strip across the top of the front with the
 * buttons and the display on its face, and the lid on top.
 *
 * @param i - which one (from 0)
 * @param at - the middle of its footprint, on the trailer's floor
 * @returns its parts
 */
function dishwasher(i: number, at: Vec3): BoxPart[] {
  const { w, d, h, plinth, t, glass, panel, lid, button, display, door, rack, plate } = LAYOUT.trailer.washer;
  const open = i === LAYOUT.trailer.washer.open;
  const name = `dish-trailer-dishwasher-${i + 1}`;
  const front = at.x + d / 2;
  // the door's bottom (its hinge) and top, under the control strip
  const hinge = at.y + plinth;
  const strip = at.y + h - lid.t - panel.h;
  const tall = strip - hinge;
  const body = { y: (hinge + strip) / 2, h: tall };
  return [
    block(name, "stainless", { x: at.x, y: at.y + plinth / 2, z: at.z }, { w: d, h: plinth, d: w }),
    block(
      `${name}-window`,
      "black",
      { x: front + glass.t / 2, y: at.y + glass.up + glass.h / 2, z: at.z + w / 2 - glass.up - glass.w / 2 },
      { w: glass.t, h: glass.h, d: glass.w },
    ),
    ...[-1, 1].map((s, k) =>
      block(
        `${name}-side-${k + 1}`,
        "stainless",
        { x: at.x, y: body.y, z: at.z + s * (w / 2 - t / 2) },
        { w: d, h: body.h, d: t },
      ),
    ),
    block(`${name}-back`, "steelSheet", { x: at.x - d / 2 + t / 2, y: body.y, z: at.z }, { w: t, h: body.h, d: w }),
    // the control strip across the top of the front, the lid over it
    block(
      `${name}-panel`,
      "washerNavy",
      { x: front - panel.d / 2, y: strip + panel.h / 2, z: at.z },
      { w: panel.d, h: panel.h, d: w },
    ),
    block(
      `${name}-top`,
      "stainless",
      { x: at.x + lid.over / 2, y: strip + panel.h + lid.t / 2, z: at.z },
      { w: d + lid.over, h: lid.t, d: w + 2 * lid.over },
    ),
    ...button.looks.map((look, k): BoxPart => ({
      kind: "cylinder",
      name: `${name}-button-${k + 1}`,
      material: look,
      axis: "x",
      radius: button.r,
      length: button.h,
      position: { x: front + button.h / 2, y: strip + panel.h / 2, z: at.z + w / 2 - button.from - k * button.every },
    })),
    block(
      `${name}-display`,
      "ledGreen",
      { x: front + display.t / 2, y: strip + panel.h / 2, z: at.z - w / 2 + display.from + display.w / 2 },
      { w: display.t, h: display.h, d: display.w },
    ),
    // the door: hinged at the top of the lower front, up and closed, or folded down flat
    open
      ? block(
          `${name}-door`,
          "stainless",
          { x: front + tall / 2, y: hinge - door.t / 2, z: at.z },
          { w: tall, h: door.t, d: w },
        )
      : block(`${name}-door`, "stainless", { x: front + door.t / 2, y: body.y, z: at.z }, { w: door.t, h: tall, d: w }),
    {
      kind: "cylinder",
      name: `${name}-door-handle`,
      material: "chrome",
      axis: "z",
      radius: door.handle.r,
      length: w * door.handle.share,
      position: open
        ? { x: front + tall - door.handle.below, y: hinge - door.t - door.handle.out, z: at.z }
        : { x: front + door.t + door.handle.out, y: strip - door.handle.below, z: at.z },
    },
    // inside: the rack with plates standing in it (seen through the open door)
    ...(open
      ? [
          block(
            `${name}-rack`,
            "chrome",
            { x: at.x, y: hinge + rack.lift + rack.h / 2, z: at.z },
            { w: d - 2 * (t + rack.inset), h: rack.h, d: w - 2 * (t + rack.inset) },
          ),
          ...Array.from({ length: plate.count }, (_, k): BoxPart => ({
            kind: "cylinder",
            name: `${name}-plate-${k + 1}`,
            material: "sumupWhite",
            axis: "z",
            radius: plate.r,
            length: plate.t,
            position: {
              x: at.x,
              y: hinge + rack.lift + rack.h + plate.r,
              z: at.z + (k - (plate.count - 1) / 2) * plate.every,
            },
          })),
        ]
      : []),
  ];
}

/**
 * The work table between the dishwashers (see `LAYOUT.trailer.table`): its
 * stainless top on four red legs, a green rack and a white wire one on it,
 * canisters of cleaner under it.
 *
 * @param at - the middle of its front edge, on the trailer's floor
 * @returns its parts
 */
function dishTable(at: Vec3): BoxPart[] {
  const { top, leg, rack, canister } = LAYOUT.trailer.table;
  const x = at.x - top.d / 2;
  const surface = at.y + top.h;
  // the racks side by side, each in the middle of its half of the table
  const racks = [-1, 1].map((s) => ({ x, z: at.z + (s * (top.w / 2)) / 2 }));
  const green = racks[0];
  const white = racks[1];
  const half = rack.s / 2;
  const wires = Math.round(rack.s / rack.every);
  const wire = (name: string, from: Vec3, to: Vec3): BoxPart => ({
    kind: "tube",
    name: `dish-trailer-rack-white-${name}`,
    material: "sumupWhite",
    radius: rack.wire,
    points: [from, to],
    position: ORIGIN,
  });
  // the white rack's rims (at its bottom and top), its upright wires round its sides, its floor's wires across
  const corners = [
    { x: white.x - half, z: white.z - half },
    { x: white.x + half, z: white.z - half },
    { x: white.x + half, z: white.z + half },
    { x: white.x - half, z: white.z + half },
  ];
  const rims = [rack.wire, rack.h - rack.wire].flatMap((up, n) =>
    corners.map((c, k) => {
      const next = corners[(k + 1) % corners.length];
      return wire(
        `rim-${n + 1}-${k + 1}`,
        { x: c.x, y: surface + up, z: c.z },
        { x: next.x, y: surface + up, z: next.z },
      );
    }),
  );
  const uprights = corners.flatMap((c, k) => {
    const next = corners[(k + 1) % corners.length];
    return Array.from({ length: wires }, (_, j) => {
      const share = j / wires;
      const foot = { x: c.x + (next.x - c.x) * share, y: surface + rack.wire, z: c.z + (next.z - c.z) * share };
      return wire(`upright-${k + 1}-${j + 1}`, foot, { ...foot, y: surface + rack.h - rack.wire });
    });
  });
  const floor = Array.from({ length: wires - 1 }, (_, j) => {
    const z = white.z - half + ((j + 1) * rack.s) / wires;
    return wire(
      `floor-${j + 1}`,
      { x: white.x - half, y: surface + rack.wire, z },
      { x: white.x + half, y: surface + rack.wire, z },
    );
  });
  return [
    block(
      "dish-trailer-table-top",
      "stainless",
      { x, y: surface - top.t / 2, z: at.z },
      { w: top.d, h: top.t, d: top.w },
    ),
    ...[-1, 1]
      .flatMap((sx) => [-1, 1].map((sz) => ({ sx, sz })))
      .map(({ sx, sz }, k) =>
        block(
          `dish-trailer-table-leg-${k + 1}`,
          "tagRed",
          { x: x + sx * (top.d / 2 - leg / 2), y: at.y + (top.h - top.t) / 2, z: at.z + sz * (top.w / 2 - leg / 2) },
          { w: leg, h: top.h - top.t, d: leg },
        ),
      ),
    // the green rack: an open crate
    block(
      "dish-trailer-rack-green-floor",
      "tagGreen",
      { ...green, y: surface + rack.wall / 2 },
      { w: rack.s, h: rack.wall, d: rack.s },
    ),
    ...[-1, 1].flatMap((s, k) => [
      block(
        `dish-trailer-rack-green-side-${k + 1}`,
        "tagGreen",
        { x: green.x + s * (half - rack.wall / 2), y: surface + rack.h / 2, z: green.z },
        { w: rack.wall, h: rack.h, d: rack.s },
      ),
      block(
        `dish-trailer-rack-green-end-${k + 1}`,
        "tagGreen",
        { x: green.x, y: surface + rack.h / 2, z: green.z + s * (half - rack.wall / 2) },
        { w: rack.s, h: rack.h, d: rack.wall },
      ),
    ]),
    ...rims,
    ...uprights,
    ...floor,
    // the canisters under it, on the floor, towards its front
    ...canister.looks.flatMap((look, k): BoxPart[] => {
      const middle = { x: at.x - canister.d, y: at.y + canister.h / 2, z: at.z + (k - 1 / 2) * canister.apart };
      return [
        block(`dish-trailer-canister-${k + 1}`, look, middle, { w: canister.d, h: canister.h, d: canister.w }),
        {
          kind: "cylinder",
          name: `dish-trailer-canister-${k + 1}-cap`,
          material: look === "tagBlue" ? "tagBlue" : "black",
          axis: "y",
          radius: canister.cap.r,
          length: canister.cap.h,
          position: {
            x: middle.x,
            y: at.y + canister.h + canister.cap.h / 2,
            z: middle.z + canister.w / 2 - canister.cap.r,
          },
        },
      ];
    }),
  ];
}

/**
 * The dish trailer along the bar's side wall, its end towards the hall flush
 * with the first binder's posts, on two wheels each side set back under its
 * floor: a frame of rods covered with black tarp, open on the kitchen's side,
 * its board there folded down and hanging; two industrial dishwashers well
 * forward at that edge, a work table between them; towards the tent's end
 * wall a car's drawbar (an A-frame to the coupling) with the jockey wheel
 * under it.
 *
 * @returns its parts
 */
function dishTrailer(): BoxPart[] {
  const { w, d, h, fromSide, fromEnd, lift, wheel, flap, drawbar, wall, washer, jockey, coupling, rod } =
    LAYOUT.trailer;
  const x = TENT.side + fromSide + d / 2;
  const z = TENT.end - fromEnd - w / 2;
  const bottom = FESTIVAL_FLOOR + lift;
  const front = z - w / 2;
  const back = x - d / 2;
  // the drawbar at its end towards the tent's end wall
  const hitch = z + w / 2;
  const tip = { x, y: FESTIVAL_FLOOR + drawbar.up, z: hitch + drawbar.length };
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
  // the dishwashers' fronts (behind their doors) and the table's at the open side's edge
  const edge = x + d / 2 - washer.door.t;
  const washers = Array.from({ length: washer.count }, (_, i): BoxPart[] =>
    dishwasher(i, {
      x: edge - washer.d / 2,
      y: bottom + wall,
      z: z + (i - (washer.count - 1) / 2) * washer.every,
    }),
  ).flat();
  // the wheels' axles, either side of its middle
  const axles = [-1, 1].map((s) => z + (s * wheel.apart) / 2);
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
    ...dishTable({ x: edge, y: bottom + wall, z }),
    // the open side's board, hanging from the floor's edge outside the frame
    block(
      "dish-trailer-flap",
      "steelSheet",
      { x: x + d / 2 + rod / 2 + flap.t / 2, y: bottom + wall - flap.h / 2, z },
      { w: flap.t, h: flap.h, d: w },
    ),
    ...[-1, 1].flatMap((s) =>
      axles.map((axle, k): BoxPart => ({
        kind: "cylinder",
        name: `dish-trailer-wheel-${s < 0 ? "left" : "right"}-${k + 1}`,
        material: "rubber",
        axis: "x",
        radius: wheel.r,
        length: wheel.w,
        position: { x: x + s * (d / 2 - wheel.in - wheel.w / 2), y: FESTIVAL_FLOOR + wheel.r, z: axle },
      })),
    ),
    ...[-1, 1].map((s): BoxPart => ({
      kind: "tube",
      name: `dish-trailer-drawbar-${s < 0 ? "left" : "right"}`,
      material: "metal",
      radius: drawbar.r,
      points: [
        { x: x + s * drawbar.apart, y: bottom + drawbar.r, z: hitch - drawbar.r },
        { ...tip, z: tip.z - coupling.d / 2 },
      ],
      position: ORIGIN,
    })),
    block("dish-trailer-coupling", "black", tip, coupling),
    // its side towards the kitchen flush with the trailer's open side
    ...rinsingBasin({ x: x + d / 2 - LAYOUT.trailer.basin.s / 2, y: bottom + 2 * drawbar.r, z: hitch }),
    post(
      "dish-trailer-jockey-post",
      "metal",
      { x, z: tip.z - jockey.back },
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
      position: { x, y: FESTIVAL_FLOOR + jockey.r, z: tip.z - jockey.back },
    },
  ];
}

/**
 * The rinsing basin on the dish trailer's drawbar (see `LAYOUT.trailer.basin`):
 * a big square stainless tub, open on top, and the rinsing arm (see
 * `LAYOUT.trailer.sprayArm`) fastened under it at its back (away from the
 * trailer), up behind it and over, hanging down over the basin's middle with
 * its spray head.
 *
 * @param at - the basin's middle across, at the trailer's end towards it and the basin's bottom
 * @returns its parts
 */
function rinsingBasin(at: Vec3): BoxPart[] {
  const { s, h, t, from } = LAYOUT.trailer.basin;
  const { r, gap, rise, above, head } = LAYOUT.trailer.sprayArm;
  const z = at.z + from + s / 2;
  const rim = at.y + h;
  const wallY = at.y + h / 2;
  // the pipe's foot under the basin's back edge, its way up behind the basin, its top
  const behind = z + s / 2 + gap + r;
  const top = rim + rise;
  const headTop = rim + above + head.h;
  return [
    block("dish-trailer-basin-floor", "stainless", { x: at.x, y: at.y + t / 2, z }, { w: s, h: t, d: s }),
    ...[-1, 1].flatMap((side) => [
      block(
        `dish-trailer-basin-side-${side < 0 ? "left" : "right"}`,
        "stainless",
        { x: at.x + side * (s / 2 - t / 2), y: wallY, z },
        { w: t, h, d: s },
      ),
      block(
        `dish-trailer-basin-end-${side < 0 ? "near" : "far"}`,
        "stainless",
        { x: at.x, y: wallY, z: z + side * (s / 2 - t / 2) },
        { w: s, h, d: t },
      ),
    ]),
    {
      kind: "tube",
      name: "dish-trailer-spray-arm",
      material: "stainless",
      radius: r,
      points: [
        { x: at.x, y: at.y - r, z: behind - gap - r - t },
        { x: at.x, y: at.y - r, z: behind },
        { x: at.x, y: rim, z: behind },
        { x: at.x, y: (rim + top) / 2, z: behind },
        { x: at.x, y: top, z: (behind + z) / 2 },
        { x: at.x, y: (headTop + top) / 2, z },
        { x: at.x, y: headTop, z },
      ],
      position: ORIGIN,
    },
    {
      kind: "cylinder",
      name: "dish-trailer-spray-head",
      material: "black",
      axis: "y",
      radius: head.r,
      length: head.h,
      position: { x: at.x, y: headTop - head.h / 2, z },
    },
  ];
}

/** Where the drinks bar runs along the side wall (z), and its front (x). */
const BAR = (() => {
  const { fromBinder, fields, depth, entrance } = LAYOUT.bar;
  const { step, d } = TENT.binder;
  // its tables begin behind the closing tables, which stand at the binder's posts
  const near = TENT.end - fromBinder * step - d / 2 - BEER_SET.table.d;
  const far = TENT.end - (fromBinder + fields) * step;
  // as many tables as fit, but for the last ones by the wooden bar: a way in is left there
  const tables = Math.floor((near - far) / BEER_SET.table.w) - entrance;
  return { near, far, front: TENT.side + depth, tables };
})();

/** The two tables closing off the bar towards the counter: across it, just beyond its nearest table. */
const BAR_ENDS: FloorSpot[] = [1, 2].map((k) => ({
  x: BAR.front - (k - 1 / 2) * BEER_SET.table.w,
  z: BAR.near + BEER_SET.table.d / 2,
}));

/**
 * A grey crate of beer glasses (see `LAYOUT.bar.crate`), as in the photo: its
 * floor, its sides a lattice under a solid rim round the top, and in it the
 * glasses in rows, upside down. Round the origin, its length along x, on the
 * tent's floor.
 *
 * @returns its parts
 */
function glassCrate(): BoxPart[] {
  const { l, w, h, t, rim, cols, rows, glass } = LAYOUT.bar.crate;
  const floor = FESTIVAL_FLOOR;
  const lattice = h - rim.h;
  const pitch = { x: (l - 2 * t) / cols, z: (w - 2 * t) / rows };
  const sides = [-1, 1].flatMap((s, k): BoxPart[] => [
    block(
      `bar-glass-crate-side-${k + 1}`,
      "crateLattice",
      { x: 0, y: floor + lattice / 2, z: s * (w / 2 - t / 2) },
      { w: l, h: lattice, d: t },
    ),
    block(
      `bar-glass-crate-end-${k + 1}`,
      "crateLattice",
      { x: s * (l / 2 - t / 2), y: floor + lattice / 2, z: 0 },
      { w: t, h: lattice, d: w - 2 * t },
    ),
    block(
      `bar-glass-crate-rim-side-${k + 1}`,
      "crateGrey",
      { x: 0, y: floor + h - rim.h / 2, z: s * (w / 2 - rim.t / 2) },
      { w: l, h: rim.h, d: rim.t },
    ),
    block(
      `bar-glass-crate-rim-end-${k + 1}`,
      "crateGrey",
      { x: s * (l / 2 - rim.t / 2), y: floor + h - rim.h / 2, z: 0 },
      { w: rim.t, h: rim.h, d: w - 2 * rim.t },
    ),
  ]);
  const glasses = Array.from({ length: cols * rows }, (_, k): BoxPart => ({
    kind: "lathe",
    name: `bar-glass-crate-glass-${k + 1}`,
    material: "mugGlass",
    axis: "y",
    // upside down: the rim on the crate's floor, the base on top
    profile: [
      { r: 0, along: 0 },
      { r: glass.rim, along: 0 },
      { r: glass.belly, along: glass.up },
      { r: glass.base, along: glass.h },
      { r: 0, along: glass.h },
    ],
    position: {
      x: -l / 2 + t + ((k % cols) + 1 / 2) * pitch.x,
      y: floor + t,
      z: -w / 2 + t + (Math.floor(k / cols) + 1 / 2) * pitch.z,
    },
  }));
  return [
    block("bar-glass-crate-floor", "crateGrey", { x: 0, y: floor + t / 2, z: 0 }, { w: l, h: t, d: w }),
    ...sides,
    ...glasses,
  ];
}

/**
 * Where the crates of glasses stand (see `LAYOUT.bar.crate`): stacked against
 * the tent's wall behind the tap counter, their length along the wall.
 *
 * @returns their places, the stacks' crates from the bottom up
 */
function glassCrates(): Placement[] {
  const { l, w, h, high, deep, along, fromWall, gap } = LAYOUT.bar.crate;
  const counterZ = BAR.near - LAYOUT.bar.tapCounter.from;
  return Array.from({ length: deep * along * high }, (_, k): Placement => {
    const level = k % high;
    const stack = Math.floor(k / high);
    const out = stack % deep;
    const side = Math.floor(stack / deep);
    return {
      x: TENT.side + fromWall + w / 2 + out * (w + gap),
      y: level * h,
      z: counterZ + (side - (along - 1) / 2) * (l + gap),
      turn: Math.PI / 2,
    };
  });
}

/**
 * A glass washer (see `LAYOUT.bar.glassWasher`): a stainless front loader
 * sitting right on a metal stand (four legs, rails round its top and lower
 * down), no feet of its own, facing +z: the control panel with its lights and its knob at the
 * top of the front, under it the door with its handle bar.
 *
 * @param name - the start of its parts' names (the body's name)
 * @param at - its middle on the floor
 * @returns its parts
 */
function glassWasherAt(name: string, at: FloorSpot): BoxPart[] {
  const { w, h, d, door, frame, stand, panel, lights, knob, handle } = LAYOUT.bar.glassWasher;
  const front = at.z + d / 2;
  // it stands on its stand
  const base = FESTIVAL_FLOOR + stand.h;
  const top = base + h;
  const doorTop = top - panel.h - frame;
  const doorBottom = base + frame;
  // the stand's rails: round its top and lower down, between the legs
  const rails = [
    { name: "top", y: base - stand.rail / 2 },
    { name: "low", y: FESTIVAL_FLOOR + stand.low + stand.rail / 2 },
  ].flatMap((rail) =>
    [-1, 1].flatMap((s, i) => [
      block(
        `${name}-stand-rail-${rail.name}-side-${i + 1}`,
        "metal",
        { x: at.x + s * (w / 2 - stand.leg / 2), y: rail.y, z: at.z },
        { w: stand.leg, h: stand.rail, d: d - 2 * stand.leg },
      ),
      block(
        `${name}-stand-rail-${rail.name}-end-${i + 1}`,
        "metal",
        { x: at.x, y: rail.y, z: at.z + s * (d / 2 - stand.leg / 2) },
        { w: w - 2 * stand.leg, h: stand.rail, d: stand.leg },
      ),
    ]),
  );
  const panelY = top - panel.h / 2;
  const handleY = doorTop - handle.below;
  const handleZ = front + door + handle.out;
  const grip = w / 2 - frame - handle.in;
  return [
    ...[-1, 1].flatMap((sx, i) =>
      [-1, 1].map((sz, j) =>
        block(
          `${name}-stand-leg-${2 * i + j + 1}`,
          "metal",
          {
            x: at.x + sx * (w / 2 - stand.leg / 2),
            y: FESTIVAL_FLOOR + stand.h / 2,
            z: at.z + sz * (d / 2 - stand.leg / 2),
          },
          { w: stand.leg, h: stand.h, d: stand.leg },
        ),
      ),
    ),
    ...rails,
    block(name, "stainless", { x: at.x, y: (base + top) / 2, z: at.z }, { w, h, d }),
    // the control panel across the top of the front, its lights and its knob
    block(`${name}-panel`, "charcoal", { x: at.x, y: panelY, z: front + door / 2 }, { w, h: panel.h, d: door }),
    ...Array.from({ length: lights.count }, (_, i): BoxPart => ({
      kind: "cylinder",
      name: `${name}-light-${i + 1}`,
      material: i === 0 ? "ledGreen" : "pennantYellow",
      axis: "z",
      radius: lights.r,
      length: door,
      position: { x: at.x - w / 2 + lights.from + i * lights.every, y: panelY, z: front + door + door / 2 },
    })),
    {
      kind: "cylinder",
      name: `${name}-knob`,
      material: "black",
      axis: "z",
      radius: knob.r,
      length: knob.h,
      position: { x: at.x + w / 2 - knob.from, y: panelY, z: front + door + knob.h / 2 },
    },
    // the door under it, a little proud, and its handle bar on two studs
    block(
      `${name}-door`,
      "steelSheet",
      { x: at.x, y: (doorTop + doorBottom) / 2, z: front + door / 2 },
      { w: w - 2 * frame, h: doorTop - doorBottom, d: door },
    ),
    {
      kind: "cylinder",
      name: `${name}-handle`,
      material: "chrome",
      axis: "x",
      radius: handle.r,
      length: 2 * grip,
      position: { x: at.x, y: handleY, z: handleZ },
    },
    ...[-1, 1].map((s, i): BoxPart => ({
      kind: "cylinder",
      name: `${name}-handle-stud-${i + 1}`,
      material: "chrome",
      axis: "z",
      radius: handle.stud,
      length: handle.out,
      position: { x: at.x + s * (grip - handle.r), y: handleY, z: front + door + handle.out / 2 },
    })),
  ];
}

/**
 * The drinks bar along the side wall, behind its row of beer tables (see
 * {@link FESTIVAL_REPEATS}): fridges of drinks, and towards the stage the
 * beer taps on their counter with the glass washer beside it.
 *
 * @returns its parts
 */
function drinksBar(): BoxPart[] {
  const { fridge, tap, tapCounter, glassWasher } = LAYOUT.bar;
  const { near, far, front } = BAR;
  const counterX = front - BEER_SET.table.d - tapCounter.gap - tapCounter.d / 2;
  const counterZ = near - tapCounter.from;
  const tapTop = FESTIVAL_FLOOR + tapCounter.h;
  // the glass washer beyond the tap counter, by the wooden bar's wall: behind the table where the glasses come back
  const washerZ = far + glassWasher.gap + glassWasher.d / 2;
  // where its row of tables ends: before the way in left by the wooden bar
  const tablesEnd = near - BAR.tables * BEER_SET.table.w;
  const wall = TENT.side;
  const { tarp } = LAYOUT.counter;
  const surface = FESTIVAL_FLOOR + TABLE_HEIGHT;
  const tarpBack = front - BEER_SET.table.d - tarp.over;
  const tarpFront = front + tarp.over;
  return [
    // two tables across, closing off the bar towards the counter
    ...BAR_ENDS.flatMap((at, k) => beerTable(`bar-end-${k + 1}`, at)),
    // a green tarp over the bar's tables (not the closing ones), hanging down their front and over their back
    block(
      "bar-tarp-top",
      "tarpGreen",
      { x: (tarpBack + tarpFront) / 2, y: surface + tarp.top / 2, z: (near + tablesEnd - tarp.over) / 2 },
      {
        w: tarpFront - tarpBack,
        h: tarp.top,
        d: near - tablesEnd + tarp.over,
      },
    ),
    block(
      "bar-tarp-front",
      "tarpGreen",
      {
        x: tarpFront + tarp.top / 2,
        y: (surface + tarp.top + FESTIVAL_FLOOR + tarp.hem) / 2,
        z: (near + tablesEnd - tarp.over) / 2,
      },
      { w: tarp.top, h: surface + tarp.top - FESTIVAL_FLOOR - tarp.hem, d: near - tablesEnd + tarp.over },
    ),
    // and down over their back edge, towards the wall
    block(
      "bar-tarp-back",
      "tarpGreen",
      { x: tarpBack - tarp.top / 2, y: surface + tarp.top - tarp.back / 2, z: (near + tablesEnd - tarp.over) / 2 },
      { w: tarp.top, h: tarp.back, d: near - tablesEnd + tarp.over },
    ),
    // drinks ready on the bar's tables, towards the waiters' side: beer on those by the tap counter, bottles on the
    // others; none on the last one, by the wooden bar, where the glasses are given back
    ...Array.from({ length: BAR.tables - 1 }, (_, k) => {
      const z = near - (k + 1 / 2) * BEER_SET.table.w;
      const { count, beers, beerAlong, every, in: inset, bottles } = LAYOUT.bar.drinks;
      const byTaps = Math.abs(z - counterZ) < (BEER_SET.table.w + tapCounter.w) / 2;
      // only before those serving: bottles on each table before the taps, beer on the last one by the taps
      const beerServed = k + 1 === BAR.tables - 1;
      const ready = byTaps ? (beerServed ? beers : 0) : count;
      return Array.from({ length: ready }, (_, i) =>
        drink(`bar-drink-${k + 1}-${i + 1}`, byTaps ? "beer" : bottles[(k + i) % bottles.length], {
          x: front - inset,
          y: surface + tarp.top,
          z: z - (byTaps ? beerAlong : 0) + (i - (ready - 1) / 2) * every,
        }),
      ).flat();
    }).flat(),
    // the empty mugs given back, on the bar's last table
    ...LAYOUT.bar.returned.flatMap((at, i) =>
      mug(
        `bar-return-mug-${i + 1}`,
        { x: front - at.in, y: surface + tarp.top, z: near - (BAR.tables - 1 / 2) * BEER_SET.table.w + at.along },
        false,
      ),
    ),
    // two glass washers side by side at the wooden bar's wall, behind the table where the glasses come back
    ...Array.from({ length: glassWasher.count }, (_, i) =>
      glassWasherAt(`bar-glass-washer-${i + 1}`, {
        x: counterX + (i - (glassWasher.count - 1) / 2) * (glassWasher.w + glassWasher.apart),
        z: washerZ,
      }),
    ).flat(),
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
    // full mugs in a row between the taps, towards the bar's tables
    ...Array.from({ length: tap.mugs.full }, (_, i) =>
      mug(`bar-tap-full-${i + 1}`, {
        x: counterX + tapCounter.d / 2 - tap.mugs.in,
        y: tapTop,
        z: counterZ + (i - (tap.mugs.full - 1) / 2) * tap.mugs.every,
      }),
    ).flat(),
    block(
      "bar-tap-counter",
      "stainless",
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
        // empty mugs beside the tray, where they are filled
        ...[-1, 1].flatMap((s, m) =>
          mug(`bar-tap-empty-${i + 1}-${m + 1}`, { x: x + tap.post, y: tapTop, z: z + s * tap.mugs.beside }, false),
        ),
      ];
    }).flat(),
  ];
}

/**
 * The bar beyond the drinks bar's tables, built in with wooden boards against
 * the side wall: its two ends and its front with the entrance in the middle,
 * a counter inside, along the wall and round the corner towards the hall at
 * its end towards the drinks bar up to the front; a way through to the drinks
 * bar in the corner by the wall; wooden posts up to the roof at its corners
 * and the ends of its boards.
 *
 * @returns its parts
 */
function woodenBar(): BoxPart[] {
  // (not all of it stands on the wooden floor: see OFF_BOARDS)
  const { depth, lounge } = LAYOUT.bar;
  const { h, board, slat, backing, door, passage, counter, post, lintel } = lounge;
  const length = lounge.fields * TENT.binder.step;
  const near = BAR.far;
  const far = near - length;
  const wall = TENT.side;
  const front = wall + depth;
  const y = FESTIVAL_FLOOR + h / 2;
  /**
   * A stretch of the fence round the bar: single upright slats side by side,
   * a gap between two, the first and the last at its ends; behind them
   * (inside the bar) a black panel all in one, not down to the floor, and
   * under it the cross rail the slats are nailed to.
   *
   * @param name - the end of its parts' names
   * @param middle - its middle
   * @param size - its size (the slats along the longer of `w` and `d`)
   * @returns its parts
   */
  const boards = (name: string, middle: Vec3, size: Size): BoxPart[] => {
    const alongZ = size.d > size.w;
    const length = alongZ ? size.d : size.w;
    const count = Math.floor((length + slat.gap) / (slat.w + slat.gap));
    const step = (length - slat.w) / (count - 1);
    /**
     * A part along the whole stretch behind the slats.
     *
     * @param end - the end of its name
     * @param material - what it is made of
     * @param thick - how thick it is
     * @param bottom - its bottom above the floor
     * @param top - its top
     * @returns the part
     */
    const behind = (end: string, material: BoxMaterial, thick: number, bottom: number, top: number): BoxPart => {
      const inside = -(board + thick) / 2;
      return block(
        `bar-lounge-${end}-${name}`,
        material,
        {
          x: middle.x + (alongZ ? inside : 0),
          y: FESTIVAL_FLOOR + (bottom + top) / 2,
          z: middle.z + (alongZ ? 0 : inside),
        },
        { w: alongZ ? thick : length, h: top - bottom, d: alongZ ? length : thick },
      );
    };
    return [
      ...Array.from({ length: count }, (_, i): BoxPart => {
        const at = -length / 2 + slat.w / 2 + i * step;
        return {
          ...block(
            `bar-lounge-${name}-slat-${i + 1}`,
            "tableWood",
            { x: middle.x + (alongZ ? 0 : at), y: middle.y, z: middle.z + (alongZ ? at : 0) },
            { w: alongZ ? size.w : slat.w, h: size.h, d: alongZ ? slat.w : size.d },
          ),
          grain: "y",
        };
      }),
      behind("panel", "black", backing.t, backing.from, size.h - backing.below),
      {
        ...behind("rail", "tableWood", backing.rail.t, backing.rail.up, backing.rail.up + backing.rail.h),
        grain: alongZ ? "z" : "x",
      },
    ];
  };
  // the binder nearest the middle; the entrance beside it towards the stage, its post's middle under the rafter
  const rafter = TENT.end - Math.round((TENT.end - (near + far) / 2) / TENT.binder.step) * TENT.binder.step;
  const entrance = { near: rafter - post / 2, far: rafter - post / 2 - door };
  const sides = { near: near - entrance.near, far: entrance.far - far };
  const beam = FESTIVAL_FLOOR + h + lintel.up;
  // where the guests' faces of the counter's two parts meet
  const corner = { x: wall + counter.out, z: near - counter.from };
  // the part across reaches the front, its end's cladding against the rail behind the front's slats
  const cross = depth - board - backing.rail.t - counter.out - counter.t;
  return [
    // the end towards the drinks bar, a way through left in its corner by the wall
    ...boards(
      "end-near",
      { x: (wall + passage + front) / 2, y, z: near - board / 2 },
      { w: depth - passage, h, d: board },
    ),
    ...boards("front-1", { x: front - board / 2, y, z: near - sides.near / 2 }, { w: board, h, d: sides.near }),
    // a black waste bin in the hall before the front, beginning right at the corner towards the drinks bar, its
    // wheels and handle towards the wooden wall
    ...wasteBin(
      "bar-waste-bin",
      {
        x: front + lounge.bin.gap + LAYOUT.returns.bin.d / 2,
        z: near - LAYOUT.returns.bin.w / 2,
      },
      true,
    ),
    // the wooden sign over the entrance, from the beam across it up, "BAR" in big letters on it facing the hall
    {
      ...block(
        "bar-lounge-sign-board",
        "tableWood",
        {
          x: front - lounge.sign.board.t / 2,
          y: beam - post + lounge.sign.board.h / 2,
          z: (entrance.near + entrance.far) / 2,
        },
        { w: lounge.sign.board.t, h: lounge.sign.board.h, d: door },
      ),
      grain: "z",
    },
    block(
      "bar-lounge-sign",
      "signBar",
      {
        x: front + lounge.sign.t / 2,
        y: beam - post + lounge.sign.board.h / 2,
        z: (entrance.near + entrance.far) / 2,
      },
      { w: lounge.sign.t, h: lounge.sign.h, d: lounge.sign.w },
    ),
    ...boards("front-2", { x: front - board / 2, y, z: far + sides.far / 2 }, { w: board, h, d: sides.far }),
    // the beam over the entrance, from the short post beside it to the other
    {
      ...block(
        "bar-lounge-lintel",
        "tableWood",
        { x: front - board - post / 2, y: beam - post / 2, z: (entrance.near + entrance.far) / 2 },
        { w: post, h: post, d: door },
      ),
      grain: "z",
    },
    // the posts up to the roof: in the front's corner, at its open end towards the stage, beside the entrance (the one
    // towards the stage only up to the beam over it), and at the near end's board beside the way through
    // (each the corner of its footprint given, the way in from it)
    ...[
      { x: front - board, z: near - board, in: { x: -1, z: -1 } },
      { x: front - board, z: far, in: { x: -1, z: 1 } },
      { x: front - board, z: entrance.near, in: { x: -1, z: 1 } },
      { x: front - board, z: entrance.far, in: { x: -1, z: -1 }, short: true },
      { x: wall + passage, z: near - board, in: { x: 1, z: -1 } },
    ].map((spot, k): BoxPart => {
      const x = spot.x + (spot.in.x * post) / 2;
      // its top under the roof where it is lowest over the post (towards the wall); its foot on the wooden floor,
      // which lifts it: that much shorter
      const top =
        "short" in spot
          ? beam
          : FESTIVAL_FLOOR + roofHeight(Math.min(spot.x, spot.x + spot.in.x * post)) - TENT.boards.lift;
      return {
        ...block(
          `bar-lounge-post-${k + 1}`,
          "tableWood",
          { x, y: (FESTIVAL_FLOOR + top) / 2, z: spot.z + (spot.in.z * post) / 2 },
          { w: post, h: top - FESTIVAL_FLOOR, d: post },
        ),
        grain: "y",
      };
    }),
    // the counter round its corner: the guests' face of the long part along the wall, of the other across
    // (the long part has the corner's feet: at the outer corner behind the cladding, and at the shelf's inner corner)
    ...barCounterLeg(
      "long",
      corner,
      { x: 0, z: -1 },
      { x: 1, z: 0 },
      counter.long,
      { cladding: 0, lower: -counter.t, upper: counter.upper.over },
      {
        front: [counter.post / 2, counter.long / 2, counter.long - counter.post / 2],
        back: [-counter.t - counter.lower.d + counter.post / 2, counter.long / 2, counter.long - counter.post / 2],
      },
    ),
    // (the front's slats stand on the wooden floor: their top higher by it)
    ...loungeCloths(near, far, { inner: front - board, outer: front, top: FESTIVAL_FLOOR + h + TENT.boards.lift }),
    ...barCounterLeg(
      "cross",
      corner,
      { x: 1, z: 0 },
      { x: 0, z: -1 },
      cross,
      { cladding: -counter.t, lower: -counter.t - counter.lower.d, upper: counter.upper.over - counter.upper.d },
      { front: [cross - counter.post / 2], back: [cross - counter.post / 2] },
    ),
  ];
}

/**
 * The light green cloths over the wooden bar (see `LAYOUT.bar.lounge.cloth`):
 * each from the side wall's eaves, sagging a little, up to the tent's first
 * aluminum purlin on the roof's slope, laid over it, and from it hanging
 * down loosely, sagging, to the top edge of the front's slats, where it is
 * fastened; none over the entrance.
 *
 * @param near - the bar's end towards the drinks bar (z)
 * @param far - its end towards the stage
 * @param slats - the slats' top edge: their inner and outer face (x) and their top
 * @param slats.inner - their face towards the wall
 * @param slats.outer - their face towards the hall
 * @param slats.top - their top
 * @returns their parts
 */
function loungeCloths(near: number, far: number, slats: { inner: number; outer: number; top: number }): BoxPart[] {
  /** A point of a cloth, seen from the bar's end. */
  type Spot = { x: number; y: number };
  const { at, w, eave, sag, hang, t, steps } = LAYOUT.bar.lounge.cloth;
  // the first purlin up the slope from the side wall (as the frame has it): its faces and its top
  const eaveX = TENT.side + TENT.binder.w / 2;
  const purlinX = eaveX + (TENT_MIDDLE.x - eaveX) / (TENT.slopePurlins + 1);
  const purlin = {
    inner: purlinX - TENT.slopePurlin / 2,
    outer: purlinX + TENT.slopePurlin / 2,
    top: purlinMiddle(purlinX, TENT.slopePurlin) + TENT.slopePurlin / 2,
  };
  const from = { x: TENT.side + TENT.binder.w, y: FESTIVAL_FLOOR + TENT.wall - eave };
  /**
   * A stretch of cloth hanging between two points, sagging in its middle.
   *
   * @param a - where it begins
   * @param b - where it ends
   * @param by - how far it sags
   * @returns its points
   */
  const hanging = (a: Spot, b: Spot, by: number): Spot[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const s = i / steps;
      return { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s - by * (1 - (2 * s - 1) ** 2) };
    });
  return Object.values(at).map((share, k): BoxPart => {
    const z = near - share * (near - far);
    const edge = slats;
    // its lower face: sagging up to the purlin, over it, sagging down to the edge and over that
    const lower = [
      ...hanging(from, { x: purlin.inner, y: purlin.top }, sag),
      ...hanging({ x: purlin.outer, y: purlin.top }, { x: edge.inner, y: edge.top }, hang),
      { x: edge.outer, y: edge.top },
    ];
    return {
      kind: "section",
      name: `canopy-cloth-${k + 1}`,
      material: "clothLime",
      thickness: w,
      outline: [...lower.map((q) => ({ x: q.x, y: q.y + t })), ...[...lower].reverse()],
      position: { x: 0, y: 0, z },
    };
  });
}

/**
 * A straight part of the wooden bar's counter (see `LAYOUT.bar.lounge.counter`):
 * its wooden cladding towards the guests, the narrow ledge on it, the wider
 * shelf under that on the bartender's side, the cladding round its open end,
 * and its dark wine red feet: behind the cladding up to the ledge (the guests see only
 * the wood), and at the shelf's back edge up to the shelf.
 * Laid out along `along` from the corner, the guests on the `out` side of its
 * face through the corner.
 *
 * @param leg - which part ("long" or "cross")
 * @param corner - where the guests' faces of both parts meet
 * @param along - the way it runs from the corner
 * @param out - the way towards its guests
 * @param length - how far it runs from the corner
 * @param starts - where (along it, from the corner) its cladding, shelf and ledge begin, so the corner closes
 * @param starts.cladding - the cladding's start
 * @param starts.lower - the shelf's start
 * @param starts.upper - the ledge's start
 * @param feet - where (along it, from the corner) its feet stand: their middles
 * @param feet.front - before the cladding
 * @param feet.back - behind, at the shelf's back edge
 * @returns its parts
 */
function barCounterLeg(
  leg: string,
  corner: FloorSpot,
  along: FloorSpot,
  out: FloorSpot,
  length: number,
  starts: { cladding: number; lower: number; upper: number },
  feet: { front: number[]; back: number[] },
): BoxPart[] {
  const { t, upper, lower, post } = LAYOUT.bar.lounge.counter;
  const name = `bar-lounge-counter-${leg}`;
  // a box from `a` to `b` along it, from `c` to `d` out towards the guests (both from the corner), `y` to `top` high
  const box = (
    part: string,
    material: BoxMaterial,
    span: { a: number; b: number; c: number; d: number },
    y: number,
    top: number,
  ): BoxPart => {
    const xs = [span.a, span.b].flatMap((a) => [span.c, span.d].map((c) => corner.x + a * along.x + c * out.x));
    const zs = [span.a, span.b].flatMap((a) => [span.c, span.d].map((c) => corner.z + a * along.z + c * out.z));
    return block(
      `${name}-${part}`,
      material,
      { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (y + top) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 },
      { w: Math.max(...xs) - Math.min(...xs), h: top - y, d: Math.max(...zs) - Math.min(...zs) },
    );
  };
  const ledge = FESTIVAL_FLOOR + upper.top - upper.t;
  const shelf = FESTIVAL_FLOOR + lower.top;
  return [
    {
      ...box("cladding", "tableWood", { a: starts.cladding, b: length, c: -t, d: 0 }, FESTIVAL_FLOOR, ledge),
      grain: "y",
    },
    box(
      "upper",
      "tableWood",
      { a: starts.upper, b: length + t, c: upper.over - upper.d, d: upper.over },
      ledge,
      FESTIVAL_FLOOR + upper.top,
    ),
    box(
      "lower",
      "tableWood",
      { a: starts.lower, b: length, c: -t - lower.d, d: -t },
      FESTIVAL_FLOOR + lower.top - lower.t,
      FESTIVAL_FLOOR + lower.top,
    ),
    // the cladding round its open end, beyond the shelf's end: low across the shelf's depth up to the shelf, high
    // before it (over the front feet) up to the ledge
    {
      ...box("end", "tableWood", { a: length, b: length + t, c: -t - lower.d, d: 0 }, FESTIVAL_FLOOR, shelf),
      grain: "y",
    },
    { ...box("end-top", "tableWood", { a: length, b: length + t, c: -t - post, d: 0 }, shelf, ledge), grain: "y" },
    ...feet.front.map((a, k) =>
      box(
        `post-front-${k + 1}`,
        "wineRed",
        { a: a - post / 2, b: a + post / 2, c: -t - post, d: -t },
        FESTIVAL_FLOOR,
        ledge,
      ),
    ),
    ...feet.back.map((a, k) =>
      box(
        `post-back-${k + 1}`,
        "wineRed",
        { a: a - post / 2, b: a + post / 2, c: -t - lower.d, d: -t - lower.d + post },
        FESTIVAL_FLOOR,
        FESTIVAL_FLOOR + lower.top - lower.t,
      ),
    ),
  ];
}

/**
 * A stack of speakers at a front corner of the stage (see {@link LAYOUT}):
 * two bass boxes, one on the other, and two wedges on them tilted down
 * towards the hall, a grille on each front.
 *
 * @param side - which side ("left" or "right")
 * @param at - the middle of the stack's front at the deck
 * @returns its parts
 */
function speakerStack(side: "left" | "right", at: Vec3): BoxPart[] {
  const { bass, top, grille, pin } = LAYOUT.stage.speakers;
  const name = `stage-speaker-${side}`;
  const boxes = [0, 1].flatMap((k): BoxPart[] => {
    const y = at.y + (k + 1 / 2) * bass.h;
    return [
      block(`${name}-bass-${k + 1}`, "black", { x: at.x, y, z: at.z - bass.d / 2 }, bass),
      block(
        `${name}-bass-${k + 1}-grille`,
        "charcoal",
        { x: at.x, y, z: at.z + grille.t / 2 },
        { w: bass.w - 2 * grille.inset, h: bass.h - 2 * grille.inset, d: grille.t },
      ),
    ];
  });
  // each wedge hinged at the bottom of its front, on the front's top of the one below
  const slant = (top.front - top.back) / 2;
  const wedge = [
    { z: 0, y: 0 },
    { z: 0, y: top.front },
    { z: -top.d, y: top.front - slant },
    { z: -top.d, y: slant },
  ];
  let hinge = { z: at.z, y: at.y + 2 * bass.h };
  // the top of the box below: from its front to its back
  let below = { front: hinge, back: { z: at.z - bass.d, y: hinge.y } };
  const wedges = [top.tilts.lower, top.tilts.upper].flatMap((tilt, k): BoxPart[] => {
    // turned down towards the hall: the front's top forward
    const turn = (p: { z: number; y: number }): { z: number; y: number } => ({
      z: hinge.z + p.z * Math.cos(tilt) + p.y * Math.sin(tilt),
      y: hinge.y - p.z * Math.sin(tilt) + p.y * Math.cos(tilt),
    });
    const face = turn({ z: grille.t / 2, y: top.front / 2 });
    // the pin from the box below straight up to the wedge's bottom, `in` from its back
    const head = turn({ z: pin.in - top.d, y: (slant * (top.d - pin.in)) / top.d });
    const share = (below.front.z - head.z) / (below.front.z - below.back.z);
    const foot = { z: head.z, y: below.front.y + share * (below.back.y - below.front.y) };
    const parts: BoxPart[] = [
      {
        kind: "profile",
        name: `${name}-top-${k + 1}`,
        material: "black",
        thickness: top.w,
        outline: wedge.map(turn),
        position: { x: at.x, y: 0, z: 0 },
      },
      {
        name: `${name}-top-${k + 1}-grille`,
        material: "charcoal",
        size: { w: top.w - 2 * grille.inset, h: top.front - 2 * grille.inset, d: grille.t },
        position: { x: at.x, ...face },
        tilt,
      },
      {
        kind: "tube",
        name: `${name}-top-${k + 1}-pin`,
        material: "chrome",
        radius: pin.r,
        points: [
          { x: at.x, ...foot },
          { x: at.x, ...head },
        ],
        position: ORIGIN,
      },
    ];
    // the next one hinged on this one's front top, its pin standing on this one's top
    below = { front: turn({ z: 0, y: top.front }), back: turn({ z: -top.d, y: top.front - slant }) };
    hinge = below.front;
    return parts;
  });
  return [...boxes, ...wedges, ...monitor(name, side, at)];
}

/**
 * A wedge monitor on the stage's front edge (see {@link LAYOUT}): a black
 * wedge, its slanted face towards the orchestra, a grille on it.
 *
 * @param name - its name
 * @param at - its middle on the deck
 * @returns its parts
 */
function wedgeMonitor(name: string, at: Vec3): BoxPart[] {
  const { w, d, h, lip, top } = LAYOUT.stage.wedges;
  const { inset, t } = LAYOUT.stage.speakers.grille;
  const band = at.z - d / 2;
  const hall = at.z + d / 2;
  // the face from its lip up to the top
  const face = { from: { z: band, y: at.y + lip }, to: { z: hall - top, y: at.y + h } };
  const rise = { z: face.to.z - face.from.z, y: face.to.y - face.from.y };
  const length = Math.hypot(rise.z, rise.y);
  return [
    {
      kind: "profile",
      name,
      material: "black",
      thickness: w,
      outline: [{ z: hall, y: at.y }, { z: band, y: at.y }, face.from, face.to, { z: hall, y: at.y + h }],
      position: { x: at.x, y: 0, z: 0 },
    },
    {
      name: `${name}-grille`,
      material: "charcoal",
      size: { w: w - 2 * inset, h: length - 2 * inset, d: t },
      // on the face's middle, standing out of it towards the orchestra
      position: {
        x: at.x,
        y: (face.from.y + face.to.y) / 2 + ((rise.z / length) * t) / 2,
        z: (face.from.z + face.to.z) / 2 - ((rise.y / length) * t) / 2,
      },
      tilt: Math.atan2(rise.z, rise.y),
    },
  ];
}

/**
 * The small speaker beside a stack, on its inner side (see {@link LAYOUT}):
 * a black box on the deck turned towards the stage's middle, its grille on
 * its front.
 *
 * @param name - the stack's name
 * @param side - which side the stack stands on
 * @param at - the middle of the stack's front at the deck
 * @returns its parts
 */
function monitor(name: string, side: "left" | "right", at: Vec3): BoxPart[] {
  const { bass, grille, monitor: box } = LAYOUT.stage.speakers;
  const towards = side === "left" ? 1 : -1;
  const turn = towards * box.turn;
  // seen from above, turned round its middle
  const turned = (x: number, z: number): { x: number; z: number } => ({
    x: x * Math.cos(turn) + z * Math.sin(turn),
    z: -x * Math.sin(turn) + z * Math.cos(turn),
  });
  const rectangle = (w: number, d: number, z = 0): { x: number; z: number }[] =>
    [
      [-w / 2, z - d / 2],
      [w / 2, z - d / 2],
      [w / 2, z + d / 2],
      [-w / 2, z + d / 2],
    ].map(([x, zz]) => turned(x, zz));
  const half = {
    x: (box.w * Math.cos(box.turn) + box.d * Math.sin(box.turn)) / 2,
    z: (box.w * Math.sin(box.turn) + box.d * Math.cos(box.turn)) / 2,
  };
  const middle = { x: at.x + towards * (bass.w / 2 + box.gap + half.x), z: at.z - half.z };
  return [
    {
      kind: "flat",
      name: `${name}-monitor`,
      material: "black",
      thickness: box.h,
      outline: rectangle(box.w, box.d),
      position: { x: middle.x, y: at.y + box.h / 2, z: middle.z },
    },
    {
      kind: "flat",
      name: `${name}-monitor-grille`,
      material: "charcoal",
      thickness: box.h - 2 * grille.inset,
      outline: rectangle(box.w - 2 * grille.inset, grille.t, box.d / 2 + grille.t / 2),
      position: { x: middle.x, y: at.y + box.h / 2, z: middle.z },
    },
  ];
}

/** The stage's edges on the floor: its sides (x) and its back and front (z). */
interface StageEdges {
  left: number;
  right: number;
  back: number;
  front: number;
}

/**
 * The stage's deck of single elements (see `LAYOUT.stage.deck`): the
 * aluminum frame under them all (the part the stage's top is taken from),
 * their dark boards side by side, thin seams between them, and the legs at
 * their corners, open beneath.
 *
 * @param edges - the stage's edges
 * @returns its parts
 */
function stageDeck(edges: StageEdges): BoxPart[] {
  const { left, right, back, front } = edges;
  const { w, d, t, gap, proud, frame, leg } = LAYOUT.stage.deck;
  const top = FESTIVAL_FLOOR + LAYOUT.stage.h;
  const across = Math.round((right - left) / w);
  const along = Math.round((front - back) / d);
  const size = { w: (right - left) / across, d: (front - back) / along };
  const grid = <T>(columns: number, rows: number, make: (i: number, j: number) => T): T[] =>
    Array.from({ length: columns * rows }, (_, k) => make(k % columns, Math.floor(k / columns)));
  return [
    block(
      "stage-deck",
      "metal",
      { x: (left + right) / 2, y: top - frame / 2, z: (back + front) / 2 },
      { w: right - left, h: frame, d: front - back },
    ),
    ...grid(across, along, (i, j) =>
      block(
        `stage-deck-board-${i + 1}-${j + 1}`,
        "stageBoard",
        { x: left + (i + 1 / 2) * size.w, y: top + proud - t / 2, z: back + (j + 1 / 2) * size.d },
        { w: size.w - gap, h: t, d: size.d - gap },
      ),
    ),
    // the outer legs just inside the frame
    ...grid(across + 1, along + 1, (i, j) =>
      post(
        `stage-deck-leg-${i + 1}-${j + 1}`,
        "metal",
        {
          x: Math.min(Math.max(left + i * size.w, left + leg), right - leg),
          z: Math.min(Math.max(back + j * size.d, back + leg), front - leg),
        },
        FESTIVAL_FLOOR,
        top - frame,
        leg,
      ),
    ),
  ];
}

/**
 * The black cloth along the stage's front and sides (see
 * `LAYOUT.stage.skirt`): for each a straight strip hung on the outside of the
 * frame, from its top down to the floor, the front one across the sides' ends.
 *
 * @param edges - the stage's edges
 * @returns its parts
 */
function stageSkirts(edges: StageEdges): BoxPart[] {
  const { t } = LAYOUT.stage.skirt;
  const top = FESTIVAL_FLOOR + LAYOUT.stage.h;
  const y = (FESTIVAL_FLOOR + top) / 2;
  const h = top - FESTIVAL_FLOOR;
  const along = edges.front - edges.back;
  return [
    block(
      "stage-skirt-front",
      "stageSkirt",
      { x: (edges.left + edges.right) / 2, y, z: edges.front + t / 2 },
      { w: edges.right - edges.left + 2 * t, h, d: t },
    ),
    block(
      "stage-skirt-left",
      "stageSkirt",
      { x: edges.left - t / 2, y, z: edges.back + along / 2 },
      { w: t, h, d: along },
    ),
    block(
      "stage-skirt-right",
      "stageSkirt",
      { x: edges.right + t / 2, y, z: edges.back + along / 2 },
      { w: t, h, d: along },
    ),
  ];
}

/**
 * A single stage element standing on its own (a step of the stairs): its
 * aluminum frame (named `name`), its dark board on it (see `LAYOUT.stage.deck`)
 * and a leg at each corner, open beneath.
 *
 * @param name - its name
 * @param middle - its middle on the floor
 * @param top - the height of its frame's top
 * @param size - its size: `w` along x, `d` along z
 * @param size.w - along x
 * @param size.d - along z
 * @returns its parts
 */
function stageElement(name: string, middle: FloorSpot, top: number, size: { w: number; d: number }): BoxPart[] {
  const { t, gap, proud, frame, leg } = LAYOUT.stage.deck;
  return [
    block(name, "metal", { x: middle.x, y: top - frame / 2, z: middle.z }, { w: size.w, h: frame, d: size.d }),
    block(
      `${name}-board`,
      "stageBoard",
      { x: middle.x, y: top + proud - t / 2, z: middle.z },
      { w: size.w - gap, h: t, d: size.d - gap },
    ),
    ...[-1, 1]
      .flatMap((sx) => [-1, 1].map((sz) => ({ sx, sz })))
      .map(({ sx, sz }, k) =>
        post(
          `${name}-leg-${k + 1}`,
          "metal",
          { x: middle.x + sx * (size.w / 2 - leg), z: middle.z + sz * (size.d / 2 - leg) },
          FESTIVAL_FLOOR,
          top - frame,
          leg,
        ),
      ),
  ];
}

/**
 * The aluminum railing round the stage (see `LAYOUT.stage.railing`), in
 * three runs of corners: a piece along the front from the left corner, round
 * it and back along the left side to the stair; from the stair round the back
 * to the right stair; and the right side's mirror of the first. Posts at each
 * corner and evenly between, three rails along each straight.
 *
 * @param edges - the stage's edges
 * @param stair - where (z) the side stairs meet the stage, from their back to their front
 * @param stair.from - their back
 * @param stair.to - their front
 * @returns its parts
 */
function stageRailing(edges: StageEdges, stair: { from: number; to: number }): BoxPart[] {
  const { h, mid, low, r, out, every, front: piece } = LAYOUT.stage.railing;
  const deck = FESTIVAL_FLOOR + LAYOUT.stage.h;
  const clamp = deck - LAYOUT.stage.deck.frame;
  const x = { left: edges.left - out, right: edges.right + out };
  const z = { back: edges.back - out, front: edges.front + out };
  // the posts beside a stair clear of it
  const gap = { from: stair.from - r, to: stair.to + r };
  const runs = [
    {
      name: "left",
      corners: [
        { x: edges.left + piece, z: z.front },
        { x: x.left, z: z.front },
        { x: x.left, z: gap.to },
      ],
    },
    {
      name: "back",
      corners: [
        { x: x.left, z: gap.from },
        { x: x.left, z: z.back },
        { x: x.right, z: z.back },
        { x: x.right, z: gap.from },
      ],
    },
    {
      name: "right",
      corners: [
        { x: edges.right - piece, z: z.front },
        { x: x.right, z: z.front },
        { x: x.right, z: gap.to },
      ],
    },
  ];
  return runs.flatMap(({ name, corners }) => {
    const straights = corners.slice(1).map((end, k) => ({ start: corners[k], end }));
    const posts = [
      corners[0],
      ...straights.flatMap(({ start, end }) => {
        const count = Math.ceil(Math.hypot(end.x - start.x, end.z - start.z) / every);
        return Array.from({ length: count }, (_, i) => ({
          x: start.x + ((end.x - start.x) * (i + 1)) / count,
          z: start.z + ((end.z - start.z) * (i + 1)) / count,
        }));
      }),
    ];
    return [
      ...posts.map((at, k) => post(`stage-railing-${name}-post-${k + 1}`, "metal", at, clamp, deck + h, r)),
      ...straights.flatMap(({ start, end }, k) =>
        [h, mid, low].map((up, n): BoxPart => ({
          kind: "tube",
          name: `stage-railing-${name}-rail-${k + 1}-${n + 1}`,
          material: "metal",
          radius: r,
          points: [
            { x: start.x, y: deck + up, z: start.z },
            { x: end.x, y: deck + up, z: end.z },
          ],
          position: ORIGIN,
        })),
      ),
    ];
  });
}

/**
 * The stage at the far end: the deck and its railing, a stair of stage
 * elements at each side, a stack of speakers at each front corner, two wedge
 * monitors at its front edge and the conductor's music stand.
 *
 * @returns its parts
 */
function stage(): BoxPart[] {
  const { fromEnd, toEnd, fromSide, toSide, h, step, speakers, musicStand: musicStandSpot, linden } = LAYOUT.stage;
  const front = TENT.end - fromEnd;
  const back = TENT.end - toEnd;
  const left = TENT.side + fromSide;
  const right = TENT.side + toSide;
  const deck = FESTIVAL_FLOOR + h;
  const middle = (left + right) / 2;
  // the stairs in the middle of the stage's sides
  const stairZ = (front + back) / 2;
  return [
    ...stageDeck({ left, right, back, front }),
    ...stageSkirts({ left, right, back, front }),
    ...stageRailing({ left, right, back, front }, { from: stairZ - step.w / 2, to: stairZ + step.w / 2 }),
    // a wide stair up at each side, in its middle (the band comes up there)
    ...[
      { side: "left", edge: left, way: -1 },
      { side: "right", edge: right, way: 1 },
    ].flatMap(({ side, edge, way }) =>
      // each step a stage element of its own on its legs, its tread from the one above out
      Array.from({ length: step.count }, (_, i) =>
        stageElement(
          `stage-stair-${side}-step-${i + 1}`,
          { x: edge + way * (step.count - i - 1 / 2) * step.d, z: stairZ },
          FESTIVAL_FLOOR + (i + 1) * step.h,
          { w: step.d, d: step.w },
        ),
      ).flat(),
    ),
    ...speakerStack("left", { x: left + speakers.in, y: deck, z: front - speakers.from }),
    ...speakerStack("right", { x: right - speakers.in, y: deck, z: front - speakers.from }),
    ...[-1, 1].flatMap((way, k) =>
      wedgeMonitor(`stage-wedge-${k + 1}`, {
        x: middle + way * LAYOUT.stage.wedges.apart,
        y: deck,
        z: front - LAYOUT.stage.wedges.from,
      }),
    ),
    ...musicStand({ x: middle, y: deck, z: front - LAYOUT.stage.orchestra.from - musicStandSpot.before }),
    // the conductor's podium in front of the orchestra (its chairs: see FESTIVAL_REPEATS)
    block(
      "stage-podium",
      "charcoal",
      { x: middle, y: deck + LAYOUT.stage.orchestra.podium.h / 2, z: front - LAYOUT.stage.orchestra.from },
      LAYOUT.stage.orchestra.podium,
    ),
    // a flower bed at the front edge on each side and one in the middle between the wedge monitors, the drum kit
    // at the back
    ...flowerBed("left", left + LAYOUT.stage.flowers.in + LAYOUT.stage.flowers.w / 2, deck, front),
    ...flowerBed("right", right - LAYOUT.stage.flowers.in - LAYOUT.stage.flowers.w / 2, deck, front),
    ...flowerBed("middle", middle, deck, front),
    ...drumKit({ x: middle, y: deck, z: back + LAYOUT.stage.drums.from }),
    ...xylophone({ x: middle + LAYOUT.stage.drums.xylophone.x, y: deck, z: back + LAYOUT.stage.drums.from }),
    ...timpani({ x: middle + LAYOUT.stage.drums.timpani.x, y: deck, z: back + LAYOUT.stage.drums.from }),
    // a slim young tree right at each corner
    ...[left, right]
      .flatMap((x) => [back, front].map((z) => ({ x, z })))
      .flatMap((corner, k) => {
        const inward = { x: Math.sign(middle - corner.x), z: Math.sign((front + back) / 2 - corner.z) };
        return lindenTree(
          `stage-linden-${k + 1}`,
          { x: corner.x + inward.x * linden.inset, y: deck, z: corner.z + inward.z * linden.inset },
          inward,
        );
      }),
  ];
}

/**
 * A leaf of the stage's trees: lobed like a maple's, its pointed lobes round
 * it, lying flat, or standing facing the front or the side (the leaves turned
 * every way).
 *
 * @param name - its name
 * @param middle - its middle
 * @param way - which way it faces: up (0), the front (1) or the side (2)
 * @returns the leaf
 */
function lindenLeaf(name: string, middle: Vec3, way: number): BoxPart {
  const { l, w, t, steps } = LAYOUT.stage.linden.leaf;
  // the lobes' tips and the notches between them in turn
  const oval = Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * 2 * Math.PI;
    const r = (i % 2 === 0 ? l : w) / 2;
    return { along: r * Math.cos(angle), across: r * Math.sin(angle) };
  });
  const base = { name, material: "lindenLeaves" as const, thickness: t, position: middle };
  if (way === 0) return { ...base, kind: "flat", outline: oval.map((q) => ({ x: q.along, z: q.across })) };
  if (way === 1) return { ...base, kind: "section", outline: oval.map((q) => ({ x: q.along, y: q.across })) };
  return { ...base, kind: "profile", outline: oval.map((q) => ({ z: q.along, y: q.across })) };
}

/** Ways a leaf can face (see {@link lindenLeaf}). */
const LEAF_WAYS = 3;

/**
 * A flower bed at the stage's front edge (see {@link LAYOUT}): a wooden box,
 * soil on it, mounds of leaves and flowers in three colors over them.
 *
 * @param side - where it stands ("left", "middle" or "right")
 * @param x - its middle across
 * @param deck - the stage's top
 * @param front - the stage's front edge
 * @returns its parts
 */
function flowerBed(side: string, x: number, deck: number, front: number): BoxPart[] {
  const { w, d, h, from, soil, leaves, flower } = LAYOUT.stage.flowers;
  const name = `stage-flowers-${side}`;
  const z = front - from - d / 2;
  const top = deck + h;
  return [
    block(`${name}-box`, "tableWood", { x, y: deck + h / 2, z }, { w, h, d }),
    block(`${name}-soil`, "charcoal", { x, y: top + soil / 2, z }, { w: w - 2 * soil, h: soil, d: d - 2 * soil }),
    ...Array.from({ length: leaves.count }, (_, k) =>
      ellipsoid(
        `${name}-leaves-${k + 1}`,
        "lindenLeaves",
        { x: x - w / 2 + ((k + 1 / 2) * w) / leaves.count, y: top - leaves.sink, z },
        Math.min(leaves.r, d / 2),
        leaves.h,
      ),
    ),
    ...Array.from({ length: flower.count }, (_, k) =>
      ellipsoid(
        `${name}-flower-${k + 1}`,
        flower.looks[k % flower.looks.length],
        {
          x: x - w / 2 + ((k + 1) * w) / (flower.count + 1),
          y: top + flower.up,
          z: z + (k % 2 === 0 ? -1 : 1) * flower.apart,
        },
        flower.r,
        2 * flower.r,
      ),
    ),
  ];
}

/**
 * The drum kit at the back of the stage (see {@link LAYOUT}), as in the
 * photo: red shells with chrome hoops and white heads; the bass drum lying in
 * the middle on its spurs, its pedal at the back; two toms on a mount on it;
 * the snare on its stand and the hi-hat with its pedal on the drummer's left,
 * the floor tom on three legs on his right; a cymbal on a stand on either
 * side behind them; the drummer's stool; all the stands on three legs. Beside
 * the kit the big drum upright on its legs.
 *
 * @param at - the kit's middle on the stage
 * @returns its parts
 */
function drumKit(at: Vec3): BoxPart[] {
  const { throne, shell, kick, tom, snare, floorTom, hiHat, cymbals, bell, tripod, stand, bigDrum } =
    LAYOUT.stage.drums;
  const name = (part: string): string => `stage-drums-${part}`;
  const round = (
    part: string,
    material: BoxMaterial,
    axis: "y" | "z",
    radius: number,
    length: number,
    position: Vec3,
  ): BoxPart => ({ kind: "cylinder", name: name(part), material, axis, radius, length, position });
  /**
   * A drum: its red shell, a chrome hoop round each head and the white heads.
   *
   * @param part - its name
   * @param r - its radius
   * @param h - how long its shell is
   * @param middle - its middle
   * @param axis - upright, or lying along the stage's depth
   * @returns its parts
   */
  const drum = (part: string, r: number, h: number, middle: Vec3, axis: "y" | "z" = "y"): BoxPart[] => {
    const along = (by: number): Vec3 =>
      axis === "y" ? { ...middle, y: middle.y + by } : { ...middle, z: middle.z + by };
    return [
      round(part, "tagRed", axis, r, h, middle),
      ...[-1, 1].flatMap((end, k) => [
        round(
          `${part}-hoop-${k + 1}`,
          "chrome",
          axis,
          r + shell.hoop.over,
          shell.hoop.h,
          along((end * (h - shell.hoop.h)) / 2),
        ),
        round(
          `${part}-head-${k + 1}`,
          "sumupWhite",
          axis,
          r - shell.rim,
          shell.head,
          along((end * (h + shell.head)) / 2),
        ),
      ]),
    ];
  };
  /**
   * A stand on three legs: its post up to `top`, the legs from the post down and out to the stage.
   *
   * @param part - its name (the post's)
   * @param foot - where it stands
   * @param foot.x - across
   * @param foot.z - along
   * @param top - how high its post reaches
   * @returns its parts
   */
  const onTripod = (part: string, foot: { x: number; z: number }, top: number): BoxPart[] => [
    post(name(part), "chrome", foot, at.y, top, stand),
    ...Array.from({ length: tripod.legs }, (_, k): BoxPart => {
      const angle = ((k + 1 / 2) / tripod.legs) * 2 * Math.PI;
      return {
        kind: "tube",
        name: name(`${part}-leg-${k + 1}`),
        material: "chrome",
        radius: tripod.leg,
        points: [
          { x: foot.x, y: at.y + Math.min(tripod.knee, top - at.y), z: foot.z },
          {
            x: foot.x + tripod.spread * Math.cos(angle),
            y: at.y + tripod.leg,
            z: foot.z + tripod.spread * Math.sin(angle),
          },
        ],
        position: ORIGIN,
      };
    }),
  ];
  const disc = (part: string, r: number, t: number, middle: Vec3): BoxPart => round(part, "brass", "y", r, t, middle);
  // the bass drum lying in the middle, its heads towards the hall and towards the drummer
  const kickAt = { x: at.x, y: at.y + kick.lift + kick.r, z: at.z + kick.z };
  const kickFront = kickAt.z + kick.d / 2;
  const kickBack = kickAt.z - kick.d / 2;
  const kickTop = kickAt.y + kick.r;
  const { pedal } = kick;
  const tomMiddle = kickTop + tom.up + tom.h / 2;
  const snareAt = { x: at.x + snare.x, z: at.z + snare.z };
  const hiHatAt = { x: at.x + hiHat.x, z: at.z + hiHat.z };
  const floorTomAt = { x: at.x + floorTom.x, z: at.z + floorTom.z };
  const throneAt = { x: at.x, z: at.z - throne.back };
  const big = { x: at.x + bigDrum.x, y: at.y + bigDrum.up, z: at.z + bigDrum.z };
  return [
    // the stool behind the kit
    ...onTripod("throne", throneAt, at.y + throne.h - throne.t),
    round("throne-seat", "black", "y", throne.r, throne.t, { ...throneAt, y: at.y + throne.h - throne.t / 2 }),
    ...drum("bass", kick.r, kick.d, kickAt, "z"),
    // its spurs at the front, out to both sides
    ...[-1, 1].map((side, k): BoxPart => ({
      kind: "tube",
      name: name(`bass-spur-${k + 1}`),
      material: "chrome",
      radius: kick.spur.r,
      points: [
        { x: kickAt.x + side * kick.r, y: kickAt.y - kick.spur.drop, z: kickFront - kick.spur.fore },
        { x: kickAt.x + side * (kick.r + kick.spur.out), y: at.y + kick.spur.r, z: kickFront },
      ],
      position: ORIGIN,
    })),
    // its pedal at the back, the beater up before the head
    block(
      name("bass-pedal"),
      "chrome",
      { x: kickAt.x, y: at.y + pedal.h / 2, z: kickBack - pedal.l / 2 },
      { w: pedal.w, h: pedal.h, d: pedal.l },
    ),
    {
      kind: "tube",
      name: name("bass-beater-rod"),
      material: "chrome",
      radius: pedal.beater.rod,
      points: [
        { x: kickAt.x, y: at.y + pedal.h, z: kickBack - pedal.beater.off - pedal.beater.l },
        { x: kickAt.x, y: at.y + pedal.beater.up, z: kickBack - pedal.beater.off - pedal.beater.l / 2 },
      ],
      position: ORIGIN,
    },
    round("bass-beater", "sumupWhite", "z", pedal.beater.r, pedal.beater.l, {
      x: kickAt.x,
      y: at.y + pedal.beater.up,
      z: kickBack - pedal.beater.off - pedal.beater.l / 2,
    }),
    // the toms on their mount on the bass drum
    post(name("tom-stand"), "chrome", { x: at.x, z: at.z + tom.z }, kickTop, tomMiddle, tom.mount),
    {
      kind: "tube",
      name: name("tom-arm"),
      material: "chrome",
      radius: tom.mount,
      points: [
        { x: at.x - tom.apart + tom.r, y: tomMiddle, z: at.z + tom.z },
        { x: at.x + tom.apart - tom.r, y: tomMiddle, z: at.z + tom.z },
      ],
      position: ORIGIN,
    },
    ...[-1, 1].flatMap((s, k) =>
      drum(`tom-${k + 1}`, tom.r, tom.h, { x: at.x + s * tom.apart, y: tomMiddle, z: at.z + tom.z }),
    ),
    // the snare on its stand
    ...drum("snare", snare.r, snare.h, { ...snareAt, y: at.y + snare.top - snare.h / 2 }),
    ...onTripod("snare-stand", snareAt, at.y + snare.top - snare.h),
    // the floor tom on its three legs
    ...drum("floor-tom", floorTom.r, floorTom.h, { ...floorTomAt, y: at.y + floorTom.lift + floorTom.h / 2 }),
    ...Array.from({ length: floorTom.legs }, (_, k) => {
      const angle = (k / floorTom.legs) * 2 * Math.PI;
      const out = floorTom.r + floorTom.out + stand;
      return post(
        name(`floor-tom-leg-${k + 1}`),
        "chrome",
        { x: floorTomAt.x + out * Math.cos(angle), z: floorTomAt.z + out * Math.sin(angle) },
        at.y,
        at.y + floorTom.lift + floorTom.grip,
        stand,
      );
    }),
    // the hi-hat: two cymbals on their stand, its pedal towards the drummer
    ...onTripod("hi-hat-stand", hiHatAt, at.y + hiHat.top + hiHat.gap + bell.h),
    disc("hi-hat-bottom", hiHat.r, hiHat.t, { ...hiHatAt, y: at.y + hiHat.top }),
    disc("hi-hat-top", hiHat.r, hiHat.t, { ...hiHatAt, y: at.y + hiHat.top + hiHat.gap }),
    block(
      name("hi-hat-pedal"),
      "chrome",
      { x: hiHatAt.x, y: at.y + hiHat.pedal.h / 2, z: hiHatAt.z - hiHat.pedal.l / 2 },
      { w: hiHat.pedal.w, h: hiHat.pedal.h, d: hiHat.pedal.l },
    ),
    // the cymbals on their stands, each with its bell
    ...cymbals.flatMap((c, k): BoxPart[] => [
      ...onTripod(`cymbal-${k + 1}-stand`, { x: at.x + c.x, z: at.z + c.z }, at.y + c.top),
      disc(`cymbal-${k + 1}`, c.r, c.t, { x: at.x + c.x, y: at.y + c.top, z: at.z + c.z }),
      disc(`cymbal-${k + 1}-bell`, bell.r, bell.h, {
        x: at.x + c.x,
        y: at.y + c.top + (c.t + bell.h) / 2,
        z: at.z + c.z,
      }),
    ]),
    // the big drum beside it, upright on its legs, its heads to the sides
    {
      kind: "cylinder",
      name: "stage-big-drum",
      material: "tagRed",
      axis: "x",
      radius: bigDrum.r,
      length: bigDrum.w,
      position: big,
    },
    ...[-1, 1].map((side, k): BoxPart => ({
      kind: "cylinder",
      name: `stage-big-drum-head-${k + 1}`,
      material: "sumupWhite",
      axis: "x",
      radius: bigDrum.r - bigDrum.rim,
      length: bigDrum.head,
      position: { ...big, x: big.x + side * (bigDrum.w / 2 + bigDrum.head / 2) },
    })),
    // its legs up into its shell, at either end, before and behind its bottom
    ...[-1, 1]
      .flatMap((side) =>
        [-1, 1].map((way) => ({
          x: big.x + side * (bigDrum.w / 2 - bigDrum.rim),
          z: big.z + way * bigDrum.spread * bigDrum.r,
        })),
      )
      .map((foot, k) =>
        post(
          `stage-big-drum-leg-${k + 1}`,
          "chrome",
          foot,
          at.y,
          big.y - bigDrum.r * Math.sqrt(1 - bigDrum.spread ** 2) + bigDrum.rim,
          bigDrum.leg,
        ),
      ),
  ];
}

/**
 * The conductor's music stand (see {@link LAYOUT}): on three legs, a post up
 * to the desk leaning back, facing her (+z), the score on it.
 *
 * @param foot - where it stands on the stage
 * @returns its parts
 */
function musicStand(foot: Vec3): BoxPart[] {
  const { h, r, legs, desk, ledge, score } = LAYOUT.stage.musicStand;
  const tilt = -desk.lean;
  // the desk's way up and the way its face looks (towards the conductor, a little up)
  const up = { y: Math.cos(tilt), z: Math.sin(tilt) };
  const facing = { y: -Math.sin(tilt), z: Math.cos(tilt) };
  const middle = { x: foot.x, y: foot.y + h, z: foot.z };
  const off = (out: number, along = 0): Vec3 => ({
    x: middle.x,
    y: middle.y + facing.y * out + up.y * along,
    z: middle.z + facing.z * out + up.z * along,
  });
  const plate = (name: string, material: BoxMaterial, at: Vec3, size: Size): BoxPart => ({
    name,
    material,
    size,
    position: at,
    tilt,
  });
  return [
    post("stage-music-stand-post", "black", foot, foot.y, middle.y, r),
    ...Array.from({ length: legs.count }, (_, k): BoxPart => {
      const angle = (k / legs.count) * 2 * Math.PI;
      return {
        kind: "tube",
        name: `stage-music-stand-leg-${k + 1}`,
        material: "black",
        radius: legs.r,
        points: [
          { x: foot.x, y: foot.y + legs.lift, z: foot.z },
          { x: foot.x + legs.out * Math.sin(angle), y: foot.y + legs.r, z: foot.z + legs.out * Math.cos(angle) },
        ],
        position: ORIGIN,
      };
    }),
    plate("stage-music-stand-desk", "black", off(r + desk.t / 2), { w: desk.w, h: desk.h, d: desk.t }),
    plate("stage-music-stand-ledge", "black", off(r + desk.t + ledge.d / 2, -desk.h / 2), {
      w: desk.w,
      h: ledge.h,
      d: ledge.d,
    }),
    plate("stage-music-stand-score", "sumupWhite", off(r + desk.t + score.t / 2, ledge.h / 2), {
      w: score.w,
      h: score.h,
      d: score.t,
    }),
  ];
}

/** Where a sharp lies between the naturals beside it (counted in naturals). */
const SHARP_PLACE = 0.5;

/** The naturals of an octave from C, each marked if a sharp follows it (none after E and B). */
const OCTAVE = [
  { sharp: true },
  { sharp: true },
  { sharp: false },
  { sharp: true },
  { sharp: true },
  { sharp: true },
  { sharp: false },
];

/**
 * The timpani beyond the xylophone (see {@link LAYOUT}): its copper kettle
 * lying with the head on top, on three legs.
 *
 * @param at - its middle on the stage
 * @returns its parts
 */
function timpani(at: Vec3): BoxPart[] {
  const { lift, legs, out, head, profile } = LAYOUT.stage.drums.timpani;
  const top = profile[profile.length - 1].along;
  const rim = Math.max(...profile.map((q) => q.r));
  return [
    {
      kind: "lathe",
      name: "stage-timpani-kettle",
      material: "brass",
      axis: "y",
      profile,
      position: { ...at, y: at.y + lift },
    },
    {
      kind: "cylinder",
      name: "stage-timpani-head",
      material: "sumupWhite",
      axis: "y",
      radius: rim,
      length: head,
      position: { ...at, y: at.y + lift + top + head / 2 },
    },
    ...Array.from({ length: legs }, (_, k) => {
      const angle = (k / legs) * 2 * Math.PI;
      return post(
        `stage-timpani-leg-${k + 1}`,
        "chrome",
        { x: at.x + out * Math.cos(angle), z: at.z + out * Math.sin(angle) },
        at.y,
        at.y + lift,
        LAYOUT.stage.drums.stand,
      );
    }),
  ];
}

/**
 * The xylophone beside the drum kit (see {@link LAYOUT}), its player behind
 * it (towards -z), facing the hall: the naturals in the row before him, the
 * raised sharps behind them, each row on two rails, a resonator under each
 * bar, the frame on four legs.
 *
 * @param at - the naturals' row's middle on the stage
 * @returns its parts
 */
function xylophone(at: Vec3): BoxPart[] {
  const { naturals, apart, w, t, longest, shortest, behind, raise, top, node, rail, resonator, leg } =
    LAYOUT.stage.drums.xylophone;
  // `place` counts naturals from the low end (on the player's left, +x), half way for a sharp
  const along = (place: number): number => place / (naturals - 1);
  const xAt = (place: number): number => at.x + ((naturals - 1) / 2 - place) * apart;
  const rows = [
    { name: "bar", z: at.z, y: at.y + top, places: Array.from({ length: naturals }, (_, k) => k) },
    {
      name: "sharp",
      z: at.z + behind,
      y: at.y + top + raise,
      places: Array.from({ length: naturals - 1 }, (_, k) => k)
        .filter((k) => OCTAVE[k % OCTAVE.length].sharp)
        .map((k) => k + SHARP_PLACE),
    },
  ];
  const barLength = (place: number): number => longest - (longest - shortest) * along(place);
  const railY = (y: number): number => y - t - rail;
  // a rail under a row's bars' nodes (`side` -1 before them, 1 behind), slanting in as the bars get shorter
  const railEnds = (row: (typeof rows)[number], side: number): Vec3[] =>
    [row.places[0], row.places[row.places.length - 1]].map((place) => ({
      x: xAt(place) + (Math.sign(xAt(place) - at.x) * w) / 2,
      y: railY(row.y),
      z: row.z + side * barLength(place) * node,
    }));
  const parts = rows.flatMap((row): BoxPart[] => {
    const bars = row.places.flatMap((place, k): BoxPart[] => {
      const length = barLength(place);
      const pipe = resonator.longest - (resonator.longest - resonator.shortest) * along(place);
      return [
        block(
          `stage-xylophone-${row.name}-${k + 1}`,
          "tableWood",
          { x: xAt(place), y: row.y - t / 2, z: row.z },
          { w, h: t, d: length },
        ),
        post(
          `stage-xylophone-resonator-${row.name}-${k + 1}`,
          "chrome",
          { x: xAt(place), z: row.z },
          railY(row.y) - rail - pipe,
          railY(row.y) - rail,
          resonator.r,
        ),
      ];
    });
    const rails = [-1, 1].map((side, k): BoxPart => ({
      kind: "tube",
      name: `stage-xylophone-rail-${row.name}-${k + 1}`,
      material: "charcoal",
      radius: rail,
      points: railEnds(row, side),
      position: ORIGIN,
    }));
    return [...bars, ...rails];
  });
  // a leg under each end of the naturals' front rail and of the sharps' back rail
  const corners = [...railEnds(rows[0], -1), ...railEnds(rows[1], 1)];
  return [
    ...parts,
    ...corners.map((corner, k) => post(`stage-xylophone-leg-${k + 1}`, "charcoal", corner, at.y, corner.y - rail, leg)),
  ];
}

/**
 * A wooden orchestra chair standing round the origin, facing +z: its seat on
 * four legs, the backrest on two posts at its back (see {@link LAYOUT}).
 *
 * @returns its parts
 */
function orchestraChair(): BoxPart[] {
  const { w, d, seat, t, leg, back } = LAYOUT.stage.orchestra.chair;
  const floor = FESTIVAL_FLOOR;
  const legs = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ x: sx * (w / 2 - leg), z: sz * (d / 2 - leg) })));
  return [
    block("stage-chair-seat", "beechWood", { x: 0, y: floor + seat - t / 2, z: 0 }, { w, h: t, d }),
    ...legs.map((at, k) => post(`stage-chair-leg-${k + 1}`, "beechWood", at, floor, floor + seat - t, leg)),
    ...[-1, 1].map((sx, k) =>
      post(
        `stage-chair-back-post-${k + 1}`,
        "beechWood",
        { x: sx * (w / 2 - leg), z: -d / 2 + leg },
        floor + seat,
        floor + seat + back.h,
        leg,
      ),
    ),
    block(
      "stage-chair-back",
      "beechWood",
      { x: 0, y: floor + seat + back.low + (back.h - back.low) / 2, z: -d / 2 + leg },
      { w, h: back.h - back.low, d: back.t },
    ),
  ];
}

/**
 * Where the orchestra's chairs stand on the stage: in arcs round the
 * conductor's podium, each turned to face it.
 *
 * @returns their places
 */
function orchestraSeats(): Placement[] {
  const { fromEnd, fromSide, toSide, h, orchestra } = LAYOUT.stage;
  const centre = { x: TENT.side + (fromSide + toSide) / 2, z: TENT.end - fromEnd - orchestra.from };
  return orchestra.rows.flatMap((row) =>
    Array.from({ length: row.count }, (_, i) => i)
      .filter((i) => row.only?.some((stretch) => i >= stretch.from && i <= stretch.to) ?? true)
      .map((i) => {
        const angle = ((i - (row.count - 1) / 2) * orchestra.apart) / row.r;
        return {
          x: centre.x + row.r * Math.sin(angle),
          y: h,
          z: centre.z - row.r * Math.cos(angle),
          turn: -angle,
        };
      }),
  );
}

/**
 * A slim young tree at a corner of the stage (see {@link LAYOUT}): a tall
 * thin trunk and from it thin leafy branches at different heights, rising
 * and drooping a little at their tips, their leaves along them on both sides.
 *
 * @param name - the start of its parts' names
 * @param foot - where its trunk stands
 * @param inward - which way the stage lies from it
 * @param inward.x - +1 or -1 across
 * @param inward.z - +1 or -1 along
 * @returns its parts
 */
function lindenTree(name: string, foot: Vec3, inward: { x: number; z: number }): BoxPart[] {
  const { trunk, branch, fronds, leaf } = LAYOUT.stage.linden;
  // at the back the tent's end wall is close behind it: no branch reaches out over the stage's back edge
  const againstWall = inward.z > 0;
  let leaves = 0;
  return [
    post(`${name}-trunk`, "barkBrown", foot, foot.y, foot.y + trunk.h, trunk.r),
    ...fronds.flatMap((frond, k): BoxPart[] => {
      const angle = frond.angle * 2 * Math.PI;
      const start = { x: foot.x, y: foot.y + frond.from, z: foot.z };
      // angle 0 straight out over the stage's side, a quarter over its front or back edge
      const way = {
        x: -inward.x * Math.cos(angle),
        z: againstWall && Math.sin(angle) > 0 ? 0 : -inward.z * Math.sin(angle),
      };
      const at = (out: number, up: number): Vec3 => ({
        x: start.x + out * way.x,
        y: start.y + up,
        z: start.z + out * way.z,
      });
      const points = [start, at(frond.out / 2, frond.rise), at(frond.out, frond.rise - frond.droop)];
      // the leaves along it, measured along its two stretches
      const lengths = [0, 1].map((i) =>
        Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y, points[i + 1].z - points[i].z),
      );
      const total = lengths[0] + lengths[1];
      const along = (d: number): Vec3 => {
        const i = d <= lengths[0] ? 0 : 1;
        const f = (i === 0 ? d : d - lengths[0]) / lengths[i];
        const [p, q] = [points[i], points[i + 1]];
        return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, z: p.z + (q.z - p.z) * f };
      };
      const spots = Array.from({ length: Math.floor((total * (1 - leaf.from)) / leaf.every) + 1 }, (_, i) =>
        along(total * leaf.from + i * leaf.every),
      );
      return [
        {
          kind: "tube",
          name: `${name}-branch-${k + 1}`,
          material: "barkBrown",
          radius: branch.r,
          points,
          position: ORIGIN,
          off: branch.off,
        },
        ...spots.flatMap((spot) =>
          [-1, 1].map((s) => {
            leaves += 1;
            return lindenLeaf(
              `${name}-leaf-${leaves}`,
              { x: spot.x - s * leaf.side * way.z, y: spot.y - leaf.below, z: spot.z + s * leaf.side * way.x },
              leaves % LEAF_WAYS,
            );
          }),
        ),
      ];
    }),
  ];
}

/**
 * Where the beer table sets for the guests stand: turned along the tent, in
 * close rows side by side from beside the bar to the far wall, each row in
 * pairs of sets joined end to end with alike aisles across between them,
 * from 5 m before the counter on up to the last binder's posts before the
 * stage.
 *
 * @returns the sets' places
 */
function hallSpots(): Placement[] {
  const { fromBinder, toBinder, rows, barGap, wallGap, pairs } = LAYOUT.sets;
  const { table, bench } = BEER_SET;
  const half = bench.apart + bench.d / 2;
  const turn = Math.PI / 2;
  // along the tent: from a binder's posts on up to those of the last one before the stage, the pairs of sets
  // with alike aisles between them
  const near = TENT.end - fromBinder * TENT.binder.step - TENT.binder.d / 2;
  const far = TENT.end - toBinder * TENT.binder.step + TENT.binder.d / 2;
  const pair = 2 * table.w;
  const aisle = (near - far - pairs * pair) / (pairs - 1);
  const rowZ = Array.from({ length: pairs }, (_, k) => near - k * (pair + aisle) - table.w / 2).flatMap((z) => [
    z,
    z - table.w,
  ]);
  // across: the rows spread evenly from beside the bar to the far wall
  const first = BAR.front + barGap + half;
  const last = TENT.side + TENT.w - wallGap - half;
  const across = (last - first) / (rows - 1);
  return Array.from({ length: rows }, (_, i) => first + i * across).flatMap((x) =>
    rowZ.map((at) => ({ x, y: 0, z: at, turn })),
  );
}

/**
 * Where the beer benches in the corner beside the stage stand (see
 * `LAYOUT.cornerBenches`): on the bar's side, one stretch from the corner on
 * along the end wall towards the stage, the other before it along the side
 * wall (reaching further from the corner than the first).
 *
 * @returns the benches' places
 */
function cornerBenchSpots(): Placement[] {
  const { across, along, gap, wallGap, endGap, apart, joint } = LAYOUT.cornerBenches;
  const { w, d } = BEER_SET.bench;
  const side = TENT.side + wallGap;
  const back = TENT.end - TENT.d + endGap;
  const grid = Array.from({ length: across }, (_, i) => (i + 1 / 2) * d + i * apart).flatMap((out) =>
    Array.from({ length: along }, (_, k) => ({ out, on: (k + 1 / 2) * w + k * joint })),
  );
  // the stretch along the end wall (towards the stage) stands in the corner, the one along the side wall begins
  // before it: so that one reaches further from the corner
  const before = back + across * d + (across - 1) * apart + gap;
  return [
    ...grid.map(({ out, on }) => ({ x: side + out, y: 0, z: before + on, turn: Math.PI / 2 })),
    ...grid.map(({ out, on }) => ({ x: side + on, y: 0, z: back + out })),
  ];
}

/**
 * Where the big grey boxes beside the stage stand (see `LAYOUT.tarpBox`):
 * at the end wall, the one on the bar's side halfway between the end of the
 * corner's benches and the stage, the other as far from the tent's middle
 * on the stage's other side.
 */
const TARP_BOXES = (() => {
  const { d, over } = LAYOUT.tarpBox;
  const { along, wallGap, endGap, joint } = LAYOUT.cornerBenches;
  const benches = TENT.side + wallGap + along * BEER_SET.bench.w + (along - 1) * joint;
  const x = (benches + TENT.side + LAYOUT.stage.fromSide) / 2;
  const z = TENT.end - TENT.d + endGap + over + d / 2;
  return { tarps: { x, z }, mixer: { x: 2 * TENT_MIDDLE.x - x, z } };
})();

/**
 * A big grey plastic box with a lid (see `LAYOUT.tarpBox`): the tent's
 * tarps came in such, now things can be laid on it.
 *
 * @param name - the start of its parts' names
 * @param at - its middle on the floor
 * @returns its parts
 */
function tarpBox(name: string, at: FloorSpot): BoxPart[] {
  const { w, d, h, lid, over, rim } = LAYOUT.tarpBox;
  const { x, z } = at;
  const top = FESTIVAL_FLOOR + h - lid;
  const wide = { w: w + 2 * over, d: d + 2 * over };
  return [
    block(name, "crateGrey", { x, y: (FESTIVAL_FLOOR + top) / 2, z }, { w, h: top - FESTIVAL_FLOOR, d }),
    block(`${name}-rim`, "crateGrey", { x, y: top - rim / 2, z }, { ...wide, h: rim }),
    block(`${name}-lid`, "crateGrey", { x, y: top + lid / 2, z }, { ...wide, h: lid }),
  ];
}

/**
 * The big mixing desk on the box on the stage's other side (see
 * `LAYOUT.mixer`), as in the photo: its black body along the tent, its
 * user at the side away from the stage; along that edge the channels'
 * faders, behind each its knobs; at its back the screens side by side,
 * leaning back; a gooseneck lamp over it.
 *
 * @returns its parts
 */
function mixingDesk(): BoxPart[] {
  const { l, w, h, channels, fader, knob, screens, lamp } = LAYOUT.mixer;
  const { x, z } = TARP_BOXES.mixer;
  const top = FESTIVAL_FLOOR + LAYOUT.tarpBox.h + h;
  // its user's edge (away from the stage) and its back edge
  const front = x + w / 2;
  const back = x - w / 2;
  const channelZ = Array.from(
    { length: channels.count },
    (_, k) => z + (k - (channels.count - 1) / 2) * channels.apart,
  );
  // the screens: standing at `foot`, leaning back, seen from the tent's end (`up` along them, `out` to their face)
  const foot = back + screens.from;
  const up = { x: -Math.sin(screens.tilt), y: Math.cos(screens.tilt) };
  const out = { x: Math.cos(screens.tilt), y: Math.sin(screens.tilt) };
  const slab = (from: number, to: number, near: number, far: number): { x: number; y: number }[] =>
    [
      { along: from, off: near },
      { along: to, off: near },
      { along: to, off: far },
      { along: from, off: far },
    ].map(({ along, off }) => ({
      x: foot + along * up.x + off * out.x,
      y: top + along * up.y + off * out.y,
    }));
  const screenZ = Array.from(
    { length: screens.count },
    (_, k) => z + (k - (screens.count - 1) / 2) * (screens.w + screens.gap),
  );
  const elbow = { x: back + lamp.r, y: top + lamp.up, z };
  const tip = { x: elbow.x + lamp.over, y: elbow.y, z };
  return [
    block("mixing-desk", "black", { x, y: top - h / 2, z }, { w, h, d: l }),
    ...channelZ.flatMap((at, k): BoxPart[] => [
      block(
        `mixing-desk-fader-${k + 1}`,
        "chrome",
        { x: front - fader.from, y: top + fader.h / 2, z: at },
        { w: fader.l, h: fader.h, d: fader.w },
      ),
      ...Array.from({ length: knob.rows }, (_, row): BoxPart => ({
        kind: "cylinder",
        name: `mixing-desk-knob-${k + 1}-${row + 1}`,
        material: "rubber",
        axis: "y",
        radius: knob.r,
        length: knob.h,
        position: { x: front - knob.from - row * knob.apart, y: top + knob.h / 2, z: at },
      })),
    ]),
    ...screenZ.flatMap((at, k): BoxPart[] => [
      {
        kind: "section",
        name: `mixing-desk-screen-${k + 1}`,
        material: "black",
        thickness: screens.w,
        outline: slab(0, screens.h, -screens.t, 0),
        position: { x: 0, y: 0, z: at },
      },
      {
        kind: "section",
        name: `mixing-desk-screen-${k + 1}-face`,
        material: "sumupScreen",
        thickness: screens.w - 2 * screens.inset,
        outline: slab(screens.inset, screens.h - screens.inset, 0, screens.print),
        position: { x: 0, y: 0, z: at },
      },
    ]),
    {
      kind: "tube",
      name: "mixing-desk-lamp",
      material: "black",
      radius: lamp.r,
      points: [{ x: elbow.x, y: top, z }, elbow, { x: tip.x - lamp.head, y: tip.y, z }],
      position: ORIGIN,
    },
    {
      kind: "tube",
      name: "mixing-desk-lamp-head",
      material: "ledPanel",
      radius: lamp.r * 2,
      points: [{ x: tip.x - lamp.head, y: tip.y, z }, tip],
      position: ORIGIN,
    },
  ];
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
  // not at the very front and the very back of the tent
  return Array.from({ length: count }, (_, k) => TENT.end - k * binder.step).flatMap((z, k) =>
    (k === 0 || k === count - 1 ? [] : [TENT.side + binder.w, TENT.side + TENT.w - binder.w]).map((wall): BoxPart => {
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
 * The folding LED lamps along the ridge (see {@link LAMP}): each on its chain
 * from a hook under the ridge, its cap, body with LED faces, hub and knob, its
 * four LED tubes folded out and up (front, back, left, right), and its yellow cable up to the ridge.
 *
 * @returns their parts
 */
function lamps(): BoxPart[] {
  const { fromFront, fromBack, hook, chain, cap, body, led, hub, knob, arms, cable } = LAMP;
  const x = TENT_MIDDLE.x;
  const ridge = FESTIVAL_FLOOR + TENT.ridge - TENT.binder.w;
  // from the top down: the hook, the chain, the cap, the body, the hub
  const hooked = ridge - 2 * hook.r;
  const capTop = hooked - chain.links * chain.pitch;
  const bodyTop = capTop - cap.t;
  const bodyBottom = bodyTop - body.h;
  const hubBottom = bodyBottom - hub.h;
  const zs = [TENT.end - fromFront * TENT.binder.step, TENT.end - TENT.d + fromBack * TENT.binder.step];
  return zs.flatMap((z, i): BoxPart[] => {
    const name = `lamp-${i + 1}`;
    const ring = (middle: Vec3, half: { across: number; up: number }, alongZ: boolean, steps: number): Vec3[] =>
      Array.from({ length: steps + 1 }, (_, k) => {
        const angle = (k / steps) * 2 * Math.PI;
        const across = half.across * Math.cos(angle);
        return {
          x: middle.x + (alongZ ? 0 : across),
          y: middle.y + half.up * Math.sin(angle),
          z: middle.z + (alongZ ? across : 0),
        };
      });
    const links = Array.from({ length: chain.links }, (_, k): BoxPart => ({
      kind: "tube",
      name: `${name}-chain-${k + 1}`,
      material: "chrome",
      radius: chain.wire,
      points: ring(
        { x, y: hooked - (k + 1 / 2) * chain.pitch, z },
        { across: chain.w / 2 - chain.wire, up: chain.l / 2 - chain.wire },
        k % 2 === 1,
        chain.steps,
      ),
      position: ORIGIN,
    }));
    // the LED faces, one on each side of the body
    const faces = [
      { x: 1, z: 0 },
      { x: 0, z: 1 },
      { x: -1, z: 0 },
      { x: 0, z: -1 },
    ].map((way, k): BoxPart =>
      block(
        `${name}-led-${k + 1}`,
        "ledPanel",
        {
          x: x + way.x * (body.w / 2 + led.t / 2),
          y: bodyBottom + body.h / 2,
          z: z + way.z * (body.w / 2 + led.t / 2),
        },
        way.x !== 0 ? { w: led.t, h: led.h, d: led.w } : { w: led.w, h: led.h, d: led.t },
      ),
    );
    // the tubes, folded out from the hub's edge and up
    const tubes = Array.from({ length: arms.count }, (_, k): BoxPart[] => {
      const angle = (k / arms.count) * 2 * Math.PI;
      const out = { x: Math.cos(angle), z: Math.sin(angle) };
      const at = (d: number): Vec3 => ({
        x: x + out.x * (hub.r + d * Math.sin(arms.slant)),
        y: hubBottom + hub.h / 2 + d * Math.cos(arms.slant),
        z: z + out.z * (hub.r + d * Math.sin(arms.slant)),
      });
      return [
        {
          kind: "tube",
          name: `${name}-arm-${k + 1}`,
          material: "ledPanel",
          radius: arms.r,
          points: [at(0), at(arms.l - arms.cap)],
          position: ORIGIN,
        },
        {
          kind: "tube",
          name: `${name}-arm-${k + 1}-cap`,
          material: "black",
          radius: arms.r + arms.rim,
          points: [at(arms.l - arms.cap), at(arms.l)],
          position: ORIGIN,
        },
      ];
    }).flat();
    // the cable: out of the hub on the side between two tubes, hanging a little, up past the body to the hook, along the ridge
    const side = { x: -Math.cos(Math.PI / arms.count), z: -Math.sin(Math.PI / arms.count) };
    const from = hub.r + cable.r;
    const wire: Vec3[] = [
      { x: x + side.x * from, y: hubBottom + hub.h / 2, z: z + side.z * from },
      { x: x + side.x * cap.r, y: hubBottom - cable.droop, z: z + side.z * cap.r },
      { x: x + side.x * (cap.r + 2 * cable.r), y: bodyTop, z: z + side.z * (cap.r + 2 * cable.r) },
      { x: x + side.x * hook.r, y: hooked, z: z + side.z * hook.r },
      { x, y: ridge - cable.r, z: z - cable.along },
    ];
    return [
      {
        kind: "tube",
        name: `${name}-hook`,
        material: "chrome",
        radius: hook.wire,
        points: ring(
          { x, y: ridge - hook.r, z },
          { across: hook.r - hook.wire, up: hook.r - hook.wire },
          true,
          chain.steps,
        ),
        position: ORIGIN,
      },
      ...links,
      post(`${name}-cap`, "black", { x, z }, bodyTop, capTop, cap.r),
      block(`${name}-body`, "black", { x, y: bodyBottom + body.h / 2, z }, { w: body.w, h: body.h, d: body.w }),
      ...faces,
      post(`${name}-hub`, "black", { x, z }, hubBottom, bodyBottom, hub.r),
      post(`${name}-knob`, "black", { x, z }, hubBottom - knob.h, hubBottom, knob.r),
      ...tubes,
      {
        kind: "tube",
        name: `${name}-cable`,
        material: "pennantYellow",
        radius: cable.r,
        points: wire,
        position: ORIGIN,
      },
    ];
  });
}

/**
 * The stretches the wooden floor covers, seen from above: each kind of its
 * elements and planks as one (what lies between its pieces counts as floor).
 */
const BOARDED: readonly Bounds[] = (() => {
  const kinds = new Map<string, BoxPart[]>();
  for (const board of floorBoards()) {
    const kind = board.name.replace(/-\d+$/, "");
    const boards = kinds.get(kind) ?? [];
    boards.push(board);
    kinds.set(kind, boards);
  }
  return [...kinds.values()].map(modelBounds);
})();

/**
 * How far over the tent's floor level one stands at a place: on the wooden
 * floor by its height, on the gravel not at all.
 *
 * @param x - the place, across
 * @param z - the place, along
 * @returns the rise
 */
export function floorRise(x: number, z: number): number {
  const { lift, apart } = TENT.boards;
  const boarded = BOARDED.some(
    ({ min, max }) => x > min.x - apart && x < max.x + apart && z > min.z - apart && z < max.z + apart,
  );
  return boarded ? lift : 0;
}

/**
 * A place set on the floor there: on the wooden floor that much higher.
 *
 * @param at - the place
 * @returns the place, risen with the floor under it
 */
export function onFloor<T extends Vec3>(at: T): T {
  return { ...at, y: at.y + floorRise(at.x, at.z) };
}

/**
 * A part moved up (a hose by its points, which say where it runs).
 *
 * @param part - the part
 * @param by - how far
 * @returns the part, that much higher
 */
function raised(part: BoxPart, by: number): BoxPart {
  return part.kind === "tube"
    ? { ...part, points: part.points.map((q) => ({ ...q, y: q.y + by })) }
    : { ...part, position: { ...part.position, y: part.position.y + by } };
}

/**
 * Parts set on the floor: each risen with the floor under its middle (what
 * stands on the wooden floor does not sink into it).
 *
 * @param parts - the parts, as on the tent's floor level
 * @returns the parts, standing on the floor
 */
function standing(parts: readonly BoxPart[]): BoxPart[] {
  return parts.map((p) => {
    const { min, max } = partBounds(p);
    return raised(p, floorRise((min.x + max.x) / 2, (min.z + max.z) / 2));
  });
}

/**
 * The starts of the names of what belongs to the wooden bar but does not
 * stand on the wooden floor: the waste bin before it (in the hall on the
 * gravel, only its open lid hangs over the floor's edge) and the cloths
 * (hanging over the roof's purlin).
 */
const OFF_BOARDS = ["bar-waste-bin", "canopy-cloth-"];

/**
 * Whether a part of the wooden bar stands on the wooden floor.
 *
 * @param part - the part
 * @returns whether it does
 */
function onBoards(part: BoxPart): boolean {
  return !OFF_BOARDS.some((start) => part.name.startsWith(start));
}

/** How far the box's table (and the box on it) stands over the tent's floor level: on the wooden floor. */
export const FESTIVAL_BOX_RISE = floorRise(0, 0);

/** The person on the chair: me, working the register. */
const ME_PARTS: BoxPart[] = standing(person());

/** The chair and the person on it, near the box. */
const NEAR_PARTS: BoxPart[] = [...standing(chair()), ...ME_PARTS];

/**
 * Me at the register, for drawing me from my file instead: my place (the
 * chair's middle, turned to face the box); as seen from it, the seat's top
 * and the front of the chair's back, and my arms (the elbow, the hand's
 * middle) as the drawn me holds them; the drawn me it stands in for.
 */
export const FESTIVAL_CASHIER_SEAT: {
  at: Placement;
  sits: { seat: number; back: number };
  arms: [ArmPose, ArmPose];
  parts: readonly BoxPart[];
} = (() => {
  const { torso, shoulder, arm: a, hand } = PERSON;
  const at: Placement = { x: 0, y: 0, z: CHAIR.z, turn: Math.PI };
  // from the scene to my place: turned back by my turn
  const turn = at.turn ?? 0;
  const local = (q: Vec3): Vec3 => {
    const dx = q.x - at.x;
    const dz = q.z - at.z;
    return {
      x: dx * Math.cos(turn) - dz * Math.sin(turn),
      y: q.y - at.y,
      z: dx * Math.sin(turn) + dz * Math.cos(turn),
    };
  };
  const z = CHAIR.z + torso.back;
  const shoulders = SEAT_TOP + torso.h - shoulder.below;
  const { palm, rest } = handPlaces();
  const right = { x: shoulder.x, y: shoulders, z };
  const left = { x: -shoulder.x, y: shoulders, z };
  const rightWrist = towards(palm, right, hand.h / 2);
  const leftWrist = { x: rest.x, y: hand.flat.h, z: rest.z + hand.flat.r };
  const backFront = CHAIR.z + CHAIR.seat.d / 2 - CHAIR.legInset - CHAIR.slat.d / 2;
  return {
    // (the chair stands on the wooden floor, and I with it)
    at: onFloor(at),
    sits: { seat: SEAT_TOP, back: local({ x: at.x, y: 0, z: backFront }).z },
    arms: [
      { elbow: local(elbowOf(right, rightWrist, a.sag.right)), hand: local(palm) },
      { elbow: local(elbowOf(left, leftWrist, a.sag.left)), hand: local({ ...rest, y: hand.flat.h / 2 }) },
    ],
    parts: ME_PARTS,
  };
})();

/** The parts the camera frames in the festival tent: the box, the chair and the person on it. */
export const FESTIVAL_FRAME_PARTS: readonly BoxPart[] = [...BOX_PARTS, ...NEAR_PARTS];

/**
 * Names of the parts that cast shadows: only those near the box, so the tent's
 * roof does not darken everything below it.
 */
export const FESTIVAL_SHADOW_CASTERS: ReadonlySet<string> = new Set([...boxTable(), ...NEAR_PARTS].map((p) => p.name));

/** Every part of the festival tent scene that stands only once. */
export const FESTIVAL_PARTS: readonly BoxPart[] = [
  ...NEAR_PARTS,
  // what stands on the floor, on the wooden floor higher by it
  ...standing([
    ...boxTable(),
    // the second register's chair, nobody on it
    ...chair("second-chair", SECOND_REGISTER.x),
    ...foodCounter(),
    ...counterBenches(),
    ...returnTable(),
    ...chickenWarmer(),
    ...washBasin(),
    ...kitchen(),
    ...drinksBar(),
    ...woodenBar().filter(onBoards),
  ]),
  ...woodenBar().filter((p) => !onBoards(p)),
  ...tentCanvas(),
  ...tentFrame(),
  ...tentWindows(),
  ...floorBoards(),
  ...dishTrailer(),
  ...stage(),
  ...drapes(),
  ...cablesAndSigns(),
  ...lamps(),
  ...exitSigns(),
  ...tubeLights(),
  ...micLine(),
  ...tarpBox("tarp-box", TARP_BOXES.tarps),
  ...tarpBox("mixer-box", TARP_BOXES.mixer),
  ...mixingDesk(),
];

/**
 * How far the kitchen printer's box is moved in the tent from where it stands
 * beside the cash box: onto the chicken's counter, exactly in the middle of
 * its tables together (over the joint between them), across and from back to
 * front; its front towards those serving - the receipts come out towards them.
 */
export const FESTIVAL_KITCHEN_PRINTER: Vec3 = (() => {
  const tarp = FESTIVAL_PARTS.find((p) => p.name === "counter-tarp-chicken-top");
  if (!tarp) throw new Error("no tarp on the chicken's counter");
  const top = partBounds(tarp);
  const box = modelBounds(KITCHEN_PRINTER_PARTS.filter((p) => p.printer !== "open"));
  return {
    x: (top.min.x + top.max.x) / 2 - (box.min.x + box.max.x) / 2,
    y: top.max.y - FESTIVAL_BOX_RISE,
    z: (top.min.z + top.max.z) / 2 - (box.min.z + box.max.z) / 2,
  };
})();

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
 * bar: side by side, close together in the middle of the table by the tent's
 * wall (the hall's side stays free), facing the counter's side, where the
 * waiters come from.
 *
 * @returns their places
 */
function waiterRegisters(): Placement[] {
  const { gap } = LAYOUT.bar.waiters;
  const b = modelBounds(REGISTER_PARTS);
  const width = b.max.x - b.min.x;
  const table = BAR_ENDS[BAR_ENDS.length - 1].x;
  const start = table - gap / 2 - width - b.min.x;
  const z = BAR_ENDS[0].z;
  return [
    { x: start, y: 0, z },
    { x: start + width + gap, y: 0, z },
  ];
}

/**
 * In the festival tent both registers' power cables run to a black power strip
 * on the bench under the box's table (instead of lying beside the box with its
 * plug): mine under the second register and round its far side, the second's
 * straight down; the plugs in the strip, the strip and its own cord away
 * along the floor.
 */
/**
 * A cable's points round a right-angled corner on a quarter circle: from
 * `radius` before the corner (coming in along `from`) to `radius` after it
 * (going on along `to`). The smooth curve through them follows the circle
 * closely, so it does not cut the corner into what the cable bends round.
 *
 * @param corner - the corner the cable would make
 * @param from - the way it comes in (unit length)
 * @param to - the way it goes on (unit length, at right angles to `from`)
 * @param radius - how far round it bends
 * @returns the points
 */
function roundCorner(corner: Vec3, from: Vec3, to: Vec3, radius: number): Vec3[] {
  const middle = {
    x: corner.x + (to.x - from.x) * radius,
    y: corner.y + (to.y - from.y) * radius,
    z: corner.z + (to.z - from.z) * radius,
  };
  return Array.from({ length: POWER.route.arcSteps + 1 }, (_, i) => {
    const angle = (i / POWER.route.arcSteps) * (Math.PI / 2);
    const back = -Math.cos(angle) * radius;
    const on = Math.sin(angle) * radius;
    return {
      x: middle.x + back * to.x + on * from.x,
      y: middle.y + back * to.y + on * from.y,
      z: middle.z + back * to.z + on * from.z,
    };
  });
}

/** Ways along the axes, for {@link roundCorner}. */
const ALONG = {
  right: { x: 1, y: 0, z: 0 },
  down: { x: 0, y: -1, z: 0 },
  back: { x: 0, y: 0, z: 1 },
  front: { x: 0, y: 0, z: -1 },
};

export const FESTIVAL_POWER_PARTS: readonly BoxPart[] = (() => {
  const cable = BOX_PARTS.find((p) => p.name === "power-cable");
  if (cable?.kind !== "tube") throw new Error("the register's power cable is missing");
  const { route, plug, cord } = POWER;
  const r = cable.radius;
  const seat = FESTIVAL_FLOOR + BEER_SET.bench.h;
  const second = modelBounds(REGISTER_PARTS);
  // each cable down the back edge just beside its register (the box left, the second register right of it)
  const mineX = second.max.x + route.beside;
  const secondX = SECOND_REGISTER.x + second.max.x + route.beside;
  const stripMiddle = (mineX + secondX) / 2;
  const strip = powerStrip("power-strip", { x: stripMiddle, y: seat, z: 0 });
  const stripRight = stripMiddle + MAINS.strip.w / 2;
  // the first two sockets: the one further left for the register further left
  const [low, high] = strip.sockets.slice(0, 2).sort((a, b) => a.x - b.x);
  const [mineSocket, secondSocket] = mineX < secondX ? [low, high] : [high, low];
  // lying on the tarp, a hair above it so the smooth curve never dips into it
  const table = SECOND_REGISTER.y + r + route.settle;
  const edge = BEER_SET.table.d / 2;
  const [start, out] = cable.points;
  // under the table: below its frames' lower rails, above the bench
  const under = FESTIVAL_FLOOR + TABLE_HEIGHT - BEER_SET.table.top - BEER_SET.table.frame.brace - route.below;
  const { tarp } = LAYOUT.counter;
  // the tarp's back edge: over the table's, outside the tarp hanging down it
  const tarpEdge = edge + tarp.over + tarp.top;
  const lying = table - SECOND_REGISTER.y;
  // behind the table, the cables come down past the tarp's back to under the table
  const behind = tarpEdge + lying;
  /**
   * A cable's way from a box's side: down beside it, round onto the tarp,
   * along it at `z`, at `x` towards the back edge, round it (about the edge),
   * down behind the tarp hanging there, in under the table (at `aside`) and
   * to the top of its plug.
   *
   * @param from - where it leaves the box
   * @param leave - the next point, still beside the box
   * @param z - where it runs along the table
   * @param x - where it turns to the back edge and goes down
   * @param aside - where it runs along under the table
   * @param socket - the socket it is plugged into
   * @returns the points
   */
  const way = (from: Vec3, leave: Vec3, z: number, x: number, aside: number, socket: Vec3): Vec3[] => {
    const down = leave.x + route.ease;
    return [
      from,
      leave,
      { x: down, y: (leave.y + table + route.bend) / 2, z: (leave.z + z) / 2 },
      ...roundCorner({ x: down, y: table, z }, ALONG.down, ALONG.right, route.bend),
      // flat on beyond the bend before the long run, so the curve does not swing into the tarp
      { x: down + 2 * route.bend, y: table, z },
      { x, y: table, z },
      { x, y: table, z: edge - route.past },
      ...roundCorner({ x, y: table, z: behind }, ALONG.back, ALONG.down, lying),
      ...roundCorner({ x, y: under, z: behind }, ALONG.down, ALONG.front, route.bend),
      { x, y: under, z: aside + route.past },
      { x: socket.x, y: under, z: aside },
      { x: socket.x, y: socket.y + plug.h + route.past, z: socket.z },
      { x: socket.x, y: socket.y + plug.h, z: socket.z },
    ];
  };
  // the strip's cord: lying on the bench, `out` beyond the strip, round the bench's back edge
  const cordY = seat + lying;
  const cordX = stripRight + cord.out;
  const benchBehind = BEER_SET.bench.d / 2 + lying;
  const second2 = { x: start.x + SECOND_REGISTER.x, y: start.y + SECOND_REGISTER.y, z: start.z };
  const out2 = { x: out.x + SECOND_REGISTER.x, y: out.y + SECOND_REGISTER.y, z: out.z };
  const parts: BoxPart[] = [
    // my register's: out of the box, down onto the tarp, to the back edge and down under the table to the strip
    {
      kind: "tube",
      name: "power-festival-cable",
      material: cable.material,
      radius: r,
      points: way(start, out, start.z, mineX, -route.apart, mineSocket),
      position: ORIGIN,
    },
    // the second register's: from its side down onto the tarp, to the back edge and down to the strip
    {
      kind: "tube",
      name: "power-festival-cable-2",
      material: cable.material,
      radius: r,
      points: way(second2, out2, start.z, secondX, route.apart, secondSocket),
      position: ORIGIN,
    },
    ...strip.parts,
    // the two plugs down in the first two sockets
    ...strip.sockets.slice(0, 2).map((socket, i): BoxPart => ({
      kind: "cylinder",
      name: `power-strip-plug-${i + 1}`,
      material: "black",
      axis: "y",
      radius: plug.r,
      length: plug.h,
      position: { x: socket.x, y: socket.y + plug.h / 2, z: socket.z },
    })),
    {
      kind: "tube",
      name: "power-strip-cord",
      material: cable.material,
      radius: r,
      // out of the strip's end, along the bench to its back edge, round it, down beside it and away
      // along the floor (round the bench, not through it)
      points: [
        { x: stripRight, y: cordY, z: 0 },
        ...roundCorner({ x: cordX, y: cordY, z: 0 }, ALONG.right, ALONG.back, route.bend),
        ...roundCorner({ x: cordX, y: cordY, z: benchBehind }, ALONG.back, ALONG.down, lying),
        ...roundCorner({ x: cordX, y: FESTIVAL_FLOOR + r, z: benchBehind }, ALONG.down, ALONG.back, route.bend),
        { x: cordX, y: FESTIVAL_FLOOR + r, z: cord.away },
      ],
      position: ORIGIN,
    },
  ];
  // (the table, the bench and the floor under them: the wooden floor)
  return parts.map((p) => raised(p, FESTIVAL_BOX_RISE));
})();

/** The beer table sets, the bar's tables and the other registers. */
export const FESTIVAL_REPEATS: readonly FestivalRepeat[] = (() => {
  const quarter = Math.PI / 2;
  // what stands on the floor, each copy on the wooden floor higher by it
  const furniture: FestivalRepeat[] = [
    { name: "beer-set", parts: beerSet(), at: hallSpots() },
    { name: "corner-bench", parts: stowedBench("corner-bench", { x: 0, z: 0 }), at: cornerBenchSpots() },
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
    { name: "white-table", parts: whiteTable(), at: whiteE().tables },
    { name: "white-bench", parts: stowedBench("white-bench", { x: 0, z: 0 }), at: whiteE().benches },
    { name: "white-side-table", parts: whiteTable(), at: whiteSideTables() },
    { name: "stage-chair", parts: orchestraChair(), at: orchestraSeats() },
    {
      name: "register",
      parts: REGISTER_PARTS,
      at: [SECOND_REGISTER],
    },
    { name: "waiter-register", parts: WAITER_REGISTER_PARTS, at: waiterRegisters() },
    { name: "bar-glass-crate", parts: glassCrate(), at: glassCrates() },
  ];
  return [
    ...furniture.map((repeat) => ({ ...repeat, at: repeat.at.map(onFloor) })),
    { name: "tent-wall-half", parts: sideTarpHalf(), at: sideTarpSpots().halves },
    { name: "tent-wall-closure", parts: sideTarpClosure(), at: sideTarpSpots().closures },
  ];
})();

// ------------------------------------------------------------------ outside

/**
 * What is outside the tent, seen through its open entrances by the counter (cm): `grass` all round (`margin` beyond
 * the tent, the whole ground `shift`ed towards the street: the tent stands that much further from the street than
 * from the ground's far end, `sink` below its floor); behind the site trailer, at the tap counter, the brewery's
 * drawbar trailer with the kegs of beer (`beerTrailer`, as in the aerial photos: along the wall, `gap` from it,
 * beginning `from` the tent's kitchen end, white, `l` × `w`, its box `h` high, `lift` above the ground on a dark
 * `frame` (`h` high, `in` from its sides), an axle `from` each of its ends (`wheel`s `r` round, `w` wide), at its
 * front end, towards the round bench with the hedge, the `drawbar` (an A-frame of tubes `r` round, `l` long, from
 * `apart` either side of the middle at the front axle's height to its `eye`: a ring `r` round, `t` thick), the rear
 * doors' `seam` (`w` × `t`, `in` from top and bottom), its `roof` a grey, dirty sheet (`dirt` thick) inside a white
 * rim (`rim` wide, `h` high) with a `divider` across its middle, the brewery's `print` (that thick) on its side
 * towards the tent and on its rear doors, and low in that side, at the tap counter, the `port` (`w` × `h`, `t` thick,
 * `up` from the box's floor) the beer `hose`s come out of (one for each tap, `r` round, `apart`, `settle` over the
 * ground at the foot of their `bend`), `out` from the side before they drop to the ground and run in under the tent's
 * wall: none shows inside the tent); beyond it, close to the wall, a smaller white trailer (`smallTrailer`, as in the
 * aerial photos: `gap` from the wall, `from` the kitchen end, `l` × `w` × `h`, `lift` above the ground on one axle in
 * its middle, the cooling `unit` on its end towards the stage (`down` from the roof), under that the `drawbar`, the
 * door's `seam` at the other end, a red `print` on its side away from the tent); round these trailers and the site
 * trailer the ground is gravel (`yard`: `out` from the wall, `from` .. `to` along it from the kitchen end). There, as
 * in the photos: a white `canopy` (`t` thick, `from` .. `to` along the tent) from the eaves over the open field to
 * `on` the site trailer's roof (sagging `sag` between, `clear` of the roof's edge, `over` the roof at its end); at
 * the site trailer's end towards the stage four grey `gas` bottles (`r` round, `h` high with a `shoulder`, a black
 * `cap`; each `in` from its side towards the tent and `off` its end), along its side `stacks` of `crate`s (`high`
 * crates each, `in` from its end, `off` its side), a wooden `ladder` leaning there (`l` long, its `foot` that far
 * out, `in` from the end) and a red and white `beacon` (`off` the end); between the beer trailer and the wall wooden
 * `pallet`s (`count` of them, their middles `off` the wall, the `first` so far from the kitchen end, `every` so far
 * one), on the last one a stack of yellow `beerCrate`s; from the toilet trailer an orange `waste` pipe (`r` round:
 * from `under` it, where it `leave`s it to the ground) along the grass to a manhole; the `lids` of the manholes there
 * (each `out` from the tent's left wall and `on` along it from the stage's end); behind the tent, beyond the stage's
 * end wall at its left, a toilet trailer (`toiletTrailer`, as in the aerial photos: `gap` behind the end wall, its
 * side with the doors `out` from the left wall's line, towards the stream, white, `l` long on along the tent, `w`
 * wide, its body `h` high, clad with corrugated sheets (a `rib` `w` wide and `t` thick `every` so far), its dark
 * `roof` nearly flat (`arch` high, drawn with `arcSteps` points; see `archedRoof`), `lift` above the ground on four
 * `wheel`s (`r` round, `w` wide, an axle `from` each end); in its side towards the tent's middle two `doors` (their
 * middles `at` so far along it from its middle, each opening `w` × `h`, `t` deep, its leaf swung open flat against
 * the wall beside it), metal `steps` up to each (`count` treads `w` wide, `d` deep and `t` thick over a `run`, on two
 * `stringer`s `t` thick and `h` high, a hand `rail` `r` round, `h` above them, on a post at each end, its bends
 * `bend` long), red and white warning `stripes` up that side's two corners (`count` of them, `w` wide, `t` thick), a
 * `window` in each end (`w` × `h`, `up` from the floor, `t` thick), and the `drawbar` at its end towards the tent
 * (tubes `r` round, `l` long, from `apart` either side of the middle); beyond the toilet trailer and a stretch of
 * meadow a sunken football `pitch`, in a frame of its own (round `at`, the middle of its goal line towards the tent,
 * turned by `turn`, x along that line): its slopes' upper edges `from` there and `w` on across, the one towards the
 * tent `top` before the line; the grass slopes down `depth` over a `run` on three sides, the slope towards the tent a
 * slab `slab` thick; it runs on past the ground's far end. On the line one `goal`, its back to the tent: `w` wide and
 * `h` high between its posts, these and the crossbar `r` round, stays from the crossbar's ends `top` back and down to
 * the ground `back` behind the line, a bar along the ground there; the `second` one at its side along the stream; at
 * the tent's other end, on the green strip before the kitchen end towards the street, a small refrigerated trailer
 * for a car (`coolTrailer`: its middle `at`, turned by `turn`, dark blue, `l` × `w`, its box `h` high, `lift` above
 * the ground on one axle in its middle (`wheel`s `r` round, `w` wide, beside the box), its rear door's `seam` towards
 * the tent (`w` × `t`, `in` from top and bottom), on its front end towards the street the cooling `unit` (`w` × `h`,
 * `d` deep, `down` from the roof), under it the `drawbar` (tubes `r` round, `l` long, from `apart` either side of the
 * middle to the `coupling`; a jockey wheel `jockey.r` round on a post `jockey.post` thick `jockey.back` from the
 * coupling), the `print` with the caterer's name this thick on its sides, its white `roof` as thick; on the green
 * strip before the tent's kitchen end, at its corner by the way in to the car park, a tree (`entryTree`: its `trunk`
 * and `crown`, `in` from the street beside the tent, `z` along it); by the tree (`entryPower`, as in the photo, each
 * `in` from the street beside the tent and `z` off the group's own `z`): right at the tent's corner a car `charger`
 * (a grey post `w` square and `h` high, on it a yellow box `w` × `h` × `d` with a dark `screen`), about at the middle
 * of the tent's width a grey network `cabinet` (`w` along the street, `d` × `h`, on a `plinth` this high) and, a
 * little apart behind it, the transformer `house` (`w` × `d` × `h`, a `cap` this high and `out` over it); before the
 * left entrance a site trailer (`siteTrailer`: `gap` from the wall, dark brown, `l` long along it, `w` wide, its body
 * `h` high with an arched roof `arch` high (`roof`: see `archedRoof`; a `trim` under it across both ends), clad with
 * upright `board`s (`w` wide, `t` thick, a `gap` between two), `lift` above the ground on four `wheel`s on two axles
 * far apart (one under the door), towards the tent a closed `door` of lighter upright slats (`slats` of them, a `gap`
 * between two, its `handle`) and one `window`, wooden `steps` up to the door (`count` treads `w` wide, `d` deep and
 * `t` thick, reaching `run` out, on two `stringer`s); no stovepipe); on the right, straight from its wall, plain
 * tarmac along the tent (`driveway`: `w` from the wall to the car park's bays, `h` thick; its outline, with the lane
 * to the toilets, the bend behind the stage and the car park's lane, is measured: `LANE`). At the car park's far end
 * (`parkEnd`, everything on it at its measured place) a plant `bed` (`h` over the paving, `rocks` and grass `tufts`
 * in it, each `tuft` as big) and a paved corner: on it a square stone `trough` (`s` square, `h` high, a `shrub` in
 * it), steel bicycle `racks` (`count` of them `apart`; each `l` long and `h` high, of tubes `r` round, a rail at
 * `mid`), a terracotta `pot` (`r` round at its rim, `foot` at its foot, `h` high); the street `lamp`s (a pole `r`
 * round and `h` high, an `arm` this long, its head `w` × `t` × `d`); along the lane's bend gravel `bays` (`count` of
 * them, `w` deep, beginning `from` there, `in` from the lane, `h` thick) and in the meadow a wooden wobble bridge to
 * `play` on (as in the photo: turned by `turn`, two `deck`s `w` × `d`, `h` high and `t` thick on `leg`s this thick,
 * `apart`; at each deck's inner edge two `post`s `s` square and `h` high, a `beam` this high between each pair across
 * the gap, `up` this far, and hanging from the beams on chains `slats` - `count`, each `w` × `t`, `l` long, `up` over
 * the ground); joined to it the `carPark` (`w` deep, `d` long, its `lines` `every` apart and `l` long from the
 * driveway) with the `fair` on it and on the bays before it (as in the aerial photos; the rides themselves:
 * festival-fair.ts; all `z` from the stage's end wall towards the kitchen): the `carousel`'s axis so far `before` the
 * car park, on the lane, a ring `r` round it, the others `in` from the bays' edge towards the tent, and yellow
 * `ramps` over the cables, straight across the street beside the tent (`in` from its end) and the way through the
 * bays (`off` their edge); the tarmac is the street, the parking bays are paved, level with it (all of it as high;
 * `carPark.h` is only the paving's thickness), laid out as on the map: beside the tent the wide street (`bays.gap`),
 * then two `blocks` of `bays` deep enough for two cars one behind the other (`w` deep, each `from` .. `to` along the
 * tent from the stage's end wall towards the kitchen, a way through between the two, lines like the car park's and
 * one along their middle), then a lane, then the car park (`from` .. `to` likewise), only a narrow row of bays at the
 * lane; from the bays' end a paved footpath `out` to the pavement (at `x`, `w` wide); behind it grass again and,
 * `embankment.gap` on, an `embankment` up to ground `h` higher, rising at `slope` degrees, tapering off along the
 * ramp before the home (that ground: see `festival-home-ground`); towards the street it ends at `near`, steeply
 * within `end`; a concrete `kerb` (`w` wide, flush: only `over` the paving) along the paving's edges at the tarmac;
 * on the left, behind the site trailer, a stream lower than the ground, aslant to the tent (`river`: its middle
 * `near` from the side wall at the tent's kitchen end and `far` from it at the stage's, up to its `bend` under the
 * bridge at `z`, from there turned by `turn`, both reaches `over` the bend, and behind the street, at its `further`
 * bend, towards the petrol station; right through the ground, from one edge to the other and `past` both (the grass
 * is cut out for it but for a `rim` at each edge); `top` wide between its banks' upper edges, `bed` wide at the
 * bottom, `depth` below the ground, the water `water` deep, the ground `under` its bed thick; `trees` on both banks:
 * `count` on each `along` this much of it above the bridge, `out` from the bank's edge, a `trunk` and a `crown` whose
 * `shape` gives its radius `at` each part of its height, each tree up to `vary` bigger or smaller, none on the street
 * across (`clear` of it); between the stream and the tent, by the stage's end, a bigger tree (`round`: `left` of the
 * side wall, `past` the stage's end wall towards the kitchen, its `tree`), beside it, away from the kitchen, a half
 * circle turned like the football pitch, its open side towards the tree: a `bench` without a back (`r` to its middle,
 * `w` deep, a wooden `seat` this thick on a concrete `base` `h` high and `in` narrower at both edges) and behind the
 * bench a `hedge` (`r` to its middle, `w` thick, `h` high), both half rings drawn with `steps` points; past the
 * kitchen end a `street` across, in the bend it was measured in (`streetAt`; `gap` from the tent there at the way in,
 * `w` wide, its `lines` `w` wide and `h` thick); along its side towards the tent a paved pavement, level like the
 * bays, with a kerb: on the bridge and past the crossing right at the street, from there on `walk` wide behind a
 * green `verge` with a kerb of its own, open only where the street beside the tent joins; along its other side a
 * pavement as wide, up to the petrol station's way; at the crossing white guide strips. The street is carried with
 * its pavements over the stream by a `bridge` (`from` .. `to` across; the pavement towards the tent `walk` wide on
 * it, the verge `opens` further on): a concrete `deck` this thick under the tarmac and two blue steel `rails` (each
 * `from` .. `to`, as measured), of them each `railing` as in the photo (`h` high, a top rail and a `low` one this far
 * over the paving, `r` round, between them upright `bars` - each `r` round, at most `every` apart -, its `post`s this
 * thick, square, at most `every` apart); beyond the bridge, on the stream's far bank across the street from the tent,
 * the fire station (`fireStation`, as in the photo, its front towards the street): a flat-roofed block `w` wide and
 * `d` deep, the corner of its footpath at `side`, turned by `turn`, a tarmac `yard` this deep between it and the
 * pavement; its vehicle `hall` `h` high with `gates` (`count` of them, each `w` × `h`, plastered pillars between
 * them; red, `t` thick, each of `leaves` leaves with `rows` panes one over the other above a closed `foot`, a `frame`
 * round each pane), over the gates a concrete `fascia` (`h` high, `out` before the wall), the `upper` floor `h` high
 * with one group of `windows` over each gate (`w` × `h`, `up` from the floor, white, `t` thick: `columns` panes, over
 * each a `top` light, a `frame` round each) and over them the red `sign` "FEUERWEHR" (`w` × `h`, `up` from the floor,
 * `t` thick); round the roof a `parapet` cap (`h` high, `out` over the walls); at its side towards the stream a small
 * low `wing` (`w` wide, `h` high, `d` deep, flush with the gates, in its front a `window` `w` × `h`, `up` from the
 * ground, `t` thick), before its corner a red and white `bollard` (`r` round, `h` high, of `stripes` rings, `before`
 * the front), beyond the wing a paved footpath (`path`, `w` wide) from the pavement back to the ground's edge; on the
 * same side of the street before the bridge, on the stream's near bank, the petrol station (`petrol`, measured from
 * two aerial photos and one from the street; its ground's outlines: see `PETROL_YARD`): the middle of its canopy `at`
 * a place, all of it turned by `turn` round that and given from there; at the street, `from` the way's opening on, a
 * narrow green `verge`, then a paved `path` (both this deep; the path runs on along the street to the ground's edge;
 * before the car wash an `entrance` `from` .. `to` at the street: tarmac over the verge, drawn in steps `every` so
 * far, and up to the forecourt, the path on across it; the verge's ends `round`: so far `in` from them its edge is
 * this share of its depth `by`); beside the way back past the station gravel `bays` (`w` × `l` round `x`, `z`); over
 * the pumps a flat `canopy` (`w` × `d`, its underside `up`, `h` thick: a `sheet` this thick within a higher `rim`, on
 * it a steel `beam` over each column and the `purlins` across them, each `purlin` high; an orange and a red one of
 * `stripes` round it: each `h` high, `up` from its underside, `out` before it; in its front the station's `sign`) on
 * square `column`s (`w` thick); under it two pump `island`s in one row along the street, one after the other (round
 * `x`, `z`, `apart`, each `l` × `w`, `h` high, a column `in` from its left end as seen from the street), between them
 * a `payPost`, on each a `pump`, the same from both sides: a hose `tower` (`w` × `d` × `h`) with a dark `recess` in
 * each face (`w` × `h`, `up` from the island, `t` thick), in it the `nozzles` (each `w` × `h` × `d`, `up` from the
 * island, the upper `tag` of it coloured as its fuel's `looks`), from each a `hose` (`r` thick) hanging down `to`
 * this far over the island; beside the tower the white `cabinet` (`w` × `d` × `h`, the lowest `base` of it dark), on
 * it the `display` (`w` × `h` × `d`, `up` on a `post` this thick, a dark `screen` `w` × `h`, `t` thick in each face);
 * at the back the low white `shop` (`from` .. `to` along the street, its front at `z`, `d` deep, `h` high; right,
 * seen from the street, its `glass` front under a red `band`, further on the other `fronts`: windows, a dark passage,
 * a glass door, all `t` thick; a `cap` round its roof, a `raised` piece of wall over its middle, a `chimney`), right
 * of it a `shed` of sheet metal under a light roof, left of it the car `wash` (as in the photo; `w` × `d` × `h`, its
 * front at `z`): an open bay `gate.w` × `gate.h` between two piers, a grey gate `gate.t` thick at its back; the front
 * clad in white `tiles` (`t` thick) over a grey `plinth` (`h` high, `t` thick), a concrete `cap` on the roof (`h`
 * high, `out` over the walls); over the bay its salmon `sign` `w` × `h`, `t` thick, `over` the bay, under the sign a
 * round red and white `roundel` (`r`, its white middle `in` round, `t` thick, its middle `up` over the bay); in the
 * bay a reddish `floor` (`h` high) with two guide `rails` (`w` × `h`, `apart`, `in` from the bay's ends) and the
 * washing `gantry` (`at` this share of the depth: two `post`s `w` × `d` × `h`, `in` from the walls, a beam over them,
 * a standing `brush` each side - `r` round, `h` high, `up` from the floor, `in` from the walls - and one lying on
 * `top`, `r` round, `up` from the floor); on the piers `notes` (each on the pier at `side` - -1 the shop's -, `w` ×
 * `h`, `up` from the ground, in its `look`, `note.t` thick) and on the shop's side the grey `payBox` (`w` × `h` ×
 * `d`, `up`, a dark `screen` on it); before that pier a black `bin` (`w` × `h` × `d`), before the other a blue
 * `bucket` (`r`, `h`); in the corner between the wash and the shop's wall a stack of `tyres` (`count`, each `r` round
 * and `h` high, `gap` between them, `off` the walls); in the strip at `x`, `z` the price `pylon` (as in the photo:
 * two posts `w` × `d` × `h`, between them the red `panel` `w` wide across the street and `h` high, `up` from the
 * ground, `t` thick, on both its sides the sign's face - the station's name, the prices, the cash machine's strip -,
 * read driving along the street either way, each face `print` thick and `in` from the panel's edges); across the
 * street from the fire station, on the tent's side beyond the stream, the `bank` (as in the photo): at the pavement,
 * a `verge` off it, its corner at `side`, turned by `turn`, a tarmac car park (`lot`: `w` wide, `d` deep away from
 * the street, a row of bays along each of its sides, the cars standing across, the lane between them from the street
 * back, lines as the car park's; its entrance in the lane's width over the verge, tarmac up to the pavement, which
 * runs on across it), beside it, a `gap` further from the stream and `back` from the car park's front, the white
 * building `w` × `d`, its front towards the street, flat-roofed, of two `floor`s (each `h` high): in the ground floor
 * a glass `door` (`w` × `h`) in its middle and `windows` each side (`count` a side, each `w` × `h`, `up` from the
 * floor, `apart`), along the upper floor a `balcony` (`out` before the wall, its parapet `h` high and `t` thick on a
 * slab `slab` thick) and the same windows behind it as doors (`tall` this high from the balcony's floor), a `roof`
 * slab (`h` thick, `out` over the walls) and on it, set back, an `attic` (`w` × `d` × `h`, `back` from the front, its
 * own roof slab on it); the building stands higher than its paved forecourt, which reaches from its front to the
 * pavement: before the door a concrete `terrace` (`w` × `d`) and round it `steps` up (`count` of them, each `rise`
 * high and `tread` deep); before the steps (a `gap` off them) a tree (`trunk`, `crown`) in a small round `bed` of
 * soil (`r` round, `h` over the paving), a `gap` before that a small concrete wall (`planter`: `w` × `d` × `h`) and a
 * small `hedge` (`w` × `d` × `h`) at its front; left of the steps low `hedges` (each `w` × `d`, `h` high on a
 * concrete `wall` this high, its middle `x` from the building's and `z` before its front), right of them a concrete
 * `wall` (the same measures) with round `bushes` behind it (each `r` round, `h` high, at `x`, `z` before the front),
 * a `flag` pole (`r` round, `h` high, a blue `banner` `w` × `h`, `t` thick at its top) and beside the small wall a
 * small `sign` on a post (`r`, `h`; its white `panel` `w` × `h`, `t` thick); on the roof's edge at the front a row of
 * `solar` panels (`count`, each `w` × `h`, `t` thick, `apart`, the first's middle `from` the building's, `in` from
 * the edge); on the higher ground beyond the car park, at the map's end beyond the stage (meadow between it and the
 * street), the `seniorHome` (as in the photo and on the map): a white flat-roofed block `l` long along the tent and
 * `d` deep, its near `corner` where it was measured, turned by `turn`; of a ground floor and three more (`floor.h`
 * each), the top one `top.short` shorter at the end towards the street; along the side towards the tent the ground
 * floor is grey (`ground`: this `t` thick, down to the yard at its far end, a glass `door` `w` × `h` at each place
 * `from` the street end: the second one is the main entrance up the stairs; `windows` `w` × `h`, `up` from the floor,
 * one in each other bay), in its end towards the street a `gable` door between two wide windows (each `at` from the
 * middle), and each upper floor has a `balcony` (`out` before the wall on a slab `slab` thick, its grey parapet `h`
 * high and `t` thick, yellow `panels` on it: each `l` long and `t` thick, at these parts `at` of the floor's length,
 * different on each floor), split into `bay`s this long by white fins (`fin.t` thick), a glass door onto it in each
 * (`door`: `w` × `h`, `t` thick); in the end towards the street a window on each floor (`end`: `w` × `h`, `up`, `t`
 * thick); a `roof` slab on each roof (`h` thick, `out` over the walls).
 */
const OUTSIDE = {
  grass: { margin: 4000, shift: 150, beyond: 3100, sink: 1, h: 1 },
  // the tent's gravel reaches this far out past its walls, all round: the posts' concrete pads lie in it, not
  // in the street or the grass
  gravel: { out: 55 },
  siteTrailer: {
    gap: 250,
    l: 650,
    w: 240,
    h: 220,
    arch: 45,
    lift: 55,
    roof: { t: 6, in: 4, out: 6 },
    trim: { h: 6, t: 3 },
    board: { w: 11, t: 1.2, gap: 1 },
    wheel: { r: 30, w: 18 },
    door: {
      w: 80,
      h: 180,
      at: 200,
      t: 3,
      slats: 7,
      gap: 0.6,
      handle: { r: 1, l: 12, out: 5, up: 95, in: 8 },
    },
    window: { w: 90, h: 70, up: 130, at: -120, t: 2 },
    steps: { count: 3, w: 75, d: 22, t: 4, run: 70, stringer: { t: 4, h: 14 } },
    arcSteps: 12,
  },
  toiletTrailer: {
    gap: 155,
    out: 90,
    l: 600,
    w: 240,
    h: 230,
    arch: 8,
    arcSteps: 12,
    lift: 65,
    roof: { t: 6, in: 3, out: 8 },
    rib: { w: 7, every: 18, t: 1.5 },
    wheel: { r: 32, w: 20, from: 120 },
    doors: { at: [{ z: -140 }, { z: 130 }], w: 85, h: 195, t: 3 },
    steps: { count: 4, w: 80, d: 22, t: 3, run: 95, stringer: { t: 3, h: 10 }, rail: { r: 1.5, h: 90, bend: 4 } },
    stripes: { count: 10, w: 10, t: 1 },
    window: { w: 60, h: 45, up: 165, t: 2 },
    drawbar: { r: 3, l: 150, apart: 40 },
  },
  pitch: {
    at: { x: -535, z: -5238 },
    turn: 0.089,
    from: -2850,
    w: 6250,
    top: 360,
    depth: 50,
    run: 150,
    slab: 60,
    goal: { w: 732, h: 244, r: 6, top: 80, back: 200 },
    second: { x: -2700, z: -233 },
  },
  coolTrailer: {
    at: { x: -525, z: 762 },
    turn: -0.145,
    l: 280,
    w: 160,
    h: 200,
    lift: 45,
    wheel: { r: 30, w: 18 },
    unit: { w: 90, h: 50, d: 30, down: 25 },
    drawbar: { r: 3, l: 105, apart: 50, coupling: { w: 8, h: 8, d: 16 }, jockey: { r: 10, w: 6, post: 2, back: 35 } },
    seam: { w: 1.5, t: 1, in: 10 },
    print: 0.4,
    roof: 3,
  },
  entryTree: { in: 485, z: 720, trunk: { r: 18, h: 260 }, crown: { r: 330, h: 640 } },
  entryPower: {
    z: 719,
    charger: {
      in: 80,
      z: -165,
      post: { w: 14, h: 100 },
      box: { w: 34, h: 50, d: 20 },
      screen: { w: 14, h: 22, t: 0.5, up: 18 },
    },
    cabinet: { in: 900, z: 0, w: 150, d: 45, h: 120, plinth: 15 },
    house: { in: 1060, z: 0, w: 250, d: 200, h: 190, cap: { h: 10, out: 6 } },
  },
  pad: { l: 750, h: 0.2 },
  beerTrailer: {
    turn: 0.096,
    gap: 269,
    from: 1521,
    l: 560,
    w: 250,
    h: 262,
    lift: 64,
    frame: { h: 14, in: 25 },
    wheel: { r: 32, w: 22, from: 190 },
    drawbar: { r: 4, l: 150, apart: 45, eye: { r: 7, t: 3 } },
    seam: { w: 2, t: 1, in: 12 },
    port: { w: 40, h: 18, t: 2, up: 18, out: 12 },
    hose: { r: 3, apart: 9, settle: 3, bend: 15 },
    roof: { rim: 14, h: 5, dirt: 1, divider: 6 },
    print: 0.3,
  },
  smallTrailer: {
    gap: 84,
    from: 2290,
    l: 355,
    w: 195,
    h: 215,
    lift: 50,
    wheel: { r: 24, w: 18 },
    unit: { w: 100, h: 45, d: 35, down: 20 },
    drawbar: { r: 3, l: 120, apart: 45 },
    seam: { w: 2, t: 1, in: 10 },
    print: 0.3,
  },
  yard: {
    out: 640,
    from: 400,
    to: 3070,
    canopy: { from: 513, to: 974, t: 1, sag: 12, clear: 6, on: 70, over: 3 },
    gas: {
      r: 11,
      h: 100,
      shoulder: 14,
      cap: { r: 5, h: 16 },
      at: [
        { in: -8, off: 25 },
        { in: 18, off: 22 },
        { in: 4, off: 50 },
        { in: 30, off: 48 },
      ],
    },
    crate: { l: 40, w: 30, h: 30, high: 3, stacks: 3, gap: 2, in: 60, off: 8 },
    ladder: { l: 260, w: 45, rail: 7, t: 3, rungs: 8, foot: 60, in: 25 },
    beacon: { w: 25, h: 100, t: 5, stripes: 6, in: 70, off: 110 },
    pallet: {
      l: 120,
      w: 80,
      slat: { count: 5, w: 11, t: 2.2 },
      bearer: { w: 10, h: 11 },
      off: 85,
      first: 1800,
      every: 150,
      count: 2,
    },
    beerCrate: { l: 40, w: 30, h: 29, high: 2 },
  },
  waste: {
    r: 6,
    under: { in: 30, off: 200, drop: 20 },
    leave: { out: 25, off: 130, up: 30 },
    lid: { r: 34, h: 2, rim: 6 },
    // (the first one is where the pipe ends)
    lids: [
      { out: 395, on: 553 },
      { out: 439, on: 626 },
      { out: 590, on: 513 },
      { out: 757, on: 464 },
      { out: 632, on: 314 },
      { out: 433, on: 249 },
      { out: 779, on: 5 },
    ],
  },
  river: {
    near: 1162,
    far: 2722,
    bend: { z: 1500, turn: 0.062, over: 90 },
    further: { z: 2300, turn: 0.245 },
    past: 500,
    rim: 1,
    top: 700,
    bed: 300,
    depth: 180,
    water: 25,
    under: 20,
    trees: {
      count: 9,
      along: 7800,
      out: 120,
      // (behind the fences at the pitch they stand down on the bank's slope)
      fenced: { from: -4100, to: -2000, in: 50 },
      trunk: { r: 10, h: 180 },
      crown: { r: 120, h: 280 },
      shape: [
        { r: 0, at: 0 },
        { r: 0.7, at: 0.15 },
        { r: 1, at: 0.45 },
        { r: 0.75, at: 0.8 },
        { r: 0, at: 1 },
      ],
      vary: 0.25,
      clear: 150,
    },
  },
  round: {
    left: 1425,
    past: -106,
    bench: { left: 1135, past: -556, r: 215, w: 45, base: { h: 40, in: 6 }, seat: 5 },
    tree: { trunk: { r: 32, h: 360 }, crown: { r: 540, h: 1050 } },
    hedge: { r: 300, w: 60, h: 120 },
    steps: 24,
  },
  street: { gap: 800, verge: 215, w: STREET_WIDTH, h: 0.5, walk: 195, lines: { w: 14, h: 0.1 } },
  bridge: {
    deck: 40,
    from: -2250,
    to: -980,
    opens: -400,
    walk: 130,
    rails: [
      { from: { x: -2190, z: 1590 }, to: { x: -985, z: 1395 } },
      { from: { x: -2080, z: 2400 }, to: { x: -840, z: 2200 } },
    ],
    railing: { h: 100, low: 12, r: 2.5, every: 200, post: 6, bars: { r: 0.8, every: 12 } },
  },
  fireStation: {
    w: 1450,
    d: 830,
    side: -2100,
    turn: 0.24,
    yard: 830,
    hall: { h: 430 },
    gates: { count: 3, w: 420, h: 400, t: 6, leaves: 4, rows: 3, foot: 90, frame: 9, pane: 4 },
    fascia: { h: 55, out: 50 },
    upper: { h: 400 },
    windows: { w: 330, h: 200, up: 105, t: 5, columns: 3, top: 55, frame: 7, pane: 4 },
    sign: { w: 520, h: 72, up: 314, t: 4 },
    parapet: { h: 18, out: 8 },
    wing: { w: 220, h: 270, d: 300, window: { w: 130, h: 100, up: 110, t: 4 } },
    bollard: { r: 6, h: 100, stripes: 5, before: 40 },
    path: { w: 200 },
  },
  petrol: {
    at: { x: 2213, z: 3204 },
    turn: 0.092,
    from: 1230,
    verge: 150,
    path: 135,
    entrance: { from: 3080, to: 4050, every: 240 },
    round: [
      { in: 0, by: 1 },
      { in: 20, by: 0.55 },
      { in: 70, by: 0.18 },
      { in: 150, by: 0 },
    ],
    bays: { x: 535, z: 4725, w: 510, l: 1150 },
    canopy: {
      w: 1470,
      d: 1120,
      up: 420,
      h: 80,
      sheet: 60,
      rim: 12,
      beam: { w: 16, h: 14 },
      purlin: 7,
      purlins: [{ z: -300 }, { z: -20 }, { z: 260 }],
      stripes: [
        { look: "stationOrange" as BoxMaterial, h: 18, up: 26, out: 2 },
        { look: "tagRed" as BoxMaterial, h: 8, up: 50, out: 2 },
      ],
      sign: { x: 500, w: 200, h: 62, t: 3 },
    },
    column: { w: 26 },
    island: { l: 420, w: 120, h: 15, x: -127, z: -190, apart: 595, in: 40 },
    payPost: { x: -190, w: 34, d: 28, h: 125 },
    pump: {
      tower: { w: 70, d: 50, h: 220 },
      recess: { w: 56, h: 150, up: 55, t: 1 },
      nozzles: {
        w: 8,
        h: 30,
        d: 7,
        up: 150,
        tag: 10,
        looks: [{ look: "tagGreen" }, { look: "tagGreen" }, { look: "tagGreen" }, { look: "tagBlue" }],
      },
      hose: { r: 1.5, to: 20 },
      cabinet: { w: 125, d: 46, h: 100, base: 12 },
      display: { w: 50, h: 34, d: 30, up: 16, post: 4, screen: { w: 40, h: 22, t: 1 } },
    },
    shop: {
      from: -640,
      to: 870,
      z: 520,
      d: 730,
      h: 330,
      t: 4,
      glass: { from: -600, to: -140, up: 60, h: 190 },
      band: { h: 45, t: 5 },
      fronts: [
        { name: "windows", look: "tentWindow" as BoxMaterial, from: 40, to: 310, up: 20, h: 230 },
        { name: "passage", look: "charcoal" as BoxMaterial, from: 420, to: 525, up: 0, h: 260 },
        { name: "door", look: "tentWindow" as BoxMaterial, from: 530, to: 745, up: 8, h: 250 },
      ],
      cap: { h: 12, out: 15 },
      raised: { from: -100, to: 385, d: 300, h: 55 },
      chimney: { x: -314, z: 935, w: 70, h: 75 },
    },
    shed: { from: -1041, z: 530, d: 600, h: 215, roof: { from: -1120, z: 460, d: 740, up: 245, h: 10 } },
    wash: {
      w: 440,
      d: 640,
      h: 400,
      z: 410,
      gate: { w: 340, h: 290, t: 4 },
      sign: { w: 310, h: 52, t: 5, over: 26 },
      tiles: { t: 2 },
      plinth: { h: 45, t: 3 },
      cap: { h: 12, out: 8 },
      roundel: { r: 9, in: 6.5, t: 1, up: 11 },
      floor: { h: 0.6 },
      rails: { w: 6, h: 4, apart: 180, in: 20 },
      gantry: {
        at: 0.45,
        post: { w: 16, d: 30, h: 255, in: 4 },
        brush: { r: 28, h: 200, up: 20, in: 50 },
        top: { r: 22, up: 232 },
      },
      notes: [
        { side: -1, look: "tagBlue", w: 30, h: 8, up: 232 },
        { side: -1, look: "paper", w: 30, h: 34, up: 198 },
        { side: -1, look: "tagBlue", w: 30, h: 8, up: 188 },
        { side: -1, look: "paper", w: 30, h: 36, up: 150 },
        { side: 1, look: "pennantYellow", w: 34, h: 50, up: 175 },
        { side: 1, look: "tagBlue", w: 34, h: 8, up: 165 },
        { side: 1, look: "paper", w: 34, h: 45, up: 115 },
      ],
      note: { t: 0.5 },
      payBox: { w: 34, h: 60, d: 14, up: 85, screen: { w: 12, h: 22, t: 0.5, up: 30 } },
      bin: { w: 26, h: 45, d: 26 },
      bucket: { r: 14, h: 26, off: 10 },
      tyres: { count: 5, r: 32, h: 21, gap: 1, off: 6 },
    },
    pylon: { x: 62, z: -879, w: 12, d: 10, h: 450, panel: { w: 122, h: 268, up: 175, t: 10, print: 0.5, in: 4 } },
  },
  bank: {
    side: -2420,
    turn: 0.21,
    verge: 100,
    lot: { w: 1500, d: 1300 },
    gap: 1420,
    back: 900,
    w: 1700,
    d: 900,
    floor: { h: 300 },
    door: { w: 200, h: 230 },
    windows: { count: 2, w: 260, h: 170, up: 70, apart: 380, tall: 215, t: 4 },
    balcony: { out: 130, h: 100, t: 10, slab: 18 },
    roof: { h: 45, out: 150 },
    attic: { w: 900, d: 500, h: 250, back: 250 },
    terrace: { w: 800, d: 200 },
    steps: { count: 4, rise: 15, tread: 35 },
    planter: {
      w: 260,
      d: 40,
      h: 90,
      gap: 60,
      bed: { r: 60, h: 1, gap: 30 },
      trunk: { r: 9, h: 230 },
      crown: { r: 150, h: 300 },
      hedge: { w: 110, d: 70, h: 60 },
    },
    hedges: [
      { x: -680, z: 270, w: 300, d: 80, wall: 45, h: 50 },
      { x: -600, z: 560, w: 460, d: 90, wall: 10, h: 55 },
    ],
    wall: { x: 700, z: 215, w: 280, d: 25, h: 70 },
    bushes: { r: 60, h: 90, z: 110, at: [{ x: 600 }, { x: 760 }] },
    flag: { x: 780, z: 330, r: 4, h: 700, banner: { w: 90, h: 300, t: 1 } },
    sign: { x: 190, z: 520, r: 3, h: 150, panel: { w: 45, h: 70, t: 4 } },
    solar: { count: 4, w: 160, h: 90, t: 6, apart: 175, from: -780, in: 20 },
  },
  seniorHome: {
    l: 4200,
    d: 1500,
    corner: { x: 5080, z: -2830 },
    turn: -0.222,
    floor: { h: 300 },
    top: { short: 600 },
    ground: {
      t: 4,
      door: { w: 400, h: 240, at: [{ from: 700 }, { from: 1795 }] },
      windows: { w: 220, h: 150, up: 90 },
    },
    balcony: { out: 160, slab: 20, h: 105, t: 8 },
    panels: {
      l: 520,
      t: 2,
      at: [
        [{ at: 0.12 }, { at: 0.55 }, { at: 0.9 }],
        [{ at: 0.3 }, { at: 0.72 }],
        [{ at: 0.1 }, { at: 0.5 }, { at: 0.85 }],
      ],
    },
    bay: 600,
    fin: { t: 20 },
    door: { w: 320, h: 220, t: 4 },
    end: { w: 130, h: 150, up: 90, t: 4 },
    gable: [
      { at: -405, w: 360, h: 230, up: 25 },
      { at: 0, w: 130, h: 255, up: 0 },
      { at: 375, w: 360, h: 230, up: 25 },
    ],
    roof: { h: 30, out: 30 },
  },
  driveway: { w: 2294.6, h: 0.4 },
  parkEnd: {
    trough: { x: 3460, z: -3940, s: 130, h: 55, shrub: { r: 80, h: 130 } },
    bed: {
      h: 3,
      rocks: [
        { x: 2185, z: -3820, r: 45, h: 45 },
        { x: 2830, z: -3825, r: 42, h: 40 },
        { x: 3160, z: -3915, r: 45, h: 50 },
      ],
      tufts: [
        { x: 2350, z: -3890 },
        { x: 2600, z: -3920 },
        { x: 2950, z: -3930 },
        { x: 3060, z: -3850 },
      ],
      tuft: { r: 50, h: 60 },
    },
    racks: { count: 4, apart: 120, x: 3730, z: -3995, l: 110, h: 85, r: 2.5, mid: 45 },
    pot: { x: 4040, z: -4205, r: 62, foot: 40, h: 80, rim: 8, soil: 6 },
    lamp: { r: 6, h: 800, arm: 90, head: { w: 60, t: 8, d: 24 } },
    bays: { w: 450, from: -5150, count: 7, in: 25, h: 0.2 },
    play: {
      x: 3120,
      z: -5230,
      turn: 1.18,
      apart: 330,
      deck: { w: 150, d: 120, h: 40, t: 6 },
      leg: 10,
      post: { s: 12, h: 150 },
      beam: { h: 12, up: 125 },
      slats: { count: 7, w: 12, t: 5, l: 90, up: 30 },
      chain: 0.6,
    },
  },
  carPark: { w: 515, from: -246, to: 4169, h: 0.6, lines: { every: 250, l: 480, w: 10, h: 0.1, from: 0 } },
  embankment: { gap: 35, h: 100, slope: 22.6, near: 735, end: 40 },
  bays: {
    gap: 657.6,
    w: 1034,
    blocks: [
      { from: -246, to: 2662 },
      { from: 3114, to: 4169 },
    ],
    out: { x: 3030, w: 210 },
  },
  kerb: { w: 12, over: 0.1 },
  fair: {
    carousel: { before: 160, z: 2184, r: 570 },
    railway: { in: 557, z: 3484 },
    saloon: { in: 137, z: 1589 },
    snack: { in: 342, z: 2334 },
    ramps: { in: 40, off: 70 },
  },
};

/** Half a turn in degrees. */
const HALF_TURN = 180;

/** The ground outside: its top, below the tent's floor. */
const GROUND = FESTIVAL_FLOOR - OUTSIDE.grass.sink;

/**
 * The arched roof lying on a trailer's body: a sheet a little bigger than it.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param at - the middle of the body's underside
 * @param body - the body
 * @param body.w - its width
 * @param body.h - its height below the arch
 * @param body.arch - the arch's height
 * @param body.l - its length
 * @param body.arcSteps - in how many steps the arch is drawn
 * @param sheet - the sheet
 * @param sheet.t - how thick it is
 * @param sheet.in - how far it reaches into the body
 * @param sheet.out - how far it reaches out over the body's edges
 * @returns the roof
 */
function archedRoof(
  name: string,
  material: BoxMaterial,
  at: Vec3,
  body: { w: number; h: number; arch: number; l: number; arcSteps: number },
  sheet: { t: number; in: number; out: number },
): BoxPart {
  const w = body.w + 2 * sheet.out;
  const arc = (up: number): { x: number; y: number }[] =>
    Array.from({ length: body.arcSteps + 1 }, (_, i) => {
      const t = i / body.arcSteps;
      return { x: w / 2 - t * w, y: body.h - sheet.in + up + body.arch * Math.sin(Math.PI * t) };
    });
  return {
    kind: "section",
    name,
    material,
    thickness: body.l + 2 * sheet.out,
    outline: [...arc(sheet.t), ...arc(0).reverse()],
    position: at,
  };
}

/**
 * The lorry's drawbar trailer with the kegs of beer (see
 * `OUTSIDE.beerTrailer`): outside the tent's left wall behind the site
 * trailer, at the tap counter, along the wall and close to it; its white box
 * on a dark frame, an axle near each end, the drawbar with its eye at the
 * front end (towards the round bench with the hedge), the rear doors' seam
 * at the other; out of a port low in its side the beer hoses drop to the
 * ground and run in under the tent's wall.
 *
 * @returns its parts
 */
function beerTrailer(): BoxPart[] {
  const { gap, from, l, w, h, lift, frame, wheel, drawbar, seam, port, hose, roof, print } = OUTSIDE.beerTrailer;
  const { tap, tapCounter } = LAYOUT.bar;
  const name = (part: string): string => `outside-beer-trailer-${part}`;
  const side = TENT.side - gap;
  const x = side - w / 2;
  const z = TENT.end - from - l / 2;
  // (the hoses' port is right at the tap counter)
  const portZ = BAR.near - tapCounter.from;
  // its front end towards the stage's end of the tent (the round bench is beyond it), its rear doors the other way
  const front = z - l / 2;
  const rear = z + l / 2;
  const bottom = GROUND + lift;
  const axles = [front + wheel.from, rear - wheel.from];
  const portY = bottom + port.up;
  const top = bottom + h;
  // where the hoses reach the ground
  const down = side + port.out + (portY - GROUND) / 2;
  const tip = { x, y: GROUND + wheel.r, z: front - drawbar.l };
  return [
    block(name("body"), "sumupWhite", { x, y: bottom + h / 2, z }, { w, h, d: l }),
    // the roof: a dirty grey sheet inside a white rim, a divider across its middle
    block(
      name("roof"),
      "concrete",
      { x, y: top + roof.dirt / 2, z },
      { w: w - 2 * roof.rim, h: roof.dirt, d: l - 2 * roof.rim },
    ),
    block(
      name("roof-divider"),
      "crateGrey",
      { x, y: top + roof.h / 2, z },
      { w: w - 2 * roof.rim, h: roof.h, d: roof.divider },
    ),
    ...[-1, 1].flatMap((s) => [
      block(
        name(`roof-rim-${s < 0 ? "left" : "right"}`),
        "sumupWhite",
        { x: x + s * (w / 2 - roof.rim / 2), y: top + roof.h / 2, z },
        { w: roof.rim, h: roof.h, d: l },
      ),
      block(
        name(`roof-rim-${s < 0 ? "front" : "rear"}`),
        "sumupWhite",
        { x, y: top + roof.h / 2, z: z + s * (l / 2 - roof.rim / 2) },
        { w: w - 2 * roof.rim, h: roof.h, d: roof.rim },
      ),
    ]),
    // the brewery's name and pictures on the side towards the tent, its name on the rear doors
    block(name("print-side"), "printBeerSide", { x: side + print / 2, y: bottom + h / 2, z }, { w: print, h, d: l }),
    block(name("print-rear"), "printBeerRear", { x, y: bottom + h / 2, z: rear + print / 2 }, { w, h, d: print }),
    block(name("frame"), "charcoal", { x, y: bottom - frame.h / 2, z }, { w: w - 2 * frame.in, h: frame.h, d: l }),
    ...[-1, 1].flatMap((s) =>
      axles.map((axle, k): BoxPart => ({
        kind: "cylinder",
        name: name(`wheel-${s < 0 ? "left" : "right"}-${k + 1}`),
        material: "black",
        axis: "x",
        radius: wheel.r,
        length: wheel.w,
        position: { x: x + s * (w / 2 - wheel.w / 2), y: GROUND + wheel.r, z: axle },
      })),
    ),
    // the drawbar: an A-frame from the front axle to the eye the lorry's coupling takes
    ...[-1, 1].map((s): BoxPart => ({
      kind: "tube",
      name: name(`drawbar-${s < 0 ? "left" : "right"}`),
      material: "metal",
      radius: drawbar.r,
      points: [
        { x: x + s * drawbar.apart, y: tip.y, z: axles[0] },
        { ...tip, z: tip.z + drawbar.eye.r },
      ],
      position: ORIGIN,
    })),
    {
      kind: "cylinder",
      name: name("drawbar-eye"),
      material: "metal",
      radius: drawbar.eye.r,
      length: drawbar.eye.t,
      position: tip,
    },
    // the two rear doors, closed: the seam between them
    block(
      name("doors-seam"),
      "charcoal",
      { x, y: bottom + h / 2, z: rear + seam.t / 2 },
      { w: seam.w, h: h - 2 * seam.in, d: seam.t },
    ),
    // the port low in the side towards the tent, the beer hoses out of it down to the ground and in under the wall
    block(name("port"), "charcoal", { x: side + port.t / 2, y: portY, z: portZ }, { w: port.t, h: port.h, d: port.w }),
    ...Array.from({ length: tap.count }, (_, i): BoxPart => {
      const hoseZ = portZ + (i - (tap.count - 1) / 2) * hose.apart;
      return {
        kind: "tube",
        name: name(`hose-${i + 1}`),
        material: "rubber",
        radius: hose.r,
        points: [
          { x: side, y: portY, z: hoseZ },
          { x: side + port.out, y: portY, z: hoseZ },
          // (two points close together where it reaches the ground: the bend does not swing down into it)
          { x: down, y: GROUND + hose.r + hose.settle, z: hoseZ },
          { x: down + hose.bend, y: GROUND + hose.r, z: hoseZ },
          { x: TENT.side, y: GROUND + hose.r, z: hoseZ },
        ],
        position: ORIGIN,
      };
    }),
  ];
}

/**
 * The smaller white trailer beyond the beer trailer (see
 * `OUTSIDE.smallTrailer`, as in the aerial photos): close to the tent's left
 * wall, on one axle, the cooling unit and the drawbar at its end towards the
 * stage, the door at the other, a red print on its side away from the tent.
 *
 * @returns its parts
 */
function smallTrailer(): BoxPart[] {
  const { gap, from, l, w, h, lift, wheel, unit, drawbar, seam, print } = OUTSIDE.smallTrailer;
  const name = (part: string): string => `outside-small-trailer-${part}`;
  const x = TENT.side - gap - w / 2;
  const z = TENT.end - from - l / 2;
  const front = z - l / 2;
  const bottom = GROUND + lift;
  const middle = bottom + h / 2;
  return [
    block(name("body"), "sumupWhite", { x, y: middle, z }, { w, h, d: l }),
    block(name("print"), "printSmallTrailer", { x: x - w / 2 - print / 2, y: middle, z }, { w: print, h, d: l }),
    ...[-1, 1].flatMap((s): BoxPart[] => [
      {
        kind: "cylinder",
        name: name(`wheel-${s < 0 ? "left" : "right"}`),
        material: "black",
        axis: "x",
        radius: wheel.r,
        length: wheel.w,
        position: { x: x + s * (w / 2 - wheel.w / 2), y: GROUND + wheel.r, z },
      },
      {
        kind: "tube",
        name: name(`drawbar-${s < 0 ? "left" : "right"}`),
        material: "metal",
        radius: drawbar.r,
        points: [
          { x: x + s * drawbar.apart, y: bottom - drawbar.r, z: front },
          { x, y: bottom - drawbar.r, z: front - drawbar.l },
        ],
        position: ORIGIN,
      },
    ]),
    block(
      name("unit"),
      "sumupWhite",
      { x, y: bottom + h - unit.down - unit.h / 2, z: front - unit.d / 2 },
      { w: unit.w, h: unit.h, d: unit.d },
    ),
    block(
      name("door-seam"),
      "charcoal",
      { x, y: middle, z: z + l / 2 + seam.t / 2 },
      { w: seam.w, h: h - 2 * seam.in, d: seam.t },
    ),
  ];
}

/**
 * What stands round the trailers behind the tent's left wall (see
 * `OUTSIDE.yard`, as in the aerial photos): the gravel there, the canopy from
 * the tent to the site trailer, the gas bottles, crates, ladder and beacon at
 * that trailer's end towards the stage, the pallets by the beer trailer.
 *
 * @returns their parts
 */
function trailerYard(): BoxPart[] {
  const { out, from, to, canopy, gas, crate, ladder, beacon, pallet, beerCrate } = OUTSIDE.yard;
  const site = OUTSIDE.siteTrailer;
  const name = (part: string): string => `outside-yard-${part}`;
  const gravelOut = OUTSIDE.gravel.out;
  // the site trailer's side towards the tent, its end towards the stage, and the top of its roof `on` from that side
  const side = TENT.side - site.gap;
  const end = TENT.end - (OPEN_FIELDS[0] + 1 / 2) * TENT.binder.step - site.l / 2;
  const edge = GROUND + site.lift + site.h + site.roof.t - site.roof.in;
  const roofAt = edge + site.arch * Math.sin((Math.PI * canopy.on) / site.w);
  const eaves = FESTIVAL_FLOOR + TENT.wall + TENT.canvas;
  const line = [
    { x: TENT.side, y: eaves },
    { x: TENT.side - site.gap / 2, y: (eaves + edge + canopy.clear) / 2 - canopy.sag },
    { x: side + site.roof.out, y: edge + canopy.clear },
    { x: side - canopy.on, y: roofAt + canopy.over },
  ];
  const ladderTop = Math.sqrt(ladder.l ** 2 - ladder.foot ** 2);
  const ladderZ = end + ladder.in + ladder.w / 2;
  const stripe = beacon.h / beacon.stripes;
  const palletX = TENT.side - pallet.off;
  const palletTop = GROUND + pallet.bearer.h + pallet.slat.t;
  const palletZs = Array.from({ length: pallet.count }, (_, k) => TENT.end - pallet.first - k * pallet.every);
  return [
    block(
      name("gravel"),
      "gravel",
      {
        x: TENT.side - (gravelOut + out) / 2,
        y: FESTIVAL_FLOOR - TENT.sink - TENT.floor / 2,
        z: TENT.end - (from + to) / 2,
      },
      { w: out - gravelOut, h: TENT.floor, d: to - from },
    ),
    {
      kind: "section",
      name: name("canopy"),
      material: "tentCanvas",
      thickness: canopy.to - canopy.from,
      outline: [...line, ...line.map((p) => ({ ...p, y: p.y + canopy.t })).reverse()],
      position: { x: 0, y: 0, z: TENT.end - (canopy.from + canopy.to) / 2 },
    },
    ...gas.at.flatMap((at, i): BoxPart[] => {
      const spot = { x: side - at.in, y: GROUND, z: end - at.off };
      return [
        {
          kind: "lathe",
          name: name(`gas-${i + 1}`),
          material: "crateGrey",
          axis: "y",
          profile: [
            { r: 0, along: 0 },
            { r: gas.r, along: 0 },
            { r: gas.r, along: gas.h - gas.shoulder },
            { r: gas.cap.r, along: gas.h },
            { r: 0, along: gas.h },
          ],
          position: spot,
        },
        {
          kind: "cylinder",
          name: name(`gas-${i + 1}-cap`),
          material: "black",
          axis: "y",
          radius: gas.cap.r,
          length: gas.cap.h,
          position: { ...spot, y: GROUND + gas.h + gas.cap.h / 2 },
        },
      ];
    }),
    ...Array.from({ length: crate.stacks * crate.high }, (_, i) => {
      const stack = Math.floor(i / crate.high);
      return block(
        name(`crate-${i + 1}`),
        "crateLattice",
        {
          x: side + crate.off + crate.w / 2,
          y: GROUND + ((i % crate.high) + 1 / 2) * crate.h,
          z: end + ladder.in + ladder.w + crate.in + (stack + 1 / 2) * (crate.l + crate.gap),
        },
        { w: crate.w, h: crate.h - crate.gap / 2, d: crate.l },
      );
    }),
    // the ladder: its two rails and its rungs, leaning against the trailer
    ...[-1, 1].map((s): BoxPart => ({
      kind: "section",
      name: name(`ladder-rail-${s < 0 ? "far" : "near"}`),
      material: "playWood",
      thickness: ladder.t,
      outline: [
        { x: ladder.foot, y: 0 },
        { x: ladder.foot + ladder.rail, y: 0 },
        { x: ladder.rail, y: ladderTop },
        { x: 0, y: ladderTop },
      ],
      position: { x: side + site.board.t, y: GROUND, z: ladderZ + s * (ladder.w / 2 - ladder.t / 2) },
    })),
    ...Array.from({ length: ladder.rungs }, (_, i) => {
      const share = (i + 1) / (ladder.rungs + 1);
      return block(
        name(`ladder-rung-${i + 1}`),
        "playWood",
        {
          x: side + site.board.t + ladder.foot * (1 - share) + ladder.rail / 2,
          y: GROUND + share * ladderTop,
          z: ladderZ,
        },
        { w: ladder.t, h: ladder.t, d: ladder.w - 2 * ladder.t },
      );
    }),
    ...Array.from({ length: beacon.stripes }, (_, i) =>
      block(
        name(`beacon-${i + 1}`),
        i % 2 === 0 ? "tagRed" : "sumupWhite",
        { x: side - beacon.in, y: GROUND + (i + 1 / 2) * stripe, z: end - beacon.off },
        { w: beacon.w, h: stripe, d: beacon.t },
      ),
    ),
    ...palletZs.flatMap((palletZ, k) => [
      ...[-1, 0, 1].map((s, i) =>
        block(
          name(`pallet-${k + 1}-bearer-${i + 1}`),
          "beechWood",
          {
            x: palletX + s * (pallet.w / 2 - pallet.bearer.w / 2),
            y: GROUND + pallet.bearer.h / 2,
            z: palletZ,
          },
          { w: pallet.bearer.w, h: pallet.bearer.h, d: pallet.l },
        ),
      ),
      ...Array.from({ length: pallet.slat.count }, (_, i) =>
        block(
          name(`pallet-${k + 1}-slat-${i + 1}`),
          "beechWood",
          {
            x: palletX,
            y: palletTop - pallet.slat.t / 2,
            z: palletZ + (i / (pallet.slat.count - 1) - 1 / 2) * (pallet.l - pallet.slat.w),
          },
          { w: pallet.w, h: pallet.slat.t, d: pallet.slat.w },
        ),
      ),
    ]),
    ...Array.from({ length: beerCrate.high }, (_, i) =>
      block(
        name(`beer-crate-${i + 1}`),
        "pennantYellow",
        {
          x: palletX - pallet.w / 2 + beerCrate.w / 2,
          y: palletTop + (i + 1 / 2) * beerCrate.h,
          z: palletZs[palletZs.length - 1],
        },
        { w: beerCrate.w, h: beerCrate.h - 1, d: beerCrate.l },
      ),
    ),
  ];
}

/**
 * The orange waste pipe from the toilet trailer along the grass beside the
 * tent to a manhole, and the lids of the manholes there (see `OUTSIDE.waste`,
 * as in the aerial photos).
 *
 * @returns their parts
 */
function wastePipe(): BoxPart[] {
  const { r, under, leave, lid, lids } = OUTSIDE.waste;
  const stageEnd = TENT.end - TENT.d;
  const near = stageEnd - OUTSIDE.toiletTrailer.gap;
  // the trailer's side away from the tent
  const side = TENT.side - OUTSIDE.toiletTrailer.out - OUTSIDE.toiletTrailer.w;
  const sill = GROUND + OUTSIDE.toiletTrailer.lift;
  const target = lids[0];
  return [
    {
      kind: "tube",
      name: "outside-waste-pipe",
      material: "stationOrange",
      radius: r,
      points: [
        { x: side + under.in, y: sill - under.drop, z: near - under.off },
        { x: side - leave.out, y: GROUND + leave.up, z: near - leave.off },
        { x: TENT.side - target.out, y: GROUND + lid.h + r, z: stageEnd + target.on },
      ],
      position: ORIGIN,
    },
    ...lids.flatMap((at, i): BoxPart[] => {
      const spot = { x: TENT.side - at.out, z: stageEnd + at.on };
      return [
        post(`outside-manhole-${i + 1}-rim`, "concrete", spot, GROUND, GROUND + lid.h / 2, lid.r),
        post(`outside-manhole-${i + 1}-lid`, "crateGrey", spot, GROUND, GROUND + lid.h, lid.r - lid.rim),
      ];
    }),
  ];
}

/**
 * The toilet trailer behind the tent (see `OUTSIDE.toiletTrailer`, as in the
 * aerial photos): beyond the stage's end wall at its left, a little out beside
 * the line of the tent's left wall; its white body of corrugated sheets with the dark, nearly flat roof on four wheels, in its
 * side towards the tent's middle two doors standing open (each leaf flat against the wall), metal
 * steps with a hand rail up to each, red and white warning stripes up that
 * side's corners, a window in each end, the drawbar at the end towards the
 * tent.
 *
 * @returns its parts
 */
function toiletTrailer(): BoxPart[] {
  const { gap, out, l, w, h, arch, arcSteps, lift, wheel, doors, steps, stripes, window, drawbar, roof, rib } =
    OUTSIDE.toiletTrailer;
  const name = (part: string): string => `outside-toilet-trailer-${part}`;
  // beside the line of the tent's left wall, the doors in its side towards the tent's middle, its near end `gap`
  // behind the end wall
  const x = TENT.side - out - w / 2;
  const side = x + w / 2;
  const near = TENT.end - TENT.d - gap;
  const z = near - l / 2;
  const far = near - l;
  const bottom = GROUND + lift;
  const outline = [
    { x: -w / 2, y: 0 },
    { x: w / 2, y: 0 },
    ...Array.from({ length: arcSteps + 1 }, (_, i) => {
      const t = i / arcSteps;
      return { x: w / 2 - t * w, y: h + arch * Math.sin(Math.PI * t) };
    }),
  ];
  const rise = lift / (steps.count + 1);
  const treadX = (i: number): number => side + ((steps.count - i - 1 / 2) * steps.run) / steps.count;
  const stripeH = h / stripes.count;
  const axleY = GROUND + wheel.r;
  // where the ribs are along a wall this long, from its middle
  const ribs = (length: number): number[] => {
    const count = Math.floor(length / rib.every);
    return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * rib.every);
  };
  return [
    {
      kind: "section",
      name: name("body"),
      material: "sumupWhite",
      thickness: l,
      outline,
      position: { x, y: bottom, z },
    },
    archedRoof(name("roof"), "charcoal", { x, y: bottom, z }, { w, h, arch, l, arcSteps }, roof),
    // the corrugated sheets' ribs: on both long sides (but at the warning stripes) and both ends
    ...[-1, 1].flatMap((s) => [
      ...ribs(l - 2 * stripes.w).map((at, i) =>
        block(
          name(`rib-${s < 0 ? "left" : "right"}-${i + 1}`),
          "tableWhite",
          { x: x + s * (w / 2 + rib.t / 2), y: bottom + h / 2, z: z + at },
          { w: rib.t, h, d: rib.w },
        ),
      ),
      ...ribs(w).map((at, i) =>
        block(
          name(`rib-${s < 0 ? "far" : "near"}-${i + 1}`),
          "tableWhite",
          { x: x + at, y: bottom + h / 2, z: z + s * (l / 2 + rib.t / 2) },
          { w: rib.w, h, d: rib.t },
        ),
      ),
    ]),
    ...[-1, 1].flatMap((sx) =>
      [far + wheel.from, near - wheel.from].map((axle, k): BoxPart => ({
        kind: "cylinder",
        name: name(`wheel-${(sx < 0 ? 0 : 2) + k + 1}`),
        material: "black",
        axis: "x",
        radius: wheel.r,
        length: wheel.w,
        position: { x: x + sx * (w / 2 - wheel.w / 2), y: axleY, z: axle },
      })),
    ),
    ...doors.at.flatMap((at, i): BoxPart[] => {
      const doorZ = z + at.z;
      const railZ = doorZ - steps.w / 2;
      const bend = steps.rail.bend;
      return [
        // the open doorway, and its leaf swung right round against the wall beside it
        block(
          name(`door-${i + 1}`),
          "charcoal",
          { x: side + doors.t / 2, y: bottom + doors.h / 2, z: doorZ },
          { w: doors.t, h: doors.h, d: doors.w },
        ),
        block(
          name(`door-${i + 1}-leaf`),
          "sumupWhite",
          { x: side + doors.t / 2, y: bottom + doors.h / 2, z: doorZ + doors.w },
          { w: doors.t, h: doors.h, d: doors.w },
        ),
        // the metal steps up to it: treads on two slanting stringers, a hand rail along one side
        ...Array.from({ length: steps.count }, (_, k) =>
          block(
            name(`door-${i + 1}-step-${k + 1}`),
            "stainless",
            { x: treadX(k), y: GROUND + (k + 1) * rise - steps.t / 2, z: doorZ },
            { w: steps.d, h: steps.t, d: steps.w },
          ),
        ),
        ...[-1, 1].map((s): BoxPart => ({
          kind: "section",
          name: name(`door-${i + 1}-stringer-${s < 0 ? "far" : "near"}`),
          material: "metal",
          thickness: steps.stringer.t,
          outline: [
            { x: 0, y: lift - steps.stringer.h },
            { x: steps.run, y: 0 },
            { x: steps.run + steps.stringer.h, y: 0 },
            { x: 0, y: lift },
          ],
          position: { x: side, y: GROUND, z: doorZ + s * (steps.w / 2 + steps.stringer.t / 2) },
        })),
        {
          kind: "tube",
          name: name(`door-${i + 1}-rail`),
          material: "metal",
          radius: steps.rail.r,
          // (a point close before and after each bend keeps the stretches straight)
          points: [
            { x: side + steps.run, y: GROUND, z: railZ },
            { x: side + steps.run, y: GROUND + steps.rail.h - bend, z: railZ },
            { x: side + steps.run, y: GROUND + steps.rail.h, z: railZ },
            { x: side + steps.run - bend, y: GROUND + steps.rail.h + (bend * lift) / steps.run, z: railZ },
            { x: side + steps.rail.r + bend, y: bottom + steps.rail.h - (bend * lift) / steps.run, z: railZ },
            { x: side + steps.rail.r, y: bottom + steps.rail.h, z: railZ },
            { x: side + steps.rail.r, y: bottom + steps.rail.h - bend, z: railZ },
            { x: side + steps.rail.r, y: bottom, z: railZ },
          ],
          position: ORIGIN,
        },
      ];
    }),
    // red and white warning stripes up the door side's two corners
    ...[far, near].flatMap((end, e) =>
      Array.from({ length: stripes.count }, (_, k) =>
        block(
          name(`stripe-${e + 1}-${k + 1}`),
          k % 2 === 0 ? "tagRed" : "sumupWhite",
          {
            x: side + stripes.t / 2,
            y: bottom + (k + 1 / 2) * stripeH,
            z: end + (e === 0 ? 1 : -1) * (stripes.w / 2),
          },
          { w: stripes.t, h: stripeH, d: stripes.w },
        ),
      ),
    ),
    ...[far, near].map((end, e) =>
      block(
        name(`window-${e + 1}`),
        "tentWindow",
        { x, y: bottom + window.up, z: end + (e === 0 ? -1 : 1) * (window.t / 2) },
        { w: window.w, h: window.h, d: window.t },
      ),
    ),
    // the drawbar at the end towards the tent, beside its wall
    ...[-1, 1].map((s): BoxPart => ({
      kind: "tube",
      name: name(`drawbar-${s < 0 ? "left" : "right"}`),
      material: "metal",
      radius: drawbar.r,
      points: [
        { x: x + s * drawbar.apart, y: axleY, z: near - wheel.from },
        { x, y: axleY, z: near + drawbar.l },
      ],
      position: ORIGIN,
    })),
  ];
}

/**
 * The small refrigerated trailer for a car (see `OUTSIDE.coolTrailer`): at
 * the tent's other end from the toilet trailer, on the green strip before
 * the kitchen end, in line with the left wall; its dark blue box with
 * the caterer's name and a white roof on one axle,
 * the rear door towards the tent, on its front end towards the street the
 * cooling unit and under that the drawbar with its jockey wheel, the
 * coupling ending at the pavement's edge.
 *
 * @returns its parts
 */
function coolTrailer(): BoxPart[] {
  const { l, w, h, lift, wheel, unit, drawbar, seam, print, roof } = OUTSIDE.coolTrailer;
  const { coupling, jockey } = drawbar;
  const { x, z } = OUTSIDE.coolTrailer.at;
  const name = (part: string): string => `outside-cool-trailer-${part}`;
  // from the pavement back: the coupling, the drawbar, the box
  const front = z + l / 2;
  const rear = z - l / 2;
  const bottom = GROUND + lift;
  const tip = { x, y: bottom - coupling.h / 2, z: front + drawbar.l };
  return [
    block(name("body"), "containerBlue", { x, y: bottom + h / 2, z }, { w, h, d: l }),
    // the caterer's name on both sides
    ...[-1, 1].map((s) =>
      block(
        name(`print-${s < 0 ? "left" : "right"}`),
        "printCoolTrailer",
        { x: x + s * (w / 2 + print / 2), y: bottom + h / 2, z },
        { w: print, h, d: l },
      ),
    ),
    block(name("roof"), "sumupWhite", { x, y: bottom + h + roof / 2, z }, { w, h: roof, d: l }),
    ...[-1, 1].map((s): BoxPart => ({
      kind: "cylinder",
      name: name(`wheel-${s < 0 ? "left" : "right"}`),
      material: "black",
      axis: "x",
      radius: wheel.r,
      length: wheel.w,
      position: { x: x + s * (w / 2 + wheel.w / 2), y: GROUND + wheel.r, z },
    })),
    block(
      name("unit"),
      "sumupWhite",
      { x, y: bottom + h - unit.down - unit.h / 2, z: front + unit.d / 2 },
      { w: unit.w, h: unit.h, d: unit.d },
    ),
    ...[-1, 1].map((s): BoxPart => ({
      kind: "tube",
      name: name(`drawbar-${s < 0 ? "left" : "right"}`),
      material: "metal",
      radius: drawbar.r,
      points: [
        { x: x + s * drawbar.apart, y: tip.y, z: front },
        { ...tip, z: tip.z - coupling.d / 2 },
      ],
      position: ORIGIN,
    })),
    block(name("coupling"), "black", tip, coupling),
    post(name("jockey-post"), "metal", { x, z: tip.z - jockey.back }, GROUND + jockey.r, tip.y, jockey.post),
    {
      kind: "cylinder",
      name: name("jockey-wheel"),
      material: "black",
      axis: "x",
      radius: jockey.r,
      length: jockey.w,
      position: { x, y: GROUND + jockey.r, z: tip.z - jockey.back },
    },
    // the rear door, closed: its seam
    block(
      name("door-seam"),
      "charcoal",
      { x, y: bottom + h / 2, z: rear - seam.t / 2 },
      { w: seam.w, h: h - 2 * seam.in, d: seam.t },
    ),
  ];
}

/**
 * The site trailer before the left entrance (see {@link OUTSIDE}), as in the
 * photo: its dark body with the arched grey metal roof, clad with upright boards, on four
 * wheels (one axle under the door, the other as far from its middle); towards
 * the tent its closed door of lighter upright slats with a handle, one
 * window, and wooden steps up to the door.
 *
 * @returns its parts
 */
function siteTrailer(): BoxPart[] {
  const { gap, l, w, h, arch, lift, wheel, door, window, board, steps, arcSteps, roof, trim } = OUTSIDE.siteTrailer;
  const x = TENT.side - gap - w / 2;
  const z = TENT.end - (OPEN_FIELDS[0] + 1 / 2) * TENT.binder.step;
  const bottom = GROUND + lift;
  const side = x + w / 2;
  const name = (part: string): string => `outside-site-trailer-${part}`;
  // the body seen from its end: square below, an arched roof on top
  const outline = [
    { x: -w / 2, y: 0 },
    { x: w / 2, y: 0 },
    ...Array.from({ length: arcSteps + 1 }, (_, i) => {
      const t = i / arcSteps;
      return { x: w / 2 - t * w, y: h + arch * Math.sin(Math.PI * t) };
    }),
  ];
  /**
   * Upright boards side by side along a stretch, a gap between two.
   *
   * @param length - how long the stretch is
   * @param make - makes the board whose middle is `at` along the stretch (from its middle), `wide`
   * @returns the boards
   */
  const upright = (length: number, make: (at: number, wide: number, i: number) => BoxPart): BoxPart[] => {
    const count = Math.round(length / (board.w + board.gap));
    const pitch = length / count;
    return Array.from({ length: count }, (_, i) => make(-length / 2 + (i + 1 / 2) * pitch, pitch - board.gap, i));
  };
  const wallY = bottom + h / 2;
  // the door's slats, and its handle at its edge towards the trailer's middle
  const slatW = (door.w - (door.slats - 1) * door.gap) / door.slats;
  const doorZ = z + door.at;
  const handleZ = doorZ - door.w / 2 + door.handle.in;
  // the steps: from the door's sill down to the ground, away from the trailer
  const rise = lift / (steps.count + 1);
  const treadX = (i: number): number => side + ((steps.count - i - 1 / 2) * steps.run) / steps.count;
  return [
    {
      kind: "section",
      name: name("body"),
      material: "wagonBrown",
      thickness: l,
      outline,
      position: { x, y: bottom, z },
    },
    // its grey metal roof, and the trim across both ends under the arch
    archedRoof(name("roof"), "crateGrey", { x, y: bottom, z }, { w, h, arch, l, arcSteps }, roof),
    ...[-1, 1].map((end) =>
      block(
        name(`trim-${end < 0 ? "far" : "near"}`),
        "crateGrey",
        { x, y: bottom + h - trim.h / 2, z: z + end * (l / 2 + board.t + trim.t / 2) },
        { w, h: trim.h, d: trim.t },
      ),
    ),
    // the boards on the side towards the tent (but where the door is) and on both ends
    ...upright(l, (at, wide, i) => ({
      ...block(
        name(`board-side-${i + 1}`),
        "wagonBrown",
        { x: side + board.t / 2, y: wallY, z: z + at },
        { w: board.t, h, d: wide },
      ),
      grain: "y",
    })).filter((p) => Math.abs(p.position.z - doorZ) > door.w / 2 + board.w / 2),
    ...[-1, 1].flatMap((end) =>
      upright(w, (at, wide, i) => ({
        ...block(
          name(`board-end-${end < 0 ? "far" : "near"}-${i + 1}`),
          "wagonBrown",
          { x: x + at, y: wallY, z: z + end * (l / 2 + board.t / 2) },
          { w: wide, h, d: board.t },
        ),
        grain: "y",
      })),
    ),
    // one axle under the door, the other as far from the trailer's middle
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz, k): BoxPart => ({
        kind: "cylinder",
        name: name(`wheel-${(sx < 0 ? 0 : 2) + k + 1}`),
        material: "black",
        axis: "x",
        radius: wheel.r,
        length: wheel.w,
        position: { x: x + sx * (w / 2 - wheel.w / 2), y: GROUND + wheel.r, z: z + sz * door.at },
      })),
    ),
    // the door, closed: lighter upright slats
    ...Array.from({ length: door.slats }, (_, i): BoxPart => ({
      ...block(
        name(`door-slat-${i + 1}`),
        "tableWood",
        { x: side + door.t / 2, y: bottom + door.h / 2, z: doorZ - door.w / 2 + slatW / 2 + i * (slatW + door.gap) },
        { w: door.t, h: door.h, d: slatW },
      ),
      grain: "y",
    })),
    {
      kind: "cylinder",
      name: name("door-handle"),
      material: "metal",
      axis: "z",
      radius: door.handle.r,
      length: door.handle.l,
      position: { x: side + door.t + door.handle.out, y: bottom + door.handle.up, z: handleZ + door.handle.l / 2 },
    },
    post(
      name("door-handle-neck"),
      "metal",
      { x: side + door.t + door.handle.out / 2, z: handleZ },
      bottom + door.handle.up - door.handle.out / 2,
      bottom + door.handle.up + door.handle.out / 2,
      door.handle.r,
    ),
    block(
      name("window-1"),
      "tentWindow",
      { x: side + board.t + window.t / 2, y: bottom + window.up, z: z + window.at },
      { w: window.t, h: window.h, d: window.w },
    ),
    // the wooden steps up to the door: treads on two slanting stringers
    ...Array.from({ length: steps.count }, (_, i): BoxPart => ({
      ...block(
        name(`step-${i + 1}`),
        "tableWood",
        { x: treadX(i), y: GROUND + (i + 1) * rise - steps.t / 2, z: doorZ },
        { w: steps.d, h: steps.t, d: steps.w },
      ),
      grain: "z",
    })),
    ...[-1, 1].map((s): BoxPart => ({
      kind: "section",
      name: name(`step-stringer-${s < 0 ? "far" : "near"}`),
      material: "tableWood",
      thickness: steps.stringer.t,
      outline: [
        { x: 0, y: lift - steps.stringer.h },
        { x: steps.run, y: 0 },
        { x: steps.run + steps.stringer.h, y: 0 },
        { x: 0, y: lift },
      ],
      position: { x: side, y: GROUND, z: doorZ + s * (steps.w / 2 + steps.stringer.t / 2) },
    })),
  ];
}

/** Parts set up in a frame of their own, placed `at` somewhere and turned there. */
export interface TurnedParts {
  /** The parts. */
  parts: readonly BoxPart[];
  /** Where their frame's origin lies and how it is turned. */
  at: Placement;
}

/**
 * Parts laid out straight with the tent, turned all together round a point.
 *
 * @param parts - the parts, where they would stand straight
 * @param pivot - the point they are turned round
 * @param turn - how far they are turned
 * @param to - where that point comes to lie (where it is when left out)
 * @returns the turned parts
 */
function turnedRound(parts: readonly BoxPart[], pivot: FloorSpot, turn: number, to = pivot): TurnedParts {
  return {
    parts,
    at: {
      x: to.x - pivot.x * Math.cos(turn) - pivot.z * Math.sin(turn),
      y: 0,
      z: to.z + pivot.x * Math.sin(turn) - pivot.z * Math.cos(turn),
      turn,
    },
  };
}

/**
 * Where the kerb of the street's other side is.
 *
 * @param x - where across the tent
 * @returns how far along the tent
 */
function farKerbAt(x: number): number {
  return streetAt(x) + OUTSIDE.street.w;
}

/**
 * The pavement's edge towards the tent: narrow beside the street on the
 * bridge, widening past the crossing to run on behind the green verge,
 * straight past the car park.
 *
 * @param x - where across the tent
 * @returns how far along the tent
 */
function walkInnerAt(x: number): number {
  const { street, bridge } = OUTSIDE;
  const share = Math.min(Math.max((x - bridge.to) / (bridge.opens - bridge.to), 0), 1);
  const off = bridge.walk + share * (street.verge + street.walk - bridge.walk);
  return x < DRIVEWAY.from + OUTSIDE.bays.gap ? streetAt(x) - off : lineAt(PARK_WALK.inner, x);
}

/**
 * A line moved along the tent by so much.
 *
 * @param line - the line: how far along the tent it runs at each place across
 * @param by - how much further
 * @returns the moved line
 */
function shifted(line: (x: number) => number, by: number): (x: number) => number {
  return (x) => line(x) + by;
}

/**
 * A flat piece of ground of any outline, in the scene's own place.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param outline - its corners
 * @param from - its underside
 * @param h - how thick it is
 * @returns the part
 */
function plot(name: string, material: BoxMaterial, outline: readonly FloorSpot[], from: number, h: number): BoxPart {
  return {
    kind: "flat",
    name,
    material,
    thickness: h,
    outline: [...outline],
    position: { x: 0, y: from + h / 2, z: 0 },
  };
}

/**
 * Where a place in a turned frame lies.
 *
 * @param at - where that frame's origin lies and how it is turned
 * @param x - the place in it (across)
 * @param z - the place in it (along)
 * @returns the place in the scene
 */
function placeIn(at: Placement, x: number, z: number): FloorSpot {
  const turn = at.turn ?? 0;
  return {
    x: at.x + x * Math.cos(turn) + z * Math.sin(turn),
    z: at.z - x * Math.sin(turn) + z * Math.cos(turn),
  };
}

/** Where the driveway and the car park are (x across: from the tent's right wall on). */
const DRIVEWAY = (() => {
  const from = TENT.side + TENT.w;
  return { from, park: from + OUTSIDE.driveway.w };
})();

/**
 * The slope up to the higher ground beside the car park (see
 * `OUTSIDE.embankment`): where across the tent its `foot` and its upper `edge`
 * are, and how high (`h`) it comes.
 */
const SLOPE = (() => {
  const { carPark, embankment } = OUTSIDE;
  const foot = DRIVEWAY.park + carPark.w + embankment.gap;
  const steep = Math.tan((embankment.slope * Math.PI) / HALF_TURN);
  return { foot, edge: foot + embankment.h / steep, h: embankment.h };
})();

/**
 * The ground round the tent as seen from above (see `OUTSIDE.grass`): the
 * map's rectangle. What runs on past it aslant (the stream, the football
 * pitch along it) is cut off at its edges when drawn.
 */
export const FESTIVAL_GROUND: { min: { x: number; z: number }; max: { x: number; z: number } } = (() => {
  const { grass, carPark, embankment } = OUTSIDE;
  const w = TENT.w + 2 * grass.margin + 2 * (DRIVEWAY.park + carPark.w + embankment.gap - TENT.side - TENT.w);
  const d = TENT.d + 2 * grass.margin;
  const middle = { x: TENT_MIDDLE.x, z: TENT_MIDDLE.z + grass.shift };
  return {
    min: { x: middle.x - w / 2, z: middle.z - d / 2 },
    max: { x: middle.x + w / 2, z: middle.z + d / 2 + grass.beyond },
  };
})();

/** How high over the floor the view's middle may be moved: over the tent's roof and the trees. */
const PAN_HEIGHT = 1200;

/** Where the view's middle may be moved with the festival tent shown: all over the map, in the tent and outside. */
export const FESTIVAL_PAN: { min: Vec3; max: Vec3 } = {
  min: { ...FESTIVAL_GROUND.min, y: FESTIVAL_FLOOR },
  max: { ...FESTIVAL_GROUND.max, y: FESTIVAL_FLOOR + PAN_HEIGHT },
};

/**
 * Holds a camera position on the map: within its edges, over the ground (also
 * over the higher ground up the embankment) and out of the dish trailer. It
 * may go in and out of the tent as it likes.
 *
 * @param p - where the camera would be
 * @returns where it may be
 */
export function holdCameraOnMap(p: Vec3): Vec3 {
  const { embankment } = OUTSIDE;
  const { min, max } = FESTIVAL_GROUND;
  const clamp = (v: number, low: number, high: number): number => Math.min(Math.max(v, low), high);
  const x = clamp(p.x, min.x + CAMERA_CLEARANCE, max.x - CAMERA_CLEARANCE);
  const z = clamp(p.z, min.z + CAMERA_CLEARANCE, max.z - CAMERA_CLEARANCE);
  // how high the ground is there beside the car park and before the home (that ends before the pavement)
  const up = z < embankment.near + CAMERA_CLEARANCE ? homeRiseAt(x, z, SLOPE) : 0;
  const low = FESTIVAL_FLOOR + CAMERA_CLEARANCE + up;
  return outOfTrailer({ x, y: clamp(p.y, low, FESTIVAL_FLOOR + FESTIVAL_CAMERA_REACH), z });
}

/**
 * Where the fair stands on the car park (see `OUTSIDE.fair`, as in the aerial
 * photos), and the height of its ground: the carousel's axis and the ring
 * round it, the middle of the railway, of the "Western Saloon"'s front and of
 * the snack bar, the ends of the yellow ramps over the cables.
 */
export const FESTIVAL_FAIR_SPOTS = (() => {
  const { fair, bays, carPark, gravel } = OUTSIDE;
  const stageEnd = TENT.end - TENT.d;
  const block0 = DRIVEWAY.from + bays.gap;
  const [long, short] = bays.blocks;
  const spot = (from: number, z: number): FloorSpot => ({ x: block0 + from, z: stageEnd + z });
  // (the first one straight across the street beside the tent)
  const rampZ = TENT.end - fair.ramps.in;
  const ramps: [FloorSpot, FloorSpot][] = [
    [
      { x: DRIVEWAY.from + gravel.out, z: rampZ },
      { x: block0, z: rampZ },
    ],
    [spot(fair.ramps.off, short.from), spot(fair.ramps.off, long.to)],
  ];
  return {
    ground: GROUND + carPark.h,
    carousel: { x: DRIVEWAY.park - fair.carousel.before, z: stageEnd + fair.carousel.z, r: fair.carousel.r },
    railway: spot(fair.railway.in, fair.railway.z),
    saloon: spot(fair.saloon.in, fair.saloon.z),
    snack: spot(fair.snack.in, fair.snack.z),
    ramps,
  };
})();

/**
 * What makes a tree's crown look grown: darker lobes round its middle, `out`
 * from it, `r` wide and `h` high (shares of the crown's radius and height),
 * each `turn` further round and `up` as far.
 */
const LOBES = { turn: 2.1, out: 0.5, r: 0.62, h: 0.58, up: [{ at: 0.06 }, { at: 0.22 }, { at: 0.4 }] };

/**
 * A tree outside: its trunk and its leafy crown (shaped as
 * `OUTSIDE.river.trees.shape`) with darker lobes round it.
 *
 * @param name - the start of its parts' names
 * @param at - where it stands
 * @param trunk - its trunk
 * @param trunk.r - how thick (its radius)
 * @param trunk.h - how high, up to the crown
 * @param crown - its crown
 * @param crown.r - its radius where it is widest
 * @param crown.h - how high it is
 * @returns its parts
 */
export function outsideTree(
  name: string,
  at: FloorSpot,
  trunk: { r: number; h: number },
  crown: { r: number; h: number },
): BoxPart[] {
  const { shape } = OUTSIDE.river.trees;
  return [
    {
      kind: "cylinder",
      name: `${name}-trunk`,
      material: "barkBrown",
      axis: "y",
      radius: trunk.r,
      length: trunk.h,
      position: { x: at.x, y: GROUND + trunk.h / 2, z: at.z },
    },
    {
      kind: "lathe",
      name: `${name}-crown`,
      material: "lindenLeaves",
      axis: "y",
      profile: shape.map((p) => ({ r: p.r * crown.r, along: p.at * crown.h })),
      position: { x: at.x, y: GROUND + trunk.h, z: at.z },
    },
    ...LOBES.up.map((up, i): BoxPart => {
      // (no two trees alike: where a tree stands turns its lobes)
      const angle = at.x + at.z + i * LOBES.turn;
      return {
        kind: "lathe",
        name: `${name}-lobe-${i + 1}`,
        material: "leavesDark",
        axis: "y",
        profile: shape.map((p) => ({ r: p.r * crown.r * LOBES.r, along: p.at * crown.h * LOBES.h })),
        position: {
          x: at.x + Math.cos(angle) * crown.r * LOBES.out,
          y: GROUND + trunk.h + up.at * crown.h,
          z: at.z + Math.sin(angle) * crown.r * LOBES.out,
        },
      };
    }),
  ];
}

/**
 * The bigger tree between the stream and the tent by the stage's end (see
 * `OUTSIDE.round`, as marked on the map), beside it the half circle of the
 * bench without a back and the hedge behind the bench, in line with the
 * stream, their open side towards the tree.
 *
 * @returns their parts
 */
function roundBench(): BoxPart[] {
  const { left, past, tree, bench, hedge, steps } = OUTSIDE.round;
  const at = { x: TENT.side - left, z: TENT.end - TENT.d + past };
  // turned like the football pitch, the half circle between the tree and the pitch
  const { turn } = OUTSIDE.pitch;
  const middle = { x: TENT.side - bench.left, z: TENT.end - TENT.d + bench.past };
  const turned = (r: number, angle: number): { x: number; z: number } => ({
    x: r * (Math.cos(angle) * Math.cos(turn) + Math.sin(angle) * Math.sin(turn)),
    z: r * (-Math.cos(angle) * Math.sin(turn) + Math.sin(angle) * Math.cos(turn)),
  });
  /**
   * Half a ring round that middle, on the side away from the tree.
   *
   * @param name - its name
   * @param material - what it is made of
   * @param r - its inner and its outer radius
   * @param r.inner - the inner one
   * @param r.outer - the outer one
   * @param y - its underside and its top
   * @param y.from - the underside
   * @param y.to - the top
   * @returns the part
   */
  const halfRing = (
    name: string,
    material: BoxMaterial,
    r: { inner: number; outer: number },
    y: { from: number; to: number },
  ): BoxPart => {
    const arc = Array.from({ length: steps + 1 }, (_, i) => Math.PI + (i / steps) * Math.PI);
    return {
      kind: "flat",
      name,
      material,
      thickness: y.to - y.from,
      outline: [...arc.map((angle) => turned(r.outer, angle)), ...arc.reverse().map((angle) => turned(r.inner, angle))],
      position: { x: middle.x, y: (y.from + y.to) / 2, z: middle.z },
    };
  };
  const seat = GROUND + bench.base.h;
  return [
    ...outsideTree("outside-round-tree", at, tree.trunk, tree.crown),
    halfRing(
      "outside-round-bench-base",
      "concrete",
      { inner: bench.r - bench.w / 2 + bench.base.in, outer: bench.r + bench.w / 2 - bench.base.in },
      { from: GROUND, to: seat },
    ),
    halfRing(
      "outside-round-bench-seat",
      "beechWood",
      { inner: bench.r - bench.w / 2, outer: bench.r + bench.w / 2 },
      { from: seat, to: seat + bench.seat },
    ),
    halfRing(
      "outside-round-hedge",
      "hedge",
      { inner: hedge.r - hedge.w / 2, outer: hedge.r + hedge.w / 2 },
      { from: GROUND, to: GROUND + hedge.h },
    ),
  ];
}

/**
 * Where the stream runs (see `OUTSIDE.river`): its two reaches, above and
 * below the bend under the bridge (each: where its frame lies, from where to
 * where it runs in it), its middle across the tent somewhere along it
 * (`middleAt`), and where a place in the upper reach's frame lies (`world`).
 */
const STREAM = (() => {
  const { near, far, bend, further, past, top } = OUTSIDE.river;
  const { min, max } = FESTIVAL_GROUND;
  const turn = Math.atan((far - near) / TENT.d);
  const at = { x: TENT.side - (near + far) / 2, z: TENT_MIDDLE.z };
  const middleAt = (z: number): number => {
    const above = Math.min(z, bend.z) - at.z;
    const below = Math.min(Math.max(z, bend.z), further.z) - bend.z;
    const beyond = Math.max(z, further.z) - further.z;
    return at.x + above * Math.tan(turn) + below * Math.tan(bend.turn) + beyond * Math.tan(further.turn);
  };
  return {
    middleAt,
    // half the trench's width, measured across the tent
    half: top / 2 / Math.cos(turn),
    above: {
      at: { ...at, y: 0, turn },
      from: (min.z - at.z) / Math.cos(turn) - past,
      to: (bend.z - at.z) / Math.cos(turn) + bend.over,
    },
    below: {
      at: { x: middleAt(bend.z), y: 0, z: bend.z, turn: bend.turn },
      from: -bend.over,
      to: (further.z - bend.z) / Math.cos(bend.turn) + bend.over,
    },
    further: {
      at: { x: middleAt(further.z), y: 0, z: further.z, turn: further.turn },
      from: -bend.over,
      to: (max.z - further.z) / Math.cos(further.turn) + past,
    },
    world: (x: number, z: number): FloorSpot => ({
      x: at.x + x * Math.cos(turn) + z * Math.sin(turn),
      z: at.z - x * Math.sin(turn) + z * Math.cos(turn),
    }),
  };
})();

/**
 * One straight reach of the stream: its two banks, its bed and its water,
 * along z round its frame's origin.
 *
 * @param name - the start of its parts' names
 * @param from - where it begins
 * @param to - where it ends
 * @returns its parts
 */
function reach(name: string, from: number, to: number): BoxPart[] {
  const { top, bed, depth, water, under } = OUTSIDE.river;
  const floor = GROUND - depth;
  const l = to - from;
  const z = (from + to) / 2;
  return [
    ...[-1, 1].map((way): BoxPart => ({
      kind: "section",
      name: `${name}-bank-${way < 0 ? "left" : "right"}`,
      material: "grass",
      thickness: l,
      outline: [
        { x: (way * top) / 2, y: GROUND },
        { x: (way * bed) / 2, y: floor },
        { x: (way * bed) / 2, y: floor - under },
        { x: (way * top) / 2, y: floor - under },
      ],
      position: { x: 0, y: 0, z },
    })),
    block(`${name}-bed`, "gravel", { x: 0, y: floor - under / 2, z }, { w: bed, h: under, d: l }),
    block(`${name}-water`, "water", { x: 0, y: floor + water / 2, z }, { w: bed, h: water, d: l }),
  ];
}

/**
 * How far below the ground the stream's bank is.
 *
 * @param inside - how far in from the trench's edge
 * @returns how far down the slope has come there
 */
function bankDepth(inside: number): number {
  const { top, bed, depth } = OUTSIDE.river;
  return (inside * depth) / ((top - bed) / 2);
}

/**
 * The trees on both banks of a reach, those on the one bank between those on
 * the other.
 *
 * @param name - the start of their names
 * @param from - where along the reach the first one stands
 * @param every - how far apart they are
 * @param count - how many on each bank
 * @returns their parts
 */
function bankTrees(name: string, from: number, every: number, count: number): BoxPart[] {
  const { top, trees } = OUTSIDE.river;
  const { fenced } = trees;
  return [-1, 1].flatMap((way) =>
    Array.from({ length: count }, (_, i) => {
      const size = 1 + trees.vary * Math.sin(i + way);
      const z = from + (i + (way + 2) / 2 / 2) * every;
      const down = way > 0 && z > fenced.from && z < fenced.to;
      const tree = outsideTree(
        `${name}-${way < 0 ? "left" : "right"}-${i + 1}`,
        { x: way * (top / 2 + (down ? -fenced.in : trees.out)), z },
        { r: trees.trunk.r * size, h: trees.trunk.h * size },
        { r: trees.crown.r * size, h: trees.crown.h * size },
      );
      const low = down ? bankDepth(fenced.in) : 0;
      return tree.map((p): BoxPart => ({ ...p, position: { ...p.position, y: p.position.y - low } }));
    }).flat(),
  );
}

/**
 * The stream on the left, behind the site trailer (see `OUTSIDE.river`, as in
 * the aerial photos): lower than the ground, between two sloping grass banks,
 * trees on both of them. Its reach above the bridge, aslant to the tent
 * (nearer to it at the kitchen end), the stream along z.
 */
export const FESTIVAL_RIVER: TurnedParts = (() => {
  const { top, depth, under, trees } = OUTSIDE.river;
  const { at, from, to } = STREAM.above;
  return {
    parts: [
      ...reach("outside-river", from, to),
      // its end at the map's edge closed
      block(
        "outside-river-end",
        "grass",
        { x: 0, y: GROUND - (depth + under) / 2, z: from + under / 2 },
        { w: top, h: depth + under, d: under },
      ),
      // (the last trees stand well before the street)
      ...bankTrees(
        "outside-river-tree",
        to - trees.along - 2 * trees.clear - OUTSIDE.bridge.walk - OUTSIDE.street.walk,
        trees.along / trees.count,
        trees.count - 1,
      ),
    ],
    at,
  };
})();

/** The stream's reach under the bridge: it bends under the street. */
export const FESTIVAL_RIVER_BELOW: TurnedParts = {
  parts: reach("outside-river-below", STREAM.below.from, STREAM.below.to),
  at: STREAM.below.at,
};

/** The stream's last reach: behind the street it bends towards the petrol station. */
export const FESTIVAL_RIVER_FURTHER: TurnedParts = {
  parts: reach("outside-river-further", STREAM.further.from, STREAM.further.to),
  at: STREAM.further.at,
};

/**
 * Where the sunken football pitch is (see `OUTSIDE.pitch`), in a frame of its
 * own (round the middle of its goal line towards the tent, x along that): the upper edges of its slopes across (`x0`..`x1`), the
 * upper edge (`top`) and the foot (`foot`) of the slope towards the tent,
 * where the ground's far end crosses it at a place across (`farAt`), and
 * where a place in that frame lies in the scene (`world`).
 */
const PITCH = (() => {
  const { pitch, grass } = OUTSIDE;
  const { turn, top } = pitch;
  const at = { ...pitch.at, y: 0, turn };
  const far = TENT.end - TENT.d - grass.margin + grass.shift;
  return {
    at,
    x0: pitch.from,
    x1: pitch.from + pitch.w,
    top,
    foot: top - pitch.run,
    farAt: (x: number): number => (far - at.z + x * Math.sin(turn)) / Math.cos(turn),
    world: (x: number, z: number): { x: number; z: number } => ({
      x: at.x + x * Math.cos(turn) + z * Math.sin(turn),
      z: at.z - x * Math.sin(turn) + z * Math.cos(turn),
    }),
  };
})();

/**
 * What the fences outside are set up by (see `festival-fences`): the ground's
 * height, the tent's left wall and its stage's end, the way in from the
 * street, and the football pitch: where the slope down to it begins, and where
 * a place in its aslant frame lies.
 */
export const FESTIVAL_FENCE_SPOTS = (() => {
  const { bays, gravel } = OUTSIDE;
  return {
    ground: GROUND,
    wall: TENT.side,
    stageEnd: TENT.end - TENT.d,
    way: { from: DRIVEWAY.from + gravel.out, to: DRIVEWAY.from + bays.gap },
    pitch: { top: PITCH.top, turn: OUTSIDE.pitch.turn, world: PITCH.world },
  };
})();

/**
 * What the greenery and the forecourt are set up by (see `festival-grounds`):
 * the ground's height and the paving's, the tent's right wall and its first
 * entrance there, the way in from the street, the slope up to the higher
 * ground (from its foot to its upper edge, how high, where it ends before the
 * pavement), and the stream: half its trench, where a place in the frame of its
 * reach above the bridge lies, and how far down its bank is so far in.
 */
export const FESTIVAL_GROUNDS_SPOTS = (() => {
  const { bays, carPark, embankment, kerb, river, gravel } = OUTSIDE;
  return {
    ground: GROUND,
    paved: GROUND + carPark.h + kerb.over,
    wall: DRIVEWAY.from,
    entrance: { z: TENT.end - (OPEN_FIELDS[0] + 1 / 2) * TENT.binder.step, w: TENT.binder.step },
    way: { from: DRIVEWAY.from + gravel.out, to: DRIVEWAY.from + bays.gap },
    bank: { ...SLOPE, near: embankment.near - embankment.end },
    stream: { half: river.top / 2, world: STREAM.world, depth: bankDepth },
  };
})();

/**
 * The sunken football pitch beyond the toilet trailer (see `OUTSIDE.pitch`
 * and {@link PITCH}; the grass round it is cut out for it): its parts in its
 * own frame. Its grass floor, the slopes down to it on three sides (it runs on
 * past the ground's far end, cut off aslant there), the goal with its back to
 * the tent and a second one at its side along the stream. (No lines: none are
 * to be seen in the photos.)
 */
export const FESTIVAL_PITCH: { parts: readonly BoxPart[]; at: Placement } = (() => {
  const { depth, run, slab, goal, second } = OUTSIDE.pitch;
  const { x0, x1, top, foot, farAt } = PITCH;
  const name = (part: string): string => `outside-pitch-${part}`;
  const floor = GROUND - depth;
  const middle = (x0 + x1) / 2;
  // the slope towards the tent: a slab tilted down from the meadow's edge to the pitch
  const slope = Math.atan(depth / run);
  const slopeL = Math.hypot(depth, run);
  // the side slopes run on to where the ground ends at their far corner (aslant: a little past it at the other)
  const sides = [
    { which: "left", x: x0, way: 1, far: farAt(x0) },
    { which: "right", x: x1, way: -1, far: farAt(x1 - run) },
  ];
  /**
   * A goal: posts and crossbar, stays back and down, a bar along the ground.
   *
   * @param part - the start of its parts' names
   * @param place - where a place in its own frame (across its mouth, out behind it) lies
   * @returns its parts
   */
  const goalAt = (part: string, place: (across: number, out: number) => FloorSpot): BoxPart[] => {
    const tube = (which: string, points: [number, number, number][]): BoxPart => ({
      kind: "tube",
      name: name(`${part}-${which}`),
      material: "sumupWhite",
      radius: goal.r,
      points: points.map(([across, up, out]) => ({ ...place(across, out), y: floor + up })),
      position: ORIGIN,
    });
    const half = goal.w / 2;
    return [
      ...[-half, half].flatMap((x, k) => [
        tube(`post-${k + 1}`, [
          [x, 0, 0],
          [x, goal.h, 0],
        ]),
        tube(`stay-${k + 1}`, [
          [x, goal.h, 0],
          [x, goal.h, goal.top],
          [x, goal.r, goal.back],
        ]),
      ]),
      tube("crossbar", [
        [-half, goal.h, 0],
        [half, goal.h, 0],
      ]),
      tube("ground-bar", [
        [-half, goal.r, goal.back],
        [half, goal.r, goal.back],
      ]),
    ];
  };
  return {
    at: PITCH.at,
    parts: [
      // the pitch's grass, cut off aslant where the ground ends
      {
        kind: "flat",
        name: name("floor"),
        material: "grass",
        thickness: OUTSIDE.grass.h,
        outline: [
          { x: x0 + run, z: farAt(x0 + run) },
          { x: x1 - run, z: farAt(x1 - run) },
          { x: x1 - run, z: foot },
          { x: x0 + run, z: foot },
        ],
        position: { x: 0, y: floor - OUTSIDE.grass.h / 2, z: 0 },
      },
      {
        name: name("slope-near"),
        material: "grass",
        size: { w: x1 - x0, h: slab, d: slopeL },
        position: {
          x: middle,
          y: GROUND - depth / 2 - (Math.cos(slope) * slab) / 2,
          z: (top + foot) / 2 + (Math.sin(slope) * slab) / 2,
        },
        tilt: -slope,
      },
      // the slopes at the sides: solid wedges, on through the corners under the slope towards the tent
      ...sides.map((side): BoxPart => ({
        kind: "section",
        name: name(`slope-${side.which}`),
        material: "grass",
        thickness: top - side.far,
        outline:
          side.way > 0
            ? [
                { x: 0, y: -depth },
                { x: run, y: -depth },
                { x: 0, y: 0 },
              ]
            : [
                { x: -run, y: -depth },
                { x: 0, y: -depth },
                { x: 0, y: 0 },
              ],
        position: { x: side.x, y: GROUND, z: (top + side.far) / 2 },
      })),
      ...goalAt("goal", (across, out) => ({ x: across, z: out })),
      ...goalAt("second-goal", (across, out) => ({ x: second.x - out, z: second.z + across })),
    ],
  };
})();

/**
 * The bridge carrying the street over the stream (see `OUTSIDE.bridge`): its
 * concrete deck under the tarmac and the pavements, and the two railings where
 * the photos show them, aslant like the street.
 *
 * @returns its parts
 */
function streetBridge(): BoxPart[] {
  const { street, bridge, carPark } = OUTSIDE;
  const { railing, rails } = bridge;
  // (both stand on the pavements' paving)
  const top = GROUND + carPark.h;
  return [
    ribbon(
      "outside-bridge-deck",
      "concrete",
      [bridge.from, bridge.to],
      [walkInnerAt, shifted(farKerbAt, street.walk)],
      GROUND - bridge.deck,
      bridge.deck,
    ),
    ...rails.flatMap(({ from, to }, k): BoxPart[] => {
      const name = `outside-bridge-railing-${k + 1}`;
      const l = Math.hypot(to.x - from.x, to.z - from.z);
      const at = (share: number): FloorSpot => ({
        x: from.x + (to.x - from.x) * share,
        z: from.z + (to.z - from.z) * share,
      });
      const rail = (which: string, up: number): BoxPart =>
        bar(`${name}-${which}`, "railingBlue", { ...from, y: top + up }, { ...to, y: top + up }, railing.r);
      const fields = Math.ceil(l / railing.every);
      const bars = Math.ceil(l / railing.bars.every);
      return [
        rail("top", railing.h),
        rail("low", railing.low),
        ...Array.from({ length: fields + 1 }, (_, i) =>
          block(
            `${name}-post-${i + 1}`,
            "railingBlue",
            { ...at(i / fields), y: top + railing.h / 2 },
            { w: railing.post, h: railing.h, d: railing.post },
          ),
        ),
        // the upright bars between the two rails
        ...Array.from({ length: bars - 1 }, (_, i): BoxPart => ({
          kind: "cylinder",
          name: `${name}-bar-${i + 1}`,
          material: "railingBlue",
          axis: "y",
          radius: railing.bars.r,
          length: railing.h - railing.low,
          position: { ...at((i + 1) / bars), y: top + (railing.low + railing.h) / 2 },
        })),
      ];
    }),
  ];
}

/** Where the corner of the fire station's annex towards the stream stands, at its front: it is turned round it. */
const FIRE_CORNER: FloorSpot = (() => {
  const { side, path, yard } = OUTSIDE.fireStation;
  const x = side - path.w;
  return { x, z: farKerbAt(x) + yard };
})();

/**
 * The fire station beyond the bridge (see `OUTSIDE.fireStation`, as in the
 * photos), straight along the tent (see {@link FESTIVAL_FIRE_STATION} for how
 * it is turned): its flat-roofed block, the red glazed gates of its vehicle hall
 * towards the street, the concrete fascia over them, the upper floor's
 * windows and "FEUERWEHR" on its wall, the tarmac yard before the gates up
 * to the pavement; at its side towards the stream a small low annex with a
 * window, flush with the gates, a red and white bollard before its corner,
 * and beyond the annex a paved footpath from the pavement back past the
 * building.
 *
 * @returns its parts
 */
function fireHouse(): BoxPart[] {
  const { w, d, hall, gates, fascia, upper, windows, sign, parapet, wing } = OUTSIDE.fireStation;
  const { bollard } = OUTSIDE.fireStation;
  const name = (part: string): string => `outside-fire-station-${part}`;
  // its front towards the street; from the stream: the small annex, then the block
  const front = FIRE_CORNER.z;
  const back = front + d;
  const wingX = FIRE_CORNER.x - wing.w / 2;
  const stripeH = bollard.h / bollard.stripes;
  const right = wingX - wing.w / 2;
  const x = right - w / 2;
  const top = GROUND + hall.h + fascia.h + upper.h;
  const upperFloor = GROUND + hall.h + fascia.h;
  const pillar = (w - gates.count * gates.w) / (gates.count + 1);
  const gateX = (i: number): number => right - w + pillar + gates.w / 2 + i * (gates.w + pillar);
  const leaf = gates.w / gates.leaves;
  const paneH = (gates.h - gates.foot - gates.frame) / gates.rows;
  const light = windows.w / windows.columns;
  const windowY = upperFloor + windows.up + windows.h / 2;
  return [
    block(name("body"), "plaster", { x, y: (GROUND + top) / 2, z: (front + back) / 2 }, { w, h: top - GROUND, d }),
    block(
      name("parapet"),
      "concrete",
      { x, y: top + parapet.h / 2, z: (front + back) / 2 },
      { w: w + 2 * parapet.out, h: parapet.h, d: d + 2 * parapet.out },
    ),
    block(
      name("fascia"),
      "concrete",
      { x, y: GROUND + hall.h + fascia.h / 2, z: front - fascia.out / 2 },
      { w: w + 2 * parapet.out, h: fascia.h, d: fascia.out },
    ),
    // the small low annex at the side towards the stream, flush with the gates: a window in its front
    block(
      name("wing"),
      "plaster",
      { x: wingX, y: GROUND + wing.h / 2, z: front + wing.d / 2 },
      { w: wing.w, h: wing.h, d: wing.d },
    ),
    block(
      name("wing-parapet"),
      "concrete",
      { x: wingX, y: GROUND + wing.h + parapet.h / 2, z: front + wing.d / 2 },
      { w: wing.w + 2 * parapet.out, h: parapet.h, d: wing.d + 2 * parapet.out },
    ),
    block(
      name("wing-window"),
      "tentWindow",
      { x: wingX, y: GROUND + wing.window.up + wing.window.h / 2, z: front - wing.window.t / 2 },
      { w: wing.window.w, h: wing.window.h, d: wing.window.t },
    ),
    // a red and white bollard before the annex's corner towards the gates
    ...Array.from({ length: bollard.stripes }, (_, k) =>
      post(
        name(`bollard-${k + 1}`),
        k % 2 === 0 ? "tagRed" : "sumupWhite",
        { x: wingX - wing.w / 2, z: front - bollard.before },
        GROUND + k * stripeH,
        GROUND + (k + 1) * stripeH,
        bollard.r,
      ),
    ),
    // the gates: red, each leaf's panes one over the other above its closed foot
    ...Array.from({ length: gates.count }, (_, i): BoxPart[] => [
      block(
        name(`gate-${i + 1}`),
        "tagRed",
        { x: gateX(i), y: GROUND + gates.h / 2, z: front - gates.t / 2 },
        { w: gates.w, h: gates.h, d: gates.t },
      ),
      ...Array.from({ length: gates.leaves * gates.rows }, (_, k): BoxPart => {
        const column = k % gates.leaves;
        const row = Math.floor(k / gates.leaves);
        return block(
          name(`gate-${i + 1}-pane-${k + 1}`),
          "tentWindow",
          {
            x: gateX(i) - gates.w / 2 + (column + 1 / 2) * leaf,
            y: GROUND + gates.foot + (row + 1 / 2) * paneH,
            z: front - gates.t - gates.pane / 2,
          },
          { w: leaf - gates.frame, h: paneH - gates.frame, d: gates.pane },
        );
      }),
    ]).flat(),
    // over each gate a group of windows: white, each pane with a top light over it
    ...Array.from({ length: gates.count }, (_, i): BoxPart[] => [
      block(
        name(`window-${i + 1}`),
        "sumupWhite",
        { x: gateX(i), y: windowY, z: front - windows.t / 2 },
        { w: windows.w, h: windows.h, d: windows.t },
      ),
      ...Array.from({ length: windows.columns }, (_, k): BoxPart[] => {
        const paneX = gateX(i) - windows.w / 2 + (k + 1 / 2) * light;
        const z = front - windows.t - windows.pane / 2;
        const lower = windows.h - windows.top;
        return [
          block(
            name(`window-${i + 1}-pane-${k + 1}`),
            "tentWindow",
            { x: paneX, y: windowY - windows.h / 2 + lower / 2, z },
            { w: light - windows.frame, h: lower - windows.frame, d: windows.pane },
          ),
          block(
            name(`window-${i + 1}-top-${k + 1}`),
            "tentWindow",
            { x: paneX, y: windowY + windows.h / 2 - windows.top / 2, z },
            { w: light - windows.frame, h: windows.top - windows.frame, d: windows.pane },
          ),
        ];
      }).flat(),
    ]).flat(),
    block(
      name("sign"),
      "signFireStation",
      { x, y: upperFloor + sign.up + sign.h / 2, z: front - sign.t / 2 },
      { w: sign.w, h: sign.h, d: sign.t },
    ),
  ];
}

/** The fire station (see {@link fireHouse}), turned to the street as in the photos. */
export const FESTIVAL_FIRE_STATION: TurnedParts = turnedRound(fireHouse(), FIRE_CORNER, OUTSIDE.fireStation.turn);

/**
 * The fire station's ground: the tarmac yard from the gates to the pavement,
 * and the footpath beyond the annex from the pavement back to the ground's
 * edge.
 *
 * @returns their parts
 */
function fireGround(): BoxPart[] {
  const { street, carPark } = OUTSIDE;
  const { w, d, wing, path } = OUTSIDE.fireStation;
  const { at } = FESTIVAL_FIRE_STATION;
  const walk = shifted(farKerbAt, street.walk);
  const right = FIRE_CORNER.x - wing.w;
  const front = [right - w, right].map((x) => placeIn(at, x, FIRE_CORNER.z));
  // (the footpath: off the annex, on in its line past the ground's edge)
  const pathEnd = FIRE_CORNER.z + d + 2 * wing.d;
  const sides = [FIRE_CORNER.x, FIRE_CORNER.x + path.w];
  const begins = sides.map((x) => placeIn(at, x, FIRE_CORNER.z));
  return [
    plot(
      "outside-fire-station-yard",
      "asphalt",
      [...front, ...[...front].reverse().map(({ x }) => ({ x, z: walk(x) }))],
      GROUND,
      street.h,
    ),
    plot(
      "outside-fire-station-path",
      "paving",
      [...begins.map(({ x }) => ({ x, z: walk(x) })), ...[...begins].reverse()],
      GROUND,
      carPark.h,
    ),
    plot(
      "outside-fire-station-path-back",
      "paving",
      [...begins, ...[...sides].reverse().map((x) => placeIn(at, x, pathEnd))],
      GROUND,
      carPark.h,
    ),
  ];
}

/**
 * A pump of the petrol station (see `OUTSIDE.petrol.pump`, as in the photo),
 * the same from both sides: the tall hose tower with its dark recess, the
 * nozzles with their coloured tags in it and the hoses hanging from them,
 * beside it the low white cabinet on its dark base, on that the display.
 *
 * @param name - the start of its parts' names
 * @param at - its middle on the island
 * @param base - the island's top
 * @returns its parts
 */
function fuelPump(name: string, at: FloorSpot, base: number): BoxPart[] {
  const { tower, recess, nozzles, hose, cabinet, display } = OUTSIDE.petrol.pump;
  // (the tower beside the column: on the left, seen from the street)
  const towerX = at.x + cabinet.w / 2;
  const cabinetX = at.x - tower.w / 2;
  const cabinetTop = base + cabinet.h;
  const every = recess.w / nozzles.looks.length;
  return [
    block(
      `${name}-tower`,
      "concrete",
      { x: towerX, y: base + tower.h / 2, z: at.z },
      { w: tower.w, h: tower.h, d: tower.d },
    ),
    block(
      `${name}-cabinet-base`,
      "charcoal",
      { x: cabinetX, y: base + cabinet.base / 2, z: at.z },
      { w: cabinet.w, h: cabinet.base, d: cabinet.d },
    ),
    block(
      `${name}-cabinet`,
      "sumupWhite",
      { x: cabinetX, y: (base + cabinet.base + cabinetTop) / 2, z: at.z },
      { w: cabinet.w, h: cabinet.h - cabinet.base, d: cabinet.d },
    ),
    post(
      `${name}-display-post`,
      "stainless",
      { x: cabinetX, z: at.z },
      cabinetTop,
      cabinetTop + display.up,
      display.post,
    ),
    block(
      `${name}-display`,
      "stainless",
      { x: cabinetX, y: cabinetTop + display.up + display.h / 2, z: at.z },
      { w: display.w, h: display.h, d: display.d },
    ),
    // towards both lanes: the recess with the nozzles and their hoses, the display's screen
    ...[-1, 1].flatMap((way, side): BoxPart[] => [
      block(
        `${name}-recess-${side + 1}`,
        "charcoal",
        { x: towerX, y: base + recess.up + recess.h / 2, z: at.z + way * (tower.d / 2 + recess.t / 2) },
        { w: recess.w, h: recess.h, d: recess.t },
      ),
      block(
        `${name}-screen-${side + 1}`,
        "charcoal",
        {
          x: cabinetX,
          y: cabinetTop + display.up + display.h / 2,
          z: at.z + way * (display.d / 2 + display.screen.t / 2),
        },
        { w: display.screen.w, h: display.screen.h, d: display.screen.t },
      ),
      ...nozzles.looks.flatMap(({ look }, k): BoxPart[] => {
        const x = towerX - recess.w / 2 + every * (k + 1 / 2);
        const z = at.z + way * (tower.d / 2 + recess.t + nozzles.d / 2);
        return [
          block(
            `${name}-nozzle-${side + 1}-${k + 1}`,
            "black",
            { x, y: base + nozzles.up + (nozzles.h - nozzles.tag) / 2, z },
            { w: nozzles.w, h: nozzles.h - nozzles.tag, d: nozzles.d },
          ),
          block(
            `${name}-nozzle-tag-${side + 1}-${k + 1}`,
            look as BoxMaterial,
            { x, y: base + nozzles.up + nozzles.h - nozzles.tag / 2, z },
            { w: nozzles.w, h: nozzles.tag, d: nozzles.d },
          ),
          post(`${name}-hose-${side + 1}-${k + 1}`, "rubber", { x, z }, base + hose.to, base + nozzles.up, hose.r),
        ];
      }),
    ]),
  ];
}

/**
 * The petrol station's car wash (see `OUTSIDE.petrol.wash`, as in the
 * photo): the open bay between its two piers under the flat roof, the front
 * clad in white tiles over a grey plinth, the salmon sign and the roundel
 * over the bay; in it the reddish floor with its rails, the gantry with its
 * brushes and the gate at the back; notes and the pay box on the piers, a
 * bin and a bucket before them, and the stack of tyres in the corner at the
 * shop's wall.
 *
 * @param name - the start of its parts' names
 * @param at - the middle of its front
 * @param base - the forecourt's top
 * @param shopFront - the front of the shop's wall beside it (z)
 * @returns its parts
 */
function carWash(name: string, at: FloorSpot, base: number, shopFront: number): BoxPart[] {
  const { w, d, h, gate, sign, tiles, plinth, cap, roundel, floor, rails, gantry, notes, note, payBox, bin } =
    OUTSIDE.petrol.wash;
  const { bucket, tyres } = OUTSIDE.petrol.wash;
  const { post: frame, brush } = gantry;
  const pier = (w - gate.w) / 2;
  const pierX = (side: number): number => at.x + side * (gate.w / 2 + pier / 2);
  const middle = at.z + d / 2;
  const face = at.z - tiles.t;
  const gantryZ = at.z + d * gantry.at;
  const lintel = h - gate.h;
  const disc = (part: string, material: BoxMaterial, radius: number, length: number): BoxPart => ({
    kind: "cylinder",
    name: `${name}-${part}`,
    material,
    axis: "z",
    radius,
    length,
    position: { x: at.x, y: base + gate.h + roundel.up, z: face - length / 2 },
  });
  return [
    // the shell: the two piers through its depth, the roof over the bay, the cap on it
    ...[-1, 1].map((side, k) =>
      block(
        `${name}-shell-side-${k + 1}`,
        "sumupWhite",
        { x: pierX(side), y: base + h / 2, z: middle },
        { w: pier, h, d },
      ),
    ),
    block(
      `${name}-shell-top`,
      "sumupWhite",
      { x: at.x, y: base + gate.h + lintel / 2, z: middle },
      { w: gate.w, h: lintel, d },
    ),
    block(
      `${name}-cap`,
      "concrete",
      { x: at.x, y: base + h + cap.h / 2, z: middle - cap.out / 2 },
      { w: w + 2 * cap.out, h: cap.h, d: d + cap.out },
    ),
    // its front: white tiles on the piers and over the bay, the grey plinth at the piers' feet
    ...[-1, 1].flatMap((side, k) => [
      block(
        `${name}-tiles-pier-${k + 1}`,
        "washTilesPier",
        { x: pierX(side), y: base + gate.h / 2, z: at.z - tiles.t / 2 },
        { w: pier, h: gate.h, d: tiles.t },
      ),
      block(
        `${name}-plinth-${k + 1}`,
        "concrete",
        { x: pierX(side), y: base + plinth.h / 2, z: at.z - plinth.t / 2 },
        { w: pier, h: plinth.h, d: plinth.t },
      ),
    ]),
    block(
      `${name}-tiles-lintel`,
      "washTilesLintel",
      { x: at.x, y: base + gate.h + lintel / 2, z: at.z - tiles.t / 2 },
      { w, h: lintel, d: tiles.t },
    ),
    block(
      `${name}-sign`,
      "signCarWash",
      { x: at.x, y: base + gate.h + sign.over + sign.h / 2, z: face - sign.t / 2 },
      { w: sign.w, h: sign.h, d: sign.t },
    ),
    disc("roundel", "tagRed", roundel.r, roundel.t),
    disc("roundel-middle", "sumupWhite", roundel.in, 2 * roundel.t),
    // in the bay: the reddish floor with its two rails, the grey gate at the back
    block(
      `${name}-floor`,
      "washFloor",
      { x: at.x, y: base + floor.h / 2, z: middle - gate.t / 2 },
      { w: gate.w, h: floor.h, d: d - gate.t },
    ),
    ...[-1, 1].map((side, k) =>
      block(
        `${name}-rail-${k + 1}`,
        "charcoal",
        { x: at.x + (side * rails.apart) / 2, y: base + floor.h + rails.h / 2, z: middle },
        { w: rails.w, h: rails.h, d: d - 2 * rails.in },
      ),
    ),
    block(
      `${name}-gate`,
      "steelSheet",
      { x: at.x, y: base + gate.h / 2, z: at.z + d - gate.t / 2 },
      { w: gate.w, h: gate.h, d: gate.t },
    ),
    // the gantry: a post and a standing brush each side, the beam and the lying brush over the car
    ...[-1, 1].flatMap((side, k) => [
      block(
        `${name}-gantry-post-${k + 1}`,
        "charcoal",
        { x: at.x + side * (gate.w / 2 - frame.in - frame.w / 2), y: base + frame.h / 2, z: gantryZ },
        { w: frame.w, h: frame.h, d: frame.d },
      ),
      post(
        `${name}-brush-${k + 1}`,
        "black",
        { x: at.x + side * (gate.w / 2 - brush.in), z: gantryZ },
        base + brush.up,
        base + brush.up + brush.h,
        brush.r,
      ),
    ]),
    block(
      `${name}-gantry-beam`,
      "charcoal",
      { x: at.x, y: base + frame.h + frame.w / 2, z: gantryZ },
      { w: gate.w - 2 * frame.in, h: frame.w, d: frame.d },
    ),
    {
      kind: "cylinder",
      name: `${name}-brush-top`,
      material: "black",
      axis: "x",
      radius: gantry.top.r,
      length: gate.w - 2 * brush.in,
      position: { x: at.x, y: base + gantry.top.up, z: gantryZ },
    },
    // on the piers: the notes, and the pay box on the shop's side
    ...notes.map((sheet, k) =>
      block(
        `${name}-note-${k + 1}`,
        sheet.look as BoxMaterial,
        { x: pierX(sheet.side), y: base + sheet.up + sheet.h / 2, z: face - note.t / 2 },
        { w: sheet.w, h: sheet.h, d: note.t },
      ),
    ),
    block(
      `${name}-pay-box`,
      "crateGrey",
      { x: pierX(-1), y: base + payBox.up + payBox.h / 2, z: face - payBox.d / 2 },
      { w: payBox.w, h: payBox.h, d: payBox.d },
    ),
    block(
      `${name}-pay-box-screen`,
      "charcoal",
      {
        x: pierX(-1),
        y: base + payBox.up + payBox.screen.up + payBox.screen.h / 2,
        z: face - payBox.d - payBox.screen.t / 2,
      },
      { w: payBox.screen.w, h: payBox.screen.h, d: payBox.screen.t },
    ),
    // before the piers: the black bin at the shop's side, the blue bucket at the other
    block(
      `${name}-bin`,
      "black",
      { x: at.x - gate.w / 2 - bin.w / 2, y: base + bin.h / 2, z: at.z - plinth.t - bin.d / 2 },
      { w: bin.w, h: bin.h, d: bin.d },
    ),
    post(
      `${name}-bucket`,
      "tagBlue",
      { x: at.x + gate.w / 2 + bucket.off + bucket.r, z: at.z - plinth.t - bucket.r },
      base,
      base + bucket.h,
      bucket.r,
    ),
    // in the corner between the wash and the shop's wall: the stack of tyres
    ...Array.from({ length: tyres.count }, (_, k) =>
      post(
        `${name}-tyre-${k + 1}`,
        "rubber",
        { x: at.x - w / 2 - tyres.off - tyres.r, z: shopFront - tyres.off - tyres.r },
        base + k * (tyres.h + tyres.gap),
        base + k * (tyres.h + tyres.gap) + tyres.h,
        tyres.r,
      ),
    ),
  ];
}

/**
 * The petrol station across the street, before the bridge (see
 * `OUTSIDE.petrol`, as in the photos): the flat canopy with its orange and
 * red stripes on two columns over two pump islands in a row, behind it,
 * partly under it, the low shop with a shed at its one end and the car wash
 * at the other, and at the street the price pylon. All but its ground (see
 * {@link petrolGround}), straight along the tent round the canopy's middle
 * (see {@link FESTIVAL_PETROL} for where it stands).
 *
 * @returns its parts
 */
function petrolStation(): BoxPart[] {
  const { canopy, column, island, payPost, shop, shed, wash, pylon } = OUTSIDE.petrol;
  const name = (part: string): string => `outside-petrol-${part}`;
  const top = GROUND + OUTSIDE.street.h;
  const roof = top + canopy.up;
  const islandX = [-1, 1].map((way) => island.x + (way * island.apart) / 2);
  const columnX = islandX.map((x) => x + island.l / 2 - island.in);
  const rimUp = roof + canopy.h / 2;
  const sheetTop = roof + canopy.sheet;
  const inner = { w: canopy.w - 2 * canopy.rim, d: canopy.d - 2 * canopy.rim };
  // a block between two places along the street, from its front back, from a height up
  const piece = (
    part: string,
    material: BoxMaterial,
    along: { from: number; to: number },
    deep: { z: number; d: number },
    tall: { up: number; h: number },
  ): BoxPart =>
    block(
      name(part),
      material,
      { x: (along.from + along.to) / 2, y: top + tall.up + tall.h / 2, z: deep.z + deep.d / 2 },
      { w: along.to - along.from, h: tall.h, d: deep.d },
    );
  // (what is in the shop's front stands just before its wall)
  const front = { z: shop.z - shop.t, d: shop.t };
  return [
    // the canopy: its sheet, the rim round it, the beams over the columns and the purlins on it
    block(
      name("canopy"),
      "sumupWhite",
      { x: 0, y: roof + canopy.sheet / 2, z: 0 },
      { w: canopy.w, h: canopy.sheet, d: canopy.d },
    ),
    ...[-1, 1].flatMap((way, k) => [
      block(
        name(`canopy-rim-${k + 1}`),
        "sumupWhite",
        { x: 0, y: rimUp, z: way * (canopy.d / 2 - canopy.rim / 2) },
        { w: canopy.w, h: canopy.h, d: canopy.rim },
      ),
      block(
        name(`canopy-end-${k + 1}`),
        "sumupWhite",
        { x: way * (canopy.w / 2 - canopy.rim / 2), y: rimUp, z: 0 },
        { w: canopy.rim, h: canopy.h, d: inner.d },
      ),
    ]),
    ...columnX.map((x, k) =>
      block(
        name(`canopy-beam-${k + 1}`),
        "crateGrey",
        { x, y: sheetTop + canopy.beam.h / 2, z: 0 },
        { w: canopy.beam.w, h: canopy.beam.h, d: inner.d },
      ),
    ),
    ...canopy.purlins.map(({ z }, k) =>
      block(
        name(`canopy-purlin-${k + 1}`),
        "denimGrey",
        { x: 0, y: sheetTop + canopy.purlin / 2, z },
        { w: inner.w, h: canopy.purlin, d: canopy.beam.w },
      ),
    ),
    ...canopy.stripes.map((stripe, k) =>
      block(
        name(`canopy-stripe-${k + 1}`),
        stripe.look,
        { x: 0, y: roof + stripe.up + stripe.h / 2, z: 0 },
        { w: canopy.w + 2 * stripe.out, h: stripe.h, d: canopy.d + 2 * stripe.out },
      ),
    ),
    // (before the stripes, on the left seen from the street)
    block(
      name("canopy-sign"),
      "signStation",
      { x: canopy.sign.x, y: rimUp, z: -canopy.d / 2 - canopy.sign.t / 2 - canopy.stripes[0].out / 2 },
      { w: canopy.sign.w, h: canopy.sign.h, d: canopy.sign.t },
    ),
    ...islandX.flatMap((x, i): BoxPart[] => [
      block(
        name(`island-${i + 1}`),
        "concrete",
        { x, y: top + island.h / 2, z: island.z },
        { w: island.l, h: island.h, d: island.w },
      ),
      block(
        name(`column-${i + 1}`),
        "sumupWhite",
        { x: columnX[i], y: (top + island.h + roof) / 2, z: island.z },
        { w: column.w, h: roof - top - island.h, d: column.w },
      ),
      ...fuelPump(name(`pump-${i + 1}`), { x, z: island.z }, top + island.h),
    ]),
    block(
      name("pay-post"),
      "crateGrey",
      { x: payPost.x, y: top + payPost.h / 2, z: island.z },
      { w: payPost.w, h: payPost.h, d: payPost.d },
    ),
    // the shop, what is in its front, on its roof
    piece("shop", "sumupWhite", shop, shop, { up: 0, h: shop.h }),
    piece("shop-glass", "tentWindow", shop.glass, front, shop.glass),
    piece(
      "shop-band",
      "tagRed",
      shop.glass,
      { z: shop.z - shop.band.t, d: shop.band.t },
      { up: shop.glass.up + shop.glass.h, h: shop.band.h },
    ),
    ...shop.fronts.map((part) => piece(`shop-${part.name}`, part.look, part, front, part)),
    piece(
      "shop-cap",
      "steelSheet",
      { from: shop.from - shop.cap.out, to: shop.to },
      { z: shop.z - shop.cap.out, d: shop.d + 2 * shop.cap.out },
      { up: shop.h, h: shop.cap.h },
    ),
    piece("shop-raised", "crateGrey", shop.raised, { z: shop.z, d: shop.raised.d }, { up: shop.h, h: shop.raised.h }),
    block(
      name("shop-chimney"),
      "steelSheet",
      { x: shop.chimney.x, y: top + shop.h + shop.cap.h + shop.chimney.h / 2, z: shop.chimney.z },
      { w: shop.chimney.w, h: shop.chimney.h, d: shop.chimney.w },
    ),
    // the shed of sheet metal at its end
    piece("shed", "sheet", { from: shed.from, to: shop.from }, shed, { up: 0, h: shed.h }),
    piece("shed-roof", "plaster", { from: shed.roof.from, to: shop.from - shop.cap.out }, shed.roof, shed.roof),
    // the car wash, joined to the shop's other end
    ...carWash(name("wash"), { x: shop.to + wash.w / 2, z: wash.z }, top, shop.z),
    // at the street the price sign: two posts
    ...[-1, 1].map((way, k) =>
      block(
        name(`pylon-post-${k + 1}`),
        "stainless",
        { x: pylon.x, y: top + pylon.h / 2, z: pylon.z + way * (pylon.panel.w / 2 + pylon.w / 2) },
        { w: pylon.d, h: pylon.h, d: pylon.w },
      ),
    ),
    // between them its red panel, across the street: its faces are read driving along the street, either way
    block(
      name("pylon-panel"),
      "tagRed",
      { x: pylon.x, y: top + pylon.panel.up + pylon.panel.h / 2, z: pylon.z },
      { w: pylon.panel.t, h: pylon.panel.h, d: pylon.panel.w },
    ),
    ...[-1, 1].map((way, k) =>
      block(
        name(`pylon-prices-${k + 1}`),
        "signFuelPrices",
        {
          x: pylon.x + way * (pylon.panel.t / 2 + pylon.panel.print / 2),
          y: top + pylon.panel.up + pylon.panel.h / 2,
          z: pylon.z,
        },
        { w: pylon.panel.print, h: pylon.panel.h - 2 * pylon.panel.in, d: pylon.panel.w - 2 * pylon.panel.in },
      ),
    ),
  ];
}

/** The petrol station (see {@link petrolStation}), where it was measured. */
export const FESTIVAL_PETROL: TurnedParts = {
  parts: petrolStation(),
  at: { ...OUTSIDE.petrol.at, y: 0, turn: OUTSIDE.petrol.turn },
};

/** Where the tarmac of the way beside the petrol station follows the street's kerb across its opening (x). */
const WAY_KERB: readonly { x: number }[] = [{ x: 800 }, { x: 400 }];

/** Where the paving behind the far pavement at the crossing follows that (x), between its two ends. */
const CROSSING_KERB: readonly { x: number }[] = [{ x: 0 }, { x: -400 }, { x: -800 }];

/**
 * The petrol station's ground (its outlines: see `PETROL_YARD`): along the
 * street, following its bend, the green verge and the path behind it with the
 * entrance before the car wash; the concrete forecourt; towards the stream the
 * way from its wide opening at the street back past the station and the gravel
 * bays beside it; before the shed next door a bed of gravel.
 *
 * @returns its parts
 */
function petrolGround(): BoxPart[] {
  const { street, carPark } = OUTSIDE;
  const { from, verge, path, bays, entrance, round } = OUTSIDE.petrol;
  const name = (part: string): string => `outside-petrol-${part}`;
  const walk = verge + path;
  const corner = WAY_CORNER[WAY_CORNER.length - 1];
  const walkLine: [(x: number) => number, (x: number) => number] = [
    shifted(farKerbAt, verge),
    shifted(farKerbAt, walk),
  ];
  const alongKerb = (x: number, by: number): FloorSpot => ({ x, z: farKerbAt(x) + by });
  const { forecourt, way, apron, gravel } = PETROL_YARD;
  // the verge's rounded end, from the path round to the kerb (`side`: which way the verge lies from there)
  const vergeEnd = (x: number, side: -1 | 1): FloorSpot[] => round.map((p) => alongKerb(x + side * p.in, p.by * verge));
  const kerbSteps = Array.from({ length: Math.floor((entrance.to - entrance.from) / entrance.every) }, (_, k) =>
    alongKerb(entrance.from + (k + 1) * entrance.every, 0),
  );
  return [
    plot(name("forecourt"), "concrete", forecourt, GROUND, street.h),
    // the path along the street, on to the ground's edge
    ribbon(name("path"), "paving", [from, FESTIVAL_GROUND.max.x], walkLine, GROUND, carPark.h),
    // across the way's wide opening only a narrow band of paving in the path's line, on the tarmac
    ribbon(name("path-crossing"), "paving", [corner.x, from], walkLine, GROUND, carPark.h),
    // the entrance: tarmac over the verge and up to the forecourt, the path on across it
    plot(
      name("entrance-verge"),
      "asphalt",
      [
        ...vergeEnd(entrance.from, -1),
        ...kerbSteps,
        alongKerb(entrance.to, 0),
        alongKerb(entrance.to, verge),
        ...[...kerbSteps].reverse().map(({ x }) => alongKerb(x, verge)),
      ],
      GROUND,
      street.h,
    ),
    plot(
      name("entrance-apron"),
      "asphalt",
      [...apron, ...[apron[apron.length - 1], apron[0]].map(({ x }) => alongKerb(x, walk))],
      GROUND,
      street.h,
    ),
    plot(
      name("gravel"),
      "gravel",
      [...gravel, ...[...gravel].reverse().map(({ x }) => alongKerb(x, walk))],
      GROUND,
      street.h,
    ),
    // the way from the street back past the station: tarmac right from the kerb, in a wide opening with a
    // rounded corner
    plot(
      name("way"),
      "asphalt",
      [...WAY_CORNER, ...way, ...vergeEnd(from, 1), ...WAY_KERB.map(({ x }) => alongKerb(x, 0))],
      GROUND,
      street.h,
    ),
    // beside it, towards the stream, the gravel where cars stand across
    block(
      name("bays"),
      "gravel",
      { x: bays.x, y: GROUND + carPark.h / 2, z: bays.z },
      { w: bays.w, h: carPark.h, d: bays.l },
    ),
    ...PETROL_LINES.map(({ ends, w }, k) =>
      beam(name(`line-${k + 1}`), "sumupWhite", ends, GROUND + street.h, street.lines.h, w),
    ),
  ];
}

/** The corner of the bank's car park at the street towards the stream: the bank is turned round it. */
const BANK_CORNER: FloorSpot = (() => {
  const { side, verge } = OUTSIDE.bank;
  return { x: side, z: walkInnerAt(side) - verge };
})();

/**
 * The bank across the street from the fire station (see `OUTSIDE.bank`, as
 * in the photos): the tarmac car park at the pavement with its two rows of
 * bays, and beside it, well back from the street, the white flat-roofed
 * building: glass door and windows in its ground floor, the balcony along its
 * upper floor, the roof slab far over the walls with solar panels on its
 * edge, the attic set back on it. Before it the paved forecourt: steps up to
 * the terrace at the door, a tree in a round bed, a small wall and a hedge before
 * them, low hedges on the left, a wall with bushes and a flag on the right.
 *
 * @returns its parts
 */
function bankHouse(): BoxPart[] {
  const { street, carPark } = OUTSIDE;
  const { verge, lot, gap, back, w, d, floor, door, windows, balcony, roof, attic } = OUTSIDE.bank;
  const { terrace, steps, planter, hedges, wall, bushes, flag, sign, solar } = OUTSIDE.bank;
  const { lines } = carPark;
  const name = (part: string): string => `outside-bank-${part}`;
  // the car park at the pavement, reaching back from the street
  const lotFront = BANK_CORNER.z;
  const lotBack = lotFront - lot.d;
  const lotX = BANK_CORNER.x - lot.w / 2;
  // the building beside it, further from the stream, set back from the street a little more
  const front = lotFront - back;
  const x = lotX - lot.w / 2 - gap - w / 2;
  const top = GROUND + street.h;
  // the building's floor: up the steps from the forecourt
  const floorY = GROUND + steps.count * steps.rise;
  const upper = floorY + floor.h;
  const eaves = floorY + 2 * floor.h;
  const z = front - d / 2;
  const treeZ = front + terrace.d + (steps.count - 1) * steps.tread + planter.gap + planter.bed.r;
  const planterZ = treeZ + planter.bed.r + planter.bed.gap + planter.d / 2;
  const bays = Math.floor(lot.d / lines.every);
  // the windows' middles either side of the door
  const windowX = [-1, 1].flatMap((way) =>
    Array.from({ length: windows.count }, (_, k) => x + way * (door.w / 2 + windows.apart * (k + 1 / 2))),
  );
  const glassZ = front + windows.t / 2;
  return [
    block(
      name("lot"),
      "asphalt",
      { x: lotX, y: GROUND + street.h / 2, z: (lotFront + lotBack) / 2 },
      { w: lot.w, h: street.h, d: lot.d },
    ),
    // its entrance: tarmac over the verge in the lane's width, up to the pavement
    block(
      name("entrance"),
      "asphalt",
      { x: lotX, y: GROUND + street.h / 2, z: lotFront + verge / 2 },
      { w: lot.w - 2 * lines.l, h: street.h, d: verge },
    ),
    // a row of bays along each of its sides: the cars stand across, the lane between them
    ...[-1, 1].flatMap((way, row) =>
      Array.from({ length: bays + 1 }, (_, k) =>
        block(
          name(`lot-line-${row + 1}-${k + 1}`),
          "sumupWhite",
          {
            x: lotX + way * (lot.w / 2 - lines.l / 2),
            y: top + lines.h / 2,
            z: lotBack + lines.w / 2 + (k * (lot.d - lines.w)) / bays,
          },
          { w: lines.l, h: lines.h, d: lines.w },
        ),
      ),
    ),
    // the forecourt: paved from the building's front to the pavement
    block(
      name("forecourt"),
      "paving",
      { x, y: GROUND + street.h / 2, z: (front + lotFront + verge) / 2 },
      { w, h: street.h, d: lotFront + verge - front },
    ),
    // the terrace before the door and the steps round it, each lower one further out
    ...Array.from({ length: steps.count }, (_, k) =>
      block(
        name(k === 0 ? "terrace" : `step-${k}`),
        "concrete",
        { x, y: (GROUND + floorY - k * steps.rise) / 2, z: front + (terrace.d + k * steps.tread) / 2 },
        { w: terrace.w + 2 * k * steps.tread, h: floorY - k * steps.rise - GROUND, d: terrace.d + k * steps.tread },
      ),
    ),
    // before the steps the tree in its round bed of soil, before that a small wall, a small hedge at its front
    post(name("tree-bed"), "barkBrown", { x, z: treeZ }, GROUND, GROUND + street.h + planter.bed.h, planter.bed.r),
    block(
      name("tree-wall"),
      "concrete",
      { x, y: GROUND + planter.h / 2, z: planterZ },
      { w: planter.w, h: planter.h, d: planter.d },
    ),
    ...outsideTree(name("tree"), { x, z: treeZ }, planter.trunk, planter.crown),
    block(
      name("tree-wall-hedge"),
      "hedge",
      { x, y: GROUND + planter.hedge.h / 2, z: planterZ + planter.d / 2 + planter.hedge.d / 2 },
      { w: planter.hedge.w, h: planter.hedge.h, d: planter.hedge.d },
    ),
    // left of the steps: low hedges on their concrete walls
    ...hedges.flatMap((hedge, k) => [
      block(
        name(`hedge-wall-${k + 1}`),
        "concrete",
        { x: x + hedge.x, y: GROUND + hedge.wall / 2, z: front + hedge.z },
        { w: hedge.w, h: hedge.wall, d: hedge.d },
      ),
      block(
        name(`hedge-${k + 1}`),
        "hedge",
        { x: x + hedge.x, y: GROUND + hedge.wall + hedge.h / 2, z: front + hedge.z },
        { w: hedge.w, h: hedge.h, d: hedge.d },
      ),
    ]),
    // right of them: a concrete wall, round bushes behind it, the flag
    block(
      name("wall"),
      "concrete",
      { x: x + wall.x, y: GROUND + wall.h / 2, z: front + wall.z },
      { w: wall.w, h: wall.h, d: wall.d },
    ),
    ...bushes.at.map((bush, k) =>
      ellipsoid(name(`bush-${k + 1}`), "hedge", { x: x + bush.x, y: GROUND, z: front + bushes.z }, bushes.r, bushes.h),
    ),
    post(name("flag-pole"), "stainless", { x: x + flag.x, z: front + flag.z }, GROUND, GROUND + flag.h, flag.r),
    block(
      name("flag"),
      "tagBlue",
      { x: x + flag.x - flag.r - flag.banner.w / 2, y: GROUND + flag.h - flag.banner.h / 2, z: front + flag.z },
      { w: flag.banner.w, h: flag.banner.h, d: flag.banner.t },
    ),
    // beside the small wall a small sign on its post
    post(name("sign-post"), "stainless", { x: x + sign.x, z: front + sign.z }, GROUND, GROUND + sign.h, sign.r),
    block(
      name("sign"),
      "sumupWhite",
      { x: x + sign.x, y: GROUND + sign.h - sign.panel.h / 2, z: front + sign.z + sign.r + sign.panel.t / 2 },
      { w: sign.panel.w, h: sign.panel.h, d: sign.panel.t },
    ),
    block(name("body"), "sumupWhite", { x, y: (GROUND + eaves) / 2, z }, { w, h: eaves - GROUND, d }),
    // solar panels along the roof's edge at the front
    ...Array.from({ length: solar.count }, (_, k) =>
      block(
        name(`solar-${k + 1}`),
        "charcoal",
        {
          x: x + solar.from + k * solar.apart,
          y: eaves + roof.h + solar.h / 2,
          z: front + roof.out - solar.in - solar.t / 2,
        },
        { w: solar.w, h: solar.h, d: solar.t },
      ),
    ),
    block(
      name("roof"),
      "sumupWhite",
      { x, y: eaves + roof.h / 2, z },
      { w: w + 2 * roof.out, h: roof.h, d: d + 2 * roof.out },
    ),
    block(
      name("attic"),
      "sumupWhite",
      { x, y: eaves + roof.h + attic.h / 2, z: front - attic.back - attic.d / 2 },
      { w: attic.w, h: attic.h, d: attic.d },
    ),
    block(
      name("attic-roof"),
      "concrete",
      { x, y: eaves + roof.h + attic.h + roof.h / 2, z: front - attic.back - attic.d / 2 },
      { w: attic.w + 2 * roof.out, h: roof.h, d: attic.d + 2 * roof.out },
    ),
    // the ground floor: the glass door in its middle, windows each side
    block(name("door"), "tentWindow", { x, y: floorY + door.h / 2, z: glassZ }, { w: door.w, h: door.h, d: windows.t }),
    ...windowX.flatMap((at, k) => [
      block(
        name(`window-${k + 1}`),
        "tentWindow",
        { x: at, y: floorY + windows.up + windows.h / 2, z: glassZ },
        { w: windows.w, h: windows.h, d: windows.t },
      ),
      // (behind the balcony: doors onto it)
      block(
        name(`window-upper-${k + 1}`),
        "tentWindow",
        { x: at, y: upper + windows.tall / 2, z: glassZ },
        { w: windows.w, h: windows.tall, d: windows.t },
      ),
    ]),
    // the balcony along the upper floor: its slab and its parapet
    block(
      name("balcony"),
      "concrete",
      { x, y: upper - balcony.slab / 2, z: front + balcony.out / 2 },
      { w, h: balcony.slab, d: balcony.out },
    ),
    block(
      name("balcony-parapet"),
      "sumupWhite",
      { x, y: upper + balcony.h / 2, z: front + balcony.out - balcony.t / 2 },
      { w, h: balcony.h, d: balcony.t },
    ),
  ];
}

/** The bank (see {@link bankHouse}), turned to the street as in the photos. */
export const FESTIVAL_BANK: TurnedParts = turnedRound(bankHouse(), BANK_CORNER, OUTSIDE.bank.turn);

/**
 * The senior citizens' home on the higher ground beyond the car park (see
 * `OUTSIDE.seniorHome`, as in the photo), at the map's end beyond the stage:
 * its white flat-roofed block, the top floor shorter, the grey ground floor
 * with its entrance, and along each upper floor towards the tent a balcony
 * with a grey parapet and yellow panels, split by white fins. Round the
 * middle of its front (see {@link FESTIVAL_HOME}): its long side along z,
 * its front towards -x.
 *
 * @returns its parts
 */
function seniorHome(): BoxPart[] {
  const { embankment } = OUTSIDE;
  const { l, d, floor, top, ground, balcony, panels, bay, fin, door, end, gable, roof } = OUTSIDE.seniorHome;
  const name = (part: string): string => `outside-senior-home-${part}`;
  const front = 0;
  const x = front + d / 2;
  const far = -l / 2;
  const base = GROUND + embankment.h;
  const upperFloors = panels.at.length;
  // each floor: how long it is (the top one shorter at the street's end) and where it begins
  const lengthOf = (k: number): number => (k === upperFloors ? l - top.short : l);
  const full = base + upperFloors * floor.h;
  const roofTop = full + floor.h;
  const groundBays = Math.floor(l / bay);
  const entrances = ground.door.at.map(({ from }) => far + l - from);
  return [
    block(name("body"), "sumupWhite", { x, y: (base + full) / 2, z: far + l / 2 }, { w: d, h: full - base, d: l }),
    block(
      name("body-top"),
      "sumupWhite",
      { x, y: full + floor.h / 2, z: far + lengthOf(upperFloors) / 2 },
      { w: d, h: floor.h, d: lengthOf(upperFloors) },
    ),
    block(
      name("roof"),
      "concrete",
      { x, y: roofTop + roof.h / 2, z: far + lengthOf(upperFloors) / 2 },
      { w: d + 2 * roof.out, h: roof.h, d: lengthOf(upperFloors) + 2 * roof.out },
    ),
    block(
      name("roof-terrace"),
      "concrete",
      { x, y: full + roof.h / 2, z: far + l - top.short / 2 },
      { w: d + 2 * roof.out, h: roof.h, d: top.short + roof.out },
    ),
    // the ground floor towards the tent: grey, down to the yard at its far end; an entrance near the street's end
    // and the main one up the stairs, a window in each other bay
    block(
      name("ground"),
      "concrete",
      { x: front - ground.t / 2, y: (GROUND + base + floor.h) / 2, z: far + l / 2 },
      { w: ground.t, h: base + floor.h - GROUND, d: l },
    ),
    ...entrances.map((z, i) =>
      block(
        name(`entrance-${i + 1}`),
        "tentWindow",
        { x: front - ground.t - door.t / 2, y: base + ground.door.h / 2, z },
        { w: door.t, h: ground.door.h, d: ground.door.w },
      ),
    ),
    // in the end towards the street the ground floor is grey too, a door between two wide windows in it
    block(
      name("gable"),
      "concrete",
      { x: front + d / 2, y: base + floor.h / 2, z: far + l + ground.t / 2 },
      { w: d, h: floor.h, d: ground.t },
    ),
    ...gable.map(({ at, w, h, up }, i) =>
      block(
        name(`gable-glass-${i + 1}`),
        "tentWindow",
        { x: front + d / 2 + at, y: base + up + h / 2, z: far + l + ground.t + door.t / 2 },
        { w, h, d: door.t },
      ),
    ),
    ...Array.from({ length: groundBays }, (_, i) => far + ((i + 1 / 2) * l) / groundBays)
      .filter((z) => entrances.every((at) => Math.abs(z - at) > (ground.door.w + ground.windows.w) / 2))
      .map((z, i) =>
        block(
          name(`ground-window-${i + 1}`),
          "tentWindow",
          { x: front - ground.t - door.t / 2, y: base + ground.windows.up + ground.windows.h / 2, z },
          { w: door.t, h: ground.windows.h, d: ground.windows.w },
        ),
      ),
    // each upper floor: its balcony towards the tent (slab, grey parapet, yellow panels), split into bays by
    // fins, a glass door onto it in each
    ...panels.at.flatMap((yellow, f): BoxPart[] => {
      const k = f + 1;
      const length = lengthOf(k);
      const floorY = base + k * floor.h;
      const bays = Math.floor(length / bay);
      const middle = far + length / 2;
      return [
        block(
          name(`balcony-${k}`),
          "concrete",
          { x: front - balcony.out / 2, y: floorY - balcony.slab / 2, z: middle },
          { w: balcony.out, h: balcony.slab, d: length },
        ),
        block(
          name(`balcony-${k}-parapet`),
          "concrete",
          { x: front - balcony.out + balcony.t / 2, y: floorY + balcony.h / 2, z: middle },
          { w: balcony.t, h: balcony.h, d: length },
        ),
        ...yellow.map((panel, i) =>
          block(
            name(`balcony-${k}-panel-${i + 1}`),
            "pennantYellow",
            {
              x: front - balcony.out - panels.t / 2,
              y: floorY + balcony.h / 2,
              z: far + panels.l / 2 + panel.at * (length - panels.l),
            },
            { w: panels.t, h: balcony.h, d: panels.l },
          ),
        ),
        ...Array.from({ length: bays + 1 }, (_, i) =>
          block(
            name(`balcony-${k}-fin-${i + 1}`),
            "sumupWhite",
            {
              x: front - balcony.out / 2,
              y: floorY + (floor.h - balcony.slab) / 2,
              z: far + fin.t / 2 + (i * (length - fin.t)) / bays,
            },
            { w: balcony.out, h: floor.h - balcony.slab, d: fin.t },
          ),
        ),
        ...Array.from({ length: bays }, (_, i) =>
          block(
            name(`balcony-${k}-door-${i + 1}`),
            "tentWindow",
            { x: front - door.t / 2, y: floorY + door.h / 2, z: far + ((i + 1 / 2) * length) / bays },
            { w: door.t, h: door.h, d: door.w },
          ),
        ),
        // in the end towards the street a window
        block(
          name(`end-window-${k}`),
          "tentWindow",
          { x, y: floorY + end.up + end.h / 2, z: far + length + end.t / 2 },
          { w: end.w, h: end.h, d: end.t },
        ),
      ];
    }),
  ];
}

/**
 * The senior citizens' home (see
 * `OUTSIDE.seniorHome`, as on the map): on the higher ground off the
 * embankment's upper edge, aslant to the tent - the other way than the
 * stream. Its parts round the middle of the home's front, `at` where that
 * lies and how it is turned.
 */
export const FESTIVAL_HOME: TurnedParts = (() => {
  const { l, corner, turn } = OUTSIDE.seniorHome;
  return {
    parts: seniorHome(),
    // (the corner at the front's end towards the street stands where it was measured)
    at: { x: corner.x - (l / 2) * Math.sin(turn), y: 0, z: corner.z - (l / 2) * Math.cos(turn), turn },
  };
})();

/** The stairs from the yard up to the home's main entrance, their walls and their steps (see `festival-home-ground`). */
const HOME_STAIRS_PARTS = homeStairs(GROUND, OUTSIDE.embankment.h);

/** Their walls with the handrail. */
export const FESTIVAL_HOME_STAIRS: TurnedParts = { parts: HOME_STAIRS_PARTS.walls, at: HOME_STAIRS.at };

/** Their steps. */
export const FESTIVAL_HOME_STEPS: TurnedParts = { parts: HOME_STAIRS_PARTS.steps, at: HOME_STAIRS.at };

/**
 * The wooden wobble bridge in the meadow's corner by the gravel bays (see
 * `OUTSIDE.parkEnd.play`, as in the photo): two decks on legs, two posts at
 * each deck's inner edge, a beam from post to post across the gap on each
 * side, and the slats hanging from the beams on chains. Round the middle
 * between its decks, the bridge along x (see {@link FESTIVAL_PLAY}).
 *
 * @returns its parts
 */
function wobbleBridge(): BoxPart[] {
  const at = { x: 0, z: 0 };
  const { apart, deck, leg, post: pole, beam, slats, chain } = OUTSIDE.parkEnd.play;
  const name = (part: string): string => `outside-play-${part}`;
  const sides = [-1, 1];
  const edge = (way: number): number => at.x + (way * apart) / 2;
  const railZ = (side: number): number => at.z + side * (slats.l / 2 + pole.s / 2);
  return [
    ...sides.flatMap((way, k): BoxPart[] => [
      block(
        name(`deck-${k + 1}`),
        "playWood",
        { x: edge(way) + (way * deck.w) / 2, y: GROUND + deck.h - deck.t / 2, z: at.z },
        { w: deck.w, h: deck.t, d: deck.d },
      ),
      // (its legs at the outer corners, the posts carry the inner edge)
      ...sides.map((side, i) =>
        block(
          name(`deck-${k + 1}-leg-${i + 1}`),
          "playWood",
          {
            x: edge(way) + way * (deck.w - leg / 2),
            y: GROUND + (deck.h - deck.t) / 2,
            z: at.z + side * (deck.d / 2 - leg / 2),
          },
          { w: leg, h: deck.h - deck.t, d: leg },
        ),
      ),
      ...sides.map((side, i) =>
        block(
          name(`post-${k + 1}-${i + 1}`),
          "playWood",
          { x: edge(way) + (way * pole.s) / 2, y: GROUND + pole.h / 2, z: railZ(side) },
          { w: pole.s, h: pole.h, d: pole.s },
        ),
      ),
    ]),
    ...sides.map((side, i) =>
      block(
        name(`beam-${i + 1}`),
        "playWood",
        { x: at.x, y: GROUND + beam.up + beam.h / 2, z: railZ(side) },
        { w: apart, h: beam.h, d: pole.s },
      ),
    ),
    ...Array.from({ length: slats.count }, (_, k): BoxPart[] => {
      const x = at.x - apart / 2 + ((k + 1) * apart) / (slats.count + 1);
      return [
        block(
          name(`slat-${k + 1}`),
          "playWood",
          { x, y: GROUND + slats.up + slats.t / 2, z: at.z },
          { w: slats.w, h: slats.t, d: slats.l },
        ),
        ...sides.map((side, i) =>
          post(
            name(`chain-${k + 1}-${i + 1}`),
            "metal",
            { x, z: at.z + side * (slats.l / 2 - chain) },
            GROUND + slats.up + slats.t,
            GROUND + beam.up,
            chain,
          ),
        ),
      ];
    }).flat(),
  ];
}

/**
 * The wobble bridge in the meadow's corner by the gravel bays at the car
 * park's far end (see `OUTSIDE.parkEnd.play`): its parts round its middle,
 * `at` where that lies and how it is turned, aslant to the road.
 */
export const FESTIVAL_PLAY: TurnedParts = (() => {
  const { x, z, turn } = OUTSIDE.parkEnd.play;
  return { parts: wobbleBridge(), at: { x, y: 0, z, turn } };
})();

/** The brewery's trailer (see {@link beerTrailer}), a little aslant to the tent: turned round its beer hoses' port. */
export const FESTIVAL_BEER_TRAILER: TurnedParts = turnedRound(
  beerTrailer(),
  { x: TENT.side - OUTSIDE.beerTrailer.gap, z: BAR.near - LAYOUT.bar.tapCounter.from },
  OUTSIDE.beerTrailer.turn,
);

/** The cooling trailer (see {@link coolTrailer}), aslant beside the pavement: turned round its middle. */
export const FESTIVAL_COOL_TRAILER: TurnedParts = turnedRound(
  coolTrailer(),
  OUTSIDE.coolTrailer.at,
  OUTSIDE.coolTrailer.turn,
);

/**
 * The charger, the network cabinet and the transformer house by the tree at
 * the way in to the car park (see `OUTSIDE.entryPower`, as in the photo), on
 * the green strip before the tent's kitchen end: the charger right at the
 * tent's corner, the other two about at the middle of the tent's width, a
 * little apart.
 *
 * @returns their parts
 */
function entryPower(): BoxPart[] {
  const { charger, cabinet, house, z: middle } = OUTSIDE.entryPower;
  const name = (part: string): string => `outside-entry-${part}`;
  const chargerX = DRIVEWAY.from - charger.in;
  const boxY = GROUND + charger.post.h + charger.box.h / 2;
  const cabinetX = DRIVEWAY.from - cabinet.in - cabinet.d / 2;
  const houseX = DRIVEWAY.from - house.in - house.d / 2;
  return [
    block(
      name("charger-post"),
      "crateGrey",
      { x: chargerX, y: GROUND + charger.post.h / 2, z: middle + charger.z },
      { w: charger.post.w, h: charger.post.h, d: charger.post.w },
    ),
    block(
      name("charger"),
      "pennantYellow",
      { x: chargerX, y: boxY, z: middle + charger.z },
      { w: charger.box.d, h: charger.box.h, d: charger.box.w },
    ),
    // (its screen towards the street beside the tent)
    block(
      name("charger-screen"),
      "charcoal",
      {
        x: chargerX + charger.box.d / 2 + charger.screen.t / 2,
        y: GROUND + charger.post.h + charger.screen.up + charger.screen.h / 2,
        z: middle + charger.z,
      },
      { w: charger.screen.t, h: charger.screen.h, d: charger.screen.w },
    ),
    block(
      name("cabinet-plinth"),
      "concrete",
      { x: cabinetX, y: GROUND + cabinet.plinth / 2, z: middle + cabinet.z },
      { w: cabinet.d, h: cabinet.plinth, d: cabinet.w },
    ),
    block(
      name("cabinet"),
      "crateGrey",
      { x: cabinetX, y: GROUND + cabinet.plinth + (cabinet.h - cabinet.plinth) / 2, z: middle + cabinet.z },
      { w: cabinet.d, h: cabinet.h - cabinet.plinth, d: cabinet.w },
    ),
    block(
      name("transformer"),
      "plaster",
      { x: houseX, y: GROUND + house.h / 2, z: middle + house.z },
      { w: house.d, h: house.h, d: house.w },
    ),
    block(
      name("transformer-cap"),
      "concrete",
      { x: houseX, y: GROUND + house.h + house.cap.h / 2, z: middle + house.z },
      { w: house.d + 2 * house.cap.out, h: house.cap.h, d: house.w + 2 * house.cap.out },
    ),
  ];
}

/**
 * What is outside the tent (see {@link OUTSIDE}) straight along it or at its
 * measured place, all but the fair and what is turned (see `festival-turned`).
 */
export const FESTIVAL_OUTSIDE_PARTS: readonly BoxPart[] = (() => {
  const { grass, driveway, carPark, street, bays, kerb, embankment, gravel, river, parkEnd, bridge } = OUTSIDE;
  const { min, max } = FESTIVAL_GROUND;
  const gravelY = FESTIVAL_FLOOR - TENT.sink - TENT.floor;
  const raised = carPark.h + kerb.over;
  // the blocks of bays between the street and the lane (each: its middle along the tent and how long), the
  // car park likewise, and the kerbs along the paving (each: its middle across, how long, where)
  const stageEnd = TENT.end - TENT.d;
  const baysX = DRIVEWAY.from + bays.gap + bays.w / 2;
  const blocks = bays.blocks.map((b) => ({ z: stageEnd + (b.from + b.to) / 2, d: b.to - b.from }));
  const park = { z: stageEnd + (carPark.from + carPark.to) / 2, d: carPark.to - carPark.from };
  const kerbs = [
    ...blocks.flatMap((b) => [-1, 1].map((way) => ({ x: baysX + way * (bays.w / 2 - kerb.w / 2), d: b.d, z: b.z }))),
    { x: DRIVEWAY.park + kerb.w / 2, d: park.d, z: park.z },
  ];
  // the way in from the street, open through the green strip and the pavement
  const wayIn = { from: DRIVEWAY.from + gravel.out, to: DRIVEWAY.from + bays.gap };
  // the pavement along the street's side towards the tent: past the bank, over the bridge and past the crossing
  // right at the kerb, then behind the verge up to the way in, then past the car park
  const walks: { across: [number, number]; outer: (x: number) => number; verge: boolean }[] = [
    { across: [min.x, bridge.opens], outer: streetAt, verge: false },
    { across: [bridge.opens, wayIn.from], outer: shifted(streetAt, -street.verge), verge: true },
    { across: [wayIn.to, max.x], outer: (x) => lineAt(PARK_WALK.outer, x), verge: true },
  ];
  // the pavement along the street's other side: up to the opening of the petrol station's way
  const farWalk: [number, number] = [min.x, WAY_CORNER[0].x];
  const ride = FESTIVAL_FAIR_SPOTS.carousel;
  const parkTop = GROUND + carPark.h;
  const lines = Array.from(
    { length: Math.floor(park.d / carPark.lines.every) + 1 },
    (_, k) => park.z - park.d / 2 + k * carPark.lines.every,
  );
  // the stream's trench where it is cut out of the grass: one side of it, from the ground's far edge round the
  // bend under the bridge to the near one
  const trench = (side: -1 | 1): FloorSpot[] => {
    const { bend, further, rim, top } = river;
    const below = top / 2 / Math.cos(bend.turn);
    const beyond = top / 2 / Math.cos(further.turn);
    return [
      { z: min.z + rim, half: STREAM.half },
      { z: bend.z, half: STREAM.half },
      { z: bend.z + bend.over, half: below },
      { z: further.z, half: below },
      { z: further.z + bend.over, half: beyond },
      { z: max.z - rim, half: beyond },
    ].map(({ z, half }) => ({ x: STREAM.middleAt(z) + side * half, z }));
  };
  const pitchCorners = [
    { x: PITCH.x0, z: PITCH.farAt(PITCH.x0) },
    { x: PITCH.x0, z: PITCH.top },
    { x: PITCH.x1, z: PITCH.top },
    { x: PITCH.x1, z: PITCH.farAt(PITCH.x1) },
  ].map((corner) => PITCH.world(corner.x, corner.z));
  return [
    // the grass all round, the stream's trench cut out of it, and at its far end the sunken football pitch
    {
      kind: "flat",
      name: "outside-grass",
      material: "grass",
      thickness: grass.h,
      outline: [
        { x: min.x, z: min.z },
        // (the pitch's first and last corner lie on the ground's far edge)
        ...pitchCorners.map((corner, k) => ({
          x: corner.x,
          z: k === 0 || k === pitchCorners.length - 1 ? min.z : corner.z,
        })),
        { x: max.x, z: min.z },
        { x: max.x, z: max.z },
        { x: min.x, z: max.z },
      ],
      holes: [[...trench(1).reverse(), ...trench(-1)]],
      position: { x: 0, y: GROUND - grass.h / 2, z: 0 },
    },
    // the tent's gravel a little way out past its walls, all round (level with the gravel inside, over the grass
    // and the tarmac beside the tent)
    ...[-1, 1].flatMap((way, k) => [
      block(
        `outside-gravel-side-${k + 1}`,
        "gravel",
        { x: TENT_MIDDLE.x + way * (TENT.w / 2 + gravel.out / 2), y: gravelY + TENT.floor / 2, z: TENT_MIDDLE.z },
        { w: gravel.out, h: TENT.floor, d: TENT.d + 2 * gravel.out },
      ),
      block(
        `outside-gravel-end-${k + 1}`,
        "gravel",
        { x: TENT_MIDDLE.x, y: gravelY + TENT.floor / 2, z: TENT_MIDDLE.z + way * (TENT.d / 2 + gravel.out / 2) },
        { w: TENT.w, h: TENT.floor, d: gravel.out },
      ),
    ]),
    // behind the stage gravel too: the yard up to the lane, and beyond the lane the patch with the containers
    plot("outside-stage-yard", "gravel", STAGE_GRAVEL.yard, gravelY, TENT.floor),
    plot("outside-container-yard", "gravel", STAGE_GRAVEL.containers, gravelY, TENT.floor),
    // the street past the kitchen end, across (over the stream), in its wide bend
    ribbon("outside-street", "asphalt", [min.x, max.x], [streetAt, farKerbAt], GROUND, street.h),
    // the white lines on it: a piece of its middle line either side of the crossing, the bars to stop at, the
    // dotted edges of the crossing
    ...STREET_LINES.map(({ ends, w }, k) =>
      beam(`outside-street-line-${k + 1}`, "sumupWhite", ends, GROUND + street.h, street.lines.h, w),
    ),
    ...streetBridge(),
    ...fireGround(),
    ...petrolGround(),
    // the pavement along the street's other side: over the bridge and past the fire station up to the petrol
    // station's way; its kerb at the street
    ribbon(
      "outside-pavement-far",
      "paving",
      farWalk,
      [shifted(farKerbAt, kerb.w), shifted(farKerbAt, street.walk)],
      GROUND,
      carPark.h,
    ),
    ribbon("outside-pavement-far-kerb", "concrete", farWalk, [farKerbAt, shifted(farKerbAt, kerb.w)], GROUND, raised),
    // behind it at the crossing more paving, up to the rounded corner of the petrol station's way
    plot(
      "outside-crossing-far",
      "paving",
      [
        ...CROSSING_PAVING,
        ...[...WAY_CORNER].reverse().slice(1),
        ...[WAY_CORNER[0], ...CROSSING_KERB, CROSSING_PAVING[0]].map(({ x }) => ({ x, z: farKerbAt(x) + street.walk })),
      ],
      GROUND,
      carPark.h,
    ),
    ...roundBench(),
    ...siteTrailer(),
    ...smallTrailer(),
    ...trailerYard(),
    ...toiletTrailer(),
    ...wastePipe(),
    // the tree on the green strip before the tent, by the way in to the car park
    ...outsideTree(
      "outside-entry-tree",
      { x: DRIVEWAY.from - OUTSIDE.entryTree.in, z: OUTSIDE.entryTree.z },
      OUTSIDE.entryTree.trunk,
      OUTSIDE.entryTree.crown,
    ),
    ...entryPower(),
    // the street beside the tent, the lane to the toilets, the bend behind the stage and the car park's lane:
    // one piece of tarmac, as measured
    plot("outside-driveway", "asphalt", LANE, GROUND, driveway.h),
    // the car park's far end: the plant bed at the bays' end with its rocks and tufts of grass
    plot("outside-park-end-bed", "grass", PLANT_BED, GROUND, carPark.h + parkEnd.bed.h),
    ...parkEnd.bed.rocks.map(({ x, z, r, h }, k) =>
      ellipsoid(`outside-park-end-rock-${k + 1}`, "plaster", { x, y: parkTop + parkEnd.bed.h, z }, r, h),
    ),
    ...parkEnd.bed.tufts.map((at, k) =>
      ellipsoid(
        `outside-park-end-tuft-${k + 1}`,
        "hedge",
        { ...at, y: parkTop + parkEnd.bed.h },
        parkEnd.bed.tuft.r,
        parkEnd.bed.tuft.h,
      ),
    ),
    // beside it the paved corner: on it the square stone trough with its shrub
    plot("outside-park-end", "paving", PAVED_CORNER, GROUND, carPark.h),
    block(
      "outside-park-end-trough",
      "concrete",
      { x: parkEnd.trough.x, y: parkTop + parkEnd.trough.h / 2, z: parkEnd.trough.z },
      { w: parkEnd.trough.s, h: parkEnd.trough.h, d: parkEnd.trough.s },
    ),
    ellipsoid(
      "outside-park-end-shrub",
      "hedge",
      { x: parkEnd.trough.x, y: parkTop + parkEnd.trough.h, z: parkEnd.trough.z },
      parkEnd.trough.shrub.r,
      parkEnd.trough.shrub.h,
    ),
    // the bicycle racks (each two posts, a top and a middle rail) and the terracotta pot with its soil
    ...Array.from({ length: parkEnd.racks.count }, (_, k): BoxPart[] => {
      const { racks } = parkEnd;
      const x = racks.x + k * racks.apart;
      const { z } = racks;
      const rail = (which: string, y: number): BoxPart => ({
        kind: "cylinder",
        name: `outside-park-end-rack-${k + 1}-${which}`,
        material: "stainless",
        axis: "z",
        radius: racks.r,
        length: racks.l,
        position: { x, y, z },
      });
      return [
        ...[-1, 1].map((way, i) =>
          post(
            `outside-park-end-rack-${k + 1}-post-${i + 1}`,
            "stainless",
            { x, z: z + (way * racks.l) / 2 },
            parkTop,
            parkTop + racks.h,
            racks.r,
          ),
        ),
        rail("top", parkTop + racks.h),
        rail("mid", parkTop + racks.mid),
      ];
    }).flat(),
    {
      kind: "lathe",
      name: "outside-park-end-pot",
      material: "terracotta",
      axis: "y",
      profile: [
        { r: parkEnd.pot.foot, along: 0 },
        { r: parkEnd.pot.r - parkEnd.pot.rim / 2, along: parkEnd.pot.h - parkEnd.pot.rim },
        { r: parkEnd.pot.r, along: parkEnd.pot.h - parkEnd.pot.rim },
        { r: parkEnd.pot.r, along: parkEnd.pot.h },
        { r: parkEnd.pot.r - parkEnd.pot.rim, along: parkEnd.pot.h },
      ],
      position: { x: parkEnd.pot.x, y: parkTop, z: parkEnd.pot.z },
    },
    post(
      "outside-park-end-pot-soil",
      "barkBrown",
      { x: parkEnd.pot.x, z: parkEnd.pot.z },
      parkTop,
      parkTop + parkEnd.pot.h - parkEnd.pot.soil,
      parkEnd.pot.r - parkEnd.pot.rim,
    ),
    // the street lamps round the grounds
    ...LAMPS.flatMap((at, k): BoxPart[] => [
      post(`outside-lamp-${k + 1}-pole`, "stainless", at, GROUND, GROUND + parkEnd.lamp.h, parkEnd.lamp.r),
      block(
        `outside-lamp-${k + 1}-head`,
        "crateGrey",
        { x: at.x - parkEnd.lamp.arm / 2, y: GROUND + parkEnd.lamp.h + parkEnd.lamp.head.t / 2, z: at.z },
        { w: parkEnd.lamp.arm + parkEnd.lamp.head.w, h: parkEnd.lamp.head.t, d: parkEnd.lamp.head.d },
      ),
    ]),
    // along the lane's bend, towards the meadow, the gravel where cars stand across: its bays step along the bend
    plot("outside-end-gravel", "gravel", GRAVEL_BAYS, GROUND, carPark.h),
    ...Array.from({ length: parkEnd.bays.count }, (_, k) => {
      const z = parkEnd.bays.from - (k + 1 / 2) * carPark.lines.every;
      return block(
        `outside-end-bays-${k + 1}`,
        "gravel",
        { x: laneEdgeAt(z) - parkEnd.bays.in - parkEnd.bays.w / 2, y: parkTop + parkEnd.bays.h / 2, z },
        { w: parkEnd.bays.w, h: parkEnd.bays.h, d: carPark.lines.every },
      );
    }),
    ...blocks.flatMap((b, i): BoxPart[] => [
      block(
        `outside-bays-${i + 1}`,
        "paving",
        { x: baysX, y: GROUND + carPark.h / 2, z: b.z },
        { w: bays.w, h: carPark.h, d: b.d },
      ),
      // its bays' lines across, rows of dark stones, and one along its middle: two cars one behind the other
      ...Array.from({ length: Math.floor(b.d / carPark.lines.every) + 1 }, (_, k) =>
        block(
          `outside-bays-${i + 1}-line-${k + 1}`,
          "crateGrey",
          { x: baysX, y: parkTop + carPark.lines.h / 2, z: b.z - b.d / 2 + k * carPark.lines.every },
          { w: bays.w - 2 * kerb.w, h: carPark.lines.h, d: carPark.lines.w },
        ),
      ),
      block(
        `outside-bays-${i + 1}-middle`,
        "crateGrey",
        { x: baysX, y: parkTop + carPark.lines.h / 2, z: b.z },
        { w: carPark.lines.w, h: carPark.lines.h, d: b.d },
      ),
    ]),
    // from the bays' end a paved footpath on to the pavement
    ribbon(
      "outside-park-way",
      "paving",
      [bays.out.x, bays.out.x + bays.out.w],
      [() => stageEnd + carPark.to, walkInnerAt],
      GROUND,
      carPark.h,
    ),
    ...walks.flatMap(({ across, outer, verge }, k): BoxPart[] => [
      ribbon(`outside-pavement-${k + 1}`, "paving", across, [walkInnerAt, shifted(outer, -kerb.w)], GROUND, carPark.h),
      ribbon(`outside-pavement-kerb-${k + 1}`, "concrete", across, [shifted(outer, -kerb.w), outer], GROUND, raised),
      // the kerb between the verge and the street
      ...(verge
        ? [
            ribbon(
              `outside-verge-kerb-${k + 1}`,
              "concrete",
              across,
              [shifted(streetAt, -kerb.w), streetAt],
              GROUND,
              raised,
            ),
          ]
        : []),
    ]),
    // the kerb across the verge's end at the crossing
    plot(
      "outside-verge-end",
      "concrete",
      [
        { x: bridge.opens, z: streetAt(bridge.opens) - street.verge },
        { x: bridge.opens + kerb.w, z: streetAt(bridge.opens + kerb.w) - street.verge },
        { x: bridge.opens + kerb.w, z: streetAt(bridge.opens + kerb.w) - kerb.w },
        { x: bridge.opens, z: streetAt(bridge.opens) - kerb.w },
      ],
      GROUND,
      raised,
    ),
    // the white guide strips on the pavements at the crossing
    ...GUIDE_STRIPS.map(({ ends, w }, k) =>
      beam(`outside-guide-strip-${k + 1}`, "sumupWhite", ends, parkTop, street.lines.h, w),
    ),
    // the street beside the tent running on out to the street across, through the green strip and the pavement
    ribbon("outside-driveway-exit", "asphalt", [wayIn.from, wayIn.to], [() => TENT.end, streetAt], GROUND, driveway.h),
    ...kerbs.map((at, k) =>
      block(
        `outside-kerb-${k + 1}`,
        "concrete",
        { x: at.x, y: GROUND + raised / 2, z: at.z },
        { w: kerb.w, h: raised, d: at.d },
      ),
    ),
    // behind the narrow row the slope up to the higher ground, and that with the ground before the home; it ends
    // steeply before the pavement
    ...homeGround(
      GROUND,
      SLOPE,
      { foot: embankment.near, edge: embankment.near - embankment.end },
      FESTIVAL_GROUND.max.x,
    ),
    block(
      "outside-car-park",
      "paving",
      { x: DRIVEWAY.park + carPark.w / 2, y: GROUND + carPark.h / 2, z: park.z },
      { w: carPark.w, h: carPark.h, d: park.d },
    ),
    // its bays' lines from the driveway, clear of the carousel
    ...lines
      .filter((z) => Math.abs(z - ride.z) > ride.r + carPark.lines.every / 2)
      .map((z, k) =>
        block(
          `outside-car-park-line-${k + 1}`,
          "crateGrey",
          { x: DRIVEWAY.park + kerb.w + carPark.lines.from + carPark.lines.l / 2, y: parkTop + carPark.lines.h / 2, z },
          { w: carPark.lines.l, h: carPark.lines.h, d: carPark.lines.w },
        ),
      ),
  ];
})();
