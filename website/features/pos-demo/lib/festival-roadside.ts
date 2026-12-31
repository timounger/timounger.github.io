/**
 * What stands and lies beside the street past the festival tent, built after
 * the photos and the aerial picture: the traffic light for people on foot at
 * the crossing by the bridge, the drive-in to the home's forecourt that is
 * closed with bollards, and the bus stop before the home. In the scene's
 * centimeters. In all the photos the light is off and shows the cars two
 * lenses; here it runs (see `festival-traffic.ts`), so they get a green one
 * too. Of the bus stop only its platform, sign and marking are to be seen (no shelter),
 * of the bollards one for certain.
 *
 * @module
 */
import type { BoxMaterial, BoxPart } from "./box-model";
import {
  block,
  ellipsoid,
  FESTIVAL_GROUNDS_SPOTS,
  outsideTree,
  plot,
  post,
  type Placement,
  type TurnedParts,
} from "./festival-scene";
import { GUIDE_SIDES } from "./festival-guide-paving";
import { beam, picture, type Spot } from "./festival-shapes";
import { lineAt, PARK_WALK, ribbon, streetAt } from "./festival-survey";

const { ground: GROUND, paved: PAVED, street: STREET } = FESTIVAL_GROUNDS_SPOTS;

/** How high the paving at the drive-in and the bus stop lies: a hair under the kerbs, like the pavements. */
const PAVING_H = 0.6;

/**
 * One pole of the traffic light (cm) in a frame of its own, the street before
 * it (+z): the `pole` with its cap; the signal heads `head`, `off` the pole's
 * axis, for the people and for the cars: their underside `from` up, `h` high,
 * their lenses `ups` from the underside; the `lenses`, their hoods `t` thick
 * and `out` before them, the `figure` on the people's; the cream `box` under
 * them; the yellow `button` at the pole.
 */
const LIGHT = {
  pole: { r: 5, h: 285, cap: { r: 6, h: 3 } },
  head: { w: 24, d: 14, off: 14 },
  people: { from: 215, h: 58, ups: [{ up: 43 }, { up: 15 }] },
  cars: { from: 212, h: 72, ups: [{ up: 60 }, { up: 36 }, { up: 12 }] },
  lenses: { r: 9, t: 1.5 },
  figure: { s: 14, over: 0.1 },
  hood: { w: 21, t: 1.5, out: 12, over: 10 },
  box: { w: 16, h: 22, d: 12, from: 188 },
  button: { w: 10, h: 16, d: 8, from: 95, plate: { r: 3, t: 1 } },
};

/** The yellow button at a pole, in the pole's own frame: its middle so far `up` and `behind` the pole's, `h` high. */
export const LIGHT_BUTTON = {
  up: LIGHT.button.from + LIGHT.button.h / 2,
  behind: LIGHT.pole.r + LIGHT.button.d / 2,
  h: LIGHT.button.h,
};

/** How far the street runs aslant at the crossing (radians). */
const LIGHT_TURN = 0.1;

/** Where the two poles stand, between the plates for the blind either side of the crossing, each turned to the street. */
const LIGHT_AT: readonly Placement[] = [
  { ...GUIDE_SIDES[0].pole, y: PAVED, turn: LIGHT_TURN },
  { ...GUIDE_SIDES[1].pole, y: PAVED, turn: LIGHT_TURN + Math.PI },
];

/** The black-and-white post at the end of the bridge's railing (cm): its bands, one over the other. */
const BRIDGE_POST = { at: { x: -825, z: 2199 }, r: 5, band: 20, count: 5 };

/**
 * The drive-in through the verge (cm): how wide at the pavement (`top`) and at
 * the street (`foot`), its rounded sides drawn in `steps` with a light `kerb`;
 * the bollards across its mouth, so many `posts`, `in` from the pavement, their
 * bands from the ground up.
 */
const DRIVE_IN = {
  top: { from: 4593, to: 5020 },
  foot: { from: 4423, to: 5351 },
  steps: 12,
  kerb: 12,
  bollards: { from: 4683, every: 123, posts: 3, in: 12, r: 5, band: 15, count: 6 },
};

/**
 * The bus stop (cm): its platform along the kerb, `d` deep with the light
 * `kerb`; the `link` from the pavement at its end; the zigzag on the street,
 * between `near` and `far` off the kerb; the sign's `post`, its round `sign`
 * and the `timetable` under it.
 */
const BUS_STOP = {
  from: 5900,
  to: 7600,
  d: 220,
  kerb: 30,
  link: 90,
  zigzag: { from: 6000, to: 7500, step: 125, near: 45, far: 260, w: 12 },
  sign: { at: { x: 5950, z: 1480 }, post: { r: 3, h: 265 }, r: 22, t: 2, gap: 0.2 },
  timetable: { w: 36, h: 50, d: 5, from: 125, edge: 3, sheet: 0.4 },
};

/** What grows in the verge (cm): the trees with their crowns, and the bushes round the bus stop and the drive-in. */
const GREEN = {
  trees: [
    { x: 4290, z: 1160, trunk: { r: 14, h: 260 }, crown: { r: 190, h: 450 } },
    { x: 6560, z: 1210, trunk: { r: 9, h: 230 }, crown: { r: 130, h: 330 } },
    { x: 7170, z: 1240, trunk: { r: 9, h: 230 }, crown: { r: 140, h: 350 } },
  ],
  bushes: [
    { x: 5290, z: 1150, r: 65, h: 110 },
    { x: 5470, z: 1210, r: 80, h: 130 },
    { x: 5680, z: 1150, r: 70, h: 115 },
    { x: 6160, z: 1190, r: 85, h: 140 },
    { x: 6360, z: 1240, r: 75, h: 120 },
    { x: 6800, z: 1250, r: 90, h: 145 },
    { x: 6980, z: 1200, r: 70, h: 115 },
    { x: 7400, z: 1290, r: 90, h: 140 },
  ],
};

/** The bushes' looks, in turns. */
const BUSH_LOOKS: readonly BoxMaterial[] = ["hedge", "leavesDark"];

/** The traffic light at the crossing: its two poles. */
export const FESTIVAL_TRAFFIC_LIGHTS: readonly TurnedParts[] = LIGHT_AT.map((at, i) => ({
  parts: trafficLight(`outside-traffic-light-${i + 1}`),
  at,
}));

/** The drive-in with its bollards, the bus stop, the verge's green and the post at the bridge. */
export const FESTIVAL_ROADSIDE_PARTS: readonly BoxPart[] = [
  ...bands("outside-bridge-post", ["sumupWhite", "rubber"], BRIDGE_POST.at, BRIDGE_POST),
  ...driveIn(),
  ...busStop(),
  ...GREEN.trees.flatMap(({ x, z, trunk, crown }, i) =>
    outsideTree(`outside-verge-tree-${i + 1}`, { x, z }, trunk, crown),
  ),
  ...GREEN.bushes.map(({ x, z, r, h }, i) =>
    ellipsoid(`outside-verge-bush-${i + 1}`, BUSH_LOOKS[i % BUSH_LOOKS.length], { x, y: GROUND, z }, r, h),
  ),
];

/**
 * The pavement's edge towards the street past the car park.
 *
 * @param x - where across the tent
 * @returns how far along the tent it runs there
 */
function walkOuterAt(x: number): number {
  return lineAt(PARK_WALK.outer, x);
}

/**
 * A post painted in bands.
 *
 * @param name - the start of its bands' names
 * @param looks - the bands' two paints, the lowest one's first
 * @param at - where it stands
 * @param size - its measures
 * @param size.r - how thick (its radius)
 * @param size.band - how high one band is
 * @param size.count - how many there are
 * @returns the bands, one on the other
 */
function bands(
  name: string,
  looks: readonly [BoxMaterial, BoxMaterial],
  at: Spot,
  { r, band, count }: { r: number; band: number; count: number },
): BoxPart[] {
  return Array.from({ length: count }, (_, i) =>
    post(`${name}-${i + 1}`, looks[i % looks.length], at, PAVED + i * band, PAVED + (i + 1) * band, r),
  );
}

/**
 * One pole of the traffic light in its own frame, on the ground at 0: before
 * it, towards the street, the head for the people across it; behind it one for
 * each way the cars come from.
 *
 * @param name - the start of its parts' names
 * @returns its parts
 */
function trafficLight(name: string): BoxPart[] {
  const { pole, head, box, button } = LIGHT;
  const { plate } = button;
  return [
    post(`${name}-pole`, "stainless", { x: 0, z: 0 }, 0, pole.h, pole.r),
    post(`${name}-cap`, "rubber", { x: 0, z: 0 }, pole.h, pole.h + pole.cap.h, pole.cap.r),
    ...signalHead(`${name}-people`, { x: 0, z: head.off }, { x: 0, z: 1 }, LIGHT.people, ["rubber", "rubber"]),
    ...(["signalWalkRed", "signalWalkGreen"] as const).map((material, i): BoxPart => {
      const { from, ups } = LIGHT.people;
      const { s, over } = LIGHT.figure;
      const z = head.off + head.d / 2 + LIGHT.lenses.t + over;
      const ends: [Spot, Spot] = [
        { x: -s / 2, z },
        { x: s / 2, z },
      ];
      return picture(`${name}-people-figure-${i + 1}`, material, ends, from + ups[i].up - s / 2, s);
    }),
    ...([-1, 1] as const).flatMap((way, i) =>
      signalHead(
        `${name}-cars-${i + 1}`,
        { x: way * (head.d / 2 + 1), z: -head.off - pole.r },
        { x: way, z: 0 },
        LIGHT.cars,
        ["signalCarsRed", "signalCarsYellow", "signalCarsGreen"],
      ),
    ),
    block(
      `${name}-box`,
      "wallCream",
      { x: 0, y: box.from + box.h / 2, z: pole.r + box.d / 2 },
      { w: box.w, h: box.h, d: box.d },
    ),
    block(
      `${name}-button`,
      "pennantYellow",
      { x: 0, y: button.from + button.h / 2, z: -pole.r - button.d / 2 },
      { w: button.w, h: button.h, d: button.d },
    ),
    {
      kind: "cylinder",
      name: `${name}-button-plate`,
      material: "signalWaiting",
      axis: "z",
      radius: plate.r,
      length: plate.t,
      position: { x: 0, y: button.from + button.h / 2, z: -pole.r - button.d - plate.t / 2 },
    },
  ];
}

/** A signal head's shape (cm): its underside so far up, how high it is, its lenses' middles over its underside. */
interface HeadShape {
  /** How high its underside hangs. */
  from: number;
  /** How high it is. */
  h: number;
  /** Its lenses, from the top down. */
  ups: { up: number }[];
}

/**
 * A black signal head with its lenses, each under a hood.
 *
 * @param name - the start of its parts' names
 * @param at - its middle seen from above
 * @param to - which way it looks: 1 or -1 along one of the two axes
 * @param shape - how high it hangs, how high it is and where its lenses are
 * @param lenses - what its lenses are made of, from the top down
 * @returns its parts
 */
function signalHead(name: string, at: Spot, to: Spot, shape: HeadShape, lenses: readonly BoxMaterial[]): BoxPart[] {
  const { head, lenses: lens, hood } = LIGHT;
  const along = to.x !== 0;
  // (a box that is `w` across the way it looks and `d` along it)
  const size = (w: number, h: number, d: number): { w: number; h: number; d: number } =>
    along ? { w: d, h, d: w } : { w, h, d };
  const before = (by: number): Spot => ({
    x: at.x + to.x * (head.d / 2 + by),
    z: at.z + to.z * (head.d / 2 + by),
  });
  return [
    block(name, "rubber", { ...at, y: shape.from + shape.h / 2 }, size(head.w, shape.h, head.d)),
    ...lenses.flatMap((material, i): BoxPart[] => {
      const y = shape.from + shape.ups[i].up;
      return [
        {
          kind: "cylinder",
          name: `${name}-lens-${i + 1}`,
          material,
          axis: along ? "x" : "z",
          radius: lens.r,
          length: lens.t,
          position: { ...before(lens.t / 2), y },
        },
        block(
          `${name}-hood-${i + 1}`,
          "rubber",
          { ...before(hood.out / 2), y: y + hood.over },
          size(hood.w, hood.t, hood.out),
        ),
      ];
    }),
  ];
}

/**
 * The drive-in from the street through the verge up to the pavement, opening
 * in two curves towards the street, a light kerb along them, and the bollards
 * that close it.
 *
 * @returns its parts
 */
function driveIn(): BoxPart[] {
  const { top, foot, steps, kerb, bollards } = DRIVE_IN;
  // a side's curve from the pavement down to the street, `out` further away from the paving
  const side = (from: number, to: number, out: number): Spot[] => {
    const start = walkOuterAt(from);
    const way = Math.sign(to - from);
    return Array.from({ length: steps + 1 }, (_, k) => {
      const angle = ((k / steps) * Math.PI) / 2;
      const x = to - way * (Math.abs(to - from) - out) * Math.cos(angle);
      const z = start + (streetAt(to) - start - out) * Math.sin(angle);
      return { x, z: Math.min(z, streetAt(x)) };
    });
  };
  const [left, right] = [side(top.from, foot.from, 0), side(top.to, foot.to, 0)];
  return [
    plot("outside-drive-in", "setts", [...left, ...[...right].reverse()], GROUND, PAVING_H),
    ...[
      { curve: left, outer: side(top.from, foot.from, kerb) },
      { curve: right, outer: side(top.to, foot.to, kerb) },
    ].map(({ curve, outer }, i) =>
      plot(`outside-drive-in-kerb-${i + 1}`, "concrete", [...curve, ...outer.reverse()], GROUND, PAVED - GROUND),
    ),
    ...Array.from({ length: bollards.posts }, (_, i) => {
      const x = bollards.from + i * bollards.every;
      const at = { x, z: walkOuterAt(x) + bollards.in };
      return bands(`outside-drive-in-bollard-${i + 1}`, ["vestRed", "sumupWhite"], at, bollards);
    }).flat(),
  ];
}

/**
 * The bus stop: the platform along the kerb with the way to it from the
 * pavement, the zigzag on the street, and the sign with the timetable.
 *
 * @returns its parts
 */
function busStop(): BoxPart[] {
  const { from, to, d, kerb, link, zigzag, sign, timetable } = BUS_STOP;
  const { at } = sign;
  const inner = (x: number): number => streetAt(x) - d;
  const kerbAt = (x: number): number => streetAt(x) - kerb;
  const marks = Array.from({ length: (zigzag.to - zigzag.from) / zigzag.step + 1 }, (_, k): Spot => {
    const x = zigzag.from + k * zigzag.step;
    return { x, z: streetAt(x) + (k % 2 ? zigzag.far : zigzag.near) };
  });
  const foot = GROUND + sign.post.h;
  const face = sign.t / 2 + sign.gap;
  const sheet = timetable.d / 2 + timetable.sheet / 2;
  const middle = PAVED + timetable.from + timetable.h / 2;
  return [
    ribbon("outside-bus-stop", "walkTarmac", [from, to], [inner, kerbAt], GROUND, PAVING_H),
    ribbon("outside-bus-stop-kerb", "concrete", [from, to], [kerbAt, streetAt], GROUND, PAVED - GROUND + STREET.line),
    ribbon("outside-bus-stop-link", "walkTarmac", [from, from + link], [walkOuterAt, inner], GROUND, PAVING_H),
    ...marks
      .slice(1)
      .map((end, k) =>
        beam(
          `outside-bus-stop-zigzag-${k + 1}`,
          "sumupWhite",
          [marks[k], end],
          GROUND + STREET.h,
          STREET.line,
          zigzag.w,
        ),
      ),
    post("outside-bus-stop-post", "stainless", at, PAVED, GROUND + sign.post.h, sign.post.r),
    {
      kind: "cylinder",
      name: "outside-bus-stop-sign",
      material: "tarpGreen",
      axis: "x",
      radius: sign.r,
      length: sign.t,
      position: { x: at.x, y: foot + sign.r, z: at.z },
    },
    // (seen the right way round from both sides)
    ...([1, -1] as const).map((way, i) =>
      picture(
        `outside-bus-stop-sign-face-${i + 1}`,
        "signBusStop",
        [
          { x: at.x + way * face, z: at.z + way * sign.r },
          { x: at.x + way * face, z: at.z - way * sign.r },
        ],
        foot,
        2 * sign.r,
      ),
    ),
    block(
      "outside-bus-stop-timetable",
      "charcoal",
      { x: at.x, y: middle, z: at.z - sign.post.r - timetable.d / 2 },
      { w: timetable.w, h: timetable.h, d: timetable.d },
    ),
    block(
      "outside-bus-stop-timetable-sheet",
      "sumupWhite",
      { x: at.x, y: middle, z: at.z - sign.post.r - timetable.d / 2 - sheet },
      { w: timetable.w - 2 * timetable.edge, h: timetable.h - 2 * timetable.edge, d: timetable.sheet },
    ),
  ];
}
