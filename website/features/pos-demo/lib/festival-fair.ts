/**
 * The fair on the car park beside the festival tent, built after the aerial
 * photos: the chair carousel inside its ring of banners, the children's
 * railway inside its fence, the showman's booth "Western Saloon" and the
 * snack bar "Peters Snackwelt". Plain parts like the tent's (centimeters),
 * set where `FESTIVAL_FAIR_SPOTS` says.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, Vec3 } from "./box-model";
import { block, ellipsoid, FESTIVAL_FAIR_SPOTS, post } from "./festival-scene";
import { bar, beam, between, ORIGIN, picture, THIN, type Spot } from "./festival-shapes";

/** The ground the fair stands on. */
const { ground: GROUND } = FESTIVAL_FAIR_SPOTS;

/**
 * The carousel (cm): its `base` (across × along × high) with the machinery's
 * `cover` on it, the `mast` up to the hub, dark `legs` (`count`, `out` from
 * the middle, `r` thick, up to `h` at the base), a `banner` before the base;
 * turning: the `hub`, `arms` (a truss of two chords, from `in` to `out`, their
 * heights at both ends, `bays` diagonals), the rim between their tips, and at
 * each tip a `seat` on chains, flung `fling` outward. Round it the `ring` of
 * banner panels (`h` high, `t` thick, `up` from the ground), from one angle to
 * the next (parts of a turn; the way in and the ticket booth between them),
 * those by the way in with the ride's name (`named`: in which stretch, which
 * of its panels); the ticket `booth` (`s` square, its roof's edge `eave`).
 */
const CAROUSEL = {
  base: { w: 220, d: 400, h: 70 },
  cover: { w: 170, d: 260, h: 90, top: 80 },
  mast: { r: 20, to: 400 },
  legs: { count: 4, out: 430, r: 5, h: 130, foot: 6 },
  banner: { w: 270, h: 110, off: 12 },
  hub: { r: 30, from: 390, to: 480 },
  arms: {
    count: 8,
    in: 28,
    out: 390,
    low: { in: 400, out: 440 },
    high: { in: 470, out: 455 },
    bays: 6,
    r: 3,
    brace: 1.6,
    rim: 2.5,
  },
  seat: { fling: 60, h: 95, w: 46, d: 38, t: 6, back: 45, chain: 0.7 },
  ring: {
    h: 115,
    t: 4,
    up: 8,
    stretches: [
      { from: 0.395, to: 1.16, panels: 12 },
      { from: 0.228, to: 0.328, panels: 2 },
    ],
    named: [
      { stretch: 0, panel: 0 },
      { stretch: 1, panel: 0 },
      { stretch: 1, panel: 1 },
    ],
    post: 2.5,
  },
  booth: { out: 660, angle: 0.194, s: 150, h: 250, roof: { h: 12, eave: 12 }, print: 0.4 },
};

/** How fast the carousel turns: turns per second. */
export const FESTIVAL_CAROUSEL_SPIN = 0.08;

/**
 * The railway (cm, round its middle; its long way across the tent): the
 * `track` (a stadium: half its straight stretches `half`, its bends' radius
 * `r`, the rails `gauge` apart and `rail` thick, a `sleeper` every so far),
 * the brown `fence` round it (half its length and width, its corners cut off
 * by `cut`; pickets every so far; a way `gap` in on the side away from the
 * street), towards the street white boards (`wall`), blue inside; the train on
 * the straight stretch away from the street: the engine and `wagons`; the two
 * artificial `lawns` with gnomes, the `tipi`, and the ticket `hut`.
 */
const RAILWAY = {
  track: { half: 240, r: 220, gauge: 40, rail: 1.8, steps: 14, drawn: 84, sleeper: { every: 34, l: 60, w: 7, h: 3 } },
  fence: {
    half: { x: 520, z: 330 },
    cut: 170,
    h: 90,
    picket: { every: 16, w: 7, t: 2 },
    rails: { low: 25, high: 70 },
    rail: { h: 7, t: 3 },
    post: 5,
    gap: { from: -90, to: -10 },
  },
  wall: { h: 110, t: 5, panels: 6, frame: 6, foot: { w: 45, d: 60, h: 10 } },
  engine: { at: 185, l: 120, w: 46, lift: 16, h: 20 },
  wagons: { count: 3, l: 100, w: 50, gap: 14, lift: 16, h: 32, t: 4, bench: { h: 18, d: 18 } },
  wheel: { r: 9, w: 5, out: 0.33 },
  lawns: { at: [{ x: -190 }, { x: 180 }], w: 230, d: 70, h: 1.5 },
  gnomes: [
    { x: -285, z: 0, coat: "pennantYellow" },
    { x: -110, z: 12, coat: "tagBlue" },
    { x: 90, z: -8, coat: "tagRed" },
    { x: 280, z: 5, coat: "railingBlue" },
  ] as { x: number; z: number; coat: BoxMaterial }[],
  gnome: { r: 15, h: 42, head: 9, hat: { r: 11, h: 28 } },
  rabbits: { r: 8, h: 24, at: [{ x: -230 }, { x: -165 }, { x: 145 }, { x: 220 }] },
  tipi: { x: 0, z: 25, r: 62, h: 120 },
  hut: { x: 545, z: -340, s: 165, h: 220, t: 6, inside: 141, sill: 95, roof: { h: 30, eave: 12 } },
};

/**
 * The booth "Western Saloon" (cm): a trailer (`l` along the tent, `w` deep,
 * `lift` above the ground, `h` high with an arched white roof), open towards
 * the tent (`open`: from its floor up), a counter before it, the white
 * `awning` out over the visitors, over that the `sign`, a painted `wing` at
 * both ends.
 */
const SALOON = {
  l: 1000,
  w: 250,
  lift: 45,
  h: 235,
  arch: 45,
  steps: 12,
  open: { l: 860, from: 60, to: 200, t: 1 },
  counter: { h: 60, d: 22 },
  awning: { l: 870, out: 130, t: 7, at: 215, up: 25 },
  sign: { l: 870, h: 95, t: 6, up: 5 },
  wing: { w: 70, h: 330, t: 5 },
  wheel: { r: 32, w: 20, apart: 220 },
};

/**
 * The snack bar (cm): its box (`w` across, `d` along the tent, `lift`,
 * `h` high), open towards the street (`open`) with a counter, the `flap` up
 * over it, the `header` with its name on top, a red `skirt` below; before it
 * the big ice `cone` and a `board` with what there is.
 */
const SNACK = {
  w: 360,
  d: 240,
  lift: 45,
  h: 225,
  print: 0.4,
  open: { w: 290, from: 75, to: 185, t: 0.8 },
  counter: { h: 5, d: 30 },
  flap: { out: 140, rise: 35, t: 4 },
  header: { h: 62, t: 8 },
  skirt: { h: 36, in: 6 },
  cone: { x: -215, z: 260, foot: { r: 22, h: 6 }, r: 20, h: 75, ice: { r: 27, h: 50 } },
  board: { x: -150, z: 285, w: 60, h: 100, t: 4 },
};

/** The yellow ramps over the cables across the ways (cm). */
const RAMP = { w: 14, h: 4 };

/** A quarter: of a turn, of a wagon. */
const QUARTER = 0.25;

/**
 * The point round a middle.
 *
 * @param middle - the middle
 * @param r - how far from it
 * @param turn - the angle, in parts of a turn from +x towards +z
 * @returns the point
 */
function round(middle: Spot, r: number, turn: number): Spot {
  const angle = turn * 2 * Math.PI;
  return { x: middle.x + r * Math.cos(angle), z: middle.z + r * Math.sin(angle) };
}

/** The turning part of the carousel (hub, arms, seats) and the axis it turns about. */
export const FESTIVAL_CAROUSEL: { parts: readonly BoxPart[]; axis: Vec3 } = (() => {
  const { hub, arms, seat } = CAROUSEL;
  const axis = { ...FESTIVAL_FAIR_SPOTS.carousel, y: GROUND };
  const name = (part: string): string => `outside-carousel-${part}`;
  const at = (r: number, turn: number, y: number): Vec3 => ({ ...round(axis, r, turn), y: GROUND + y });
  const chord = (heights: { in: number; out: number }, turn: number, share: number): Vec3 =>
    at(arms.in + (arms.out - arms.in) * share, turn, heights.in + (heights.out - heights.in) * share);
  const tip = (arms.low.out + arms.high.out) / 2;
  return {
    axis,
    parts: [
      post(name("hub"), "pennantYellow", axis, GROUND + hub.from, GROUND + hub.to, hub.r),
      ...Array.from({ length: arms.count }, (_, k): BoxPart[] => {
        const turn = k / arms.count;
        const look: BoxMaterial = k % 2 === 0 ? "tagBlue" : "sumupWhite";
        const out = arms.out + seat.fling;
        const angle = turn * 2 * Math.PI;
        // a point of the seat: so far out from its middle, so far against the way it goes
        const onSeat = (outward: number, behind: number): Spot => {
          const p = round(axis, out + outward, turn);
          return { x: p.x - behind * Math.sin(angle), z: p.z + behind * Math.cos(angle) };
        };
        const across = (behind: number): [Spot, Spot] => [onSeat(-seat.w / 2, behind), onSeat(seat.w / 2, behind)];
        return [
          bar(name(`arm-${k + 1}-low`), look, chord(arms.low, turn, 0), chord(arms.low, turn, 1), arms.r),
          bar(name(`arm-${k + 1}-high`), look, chord(arms.high, turn, 0), chord(arms.high, turn, 1), arms.r),
          ...Array.from({ length: arms.bays }, (_b, i) => {
            const up = i % 2 === 0;
            return bar(
              name(`arm-${k + 1}-brace-${i + 1}`),
              look,
              chord(up ? arms.low : arms.high, turn, i / arms.bays),
              chord(up ? arms.high : arms.low, turn, (i + 1) / arms.bays),
              arms.brace,
            );
          }),
          bar(
            name(`rim-${k + 1}`),
            "sumupWhite",
            at(arms.out, turn, tip),
            at(arms.out, (k + 1) / arms.count, tip),
            arms.rim,
          ),
          beam(name(`seat-${k + 1}`), "pennantYellow", across(0), GROUND + seat.h - seat.t, seat.t, seat.d),
          beam(name(`seat-${k + 1}-back`), "pennantYellow", across(seat.d / 2), GROUND + seat.h, seat.back, seat.t),
          ...[-1, 1].map((s, i) =>
            bar(
              name(`chain-${k + 1}-${i + 1}`),
              "metal",
              at(arms.out, turn, tip),
              { ...onSeat((s * seat.w) / 2, 0), y: GROUND + seat.h },
              seat.chain,
            ),
          ),
        ];
      }).flat(),
    ],
  };
})();

/**
 * What stands still of the carousel: the base with its machinery and the
 * mast, the legs, the ring of banners and the ticket booth.
 *
 * @returns its parts
 */
function carouselStand(): BoxPart[] {
  const { base, cover, mast, legs, banner, ring, booth } = CAROUSEL;
  const axis = FESTIVAL_FAIR_SPOTS.carousel;
  const name = (part: string): string => `outside-fair-carousel-${part}`;
  const top = GROUND + base.h;
  const bannerZ = axis.z + base.d / 2 + banner.off;
  const edge = ring.t / 2 + ring.post;
  const seller = round(axis, booth.out, booth.angle);
  return [
    block(name("base"), "crateGrey", { ...axis, y: GROUND + base.h / 2 }, base),
    // the machinery under its slanting white cover
    {
      kind: "section",
      name: name("cover"),
      material: "sumupWhite",
      thickness: cover.d,
      outline: [
        { x: -cover.w / 2, y: 0 },
        { x: cover.w / 2, y: 0 },
        { x: cover.top / 2, y: cover.h },
        { x: -cover.top / 2, y: cover.h },
      ],
      position: { ...axis, y: top },
    },
    post(name("mast"), "sumupWhite", axis, top, GROUND + mast.to, mast.r),
    ...Array.from({ length: legs.count }, (_, k) => {
      const turn = (k + 1 / 2) / legs.count;
      return bar(
        name(`leg-${k + 1}`),
        "charcoal",
        { ...axis, y: GROUND + legs.h },
        { ...round(axis, legs.out, turn), y: GROUND + legs.foot },
        legs.r,
      );
    }),
    picture(
      name("banner"),
      "printGalaxy",
      [
        { x: axis.x - banner.w / 2, z: bannerZ },
        { x: axis.x + banner.w / 2, z: bannerZ },
      ],
      GROUND + ring.up,
      banner.h,
    ),
    // the ring: panel after panel between posts, the ride's name outside on those by the way in
    ...ring.stretches.flatMap((stretch, s) =>
      Array.from({ length: stretch.panels }, (_, k): BoxPart[] => {
        const turnAt = (i: number): number => stretch.from + ((stretch.to - stretch.from) * i) / stretch.panels;
        const r = FESTIVAL_FAIR_SPOTS.carousel.r - edge;
        const ends: [Spot, Spot] = [round(axis, r, turnAt(k)), round(axis, r, turnAt(k + 1))];
        const outside: [Spot, Spot] = [round(axis, r + edge, turnAt(k + 1)), round(axis, r + edge, turnAt(k))];
        const named = ring.named.some((n) => n.stretch === s && n.panel === k);
        const id = `ring-${s + 1}-${k + 1}`;
        return [
          beam(name(id), "fairPurple", ends, GROUND + ring.up, ring.h, ring.t),
          ...ends.map((at, i) =>
            post(name(`${id}-post-${i + 1}`), "charcoal", at, GROUND, GROUND + ring.up + ring.h, ring.post),
          ),
          ...(named ? [picture(name(`${id}-name`), "printGalaxy", outside, GROUND + ring.up, ring.h)] : []),
        ];
      }).flat(),
    ),
    block(
      name("booth"),
      "printGalaxyBooth",
      { ...seller, y: GROUND + booth.h / 2 },
      { w: booth.s, h: booth.h, d: booth.s },
    ),
    block(
      name("booth-roof"),
      "sumupWhite",
      { ...seller, y: GROUND + booth.h + booth.roof.h / 2 },
      { w: booth.s + booth.roof.eave, h: booth.roof.h, d: booth.s + booth.roof.eave },
    ),
  ];
}

/**
 * A stretch of the railway's brown picket fence.
 *
 * @param name - the start of its parts' names
 * @param ends - where it begins and ends
 * @returns its parts
 */
function picketFence(name: string, ends: [Spot, Spot]): BoxPart[] {
  const { h, picket, rails, rail, post: thick } = RAILWAY.fence;
  const [a, b] = ends;
  const l = Math.hypot(b.x - a.x, b.z - a.z);
  const count = Math.round(l / picket.every);
  return [
    ...[rails.low, rails.high].map((y, i) =>
      beam(`${name}-rail-${i + 1}`, "playWood", ends, GROUND + y, rail.h, rail.t),
    ),
    ...ends.map((at, i) => post(`${name}-post-${i + 1}`, "barkBrown", at, GROUND, GROUND + h, thick / 2)),
    ...Array.from({ length: count }, (_, i) => {
      const middle = (i + 1 / 2) / count;
      const half = picket.w / 2 / l;
      return beam(
        `${name}-picket-${i + 1}`,
        "playWood",
        [between(a, b, middle - half), between(a, b, middle + half)],
        GROUND + rail.h,
        h - rail.h,
        picket.t + rail.t,
      );
    }),
  ];
}

/**
 * The track of the children's railway: two rails and the sleepers.
 *
 * @param middle - its middle
 * @returns its parts
 */
function railwayTrack(middle: Spot): BoxPart[] {
  const { half, r, gauge, rail, steps, drawn, sleeper } = RAILWAY.track;
  // the way round at a distance from the middle line: one bend, the other, and back to the first point
  const way = (out: number): Vec3[] => {
    const bend = (s: number): Vec3[] =>
      Array.from({ length: steps + 1 }, (_, i) => {
        const at = round({ x: middle.x + s * half, z: middle.z }, r + out, (i / steps) * (1 / 2) - s * QUARTER);
        return { ...at, y: GROUND + sleeper.h + rail };
      });
    const points = [...bend(1), ...bend(-1)];
    return [...points, points[0]];
  };
  const line = way(0);
  const stretches = line.slice(1).map((to, i) => ({ from: line[i], to }));
  return [
    ...[-1, 1].map((s, i): BoxPart => ({
      kind: "tube",
      name: `outside-fair-railway-rail-${i + 1}`,
      material: "charcoal",
      radius: rail,
      points: way((s * gauge) / 2),
      position: ORIGIN,
      segments: { along: drawn, round: THIN.round },
    })),
    ...stretches.flatMap(({ from, to }, k) => {
      const l = Math.hypot(to.x - from.x, to.z - from.z);
      const count = Math.max(1, Math.round(l / sleeper.every));
      const across = { x: (-(to.z - from.z) / l) * (sleeper.l / 2), z: ((to.x - from.x) / l) * (sleeper.l / 2) };
      return Array.from({ length: count }, (_, i) => {
        const at = between(from, to, (i + 1 / 2) / count);
        return beam(
          `outside-fair-railway-sleeper-${k + 1}-${i + 1}`,
          "barkBrown",
          [
            { x: at.x - across.x, z: at.z - across.z },
            { x: at.x + across.x, z: at.z + across.z },
          ],
          GROUND,
          sleeper.h,
          sleeper.w,
        );
      });
    }),
  ];
}

/**
 * The little train on the stretch away from the street, towards +x: the red
 * and black engine and its grey open wagons with two benches each.
 *
 * @param middle - the railway's middle
 * @returns its parts
 */
function train(middle: Spot): BoxPart[] {
  const { track, engine, wagons, wheel } = RAILWAY;
  const z = middle.z - track.r;
  const rails = GROUND + track.sleeper.h + 2 * track.rail;
  const name = (part: string): string => `outside-fair-railway-${part}`;
  const wheels = (which: string, x: number, l: number): BoxPart[] =>
    [-1, 1].flatMap((sx) =>
      [-1, 1].map((sz): BoxPart => ({
        kind: "cylinder",
        name: name(`${which}-wheel-${sx < 0 ? "back" : "front"}-${sz < 0 ? "left" : "right"}`),
        material: "black",
        radius: wheel.r,
        length: wheel.w,
        position: { x: x + sx * l * wheel.out, y: rails + wheel.r, z: z + (sz * track.gauge) / 2 },
      })),
    );
  const x = middle.x + engine.at;
  const deck = rails + engine.lift + engine.h;
  const boiler = { r: 15, l: 62 };
  const cab = { l: 34, h: 48, roof: 5 };
  const chimney = { r: 5, h: 26, in: 14 };
  return [
    block(name("engine"), "tagRed", { x, y: deck - engine.h / 2, z }, { w: engine.l, h: engine.h, d: engine.w }),
    {
      kind: "cylinder",
      name: name("engine-boiler"),
      material: "metal",
      axis: "x",
      radius: boiler.r,
      length: boiler.l,
      position: { x: x + engine.l / 2 - boiler.l / 2, y: deck + boiler.r, z },
    },
    post(
      name("engine-chimney"),
      "black",
      { x: x + engine.l / 2 - chimney.in, z },
      deck + 2 * boiler.r - chimney.r,
      deck + 2 * boiler.r + chimney.h,
      chimney.r,
    ),
    block(
      name("engine-cab"),
      "tagRed",
      { x: x - engine.l / 2 + cab.l / 2, y: deck + cab.h / 2, z },
      { w: cab.l, h: cab.h, d: engine.w },
    ),
    block(
      name("engine-roof"),
      "black",
      { x: x - engine.l / 2 + cab.l / 2, y: deck + cab.h + cab.roof / 2, z },
      { w: cab.l + 2 * cab.roof, h: cab.roof, d: engine.w + 2 * cab.roof },
    ),
    ...wheels("engine", x, engine.l),
    ...Array.from({ length: wagons.count }, (_, k): BoxPart[] => {
      const at = x - engine.l / 2 - (k + 1) * wagons.gap - (k + 1 / 2) * wagons.l;
      const floor = rails + wagons.lift;
      const which = `wagon-${k + 1}`;
      return [
        block(
          name(which),
          "crateGrey",
          { x: at, y: floor + wagons.t / 2, z },
          { w: wagons.l, h: wagons.t, d: wagons.w },
        ),
        ...[-1, 1].flatMap((s, i) => [
          block(
            name(`${which}-side-${i + 1}`),
            "crateGrey",
            { x: at, y: floor + wagons.h / 2, z: z + s * (wagons.w / 2 - wagons.t / 2) },
            { w: wagons.l, h: wagons.h, d: wagons.t },
          ),
          block(
            name(`${which}-end-${i + 1}`),
            "crateGrey",
            { x: at + s * (wagons.l / 2 - wagons.t / 2), y: floor + wagons.h / 2, z },
            { w: wagons.t, h: wagons.h, d: wagons.w },
          ),
          block(
            name(`${which}-bench-${i + 1}`),
            "playWood",
            { x: at + s * wagons.l * QUARTER, y: floor + wagons.bench.h, z },
            { w: wagons.bench.d, h: wagons.t, d: wagons.w - 2 * wagons.t },
          ),
        ]),
        ...wheels(which, at, wagons.l),
      ];
    }).flat(),
  ];
}

/**
 * What stands inside the railway: two artificial lawns with gnomes and
 * rabbits, and the tipi.
 *
 * @param middle - the railway's middle
 * @returns its parts
 */
function railwayGarden(middle: Spot): BoxPart[] {
  const { lawns, gnomes, gnome, rabbits, tipi } = RAILWAY;
  const name = (part: string): string => `outside-fair-railway-${part}`;
  const top = GROUND + lawns.h;
  return [
    ...lawns.at.map(({ x }, k) =>
      block(
        name(`lawn-${k + 1}`),
        "drapeGreen",
        { x: middle.x + x, y: GROUND + lawns.h / 2, z: middle.z },
        { w: lawns.w, h: lawns.h, d: lawns.d },
      ),
    ),
    ...gnomes.flatMap(({ x, z, coat }, k): BoxPart[] => {
      const at = { x: middle.x + x, y: top, z: middle.z + z };
      return [
        ellipsoid(name(`gnome-${k + 1}`), coat, at, gnome.r, gnome.h),
        ellipsoid(
          name(`gnome-${k + 1}-head`),
          "skin",
          { ...at, y: top + gnome.h - gnome.head / 2 },
          gnome.head,
          2 * gnome.head,
        ),
        {
          kind: "lathe",
          name: name(`gnome-${k + 1}-hat`),
          material: "tagRed",
          axis: "y",
          profile: [
            { r: 0, along: 0 },
            { r: gnome.hat.r, along: 0 },
            { r: 0, along: gnome.hat.h },
          ],
          position: { ...at, y: top + gnome.h + gnome.head / 2 },
        },
      ];
    }),
    ...rabbits.at.map(({ x }, k) =>
      ellipsoid(name(`rabbit-${k + 1}`), "sumupWhite", { x: middle.x + x, y: top, z: middle.z }, rabbits.r, rabbits.h),
    ),
    {
      kind: "lathe",
      name: name("tipi"),
      material: "signWood",
      axis: "y",
      profile: [
        { r: 0, along: 0 },
        { r: tipi.r, along: 0 },
        { r: 0, along: tipi.h },
      ],
      position: { x: middle.x + tipi.x, y: GROUND, z: middle.z + tipi.z },
    },
  ];
}

/**
 * The children's railway: track, train and garden inside the fence, the
 * boards towards the street and the ticket hut at the corner.
 *
 * @returns its parts
 */
function railway(): BoxPart[] {
  const middle = FESTIVAL_FAIR_SPOTS.railway;
  const { fence, wall, hut } = RAILWAY;
  const { half, cut, gap } = fence;
  const name = (part: string): string => `outside-fair-railway-${part}`;
  const at = (x: number, z: number): Spot => ({ x: middle.x + x, z: middle.z + z });
  const flat = half.x - cut;
  const short = half.z - cut;
  // round from the boards towards the street, past the way in on the side away from it, back to the boards
  const stretches: [Spot, Spot][] = [
    [at(-flat, half.z), at(-half.x, short)],
    [at(-half.x, short), at(-half.x, -short)],
    [at(-half.x, -short), at(-flat, -half.z)],
    [at(-flat, -half.z), at(gap.from, -half.z)],
    [at(gap.to, -half.z), at(flat, -half.z)],
    [at(flat, -half.z), at(half.x, -short)],
    [at(half.x, -short), at(half.x, short)],
    [at(half.x, short), at(flat, half.z)],
  ];
  const boards = { x: middle.x, z: middle.z + half.z };
  const panel = (2 * flat) / wall.panels;
  const corner = at(hut.x, hut.z);
  const walls = hut.h - hut.sill;
  return [
    ...railwayTrack(middle),
    ...train(middle),
    ...railwayGarden(middle),
    ...stretches.flatMap((ends, k) => picketFence(name(`fence-${k + 1}`), ends)),
    // the boards towards the street: white with frames outside, blue inside, on dark feet
    block(name("wall"), "sumupWhite", { ...boards, y: GROUND + wall.h / 2 }, { w: 2 * flat, h: wall.h, d: wall.t }),
    block(
      name("wall-inside"),
      "railingBlue",
      { ...boards, y: GROUND + wall.h / 2, z: boards.z - wall.t },
      { w: 2 * flat, h: wall.h, d: wall.t },
    ),
    ...Array.from({ length: wall.panels + 1 }, (_, k) =>
      block(
        name(`wall-frame-${k + 1}`),
        "crateGrey",
        { x: boards.x - flat + k * panel, y: GROUND + wall.h / 2, z: boards.z + wall.t / 2 },
        { w: wall.frame, h: wall.h, d: wall.frame },
      ),
    ),
    ...Array.from({ length: wall.panels - 1 }, (_, k) =>
      block(
        name(`wall-foot-${k + 1}`),
        "charcoal",
        { x: boards.x - flat + (k + 1) * panel, y: GROUND + wall.foot.h / 2, z: boards.z + wall.foot.d / 2 },
        { w: wall.foot.w, h: wall.foot.h, d: wall.foot.d },
      ),
    ),
    // the ticket hut: white below, posts, open above the sill, the dark roof
    block(name("hut"), "sumupWhite", { ...corner, y: GROUND + hut.sill / 2 }, { w: hut.s, h: hut.sill, d: hut.s }),
    block(
      name("hut-inside"),
      "charcoal",
      { ...corner, y: GROUND + hut.sill + walls / 2 },
      { w: hut.inside, h: walls, d: hut.inside },
    ),
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) =>
        block(
          name(`hut-post-${sx < 0 ? "left" : "right"}-${sz < 0 ? "far" : "near"}`),
          "sumupWhite",
          {
            x: corner.x + sx * (hut.s / 2 - hut.t / 2),
            y: GROUND + hut.sill + walls / 2,
            z: corner.z + sz * (hut.s / 2 - hut.t / 2),
          },
          { w: hut.t, h: walls, d: hut.t },
        ),
      ),
    ),
    {
      kind: "section",
      name: name("hut-roof"),
      material: "charcoal",
      thickness: hut.s + 2 * hut.roof.eave,
      outline: [
        { x: -hut.s / 2 - hut.roof.eave, y: 0 },
        { x: hut.s / 2 + hut.roof.eave, y: 0 },
        { x: 0, y: hut.roof.h },
      ],
      position: { ...corner, y: GROUND + hut.h },
    },
  ];
}

/**
 * The showman's booth "Western Saloon", open towards the tent.
 *
 * @returns its parts
 */
function saloon(): BoxPart[] {
  const { l, w, lift, h, arch, steps, open, counter, awning, sign, wing, wheel } = SALOON;
  // the middle of its front
  const front = FESTIVAL_FAIR_SPOTS.saloon;
  const name = (part: string): string => `outside-fair-saloon-${part}`;
  const floor = GROUND + lift;
  const roof = floor + h;
  const signZs: [Spot, Spot] = [
    { x: front.x - sign.t - 1 / 2, z: front.z - sign.l / 2 },
    { x: front.x - sign.t - 1 / 2, z: front.z + sign.l / 2 },
  ];
  const inside: [Spot, Spot] = [
    { x: front.x - open.t, z: front.z - open.l / 2 },
    { x: front.x - open.t, z: front.z + open.l / 2 },
  ];
  return [
    {
      kind: "section",
      name: name("body"),
      material: "sumupWhite",
      thickness: l,
      outline: [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        ...Array.from({ length: steps + 1 }, (_, i) => {
          const t = i / steps;
          return { x: w - t * w, y: h + arch * Math.sin(Math.PI * t) };
        }),
      ],
      position: { x: front.x, y: floor, z: front.z },
    },
    ...[-1, 1].flatMap((s) =>
      [0, 1].map((side): BoxPart => ({
        kind: "cylinder",
        name: name(`wheel-${s < 0 ? "far" : "near"}-${side + 1}`),
        material: "black",
        axis: "x",
        radius: wheel.r,
        length: wheel.w,
        position: {
          x: front.x + (side === 0 ? wheel.w : w - wheel.w),
          y: GROUND + wheel.r,
          z: front.z + s * wheel.apart,
        },
      })),
    ),
    // its open front with the prizes, the counter below
    picture(name("inside"), "printSaloonInside", inside, GROUND + open.from, open.to - open.from),
    block(
      name("counter"),
      "playWood",
      { x: front.x - counter.d / 2, y: GROUND + open.from + counter.h / 2 - counter.d, z: front.z },
      { w: counter.d, h: counter.h, d: open.l },
    ),
    // the awning, rising a little towards the visitors, and the sign over it
    {
      kind: "section",
      name: name("awning"),
      material: "sumupWhite",
      thickness: awning.l,
      outline: [
        { x: 0, y: 0 },
        { x: 0, y: awning.t },
        { x: -awning.out, y: awning.up + awning.t },
        { x: -awning.out, y: awning.up },
      ],
      position: { x: front.x, y: GROUND + awning.at, z: front.z },
    },
    block(
      name("sign"),
      "charcoal",
      { x: front.x - sign.t / 2, y: roof + sign.up + sign.h / 2, z: front.z },
      { w: sign.t, h: sign.h, d: sign.l },
    ),
    picture(name("sign-face"), "printSaloonSign", signZs, roof + sign.up, sign.h),
    // a painted wing at both ends
    ...[-1, 1].map((s) =>
      block(
        name(`wing-${s < 0 ? "far" : "near"}`),
        "railingBlue",
        { x: front.x - wing.t, y: GROUND + lift / 2 + wing.h / 2, z: front.z + s * (sign.l / 2 + wing.w / 2) },
        { w: wing.t, h: wing.h, d: wing.w },
      ),
    ),
  ];
}

/**
 * The snack bar "Peters Snackwelt", open towards the street, with the big ice
 * cone and the board before it.
 *
 * @returns its parts
 */
function snackBar(): BoxPart[] {
  const { w, d, lift, h, open, counter, flap, header, skirt, cone, board } = SNACK;
  // its middle
  const at = FESTIVAL_FAIR_SPOTS.snack;
  const name = (part: string): string => `outside-fair-snack-${part}`;
  const front = at.z + d / 2;
  const top = GROUND + lift + h;
  const cornet = { x: at.x + cone.x, z: at.z + cone.z };
  return [
    block(name("body"), "printSnack", { ...at, y: GROUND + lift + h / 2 }, { w, h, d }),
    block(name("roof"), "sumupWhite", { ...at, y: top + counter.h / 2 }, { w, h: counter.h, d }),
    block(
      name("skirt"),
      "tagRed",
      { ...at, y: GROUND + lift - skirt.h / 2 },
      { w: w - 2 * skirt.in, h: skirt.h, d: d - 2 * skirt.in },
    ),
    block(
      name("opening"),
      "charcoal",
      { x: at.x, y: GROUND + (open.from + open.to) / 2 + lift / 2, z: front + open.t / 2 },
      { w: open.w, h: open.to - open.from, d: open.t },
    ),
    block(
      name("counter"),
      "stainless",
      { x: at.x, y: GROUND + open.from + lift / 2, z: front + counter.d / 2 },
      { w: open.w, h: counter.h, d: counter.d },
    ),
    // the flap up over the opening, printed above
    {
      kind: "quad",
      name: name("flap"),
      material: "printSnack",
      picture: true,
      points: [
        { x: at.x - open.w / 2, y: GROUND + open.to + lift / 2 + flap.rise, z: front + flap.out },
        { x: at.x + open.w / 2, y: GROUND + open.to + lift / 2 + flap.rise, z: front + flap.out },
        { x: at.x + open.w / 2, y: GROUND + open.to + lift / 2 + flap.t, z: front },
        { x: at.x - open.w / 2, y: GROUND + open.to + lift / 2 + flap.t, z: front },
      ],
      position: ORIGIN,
    },
    block(
      name("header"),
      "printSnackHeader",
      { x: at.x, y: top + header.h / 2, z: front - header.t / 2 },
      { w, h: header.h, d: header.t },
    ),
    // the big ice cone on its foot, and the board with what there is
    post(name("cone-foot"), "charcoal", cornet, GROUND, GROUND + cone.foot.h, cone.foot.r),
    {
      kind: "lathe",
      name: name("cone"),
      material: "signWood",
      axis: "y",
      profile: [
        { r: 0, along: 0 },
        { r: cone.r / 2, along: 0 },
        { r: cone.r, along: cone.h },
        { r: 0, along: cone.h },
      ],
      position: { ...cornet, y: GROUND + cone.foot.h },
    },
    ellipsoid(
      name("cone-ice"),
      "sumupWhite",
      { ...cornet, y: GROUND + cone.foot.h + cone.h - cone.r / 2 },
      cone.ice.r,
      cone.ice.h,
    ),
    block(
      name("board"),
      "sumupWhite",
      { x: at.x + board.x, y: GROUND + board.h / 2, z: at.z + board.z },
      { w: board.w, h: board.h, d: board.t },
    ),
    block(
      name("board-print"),
      "printSnack",
      { x: at.x + board.x, y: GROUND + board.h / 2, z: at.z + board.z + board.t / 2 },
      { w: board.w - 2 * board.t, h: board.h - 2 * board.t, d: 1 },
    ),
  ];
}

/** The fair's parts that stand still (the carousel's turning part: {@link FESTIVAL_CAROUSEL}). */
export const FESTIVAL_FAIR_PARTS: readonly BoxPart[] = [
  ...carouselStand(),
  ...railway(),
  ...saloon(),
  ...snackBar(),
  ...FESTIVAL_FAIR_SPOTS.ramps.map((ends, k) =>
    beam(`outside-fair-ramp-${k + 1}`, "pennantYellow", ends, GROUND, RAMP.h, RAMP.w),
  ),
];
