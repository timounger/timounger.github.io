/**
 * The band's trumpet drawn from simple shapes, after a real B♭ trumpet's
 * measures: its silver mouthpiece, the mouth pipe running on to the main
 * slide at the far end, three piston valves with their stems and pearl-topped
 * buttons, the first and the third valve's slides (black rings on them, water
 * keys at the slides' bows), the bell's bow back near the mouthpiece and round
 * into the bell, the finger hook, the third slide's ring and the brace.
 *
 * Drawn only from tubes, so it can be turned as its player holds it.
 *
 * @module
 */
import { type SeatedPoint } from "./band-instruments";
import { type BoxMaterial, type BoxPart, type Vec3 } from "./box-model";

/**
 * A point of the trumpet as it lies (cm): `x` to the player's left, `y` up
 * (the buttons on top), `z` along it from the mouthpiece's tip.
 */
interface TrumpetPoint {
  /** To the player's left. */
  x: number;
  /** Up. */
  y: number;
  /** Along it, from the mouthpiece's tip. */
  z: number;
}

/** A point along a turned part (cm from where it starts) with its radius there. */
interface Turn {
  /** How far along. */
  at: number;
  /** Its radius there. */
  r: number;
}

/**
 * How finely its parts are drawn: a segment along every so many cm (`fine`
 * for the turned small parts, `bell`, `pipe`), so many round (`thin` parts,
 * the `valves`' casings, the `bell`), arcs every `arc` cm, a short closed
 * cylinder (a `disc`) in so many `steps`, its rim's `edge` a share of it.
 */
const DETAIL = {
  step: { fine: 0.1, bell: 0.25, pipe: 0.5 },
  round: { thin: 8, valves: 14, bell: 28 },
  arc: 0.4,
  disc: { steps: 4, edge: 0.01 },
};

/**
 * The trumpet's measures (cm, lying as {@link TrumpetPoint}), after a real
 * B♭ trumpet: `toward` where it points from the mouth (seated); the
 * `mouthpiece`'s profile; the `mouthPipe` (its profile along `z`) on to the
 * main slide's bow (`mainSlide`: its corners' `bend`, its `low` leg back to
 * the third valve); the `valves` (`count` casings at `x`, from `first` `step`
 * apart along, their profile up
 * `y`, a pearl `top`, a `stem` and a `button`); the first and the third
 * valve's `slides` (legs at `x`, `y`, from the valve to `bow` (its middle),
 * `r` round); the `bell` (its axis at `x`, `y`, its profile along `z`) and its
 * `bow` from the first valve (`low` leg at `x`, `y`) round into it; the ways
 * the legs go `into` their valves (beside the leg, along from the valve's
 * middle; the main slide's from its end `back`); the black
 * `bands` on the slides and the water keys' `corks` with their levers; the
 * finger `hook`, the third slide's `ring` and the `brace` across the main
 * slide.
 */
export const TRUMPET = {
  toward: { x: 0, up: 63, z: 38 },
  mouthpiece: [
    { at: -0.08, r: 0 },
    { at: -0.075, r: 1.11 },
    { at: 0, r: 1.29 },
    { at: 0.07, r: 1.4 },
    { at: 0.59, r: 1.4 },
    { at: 1.01, r: 1.05 },
    { at: 1.26, r: 0.88 },
    { at: 1.74, r: 0.69 },
    { at: 2.11, r: 0.49 },
    { at: 2.26, r: 0.39 },
    { at: 2.81, r: 0.39 },
    { at: 2.86, r: 0.55 },
    { at: 3.72, r: 0.55 },
    { at: 3.82, r: 0.39 },
    { at: 4.33, r: 0.39 },
    { at: 5.22, r: 0.62 },
    { at: 7.04, r: 0.5 },
  ],
  mouthPipe: [
    { at: 7.04, r: 0.58 },
    { at: 12.45, r: 0.58 },
    { at: 12.5, r: 0.47 },
    { at: 29.45, r: 0.58 },
    { at: 29.5, r: 0.66 },
    { at: 37.5, r: 0.66 },
  ],
  mainSlide: {
    r: 0.66,
    bend: 2.4,
    low: -7.47,
    back: 25.8,
    into: [
      { x: 0.08, z: -0.7 },
      { x: 0.4, z: -1.3 },
      { x: 0.9, z: -1.8 },
      { x: 1.4, z: -2.2 },
    ],
  },
  valves: {
    x: 1.94,
    first: 19.35,
    step: 1.97,
    count: 3,
    casing: [
      { at: -10.49, r: 0 },
      { at: -10.48, r: 0.91 },
      { at: -9.95, r: 0.91 },
      { at: -9.94, r: 0.81 },
      { at: -2.3, r: 0.81 },
      { at: -1.6, r: 0.91 },
      { at: 0.9, r: 0.91 },
      { at: 0.95, r: 0.81 },
      { at: 1.1, r: 0.81 },
      { at: 1.101, r: 0 },
    ],
    top: { r: 0.75, h: 0.03 },
    stem: { r: 0.24, to: 2.25 },
    button: { r: 0.7, h: 0.33 },
  },
  slides: {
    first: {
      r: 0.66,
      legs: [
        { x: 1.34, y: -5.45 },
        { x: 0.63, y: -7.46 },
      ],
      bow: 13,
      into: [
        { x: 0, z: -1.35 },
        { x: 0.07, z: -0.65 },
        { x: 0.37, z: -0.15 },
        { x: 0.77, z: 0 },
      ],
    },
    third: {
      r: 0.66,
      legs: [
        { x: 2.75, y: -5.45 },
        { x: 2.75, y: -7.47 },
      ],
      bow: 35,
      into: [
        { x: -0.81, z: 0 },
        { x: -0.25, z: 0.41 },
        { x: 0, z: 1.11 },
      ],
    },
  },
  bell: {
    x: 4.17,
    y: -0.39,
    profile: [
      { at: 9.5, r: 0.58 },
      { at: 12, r: 0.62 },
      { at: 14, r: 0.66 },
      { at: 16, r: 0.71 },
      { at: 18, r: 0.76 },
      { at: 20, r: 0.81 },
      { at: 22, r: 0.85 },
      { at: 26.6, r: 0.97 },
      { at: 31.1, r: 1.14 },
      { at: 35.4, r: 1.36 },
      { at: 39.4, r: 1.71 },
      { at: 42.7, r: 2.17 },
      { at: 44.5, r: 2.54 },
      { at: 45.6, r: 2.98 },
      { at: 46.5, r: 3.57 },
      { at: 47.1, r: 3.98 },
      { at: 47.9, r: 4.86 },
      { at: 48.4, r: 5.79 },
    ],
    wall: 0.15,
    bow: {
      r: 0.58,
      low: { x: 3.06, y: -7.48 },
      into: [
        { x: -0.76, z: -0.1 },
        { x: -0.21, z: -0.55 },
        { x: -0.02, z: -1.35 },
        { x: 0, z: -2 },
      ],
    },
  },
  bands: [
    { x: 0.63, y: -7.46, z: 14.32 },
    { x: 1.34, y: -5.45, z: 17.69 },
    { x: 2.75, y: -5.45, z: 27.43 },
    { x: 2.75, y: -7.47, z: 31.26 },
  ],
  band: { r: 0.7, w: 0.17 },
  corks: [
    { x: 0, y: -7.92, z: 39.05 },
    { x: 2.75, y: -7.92, z: 35.73 },
  ],
  cork: { r: 0.27, h: 0.47 },
  waterKeys: [
    [
      { x: 0, y: -8.25, z: 39.2 },
      { x: 0, y: -8.05, z: 40 },
      { x: 0, y: -7.4, z: 40.7 },
      { x: 0, y: -6.4, z: 41.1 },
    ],
    [
      { x: 2.75, y: -8.3, z: 35.6 },
      { x: 2.75, y: -8, z: 36.5 },
      { x: 2.75, y: -7, z: 37 },
      { x: 2.75, y: -5.9, z: 36.9 },
    ],
  ],
  waterKey: 0.12,
  hook: {
    r: 0.15,
    points: [
      { x: 0, y: 0.55, z: 27.9 },
      { x: 0, y: 0.95, z: 27 },
      { x: 0, y: 1.5, z: 26.5 },
      { x: 0, y: 2.1, z: 26.45 },
      { x: 0, y: 2.55, z: 26.9 },
      { x: 0, y: 2.72, z: 27.6 },
      { x: 0, y: 2.85, z: 27.95 },
    ],
  },
  ring: { x: 2.75, y: -3.75, z: 28.03, r: 0.9, wire: 0.1, bar: { y: -4.72, from: 28.4, to: 33.3 } },
  brace: { z: 36.41, from: -0.6, to: -6.85, r: 0.24 },
} as const;

/**
 * Draws the trumpet as its player holds it: its mouthpiece's tip at the
 * mouth, pointing towards {@link TRUMPET}'s `toward`, its buttons up.
 *
 * @param name - the start of its parts' names
 * @param at - a seated point as a point of the scene
 * @param mouth - where it is blown (seated)
 * @returns its parts
 */
export function drawnTrumpet(name: string, at: (q: SeatedPoint) => Vec3, mouth: SeatedPoint): BoxPart[] {
  const held = holding(mouth);
  const parts: BoxPart[] = [];
  const tube = (
    part: string,
    material: BoxMaterial,
    points: readonly TrumpetPoint[],
    radii: readonly number[],
    look: { along: number; round: number; wall?: number },
  ): void => {
    const evenly = radii.every((r) => r === radii[0]);
    parts.push({
      kind: "tube",
      name: `${name}-${part}`,
      material,
      // the widest as its plain radius (a turned part starts closed, at 0)
      radius: Math.max(...radii),
      ...(evenly ? {} : { radii: [...radii] }),
      ...(look.wall ? { wall: look.wall } : {}),
      points: points.map((p) => at(held(p))),
      position: { x: 0, y: 0, z: 0 },
      segments: { along: Math.max(look.along, 1), round: look.round },
    });
  };
  const pipe = (part: string, material: BoxMaterial, points: readonly TrumpetPoint[], r: number): void =>
    tube(
      part,
      material,
      points,
      points.map(() => r),
      { along: Math.ceil(pathLength(points) / DETAIL.step.pipe) + points.length, round: DETAIL.round.thin },
    );
  // a part turned along a straight axis from a point, its profile along it
  const turned = (
    part: string,
    material: BoxMaterial,
    from: TrumpetPoint,
    axis: TrumpetPoint,
    profile: readonly Turn[],
    look: { step: number; round: number; wall?: number },
  ): void => {
    const points = profile.map((q) => plus(from, scaled(axis, q.at)));
    const length = profile[profile.length - 1].at - profile[0].at;
    tube(
      part,
      material,
      points,
      profile.map((q) => q.r),
      { along: Math.ceil(length / look.step), round: look.round, ...(look.wall ? { wall: look.wall } : {}) },
    );
  };
  // a short closed cylinder (a cap, a cork, a band) from a point along an axis
  const disc = (
    part: string,
    material: BoxMaterial,
    from: TrumpetPoint,
    axis: TrumpetPoint,
    r: number,
    h: number,
  ): void =>
    turned(
      part,
      material,
      from,
      axis,
      [
        { at: 0, r: 0 },
        { at: h * DETAIL.disc.edge, r },
        { at: h * (1 - DETAIL.disc.edge), r },
        { at: h, r: 0 },
      ],
      { step: h / DETAIL.disc.steps, round: DETAIL.round.thin },
    );
  const UP = { x: 0, y: 1, z: 0 };
  const ALONG = { x: 0, y: 0, z: 1 };
  const DOWN = { x: 0, y: -1, z: 0 };
  const BACK = { x: 0, y: 0, z: -1 };
  const T = TRUMPET;

  turned("mouthpiece", "chrome", { x: 0, y: 0, z: 0 }, ALONG, T.mouthpiece, {
    step: DETAIL.step.fine,
    round: DETAIL.round.valves,
  });
  turned("mouth-pipe", "brass", { x: 0, y: 0, z: 0 }, ALONG, T.mouthPipe, {
    step: DETAIL.step.pipe,
    round: DETAIL.round.thin,
  });

  // the main slide: round its two corners at the far end, back low and into the third valve
  const { mainSlide: main } = T;
  const top = T.mouthPipe[T.mouthPipe.length - 1].at;
  const far = top + main.bend;
  pipe(
    "main-slide",
    "brass",
    [
      ...arc({ x: 0, y: -main.bend, z: top }, UP, ALONG, main.bend, 0, Math.PI / 2),
      ...straight({ x: 0, y: -main.bend, z: far }, { x: 0, y: main.low + main.bend, z: far }).slice(1),
      ...arc({ x: 0, y: main.low + main.bend, z: top }, ALONG, DOWN, main.bend, 0, Math.PI / 2).slice(1),
      ...straight({ x: 0, y: main.low, z: top }, { x: 0, y: main.low, z: main.back }).slice(1),
      ...main.into.map((q) => ({ x: q.x, y: main.low, z: main.back + q.z })),
    ],
    main.r,
  );

  // the valves: casings upright, a pearl top, the stem and the finger button
  const { valves } = T;
  const valveZ = Array.from({ length: valves.count }, (_, k) => valves.first + k * valves.step);
  valveZ.forEach((z, k) => {
    const n = `valve-${k + 1}`;
    const foot = { x: valves.x, y: 0, z };
    turned(n, "brass", foot, UP, valves.casing, { step: DETAIL.step.fine, round: DETAIL.round.valves });
    const lid = valves.casing[valves.casing.length - 1].at;
    disc(`${n}-top`, "sumupWhite", { ...foot, y: lid }, UP, valves.top.r, valves.top.h);
    pipe(
      `${n}-stem`,
      "brass",
      [
        { ...foot, y: lid },
        { ...foot, y: valves.stem.to },
      ],
      valves.stem.r,
    );
    disc(`${n}-button`, "brass", { ...foot, y: valves.stem.to }, UP, valves.button.r, valves.button.h);
  });

  // the first valve's slide towards the mouth, the third's towards the bell: two legs and a bow
  const first = valveZ[0];
  const third = valveZ[valveZ.length - 1];
  const { first: s1, third: s3 } = T.slides;
  // a leg's way into its valve: points (beside the leg, along from the valve's middle) at that leg's height
  const into = (
    leg: { x: number; y: number },
    valve: number,
    way: readonly { x: number; z: number }[],
  ): TrumpetPoint[] => way.map((q) => ({ x: leg.x + q.x, y: leg.y, z: valve + q.z }));
  const [upper1, lower1] = s1.legs;
  const lower1Into = into(lower1, first, s1.into);
  pipe(
    "slide-1",
    "brass",
    [
      ...straight({ ...upper1, z: first }, { ...upper1, z: s1.bow }).slice(0, -1),
      ...bow({ ...upper1, z: s1.bow }, { ...lower1, z: s1.bow }, BACK),
      ...straight({ ...lower1, z: s1.bow }, lower1Into[0]).slice(1, -1),
      ...lower1Into,
    ],
    s1.r,
  );
  const [upper3, lower3] = s3.legs;
  const upper3Into = into(upper3, third, s3.into);
  const lower3Into = into(lower3, third, s3.into);
  pipe(
    "slide-3",
    "brass",
    [
      ...upper3Into,
      ...straight(upper3Into[upper3Into.length - 1], { ...upper3, z: s3.bow }).slice(1, -1),
      ...bow({ ...upper3, z: s3.bow }, { ...lower3, z: s3.bow }, ALONG),
      ...straight({ ...lower3, z: s3.bow }, lower3Into[lower3Into.length - 1]).slice(1, -1),
      ...lower3Into.reverse(),
    ],
    s3.r,
  );

  // the bell's bow: from the first valve back towards the mouth, round and up into the bell
  const { bell } = T;
  const start = bell.profile[0].at;
  const low = { ...bell.bow.low, z: start };
  const bowInto = into(bell.bow.low, first, bell.bow.into);
  pipe(
    "bell-bow",
    "brass",
    [
      ...bowInto.slice(0, -1),
      ...straight(bowInto[bowInto.length - 1], low).slice(0, -1),
      ...bow(low, { x: bell.x, y: bell.y, z: start }, BACK),
    ],
    bell.bow.r,
  );
  turned("bell", "brass", { x: bell.x, y: bell.y, z: 0 }, ALONG, bell.profile, {
    step: DETAIL.step.bell,
    round: DETAIL.round.bell,
    wall: bell.wall,
  });

  // the black rings on the slides, the water keys' corks under the bows with their levers
  T.bands.forEach((q, k) => disc(`band-${k + 1}`, "black", q, ALONG, T.band.r, T.band.w));
  T.corks.forEach((q, k) => {
    disc(`water-key-${k + 1}-cork`, "black", { ...q, y: q.y - T.cork.h / 2 }, UP, T.cork.r, T.cork.h);
    pipe(`water-key-${k + 1}`, "brass", T.waterKeys[k], T.waterKey);
  });

  // the finger hook on the mouth pipe, the ring on the third slide with its bar, the brace across the main slide
  pipe("hook", "brass", T.hook.points, T.hook.r);
  const { ring, brace } = T;
  pipe("ring", "brass", arc({ x: ring.x, y: ring.y, z: ring.z }, UP, ALONG, ring.r, 0, 2 * Math.PI), ring.wire);
  pipe(
    "ring-bar",
    "brass",
    [
      { x: ring.x, y: ring.bar.y, z: ring.bar.from },
      { x: ring.x, y: ring.bar.y, z: ring.bar.to },
    ],
    ring.wire,
  );
  pipe(
    "brace",
    "brass",
    [
      { x: 0, y: brace.from, z: brace.z },
      { x: 0, y: brace.to, z: brace.z },
    ],
    brace.r,
  );
  return parts;
}

/**
 * How the trumpet lies in the player's hands: a point of it as a seated
 * point, its tip at the mouth, along the way to {@link TRUMPET}'s `toward`,
 * its left (x) kept level.
 *
 * @param mouth - where it is blown (seated)
 * @returns the point's place
 */
function holding(mouth: SeatedPoint): (p: TrumpetPoint) => SeatedPoint {
  const t = TRUMPET.toward;
  const way = unit({ x: t.x - mouth.x, y: t.up - mouth.up, z: t.z - mouth.z });
  const side = unit(plus({ x: 1, y: 0, z: 0 }, scaled(way, -way.x)));
  // up: the way crossed with the side (so side, up, way turn as x, y, z)
  const up = {
    x: way.y * side.z - way.z * side.y,
    y: way.z * side.x - way.x * side.z,
    z: way.x * side.y - way.y * side.x,
  };
  return (p) => {
    const q = plus(plus(scaled(side, p.x), scaled(up, p.y)), scaled(way, p.z));
    return { x: mouth.x + q.x, up: mouth.up + q.y, z: mouth.z + q.z };
  };
}

/**
 * Points round an arc: about `middle`, `r` out, from the angle `from` to `to`
 * (0 towards `u`, a quarter turn towards `v`), every {@link DETAIL}'s `arc` cm.
 *
 * @param middle - its middle
 * @param u - the way at angle 0
 * @param v - the way a quarter turn on
 * @param r - its radius
 * @param from - the start angle
 * @param to - the end angle
 * @returns its points
 */
function arc(
  middle: TrumpetPoint,
  u: TrumpetPoint,
  v: TrumpetPoint,
  r: number,
  from: number,
  to: number,
): TrumpetPoint[] {
  const steps = Math.max(2, Math.ceil((Math.abs(to - from) * r) / DETAIL.arc));
  return Array.from({ length: steps + 1 }, (_, k) => {
    const a = from + ((to - from) * k) / steps;
    return plus(middle, plus(scaled(u, r * Math.cos(a)), scaled(v, r * Math.sin(a))));
  });
}

/**
 * A half round bow from one leg's end to the other's, bulging `out`.
 *
 * @param a - where it starts
 * @param b - where it ends
 * @param out - the way it bulges (of length 1)
 * @returns its points
 */
function bow(a: TrumpetPoint, b: TrumpetPoint, out: TrumpetPoint): TrumpetPoint[] {
  const middle = scaled(plus(a, b), 1 / 2);
  const half = plus(a, scaled(middle, -1));
  const r = Math.hypot(half.x, half.y, half.z);
  return arc(middle, scaled(half, 1 / r), out, r, 0, Math.PI);
}

/**
 * Points along a straight line, every {@link DETAIL}'s `arc` cm (so a tube
 * through them and arcs keeps its points evenly spaced).
 *
 * @param a - where it starts
 * @param b - where it ends
 * @returns its points, both ends included
 */
function straight(a: TrumpetPoint, b: TrumpetPoint): TrumpetPoint[] {
  const way = plus(b, scaled(a, -1));
  const steps = Math.max(1, Math.ceil(Math.hypot(way.x, way.y, way.z) / DETAIL.arc));
  return Array.from({ length: steps + 1 }, (_, k) => plus(a, scaled(way, k / steps)));
}

/**
 * The length of a line through points.
 *
 * @param points - its points
 * @returns its length
 */
function pathLength(points: readonly TrumpetPoint[]): number {
  let length = 0;
  for (let k = 1; k < points.length; k++) {
    const d = plus(points[k], scaled(points[k - 1], -1));
    length += Math.hypot(d.x, d.y, d.z);
  }
  return length;
}

/**
 * The sum of two points.
 *
 * @param a - the one
 * @param b - the other
 * @returns a + b
 */
function plus(a: TrumpetPoint, b: TrumpetPoint): TrumpetPoint {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

/**
 * A way scaled.
 *
 * @param a - the way
 * @param s - by how much
 * @returns a × s
 */
function scaled(a: TrumpetPoint, s: number): TrumpetPoint {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

/**
 * A way of length 1.
 *
 * @param a - the way
 * @returns it, of length 1
 */
function unit(a: TrumpetPoint): TrumpetPoint {
  return scaled(a, 1 / Math.hypot(a.x, a.y, a.z));
}
