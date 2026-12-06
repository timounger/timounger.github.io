/**
 * The band's instruments drawn from simple shapes (those without a file of
 * their own), after the band's photos and real ones' measures: the flute, the
 * clarinet, the alto and the baritone saxophone, the flugelhorn (rotary
 * valves), the tenor trombone, the tenor horn and the tuba (both upright,
 * rotary valves). Their tubes widen as real ones do, their bells open and
 * hollow, their tubes as thick as those of the trumpet and the horn from
 * their files.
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
 * The flugelhorn (rotary valves, a 15.5 cm bell): its `mouthpiece` and
 * `mouthPipe`, `count` `valves` across (rotors `step` apart from `first`),
 * their `levers` up to the right hand's fingers and their `slides` under
 * them, the `loop` through to the `bell` forward.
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
    mouthpiece: {
      to: { x: 0, up: 63.3, z: 16.5 },
      profile: [
        { t: 0, r: 1.3 },
        { t: 0.2, r: 0.9 },
        { t: 1, r: 0.55 },
      ],
    },
    mouthPipe: { to: { x: 0, up: 61.2, z: 25 }, r: 0.55 },
    valves: { count: 3, up: 60.5, first: 26.5, step: 3.5, r: 1.45, length: 3.6, cap: { r: 1.1, length: 0.4 } },
    levers: { r: 0.18, x: -1.5, to: { x: -0.8, up: 63, back: 1.5 }, pad: { r: 0.6, h: 0.35 } },
    slides: { x: 0.8, top: 59.2, bottom: 55, half: 0.7, r: 0.45 },
    loop: [
      { x: 0, up: 60.5, z: 35.5, r: 0.55 },
      { x: 0, up: 60, z: 39, r: 0.55 },
      { x: 0, up: 57.5, z: 41, r: 0.57 },
      { x: 0, up: 54.5, z: 39, r: 0.6 },
      { x: 0, up: 54, z: 30, r: 0.62 },
      { x: 0, up: 54, z: 20, r: 0.65 },
      { x: 0, up: 52.5, z: 16.5, r: 0.7 },
      { x: 0, up: 50, z: 18.5, r: 0.75 },
      { x: 0, up: 49.5, z: 28, r: 0.85 },
    ],
    bell: [
      { x: 0, up: 49.5, z: 28, r: 0.85 },
      { x: 0, up: 49.8, z: 38, r: 1.6 },
      { x: 0, up: 50.2, z: 44, r: 2.8 },
      { x: 0, up: 50.6, z: 48, r: 4.8 },
      { x: 0, up: 51, z: 50.5, r: 7.8 },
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
  tenorHorn: {
    mouthpiece: {
      to: { x: 0.5, up: 61.2, z: 13.5 },
      profile: [
        { t: 0, r: 1.35 },
        { t: 0.2, r: 0.95 },
        { t: 1, r: 0.65 },
      ],
    },
    mouthPipe: [
      { x: 0.5, up: 61.2, z: 13.5, r: 0.65 },
      { x: 1.5, up: 57, z: 18, r: 0.7 },
      { x: 3, up: 51, z: 22, r: 0.75 },
      { x: 4.5, up: 47, z: 24, r: 0.8 },
    ],
    valves: { count: 4, x: 4.5, top: 46, step: 4.4, z: 24, r: 1.9, length: 4.2, cap: { r: 1.4, length: 0.5 } },
    levers: { r: 0.2, from: -1.9, to: { x: -2, up: 1, z: 4 }, pad: { r: 0.7, h: 0.4 } },
    slides: { from: 1.9, out: 5.5, round: 6.5, half: 1, r: 0.6 },
    body: [
      { x: 4.5, up: 30.6, z: 24, r: 0.9 },
      { x: 5, up: 22, z: 24, r: 1.4 },
      { x: 4.5, up: 17, z: 24, r: 2 },
    ],
    bow: [
      { x: 4.5, up: 17, z: 24, r: 2 },
      { x: 3, up: 13.5, z: 24, r: 2.4 },
      { x: -1.5, up: 12.2, z: 24, r: 2.8 },
      { x: -6, up: 13.5, z: 24, r: 3.1 },
      { x: -7.5, up: 17, z: 24, r: 3.3 },
    ],
    bell: [
      { x: -7.5, up: 17, z: 24, r: 3.3 },
      { x: -9, up: 29, z: 22, r: 3.8 },
      { x: -11, up: 40, z: 19.5, r: 4.6 },
      { x: -13.5, up: 49, z: 17.5, r: 6 },
      { x: -16.5, up: 56, z: 16.5, r: 8.2 },
      { x: -20, up: 61, z: 16, r: 10.8 },
      { x: -22.5, up: 63.5, z: 15.5, r: 12.5 },
    ],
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
    default:
      upright(draw, kind, mouth);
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
   * A cylinder lying across (x) or facing forward (z) (a valve's rotor, a cap).
   *
   * @param part - its name
   * @param material - its look
   * @param axis - its axis
   * @param r - its radius
   * @param length - its length
   * @param middle - its middle
   */
  cylinder(part: string, material: BoxMaterial, axis: "x" | "z", r: number, length: number, middle: SeatedPoint): void {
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
 * The flugelhorn: rotary valves across, levers to the right hand's fingers,
 * its tube looping back under the mouthPipe and forward into the bell.
 *
 * @param draw - the drawing
 * @param mouth - where it is blown
 */
function flugelhorn(draw: Drawing, mouth: SeatedPoint): void {
  const { mouthpiece, mouthPipe, valves, levers, slides, loop, bell } = MEASURES.flugelhorn;
  draw.tube("mouthpiece", "chrome", towards(mouth, mouthpiece.to, mouthpiece.profile));
  draw.pipe("mouth-pipe", "brass", [mouthpiece.to, mouthPipe.to], mouthPipe.r);
  for (let k = 0; k < valves.count; k++) {
    const z = valves.first + k * valves.step;
    const middle = { x: 0, up: valves.up, z };
    draw.cylinder(`valve-${k + 1}`, "brass", "x", valves.r, valves.length, middle);
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      const x = (sign * (valves.length + valves.cap.length)) / 2;
      draw.cylinder(`valve-${k + 1}-cap-${side}`, "chrome", "x", valves.cap.r, valves.cap.length, { ...middle, x });
    }
    const pad = { x: levers.to.x, up: levers.to.up, z: z - levers.to.back };
    draw.pipe(`lever-${k + 1}`, "chrome", [{ x: levers.x, up: valves.up, z }, pad], levers.r);
    draw.knob(`lever-${k + 1}-pad`, "sumupWhite", pad, levers.pad.r, levers.pad.h);
    const { x, top, bottom, half } = slides;
    draw.pipe(
      `slide-${k + 1}`,
      "brass",
      [
        { x, up: top, z: z - half },
        { x, up: bottom + half, z: z - half },
        { x, up: bottom, z },
        { x, up: bottom + half, z: z + half },
        { x, up: top, z: z + half },
      ],
      slides.r,
    );
  }
  draw.tube("loop", "brass", loop);
  draw.tube("bell", "brass", bell, BELL_WALL);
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
 * The tenor horn or the tuba: upright, its rotary valves facing forward (the
 * right hand on their levers, their slides out to the left), its body down to
 * the bow and the bell's tube up on the right (the tenor horn's bell tilted
 * to the right, the tuba's straight up).
 *
 * @param draw - the drawing
 * @param kind - which
 * @param mouth - where it is blown
 */
function upright(draw: Drawing, kind: "tenorHorn" | "tuba", mouth: SeatedPoint): void {
  const { mouthpiece, mouthPipe, valves, levers, slides, body, bow, bell } = MEASURES[kind];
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
  if (kind === "tuba") draw.pipe("loop", "brass", MEASURES.tuba.loop.points, MEASURES.tuba.loop.r);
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
