/**
 * The showman's booth "Western Saloon" on the car park, a shooting gallery
 * open towards the tent: outside built after the aerial photos, inside after
 * photos of such booths - the yellow wall with its rows of clay tubes, soft
 * toys hanging in rows and piled up at both ends, tin cans to shoot at,
 * baskets with small prizes, and the carpeted counter with the air rifles on
 * their chains. Plain parts like the tent's (centimeters), set where
 * `FESTIVAL_FAIR_SPOTS` says.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, Vec3 } from "./box-model";
import { block, FESTIVAL_FAIR_SPOTS } from "./festival-scene";
import { bar, picture, type Spot } from "./festival-shapes";

/**
 * The booth (cm): a trailer (`l` along the tent, `w` deep, `lift` above the
 * ground, `h` high with an arched white roof, its walls `t` thick), open
 * towards the tent (`open`: how long, and from where up to where over the
 * ground) into a room `deep`, a wooden front below it, the white `awning` out
 * over the visitors with colored `bulbs` along its edge, over that the `sign`,
 * a painted `wing` at both ends.
 */
const BOOTH = {
  l: 1000,
  w: 250,
  lift: 45,
  h: 235,
  t: 5,
  arch: 45,
  steps: 12,
  open: { l: 860, from: 98, to: 215 },
  deep: 180,
  front: { from: 38, d: 22 },
  awning: { l: 870, out: 130, t: 7, at: 215, up: 25 },
  bulbs: { every: 30, r: 4.5, h: 10, in: 5, looks: ["bulbRed", "bulb", "bulbYellow"] as BoxMaterial[], alike: 3 },
  tubes: { count: 3, l: 250, r: 3, in: 14, down: 6 },
  sign: { l: 870, h: 95, t: 6, up: 5 },
  wing: { w: 70, h: 330, t: 5 },
  wheel: { r: 32, w: 20, apart: 220 },
};

/**
 * The counter (cm): its top reaches `out` before the front and `in` behind it,
 * `t` thick, covered with red carpet, along its middle a mottled `strip`; on it
 * the `rifles`, each at its place along the counter and turned its own way.
 */
const COUNTER = {
  out: 26,
  in: 34,
  t: 4,
  strip: { w: 34, h: 0.4 },
  rifles: [
    { z: -290, turn: 0.1 },
    { z: -40, turn: -0.08 },
    { z: 215, turn: 0.06 },
  ],
};

/**
 * An air rifle lying on its side (cm), along +z from its butt: the wooden
 * `stock` seen from above, `t` thick; the dark `action` and the barrel on it,
 * the bolt's handle, and the chain that holds it to the booth.
 */
const RIFLE = {
  stock: [
    { x: -7, z: 0 },
    { x: 6, z: 0 },
    { x: 2.5, z: 28 },
    { x: 2.5, z: 72 },
    { x: -2, z: 72 },
    { x: -2.5, z: 40 },
    { x: -4, z: 30 },
  ],
  t: 4.5,
  action: { x: 0, from: 30, to: 66, r: 1.7 },
  barrel: { from: 66, to: 112, r: 0.9 },
  bolt: { z: 44, out: 7, r: 0.7 },
  chain: { z: 36, to: { x: 28, z: 52 }, r: 0.5 },
};

/**
 * The wall at the back (cm): its picture from `from` over the ground, `h` high;
 * before it in rows the small soft toys (each row's lower edge `up` the
 * picture), one `every` so far, room left for the paper `targets` in the picture; in the middle the black box with the pyramid of
 * tin `cans`.
 */
const WALL = {
  from: 95,
  h: 180,
  rows: [{ up: 61 }, { up: 91 }],
  toy: { h: 19, every: 15, off: 7, edge: 110 },
  targets: { off: 150, w: 26 },
  box: { w: 62, h: 48, d: 20, up: 58, t: 2 },
  cans: { rows: 3, r: 3.3, h: 9, gap: 0.6 },
};

/** The row hanging under the ceiling right behind the opening (cm): soft toys, between them in turns a pair of dice and a heart. */
const HANGING = {
  every: 21,
  x: 26,
  top: 211,
  toy: 25,
  dice: { every: 3, s: 12, low: 9, aside: 3, over: 0.1 },
  heart: { s: 21, t: 8, rounding: 3 },
  cord: 0.25,
  up: 24,
};

/** The big soft toys piled up at both ends on shelves (cm): how high each tier stands, how far in from the end and from the front. */
const PILE = {
  tiers: [{ up: 74 }, { up: 118 }, { up: 162 }],
  along: [{ in: 24 }, { in: 66 }],
  back: [{ x: 62 }, { x: 108 }, { x: 150 }],
  h: 50,
  less: 3,
  shelf: { t: 2, l: 88, d: 124 },
};

/** The baskets with small prizes on their shelf under the wall (cm). */
const BASKETS = {
  count: 12,
  every: 54,
  w: 40,
  h: 15,
  d: 26,
  shelf: { up: 92, t: 3, d: 34 },
  looks: ["vestRed", "tagBlue", "sumupWhite"] as BoxMaterial[],
  prizes: [{ z: -12 }, { z: 0 }, { z: 12 }],
  prize: { r: 6, h: 11, in: 4 },
};

/** The soft toys' furs, in turns: what they are made of, and their bellies and muzzles. */
const FURS: readonly { look: BoxMaterial; light: BoxMaterial }[] = [
  { look: "beechWood", light: "wallCream" },
  { look: "plushPink", light: "sumupWhite" },
  { look: "pennantYellow", light: "sumupWhite" },
  { look: "wallCream", light: "sumupWhite" },
  { look: "tagBlue", light: "wallCream" },
  { look: "plushLime", light: "wallCream" },
  { look: "tagRed", light: "wallCream" },
  { look: "stationOrange", light: "wallCream" },
  { look: "sumupWhite", light: "plushPink" },
  { look: "hairDarkBrown", light: "beechWood" },
];

/** How many furs further each row, tier or end begins, so that no two beside each other are alike. */
const FUR_STEP = 3;

/** One of a soft toy's round limbs, in shares of its height: its lowest point, how wide and how high it is. */
interface Limb {
  /** The end of its name. */
  name: string;
  /** How far towards the visitors. */
  out: number;
  /** How far to the side. */
  side: number;
  /** How far up. */
  up: number;
  /** Its radius. */
  r: number;
  /** Its height. */
  h: number;
  /** What it is made of: its fur, the light one, or black. */
  look: "look" | "light" | "dark";
}

/** What every soft toy has: a body, a head and two ears. */
const TOY: readonly Limb[] = [
  { name: "body", out: 0, side: 0, up: 0, r: 0.27, h: 0.6, look: "look" },
  { name: "head", out: 0.04, side: 0, up: 0.5, r: 0.23, h: 0.42, look: "look" },
  { name: "ear-1", out: 0, side: -0.17, up: 0.82, r: 0.085, h: 0.18, look: "look" },
  { name: "ear-2", out: 0, side: 0.17, up: 0.82, r: 0.085, h: 0.18, look: "look" },
];

/** What the big ones have besides: a belly, a muzzle with a nose, eyes, arms and feet. */
const DETAILS: readonly Limb[] = [
  { name: "belly", out: 0.09, side: 0, up: 0.1, r: 0.2, h: 0.4, look: "light" },
  { name: "muzzle", out: 0.19, side: 0, up: 0.55, r: 0.1, h: 0.16, look: "light" },
  { name: "nose", out: 0.27, side: 0, up: 0.63, r: 0.03, h: 0.05, look: "dark" },
  { name: "eye-1", out: 0.22, side: -0.09, up: 0.72, r: 0.022, h: 0.05, look: "dark" },
  { name: "eye-2", out: 0.22, side: 0.09, up: 0.72, r: 0.022, h: 0.05, look: "dark" },
  { name: "arm-1", out: 0.14, side: -0.24, up: 0.22, r: 0.09, h: 0.3, look: "look" },
  { name: "arm-2", out: 0.14, side: 0.24, up: 0.22, r: 0.09, h: 0.3, look: "look" },
  { name: "foot-1", out: 0.24, side: -0.16, up: 0, r: 0.11, h: 0.2, look: "light" },
  { name: "foot-2", out: 0.24, side: 0.16, up: 0, r: 0.11, h: 0.2, look: "light" },
];

/** How round the soft toys are drawn: in few steps from foot to top, their round this far (cm) off the true one. */
const ROUND = { steps: 6, off: 0.35 };

/** A heart's outline, in shares of its height, from its tip round. */
const HEART = [
  { z: 0, y: 0 },
  { z: 0.3, y: 0.28 },
  { z: 0.5, y: 0.55 },
  { z: 0.54, y: 0.76 },
  { z: 0.44, y: 0.94 },
  { z: 0.27, y: 1 },
  { z: 0.1, y: 0.94 },
  { z: 0, y: 0.8 },
  { z: -0.1, y: 0.94 },
  { z: -0.27, y: 1 },
  { z: -0.44, y: 0.94 },
  { z: -0.54, y: 0.76 },
  { z: -0.5, y: 0.55 },
  { z: -0.3, y: 0.28 },
];

/** The dice's looks: their cloth, and which third of the dice's picture shows it with its dots. */
const DICE: readonly BoxMaterial[] = ["pennantYellow", "tagRed", "plushLime"];

const { ground: GROUND, saloon: FRONT } = FESTIVAL_FAIR_SPOTS;

/** The room's back wall, its floor and its ceiling. */
const ROOM = { back: FRONT.x + BOOTH.deep, floor: GROUND + BOOTH.lift, top: GROUND + BOOTH.lift + BOOTH.h };

/** The booth as the game in it needs it: where its front is, its middle along the tent, half its opening's width, the ground. */
export const SHOOTING_ROOM = { front: FRONT.x, z: FRONT.z, half: BOOTH.open.l / 2, ground: GROUND };

const name = (part: string): string => `outside-fair-saloon-${part}`;

/**
 * The booth, open towards the tent.
 *
 * @returns its parts
 */
export function shootingBooth(): BoxPart[] {
  return [
    ...shell(),
    ...awning(),
    ...counter(),
    ...backWall(),
    ...hangingRow(),
    ...pile("far", -1),
    ...pile("near", 1),
    ...baskets(),
  ];
}

/**
 * The trailer round the room: its walls, floor, roof and wheels, the sign and
 * the wings.
 *
 * @returns its parts
 */
function shell(): BoxPart[] {
  const { l, w, h, t, arch, steps, open, deep, front, sign, wing, wheel, lift } = BOOTH;
  const { floor, top } = ROOM;
  const middle = floor + h / 2;
  const end = (l - open.l) / 2;
  const signZs: [Spot, Spot] = [
    { x: FRONT.x - sign.t - 1 / 2, z: FRONT.z - sign.l / 2 },
    { x: FRONT.x - sign.t - 1 / 2, z: FRONT.z + sign.l / 2 },
  ];
  const across = (part: string, from: number, to: number): BoxPart =>
    block(
      name(part),
      "sumupWhite",
      { x: FRONT.x + t / 2, y: (from + to) / 2, z: FRONT.z },
      { w: t, h: to - from, d: open.l },
    );
  return [
    block(
      name("body-back"),
      "sumupWhite",
      { x: FRONT.x + (deep + w) / 2, y: middle, z: FRONT.z },
      { w: w - deep, h, d: l },
    ),
    ...[-1, 1].flatMap((s) => [
      block(
        name(`body-end-${s < 0 ? "far" : "near"}`),
        "sumupWhite",
        { x: FRONT.x + deep / 2, y: middle, z: FRONT.z + s * (l / 2 - end / 2) },
        { w: deep, h, d: end },
      ),
      // (dark boards inside)
      block(
        name(`lining-${s < 0 ? "far" : "near"}`),
        "wagonBrown",
        { x: FRONT.x + (t + deep) / 2, y: middle, z: FRONT.z + s * (open.l / 2 - 1 / 2) },
        { w: deep - t, h, d: 1 },
      ),
    ]),
    // (dark boards at the back too, below the picture)
    block(
      name("lining-back"),
      "wagonBrown",
      { x: ROOM.back - 1 / 2, y: (floor + GROUND + WALL.from) / 2, z: FRONT.z },
      { w: 1, h: GROUND + WALL.from - floor, d: open.l },
    ),
    across("body-below", floor, GROUND + open.from),
    across("body-above", GROUND + open.to, top),
    block(
      name("floor"),
      "playWood",
      { x: FRONT.x + (t + deep) / 2, y: floor + t / 2, z: FRONT.z },
      { w: deep - t, h: t, d: open.l },
    ),
    {
      kind: "section",
      name: name("body-roof"),
      material: "sumupWhite",
      thickness: l,
      outline: [
        { x: 0, y: -t },
        { x: w, y: -t },
        ...Array.from({ length: steps + 1 }, (_, i) => {
          const share = i / steps;
          return { x: w - share * w, y: arch * Math.sin(Math.PI * share) };
        }),
      ],
      position: { x: FRONT.x, y: top, z: FRONT.z },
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
          x: FRONT.x + (side === 0 ? wheel.w : w - wheel.w),
          y: GROUND + wheel.r,
          z: FRONT.z + s * wheel.apart,
        },
      })),
    ),
    // the wooden front under the counter
    block(
      name("front"),
      "playWood",
      { x: FRONT.x - front.d / 2, y: GROUND + (front.from + open.from) / 2, z: FRONT.z },
      { w: front.d, h: open.from - front.from, d: open.l },
    ),
    block(
      name("sign"),
      "charcoal",
      { x: FRONT.x - sign.t / 2, y: top + sign.up + sign.h / 2, z: FRONT.z },
      { w: sign.t, h: sign.h, d: sign.l },
    ),
    picture(name("sign-face"), "printSaloonSign", signZs, top + sign.up, sign.h),
    // a painted wing at both ends
    ...[-1, 1].map((s) =>
      block(
        name(`wing-${s < 0 ? "far" : "near"}`),
        "railingBlue",
        { x: FRONT.x - wing.t, y: GROUND + lift / 2 + wing.h / 2, z: FRONT.z + s * (sign.l / 2 + wing.w / 2) },
        { w: wing.t, h: wing.h, d: wing.w },
      ),
    ),
  ];
}

/**
 * The places of things in a row along the booth, the row's middle at its
 * middle.
 *
 * @param count - how many
 * @param every - how far from one to the next
 * @returns where along the booth each one is
 */
function row(count: number, every: number): number[] {
  return Array.from({ length: count }, (_, i) => FRONT.z + (i - (count - 1) / 2) * every);
}

/**
 * The awning, rising a little towards the visitors, the colored bulbs under
 * its edge, and the light tubes under the ceiling behind the opening.
 *
 * @returns their parts
 */
function awning(): BoxPart[] {
  const { awning: roof, bulbs, tubes, open } = BOOTH;
  const edge = { x: FRONT.x - roof.out + bulbs.in, y: GROUND + roof.at + roof.up * (1 - bulbs.in / roof.out) };
  return [
    {
      kind: "section",
      name: name("awning"),
      material: "sumupWhite",
      thickness: roof.l,
      outline: [
        { x: 0, y: 0 },
        { x: 0, y: roof.t },
        { x: -roof.out, y: roof.up + roof.t },
        { x: -roof.out, y: roof.up },
      ],
      position: { x: FRONT.x, y: GROUND + roof.at, z: FRONT.z },
    },
    ...row(Math.floor(roof.l / bulbs.every), bulbs.every).map((z, i) =>
      ball(
        name(`bulb-${i + 1}`),
        bulbs.looks[Math.floor(i / bulbs.alike) % bulbs.looks.length],
        { x: edge.x, y: edge.y - bulbs.h, z },
        bulbs.r,
        bulbs.h,
      ),
    ),
    ...row(tubes.count, tubes.l + tubes.r * 2).map((z, i) =>
      bar(
        name(`tube-${i + 1}`),
        "bulb",
        { x: FRONT.x + tubes.in, y: GROUND + open.to + tubes.down, z: z - tubes.l / 2 },
        { x: FRONT.x + tubes.in, y: GROUND + open.to + tubes.down, z: z + tubes.l / 2 },
        tubes.r,
      ),
    ),
  ];
}

/**
 * The carpeted counter with the rifles on their chains.
 *
 * @returns its parts
 */
function counter(): BoxPart[] {
  const { out, in: inside, t, strip, rifles } = COUNTER;
  const { open } = BOOTH;
  const x = FRONT.x + (inside - out) / 2;
  const top = GROUND + open.from + t;
  return [
    block(name("counter"), "vestRed", { x, y: top - t / 2, z: FRONT.z }, { w: out + inside, h: t, d: open.l }),
    block(
      name("counter-strip"),
      "carpetMottled",
      { x, y: top + strip.h / 2, z: FRONT.z },
      { w: strip.w, h: strip.h, d: open.l },
    ),
    ...rifles.flatMap(({ z, turn }, i) => rifle(name(`rifle-${i + 1}`), { x, y: top + strip.h, z: FRONT.z + z }, turn)),
  ];
}

/**
 * An air rifle lying on its side.
 *
 * @param start - the start of its parts' names
 * @param at - where its butt lies
 * @param turn - how far it is turned from along the counter (radians)
 * @returns its parts
 */
function rifle(start: string, at: Vec3, turn: number): BoxPart[] {
  const { stock, t, action, barrel, bolt, chain } = RIFLE;
  const turned = (p: Spot): Spot => ({
    x: p.x * Math.cos(turn) + p.z * Math.sin(turn),
    z: p.z * Math.cos(turn) - p.x * Math.sin(turn),
  });
  const spot = (x: number, z: number, up: number): Vec3 => {
    const p = turned({ x, z });
    return { x: at.x + p.x, y: at.y + up, z: at.z + p.z };
  };
  const middle = t / 2;
  // (the dark parts lie half sunk in its upper side)
  const upper = t;
  return [
    {
      kind: "flat",
      name: `${start}-stock`,
      material: "beechWood",
      thickness: t,
      outline: stock.map(turned),
      rounding: 1,
      position: { ...at, y: at.y + middle },
    },
    bar(`${start}-action`, "black", spot(action.x, action.from, upper), spot(action.x, action.to, upper), action.r),
    bar(`${start}-barrel`, "black", spot(action.x, barrel.from, upper), spot(action.x, barrel.to, upper), barrel.r),
    bar(`${start}-bolt`, "stainless", spot(action.x, bolt.z, upper), spot(action.x + bolt.out, bolt.z, upper), bolt.r),
    bar(`${start}-chain`, "stainless", spot(0, chain.z, chain.r), spot(chain.to.x, chain.to.z, chain.r), chain.r),
  ];
}

/**
 * The wall at the back with its picture, the small soft toys before it, and
 * in the middle the box with the tin cans.
 *
 * @returns their parts
 */
function backWall(): BoxPart[] {
  const { from, h, rows, toy, targets, box, cans } = WALL;
  const { open } = BOOTH;
  const face: [Spot, Spot] = [
    { x: ROOM.back - 1, z: FRONT.z - open.l / 2 },
    { x: ROOM.back - 1, z: FRONT.z + open.l / 2 },
  ];
  const places = row(Math.floor((open.l - 2 * toy.edge) / toy.every), toy.every).filter((z) => {
    const off = Math.abs(z - FRONT.z);
    return off > (box.w + toy.every) / 2 && Math.abs(off - targets.off) > (targets.w + toy.h) / 2;
  });
  const ledge = GROUND + from + box.up;
  const plate = (part: string, at: { x: number; y: number }, size: { w: number; h: number }): BoxPart =>
    block(name(`cans-${part}`), "charcoal", { ...at, z: FRONT.z }, { ...size, d: box.w });
  return [
    picture(name("inside"), "printSaloonInside", face, GROUND + from, h),
    ...rows.flatMap(({ up }, k) =>
      places.flatMap((z, i) =>
        softToy(
          name(`toy-${k + 1}-${i + 1}`),
          { x: ROOM.back - toy.off, y: GROUND + from + up, z },
          toy.h,
          i + k * FUR_STEP,
          false,
        ),
      ),
    ),
    plate("back", { x: ROOM.back - box.t, y: ledge + box.h / 2 }, { w: box.t, h: box.h }),
    plate("ledge", { x: ROOM.back - box.d / 2, y: ledge - box.t / 2 }, { w: box.d, h: box.t }),
    plate("top", { x: ROOM.back - box.d / 2, y: ledge + box.h + box.t / 2 }, { w: box.d, h: box.t }),
    ...Array.from({ length: cans.rows }, (_, k) =>
      row(cans.rows - k, 2 * cans.r + cans.gap).map((z, i): BoxPart => ({
        kind: "cylinder",
        name: name(`can-${k + 1}-${i + 1}`),
        material: "stainless",
        axis: "y",
        radius: cans.r,
        length: cans.h,
        position: { x: ROOM.back - box.d / 2, y: ledge + (k + 1 / 2) * cans.h, z },
      })),
    ).flat(),
  ];
}

/**
 * The row hanging right behind the opening: soft toys, pairs of dice and hearts, each
 * on its cord.
 *
 * @returns their parts
 */
function hangingRow(): BoxPart[] {
  const { every, x, top, toy, dice, heart, cord, up } = HANGING;
  const at = { x: FRONT.x + x, y: GROUND + top };
  return row(Math.floor(BOOTH.open.l / every), every).flatMap((z, i) => {
    const which = `hanging-${i + 1}`;
    const turn = Math.floor(i / dice.every);
    const kind = i % dice.every === 1 ? (["dice", "heart"] as const)[turn % 2] : "toy";
    const third = turn % DICE.length;
    const hung: Record<typeof kind, () => BoxPart[]> = {
      dice: () =>
        [-1, 1].flatMap((side, k) =>
          die(name(`${which}-die-${k + 1}`), third, {
            x: at.x + (side * dice.s) / 2,
            y: at.y - dice.s - k * dice.low,
            z: z + side * dice.aside,
          }),
        ),
      heart: () => [
        {
          kind: "profile",
          name: name(`${which}-heart`),
          material: "tagRed",
          thickness: heart.t,
          rounding: heart.rounding,
          outline: HEART.map((p) => ({ z: p.z * heart.s, y: p.y * heart.s })),
          position: { ...at, y: at.y - heart.s, z },
        },
      ],
      toy: () => softToy(name(which), { ...at, y: at.y - toy, z }, toy, i, true),
    };
    return [bar(name(`${which}-cord`), "cord", { ...at, z }, { ...at, y: at.y + up, z }, cord), ...hung[kind]()];
  });
}

/**
 * A cloth die, its dots towards the visitors.
 *
 * @param start - the start of its parts' names
 * @param third - which of the looks it has
 * @param at - the middle of its underside
 * @returns its parts
 */
function die(start: string, third: number, at: Vec3): BoxPart[] {
  const { s, over } = HANGING.dice;
  const x = at.x - s / 2 - over;
  const ends: [Spot, Spot] = [
    { x, z: at.z - s / 2 },
    { x, z: at.z + s / 2 },
  ];
  return [
    block(start, DICE[third], { ...at, y: at.y + s / 2 }, { w: s, h: s, d: s }),
    picture(`${start}-dots`, "printDice", ends, at.y, s, {
      left: third / DICE.length,
      right: (third + 1) / DICE.length,
      bottom: 0,
      top: 1,
    }),
  ];
}

/**
 * The big soft toys piled up at one end of the room, tier over tier on
 * shelves, the lowest ones peeping over the counter.
 *
 * @param which - the end's name
 * @param side - which end: -1 at the stage's, 1 at the street's
 * @returns their parts
 */
function pile(which: string, side: 1 | -1): BoxPart[] {
  const { tiers, along, back, h, less, shelf } = PILE;
  // (up to the boards inside the end)
  const end = FRONT.z + side * (BOOTH.open.l / 2 - 1);
  const middle = back[1].x;
  return tiers.flatMap(({ up }, k) => [
    block(
      name(`pile-${which}-shelf-${k + 1}`),
      "playWood",
      { x: FRONT.x + middle, y: GROUND + up - shelf.t / 2, z: end - (side * shelf.l) / 2 },
      { w: shelf.d, h: shelf.t, d: shelf.l },
    ),
    ...along.flatMap((place, i) =>
      back.flatMap(({ x }, j) => {
        const n = i * back.length + j;
        return softToy(
          name(`pile-${which}-${k + 1}-${n + 1}`),
          { x: FRONT.x + x, y: GROUND + up, z: end - side * place.in },
          // (not all alike)
          h - (n % less) * less,
          n + (k + side + 1) * FUR_STEP,
          true,
        );
      }),
    ),
  ]);
}

/**
 * The baskets with small prizes on their shelf under the wall.
 *
 * @returns their parts
 */
function baskets(): BoxPart[] {
  const { count, every, w, h, d, shelf, looks, prizes, prize } = BASKETS;
  const x = ROOM.back - shelf.d / 2;
  const top = GROUND + shelf.up;
  return [
    block(
      name("basket-shelf"),
      "playWood",
      { x, y: top - shelf.t / 2, z: FRONT.z },
      { w: shelf.d, h: shelf.t, d: count * every },
    ),
    ...row(count, every).flatMap((z, i) => [
      block(name(`basket-${i + 1}`), looks[i % looks.length], { x, y: top + h / 2, z }, { w: d, h, d: w }),
      ...prizes.map((p, k) =>
        ball(
          name(`basket-${i + 1}-prize-${k + 1}`),
          FURS[(i * prizes.length + k) % FURS.length].look,
          { x, y: top + h - prize.in, z: z + p.z },
          prize.r,
          prize.h,
        ),
      ),
    ]),
  ];
}

/**
 * A soft toy looking at the visitors.
 *
 * @param start - the start of its parts' names
 * @param at - the middle of its underside
 * @param h - how high it is
 * @param fur - which fur it has (see {@link FURS}, in turns)
 * @param big - whether it is drawn with its face, arms and feet
 * @returns its parts
 */
function softToy(start: string, at: Vec3, h: number, fur: number, big: boolean): BoxPart[] {
  const looks = { ...FURS[fur % FURS.length], dark: "black" as BoxMaterial };
  return [...TOY, ...(big ? DETAILS : [])].map((limb) =>
    ball(
      `${start}-${limb.name}`,
      looks[limb.look],
      { x: at.x - limb.out * h, y: at.y + limb.up * h, z: at.z + limb.side * h },
      limb.r * h,
      limb.h * h,
    ),
  );
}

/**
 * Something round, drawn with few faces.
 *
 * @param part - its name
 * @param material - what it is made of
 * @param bottom - its lowest point
 * @param r - its radius
 * @param h - its height
 * @returns the part
 */
function ball(part: string, material: BoxMaterial, bottom: Vec3, r: number, h: number): BoxPart {
  return {
    kind: "lathe",
    name: part,
    material,
    axis: "y",
    off: ROUND.off,
    profile: Array.from({ length: ROUND.steps + 1 }, (_, i) => {
      const angle = (i / ROUND.steps) * Math.PI;
      return { r: r * Math.sin(angle), along: (h / 2) * (1 - Math.cos(angle)) };
    }),
    position: bottom,
  };
}
