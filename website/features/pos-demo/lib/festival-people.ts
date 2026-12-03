/**
 * The people in the festival tent around the box: the band on the stage (a
 * Musikverein, not every chair taken) with its conductor, guests sitting here
 * and there on the beer benches, and the waiters walking their rounds: from a
 * guest's table (taking the order) to their register, on to the bar and/or
 * the food counter, and back to the guest with what they fetched.
 *
 * The figures are built from simple shapes (they stand many times in the
 * tent); the 3D view repeats them and moves the waiters along their routes
 * ({@link waiterAt}).
 *
 * @module
 */
import { BOX_PARTS, modelBounds, partBounds, type BoxMaterial, type BoxPart, type Vec3 } from "./box-model";
import {
  BEER_SET,
  block,
  dish,
  drink,
  ellipsoid,
  FESTIVAL_FLOOR,
  FESTIVAL_GRILL_SAUSAGE,
  FESTIVAL_PARTS,
  FESTIVAL_REPEATS,
  mug,
  TABLE_HEIGHT,
  type DishKind,
  type DrinkKind,
  type FestivalRepeat,
  type Placement,
} from "./festival-scene";
import { type PersonFigure } from "./person-model";

/**
 * A person's measures (cm): `hips` (`apart`, `up` above the seat), the
 * `pelvis`, the legs (`leg`: thigh and shin round), seated `knee`s (`out`,
 * `up` above the seat, `forward`) and `ankle`s, `shoe`s, the `torso` (from
 * `from` to `to` above the seat, `r` round, `chest` and `shoulders` higher
 * up), `neck`, `head`, `hair`, the `shoulder`s `apart`, the `arm`s (upper arm,
 * forearm and hand round); standing, the hips `standing.hip` above the floor,
 * the knees and ankles below them.
 */
const FIGURE = {
  hips: { apart: 9, up: 8 },
  pelvis: { r: 17, h: 18, back: 2 },
  leg: { r: 7, shin: 6 },
  knee: { out: 10, up: 9, forward: 40 },
  ankle: { up: 9, forward: 44 },
  shoe: { w: 10, h: 7, d: 26, forward: 6 },
  torso: { from: 6, to: 58, r: 15, chest: { up: 40, r: 17 }, shoulders: { up: 52, r: 13 } },
  neck: { r: 5, h: 8 },
  head: { r: 10, h: 23, sink: 2 },
  hair: { r: 10.8, h: 14, up: 11, back: 1.2 },
  shoulder: { apart: 18 },
  arm: { upper: 5, fore: 4, hand: 4.5 },
  standing: { hip: 88, knee: 48, ankle: 9 },
  seat: BEER_SET.bench.h,
};

/** What a person wears: shirt (or jacket), trousers and hair. */
interface Look {
  /** Shirt or jacket. */
  shirt: BoxMaterial;
  /** Trousers. */
  trousers: BoxMaterial;
  /** Hair. */
  hair: BoxMaterial;
  /** A vest under the jacket, showing on the chest (the band's). */
  vest?: BoxMaterial;
  /** Cords: round the collar and two thicker ones down the chest (the band's). */
  cords?: BoxMaterial;
}

/** An arm's elbow and hand (the shoulder is the body's). */
type Arm = readonly [Vec3, Vec3];

/**
 * A point of a seated person, `up` above the seat.
 *
 * @param x - across
 * @param up - above the seat
 * @param z - forward
 * @returns the point
 */
function seated(x: number, up: number, z: number): Vec3 {
  return { x, y: FESTIVAL_FLOOR + FIGURE.seat + up, z };
}

/**
 * A person's upper body round the upright axis, facing +z: torso, neck,
 * head with its hair, and the arms (the right one first: facing +z, a
 * person's right is -x) to their elbows and hands.
 *
 * @param name - the start of its parts' names
 * @param look - what the person wears
 * @param base - the torso's base (the seat, or the hips' level standing, less the hips' height)
 * @param arms - the right and the left arm (none: drawn apart)
 * @returns its parts
 */
function upperBody(name: string, look: Look, base: number, arms: readonly Arm[]): BoxPart[] {
  const { torso, neck, head, hair } = FIGURE;
  const top = base + torso.to;
  const headBottom = top + neck.h - head.sink;
  return [
    {
      kind: "lathe",
      name: `${name}-torso`,
      material: look.shirt,
      axis: "y",
      profile: [
        { r: 0, along: torso.from },
        { r: torso.r, along: torso.from },
        { r: torso.chest.r, along: torso.chest.up },
        { r: torso.shoulders.r, along: torso.to },
        { r: 0, along: torso.to },
      ],
      position: { x: 0, y: base, z: 0 },
    },
    {
      kind: "cylinder",
      name: `${name}-neck`,
      material: "skin",
      axis: "y",
      radius: neck.r,
      length: neck.h,
      position: { x: 0, y: top + neck.h / 2, z: 0 },
    },
    ellipsoid(`${name}-head`, "skin", { x: 0, y: headBottom, z: 0 }, head.r, head.h),
    ellipsoid(`${name}-hair`, look.hair, { x: 0, y: headBottom + hair.up, z: -hair.back }, hair.r, hair.h),
    ...uniformParts(name, look, base),
    ...arms.flatMap(([elbow, hand], k) => armParts(name, look, base, k, elbow, hand)),
  ];
}

/**
 * Where a person's shoulder is.
 *
 * @param base - the torso's base
 * @param k - which arm: the right (0, at -x) or the left (1)
 * @returns the shoulder
 */
function shoulderAt(base: number, k: number): Vec3 {
  return { x: (k === 0 ? -1 : 1) * FIGURE.shoulder.apart, y: base + FIGURE.torso.shoulders.up, z: 0 };
}

/**
 * One arm: from the shoulder to the elbow in the sleeve, the forearm, the
 * hand (its middle at `hand`).
 *
 * @param name - the start of its parts' names
 * @param look - what the person wears
 * @param base - the torso's base
 * @param k - which arm: the right (0, at -x) or the left (1)
 * @param elbow - the elbow
 * @param hand - the hand's middle
 * @returns its parts
 */
function armParts(name: string, look: Look, base: number, k: number, elbow: Vec3, hand: Vec3): BoxPart[] {
  const { arm } = FIGURE;
  return [
    {
      kind: "tube",
      name: `${name}-arm-${k + 1}`,
      material: look.shirt,
      radius: arm.upper,
      points: [shoulderAt(base, k), elbow],
      position: ORIGIN,
    },
    {
      kind: "tube",
      name: `${name}-forearm-${k + 1}`,
      material: "skin",
      radius: arm.fore,
      points: [elbow, hand],
      position: ORIGIN,
    },
    ellipsoid(`${name}-hand-${k + 1}`, "skin", { ...hand, y: hand.y - arm.hand }, arm.hand, 2 * arm.hand),
  ];
}

/** The origin (tubes are placed by their points). */
const ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };

/**
 * A seated person's lower body, facing +z: pelvis on the seat, thighs
 * forward, shins down to the floor, shoes.
 *
 * @param name - the start of its parts' names
 * @param look - what the person wears
 * @returns its parts
 */
function seatedLegs(name: string, look: Look): BoxPart[] {
  const { hips, pelvis, leg, knee, ankle, shoe } = FIGURE;
  return [
    ellipsoid(`${name}-pelvis`, look.trousers, seated(0, 0, -pelvis.back), pelvis.r, pelvis.h),
    ...[-1, 1].flatMap((side, k): BoxPart[] => [
      {
        kind: "tube",
        name: `${name}-leg-${k + 1}`,
        material: look.trousers,
        radius: leg.r,
        points: [
          seated(side * hips.apart, hips.up, 0),
          seated(side * knee.out, knee.up, knee.forward),
          { x: side * knee.out, y: FESTIVAL_FLOOR + ankle.up, z: ankle.forward },
        ],
        position: ORIGIN,
      },
      block(
        `${name}-shoe-${k + 1}`,
        "black",
        { x: side * knee.out, y: FESTIVAL_FLOOR + shoe.h / 2, z: ankle.forward + shoe.forward },
        { w: shoe.w, h: shoe.h, d: shoe.d },
      ),
    ]),
  ];
}

/**
 * A standing person's lower body, facing +z: pelvis, straight legs, shoes.
 *
 * @param name - the start of its parts' names
 * @param look - what the person wears
 * @returns its parts
 */
function standingLegs(name: string, look: Look): BoxPart[] {
  const { hips, pelvis, leg, shoe, standing } = FIGURE;
  const hip = FESTIVAL_FLOOR + standing.hip;
  return [
    ellipsoid(`${name}-pelvis`, look.trousers, { x: 0, y: hip - hips.up, z: -pelvis.back }, pelvis.r, pelvis.h),
    ...[-1, 1].flatMap((side, k): BoxPart[] => [
      {
        kind: "tube",
        name: `${name}-leg-${k + 1}`,
        material: look.trousers,
        radius: leg.r,
        points: [
          { x: side * hips.apart, y: hip, z: 0 },
          { x: side * hips.apart, y: FESTIVAL_FLOOR + standing.knee, z: 0 },
          { x: side * hips.apart, y: FESTIVAL_FLOOR + standing.ankle, z: 0 },
        ],
        position: ORIGIN,
      },
      block(
        `${name}-shoe-${k + 1}`,
        "black",
        { x: side * hips.apart, y: FESTIVAL_FLOOR + shoe.h / 2, z: shoe.forward },
        { w: shoe.w, h: shoe.h, d: shoe.d },
      ),
    ]),
  ];
}

/** The torso's base of a standing person (the hips' level less the hips' height). */
const STANDING_BASE = FESTIVAL_FLOOR + FIGURE.standing.hip - FIGURE.hips.up;

/** How the guests are dressed: a blue shirt, a red shirt with Lederhosen, a green shirt. */
const GUEST_LOOKS: readonly Look[] = [
  { shirt: "shirt", trousers: "trousers", hair: "hair" },
  { shirt: "shirtRed", trousers: "lederhose", hair: "hairBlond" },
  { shirt: "shirtGreen", trousers: "trousers", hair: "hair" },
];

/**
 * A guest sitting on a bench, facing the table (+z), the hands on it.
 *
 * @param name - the start of its parts' names
 * @param look - what the guest wears
 * @returns its parts
 */
function guest(name: string, look: Look): BoxPart[] {
  const { arm } = FIGURE;
  const onTable = TABLE_HEIGHT - FIGURE.seat + arm.hand;
  return [
    ...seatedLegs(name, look),
    ...upperBody(name, look, FESTIVAL_FLOOR + FIGURE.seat, [
      [
        seated(-GUEST_ARM.elbow.x, GUEST_ARM.elbow.up, GUEST_ARM.elbow.z),
        seated(-GUEST_ARM.hand.x, onTable, GUEST_ARM.hand.z),
      ],
      [
        seated(GUEST_ARM.elbow.x, GUEST_ARM.elbow.up, GUEST_ARM.elbow.z),
        seated(GUEST_ARM.hand.x, onTable, GUEST_ARM.hand.z),
      ],
    ]),
  ];
}

/** A guest's arms: the elbows (`x` out, `up` above the seat, `z` forward), the hands on the table. */
const GUEST_ARM = { elbow: { x: 21, up: 30, z: 12 }, hand: { x: 12, z: 34 } };

/** The band's instruments. */
const KINDS = ["flute", "clarinet", "saxophone", "baritoneSax", "flugelhorn", "trumpet", "tenorHorn", "tuba"] as const;

/** One of the band's instruments. */
type Kind = (typeof KINDS)[number];

/**
 * Who sits in each row, from the front: from the `from`th chair on, the
 * `groups` of alike instruments side by side (the clarinets of the second row
 * behind those of the first); the other chairs stay free.
 */
const SEATING: readonly { from: number; groups: readonly { kind: Kind; count: number }[] }[] = [
  {
    from: 0,
    groups: [
      { kind: "flute", count: 3 },
      { kind: "clarinet", count: 3 },
    ],
  },
  {
    from: 1,
    groups: [
      { kind: "saxophone", count: 4 },
      { kind: "clarinet", count: 4 },
    ],
  },
  {
    from: 2,
    groups: [
      { kind: "baritoneSax", count: 2 },
      { kind: "trumpet", count: 4 },
      { kind: "flugelhorn", count: 4 },
    ],
  },
  {
    from: 5,
    groups: [
      { kind: "tenorHorn", count: 3 },
      { kind: "tuba", count: 3 },
    ],
  },
];

/** The band's dress: a grey jacket over a red vest, black cords at the collar, black trousers. */
const BAND_LOOK: Look = { shirt: "uniform", trousers: "black", hair: "hair", vest: "vestRed", cords: "black" };

/**
 * The band's uniform (above the torso's base): the `vest` showing on the
 * chest (`w` wide from `from` to `to`, `d` deep, standing `out` of the
 * jacket), the `collar`'s cord round the neck (`r` thick, `around` out from
 * the neck's middle, `down` from the torso's top, drawn with `steps` points),
 * the two `cords` from the collar straight down the middle of the chest
 * (`r` thick, `apart` from the middle, hanging `drop` long, coming `over`
 * the collar onto the chest).
 */
const UNIFORM = {
  vest: { w: 12, from: 18, to: 50, d: 4, out: 0.5 },
  collar: { r: 0.6, around: 7, down: 2, steps: 12 },
  cords: { r: 1, apart: 1.6, drop: 14, over: 3 },
};

/**
 * The band's vest and cords on a torso (see {@link UNIFORM}).
 *
 * @param name - the start of their parts' names
 * @param look - what the person wears (its vest and cords)
 * @param base - the torso's base
 * @returns their parts (none without a vest)
 */
function uniformParts(name: string, look: Look, base: number): BoxPart[] {
  const { vest: vestLook, cords: cordLook } = look;
  if (!vestLook || !cordLook) return [];
  const { vest, collar, cords } = UNIFORM;
  const { torso } = FIGURE;
  const front = torso.chest.r + vest.out;
  const collarY = base + torso.to - collar.down;
  const ring = Array.from({ length: collar.steps + 1 }, (_, i) => {
    const angle = (i / collar.steps) * 2 * Math.PI;
    return { x: collar.around * Math.cos(angle), y: collarY, z: collar.around * Math.sin(angle) };
  });
  return [
    block(
      `${name}-vest`,
      vestLook,
      { x: 0, y: base + (vest.from + vest.to) / 2, z: front - vest.d / 2 },
      { w: vest.w, h: vest.to - vest.from, d: vest.d },
    ),
    {
      kind: "tube",
      name: `${name}-collar-cord`,
      material: cordLook,
      radius: collar.r,
      points: ring,
      position: ORIGIN,
    },
    ...[-1, 1].map((side, k): BoxPart => ({
      kind: "tube",
      name: `${name}-cord-${k + 1}`,
      material: cordLook,
      radius: cords.r,
      points: [
        { x: side * cords.apart, y: collarY, z: collar.around },
        { x: side * cords.apart, y: collarY - cords.over, z: front + cords.r },
        { x: side * cords.apart, y: collarY - cords.drop, z: front + cords.r },
      ],
      position: ORIGIN,
    })),
  ];
}

/** A point of a seated person: `x` across, `up` above the seat, `z` forward. */
interface SeatedPoint {
  /** Across. */
  x: number;
  /** Above the seat. */
  up: number;
  /** Forward. */
  z: number;
}

/** An arm's elbow and hand. */
interface ArmAt {
  /** The elbow. */
  elbow: SeatedPoint;
  /** The hand's middle. */
  hand: SeatedPoint;
}

/** Where a musician's arms hold each instrument: the right (at -x) and the left elbow and hand. */
const PLAYING: Record<Kind, { right: ArmAt; left: ArmAt }> = {
  flute: {
    right: { elbow: { x: -30, up: 42, z: 6 }, hand: { x: -36, up: 62, z: 14 } },
    left: { elbow: { x: 16, up: 46, z: 12 }, hand: { x: -6, up: 63, z: 13 } },
  },
  clarinet: {
    right: { elbow: { x: -19, up: 36, z: 10 }, hand: { x: -3, up: 55, z: 15 } },
    left: { elbow: { x: 19, up: 32, z: 12 }, hand: { x: 3, up: 44, z: 21 } },
  },
  saxophone: {
    right: { elbow: { x: -18, up: 28, z: 10 }, hand: { x: 3, up: 30, z: 21 } },
    left: { elbow: { x: 20, up: 40, z: 10 }, hand: { x: 3, up: 47, z: 20 } },
  },
  baritoneSax: {
    right: { elbow: { x: -16, up: 24, z: 12 }, hand: { x: 12, up: 20, z: 26 } },
    left: { elbow: { x: 22, up: 36, z: 12 }, hand: { x: 10, up: 40, z: 24 } },
  },
  flugelhorn: {
    right: { elbow: { x: -20, up: 42, z: 12 }, hand: { x: 2, up: 57, z: 24 } },
    left: { elbow: { x: 20, up: 42, z: 12 }, hand: { x: -3, up: 58, z: 30 } },
  },
  trumpet: {
    right: { elbow: { x: -20, up: 44, z: 12 }, hand: { x: -3, up: 61, z: 30 } },
    left: { elbow: { x: 20, up: 44, z: 12 }, hand: { x: 2, up: 60, z: 24 } },
  },
  tenorHorn: {
    right: { elbow: { x: -19, up: 38, z: 12 }, hand: { x: 2, up: 44, z: 26 } },
    left: { elbow: { x: 20, up: 38, z: 14 }, hand: { x: 14, up: 46, z: 24 } },
  },
  tuba: {
    right: { elbow: { x: -19, up: 40, z: 16 }, hand: { x: 0, up: 48, z: 30 } },
    left: { elbow: { x: 22, up: 42, z: 18 }, hand: { x: 20, up: 48, z: 28 } },
  },
};

/**
 * A seated point as a point of the scene.
 *
 * @param q - the point
 * @returns it
 */
function at(q: SeatedPoint): Vec3 {
  return seated(q.x, q.up, q.z);
}

/**
 * An instrument as a musician holds it (points above the seat, forward).
 *
 * @param kind - which instrument
 * @param name - the start of its parts' names
 * @returns its parts
 */
function instrument(kind: Kind, name: string): BoxPart[] {
  const mouth = at(INSTRUMENT.mouth);
  const n = `${name}-instrument`;
  const lathe = (
    part: string,
    axis: "y" | "z",
    from: Vec3,
    profile: readonly { r: number; along: number }[],
  ): BoxPart => ({
    kind: "lathe",
    name: `${n}-${part}`,
    material: "brass",
    axis,
    profile: [...profile, { r: 0, along: profile[profile.length - 1].along }],
    position: from,
  });
  const pipe = (part: string, material: BoxMaterial, radius: number, points: Vec3[]): BoxPart => ({
    kind: "tube",
    name: `${n}-${part}`,
    material,
    radius,
    points,
    position: ORIGIN,
  });
  const valves = (v: { up: number; z: number; w: number; h: number; d: number }): BoxPart =>
    block(`${n}-valves`, "brass", seated(0, v.up - v.h / 2, v.z), { w: v.w, h: v.h, d: v.d });
  const { flute, clarinet, saxophone, trumpet, flugelhorn, tenorHorn, tuba } = INSTRUMENT;
  switch (kind) {
    case "flute":
      return [pipe("body", "chrome", flute.r, [at(flute.from), at(flute.to)])];
    case "clarinet":
      return [
        pipe("body", "black", clarinet.r, [mouth, seated(0, clarinet.end.up, clarinet.end.z)]),
        ellipsoid(
          `${n}-bell`,
          "black",
          seated(0, clarinet.end.up - clarinet.bell, clarinet.end.z),
          clarinet.bell,
          clarinet.bell,
        ),
      ];
    case "saxophone":
    case "baritoneSax": {
      const { neck, body, lower, bow, bell, keys, baritone } = saxophone;
      // the baritone's the same, only bigger (from the mouth on) and beside the leg
      const scale = kind === "baritoneSax" ? baritone.scale : 1;
      const aside = kind === "baritoneSax" ? baritone.aside : 0;
      const sax = (q: SeatedPoint): Vec3 => {
        const p = at(q);
        return {
          x: mouth.x + (p.x - mouth.x) * scale + aside,
          y: mouth.y + (p.y - mouth.y) * scale,
          z: mouth.z + (p.z - mouth.z) * scale,
        };
      };
      const top = sax(neck.end);
      const bottom = sax(body.to);
      return [
        pipe("neck", "brass", neck.r * scale, [mouth, sax(neck.bend), top]),
        pipe("body", "brass", body.r * scale, [top, bottom]),
        pipe("lower", "brass", lower.r * scale, [bottom, sax(lower.to)]),
        pipe("bow", "brass", bow.r * scale, [sax(lower.to), sax(bow.mid), sax(bow.to)]),
        lathe(
          "bell",
          "y",
          sax(bow.to),
          bell.map((q) => ({ r: q.r * scale, along: q.along * scale })),
        ),
        // its keys down the body's front
        ...Array.from({ length: keys.count }, (_, k): BoxPart => {
          const f = (k + 1) / (keys.count + 1);
          return {
            kind: "cylinder",
            name: `${n}-key-${k + 1}`,
            material: "chrome",
            axis: "z",
            radius: keys.r,
            length: keys.t,
            position: {
              x: top.x + (bottom.x - top.x) * f,
              y: top.y + (bottom.y - top.y) * f,
              z: top.z + (bottom.z - top.z) * f + body.r * scale + keys.t / 2,
            },
          };
        }),
      ];
    }
    case "trumpet":
    case "flugelhorn": {
      const horn = kind === "trumpet" ? trumpet : flugelhorn;
      const end = seated(0, horn.end.up, horn.end.z);
      return [
        pipe("body", "brass", horn.r, [mouth, seated(0, horn.valves.up, horn.valves.z), end]),
        valves(horn.valves),
        lathe("bell", "z", end, horn.bell),
      ];
    }
    default: {
      const big = kind === "tenorHorn" ? tenorHorn : tuba;
      return [
        lathe("body", "y", seated(big.x, big.from, big.z), [{ r: 0, along: 0 }, ...big.profile]),
        pipe("mouth-pipe", "brass", INSTRUMENT.mouthPipe, [
          mouth,
          seated(big.x / 2, big.pipe.up, big.pipe.z),
          seated(big.x, big.pipe.end, big.z),
        ]),
        valves(big.valves),
      ];
    }
  }
}

/**
 * The instruments' measures (cm, above the seat and forward): the `mouth`
 * (where they are played); the flute held out to the right `from` and `to`;
 * the clarinet (`r` round to its `end`, a `bell`); the saxophone (its
 * `neck`, `body`, `lower` body, the `bow` at the bottom, the `bell` turned
 * up, `keys` down its front; the `baritone` one bigger); the trumpet and the flugelhorn (their
 * `valves`, their `bell`s: radius `r` at `along`); the tenor horn and the tuba
 * (upright, `x` beside the middle, their `profile` (radius `r` at height
 * `along`) from `from` up, the mouthPipe from the mouth via `pipe`).
 */
const INSTRUMENT = {
  mouth: { x: 0, up: 64, z: 9 },
  mouthPipe: 0.8,
  flute: { r: 1, from: { x: 8, up: 65, z: 10 }, to: { x: -58, up: 62, z: 13 } },
  clarinet: { r: 1.4, end: { up: 30, z: 30 }, bell: 3 },
  saxophone: {
    neck: { r: 0.9, bend: { x: 0, up: 60, z: 14 }, end: { x: 2, up: 56, z: 16 } },
    body: { r: 1.8, to: { x: 4, up: 30, z: 19 } },
    lower: { r: 2.4, to: { x: 5, up: 18, z: 19 } },
    bow: { r: 2.8, mid: { x: 9, up: 11, z: 19 }, to: { x: 13, up: 16, z: 18 } },
    bell: [
      { r: 3, along: 0 },
      { r: 4, along: 6 },
      { r: 6.5, along: 11 },
    ],
    keys: { count: 6, r: 1.1, t: 0.6 },
    // the baritone saxophone: `scale` times as big, `aside` beside the leg
    baritone: { scale: 1.6, aside: 8 },
  },
  trumpet: {
    r: 0.9,
    end: { up: 63, z: 38 },
    valves: { up: 64, z: 24, w: 3, h: 7, d: 4 },
    bell: [
      { r: 0.9, along: 0 },
      { r: 6, along: 10 },
    ],
  },
  flugelhorn: {
    r: 1,
    end: { up: 58, z: 32 },
    valves: { up: 60, z: 22, w: 3, h: 7, d: 4 },
    bell: [
      { r: 1.2, along: 0 },
      { r: 3, along: 8 },
      { r: 8.5, along: 16 },
    ],
  },
  tenorHorn: {
    x: 8,
    from: 20,
    z: 22,
    profile: [
      { r: 4, along: 0 },
      { r: 6, along: 12 },
      { r: 8, along: 24 },
      { r: 13, along: 36 },
    ],
    pipe: { up: 60, z: 14, end: 50 },
    valves: { up: 44, z: 30, w: 3, h: 8, d: 4 },
  },
  tuba: {
    x: 10,
    from: 0,
    z: 28,
    profile: [
      { r: 12, along: 0 },
      { r: 10, along: 35 },
      { r: 15, along: 62 },
      { r: 27, along: 86 },
    ],
    pipe: { up: 58, z: 14, end: 50 },
    valves: { up: 50, z: 42, w: 4, h: 10, d: 5 },
  },
};

/**
 * A musician of the band sitting on a chair, facing +z, playing.
 *
 * @param kind - the instrument
 * @returns its parts
 */
function musician(kind: Kind): BoxPart[] {
  const name = `musician-${kind}`;
  const { right, left } = PLAYING[kind];
  return [
    ...seatedLegs(name, BAND_LOOK),
    ...upperBody(name, BAND_LOOK, FESTIVAL_FLOOR + FIGURE.seat, [
      [at(right.elbow), at(right.hand)],
      [at(left.elbow), at(left.hand)],
    ]),
    ...instrument(kind, name),
  ];
}

/**
 * The drummer sitting on his stool at the kit, facing +z: his sticks on the
 * snare and towards the hi-hat (on his right).
 *
 * @returns his parts
 */
function drummer(): BoxPart[] {
  const { right, left, stick } = DRUMMER;
  return [
    ...seatedLegs("drummer", BAND_LOOK),
    ...upperBody("drummer", BAND_LOOK, FESTIVAL_FLOOR + FIGURE.seat, [
      [at(right.elbow), at(right.hand)],
      [at(left.elbow), at(left.hand)],
    ]),
    ...[right, left].map((arm, k): BoxPart => ({
      kind: "tube",
      name: `drummer-stick-${k + 1}`,
      material: "beechWood",
      radius: stick,
      points: [at(arm.hand), at(arm.tip)],
      position: ORIGIN,
    })),
  ];
}

/** The drummer's arms (the right towards the hi-hat, the left on the snare) and his sticks' `tip`s, `stick` round. */
const DRUMMER = {
  right: { elbow: { x: -20, up: 10, z: 14 }, hand: { x: -32, up: 16, z: 38 }, tip: { x: -50, up: 30, z: 52 } },
  left: { elbow: { x: 20, up: 10, z: 14 }, hand: { x: -14, up: 16, z: 40 }, tip: { x: -28, up: 19, z: 52 } },
  stick: 0.6,
};

/**
 * The timpanist standing behind the timpani, facing +z, a mallet in each hand
 * over its head.
 *
 * @returns his parts
 */
function timpanist(): BoxPart[] {
  const { elbow, hand, tip, mallet, felt } = TIMPANIST;
  const point = (q: StandingPoint, side: number): Vec3 => ({ x: side * q.x, y: FESTIVAL_FLOOR + q.up, z: q.z });
  return [
    ...standingLegs("timpanist", BAND_LOOK),
    ...upperBody(
      "timpanist",
      BAND_LOOK,
      STANDING_BASE,
      [-1, 1].map((side): Arm => [point(elbow, side), point(hand, side)]),
    ),
    ...[-1, 1].flatMap((side, k): BoxPart[] => [
      {
        kind: "tube",
        name: `timpanist-mallet-${k + 1}`,
        material: "beechWood",
        radius: mallet,
        points: [point(hand, side), point(tip, side)],
        position: ORIGIN,
      },
      ellipsoid(
        `timpanist-felt-${k + 1}`,
        "sumupWhite",
        { ...point(tip, side), y: point(tip, side).y - felt },
        felt,
        2 * felt,
      ),
    ]),
  ];
}

/** The timpanist's arms (`x` out, `up` above the floor, `z` forward), his mallets (to their `tip`, `mallet` round, a `felt` head). */
const TIMPANIST = {
  elbow: { x: 20, up: 112, z: 12 },
  hand: { x: 14, up: 98, z: 34 },
  tip: { x: 12, up: 92, z: 52 },
  mallet: 0.6,
  felt: 2.2,
};

/**
 * The conductor standing, facing +z, dressed like the band, his arms
 * raised, the baton in his right hand.
 *
 * @returns his parts
 */
function conductor(): BoxPart[] {
  // dressed like the band
  const look: Look = { ...BAND_LOOK, hair: "hairGrey" };
  const { right, left, baton } = CONDUCTOR;
  const at = (q: StandingPoint): Vec3 => ({ x: q.x, y: FESTIVAL_FLOOR + q.up, z: q.z });
  const hand = at(right.hand);
  return [
    ...standingLegs("conductor", look),
    ...upperBody("conductor", look, STANDING_BASE, [
      [at(right.elbow), hand],
      [at(left.elbow), at(left.hand)],
    ]),
    {
      kind: "tube",
      name: "conductor-baton",
      material: "sumupWhite",
      radius: baton.r,
      points: [hand, at(baton.tip)],
      position: ORIGIN,
    },
  ];
}

/** A point of a standing person: `x` across, `up` above the floor, `z` forward. */
interface StandingPoint {
  /** Across. */
  x: number;
  /** Above the floor. */
  up: number;
  /** Forward. */
  z: number;
}

/** The conductor's arms and his baton (`r` round, to its `tip`). */
const CONDUCTOR: {
  right: { elbow: StandingPoint; hand: StandingPoint };
  left: { elbow: StandingPoint; hand: StandingPoint };
  baton: { r: number; tip: StandingPoint };
} = {
  right: { elbow: { x: -30, up: 146, z: 14 }, hand: { x: -30, up: 163, z: 26 } },
  left: { elbow: { x: 30, up: 138, z: 14 }, hand: { x: 26, up: 150, z: 28 } },
  baton: { r: 0.4, tip: { x: -33, up: 185, z: 44 } },
};

// ------------------------------------------------------------------ where they are

/**
 * A repeat of the scene by name.
 *
 * @param name - its name
 * @returns it
 */
function sceneRepeat(name: string): FestivalRepeat {
  const found = FESTIVAL_REPEATS.find((r) => r.name === name);
  if (!found) throw new Error(`the festival scene has no ${name}`);
  return found;
}

/**
 * Bounds of a part of the scene by name.
 *
 * @param name - its name
 * @returns its bounds
 */
function sceneBounds(name: string): ReturnType<typeof partBounds> {
  const found = FESTIVAL_PARTS.find((p) => p.name === name);
  if (!found) throw new Error(`the festival scene has no ${name}`);
  return partBounds(found);
}

/** The beer table sets in the hall: where each stands (turned along the tent). */
const SETS: readonly Placement[] = sceneRepeat("beer-set").at;

/**
 * The seats at a set: `count` along its table, `apart` (its length lying
 * along the tent), on the bench on either side. The guests sit in groups:
 * at `taken` of every `every` sets (counted with `step`), a group of
 * `smallest` to `smallest + sizes - 1`, side by side and across the table.
 */
const SEATS = (() => {
  const count = 3;
  const apart = 40;
  return {
    along: Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * apart),
    groups: { every: 5, taken: 3, step: 3, smallest: 2, sizes: 5, grow: 7 },
  };
})();

/** A seat on a bench: where it is, which way its guest faces, how the guest is dressed. */
interface Seat extends Placement {
  /** Which of the guests' looks. */
  look: number;
}

/**
 * A seat at a set, as placed in the tent (the set turned along it: its
 * length runs along z, its benches beside it in x).
 *
 * @param set - the set
 * @param along - along its table (local x)
 * @param side - which bench (-1 or 1)
 * @param look - which look its guest wears
 * @returns the seat
 */
function seatAt(set: Placement, along: number, side: number, look: number): Seat {
  const { apart } = BEER_SET.bench;
  // facing the table: the bench on the -x side faces +x (a quarter turn), the other -x
  return { x: set.x + side * apart, y: 0, z: set.z - along, turn: (-side * Math.PI) / 2, look };
}

/**
 * The waiters: when each starts (`start` seconds into its rounds on the shared
 * clock; close together, so they meet at the registers), and their rounds,
 * one after the other, over and over: at whose table
 * (which row from the bar, which pair of sets from the counter), what they
 * fetch.
 */
const WAITERS: readonly {
  start: number;
  rounds: readonly { row: number; pair: number; fetch: readonly Fetch[] }[];
}[] = [
  {
    start: 0,
    rounds: [
      { row: 1, pair: 0, fetch: ["drinks"] },
      { row: 2, pair: 1, fetch: ["food"] },
    ],
  },
  {
    start: 3,
    rounds: [
      { row: 5, pair: 1, fetch: ["food"] },
      { row: 4, pair: 0, fetch: ["drinks"] },
    ],
  },
  {
    start: 9,
    rounds: [
      { row: 3, pair: 0, fetch: ["drinks", "food"] },
      { row: 6, pair: 0, fetch: ["drinks"] },
    ],
  },
  {
    start: 15,
    rounds: [
      { row: 7, pair: 1, fetch: ["drinks"] },
      { row: 0, pair: 1, fetch: ["drinks", "food"] },
    ],
  },
];

/** The rows of sets from the bar on (their x), each row's sets from the counter on (their z). */
const ROWS: readonly number[] = [...new Set(SETS.map((s) => s.x))].sort((a, b) => a - b);

/**
 * The set a waiter serves: in its row, the second of its pair (its far end
 * at the aisle).
 *
 * @param row - the row
 * @param pair - the pair of sets
 * @returns the set
 */
function servedSet(row: number, pair: number): Placement {
  const sets = SETS.filter((s) => s.x === ROWS[row]).sort((a, b) => b.z - a.z);
  return sets[2 * pair + 1];
}

/** The guests: here and there on the benches, and always one where a waiter serves. */
const GUEST_SEATS: readonly Seat[] = (() => {
  const { along, groups } = SEATS;
  // the seats in the order a group fills them: across the table, then along it
  const order = along.flatMap((a) => [-1, 1].map((side) => ({ a, side })));
  const served = WAITERS.flatMap((w) => w.rounds.map((r) => servedSet(r.row, r.pair)));
  return SETS.flatMap((set, s) => {
    const isServed = served.includes(set);
    if (!isServed && (s * groups.step) % groups.every >= groups.taken) return [];
    const size = groups.smallest + ((s * groups.grow) % groups.sizes);
    // where a waiter serves, the group sits at the aisle's end (the far end of the order)
    const from = isServed ? order.length - Math.max(size, groups.smallest * 2) : 0;
    return order.slice(from, from + size).map(({ a, side }, k) => seatAt(set, a, side, (s + k) % GUEST_LOOKS.length));
  });
})();

/**
 * What the guests drink, in turn: beer, cola, spezi and apple spritzer
 * alike; standing on the table in front of each, `in` from its edge,
 * `aside` from the guest's middle.
 */
const GUEST_DRINKS = {
  kinds: ["beer", "cola", "spezi", "apple"] as DrinkKind[],
  in: 22,
  aside: 10,
};

/** Each guest's drink: on the table in front. */
const DRINK_SPOTS: readonly { kind: DrinkKind; at: Placement }[] = GUEST_SEATS.map((seat, i) => {
  // the guest faces the table: its drink in front, `in` from the table's edge
  const towards = Math.sin(seat.turn ?? 0);
  const edge = seat.x + towards * (BEER_SET.bench.apart - BEER_SET.table.d / 2);
  return {
    kind: GUEST_DRINKS.kinds[i % GUEST_DRINKS.kinds.length],
    at: { x: edge + towards * GUEST_DRINKS.in, y: 0, z: seat.z + GUEST_DRINKS.aside },
  };
});

/**
 * What some of the guests eat (the `eating`-th of every `every` guests), in
 * turn: a sausage with fries, half a chicken, a tray of fries; on the table
 * before them, `in` from its edge, `aside` from the guest's middle (the other
 * side of the drink).
 */
const GUEST_DISHES = {
  kinds: ["sausage", "chicken", "fries"] as DishKind[],
  every: 5,
  eating: [0, 2],
  in: 13,
  aside: -8,
};

/** The guests' dishes: before some of them. */
const DISH_SPOTS: readonly { kind: DishKind; at: Placement }[] = GUEST_SEATS.flatMap((seat, i) => {
  if (!GUEST_DISHES.eating.includes(i % GUEST_DISHES.every)) return [];
  const towards = Math.sin(seat.turn ?? 0);
  const edge = seat.x + towards * (BEER_SET.bench.apart - BEER_SET.table.d / 2);
  const kind = GUEST_DISHES.kinds[Math.floor(i / GUEST_DISHES.every) % GUEST_DISHES.kinds.length];
  return [{ kind, at: { x: edge + towards * GUEST_DISHES.in, y: 0, z: seat.z + GUEST_DISHES.aside } }];
});

/** The musicians on the stage's chairs: their instrument by the row (the clarinets in front). */
const MUSICIAN_SEATS: Record<Kind, Placement[]> = (() => {
  const chairs = sceneRepeat("stage-chair").at;
  const podium = sceneBounds("stage-podium");
  const centre = { x: (podium.min.x + podium.max.x) / 2, z: (podium.min.z + podium.max.z) / 2 };
  const radius = (p: Placement): number => Math.round(Math.hypot(p.x - centre.x, p.z - centre.z));
  const angle = (p: Placement): number => Math.atan2(p.x - centre.x, centre.z - p.z);
  const radii = [...new Set(chairs.map(radius))].sort((a, b) => a - b);
  const seats = Object.fromEntries(KINDS.map((kind) => [kind, [] as Placement[]])) as Record<Kind, Placement[]>;
  SEATING.forEach(({ from, groups }, row) => {
    const inRow = chairs.filter((c) => radius(c) === radii[row]).sort((a, b) => angle(a) - angle(b));
    let k = from;
    for (const { kind, count } of groups) {
      seats[kind].push(...inRow.slice(k, k + count));
      k += count;
    }
  });
  return seats;
})();

/** The conductor: on the podium, facing the band (away from the hall). */
const CONDUCTOR_PLACE: Placement = (() => {
  const podium = sceneBounds("stage-podium");
  return {
    x: (podium.min.x + podium.max.x) / 2,
    y: podium.max.y - FESTIVAL_FLOOR,
    z: (podium.min.z + podium.max.z) / 2,
    turn: Math.PI,
  };
})();

/** The helpers' dress: a white shirt, black trousers. */
const HELPER_LOOK: Look = { shirt: "sumupWhite", trousers: "black", hair: "hair" };

/** A helper's arms at work over the counter (`x` out, `up` above the floor, `z` forward); `behind` the counter. */
const HELPER = {
  elbow: { x: 20, up: 106, z: 12 },
  hand: { x: 12, up: 98, z: 34 },
  behind: 22,
};

/** Arms hanging down at a standing person's sides (`x` out, `up` above the floor, `z` forward). */
const ARMS_DOWN = { elbow: { x: 20, up: 112, z: -2 }, hand: { x: 21, up: 87, z: 3 } };

/**
 * A person standing, facing +z, the arms both alike.
 *
 * @param name - the start of its parts' names
 * @param look - what the person wears
 * @param arms - the (left) elbow and hand, mirrored for the right
 * @param arms.elbow - the elbow
 * @param arms.hand - the hand's middle
 * @returns its parts
 */
function standingPerson(name: string, look: Look, arms: { elbow: StandingPoint; hand: StandingPoint }): BoxPart[] {
  return [
    ...standingLegs(name, look),
    ...upperBody(
      name,
      look,
      STANDING_BASE,
      [-1, 1].map((side): Arm => [standingPoint(arms.elbow, side), standingPoint(arms.hand, side)]),
    ),
  ];
}

/**
 * A helper standing at work, facing +z, both hands forward over the counter
 * (or, serving, the hands down).
 *
 * @param name - the start of its parts' names
 * @param serving - whether it stands with its hands down
 * @returns its parts
 */
function helper(name: string, serving = false): BoxPart[] {
  return standingPerson(name, HELPER_LOOK, serving ? ARMS_DOWN : HELPER);
}

/** The customers queueing before my register: `gap` before the counter, `apart` one behind the other. */
const QUEUE = { count: 2, gap: 22, apart: 65 };

/** How the customers are dressed (like the guests). */
const CUSTOMER_LOOK: Look = GUEST_LOOKS[1];

/** The customers queueing before my register, facing it. */
const QUEUE_SPOTS: readonly Placement[] = (() => {
  const box = modelBounds(BOX_PARTS);
  const front = sceneBounds("counter-tarp-front").min.z - QUEUE.gap;
  return Array.from({ length: QUEUE.count }, (_, k) => ({
    x: (box.min.x + box.max.x) / 2,
    y: 0,
    z: front - k * QUEUE.apart,
  }));
})();

/**
 * The helpers: serving behind the food counter (two at the food, one at the
 * chicken) and behind the bar's tables; at work at the tap counter, before
 * the chicken grill and at the dish trailer by the dishwasher; each facing its
 * work (the cooks at the grill and the fryer move: see {@link WORKER_ROUTES}).
 */
const HELPER_SPOTS: { serving: readonly Placement[]; working: readonly Placement[] } = (() => {
  const { behind } = HELPER;
  const middle = (b: ReturnType<typeof partBounds>): { x: number; z: number } => ({
    x: (b.min.x + b.max.x) / 2,
    z: (b.min.z + b.max.z) / 2,
  });
  // facing the counter (-z) from behind it, facing the bar (+x) from behind it
  const back = Math.PI;
  const towardsBar = Math.PI / 2;
  const counterBack = sceneBounds("counter-tarp-back").max.z;
  // at every other table of the food, at the first of the chicken's (under their own tarp)
  const tables = FESTIVAL_PARTS.filter((q) => /^counter-\d+-top-board$/.test(q.name))
    .map((q) => middle(partBounds(q)).x)
    .sort((x1, x2) => x1 - x2);
  const chicken = sceneBounds("counter-tarp-chicken-top");
  const food = tables.filter((x) => x < chicken.min.x);
  const chickenFirst = tables.filter((x) => x > chicken.min.x)[0];
  const counter = [...food.filter((_, k) => k % 2 === 0), chickenFirst].map((x) => ({
    x,
    y: 0,
    z: counterBack + behind,
    turn: back,
  }));
  // behind every other of the bar's tables (their depth turned across the tent)
  const barTables = sceneRepeat("bar-table");
  const barBack = Math.min(...barTables.parts.map((q) => partBounds(q).min.z)) + barTables.at[0].x;
  const bar = barTables.at
    .filter((_, k) => k % 2 === 1)
    .map((at) => ({ x: barBack - behind, y: 0, z: at.z, turn: towardsBar }));
  const taps = sceneBounds("bar-tap-counter");
  // before the chicken grill's doors (it opens towards the kitchen, -x)
  const chickenGrill = modelBounds(FESTIVAL_PARTS.filter((q) => q.name.startsWith("kitchen-chicken-grill-")));
  // at the dish trailer's open side, by the closed dishwasher, facing it
  const washer = modelBounds(FESTIVAL_PARTS.filter((q) => q.name.startsWith("dish-trailer-dishwasher-2")));
  const trailer = modelBounds(FESTIVAL_PARTS.filter((q) => q.name.startsWith("dish-trailer-body-")));
  const dishes = { x: trailer.max.x + behind, y: 0, z: middle(washer).z, turn: -towardsBar };
  return {
    serving: [...counter, ...bar],
    working: [
      { x: taps.min.x - behind, y: 0, z: middle(taps).z, turn: towardsBar },
      { x: chickenGrill.min.x - behind, y: 0, z: middle(chickenGrill).z, turn: towardsBar },
      dishes,
    ],
  };
})();

/** The drummer: on his stool at the kit, facing the hall. */
const DRUMMER_PLACE: Placement = (() => {
  const stool = sceneBounds("stage-drums-throne-seat");
  return {
    x: (stool.min.x + stool.max.x) / 2,
    y: stool.max.y - FESTIVAL_FLOOR - FIGURE.seat,
    z: (stool.min.z + stool.max.z) / 2,
  };
})();

/** The timpanist: behind the timpani, facing the hall. */
const TIMPANIST_PLACE: Placement = (() => {
  const kettle = sceneBounds("stage-timpani-kettle");
  const deck = sceneBounds("stage-deck");
  return {
    x: (kettle.min.x + kettle.max.x) / 2,
    y: deck.max.y - FESTIVAL_FLOOR,
    z: kettle.min.z - HELPER.behind,
  };
})();

/** The people sitting and standing in the tent, each kind drawn once and repeated where they are. */
export const FESTIVAL_PEOPLE_REPEATS: readonly FestivalRepeat[] = [
  ...GUEST_LOOKS.map((look, k) => ({
    name: `guest-${k + 1}`,
    parts: guest(`guest-${k + 1}`, look),
    at: GUEST_SEATS.filter((s) => s.look === k).map(({ x, y, z, turn }) => ({ x, y, z, turn })),
  })),
  ...KINDS.map((kind) => ({ name: `musician-${kind}`, parts: musician(kind), at: MUSICIAN_SEATS[kind] })),
  { name: "conductor", parts: conductor(), at: [CONDUCTOR_PLACE] },
  { name: "drummer", parts: drummer(), at: [DRUMMER_PLACE] },
  { name: "timpanist", parts: timpanist(), at: [TIMPANIST_PLACE] },
  ...(["beer", "cola", "spezi", "apple"] as const).map((kind) => ({
    name: `guest-drink-${kind}`,
    parts: drink(`guest-drink-${kind}`, kind, ORIGIN),
    at: DRINK_SPOTS.filter((d) => d.kind === kind).map((d) => d.at),
  })),
  ...GUEST_DISHES.kinds.map((kind) => ({
    name: `guest-dish-${kind}`,
    parts: dish(`guest-dish-${kind}`, 1, kind, ORIGIN),
    at: DISH_SPOTS.filter((d) => d.kind === kind).map((d) => d.at),
  })),
  { name: "helper", parts: helper("helper"), at: HELPER_SPOTS.working },
  { name: "helper-serving", parts: helper("helper-serving", true), at: HELPER_SPOTS.serving },
  { name: "customer", parts: standingPerson("customer", CUSTOMER_LOOK, ARMS_DOWN), at: QUEUE_SPOTS },
];

// ------------------------------------------------------------------ the waiters

/** What a waiter carries. */
type Carry = "drinks" | "food" | "fries";

/** What a waiter fetches. */
type Fetch = "drinks" | "food";

/** Where a waiter stands still: at a guest's (taking the order, serving), at a register, fetching. */
type WaiterStop = "order" | "register" | Fetch | "serve" | "queue";

/** Where someone stands still: a waiter's stops, the cooks' (grilling, turning, frying, shaking, at the fridge). */
type Stop = WaiterStop | "grill" | "turn" | "fry" | "shake" | "fridge";

/** A point on the floor. */
interface Spot {
  /** Across. */
  x: number;
  /** Along. */
  z: number;
}

/** A part of a waiter's round: walking along points, or standing still somewhere. */
type Move =
  | { kind: "walk"; points: readonly Spot[]; carry: readonly Carry[] }
  | {
      kind: "wait";
      what: Stop;
      at: Spot;
      face: number;
      seconds: number;
      carry: readonly Carry[];
      pose?: Pose;
      /** At a register: which one (from 0). */
      register?: number;
    };

/** Someone's round, over and over; `offset` seconds into it at the start. */
export interface Round {
  /** Whose. */
  name: string;
  /** Its moves, in turn. */
  moves: readonly Move[];
  /** How long the round takes. */
  seconds: number;
  /** How far into the round it is at the start. */
  offset: number;
}

/** A waiter's round. */
export interface WaiterRoute extends Round {
  /** Where its right hand goes at each register (as seen from the waiter standing there): the NFC reader, the screen. */
  reach: readonly { nfc: Vec3; screen: Vec3 }[];
}

/** How a waiter holds its arms: down, carrying, on the register's NFC reader, typing on its screen. */
type Pose = "down" | "carry" | `${"nfc" | "type"}-${number}` | "work" | "tongs";

/** How a waiter walks: `speed` (cm a second), `stride` (cm a step), legs swinging by `swing` (radians). */
export const WALK = { speed: 140, stride: 70, swing: 0.45 };

/** How long a waiter stands still (seconds): taking the order, at the register, fetching, serving. */
const WAITS: Record<Exclude<WaiterStop, "queue">, number> = { order: 5, register: 8, drinks: 4, food: 4, serve: 3 };

/**
 * The waiters' timing: every round takes as long (`slack` more than the
 * longest without waiting, room to wait for a register up to `queue`); who
 * waits for a register waits at least `least`.
 */
const TIMING = { slack: 2, queue: 20, least: 2 };

/**
 * Where the waiters stand: `gap` before the bar and the counter, `register`
 * before the register's table (close enough to reach it), `aisle` into the
 * aisle; waiting for a register `queue.back` behind them, `queue.apart` from
 * each other.
 */
const STAND = { gap: 40, register: 28, aisle: 35, queue: { back: 70, apart: 40 } };

/** Where the waiters walk: the lanes between the bar and the sets, before the counter, along the aisles. */
const LANES = (() => {
  const { table, bench } = BEER_SET;
  const half = bench.apart + bench.d / 2;
  const barFront = sceneBounds("bar-tarp-front").max.x;
  const counterFront = sceneBounds("counter-tarp-front").min.z;
  const firstRow = Math.min(...SETS.map((s) => s.x)) - half;
  const setsTop = Math.max(...SETS.map((s) => s.z)) + table.w / 2;
  return { bar: (barFront + firstRow) / 2, front: (counterFront + setsTop) / 2, barFront, counterFront };
})();

/** How small a step or a bend counts as none (cm). */
const STRAIGHT = { tiny: 1e-6 };

/**
 * A way without turning back on itself: points where it would go back the
 * way it came (along the same line) or stand still are left out, so it walks
 * straight on (e.g. along an aisle from one table to the next, not to the
 * lane and back).
 *
 * @param points - the way
 * @returns the way, straightened
 */
function straightened(points: readonly Spot[]): Spot[] {
  const { tiny } = STRAIGHT;
  const out: Spot[] = [];
  for (const q of points) {
    const last = out.at(-1);
    if (last && Math.hypot(q.x - last.x, q.z - last.z) < tiny) continue;
    out.push(q);
    // drop a corner where the way turns right back along the same line
    for (;;) {
      const end = out.length - 1;
      const [a, b, c] = [out.at(end - 2), out.at(end - 1), out.at(end)];
      if (end < 2 || !a || !b || !c) break;
      const ab = { x: b.x - a.x, z: b.z - a.z };
      const bc = { x: c.x - b.x, z: c.z - b.z };
      const cross = ab.x * bc.z - ab.z * bc.x;
      if (Math.abs(cross) > tiny || ab.x * bc.x + ab.z * bc.z >= 0) break;
      out.splice(out.indexOf(b), 1);
    }
  }
  return out;
}

/**
 * The way from a spot to the bar's lane (the lanes join there).
 *
 * @param spot - where from
 * @param viaFront - whether the way goes along the lane before the counter first
 * @returns the points
 */
function toLane(spot: Spot, viaFront = false): Spot[] {
  return viaFront
    ? [spot, { x: spot.x, z: LANES.front }, { x: LANES.bar, z: LANES.front }]
    : [spot, { x: LANES.bar, z: spot.z }];
}

/**
 * Which way a waiter faces from one spot towards another.
 *
 * @param from - where the waiter stands
 * @param to - what it faces
 * @returns the heading (a quarter turn faces +x)
 */
function facing(from: Spot, to: Spot): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

/** The register's NFC reader's top and its screen, on the register (its own coordinates). */
const BOX_NFC = boxBounds("nfc-mark");
const BOX_SCREEN = boxBounds("screen");

/**
 * Bounds of a part of the register by name.
 *
 * @param name - its name
 * @returns its bounds
 */
function boxBounds(name: string): ReturnType<typeof partBounds> {
  const found = BOX_PARTS.find((p) => p.name === name);
  if (!found) throw new Error(`the register has no ${name}`);
  return partBounds(found);
}

/**
 * The middle of bounds.
 *
 * @param b - the bounds
 * @returns their middle
 */
function middleOf(b: ReturnType<typeof partBounds>): Vec3 {
  return { x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2 };
}

/** The places a waiter goes to: the waiters' registers, the bar, the food counter. */
const PLACES = (() => {
  const closing = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("bar-end-")));
  const registers = sceneRepeat("waiter-register").at;
  const barTables = sceneRepeat("bar-table").at;
  const food = sceneBounds("counter-2-top-board");
  return {
    // the right shoulder (at +x facing the register) over the register's NFC reader
    registers: registers.map((r) => ({
      at: { x: r.x + middleOf(BOX_NFC).x - FIGURE.shoulder.apart, z: closing.max.z + STAND.register },
      register: r,
    })),
    // where a waiter waits while both registers are busy: behind them, side by side
    queue: (k: number): Spot => {
      const spots = registers.map((r) => r.x + middleOf(BOX_NFC).x - FIGURE.shoulder.apart);
      const x =
        spots.reduce((sum, v) => sum + v, 0) / spots.length + (k - (WAITERS.length - 1) / 2) * STAND.queue.apart;
      return { x, z: closing.max.z + STAND.register + STAND.queue.back };
    },
    drinks: { x: LANES.barFront + STAND.gap, z: barTables[Math.floor(barTables.length / 2)].z },
    food: { x: (food.min.x + food.max.x) / 2, z: LANES.counterFront - STAND.gap },
  };
})();

/**
 * Where a waiter's right hand goes at a register (as seen from the waiter
 * standing before it): the NFC reader's top (the hand on it), the screen.
 *
 * @param register - which register
 * @returns the targets
 */
function reachAt(register: (typeof PLACES.registers)[number]): { nfc: Vec3; screen: Vec3 } {
  const face = facing(register.at, register.register);
  const local = (q: Vec3): Vec3 => {
    const x = register.register.x + q.x - register.at.x;
    const z = register.register.z + q.z - register.at.z;
    return {
      x: x * Math.cos(face) - z * Math.sin(face),
      y: register.register.y + q.y,
      z: x * Math.sin(face) + z * Math.cos(face),
    };
  };
  return {
    nfc: local({ ...middleOf(BOX_NFC), y: BOX_NFC.max.y + FIGURE.arm.hand }),
    screen: local({ ...middleOf(BOX_SCREEN), z: BOX_SCREEN.max.z }),
  };
}

/** How a waiter gets to a register in a round: which one, and how long it waits for it first (none: straight there). */
interface RegisterPlan {
  /** Which register. */
  register: number;
  /** Seconds waiting behind the registers first. */
  wait: number;
}

/**
 * One round of a waiter: from the guest's table (the order) to a register
 * (straight there, or waiting behind the registers first), to fetch the
 * drinks and/or the food, back to the guest (serving, as long as it takes to
 * fill the round's `seconds`), and on to the next round's table.
 *
 * @param k - which waiter
 * @param r - which of its rounds
 * @param plan - its register and its waiting
 * @param seconds - how long the round takes (none: as short as it can be)
 * @returns the round's moves
 */
function roundMoves(k: number, r: number, plan: RegisterPlan, seconds?: number): Move[] {
  const { row, pair, fetch } = WAITERS[k].rounds[r];
  const set = servedSet(row, pair);
  const guestSpot = { x: set.x, z: set.z - BEER_SET.table.w / 2 - STAND.aisle };
  const guestSeat = seatAt(set, SEATS.along[SEATS.along.length - 1], -1, 0);
  const register = PLACES.registers[plan.register];
  const queue = PLACES.queue(k);
  const ways: Record<Exclude<WaiterStop, "queue">, Spot[]> = {
    order: toLane(guestSpot),
    serve: toLane(guestSpot),
    register: toLane(register.at),
    drinks: toLane(PLACES.drinks),
    food: toLane(PLACES.food, true),
  };
  const spots: Record<Exclude<WaiterStop, "queue">, Spot> = {
    order: guestSpot,
    serve: guestSpot,
    register: register.at,
    drinks: PLACES.drinks,
    food: PLACES.food,
  };
  const faces: Record<Exclude<WaiterStop, "queue">, number> = {
    order: facing(guestSpot, guestSeat),
    serve: facing(guestSpot, guestSeat),
    register: facing(register.at, register.register),
    drinks: facing(PLACES.drinks, { x: LANES.barFront, z: PLACES.drinks.z }),
    food: facing(PLACES.food, { x: PLACES.food.x, z: LANES.counterFront }),
  };
  const moves: Move[] = [];
  let carry: Carry[] = [];
  const stops: Exclude<WaiterStop, "queue">[] = ["order", "register", ...fetch, "serve"];
  stops.forEach((what, i) => {
    if (i > 0) {
      const from = stops[i - 1];
      if (what === "register" && plan.wait > 0) {
        // both registers busy: waiting behind them until one is free
        moves.push({ kind: "walk", points: straightened([...ways[from], ...toLane(queue).reverse()]), carry });
        moves.push({
          kind: "wait",
          what: "queue",
          at: queue,
          face: facing(queue, register.at),
          seconds: plan.wait,
          carry,
        });
        moves.push({ kind: "walk", points: [queue, register.at], carry });
      } else moves.push({ kind: "walk", points: straightened([...ways[from], ...[...ways[what]].reverse()]), carry });
    }
    if (what === "drinks" || what === "food") carry = [...carry, what];
    moves.push({
      kind: "wait",
      what,
      at: spots[what],
      face: faces[what],
      seconds: WAITS[what],
      carry,
      ...(what === "register" ? { register: plan.register } : {}),
    });
  });
  // and on to the next round's table (the first's after the last)
  const rounds = WAITERS[k].rounds;
  const next = rounds[(r + 1) % rounds.length];
  const nextSet = servedSet(next.row, next.pair);
  const nextSpot = { x: nextSet.x, z: nextSet.z - BEER_SET.table.w / 2 - STAND.aisle };
  moves.push({ kind: "walk", points: straightened([...toLane(guestSpot), ...toLane(nextSpot).reverse()]), carry: [] });
  if (seconds !== undefined) {
    // the serving as long as it takes to fill the round
    const serve = moves.length - 2;
    const last = moves[serve];
    if (last.kind === "wait") moves[serve] = { ...last, seconds: last.seconds + seconds - roundSeconds(moves) };
  }
  return moves;
}

/**
 * How long into a round a waiter gets to the register: straight there, or to
 * the waiting spot behind the registers, and on from there.
 *
 * @param k - which waiter
 * @param r - which of its rounds
 * @param register - which register
 * @returns the seconds: arriving straight, arriving at the waiting spot, walking on from it
 */
function registerTimes(k: number, r: number, register: number): { straight: number; queue: number; onward: number } {
  const time = (moves: Move[], what: Stop): number => {
    let t = 0;
    for (const move of moves) {
      if (move.kind === "wait" && move.what === what) return t;
      t += duration(move);
    }
    return t;
  };
  const straight = time(roundMoves(k, r, { register, wait: 0 }), "register");
  const queued = roundMoves(k, r, { register, wait: 1 });
  const queue = time(queued, "queue");
  return { straight, queue, onward: time(queued, "register") - queue - 1 };
}

/**
 * The waiters' rounds, planned together: every round equally long, the
 * waiters spread over it; at the registers each takes the one it prefers
 * (they take turns), the other if that one is busy, and if both are busy it
 * waits behind them until one is free. Never two at one register.
 */
const WAITER_PLAN = (() => {
  const rounds = Math.max(...WAITERS.map((w) => w.rounds.length));
  const registers = PLACES.registers.length;
  const longest = Math.max(
    ...WAITERS.flatMap((w, k) =>
      w.rounds.flatMap((_, r) =>
        PLACES.registers.map((_register, c) => roundSeconds(roundMoves(k, r, { register: c, wait: 0 }))),
      ),
    ),
  );
  const round = Math.ceil(longest + TIMING.queue + TIMING.slack);
  const total = round * rounds;
  const offsets = WAITERS.map((w) => w.start);
  const at = WAITS.register;
  // the registers' busy times (from, on the shared clock, `at` seconds each; round and round)
  const busy: { register: number; from: number; who: string }[] = [];
  const since = (t: number, from: number): number => (((t - from) % total) + total) % total;
  // nobody else at it all the time from then on
  const free = (c: number, t: number, who: string): boolean =>
    busy.every((b) => b.register !== c || b.who === who || (since(t, b.from) >= at && total - since(t, b.from) >= at));
  const plans: RegisterPlan[][] = WAITERS.map((w) => w.rounds.map((_, r) => ({ register: r % registers, wait: 0 })));
  const events = WAITERS.flatMap((w, k) => w.rounds.map((_, r) => ({ k, r })))
    .map((e) => {
      const start = (((e.r * round - offsets[e.k]) % total) + total) % total;
      return { ...e, start, prefer: (e.k + e.r) % registers };
    })
    // (on the clock, round and round)
    .map((e) => ({ ...e, arrive: (e.start + registerTimes(e.k, e.r, e.prefer).straight) % total }))
    // first come, first served
    .sort((a, b) => a.arrive - b.arrive);
  /**
   * Plans one round's register: the preferred one if free when it gets there,
   * else the other, else waiting behind them for the first that is free.
   *
   * @param event - the waiter's round
   * @param event.k - which waiter
   * @param event.r - which round
   * @param event.start - when the round starts on the shared clock
   * @param event.prefer - the register it prefers
   * @param isFree - whether a register is free for it at a moment
   */
  const plan = (
    { k, r, start, prefer }: { k: number; r: number; start: number; prefer: number },
    isFree: (c: number, t: number, who: string) => boolean,
  ): void => {
    const who = `${k}-${r}`;
    const mine = busy.findIndex((b) => b.who === who);
    if (mine >= 0) busy.splice(mine, 1);
    const choices = [prefer, ...Array.from({ length: registers }, (_, c) => c).filter((c) => c !== prefer)];
    const straight = choices.find((c) => isFree(c, start + registerTimes(k, r, c).straight, who));
    if (straight !== undefined) {
      plans[k][r] = { register: straight, wait: 0 };
      busy.push({ register: straight, from: (start + registerTimes(k, r, straight).straight) % total, who });
      return;
    }
    // both busy: wait behind them for the first that is free
    let best = { register: prefer, wait: Infinity };
    for (const c of choices) {
      const { queue, onward } = registerTimes(k, r, c);
      const earliest = start + queue + TIMING.least + onward;
      // the moments it could go: as soon as it can, or when someone leaves that register (the next time round)
      const candidates = [earliest, ...busy.filter((b) => b.register === c).map((b) => b.from + at)].map(
        (t) => earliest + since(t, earliest),
      );
      const go = Math.min(...candidates.filter((t) => free(c, t, who)));
      if (go - earliest < best.wait) best = { register: c, wait: go - earliest + TIMING.least };
    }
    plans[k][r] = best;
    const { queue, onward } = registerTimes(k, r, best.register);
    busy.push({ register: best.register, from: (start + queue + best.wait + onward) % total, who });
  };
  // in the order they get there: a register is busy while someone planned before is at it
  for (const event of events) plan(event, free);
  // and again, from the last to get there back, for those whose time at the register runs into another's
  // (coming round from the end of the clock): the later one gives way, until none does
  for (let again = 0; again < events.length; again++) {
    const clash = [...events].reverse().find((event) => {
      const who = `${event.k}-${event.r}`;
      const mine = busy.find((b) => b.who === who);
      return mine !== undefined && !free(mine.register, mine.from, who);
    });
    if (!clash) break;
    plan(clash, free);
  }
  return { plans, round, offsets };
})();

/**
 * A waiter's rounds, one after the other (see {@link WAITER_PLAN}).
 *
 * @param k - which waiter
 * @returns its route
 */
function waiterRoute(k: number): WaiterRoute {
  const { plans, round, offsets } = WAITER_PLAN;
  const moves = WAITERS[k].rounds.flatMap((_, r) => roundMoves(k, r, plans[k][r], round));
  return {
    name: `waiter-${k + 1}`,
    moves,
    seconds: roundSeconds(moves),
    offset: offsets[k],
    reach: PLACES.registers.map(reachAt),
  };
}

/**
 * How long a move takes.
 *
 * @param move - the move
 * @returns its seconds
 */
function duration(move: Move): number {
  return move.kind === "wait" ? move.seconds : length(move.points) / WALK.speed;
}

/**
 * How long a way is.
 *
 * @param points - its points
 * @returns its length
 */
function length(points: readonly Spot[]): number {
  return points.slice(1).reduce((sum, to, i) => sum + Math.hypot(to.x - points[i].x, to.z - points[i].z), 0);
}

/** The waiters' rounds. */
export const WAITER_ROUTES: readonly WaiterRoute[] = WAITERS.map((_, k) => waiterRoute(k));

/** Where a waiter is at a moment: position, heading, what it carries, whether and how far it has walked. */
export interface WaiterState {
  /** Across. */
  x: number;
  /** Along. */
  z: number;
  /** Which way it faces (a quarter turn faces +x). */
  heading: number;
  /** What it carries. */
  carry: readonly Carry[];
  /** Whether it is walking. */
  walking: boolean;
  /** How far it has walked in this round (for its steps). */
  walked: number;
  /** How it holds its arms. */
  pose: Pose;
  /** Where it stands still (none while walking), and for how long it has. */
  stop?: Stop;
  /** Seconds it has stood still there. */
  waited: number;
  /** At a register: which one (from 0). */
  register?: number;
}

/**
 * Where a waiter is a number of seconds into its round (over and over).
 *
 * @param route - the waiter's round
 * @param seconds - the time
 * @returns where it is
 */
export function waiterAt(route: Round, seconds: number): WaiterState {
  let t = ((seconds % route.seconds) + route.seconds) % route.seconds;
  let walked = 0;
  for (const move of route.moves) {
    const d = duration(move);
    if (t >= d) {
      t -= d;
      if (move.kind === "walk") walked += length(move.points);
      continue;
    }
    if (move.kind === "wait") {
      // at the register: first the hand on the NFC reader, then typing on the screen
      const n = (move.register ?? 0) + 1;
      const login: Pose | undefined =
        move.what === "register" ? (t < move.seconds / 2 ? `nfc-${n}` : `type-${n}`) : undefined;
      return {
        ...move.at,
        heading: move.face,
        carry: move.carry,
        walking: false,
        walked,
        pose: move.pose ?? login ?? holding(move.carry),
        stop: move.what,
        waited: t,
        register: move.register,
      };
    }
    let left = t * WALK.speed;
    walked += left;
    for (let i = 1; i < move.points.length; i++) {
      const [from, to] = [move.points[i - 1], move.points[i]];
      const step = Math.hypot(to.x - from.x, to.z - from.z);
      if (left <= step && step > 0) {
        const f = left / step;
        return {
          x: from.x + (to.x - from.x) * f,
          z: from.z + (to.z - from.z) * f,
          heading: facing(from, to),
          carry: move.carry,
          walking: true,
          walked,
          pose: holding(move.carry),
          waited: 0,
        };
      }
      left -= step;
    }
  }
  const first = route.moves[0];
  if (first.kind !== "wait") throw new Error("a waiter's round starts standing");
  return {
    ...first.at,
    heading: first.face,
    carry: first.carry,
    walking: false,
    walked: 0,
    pose: first.pose ?? holding(first.carry),
    stop: first.what,
    waited: 0,
  };
}

/**
 * How a waiter holds its arms when not at the register: forward when it
 * carries something, down otherwise.
 *
 * @param carry - what it carries
 * @returns the pose
 */
function holding(carry: readonly Carry[]): Pose {
  return carry.length > 0 ? "carry" : "down";
}

/**
 * The waiters' figures (see {@link WAITER_MODEL}, {@link WAITER_MAN_MODEL}):
 * all in black, a black apron (`apron`; the men's `manApron`), the women in a
 * skirt,
 * the arms held forward to carry, legs apart from the body (they swing at the
 * hips), and what it carries: mugs of beer or a plate of food.
 */
const WAITER = {
  skirt: { from: 45, hem: 25, knee: { r: 21, up: 25 }, waist: { r: 16, up: 47 } },
  apron: { w: 26, h: 44, t: 1, up: 70, out: 22 },
  manApron: { w: 30, h: 50, t: 1, up: 66, out: 18 },
  leg: { r: 5, apart: 8, hip: 50 },
  arms: { elbow: { x: 20, up: 108, z: 6 }, hand: { x: 11, up: 104, z: 30 } },
  // the arm's lengths (shoulder to elbow, elbow to the hand's middle)
  reach: { upper: 30, fore: 27 },
  // the black band on the right wrist: from `from` to `to` of the way back from the hand to the elbow, `out` over the skin
  band: { from: 0.18, to: 0.32, out: 0.6 },
  mugs: { apart: 12, z: 36, below: 4 },
  plate: { r: 12, h: 1.5, z: 36, below: 3, food: { r: 7, h: 6 } },
};

/** A waiter's figure: the body, the arms, the two legs (each swinging at its hip), what it carries. */
export interface WaiterModel {
  /** The body (all but the arms and the legs). */
  body: readonly BoxPart[];
  /** The arms: hanging down, or held forward to carry. */
  arms: Record<"down" | "carry", readonly BoxPart[]>;
  /** The legs: the hip each swings at, its parts. */
  legs: readonly { hip: Vec3; parts: readonly BoxPart[] }[];
  /** What it carries: drinks or food. */
  carry: Record<Fetch, readonly BoxPart[]>;
}

/** The women waiting: all in black (skirt, top, apron), blond hair. */
const WAITER_LOOK: Look = { shirt: "black", trousers: "black", hair: "hairBlond" };

/** The men waiting: all in black too. */
const WAITER_MAN_LOOK: Look = { shirt: "black", trousers: "black", hair: "hair" };

/**
 * The waiter's arms: the right one to its elbow and hand, the left one (by
 * default hanging down), the black band on the right wrist.
 *
 * @param elbow - the right elbow
 * @param hand - the right hand's middle
 * @param leftElbow - the left elbow
 * @param leftHand - the left hand's middle
 * @returns their parts
 */
function waiterArms(
  elbow: Vec3,
  hand: Vec3,
  leftElbow: Vec3 = standingPoint(ARMS_DOWN.elbow, 1),
  leftHand: Vec3 = standingPoint(ARMS_DOWN.hand, 1),
): BoxPart[] {
  const { band } = WAITER;
  const back = (f: number): Vec3 => ({
    x: hand.x + (elbow.x - hand.x) * f,
    y: hand.y + (elbow.y - hand.y) * f,
    z: hand.z + (elbow.z - hand.z) * f,
  });
  return [
    ...armParts("waiter", WAITER_LOOK, STANDING_BASE, 0, elbow, hand),
    ...armParts("waiter", WAITER_LOOK, STANDING_BASE, 1, leftElbow, leftHand),
    {
      kind: "tube",
      name: "waiter-band",
      material: "black",
      radius: FIGURE.arm.fore + band.out,
      points: [back(band.from), back(band.to)],
      position: ORIGIN,
    },
  ];
}

/**
 * A point of a standing person, on one side.
 *
 * @param q - the point (for the left side)
 * @param side - which side: -1 (the right) or 1
 * @returns the point
 */
function standingPoint(q: StandingPoint, side: number): Vec3 {
  return { x: side * q.x, y: FESTIVAL_FLOOR + q.up, z: q.z };
}

/**
 * The waiter's arms with the right hand reaching for a point (at the
 * register: its NFC reader or its screen), the left one hanging down; the
 * elbow bends down between, or the arm is stretched out if it is far.
 *
 * @param target - where the right hand's middle goes (as seen from the waiter)
 * @returns the arms' parts
 */
export function waiterReach(target: Vec3): BoxPart[] {
  return waiterArms(elbowFor(target), target);
}

/**
 * Where a standing person's right elbow is when its hand reaches for a
 * point: bent down between, or the arm stretched out if it is far.
 *
 * @param target - where the right hand's middle goes (as seen from the person)
 * @returns the elbow
 */
function elbowFor(target: Vec3): Vec3 {
  const { upper, fore } = WAITER.reach;
  const shoulder = shoulderAt(STANDING_BASE, 0);
  const to = { x: target.x - shoulder.x, y: target.y - shoulder.y, z: target.z - shoulder.z };
  const d = Math.hypot(to.x, to.y, to.z);
  const way = { x: to.x / d, y: to.y / d, z: to.z / d };
  // how far along the way the elbow is, and how far it bends out of it (downwards)
  const along = d >= upper + fore ? (upper * d) / (upper + fore) : (upper * upper - fore * fore + d * d) / (2 * d);
  const bend = Math.sqrt(Math.max(0, upper * upper - along * along));
  // straight down, less its part along the arm: the way the elbow bends (outwards if the arm points straight down)
  const down = { x: way.x * way.y, y: way.y * way.y - 1, z: way.z * way.y };
  const size = Math.hypot(down.x, down.y, down.z);
  const bendWay = size > 0 ? { x: down.x / size, y: down.y / size, z: down.z / size } : { x: -1, y: 0, z: 0 };
  return {
    x: shoulder.x + way.x * along + bendWay.x * bend,
    y: shoulder.y + way.y * along + bendWay.y * bend,
    z: shoulder.z + way.z * along + bendWay.z * bend,
  };
}

/** The waiter, standing round the origin facing +z (see {@link WAITER}). */
export const WAITER_MODEL: WaiterModel = (() => {
  const { skirt, apron, leg, arms, mugs, plate } = WAITER;
  const look = WAITER_LOOK;
  const at = standingPoint;
  const hands = FESTIVAL_FLOOR + arms.hand.up;
  const { shoe } = FIGURE;
  return {
    body: [
      {
        kind: "lathe",
        name: "waiter-skirt",
        material: "black",
        axis: "y",
        profile: [
          { r: 0, along: 0 },
          { r: skirt.hem, along: 0 },
          { r: skirt.knee.r, along: skirt.knee.up },
          { r: skirt.waist.r, along: skirt.waist.up },
          { r: 0, along: skirt.waist.up },
        ],
        position: { x: 0, y: FESTIVAL_FLOOR + skirt.from, z: 0 },
      },
      block(
        "waiter-apron",
        "black",
        { x: 0, y: FESTIVAL_FLOOR + apron.up, z: apron.out },
        { w: apron.w, h: apron.h, d: apron.t },
      ),
      ...upperBody("waiter", look, STANDING_BASE, []),
    ],
    arms: {
      down: waiterArms(at(ARMS_DOWN.elbow, -1), at(ARMS_DOWN.hand, -1)),
      carry: waiterArms(at(arms.elbow, -1), at(arms.hand, -1), at(arms.elbow, 1), at(arms.hand, 1)),
    },
    legs: [-1, 1].map((side, k) => {
      const hip = { x: side * leg.apart, y: FESTIVAL_FLOOR + leg.hip, z: 0 };
      return {
        hip,
        parts: [
          {
            kind: "tube",
            name: `waiter-leg-${k + 1}`,
            material: "skin",
            radius: leg.r,
            points: [
              { ...hip, y: hip.y - leg.r },
              { ...hip, y: FESTIVAL_FLOOR + FIGURE.standing.ankle },
            ],
            position: ORIGIN,
          },
          block(
            `waiter-shoe-${k + 1}`,
            "black",
            { x: hip.x, y: FESTIVAL_FLOOR + shoe.h / 2, z: shoe.forward },
            { w: shoe.w, h: shoe.h, d: shoe.d },
          ),
        ],
      };
    }),
    carry: {
      drinks: [-1, 0, 1].flatMap((side, k) =>
        mug(`waiter-mug-${k + 1}`, { x: side * mugs.apart, y: hands - mugs.below, z: mugs.z }),
      ),
      food: [
        {
          kind: "cylinder",
          name: "waiter-plate",
          material: "sumupWhite",
          axis: "y",
          radius: plate.r,
          length: plate.h,
          position: { x: 0, y: hands - plate.below + plate.h / 2, z: plate.z },
        },
        ellipsoid(
          "waiter-plate-chicken",
          "chickenBrown",
          { x: 0, y: hands - plate.below + plate.h, z: plate.z },
          plate.food.r,
          plate.food.h,
        ),
      ],
    },
  };
})();

// ------------------------------------------------------------------ the cooks

/**
 * The cooks at the grill and the fryer (see {@link WORKER_ROUTES}): their
 * `work` (how long at the grill or the fryer), `turn` (turning a sausage),
 * `shake` (shaking the basket, `shakes` times, lifted `lift` and shaken
 * `by`), `fridge` (fetching fries); `behind` the grill and the fryer, `before`
 * the fridge, walking `clear` past the white tables; the `tongs` (`length`
 * long, `r` round, their tips `apart`); the fries' `box` held before them.
 */
const COOKS = {
  work: { grill: 6, fry: 5, back: 2 },
  turn: 1.5,
  shake: { seconds: 2, shakes: 4, lift: 6, by: 3 },
  fridge: 3,
  behind: 22,
  before: 30,
  clear: 30,
  tongs: { length: 24, r: 0.4, apart: 1.6, up: 2 },
  box: { w: 18, h: 12, d: 10, up: 100, z: 28 },
  carry: { elbow: { x: 18, up: 108, z: 8 }, hand: { x: 10, up: 102, z: 24 } },
};

/** A cook's round: the grill's (grilling, now and then turning a sausage), the fryer's (frying, shaking, fetching fries). */
export interface WorkerRoute extends Round {
  /** Where the tongs' tips reach (as seen from the cook at the grill). */
  tongs?: Vec3;
}

/**
 * A point of the scene as seen from someone standing at a spot facing a way.
 *
 * @param q - the point
 * @param spot - where it stands
 * @param face - which way it faces
 * @returns the point as seen from there
 */
function seenFrom(q: Vec3, spot: Spot, face: number): Vec3 {
  const x = q.x - spot.x;
  const z = q.z - spot.z;
  return { x: x * Math.cos(face) - z * Math.sin(face), y: q.y, z: x * Math.sin(face) + z * Math.cos(face) };
}

/**
 * The round's length in seconds.
 *
 * @param moves - its moves
 * @returns their time
 */
function roundSeconds(moves: readonly Move[]): number {
  return moves.reduce((sum, m) => sum + duration(m), 0);
}

/** The cooks' rounds at the grill and at the fryer. */
export const WORKER_ROUTES: { grill: WorkerRoute; fryer: WorkerRoute } = (() => {
  const grill = sceneBounds("kitchen-grill-body");
  const fryer = sceneBounds("kitchen-fryer-body");
  const door = sceneBounds("kitchen-fridge-1-door");
  const back = Math.PI;
  const grillSpot = { x: (grill.min.x + grill.max.x) / 2, z: grill.max.z + COOKS.behind };
  const grillMoves: Move[] = [
    { kind: "wait", what: "grill", at: grillSpot, face: back, seconds: COOKS.work.grill, carry: [], pose: "work" },
    { kind: "wait", what: "turn", at: grillSpot, face: back, seconds: COOKS.turn, carry: [], pose: "tongs" },
  ];
  const { axis } = FESTIVAL_GRILL_SAUSAGE;
  // the fryer's cook walks round the white tables' back to the fridge and back with new fries
  const whiteBack = Math.max(...sceneRepeat("white-table").at.map((at) => at.z)) + BEER_SET.table.w / 2 + COOKS.clear;
  const frySpot = { x: (fryer.min.x + fryer.max.x) / 2, z: fryer.max.z + COOKS.behind };
  const fridgeSpot = { x: (door.min.x + door.max.x) / 2, z: door.min.z - COOKS.before };
  const way = [frySpot, { x: frySpot.x, z: whiteBack }, { x: fridgeSpot.x, z: whiteBack }, fridgeSpot];
  const fryMoves: Move[] = [
    { kind: "wait", what: "fry", at: frySpot, face: back, seconds: COOKS.work.fry, carry: [], pose: "work" },
    { kind: "wait", what: "shake", at: frySpot, face: back, seconds: COOKS.shake.seconds, carry: [], pose: "work" },
    { kind: "wait", what: "fry", at: frySpot, face: back, seconds: COOKS.work.fry, carry: [], pose: "work" },
    { kind: "walk", points: way, carry: [] },
    { kind: "wait", what: "fridge", at: fridgeSpot, face: 0, seconds: COOKS.fridge, carry: ["fries"], pose: "carry" },
    { kind: "walk", points: [...way].reverse(), carry: ["fries"] },
    { kind: "wait", what: "fry", at: frySpot, face: back, seconds: COOKS.work.back, carry: ["fries"], pose: "carry" },
  ];
  return {
    grill: {
      name: "cook-grill",
      moves: grillMoves,
      seconds: roundSeconds(grillMoves),
      offset: 0,
      tongs: seenFrom({ ...axis, y: axis.y + COOKS.tongs.up }, grillSpot, back),
    },
    fryer: { name: "cook-fryer", moves: fryMoves, seconds: roundSeconds(fryMoves), offset: 0 },
  };
})();

/**
 * How far the grill's turned sausage has turned at a moment: half a turn each
 * time the cook turns it.
 *
 * @param route - the grill cook's round
 * @param seconds - the time
 * @returns the angle (radians)
 */
export function sausageTurn(route: Round, seconds: number): number {
  const rounds = Math.floor(seconds / route.seconds);
  let t = seconds - rounds * route.seconds;
  let turned = 0;
  for (const move of route.moves) {
    const d = duration(move);
    if (move.kind === "wait" && move.what === "turn") turned += Math.min(Math.max(t / d, 0), 1);
    t -= d;
  }
  return Math.PI * (rounds + turned);
}

/**
 * How high the fryer's basket is lifted at a moment: shaken up and down while
 * the cook shakes it, down in the oil otherwise.
 *
 * @param route - the fryer cook's round
 * @param seconds - the time
 * @returns the lift (cm)
 */
export function basketLift(route: Round, seconds: number): number {
  const state = waiterAt(route, seconds);
  if (state.stop !== "shake") return 0;
  const { shakes, lift, by, seconds: length } = COOKS.shake;
  return lift + by * Math.abs(Math.sin((Math.PI * shakes * state.waited) / length));
}

/** The cooks' dress: white, like the helpers'. */
const COOK_LOOK = HELPER_LOOK;

/** A figure that walks: its body, its legs (each swinging at its hip), its arms in each pose, what it carries. */
export interface Walker {
  /** Its round. */
  route: Round;
  /** The body (all but the arms and the legs). */
  body: readonly BoxPart[];
  /** The legs: the hip each swings at, its parts. */
  legs: readonly { hip: Vec3; parts: readonly BoxPart[] }[];
  /** The arms in each pose it takes. */
  arms: Partial<Record<Pose, readonly BoxPart[]>>;
  /** What it carries. */
  carry: Partial<Record<Carry, readonly BoxPart[]>>;
  /** Drawn by a figure from a file instead of its body, legs and arms (once that is loaded). */
  figure?: PersonFigure;
}

/**
 * A standing person's legs in trousers, apart from the body (they swing at the hips).
 *
 * @param name - the start of their parts' names
 * @param look - what the person wears
 * @returns the legs
 */
function trouserLegs(name: string, look: Look): { hip: Vec3; parts: BoxPart[] }[] {
  const { hips, leg, shoe, standing } = FIGURE;
  return [-1, 1].map((side, k) => {
    const hip = { x: side * hips.apart, y: FESTIVAL_FLOOR + standing.hip, z: 0 };
    return {
      hip,
      parts: [
        {
          kind: "tube",
          name: `${name}-leg-${k + 1}`,
          material: look.trousers,
          radius: leg.r,
          points: [
            { ...hip, y: hip.y - leg.r },
            { ...hip, y: FESTIVAL_FLOOR + standing.ankle },
          ],
          position: ORIGIN,
        },
        block(
          `${name}-shoe-${k + 1}`,
          "black",
          { x: hip.x, y: FESTIVAL_FLOOR + shoe.h / 2, z: shoe.forward },
          { w: shoe.w, h: shoe.h, d: shoe.d },
        ),
      ],
    };
  });
}

/**
 * A cook's arms: both alike (the left mirrored), or the right one reaching
 * for a point with the tongs, the left at work.
 *
 * @param pose - the (left) elbow and hand
 * @param pose.elbow - the elbow
 * @param pose.hand - the hand's middle
 * @returns their parts
 */
function cookArms(pose: { elbow: StandingPoint; hand: StandingPoint }): BoxPart[] {
  return [0, 1].flatMap((k) => {
    const side = k === 0 ? -1 : 1;
    return armParts(
      "worker",
      COOK_LOOK,
      STANDING_BASE,
      k,
      standingPoint(pose.elbow, side),
      standingPoint(pose.hand, side),
    );
  });
}

/** The cooks' figure: body, legs, arms in their poses, the tongs and the fries they fetch. */
export const WORKER_MODEL = {
  body: [
    ellipsoid(
      "worker-pelvis",
      COOK_LOOK.trousers,
      { x: 0, y: STANDING_BASE, z: -FIGURE.pelvis.back },
      FIGURE.pelvis.r,
      FIGURE.pelvis.h,
    ),
    ...upperBody("worker", COOK_LOOK, STANDING_BASE, []),
  ] as readonly BoxPart[],
  legs: trouserLegs("worker", COOK_LOOK) as readonly { hip: Vec3; parts: readonly BoxPart[] }[],
  arms: {
    work: cookArms(HELPER),
    down: cookArms(ARMS_DOWN),
    carry: cookArms(COOKS.carry),
  },
  fries: [
    block("worker-fries-box", "paper", { x: 0, y: FESTIVAL_FLOOR + COOKS.box.up, z: COOKS.box.z }, COOKS.box),
    ellipsoid(
      "worker-fries",
      "fries",
      { x: 0, y: FESTIVAL_FLOOR + COOKS.box.up + COOKS.box.h / 2, z: COOKS.box.z },
      COOKS.box.d / 2,
      COOKS.box.d / 2,
    ),
  ] as readonly BoxPart[],
  /**
   * The grill cook's arms turning the sausage: the right hand holding the
   * tongs, their tips at the sausage; the left at work.
   *
   * @param route - the grill cook's round (where the tongs reach)
   * @returns the arms' and the tongs' parts
   */
  tongs(route: WorkerRoute): BoxPart[] {
    const tip = route.tongs ?? ORIGIN;
    const shoulder = shoulderAt(STANDING_BASE, 0);
    const to = { x: shoulder.x - tip.x, y: shoulder.y - tip.y, z: shoulder.z - tip.z };
    const d = Math.hypot(to.x, to.y, to.z);
    const { length, r, apart } = COOKS.tongs;
    const hand = { x: tip.x + (to.x / d) * length, y: tip.y + (to.y / d) * length, z: tip.z + (to.z / d) * length };
    return [
      ...armParts("worker", COOK_LOOK, STANDING_BASE, 0, elbowFor(hand), hand),
      ...armParts("worker", COOK_LOOK, STANDING_BASE, 1, standingPoint(HELPER.elbow, 1), standingPoint(HELPER.hand, 1)),
      ...[-1, 1].map((side, k): BoxPart => ({
        kind: "tube",
        name: `worker-tongs-${k + 1}`,
        material: "chrome",
        radius: r,
        points: [hand, { ...tip, x: tip.x + (side * apart) / 2 }],
        position: ORIGIN,
      })),
    ];
  },
};

/** A man waiting, standing round the origin facing +z: in black trousers, a black long apron (see {@link WAITER}). */
export const WAITER_MAN_MODEL: WaiterModel = (() => {
  const { manApron } = WAITER;
  return {
    body: [
      ellipsoid(
        "waiter-man-pelvis",
        WAITER_MAN_LOOK.trousers,
        { x: 0, y: STANDING_BASE, z: -FIGURE.pelvis.back },
        FIGURE.pelvis.r,
        FIGURE.pelvis.h,
      ),
      block(
        "waiter-man-apron",
        "black",
        { x: 0, y: FESTIVAL_FLOOR + manApron.up, z: manApron.out },
        { w: manApron.w, h: manApron.h, d: manApron.t },
      ),
      ...upperBody("waiter-man", WAITER_MAN_LOOK, STANDING_BASE, []),
    ],
    arms: WAITER_MODEL.arms,
    legs: trouserLegs("waiter-man", WAITER_MAN_LOOK),
    carry: WAITER_MODEL.carry,
  };
})();

/**
 * Alica, one of the waiters (smaller than the others): auburn hair tied back,
 * freckles, gold hoops and a gold chain, a black T-shirt, grey jeans, white
 * trainers, a black leather apron and her name on a badge.
 */
const ALICA: PersonFigure = {
  file: "alica",
  dress: {
    Skin: "skin",
    Eyes: "eyesBlue",
    Hair: "hairAuburn",
    HairBase: "hairAuburn",
    Brows: "browAuburn",
    Lips: "lips",
    Freckles: "freckles",
    Gold: "brass",
    Shirt: "black",
    Pants: "denimGrey",
    Socks: "sumupWhite",
    Shoes: "sumupWhite",
  },
  apron: "leather",
  badge: "Alica",
};

/**
 * Jenny, one of the waiters: light brown hair in two braids over her
 * shoulders, gold hoops and two gold chains, a black shirt with white buttons,
 * black jeans, dark grey trainers, a black leather apron and her name badge.
 */
const JENNY: PersonFigure = {
  file: "jenny",
  dress: {
    Skin: "skin",
    Eyes: "black",
    Hair: "hairLightBrown",
    HairBase: "hairLightBrown",
    Brows: "browBrown",
    Lips: "lips",
    Gold: "brass",
    Buttons: "sumupWhite",
    Shirt: "black",
    Pants: "black",
    Socks: "black",
    Shoes: "sneakerGrey",
  },
  apron: "leather",
  badge: "Jenny",
};

/**
 * Roland, one of the waiters: short grey hair, black glasses, a black shirt
 * and trousers, a black leather apron and his name badge on his right chest.
 */
const ROLAND: PersonFigure = {
  file: "roland",
  dress: {
    Skin: "skin",
    Eyes: "black",
    Hair: "hairGrey",
    Hair2: "hairGrey",
    Brows: "hairGrey",
    Lips: "lips",
    Glasses: "black",
    Shirt: "black",
    Shirt2: "black",
    Pants: "black",
    Socks: "black",
    Shoes: "black",
  },
  apron: "leather",
  badge: "Roland",
  badgeOn: "right",
};

/**
 * Ute, one of the waiters: brown hair lightening to blond tips, blue
 * sunglasses pushed up on her head, silver piercings, all in black, a black
 * leather apron and her name badge.
 */
const UTE: PersonFigure = {
  file: "ute",
  dress: {
    Skin: "skin",
    Eyes: "black",
    Hair: "hairBrown",
    HairBase: "hairBrown",
    HairTips: "hairBlond",
    Eyebrows: "browBrown",
    Brows: "browBrown",
    Lips: "lips",
    Frame: "black",
    Lenses: "lensBlue",
    Silver: "chrome",
    Shirt: "black",
    LightJacket: "black",
    Jacket: "black",
    Pants: "black",
    Shoes: "black",
  },
  apron: "leather",
  badge: "Ute",
};

/** The waiters' figures, one for each route. */
const WAITER_FIGURES: readonly PersonFigure[] = [ALICA, ROLAND, JENNY, UTE];

/** Everyone who moves about the tent: the waiters and the cooks. */
export const FESTIVAL_WALKERS: readonly Walker[] = [
  // the waiters: women and men by turns
  ...WAITER_ROUTES.map((route, k): Walker => ({
    route,
    body: (k % 2 === 0 ? WAITER_MODEL : WAITER_MAN_MODEL).body,
    legs: (k % 2 === 0 ? WAITER_MODEL : WAITER_MAN_MODEL).legs,
    arms: {
      down: WAITER_MODEL.arms.down,
      carry: WAITER_MODEL.arms.carry,
      ...Object.fromEntries(
        route.reach.flatMap((reach, c) => [
          [`nfc-${c + 1}`, waiterReach(reach.nfc)],
          [`type-${c + 1}`, waiterReach(reach.screen)],
        ]),
      ),
    },
    carry: WAITER_MODEL.carry,
    figure: WAITER_FIGURES[k],
  })),
  ...[WORKER_ROUTES.grill, WORKER_ROUTES.fryer].map((route): Walker => ({
    route,
    body: WORKER_MODEL.body,
    legs: WORKER_MODEL.legs,
    arms: {
      work: WORKER_MODEL.arms.work,
      down: WORKER_MODEL.arms.down,
      carry: WORKER_MODEL.arms.carry,
      tongs: WORKER_MODEL.tongs(route),
    },
    carry: { fries: WORKER_MODEL.fries },
  })),
];
