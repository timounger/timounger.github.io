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
  MAINS,
  modelBounds,
  powerStrip,
  rectangle,
  roundedRectangle,
  type BoxMaterial,
  type BoxPart,
  type Vec3,
} from "./box-model";
import type { ArmPose } from "./person-model";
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
  floor: 2,
  // the gravel this far below the boards (what stands on it sinks in a little)
  sink: 0.5,
  // the wooden boards lie on the gravel and reach `lift` over the tent's floor level; they are cut out round the
  // posts' feet (which stand on their concrete pads, the boards over those), `footGap` round each foot's plate
  boards: { lift: 2, footGap: 2 },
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
    lug: { w: 11, h: 11, t: 2.5 },
    eye: { r: 2.2, l: 3 },
    shoe: { w: 15, d: 9, h: 3, gap: 1.5 },
    pin: { r: 0.9, over: 2, head: { r: 1.6, l: 0.8 } },
  },
  // along each side wall's top a round steel pipe for the tarps (`rail`: `r` round, its middle `below`
  // the eaves, `out` beyond the posts' outer faces, held at every post by a `bracket` `t` thick and `h` high);
  // a little over it the square purlin at the eaves, its middle `eaveOut` further out than the pipe's
  rail: { r: 2.4, below: 14, out: 1, bracket: { t: 1, h: 6 } },
  eaveOut: 2,
  // the side walls' tarps hang from that pipe (as in the photo), two halves to a field: white with grey
  // `stripe`s (`count` to a half, `proud` of the white), their top a `gap` under the pipe, on `ring`s (`count`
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
 *   (`food`: `count` dishes per table, `every` apart, `z` from its middle);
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
    // the tent's end), and one alone behind the chicken's tables, turned across as the E's arms (as far back)
    white: { x: 650, z: 190, gap: 10, cover: 1.6, sink: 2 },
    // the food warmer on the white table by the chicken grill: a stainless tray (`l` long, `d` deep, `base`
    // thick), a hood (`hood` thick) on two end plates (`side` thick) `h` over it, heat lamps under the hood
    // (`lamp`: two strips `w` × `h`, `apart`), and `plates` plates of chicken `every` apart under it
    warmer: { l: 110, d: 46, base: 2, h: 38, side: 2, hood: 6, lamp: { w: 5, h: 1, apart: 18 }, plates: 3, every: 32 },
    // the dishes ready on the counter: `count` of them `every` apart before each of those serving, `z` from the
    // table's middle
    food: {
      z: -8,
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
      from: 20,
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
      x: 405,
      gap: 10,
      fromEnd: 5,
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
  // `along` joined end to end, `wallGap` from the side wall and `endGap` from the end wall, the two stretches
  // `gap` apart
  cornerBenches: { across: 2, along: 2, gap: 4, wallGap: 30, endGap: 20 },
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
  const { gathered } = TENT;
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
  ];
}

/**
 * One half of a side wall's tarp in a field (see `TENT.sideTarp`, as in the
 * photo), round the origin, its width along x, its outside towards +z: the
 * white sheet from the floor to just under the pipe, its stripes (dark green
 * outside, faint inside), and along its top the rings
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
      // dark green on the outside (+z), showing through only faintly inside
      [
        { name: `tent-wall-stripe-${i + 1}`, material: "tentStripe" as const, way: 1 },
        { name: `tent-wall-stripe-${i + 1}-inside`, material: "tentStripeFaint" as const, way: -1 },
      ].map((face) =>
        block(
          face.name,
          face.material,
          { x: -half / 2 + i * pitch + grey / 2, y: middle, z: (face.way * (TENT.canvas + stripe.proud)) / 2 },
          { w: grey, h: SIDE_TARP_TOP, d: stripe.proud },
        ),
      ),
    ).flat(),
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
  // the flap lies on the other half's stripes; the inner tarp's face (with its stripes) is as far inside
  const under = TENT.canvas / 2 + stripe.proud;
  const face = -under;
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
    block(
      `${name}-lug`,
      "steelSheet",
      { x: at.x, y: top + (lug.h - eye.r) / 2, z: at.z },
      { w: lug.w, h: lug.h - eye.r, d: lug.t },
    ),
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
 * The tent's aluminum frame: a binder every 5 m (two posts, two rafters),
 * purlins along the eaves and the ridge, three gable posts and a beam at the
 * eaves at each end, a steel foot under every post, and steel wind bracing
 * crossing the roof's end fields.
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
  // and crossed in the side walls of both end fields, from the floor up to the eaves, just inside the canvas
  const wallBraces = fields.flatMap((field) =>
    [
      { name: "left", x: left + TENT.canvas + bracing },
      { name: "right", x: right - TENT.canvas - bracing },
    ].flatMap((wallSide) =>
      [
        [field.from, field.to],
        [field.to, field.from],
      ].map(([z0, z1], i): BoxPart => ({
        kind: "tube",
        name: `tent-bracing-wall-${field.name}-${wallSide.name}-${i + 1}`,
        material: "stainless",
        radius: bracing,
        points: [
          { x: wallSide.x, y: FESTIVAL_FLOOR + bracing, z: z0 },
          { x: wallSide.x, y: eaves - binder.w, z: z1 },
        ],
        position: ORIGIN,
      })),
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
    // only before those serving: at every other table of the food, at the chicken's first
    const served = chicken ? k === lastFood : k % 2 === 0;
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
 * The wooden boards laid on the gravel, a little higher than the tent's floor
 * level (see `TENT.boards`), cut out round the posts' feet: along the food side (the counter and
 * the dish trailer) from wall to wall, from the counter's front to the end
 * wall; and at the bar, from the side wall over its depth, from the waiters'
 * registers to the end of the wooden bar.
 *
 * @returns their parts
 */
function floorBoards(): BoxPart[] {
  const { sink, boards, foot } = TENT;
  const { tarp } = LAYOUT.counter;
  const from = FESTIVAL_FLOOR - sink;
  const to = FESTIVAL_FLOOR + boards.lift;
  const foodFront = -BEER_SET.table.d / 2 - tarp.over - tarp.top;
  const barNear = BAR.near + BEER_SET.table.d;
  const barFar = BAR.far - LAYOUT.bar.lounge.fields * TENT.binder.step;
  /** A stretch of boards, or what is cut out of it: from .. to across and along. */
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
  // the boards are cut out round every post's foot (only round its steel plate: its concrete pad is level
  // with the ground, the boards lie over it)
  const cuts = tentFeet().map(({ at }): Area => ({
    x0: at.x - foot.w / 2 - boards.footGap,
    x1: at.x + foot.w / 2 + boards.footGap,
    z0: at.z - foot.d / 2 - boards.footGap,
    z1: at.z + foot.d / 2 + boards.footGap,
  }));
  /**
   * A stretch of boards without what is cut out of it: the pieces left.
   *
   * @param area - the stretch
   * @returns its pieces
   */
  const pieces = (area: Area): Area[] =>
    cuts.reduce(
      (left, cut) =>
        left.flatMap((piece) => {
          const apart = cut.x1 <= piece.x0 || cut.x0 >= piece.x1 || cut.z1 <= piece.z0 || cut.z0 >= piece.z1;
          const within = { x0: Math.max(piece.x0, cut.x0), x1: Math.min(piece.x1, cut.x1) };
          return apart
            ? [piece]
            : [
                { ...piece, x1: cut.x0 },
                { ...piece, x0: cut.x1 },
                { ...within, z0: piece.z0, z1: cut.z0 },
                { ...within, z0: cut.z1, z1: piece.z1 },
              ].filter((rest) => rest.x1 > rest.x0 && rest.z1 > rest.z0);
        }),
      [area],
    );
  const laid = (name: string, grain: "x" | "z", area: Area): BoxPart[] =>
    pieces(area).map((piece, i) => ({
      ...block(
        `${name}-${i + 1}`,
        "floorBoards",
        { x: (piece.x0 + piece.x1) / 2, y: (from + to) / 2, z: (piece.z0 + piece.z1) / 2 },
        { w: piece.x1 - piece.x0, h: to - from, d: piece.z1 - piece.z0 },
      ),
      grain,
    }));
  return [
    // across the tent, along the counter
    ...laid("floor-boards-food", "x", { x0: TENT.side, x1: TENT.side + TENT.w, z0: foodFront, z1: TENT.end }),
    // along the bar
    ...laid("floor-boards-bar", "z", { x0: TENT.side, x1: BAR.front, z0: barFar, z1: barNear }),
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
 * wall (on the dish trailer's side), the first at the tent's end, the others
 * following on towards the counter; and one alone behind the chicken's
 * tables, turned across them as the E's arms, halfway between the E and the
 * chicken grill.
 *
 * @returns where they stand (their middles)
 */
function whiteSideTables(): Placement[] {
  const { z, gap, sink } = LAYOUT.counter.white;
  const { w, d } = BEER_SET.table;
  const wall = modelBounds(washBasin().filter((p) => p.name === "wash-basin-wall"));
  const far = TENT.end - TENT.canvas - gap;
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
    return {
      name,
      axis,
      parts: [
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
      ],
    };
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
  return [...chickenGrill(), ...gasBottles(), ...grillParts, ...fryerParts, ...foodFridges()];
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
  return {
    axis,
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
    ],
  };
})();

/** The fryer's basket its cook shakes now and then: drawn apart (it is lifted and shaken). */
export const FESTIVAL_FRYER_BASKET: readonly BoxPart[] = fryerBasket(
  0,
  whiteE().fryer.x - LAYOUT.kitchen.fryer.basketApart,
);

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
      // its top under the roof where it is lowest over the post (towards the wall)
      const top = "short" in spot ? beam : FESTIVAL_FLOOR + roofHeight(Math.min(spot.x, spot.x + spot.in.x * post));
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
    ...loungeCloths(near, far, { inner: front - board, outer: front, top: FESTIVAL_FLOOR + h }),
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
  const { across, along, gap, wallGap, endGap } = LAYOUT.cornerBenches;
  const { w, d } = BEER_SET.bench;
  const side = TENT.side + wallGap;
  const back = TENT.end - TENT.d + endGap;
  const grid = Array.from({ length: across }, (_, i) => (i + 1 / 2) * d).flatMap((out) =>
    Array.from({ length: along }, (_, k) => ({ out, on: (k + 1 / 2) * w })),
  );
  // the stretch along the end wall (towards the stage) stands in the corner, the one along the side wall begins
  // before it: so that one reaches further from the corner
  const before = back + across * d + gap;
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
  const { along, wallGap, endGap } = LAYOUT.cornerBenches;
  const benches = TENT.side + wallGap + along * BEER_SET.bench.w;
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

/** The person on the chair: me, working the register. */
const ME_PARTS: BoxPart[] = person();

/** The chair and the person on it, near the box. */
const NEAR_PARTS: BoxPart[] = [...chair(), ...ME_PARTS];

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
    at,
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
  ...boxTable(),
  ...NEAR_PARTS,
  // the second register's chair, nobody on it
  ...chair("second-chair", SECOND_REGISTER.x),
  ...tentCanvas(),
  ...tentFrame(),
  ...tentWindows(),
  ...foodCounter(),
  ...counterBenches(),
  ...returnTable(),
  ...chickenWarmer(),
  ...floorBoards(),
  ...washBasin(),
  ...kitchen(),
  ...dishTrailer(),
  ...drinksBar(),
  ...woodenBar(),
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
  return [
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
})();

/** The beer table sets, the bar's tables and the other registers. */
export const FESTIVAL_REPEATS: readonly FestivalRepeat[] = (() => {
  const quarter = Math.PI / 2;
  return [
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
    { name: "tent-wall-half", parts: sideTarpHalf(), at: sideTarpSpots().halves },
    { name: "tent-wall-closure", parts: sideTarpClosure(), at: sideTarpSpots().closures },
  ];
})();

// ------------------------------------------------------------------ outside

/**
 * What is outside the tent, seen through its open entrances by the counter
 * (cm): `grass` all round (`margin` beyond the tent, `sink` below its floor);
 * before the left entrance a site trailer (`siteTrailer`: `gap` from the
 * wall, dark brown, `l` long along it, `w` wide, its body `h` high with an arched roof
 * `arch` high, clad with upright `board`s (`w` wide, `t` thick, a `gap` between two),
 * `lift` above the ground on four `wheel`s on two axles far apart (one under the door),
 * towards the tent a closed `door` of lighter upright slats (`slats` of them, a `gap`
 * between two, its `handle`) and one `window`, wooden `steps` up to the door (`count`
 * treads `w` wide, `d` deep and `t` thick, reaching `run` out, on two `stringer`s);
 * no stovepipe);
 * on the right, straight from its wall, plain tarmac along the tent, no road but
 * the way into the car park (`driveway`: `w` wide, coming in from `beyond`
 * the stage's end and ending at the kitchen's, but for the street beside the
 * tent, which runs on out to the street across; the lane by the car park has
 * no way out there), joined to it the `carPark` (`w` deep, `d` long, its `lines` `every`
 * apart and `l` long from the driveway) with
 * a `carousel` half on it and half on the lane before it (`x` from the car park's driveway side: its `platform`,
 * `column`, `roof` and valance, `seats` on `poles` round it, `r` out);
 * the tarmac is the street, the parking bays are paved, level with it (all of
 * it as high; `carPark.h` is only the paving's thickness), laid out as on the map: beside the tent the wide street
 * (`bays.gap`), then two `blocks` of `bays` deep enough for two cars one
 * behind the other (`w` deep, each `from` .. `to` along the tent from the
 * stage's end wall towards the kitchen, a way through between the two, lines
 * like the car park's and one along their middle), then a lane, then the car
 * park (`from` .. `to` likewise), only a narrow row of bays at the lane;
 * behind it grass again and, `embankment.gap` on, an `embankment` up to
 * ground `h` higher, rising at `slope` degrees, `reach`ing this far on; a concrete
 * `kerb` (`w` wide, flush: only `over` the paving) along the paving's edges at the tarmac;
 * on the left, behind the site trailer, a stream lower than the ground, aslant
 * to the tent as on the map (`river`: its middle `near` from the side wall at
 * the tent's kitchen end and `far` from it at the stage's, `l` long; `top` wide
 * between its banks' upper edges, `bed` wide at the bottom, `depth` below the
 * ground, the water `water` deep, the ground `under` its bed thick; `trees` on
 * both banks: `count` on each, `out` from the bank's edge, a `trunk` and a
 * `crown` whose `shape` gives its radius `at` each part of its height, each
 * tree up to `vary` bigger or smaller, none on the street across: those stand
 * beside it, their trunks `clear` of it); between the stream and the tent, by
 * the stage's end (as marked on the map), a bigger tree (`round`: `left` of
 * the side wall, `past` the stage's end wall towards the kitchen, its `tree`),
 * beside it, away from the kitchen, a half circle in line with the stream, not
 * with the tent (its middle `off` the tree, its open side towards the tree):
 * a `bench` without a back
 * (`r` to its middle, `w` deep, a wooden `seat` this thick on a concrete
 * `base` `h` high and `in` narrower at both edges) and behind the bench a
 * `hedge` (`r` to its middle, `w` thick, `h` high), both half rings drawn with
 * `steps` points; past the kitchen end a `street` across
 * (`gap` from the tent, `w` wide, its dashed middle line; along its side
 * towards the tent a paved pavement `walk` wide, level like the bays, with a
 * kerb at the street, open only where the street beside the tent joins;
 * between the pavement and the tent and its parking a green strip, across
 * the lane's end too), carried
 * with its pavement over the
 * stream, which runs on beyond it, by a `bridge`: a concrete `deck` this thick
 * under the tarmac, reaching `over` the banks' edges at both ends, and along
 * both its edges a steel `railing` (`h` high with a `mid` rail, `r` round, its
 * posts at most `every` apart, `in` from the street's edge).
 */
const OUTSIDE = {
  grass: { margin: 3000, sink: 1, h: 1 },
  // the tent's gravel reaches this far out past its walls, all round: the posts' concrete pads lie in it, not
  // in the street or the grass
  gravel: { out: 55 },
  siteTrailer: {
    gap: 250,
    l: 650,
    w: 240,
    h: 220,
    arch: 25,
    lift: 55,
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
  river: {
    near: 850,
    far: 2500,
    l: 9000,
    top: 700,
    bed: 300,
    depth: 180,
    water: 25,
    under: 20,
    trees: {
      count: 9,
      out: 120,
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
    left: 1110,
    past: 75,
    off: 340,
    tree: { trunk: { r: 22, h: 340 }, crown: { r: 330, h: 640 } },
    bench: { r: 350, w: 45, base: { h: 40, in: 6 }, seat: 5 },
    hedge: { r: 440, w: 60, h: 120 },
    steps: 24,
  },
  street: { gap: 500, w: 700, h: 0.5, dash: { l: 300, every: 600, w: 12, h: 0.1 }, walk: 200 },
  bridge: { deck: 40, over: 150, railing: { h: 100, mid: 50, r: 2.5, every: 150, in: 10 } },
  driveway: { w: 2080, h: 0.4, beyond: 3000 },
  carPark: { w: 450, from: -270, to: 4000, h: 0.6, lines: { every: 250, l: 430, w: 10, h: 0.1, from: 0 } },
  embankment: { gap: 200, h: 100, slope: 30, reach: 3000 },
  bays: {
    gap: 620,
    w: 880,
    blocks: [
      { from: -280, to: 2470 },
      { from: 2860, to: 4000 },
    ],
  },
  kerb: { w: 12, over: 0.1 },
  carousel: {
    x: 0,
    platform: { r: 450, h: 40 },
    column: { r: 60, h: 300 },
    roof: { r: 480, h: 150, valance: 40 },
    poles: { r: 2, count: 12, out: 360 },
    seats: { r: 28, h: 30, up: 50, foot: 0.7 },
    looks: ["tagRed", "tagBlue", "pennantYellow", "tagGreen"] as BoxMaterial[],
  },
};

/** Half a turn in degrees. */
const HALF_TURN = 180;

/** The ground outside: its top, below the tent's floor. */
const GROUND = FESTIVAL_FLOOR - OUTSIDE.grass.sink;

/**
 * The site trailer before the left entrance (see {@link OUTSIDE}), as in the
 * photo: its dark body with the arched roof, clad with upright boards, on four
 * wheels (one axle under the door, the other as far from its middle); towards
 * the tent its closed door of lighter upright slats with a handle, one
 * window, and wooden steps up to the door.
 *
 * @returns its parts
 */
function siteTrailer(): BoxPart[] {
  const { gap, l, w, h, arch, lift, wheel, door, window, board, steps, arcSteps } = OUTSIDE.siteTrailer;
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

/** Where the driveway and the car park are (x across: from the tent's right wall on). */
const DRIVEWAY = (() => {
  const from = TENT.side + TENT.w;
  return { from, park: from + OUTSIDE.driveway.w };
})();

/** The carousel on the car park, in line with the right entrance, turning slowly about its axis. */
export const FESTIVAL_CAROUSEL: { parts: readonly BoxPart[]; axis: Vec3 } = (() => {
  const { carousel, carPark } = OUTSIDE;
  const { platform, column, roof, poles, seats, looks } = carousel;
  const top = GROUND + carPark.h;
  const axis = { x: DRIVEWAY.park + carousel.x, y: top, z: TENT.end - (OPEN_FIELDS[0] + 1 / 2) * TENT.binder.step };
  const name = (part: string): string => `outside-carousel-${part}`;
  const roofFrom = top + platform.h + column.h;
  return {
    axis,
    parts: [
      {
        kind: "cylinder",
        name: name("platform"),
        material: "tableWood",
        axis: "y",
        radius: platform.r,
        length: platform.h,
        position: { ...axis, y: top + platform.h / 2 },
      },
      {
        kind: "cylinder",
        name: name("column"),
        material: "pennantYellow",
        axis: "y",
        radius: column.r,
        length: column.h,
        position: { ...axis, y: top + platform.h + column.h / 2 },
      },
      {
        kind: "lathe",
        name: name("roof"),
        material: "tagRed",
        axis: "y",
        profile: [
          { r: 0, along: 0 },
          { r: roof.r, along: 0 },
          { r: 0, along: roof.h },
        ],
        position: { ...axis, y: roofFrom },
      },
      {
        kind: "cylinder",
        name: name("roof-valance"),
        material: "pennantYellow",
        axis: "y",
        radius: roof.r,
        length: roof.valance,
        position: { ...axis, y: roofFrom - roof.valance / 2 },
      },
      ...Array.from({ length: poles.count }, (_, k): BoxPart[] => {
        const angle = (k / poles.count) * 2 * Math.PI;
        const at = { x: axis.x + poles.out * Math.cos(angle), z: axis.z + poles.out * Math.sin(angle) };
        return [
          post(name(`pole-${k + 1}`), "chrome", at, top + platform.h, roofFrom - roof.valance, poles.r),
          {
            kind: "lathe",
            name: name(`seat-${k + 1}`),
            material: looks[k % looks.length],
            axis: "y",
            profile: [
              { r: 0, along: 0 },
              { r: seats.r * seats.foot, along: 0 },
              { r: seats.r, along: seats.h },
              { r: 0, along: seats.h },
            ],
            position: { ...at, y: top + platform.h + seats.up },
          },
        ];
      }).flat(),
    ],
  };
})();

/** How fast the carousel turns: turns per second. */
export const FESTIVAL_CAROUSEL_SPIN = 0.08;

/**
 * A tree outside: its trunk and its leafy crown (shaped as
 * `OUTSIDE.river.trees.shape`).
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
function outsideTree(
  name: string,
  at: FloorSpot,
  trunk: { r: number; h: number },
  crown: { r: number; h: number },
): BoxPart[] {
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
      profile: OUTSIDE.river.trees.shape.map((p) => ({ r: p.r * crown.r, along: p.at * crown.h })),
      position: { x: at.x, y: GROUND + trunk.h, z: at.z },
    },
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
  const { left, past, off, tree, bench, hedge, steps } = OUTSIDE.round;
  const at = { x: TENT.side - left, z: TENT.end - TENT.d + past };
  // turned like the stream; the half circle's middle beside the tree, up the stream from it
  const turn = FESTIVAL_RIVER.at.turn ?? 0;
  const middle = { x: at.x - off * Math.sin(turn), z: at.z - off * Math.cos(turn) };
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
 * The stream on the left, behind the site trailer (see `OUTSIDE.river`, as on
 * the map): lower than the ground, between two sloping grass banks, trees on
 * both of them. Its parts round the origin, the stream along z; `at` where
 * it lies and how it is turned, aslant to the tent (nearer to it at the
 * kitchen end).
 */
export const FESTIVAL_RIVER: { parts: readonly BoxPart[]; at: Placement } = (() => {
  const { near, far, l, top, bed, depth, water, under, trees } = OUTSIDE.river;
  const { street } = OUTSIDE;
  const floor = GROUND - depth;
  const at = {
    x: TENT.side - (near + far) / 2,
    y: 0,
    z: TENT_MIDDLE.z,
    turn: Math.atan((far - near) / TENT.d),
  };
  // the street across and its pavement (along the tent), and what the trees keep clear of it
  const road = {
    from: TENT.end + street.gap - street.walk - trees.clear,
    to: TENT.end + street.gap + street.w + trees.clear,
  };
  /**
   * Where along the stream a tree stands: where it is meant to, but not on the street crossing the stream -
   * there it stands beside the street, on the side it is nearer to.
   *
   * @param x - where it stands across the stream
   * @param z - where it is meant to stand along it
   * @returns where it stands along it
   */
  const offStreet = (x: number, z: number): number => {
    const along = (worldZ: number): number => (worldZ - at.z + x * Math.sin(at.turn)) / Math.cos(at.turn);
    const worldZ = at.z - x * Math.sin(at.turn) + z * Math.cos(at.turn);
    const onStreet = worldZ > road.from && worldZ < road.to;
    const nearer = worldZ - road.from < road.to - worldZ ? road.from : road.to;
    return onStreet ? along(nearer) : z;
  };
  const bank = (way: number): BoxPart => ({
    kind: "section",
    name: `outside-river-bank-${way < 0 ? "left" : "right"}`,
    material: "grass",
    thickness: l,
    outline: [
      { x: (way * top) / 2, y: GROUND },
      { x: (way * bed) / 2, y: floor },
      { x: (way * bed) / 2, y: floor - under },
      { x: (way * top) / 2, y: floor - under },
    ],
    position: ORIGIN,
  });
  const tree = (way: number, i: number): BoxPart[] => {
    const size = 1 + trees.vary * Math.sin(i + way);
    const x = way * (top / 2 + trees.out);
    // (those on the one bank between those on the other)
    const z = offStreet(x, -l / 2 + ((i + (way + 2) / 2 / 2) * l) / trees.count);
    return outsideTree(
      `outside-river-tree-${way < 0 ? "left" : "right"}-${i + 1}`,
      { x, z },
      { r: trees.trunk.r * size, h: trees.trunk.h * size },
      { r: trees.crown.r * size, h: trees.crown.h * size },
    );
  };
  return {
    parts: [
      bank(-1),
      bank(1),
      block("outside-river-bed", "gravel", { x: 0, y: floor - under / 2, z: 0 }, { w: bed, h: under, d: l }),
      block("outside-river-water", "water", { x: 0, y: floor + water / 2, z: 0 }, { w: bed, h: water, d: l }),
      // its ends closed
      ...[-1, 1].map((end, k) =>
        block(
          `outside-river-end-${k + 1}`,
          "grass",
          { x: 0, y: GROUND - (depth + under) / 2, z: (end * (l - under)) / 2 },
          { w: top, h: depth + under, d: under },
        ),
      ),
      ...[-1, 1].flatMap((way) => Array.from({ length: trees.count }, (_, i) => tree(way, i)).flat()),
    ],
    at,
  };
})();

/**
 * The bridge carrying the street over the stream (see `OUTSIDE.bridge`): its
 * concrete deck under the tarmac, and a railing along each edge of the street
 * over the trench (the stream crosses aslant: each railing where its edge
 * crosses it).
 *
 * @returns its parts
 */
function streetBridge(): BoxPart[] {
  const { street, bridge, river } = OUTSIDE;
  const { railing } = bridge;
  const turn = FESTIVAL_RIVER.at.turn ?? 0;
  // (the street and, towards the tent, its pavement)
  const streetZ = TENT.end + street.gap + (street.w - street.walk) / 2;
  const wide = street.w + street.walk;
  // how far the trench reaches either side of its middle along the street
  const half = river.top / 2 / Math.cos(turn) + bridge.over;
  const middleAt = (z: number): number => FESTIVAL_RIVER.at.x + (z - FESTIVAL_RIVER.at.z) * Math.tan(turn);
  const edges = [-1, 1].map((way) => {
    const z = streetZ + way * (wide / 2 - railing.in);
    // (the one on the pavement stands on its paving)
    return { z, from: middleAt(z) - half, to: middleAt(z) + half, up: way < 0 ? OUTSIDE.carPark.h : street.h };
  });
  const from = Math.min(...edges.map((edge) => edge.from));
  const to = Math.max(...edges.map((edge) => edge.to));
  const bar = (name: string, x: number, y: number, z: number, length: number, axis: "x" | "y"): BoxPart => ({
    kind: "cylinder",
    name,
    material: "stainless",
    axis,
    radius: railing.r,
    length,
    position: { x, y, z },
  });
  return [
    block(
      "outside-bridge-deck",
      "concrete",
      { x: (from + to) / 2, y: GROUND - bridge.deck / 2, z: streetZ },
      { w: to - from, h: bridge.deck, d: wide },
    ),
    ...edges.flatMap((edge, k): BoxPart[] => {
      const top = GROUND + edge.up;
      const name = `outside-bridge-railing-${k + 1}`;
      const fields = Math.ceil((edge.to - edge.from) / railing.every);
      const middle = (edge.from + edge.to) / 2;
      return [
        bar(`${name}-top`, middle, top + railing.h, edge.z, edge.to - edge.from, "x"),
        bar(`${name}-mid`, middle, top + railing.mid, edge.z, edge.to - edge.from, "x"),
        ...Array.from({ length: fields + 1 }, (_, i) =>
          bar(
            `${name}-post-${i + 1}`,
            edge.from + (i * (edge.to - edge.from)) / fields,
            top + railing.h / 2,
            edge.z,
            railing.h,
            "y",
          ),
        ),
      ];
    }),
  ];
}

/** What is outside the tent (see {@link OUTSIDE}), all but the turning carousel and the stream. */
export const FESTIVAL_OUTSIDE_PARTS: readonly BoxPart[] = (() => {
  const { grass, driveway, carPark, street, bays, kerb, embankment, gravel } = OUTSIDE;
  const gravelY = FESTIVAL_FLOOR - TENT.sink - TENT.floor / 2;
  // where the embankment begins, and how far it runs: from the grass's edge beyond the stage to the green strip
  const bankX = DRIVEWAY.park + carPark.w + embankment.gap;
  const grassFar = TENT.end - TENT.d - grass.margin;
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
  const grassW = TENT.w + 2 * grass.margin + 2 * (DRIVEWAY.park + carPark.w + embankment.gap - TENT.side - TENT.w);
  // the pavement along the street's side towards the tent: its stretches (from .. to across), open only
  // where the street beside the tent joins the street (the lane by the car park ends at the green strip)
  const walkZ = TENT.end + street.gap - street.walk / 2;
  const walks = [
    { from: TENT_MIDDLE.x - grassW / 2, to: DRIVEWAY.from },
    { from: DRIVEWAY.from + bays.gap, to: TENT_MIDDLE.x + grassW / 2 },
  ];
  const grassD = TENT.d + 2 * grass.margin;
  const streetZ = TENT.end + street.gap + street.w / 2;
  const tentFar = TENT.end - TENT.d;
  // (the tarmac ends at the kitchen's end: the green strip and the pavement run on past it)
  const near = TENT.end;
  const far = tentFar - driveway.beyond;
  const parkZ = FESTIVAL_CAROUSEL.axis.z;
  const parkTop = GROUND + carPark.h;
  const carousel = OUTSIDE.carousel.roof.r;
  const lines = Array.from(
    { length: Math.floor(park.d / carPark.lines.every) + 1 },
    (_, k) => park.z - park.d / 2 + k * carPark.lines.every,
  );
  return [
    // the grass all round, the stream's trench cut out of it
    {
      kind: "flat",
      name: "outside-grass",
      material: "grass",
      thickness: grass.h,
      outline: rectangle(grassW, grassD),
      holes: [
        [
          { x: 1, z: 1 },
          { x: 1, z: -1 },
          { x: -1, z: -1 },
          { x: -1, z: 1 },
        ].map((corner) => {
          const along = (corner.z * OUTSIDE.river.l) / 2;
          const across = (corner.x * OUTSIDE.river.top) / 2;
          const turn = FESTIVAL_RIVER.at.turn ?? 0;
          return {
            x: FESTIVAL_RIVER.at.x - TENT_MIDDLE.x + across * Math.cos(turn) + along * Math.sin(turn),
            z: FESTIVAL_RIVER.at.z - TENT_MIDDLE.z - across * Math.sin(turn) + along * Math.cos(turn),
          };
        }),
      ],
      position: { x: TENT_MIDDLE.x, y: GROUND - grass.h / 2, z: TENT_MIDDLE.z },
    },
    // the tent's gravel a little way out past its walls, all round (level with the gravel inside, over the grass
    // and the tarmac beside the tent)
    ...[-1, 1].flatMap((way, k) => [
      block(
        `outside-gravel-side-${k + 1}`,
        "gravel",
        { x: TENT_MIDDLE.x + way * (TENT.w / 2 + gravel.out / 2), y: gravelY, z: TENT_MIDDLE.z },
        { w: gravel.out, h: TENT.floor, d: TENT.d + 2 * gravel.out },
      ),
      block(
        `outside-gravel-end-${k + 1}`,
        "gravel",
        { x: TENT_MIDDLE.x, y: gravelY, z: TENT_MIDDLE.z + way * (TENT.d / 2 + gravel.out / 2) },
        { w: TENT.w, h: TENT.floor, d: gravel.out },
      ),
    ]),
    // the street past the kitchen end, across (over the stream), its dashed middle line
    block(
      "outside-street",
      "asphalt",
      { x: TENT_MIDDLE.x, y: GROUND + street.h / 2, z: streetZ },
      { w: grassW, h: street.h, d: street.w },
    ),
    ...Array.from({ length: Math.floor(grassW / street.dash.every) }, (_, k) =>
      block(
        `outside-street-dash-${k + 1}`,
        "sumupWhite",
        {
          x: TENT_MIDDLE.x - grassW / 2 + (k + 1 / 2) * street.dash.every,
          y: GROUND + street.h + street.dash.h / 2,
          z: streetZ,
        },
        { w: street.dash.l, h: street.dash.h, d: street.dash.w },
      ),
    ),
    ...streetBridge(),
    ...roundBench(),
    ...siteTrailer(),
    block(
      "outside-driveway",
      "asphalt",
      { x: (DRIVEWAY.from + DRIVEWAY.park) / 2, y: GROUND + driveway.h / 2, z: (near + far) / 2 },
      { w: driveway.w, h: driveway.h, d: near - far },
    ),
    ...blocks.flatMap((b, i): BoxPart[] => [
      block(
        `outside-bays-${i + 1}`,
        "paving",
        { x: baysX, y: GROUND + carPark.h / 2, z: b.z },
        { w: bays.w, h: carPark.h, d: b.d },
      ),
      // its bays' lines across, and one along its middle: two cars one behind the other
      ...Array.from({ length: Math.floor(b.d / carPark.lines.every) + 1 }, (_, k) =>
        block(
          `outside-bays-${i + 1}-line-${k + 1}`,
          "sumupWhite",
          { x: baysX, y: parkTop + carPark.lines.h / 2, z: b.z - b.d / 2 + k * carPark.lines.every },
          { w: bays.w - 2 * kerb.w, h: carPark.lines.h, d: carPark.lines.w },
        ),
      ),
      block(
        `outside-bays-${i + 1}-middle`,
        "sumupWhite",
        { x: baysX, y: parkTop + carPark.lines.h / 2, z: b.z },
        { w: carPark.lines.w, h: carPark.lines.h, d: b.d },
      ),
    ]),
    ...walks.flatMap((walk, k): BoxPart[] => [
      block(
        `outside-pavement-${k + 1}`,
        "paving",
        { x: (walk.from + walk.to) / 2, y: GROUND + carPark.h / 2, z: walkZ - kerb.w / 2 },
        { w: walk.to - walk.from, h: carPark.h, d: street.walk - kerb.w },
      ),
      block(
        `outside-pavement-kerb-${k + 1}`,
        "concrete",
        {
          x: (walk.from + walk.to) / 2,
          y: GROUND + (carPark.h + kerb.over) / 2,
          z: walkZ + (street.walk - kerb.w) / 2,
        },
        { w: walk.to - walk.from, h: carPark.h + kerb.over, d: kerb.w },
      ),
    ]),
    // the street beside the tent running on out to the street across, through the green strip and the pavement
    block(
      "outside-driveway-exit",
      "asphalt",
      { x: DRIVEWAY.from + bays.gap / 2, y: GROUND + driveway.h / 2, z: TENT.end + street.gap / 2 },
      { w: bays.gap, h: driveway.h, d: street.gap },
    ),
    ...kerbs.map((at, k) =>
      block(
        `outside-kerb-${k + 1}`,
        "concrete",
        { x: at.x, y: GROUND + (carPark.h + kerb.over) / 2, z: at.z },
        { w: kerb.w, h: carPark.h + kerb.over, d: at.d },
      ),
    ),
    // behind the narrow row grass again, then the embankment up to the higher ground
    {
      kind: "section",
      name: "outside-embankment",
      material: "grass",
      thickness: TENT.end - grassFar,
      outline: [
        { x: bankX, y: GROUND },
        { x: bankX + embankment.reach, y: GROUND },
        { x: bankX + embankment.reach, y: GROUND + embankment.h },
        { x: bankX + embankment.h / Math.tan((embankment.slope * Math.PI) / HALF_TURN), y: GROUND + embankment.h },
      ],
      position: { x: 0, y: 0, z: (TENT.end + grassFar) / 2 },
    },
    block(
      "outside-car-park",
      "paving",
      { x: DRIVEWAY.park + carPark.w / 2, y: GROUND + carPark.h / 2, z: park.z },
      { w: carPark.w, h: carPark.h, d: park.d },
    ),
    // its bays' lines from the driveway, clear of the carousel
    ...lines
      .filter((z) => Math.abs(z - parkZ) > carousel + carPark.lines.every / 2)
      .map((z, k) =>
        block(
          `outside-car-park-line-${k + 1}`,
          "sumupWhite",
          { x: DRIVEWAY.park + kerb.w + carPark.lines.from + carPark.lines.l / 2, y: parkTop + carPark.lines.h / 2, z },
          { w: carPark.lines.l, h: carPark.lines.h, d: carPark.lines.w },
        ),
      ),
  ];
})();
