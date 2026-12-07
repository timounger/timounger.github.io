/**
 * The band's instruments drawn from simple shapes (those without a file of
 * their own), after the band's photos and real ones' measures: the flute, the
 * clarinet, the alto and the baritone saxophone, the flugelhorn (rotary
 * valves), the tenor trombone, the tenor horn and the tuba (both upright,
 * rotary valves). Their tubes widen as real ones do, their bells open and
 * hollow, their tubes as thick as those of the trumpet (drawn in its own
 * module) and the horn from its file.
 *
 * @module
 */
import { type BoxMaterial, type BoxPart, type Vec3 } from "./box-model";
import { ellipsoid } from "./festival-scene";

/** The instruments drawn here. */
export type DrawnInstrument =
  "flute" | "clarinet" | "saxophone" | "baritoneSax" | "flugelhorn" | "trombone" | "tenorHorn" | "tuba";

/** A point of a seated player (cm): `x` to their left, `up` above the seat, `z` forward. */
export interface SeatedPoint {
  /** To the player's left. */
  x: number;
  /** Above the seat. */
  up: number;
  /** Forward. */
  z: number;
}

/** A point a tube runs through, with its radius there. */
type Ring = SeatedPoint & { r: number };

/**
 * A point of an instrument lying flat (cm): `along` its way from where the
 * mouthpiece ends, `out` to the player's right of that way in its plane,
 * `rise` above its plane.
 */
interface PlanePoint {
  /** Along the instrument's way. */
  along: number;
  /** Out to the player's right of its way, in its plane. */
  out: number;
  /** Above its plane. */
  rise?: number;
}

/**
 * A point of an instrument drawn in its own upright plane, as its photo shows
 * it: `along` away from the mouthpiece's tip (out to the player's right as
 * held), `rise` up from it.
 */
interface SidePoint {
  /** Away from the mouthpiece's tip. */
  along: number;
  /** Up from the mouthpiece's tip. */
  rise: number;
}

/**
 * How finely the tubes are drawn: a segment along every `cmPerSegment` (at
 * least `minAlong`, at most `maxAlong`), round them `thin` segments (up to
 * `thinUpTo` cm radius), `middle` ones or `wide` ones (from `wideFrom`).
 */
const DETAIL = {
  cmPerSegment: 1.5,
  minAlong: 2,
  maxAlong: 48,
  thin: 8,
  thinUpTo: 1,
  middle: 14,
  wide: 28,
  wideFrom: 4,
};

/** The wall of an open bell (cm): seen into from the front. */
const BELL_WALL = 0.15;

/** Degrees in half a turn (π). */
const DEGREES_PER_HALF_TURN = 180;

/**
 * The instruments' measures (cm, seated: see {@link SeatedPoint}; tubes
 * through points with their radius `r` there).
 *
 * The flute (silver, 66 cm): held out to the right `from` its crown `to` its
 * foot, `r` round; its `crown`, its `lipPlate` (at a share of its length), its
 * `joints` (rings at shares `t`), its `keys` on top (rings `r` wide, from and
 * to shares), its `rod` beside them.
 *
 * The clarinet (black, 67 cm, silver keys): from the mouth down `way`, its
 * parts each to a length `to` along it: the `mouthpiece` (widening), the
 * `ligature`, the `barrel` (over the body's top), the `body` (a silver ring at
 * its joints: the barrel's end, its `middle`, its end), the `bell` (widening,
 * a silver `ring` at its rim); its `keys` (rings on its front) and `rods`.
 *
 * The alto saxophone (gold, a 12 cm bell): the black `mouthpiece`, the
 * `neck`, the `body`, the `bow` forward, the `bell` up and opening forward;
 * on the body's front its pearl `keys` in brass `cups`, on its left side the
 * `holes`' rims. The
 * baritone: the alto `scale`d about the mouth, `aside` to the left (from
 * `asideBelow` under the mouth on), a `loop` at the neck.
 *
 * The flugelhorn (rotary valves, a 15.5 cm bell), lying flat (see
 * {@link PlanePoint}), tilted `tilt` (radians) down from the mouth: its
 * `mouthpiece` (`length` long), its `mouthPipe` (over the loop's bend at
 * first), `count` upright `valves` (rotors `step` apart from `first`),
 * their `levers` on top reaching out to the right to their pads (for the
 * right hand's fingers from above; their `axle` along them), each valve's
 * bow (`slides`), the long oval `loop` out to the right of the bell's pipe
 * and round into it, the `bell` straight forward.
 *
 * The tenor trombone (a 21.4 cm bell): its `mouthpiece`, the `slide`'s two
 * tubes (the second `apart` from the first) with its `crook` and `braces`
 * (`near` the mouth and where the `hand` holds it), the `bellPipe` back over
 * the left shoulder with its `valve` (and its loop), the `bell` forward beside
 * the slide.
 *
 * The tenor horn and the tuba (upright, rotary valves, bells of 25 and 50
 * cm): their `mouthpiece` and `mouthPipe`, `count` `valves` (rotors facing
 * forward, `step` apart downwards) with `levers` to the right hand and
 * `slides` to the left, the `body` down to the `bow`, the bell's tube up on
 * the right to the `bell` (the tenor horn's tilted to the right, the tuba's
 * straight up), the tuba's big `loop`.
 */
const MEASURES = {
  flute: {
    r: 0.95,
    from: { x: 8, up: 65, z: 10 },
    to: { x: -58, up: 62, z: 13 },
    crown: { r: 1.15, length: 1.6 },
    lipPlate: { at: 0.12, r: 1.3, h: 0.7, lift: 0.5, back: 0.5 },
    joints: { at: [{ t: 0.3 }, { t: 0.86 }], r: 1.1, length: 1.2 },
    keys: { count: 13, from: 0.36, to: 0.83, r: 0.7, depth: 0.35 },
    footKeys: { count: 3, from: 0.89, to: 0.97, r: 0.6, depth: 0.35 },
    rod: { r: 0.18, from: 0.35, to: 0.97, up: 0.7, back: 0.9 },
  },
  clarinet: {
    way: { x: 0, up: -0.8, z: 0.6 },
    mouthpiece: {
      to: 8,
      profile: [
        { s: 0, r: 0.55 },
        { s: 3, r: 1.05 },
        { s: 8, r: 1.3 },
      ],
    },
    ligature: { from: 4.5, to: 6.5, r: 1.38 },
    barrel: { to: 14, r: 1.55 },
    body: { to: 58, r: 1.4, middle: 36 },
    rings: { r: 1.6, length: 0.7 },
    bell: {
      profile: [
        { s: 58, r: 1.5 },
        { s: 61.5, r: 1.75 },
        { s: 64.5, r: 2.4 },
        { s: 67, r: 3.3 },
      ],
      ring: { length: 0.6, r: 3.4 },
    },
    keys: { count: 12, from: 17, to: 55, r: 0.42, depth: 0.25, out: 1.35 },
    rods: { from: 16, to: 56, r: 0.13, out: 1.2, aside: 0.9 },
  },
  saxophone: {
    mouthpiece: [
      { x: 0, up: 64, z: 9, r: 0.65 },
      { x: 0, up: 62.2, z: 12, r: 1 },
      { x: 0, up: 60.5, z: 15, r: 1.05 },
    ],
    neck: [
      { x: 0, up: 60.5, z: 15, r: 0.75 },
      { x: 0.5, up: 59.2, z: 17, r: 0.85 },
      { x: 1.5, up: 56.8, z: 18.6, r: 1 },
      { x: 2.2, up: 53.5, z: 19.2, r: 1.15 },
    ],
    body: [
      { x: 2.2, up: 53.5, z: 19.2, r: 1.25 },
      { x: 3.2, up: 40, z: 19.6, r: 1.75 },
      { x: 4.2, up: 26, z: 19.8, r: 2.25 },
      { x: 4.8, up: 17, z: 19.8, r: 2.6 },
    ],
    bow: [
      { x: 4.8, up: 17, z: 19.8, r: 2.6 },
      { x: 4.8, up: 12.6, z: 20.6, r: 2.8 },
      { x: 4.8, up: 10.4, z: 23.8, r: 3 },
      { x: 4.8, up: 12.2, z: 27, r: 3.15 },
      { x: 4.8, up: 16, z: 28, r: 3.25 },
    ],
    bell: [
      { x: 4.8, up: 16, z: 28, r: 3.25 },
      { x: 4.8, up: 21, z: 28.3, r: 3.5 },
      { x: 4.8, up: 25, z: 29.2, r: 4.1 },
      { x: 4.8, up: 27.6, z: 31, r: 5.2 },
      { x: 4.8, up: 28.8, z: 33.2, r: 6.2 },
    ],
    keys: { count: 6, from: 0.12, to: 0.62, r: 0.55, depth: 0.3, cup: 1, cupDepth: 0.4 },
    holes: { count: 8, from: 0.08, to: 0.92, r: 0.7, grow: 0.8, depth: 0.5 },
    baritone: { scale: 1.6, aside: 8, asideBelow: 8, loop: { r: 3.2, points: 10 } },
  },
  flugelhorn: {
    tilt: 0.25,
    mouthpiece: {
      length: 7,
      profile: [
        { t: 0, r: 1.3 },
        { t: 0.2, r: 0.9 },
        { t: 1, r: 0.55 },
      ],
    },
    mouthPipe: {
      points: [
        { along: 0, out: 0, rise: 1.3 },
        { along: 5, out: 0, rise: 1.3 },
        { along: 12.5, out: 1 },
      ],
      r: 0.55,
    },
    valves: { count: 3, first: 14.5, step: 3, out: 1.5, r: 1.3, length: 3.2, cap: { r: 1, length: 0.4 } },
    levers: {
      rise: 2.3,
      out: 8.5,
      back: 1.5,
      r: 0.2,
      axle: { out: 5.5, from: 12.5, to: 21.5, r: 0.3 },
      pad: { r: 0.75, h: 0.35 },
    },
    // each valve's bow, from its rotor and back (`along` from the rotor's middle): the first and the second straight
    // out, the third's long one forward inside the oval
    slides: {
      bows: [
        [
          { along: -0.6, out: 2.8 },
          { along: -0.6, out: 7.2 },
          { along: 0, out: 7.8 },
          { along: 0.6, out: 7.2 },
          { along: 0.6, out: 2.8 },
        ],
        [
          { along: -0.6, out: 2.8 },
          { along: -0.6, out: 5.8 },
          { along: 0, out: 6.4 },
          { along: 0.6, out: 5.8 },
          { along: 0.6, out: 2.8 },
        ],
        [
          { along: 0.7, out: 2.8 },
          { along: 2.5, out: 4 },
          { along: 9.5, out: 4 },
          { along: 10.9, out: 5.4 },
          { along: 9.5, out: 6.8 },
          { along: 2, out: 6.8 },
          { along: -0.3, out: 5 },
          { along: -0.7, out: 2.8 },
        ],
      ],
      r: 0.5,
    },
    loop: [
      { along: 21.5, out: 1, r: 0.55 },
      { along: 30.5, out: 1, r: 0.55 },
      { along: 34.5, out: 2, r: 0.57 },
      { along: 35.75, out: 4.75, r: 0.58 },
      { along: 34.5, out: 8.75, r: 0.6 },
      { along: 31, out: 10, r: 0.6 },
      { along: 21, out: 10.25, r: 0.62 },
      { along: 8.5, out: 10.25, r: 0.64 },
      { along: 5, out: 9.75, r: 0.65 },
      { along: 2.5, out: 7.25, r: 0.66 },
      { along: 1.5, out: 3.75, r: 0.68 },
      { along: 1.75, out: 0.25, r: 0.7 },
      { along: 3.5, out: -2.25, r: 0.72 },
      { along: 7, out: -2.75, r: 0.75 },
    ],
    bell: [
      { along: 7, out: -2.75, r: 0.75 },
      { along: 10, out: -2.75, r: 1 },
      { along: 15, out: -2.75, r: 1.5 },
      { along: 21, out: -2.75, r: 2.2 },
      { along: 31, out: -2.75, r: 3 },
      { along: 36, out: -2.75, r: 4.2 },
      { along: 39.5, out: -2.75, r: 6 },
      { along: 41.5, out: -2.75, r: 7.75 },
    ],
  },
  trombone: {
    mouthpiece: {
      to: { x: 0, up: 62.9, z: 12.5 },
      profile: [
        { t: 0, r: 1.35 },
        { t: 0.2, r: 0.9 },
        { t: 1, r: 0.6 },
      ],
    },
    slide: { end: { x: 0, up: 35, z: 62 }, r: 0.72, apart: { x: 3.6, up: 0.6, z: -0.3 } },
    crook: { out: 1.9 },
    braces: { near: 0.06, hand: 0.55, r: 0.35 },
    bellPipe: {
      points: [
        { x: 6.5, up: 65.5, z: 9.5 },
        { x: 10.5, up: 66.5, z: 4 },
        { x: 13, up: 66, z: -4 },
        { x: 13.5, up: 64.5, z: -10 },
        { x: 13.5, up: 61.5, z: -11.5 },
        { x: 13.5, up: 58.5, z: -10 },
        { x: 13.5, up: 57.5, z: -4 },
        { x: 13.5, up: 57.5, z: 8 },
      ],
      r: 0.7,
    },
    valve: {
      at: { x: 13.5, up: 61.5, z: 1 },
      r: 1.5,
      length: 3.6,
      loop: [
        { x: 13.5, up: 62.8, z: 2.5 },
        { x: 13.5, up: 64.5, z: -1 },
        { x: 13.5, up: 63, z: -5.5 },
        { x: 13.5, up: 60, z: -3 },
        { x: 13.5, up: 60.2, z: 1 },
      ],
      loopR: 0.6,
    },
    bell: [
      { x: 13.5, up: 57.5, z: 8, r: 0.75 },
      { x: 13.5, up: 57.5, z: 30, r: 1.3 },
      { x: 13.5, up: 57.6, z: 40, r: 2.5 },
      { x: 13.5, up: 57.8, z: 45, r: 4.2 },
      { x: 13.5, up: 58, z: 48.5, r: 7 },
      { x: 13.5, up: 58.2, z: 50.5, r: 10.7 },
    ],
  },
  // the oval tenor horn, drawn in its own plane (see SidePoint), held upright at the player's right, its oval
  // facing the hall: its plane `before` in front of the mouth, leaned forward `slant` more per cm up, all of it
  // `aside` more to the player's right (the bell's pipe beside the face); the mouthpiece and its pipe come from
  // the mouth into the plane over the first `join` out
  tenorHorn: {
    before: 14,
    aside: -5,
    slant: 0.1,
    join: 11,
    mouthpiece: {
      to: { along: 4, rise: -0.8 },
      profile: [
        { t: 0, r: 1.35 },
        { t: 0.2, r: 0.95 },
        { t: 1, r: 0.65 },
      ],
    },
    // from the mouthpiece across the bell's pipe (`out` behind it, on the player's side) and down into the top rotor
    mouthPipe: {
      r: 0.7,
      out: -2,
      points: [
        { along: 4, rise: -0.8 },
        { along: 7.4, rise: -2.2 },
        { along: 10.8, rise: -5 },
        { along: 14.9, rise: -6.5 },
        { along: 18, rise: -7.8 },
        { along: 19.5, rise: -10.5 },
        { along: 19.3, rise: -14.9 },
        { along: 18.3, rise: -18.6 },
        { along: 16.7, rise: -21.7 },
      ],
    },
    // the rotors one above the other from `top`, `step` apart, their axes towards the player; their levers'
    // pads `pad.back` towards the mouthpiece on the player's side, on an axle `axle.back` from the rotors
    valves: {
      count: 4,
      top: { along: 16.7, rise: -21.7 },
      step: 2.4,
      r: 1.15,
      length: 3.5,
      cap: { r: 0.9, length: 0.4 },
    },
    levers: { r: 0.2, back: 5.3, pad: { back: 6.8, r: 0.75, length: 0.35 }, axle: { back: 3.5, r: 0.25 } },
    // the slides' bows: up from the top rotor, down from the next two (the third's `out` before the others)
    slides: {
      r: 0.6,
      bows: [
        {
          out: 0,
          points: [
            { along: 15.8, rise: -21 },
            { along: 13.1, rise: -21 },
            { along: 13.1, rise: -14.3 },
            { along: 11.3, rise: -12.3 },
            { along: 9.5, rise: -14.3 },
            { along: 9.5, rise: -22.4 },
            { along: 15.8, rise: -22.4 },
          ],
        },
        {
          out: 0,
          points: [
            { along: 15.8, rise: -23.8 },
            { along: 13, rise: -25 },
            { along: 13, rise: -35 },
            { along: 12.1, rise: -36.8 },
            { along: 11.2, rise: -35 },
            { along: 11.2, rise: -26 },
            { along: 15.8, rise: -24.6 },
          ],
        },
        {
          out: 1.5,
          points: [
            { along: 15.8, rise: -26.4 },
            { along: 10, rise: -28.2 },
            { along: 10, rise: -34.5 },
            { along: 9.1, rise: -36 },
            { along: 8.2, rise: -34.5 },
            { along: 8.2, rise: -29 },
            { along: 15.8, rise: -27 },
          ],
        },
      ],
    },
    // the oval: from the bottom rotor (`lead`) down into it, then round it (an ellipse round `middle`, `a` across
    // and `b` up, `from` to `to` degrees in steps of `step`) up the outer side, over the top, down the inner one
    oval: {
      r: 0.85,
      lead: [
        { along: 16.7, rise: -30.2 },
        { along: 16.9, rise: -39 },
      ],
      middle: { along: 15.2, rise: -26 },
      a: 9,
      b: 18.9,
      from: -60,
      to: 255,
      step: 15,
    },
    // the bell's pipe from the oval's bottom in and up beside it, widening to the bell; a silver `band` round it
    bell: [
      { along: 12.9, rise: -44.3, r: 1.2 },
      { along: 8.7, rise: -45.1, r: 1.4 },
      { along: 3.1, rise: -41.7, r: 1.7 },
      { along: 1.6, rise: -33.5, r: 1.9 },
      { along: 1.9, rise: -24.2, r: 2.1 },
      { along: 3.7, rise: -13, r: 2.6 },
      { along: 6.8, rise: -3.7, r: 3.4 },
      { along: 10.2, rise: 3.1, r: 4.4 },
      { along: 13.3, rise: 7.9, r: 5.4 },
      { along: 16.9, rise: 13, r: 7 },
      { along: 19.2, rise: 16.4, r: 9 },
      { along: 20.5, rise: 18.1, r: 12.5 },
    ],
    band: { from: { along: 1.85, rise: -24.5 }, to: { along: 1.7, rise: -28 }, r: 2.3 },
  },
  tuba: {
    mouthpiece: {
      to: { x: 0.8, up: 60.8, z: 13 },
      profile: [
        { t: 0, r: 1.6 },
        { t: 0.2, r: 1.15 },
        { t: 1, r: 0.75 },
      ],
    },
    mouthPipe: [
      { x: 0.8, up: 60.8, z: 13, r: 0.8 },
      { x: 2.5, up: 56, z: 18, r: 0.85 },
      { x: 5, up: 50, z: 23, r: 0.9 },
      { x: 7, up: 46, z: 27, r: 1 },
    ],
    valves: { count: 4, x: 7, top: 46, step: 5.5, z: 27, r: 2.4, length: 5.2, cap: { r: 1.8, length: 0.6 } },
    levers: { r: 0.25, from: -2.4, to: { x: -4.5, up: 1, z: 4 }, pad: { r: 0.8, h: 0.45 } },
    slides: { from: 2.4, out: 6, round: 8, half: 1.3, r: 0.8 },
    body: [
      { x: 7, up: 26.8, z: 27, r: 1.4 },
      { x: 7.5, up: 21, z: 27, r: 2.8 },
      { x: 7, up: 16, z: 27, r: 4.2 },
    ],
    bow: [
      { x: 7, up: 16, z: 27, r: 4.2 },
      { x: 4.5, up: 9.5, z: 27, r: 5.2 },
      { x: -5, up: 7.5, z: 26.5, r: 6.2 },
      { x: -15.5, up: 9.5, z: 26, r: 7 },
      { x: -20, up: 16, z: 25.5, r: 7.5 },
    ],
    bell: [
      { x: -20, up: 16, z: 25.5, r: 7.5 },
      { x: -20, up: 34, z: 25.5, r: 8.5 },
      { x: -20, up: 50, z: 25.5, r: 10 },
      { x: -20, up: 63, z: 25.5, r: 12 },
      { x: -20, up: 74, z: 25.5, r: 15 },
      { x: -20, up: 83, z: 25.5, r: 19 },
      { x: -20, up: 89, z: 25.5, r: 23 },
      { x: -20, up: 92, z: 25.5, r: 25 },
    ],
    loop: {
      points: [
        { x: 7, up: 48.5, z: 27 },
        { x: 8, up: 58, z: 27 },
        { x: 12, up: 64, z: 27 },
        { x: 17, up: 60, z: 27 },
        { x: 18, up: 48, z: 27 },
        { x: 17, up: 36, z: 27 },
        { x: 15, up: 30, z: 27 },
      ],
      r: 1.6,
    },
  },
} as const;

/**
 * Draws one of the band's instruments as its player holds it.
 *
 * @param kind - which
 * @param name - the start of its parts' names
 * @param at - a seated point as a point of the scene
 * @param mouth - where it is blown (seated)
 * @returns its parts
 */
export function drawnInstrument(
  kind: DrawnInstrument,
  name: string,
  at: (q: SeatedPoint) => Vec3,
  mouth: SeatedPoint,
): BoxPart[] {
  const draw = new Drawing(name, at);
  switch (kind) {
    case "flute":
      flute(draw);
      break;
    case "clarinet":
      clarinet(draw, mouth);
      break;
    case "saxophone":
    case "baritoneSax":
      saxophone(draw, kind === "baritoneSax");
      break;
    case "flugelhorn":
      flugelhorn(draw, mouth);
      break;
    case "trombone":
      trombone(draw, mouth);
      break;
    case "tenorHorn":
      tenorHorn(draw, mouth);
      break;
    default:
      tuba(draw, mouth);
  }
  return draw.parts;
}

/** Collects an instrument's parts, named after it, placed in the scene. */
class Drawing {
  readonly parts: BoxPart[] = [];

  /**
   * Starts an instrument.
   *
   * @param name - the start of its parts' names
   * @param at - a seated point as a point of the scene
   */
  constructor(
    private readonly name: string,
    readonly at: (q: SeatedPoint) => Vec3,
  ) {}

  /**
   * A tube widening (or narrowing) through its rings.
   *
   * @param part - its name (after the instrument's)
   * @param material - its look
   * @param rings - its points with their radii
   * @param wall - drawn hollow with this wall (an open bell)
   */
  tube(part: string, material: BoxMaterial, rings: readonly Ring[], wall?: number): void {
    const radii = rings.map((q) => q.r);
    let length = 0;
    for (let k = 1; k < rings.length; k++) length += distance(rings[k - 1], rings[k]);
    const widest = Math.max(...radii);
    let round = DETAIL.middle;
    if (widest <= DETAIL.thinUpTo) round = DETAIL.thin;
    else if (widest >= DETAIL.wideFrom) round = DETAIL.wide;
    const evenly = radii.every((r) => r === radii[0]);
    this.parts.push({
      kind: "tube",
      name: `${this.name}-${part}`,
      material,
      radius: radii[0],
      ...(evenly ? {} : { radii }),
      ...(wall ? { wall } : {}),
      points: rings.map((q) => this.at(q)),
      position: { x: 0, y: 0, z: 0 },
      segments: {
        along: Math.min(Math.max(Math.round(length / DETAIL.cmPerSegment), DETAIL.minAlong), DETAIL.maxAlong),
        round,
      },
    });
  }

  /**
   * A tube of one radius through seated points.
   *
   * @param part - its name (after the instrument's)
   * @param material - its look
   * @param points - its points
   * @param r - its radius
   * @param wall - drawn hollow with this wall
   */
  pipe(part: string, material: BoxMaterial, points: readonly SeatedPoint[], r: number, wall?: number): void {
    this.tube(
      part,
      material,
      points.map((q) => ({ ...q, r })),
      wall,
    );
  }

  /**
   * A short ring standing out from a surface (a key, a hole's rim).
   *
   * @param part - its name
   * @param material - its look
   * @param from - where it stands
   * @param out - the way it stands out
   * @param r - its radius
   * @param depth - how far it stands out
   */
  ring(part: string, material: BoxMaterial, from: SeatedPoint, out: SeatedPoint, r: number, depth: number): void {
    this.pipe(part, material, [from, along(from, out, depth)], r);
  }

  /**
   * A cylinder lying across (x), standing upright (y) or facing forward (z)
   * (a valve's rotor, a cap).
   *
   * @param part - its name
   * @param material - its look
   * @param axis - its axis
   * @param r - its radius
   * @param length - its length
   * @param middle - its middle
   */
  cylinder(
    part: string,
    material: BoxMaterial,
    axis: "x" | "y" | "z",
    r: number,
    length: number,
    middle: SeatedPoint,
  ): void {
    this.parts.push({
      kind: "cylinder",
      name: `${this.name}-${part}`,
      material,
      axis,
      radius: r,
      length,
      position: this.at(middle),
    });
  }

  /**
   * A small flat knob (a lever's pad).
   *
   * @param part - its name
   * @param material - its look
   * @param bottom - its bottom
   * @param r - its radius
   * @param h - its height
   */
  knob(part: string, material: BoxMaterial, bottom: SeatedPoint, r: number, h: number): void {
    this.parts.push(ellipsoid(`${this.name}-${part}`, material, this.at(bottom), r, h));
  }
}

/**
 * The flute: silver, held out to the right, its keys on top.
 *
 * @param draw - the drawing
 */
function flute(draw: Drawing): void {
  const { r, from, to, crown, lipPlate, joints, keys, footKeys, rod } = MEASURES.flute;
  const axis = (t: number): SeatedPoint => mix(from, to, t);
  const way = unit(minus(to, from));
  const up = { x: 0, up: 1, z: 0 };
  draw.pipe("body", "chrome", [from, to], r);
  draw.pipe("crown", "chrome", [along(from, way, -crown.length), from], crown.r);
  draw.knob(
    "lip-plate",
    "chrome",
    plus(axis(lipPlate.at), { x: 0, up: lipPlate.lift, z: -lipPlate.back }),
    lipPlate.r,
    lipPlate.h,
  );
  joints.at.forEach(({ t }, k) =>
    draw.pipe(`joint-${k + 1}`, "chrome", [axis(t), along(axis(t), way, joints.length)], joints.r),
  );
  for (const [set, label] of [
    [keys, "key"],
    [footKeys, "foot-key"],
  ] as const) {
    for (let k = 0; k < set.count; k++) {
      const t = spread(set, k);
      draw.ring(`${label}-${k + 1}`, "chrome", along(axis(t), up, r), up, set.r, set.depth);
    }
  }
  const beside = { x: 0, up: rod.up, z: -rod.back };
  draw.pipe("rod", "chrome", [plus(axis(rod.from), beside), plus(axis(rod.to), beside)], rod.r);
}

/**
 * The clarinet: black, slanting down from the mouth, silver keys on its front.
 *
 * @param draw - the drawing
 * @param mouth - where it is blown
 */
function clarinet(draw: Drawing, mouth: SeatedPoint): void {
  const { way: slant, mouthpiece, ligature, barrel, body, rings, bell, keys, rods } = MEASURES.clarinet;
  const way = unit(slant);
  const axis = (s: number): SeatedPoint => along(mouth, way, s);
  const profile = (steps: readonly { s: number; r: number }[]): Ring[] => steps.map((q) => ({ ...axis(q.s), r: q.r }));
  // its front: square to it, forward and up
  const front = unit({ x: 0, up: -way.z, z: -way.up });
  const side = { x: 1, up: 0, z: 0 };
  draw.tube("mouthpiece", "black", profile(mouthpiece.profile));
  draw.pipe("ligature", "chrome", [axis(ligature.from), axis(ligature.to)], ligature.r);
  draw.pipe("barrel", "black", [axis(mouthpiece.to), axis(barrel.to)], barrel.r);
  // the body from the mouthpiece on, the barrel a thicker sleeve over its top
  draw.pipe("body", "black", [axis(mouthpiece.to), axis(body.to)], body.r);
  [barrel.to, body.middle, body.to].forEach((s, k) =>
    draw.pipe(`ring-${k + 1}`, "chrome", [axis(s - rings.length / 2), axis(s + rings.length / 2)], rings.r),
  );
  draw.tube("bell", "black", profile(bell.profile), BELL_WALL);
  const end = bell.profile[bell.profile.length - 1].s;
  draw.pipe("bell-ring", "chrome", [axis(end - bell.ring.length), axis(end)], bell.ring.r, BELL_WALL);
  for (let k = 0; k < keys.count; k++) {
    draw.ring(`key-${k + 1}`, "chrome", along(axis(spread(keys, k)), front, keys.out), front, keys.r, keys.depth);
  }
  for (const [k, sign] of [1, -1].entries()) {
    const off = (s: number): SeatedPoint => plus(along(axis(s), front, rods.out), scaled(side, sign * rods.aside));
    draw.pipe(`rod-${k + 1}`, "chrome", [off(rods.from), off(rods.to)], rods.r);
  }
}

/**
 * The alto (or the baritone) saxophone: gold, a black mouthpiece, its bell
 * in front of the body opening forward, pearl keys down its front.
 *
 * @param draw - the drawing
 * @param big - the baritone
 */
function saxophone(draw: Drawing, big: boolean): void {
  const { mouthpiece, neck, body, bow, bell, keys, holes, baritone: bigger } = MEASURES.saxophone;
  const size = big ? bigger.scale : 1;
  const place = (q: SeatedPoint): SeatedPoint => (big ? baritone(q) : q);
  const sized = (rings: readonly Ring[]): Ring[] => rings.map((q) => ({ ...place(q), r: q.r * size }));
  draw.tube("mouthpiece", "black", sized(mouthpiece));
  draw.tube("neck", "brass", sized(neck));
  draw.tube("body", "brass", sized(body));
  draw.tube("bow", "brass", sized(bow));
  draw.tube("bell", "brass", sized(bell), BELL_WALL);
  // along the body (straight enough between its first and last point)
  const top = body[0];
  const bottom = body[body.length - 1];
  const rAt = (t: number): number => (top.r + (bottom.r - top.r) * t) * size;
  const forward = { x: 0, up: 0, z: 1 };
  const left = { x: 1, up: 0, z: 0 };
  for (let k = 0; k < keys.count; k++) {
    const t = spread(keys, k);
    const on = along(place(mix(top, bottom, t)), forward, rAt(t));
    draw.ring(`cup-${k + 1}`, "brass", on, forward, keys.cup * size, keys.cupDepth * size);
    draw.ring(`key-${k + 1}`, "sumupWhite", on, forward, keys.r * size, (keys.cupDepth + keys.depth) * size);
  }
  for (let k = 0; k < holes.count; k++) {
    const t = spread(holes, k);
    const on = along(place(mix(top, bottom, t)), left, rAt(t));
    draw.ring(`hole-${k + 1}`, "brass", on, left, (holes.r + holes.grow * t) * size, holes.depth * size);
  }
  if (big) {
    // the baritone's loop at the top of its body
    const start = place(top);
    const loop = Array.from({ length: bigger.loop.points + 1 }, (_, k) => {
      const angle = (k / bigger.loop.points) * 2 * Math.PI;
      return {
        x: start.x + bigger.loop.r * Math.sin(angle),
        up: start.up + bigger.loop.r * (1 - Math.cos(angle)),
        z: start.z,
      };
    });
    draw.pipe("loop", "brass", loop, top.r * size);
  }
}

/**
 * The flugelhorn with rotary valves, as the band plays it: lying flat,
 * tilted down from the mouth; the long oval of its tube out to the right of
 * the bell's straight pipe, the rotors upright inside it with a bow at each,
 * their levers on top reaching out to the right to their pads (pressed by
 * the right hand's fingers from above).
 *
 * @param draw - the drawing
 * @param mouth - where it is blown
 */
function flugelhorn(draw: Drawing, mouth: SeatedPoint): void {
  const { tilt, mouthpiece, mouthPipe, valves, levers, slides, loop, bell } = MEASURES.flugelhorn;
  const way = { x: 0, up: -Math.sin(tilt), z: Math.cos(tilt) };
  const right = { x: -1, up: 0, z: 0 };
  const rise = { x: 0, up: Math.cos(tilt), z: Math.sin(tilt) };
  const start = along(mouth, way, mouthpiece.length);
  const on = (q: PlanePoint): SeatedPoint => along(along(along(start, way, q.along), right, q.out), rise, q.rise ?? 0);
  const rings = (points: readonly (PlanePoint & { r: number })[]): Ring[] => points.map((q) => ({ ...on(q), r: q.r }));
  draw.tube("mouthpiece", "chrome", towards(mouth, start, mouthpiece.profile));
  draw.pipe("mouth-pipe", "brass", mouthPipe.points.map(on), mouthPipe.r);
  for (let k = 0; k < valves.count; k++) {
    const at = valves.first + k * valves.step;
    const middle = on({ along: at, out: valves.out });
    draw.cylinder(`valve-${k + 1}`, "brass", "y", valves.r, valves.length, middle);
    for (const [side, sign] of [
      ["top", 1],
      ["bottom", -1],
    ] as const) {
      const cap = on({ along: at, out: valves.out, rise: (sign * (valves.length + valves.cap.length)) / 2 });
      draw.cylinder(`valve-${k + 1}-cap-${side}`, "brass", "y", valves.cap.r, valves.cap.length, cap);
    }
    const pad = on({ along: at - levers.back, out: levers.out, rise: levers.rise });
    draw.pipe(
      `lever-${k + 1}`,
      "brass",
      [on({ along: at, out: valves.out + valves.r, rise: levers.rise }), pad],
      levers.r,
    );
    draw.knob(`lever-${k + 1}-pad`, "brass", pad, levers.pad.r, levers.pad.h);
    const bow = slides.bows[k].map((q) => on({ ...q, along: at + q.along }));
    draw.pipe(`slide-${k + 1}`, "brass", bow, slides.r);
  }
  const { axle } = levers;
  draw.pipe(
    "lever-axle",
    "brass",
    [
      on({ along: axle.from, out: axle.out, rise: levers.rise }),
      on({ along: axle.to, out: axle.out, rise: levers.rise }),
    ],
    axle.r,
  );
  draw.tube("loop", "brass", rings(loop));
  draw.tube("bell", "brass", rings(bell), BELL_WALL);
}

/**
 * The tenor trombone: its slide forward and down (two tubes side by side, a
 * crook at the end, braces across), the bell's tube back over the left
 * shoulder (its valve there) and forward to the bell beside the slide.
 *
 * @param draw - the drawing
 * @param mouth - where it is blown
 */
function trombone(draw: Drawing, mouth: SeatedPoint): void {
  const { mouthpiece, slide, crook, braces, bellPipe, valve, bell } = MEASURES.trombone;
  draw.tube("mouthpiece", "chrome", towards(mouth, mouthpiece.to, mouthpiece.profile));
  const start = mouthpiece.to;
  const second = (q: SeatedPoint): SeatedPoint => plus(q, slide.apart);
  draw.pipe("slide", "chrome", [start, slide.end], slide.r);
  draw.pipe("slide-back", "chrome", [second(start), second(slide.end)], slide.r);
  // the crook round the end, out beyond it
  const way = unit(minus(slide.end, start));
  const middle = mix(slide.end, second(slide.end), 1 / 2);
  draw.pipe(
    "crook",
    "chrome",
    [
      slide.end,
      along(slide.end, way, crook.out / 2),
      along(middle, way, crook.out),
      along(second(slide.end), way, crook.out / 2),
      second(slide.end),
    ],
    slide.r,
  );
  [braces.near, braces.hand].forEach((t, k) => {
    const on = mix(start, slide.end, t);
    draw.pipe(`brace-${k + 1}`, "chrome", [on, second(on)], braces.r);
  });
  draw.pipe("bell-pipe", "brass", [second(start), ...bellPipe.points], bellPipe.r);
  draw.cylinder("valve", "brass", "x", valve.r, valve.length, valve.at);
  draw.pipe("valve-loop", "brass", valve.loop, valve.loopR);
  draw.tube("bell", "brass", bell, BELL_WALL);
}

/**
 * The oval tenor horn, after a photo of one: upright at the player's right,
 * its oval facing the hall; the mouthpiece's pipe across the bell's pipe and
 * down into the four rotors stacked in the tall oval (their levers' pads on
 * the player's side, under the right hand's fingers), the slides' bows up and
 * down from them; the oval round them down to its bottom, the bell's pipe
 * from there up beside it, nearer the mouth, the bell high above.
 *
 * @param draw - the drawing
 * @param mouth - where it is blown
 */
function tenorHorn(draw: Drawing, mouth: SeatedPoint): void {
  const { before, aside, slant, join, mouthpiece, mouthPipe, valves, levers, slides, oval, bell, band } =
    MEASURES.tenorHorn;
  // a point of its plane as a seated one, `out` of the plane (towards the hall), coming from the mouth over
  // the first `join` out if it is the mouthpiece's (first straight forward, then out to the side)
  const place = (q: SidePoint, out = 0, toMouth = false): SeatedPoint => {
    const share = toMouth ? Math.min(q.along / join, 1) : 1;
    return {
      x: mouth.x + share * (aside - q.along),
      up: mouth.up + q.rise,
      z: mouth.z + Math.sqrt(share) * (before + slant * q.rise + out),
    };
  };
  const tip = place({ along: 0, rise: 0 }, 0, true);
  draw.tube("mouthpiece", "chrome", towards(tip, place(mouthpiece.to, 0, true), mouthpiece.profile));
  // its pipe out before the bell's, back into the plane at the rotor
  const last = mouthPipe.points.length - 1;
  draw.pipe(
    "mouth-pipe",
    "brass",
    mouthPipe.points.map((q, k) => place(q, k === last ? 0 : mouthPipe.out, true)),
    mouthPipe.r,
  );
  const rotor = (k: number): SidePoint => ({ along: valves.top.along, rise: valves.top.rise - k * valves.step });
  const face = -(valves.length / 2 + valves.cap.length);
  for (let k = 0; k < valves.count; k++) {
    const middle = rotor(k);
    draw.cylinder(`valve-${k + 1}`, "brass", "z", valves.r, valves.length, place(middle));
    draw.cylinder(
      `valve-${k + 1}-cap`,
      "chrome",
      "z",
      valves.cap.r,
      valves.cap.length,
      place(middle, face + valves.cap.length / 2),
    );
    const pad = { along: middle.along - levers.pad.back, rise: middle.rise };
    draw.pipe(`lever-${k + 1}`, "chrome", [place(middle, face), place(pad, face)], levers.r);
    draw.cylinder(`lever-${k + 1}-pad`, "sumupWhite", "z", levers.pad.r, levers.pad.length, place(pad, face));
  }
  const axle = (k: number): SeatedPoint => place({ ...rotor(k), along: valves.top.along - levers.axle.back }, face);
  draw.pipe("lever-axle", "chrome", [axle(0), axle(valves.count - 1)], levers.axle.r);
  slides.bows.forEach((bow, k) =>
    draw.pipe(
      `slide-${k + 1}`,
      "brass",
      bow.points.map((q) => place(q, bow.out)),
      slides.r,
    ),
  );
  const round: SidePoint[] = [];
  for (let degrees = oval.from; degrees <= oval.to; degrees += oval.step) {
    const angle = (degrees / DEGREES_PER_HALF_TURN) * Math.PI;
    round.push({
      along: oval.middle.along + oval.a * Math.cos(angle),
      rise: oval.middle.rise + oval.b * Math.sin(angle),
    });
  }
  draw.pipe(
    "oval",
    "brass",
    [rotor(valves.count - 1), ...oval.lead, ...round].map((q) => place(q)),
    oval.r,
  );
  draw.tube(
    "bell",
    "brass",
    bell.map((q) => ({ ...place(q), r: q.r })),
    BELL_WALL,
  );
  draw.pipe("bell-band", "chrome", [place(band.from), place(band.to)], band.r);
}

/**
 * The tuba: upright, its rotary valves facing forward (the right hand on
 * their levers, their slides out to the left), its body down to the bow and
 * the bell's tube straight up on the right.
 *
 * @param draw - the drawing
 * @param mouth - where it is blown
 */
function tuba(draw: Drawing, mouth: SeatedPoint): void {
  const { mouthpiece, mouthPipe, valves, levers, slides, body, bow, bell, loop } = MEASURES.tuba;
  draw.tube("mouthpiece", "chrome", towards(mouth, mouthpiece.to, mouthpiece.profile));
  draw.tube("mouth-pipe", "brass", mouthPipe);
  for (let k = 0; k < valves.count; k++) {
    const middle = { x: valves.x, up: valves.top - k * valves.step, z: valves.z };
    draw.cylinder(`valve-${k + 1}`, "brass", "z", valves.r, valves.length, middle);
    draw.cylinder(`valve-${k + 1}-cap`, "chrome", "z", valves.cap.r, valves.cap.length, {
      ...middle,
      z: middle.z + (valves.length + valves.cap.length) / 2,
    });
    const lever = { x: middle.x + levers.from, up: middle.up, z: middle.z };
    const pad = plus(lever, levers.to);
    draw.pipe(`lever-${k + 1}`, "chrome", [lever, pad], levers.r);
    draw.knob(`lever-${k + 1}-pad`, "sumupWhite", pad, levers.pad.r, levers.pad.h);
    const x = middle.x + slides.from;
    const { up, z } = middle;
    draw.pipe(
      `slide-${k + 1}`,
      "brass",
      [
        { x, up: up + slides.half, z },
        { x: x + slides.out, up: up + slides.half, z },
        { x: x + slides.round, up, z },
        { x: x + slides.out, up: up - slides.half, z },
        { x, up: up - slides.half, z },
      ],
      slides.r,
    );
  }
  draw.tube("body", "brass", body);
  draw.tube("bow", "brass", bow);
  draw.tube("bell", "brass", bell, BELL_WALL);
  draw.pipe("loop", "brass", loop.points, loop.r);
}

/**
 * A mouthpiece's rings from the mouth towards where it ends.
 *
 * @param mouth - where it starts
 * @param to - where it ends
 * @param profile - its radius at shares of the way
 * @returns its rings
 */
function towards(mouth: SeatedPoint, to: SeatedPoint, profile: readonly { t: number; r: number }[]): Ring[] {
  return profile.map((q) => ({ ...mix(mouth, to, q.t), r: q.r }));
}

/**
 * The share of the way of one of a row of evenly spread things.
 *
 * @param row - the row
 * @param row.count - how many
 * @param row.from - the first one's share
 * @param row.to - the last one's share
 * @param k - which (from 0)
 * @returns its share
 */
function spread(row: { count: number; from: number; to: number }, k: number): number {
  return row.from + ((row.to - row.from) * k) / (row.count - 1);
}

/**
 * A point of the alto saxophone where the baritone's is: scaled about the
 * mouth, beside the leg (the neck bending there).
 *
 * @param q - the alto's point
 * @returns the baritone's
 */
function baritone(q: SeatedPoint): SeatedPoint {
  const { scale, aside, asideBelow } = MEASURES.saxophone.baritone;
  const mouth = MEASURES.saxophone.mouthpiece[0];
  // beside the leg from `asideBelow` under the mouth on, the neck bending there
  const beside = aside * Math.min(Math.max((mouth.up - q.up) / asideBelow, 0), 1);
  return {
    x: mouth.x + (q.x - mouth.x) * scale + beside,
    up: mouth.up + (q.up - mouth.up) * scale,
    z: mouth.z + (q.z - mouth.z) * scale,
  };
}

/**
 * The sum of two points.
 *
 * @param a - the one
 * @param b - the other
 * @returns a + b
 */
function plus(a: SeatedPoint, b: SeatedPoint): SeatedPoint {
  return { x: a.x + b.x, up: a.up + b.up, z: a.z + b.z };
}

/**
 * The difference of two points.
 *
 * @param a - the one
 * @param b - the other
 * @returns a - b
 */
function minus(a: SeatedPoint, b: SeatedPoint): SeatedPoint {
  return { x: a.x - b.x, up: a.up - b.up, z: a.z - b.z };
}

/**
 * A way scaled.
 *
 * @param a - the way
 * @param s - by how much
 * @returns a × s
 */
function scaled(a: SeatedPoint, s: number): SeatedPoint {
  return { x: a.x * s, up: a.up * s, z: a.z * s };
}

/**
 * The point some way along from another.
 *
 * @param from - where it starts
 * @param way - the way (of length 1)
 * @param s - how far
 * @returns the point
 */
function along(from: SeatedPoint, way: SeatedPoint, s: number): SeatedPoint {
  return plus(from, scaled(way, s));
}

/**
 * The point a share of the way from one point to another.
 *
 * @param a - the start
 * @param b - the end
 * @param t - the share
 * @returns the point
 */
function mix(a: SeatedPoint, b: SeatedPoint, t: number): SeatedPoint {
  return plus(a, scaled(minus(b, a), t));
}

/**
 * How far apart two points are.
 *
 * @param a - the one
 * @param b - the other
 * @returns the distance
 */
function distance(a: SeatedPoint, b: SeatedPoint): number {
  return Math.hypot(a.x - b.x, a.up - b.up, a.z - b.z);
}

/**
 * A way of length 1.
 *
 * @param a - the way
 * @returns it, of length 1
 */
function unit(a: SeatedPoint): SeatedPoint {
  return scaled(a, 1 / Math.hypot(a.x, a.up, a.z));
}
