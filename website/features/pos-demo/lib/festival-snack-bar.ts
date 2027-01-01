/**
 * The snack bar "Peters Snackwelt" on the car park, open towards the street:
 * outside built after the aerial photos, inside after a photo of such a stand -
 * popcorn in tall bags and cones, candy floss in pink pails, gingerbread
 * hearts in rows, roasted almonds and other sweets in their bins, toffee
 * apples, jars on the shelves and a string of bulbs over it all. Plain parts
 * like the tent's (centimeters), set where `FESTIVAL_FAIR_SPOTS` says.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, Vec3 } from "./box-model";
import { block, ellipsoid, FESTIVAL_FAIR_SPOTS, post } from "./festival-scene";
import { bar, ORIGIN, picture, sheetClip } from "./festival-shapes";

/** What the picture of its signs is made of: where on it (pixels) each of them is. */
export const SNACK_SIGNS = {
  size: { w: 1280, h: 1024 },
  /** The gingerbread hearts, clear round them, so many side by side and in rows. */
  hearts: { w: 256, h: 230, columns: 3, count: 6 },
  /** The yellow panel under the counter, a pink shield with a heart on it. */
  panel: { x: 0, y: 480, w: 640, h: 280 },
  /** The cards with what is in the bins, one below the other, `every` so far. */
  cards: { x: 780, y: 0, w: 200, h: 80, every: 90 },
  /** What there is, on the board before the stand. */
  menu: { x: 990, y: 0, w: 290, h: 512 },
};

/** The ground it stands on, its middle, its front. */
const { ground: GROUND, snack: AT } = FESTIVAL_FAIR_SPOTS;

/**
 * The snack bar (cm, heights over the ground): its box (`w` across, `d` along
 * the tent, `lift`, `h` high, its walls `t` thick), open towards the street
 * (`open`) into a room `deep`, with a counter reaching out and in, the `flap`
 * up over it, the `header` with its name on top, a red `skirt` below; yellow
 * `panels` under the counter; before it the big ice `cone` and a `board` with
 * what there is.
 */
const SNACK = {
  w: 360,
  d: 240,
  lift: 45,
  h: 225,
  t: 5,
  roof: 5,
  open: { w: 316, from: 95, to: 215 },
  deep: 170,
  counter: { h: 5, out: 28, in: 72 },
  panels: { count: 3, w: 98, h: 43, every: 106, off: 0.4 },
  flap: { out: 140, rise: 35, t: 4 },
  header: { h: 62, t: 8 },
  skirt: { h: 36, in: 6 },
  cone: { x: -215, z: 260, foot: { r: 22, h: 6 }, r: 20, h: 75, ice: { r: 27, h: 50 } },
  board: { x: -150, z: 285, w: 60, h: 100, t: 4, edge: 3, off: 0.2 },
};

/** Where its front is, and the top of its counter. */
const FRONT = AT.z + SNACK.d / 2;
const TOP = SNACK.open.from + SNACK.counter.h;

/** The beam under the opening's upper edge (cm), `z` from the front: what hangs there is tied to it, its bulbs `every` so far. */
const BEAM = { z: -16, from: 209, to: 215, d: 6, w: 306, bulb: { every: 22, r: 2.6, h: 6 } };

/** What hangs in the opening (cm), from the left to the right, `z` from the front; each with its lowest point `up`. */
const HUNG = {
  z: -5,
  cord: 0.4,
  cones: [
    { x: -128, up: 152 },
    { x: -92, up: 146 },
    { x: -56, up: 152 },
  ],
  floss: { x: -20, up: 148 },
  bag: { x: 36, up: 118, r: 8.5, h: 78, neck: 4 },
  pails: {
    x: 108,
    chain: 205,
    r: 8,
    foot: 6.4,
    h: 13,
    lid: 1.4,
    at: [
      { x: -8, up: 186 },
      { x: 9, up: 176 },
      { x: -9, up: 162 },
      { x: 8, up: 151 },
      { x: -8, up: 138 },
      { x: 9, up: 127 },
    ],
  },
};

/** A pointed bag of popcorn (cm): its outline from the tip up, the gathered end of the foil over it, the ribbon round that; of candy floss on top a ball. */
const CONE = {
  body: [
    { r: 0, along: 0 },
    { r: 2.2, along: 1 },
    { r: 9.6, along: 36 },
    { r: 8.6, along: 42 },
    { r: 2, along: 46 },
    { r: 0, along: 46 },
  ],
  foil: [
    { r: 0, along: 0 },
    { r: 1.4, along: 0 },
    { r: 6.5, along: 8 },
    { r: 0, along: 7 },
  ],
  ribbon: { r: 2.1, h: 1.8 },
  floss: { r: 10.2, h: 24, up: 24 },
};

/** The gingerbread hearts at the back (cm), `z` from the front: in rows, each `w` wide, `h` high, on a `cord`. */
const HEARTS = {
  z: -140,
  w: 29,
  h: 26,
  rows: [
    { count: 10, every: 31, up: 184 },
    { count: 9, every: 31, up: 157 },
  ],
  cord: { from: 21, h: 12, r: 0.3 },
};

/** The shelves at the back (cm) with their jars: `every` so far, `r` round, `h` high, a lid `cap` high on each. */
const SHELVES = {
  d: 24,
  t: 2,
  w: 340,
  ups: [{ up: 108 }, { up: 133 }],
  jar: { every: 22, count: 15, r: 7, h: 15, cap: 2 },
  looks: [
    "plushPink",
    "plushLime",
    "stationOrange",
    "tagRed",
    "pennantYellow",
    "containerBlue",
    "sumupWhite",
  ] as BoxMaterial[],
};

/** The bins on the counter (cm), `z` from the front: what is heaped up in each, its card before it. */
const BINS = {
  z: -32,
  w: 42,
  d: 32,
  h: 9,
  every: 50,
  heap: { r: 14, h: 15, in: 9 },
  card: { w: 20, h: 8, off: 0.6, up: 0.5 },
  looks: ["barkBrown", "printPopcorn", "playWood", "trousersBeige", "terracotta"] as BoxMaterial[],
};

/** The little bags with a bow behind them (cm). */
const BAGS = {
  z: -62,
  count: 14,
  every: 19,
  outline: [
    { r: 0, along: 0 },
    { r: 5, along: 0 },
    { r: 5.6, along: 9 },
    { r: 1.2, along: 15 },
    { r: 4, along: 20 },
    { r: 0, along: 20 },
  ],
  bow: { r: 2.4, h: 3, up: 13.5 },
  looks: ["barkBrown", "tagRed", "printPopcorn", "plushLime", "plushPink", "stationOrange"] as BoxMaterial[],
};

/** What stands on the counter's outer ledge (cm), `z` from the front: the tray of toffee apples, the yellow baskets of lollipops. */
const LEDGE = {
  z: 13,
  tray: { x: -118, w: 62, d: 22, h: 2 },
  apple: { across: 5, along: 2, every: 11.5, r: 4.3, h: 8, stick: { r: 0.35, h: 8 } },
  baskets: [{ x: -42 }, { x: 2 }, { x: 46 }],
  basket: { w: 34, d: 21, h: 9 },
  sweets: { across: 5, along: 2, every: { x: 6.2, z: 8 }, r: 2.9, h: 5.8, stick: { r: 0.3, h: 7 } },
  cakes: { x: 112, count: 4, every: 17, w: 14, h: 4, d: 18 },
};

const name = (part: string): string => `outside-fair-snack-${part}`;

/**
 * A place at the stand.
 *
 * @param x - across from its middle
 * @param up - over the ground
 * @param z - from its front: inside when negative
 * @returns the place
 */
const place = (x: number, up: number, z: number): Vec3 => ({ x: AT.x + x, y: GROUND + up, z: FRONT + z });

/**
 * Places side by side, the row's middle at 0.
 *
 * @param count - how many
 * @param every - how far apart
 * @returns where they are
 */
const row = (count: number, every: number): number[] =>
  Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * every);

/**
 * Something turned, upright.
 *
 * @param part - its name
 * @param material - what it is made of
 * @param profile - its outline from the bottom up
 * @param position - its lowest point
 * @returns the part
 */
const turned = (
  part: string,
  material: BoxMaterial,
  profile: { r: number; along: number }[],
  position: Vec3,
): BoxPart => ({ kind: "lathe", name: name(part), material, axis: "y", profile, position });

/**
 * An outline with points evenly up it: the picture of the popcorn on it is
 * spread from point to point and would be drawn out between distant ones.
 *
 * @param profile - the outline from the bottom up, its first and its last point in the middle
 * @returns the same outline with more points
 */
function evenly(profile: { r: number; along: number }[]): { r: number; along: number }[] {
  const steps = 16;
  const sides = profile.slice(1, -1);
  const [low, high] = [sides[0].along, sides[sides.length - 1].along];
  const between = Array.from({ length: steps + 1 }, (_, i) => {
    const along = low + ((high - low) * i) / steps;
    const k = Math.max(
      1,
      sides.findIndex((p) => p.along >= along),
    );
    const [a, b] = [sides[k - 1], sides[k]];
    return { r: a.r + ((b.r - a.r) * (along - a.along)) / (b.along - a.along), along };
  });
  return [profile[0], ...between, profile[profile.length - 1]];
}

/**
 * The stand itself: its walls round the room, its roof, the counter, the flap
 * and the name over it.
 *
 * @returns its parts
 */
function shell(): BoxPart[] {
  const { w, d, lift, h, t, roof, open, deep, counter, panels, flap, header, skirt } = SNACK;
  const top = lift + h;
  const pier = (w - open.w) / 2;
  const wall = (part: string, x: number, from: number, to: number, z: number, size: { w: number; d: number }) =>
    block(name(`body-${part}`), "printSnack", place(x, (from + to) / 2, z), { ...size, h: to - from });
  const edge = { from: place(-open.w / 2, 0, 0).x, to: place(open.w / 2, 0, 0).x };
  const upper = place(0, open.to + flap.t, 0);
  return [
    wall("back", 0, lift, top, t / 2 - d, { w, d: t }),
    wall("left", (t - w) / 2, lift, top, -d / 2, { w: t, d: d - 2 * t }),
    wall("right", (w - t) / 2, lift, top, -d / 2, { w: t, d: d - 2 * t }),
    wall("pier-left", (pier - w) / 2, open.from, open.to, -t / 2, { w: pier, d: t }),
    wall("pier-right", (w - pier) / 2, open.from, open.to, -t / 2, { w: pier, d: t }),
    wall("low", 0, lift, open.from, -t / 2, { w, d: t }),
    wall("high", 0, open.to, top, -t / 2, { w, d: t }),
    block(name("floor"), "playWood", place(0, lift + t / 2, -d / 2), { w: w - 2 * t, h: t, d: d - 2 * t }),
    block(name("inside"), "wallCream", place(0, lift + h / 2, -deep - t / 2), { w: w - 2 * t, h: h - t, d: t }),
    block(name("roof"), "sumupWhite", place(0, top + roof / 2, -d / 2), { w, h: roof, d }),
    block(name("skirt"), "tagRed", place(0, lift - skirt.h / 2, -d / 2), {
      w: w - 2 * skirt.in,
      h: skirt.h,
      d: d - 2 * skirt.in,
    }),
    block(name("counter"), "stainless", place(0, TOP - counter.h / 2, (counter.out - counter.in) / 2), {
      w: open.w,
      h: counter.h,
      d: counter.out + counter.in,
    }),
    ...row(panels.count, panels.every).map((x, i) => {
      const [left, right] = [place(x - panels.w / 2, 0, panels.off), place(x + panels.w / 2, 0, panels.off)];
      const low = GROUND + (lift + open.from - panels.h) / 2;
      return picture(
        name(`panel-${i + 1}`),
        "snackSigns",
        [left, right],
        low,
        panels.h,
        sheetClip(SNACK_SIGNS.size, SNACK_SIGNS.panel),
      );
    }),
    // the flap up over the opening, printed above
    {
      kind: "quad",
      name: name("flap"),
      material: "printSnack",
      picture: true,
      points: [
        { x: edge.from, y: upper.y + flap.rise, z: FRONT + flap.out },
        { x: edge.to, y: upper.y + flap.rise, z: FRONT + flap.out },
        { ...upper, x: edge.to },
        { ...upper, x: edge.from },
      ],
      position: ORIGIN,
    },
    block(name("header"), "printSnackHeader", place(0, top + header.h / 2, -header.t / 2), {
      w,
      h: header.h,
      d: header.t,
    }),
  ];
}

/**
 * What hangs in the opening: the beam with its bulbs, the popcorn, the candy
 * floss in its pails.
 *
 * @returns its parts
 */
function hanging(): BoxPart[] {
  const { z, cord, cones, floss, bag, pails } = HUNG;
  const { bulb } = BEAM;
  const { foil, ribbon } = CONE;
  const cordTo = (part: string, x: number, up: number): BoxPart =>
    bar(name(`${part}-cord`), "plushPink", place(x, up, z), place(x, BEAM.to, z), cord);
  const cone = (part: string, x: number, up: number): BoxPart[] => {
    const neck = up + CONE.body[CONE.body.length - 1].along;
    return [
      turned(part, "printPopcorn", evenly(CONE.body), place(x, up, z)),
      turned(`${part}-foil`, "sumupWhite", foil, place(x, neck, z)),
      post(name(`${part}-ribbon`), "plushPink", place(x, 0, z), GROUND + neck, GROUND + neck + ribbon.h, ribbon.r),
      cordTo(part, x, neck),
    ];
  };
  return [
    block(name("beam"), "plushPink", place(0, (BEAM.from + BEAM.to) / 2, BEAM.z), {
      w: BEAM.w,
      h: BEAM.to - BEAM.from,
      d: BEAM.d,
    }),
    ...row(Math.floor(BEAM.w / bulb.every), bulb.every).map((x, i) =>
      ellipsoid(name(`bulb-${i + 1}`), "bulb", place(x, BEAM.from - bulb.h, BEAM.z), bulb.r, bulb.h),
    ),
    ...cones.flatMap(({ x, up }, i) => cone(`cone-bag-${i + 1}`, x, up)),
    ...cone("floss", floss.x, floss.up),
    ellipsoid(name("floss-ball"), "shirtPink", place(floss.x, floss.up + CONE.floss.up, z), CONE.floss.r, CONE.floss.h),
    turned(
      "tall-bag",
      "printPopcorn",
      evenly([
        { r: 0, along: 0 },
        { r: bag.r - 1, along: 0 },
        { r: bag.r, along: 2 },
        { r: bag.r, along: bag.h - bag.neck },
        { r: 2, along: bag.h },
        { r: 0, along: bag.h },
      ]),
      place(bag.x, bag.up, z),
    ),
    cordTo("tall-bag", bag.x, bag.up + bag.h),
    bar(
      name("pails-chain"),
      "stainless",
      place(pails.x, pails.at[pails.at.length - 1].up, z),
      place(pails.x, BEAM.to, z),
      cord,
    ),
    ...pails.at.flatMap(({ x, up }, i) => [
      turned(
        `pail-${i + 1}`,
        "shirtPink",
        [
          { r: 0, along: 0 },
          { r: pails.foot, along: 0 },
          { r: pails.r, along: pails.h },
          { r: 0, along: pails.h },
        ],
        place(pails.x + x, up, z),
      ),
      post(
        name(`pail-${i + 1}-lid`),
        "sumupWhite",
        place(pails.x + x, 0, z),
        GROUND + up + pails.h,
        GROUND + up + pails.h + pails.lid,
        pails.r,
      ),
    ]),
  ];
}

/**
 * What is at the back: the shelves with their jars, the gingerbread hearts
 * over them.
 *
 * @returns its parts
 */
function backWall(): BoxPart[] {
  const { d, t, w, ups, jar, looks } = SHELVES;
  const { hearts, size } = SNACK_SIGNS;
  const z = d / 2 - SNACK.deep;
  return [
    ...ups.flatMap(({ up }, k) => [
      block(name(`shelf-${k + 1}`), "playWood", place(0, up - t / 2, z), { w, h: t, d }),
      ...row(jar.count, jar.every).flatMap((x, i) => {
        const at = place(x, up, z);
        const part = name(`jar-${k + 1}-${i + 1}`);
        // (every shelf begins with another one)
        const look = looks[(i + k * 2) % looks.length];
        return [
          post(part, look, at, at.y, at.y + jar.h, jar.r),
          post(`${part}-lid`, "stainless", at, at.y + jar.h, at.y + jar.h + jar.cap, jar.r),
        ];
      }),
    ]),
    ...HEARTS.rows.flatMap(({ count, every, up }, k) =>
      row(count, every).flatMap((x, i) => {
        const which = (i + k * 2) % hearts.count;
        const clip = sheetClip(size, {
          x: (which % hearts.columns) * hearts.w,
          y: Math.floor(which / hearts.columns) * hearts.h,
          w: hearts.w,
          h: hearts.h,
        });
        const part = `heart-${k + 1}-${i + 1}`;
        const [left, right] = [place(x - HEARTS.w / 2, 0, HEARTS.z), place(x + HEARTS.w / 2, 0, HEARTS.z)];
        const tied = up + HEARTS.cord.from;
        return [
          picture(name(part), "snackSigns", [left, right], GROUND + up, HEARTS.h, clip),
          bar(
            name(`${part}-cord`),
            "cord",
            place(x, tied, HEARTS.z),
            place(x, tied + HEARTS.cord.h, HEARTS.z),
            HEARTS.cord.r,
          ),
        ];
      }),
    ),
  ];
}

/**
 * What lies on the counter: the bins of roasted almonds and other sweets with
 * their cards, the little bags behind them, before them the toffee apples,
 * the lollipops and the wrapped gingerbread.
 *
 * @returns its parts
 */
function goods(): BoxPart[] {
  const { cards, size } = SNACK_SIGNS;
  const { tray, apple, baskets, basket, sweets, cakes, z } = LEDGE;
  const onStick = (
    part: string,
    look: BoxMaterial,
    x: number,
    up: number,
    by: number,
    one: typeof apple | typeof sweets,
  ) => [
    ellipsoid(name(part), look, place(x, up, by), one.r, one.h),
    bar(
      name(`${part}-stick`),
      "playWood",
      place(x, up + one.h, by),
      place(x, up + one.h + one.stick.h, by),
      one.stick.r,
    ),
  ];
  return [
    ...row(BINS.looks.length, BINS.every).flatMap((x, i) => {
      const before = BINS.z + BINS.d / 2 + BINS.card.off;
      return [
        block(name(`bin-${i + 1}`), "sumupWhite", place(x, TOP + BINS.h / 2, BINS.z), {
          w: BINS.w,
          h: BINS.h,
          d: BINS.d,
        }),
        ellipsoid(
          name(`bin-${i + 1}-heap`),
          BINS.looks[i],
          place(x, TOP + BINS.h - BINS.heap.in, BINS.z),
          BINS.heap.r,
          BINS.heap.h,
        ),
        picture(
          name(`bin-${i + 1}-card`),
          "snackSigns",
          [place(x - BINS.card.w / 2, 0, before), place(x + BINS.card.w / 2, 0, before)],
          GROUND + TOP + BINS.card.up,
          BINS.card.h,
          sheetClip(size, { ...cards, y: cards.y + i * cards.every }),
        ),
      ];
    }),
    ...row(BAGS.count, BAGS.every).flatMap((x, i) => [
      turned(`bag-${i + 1}`, BAGS.looks[i % BAGS.looks.length], BAGS.outline, place(x, TOP, BAGS.z)),
      ellipsoid(name(`bag-${i + 1}-bow`), "plushPink", place(x, TOP + BAGS.bow.up, BAGS.z), BAGS.bow.r, BAGS.bow.h),
    ]),
    block(name("apple-tray"), "sumupWhite", place(tray.x, TOP + tray.h / 2, z), { w: tray.w, h: tray.h, d: tray.d }),
    ...row(apple.along, apple.every).flatMap((by, k) =>
      row(apple.across, apple.every).flatMap((x, i) =>
        onStick(`apple-${k * apple.across + i + 1}`, "tagRed", tray.x + x, TOP + tray.h, z + by, apple),
      ),
    ),
    ...baskets.flatMap(({ x }, b) => [
      block(name(`basket-${b + 1}`), "pennantYellow", place(x, TOP + basket.h / 2, z), {
        w: basket.w,
        h: basket.h,
        d: basket.d,
      }),
      ...row(sweets.along, sweets.every.z).flatMap((by, k) =>
        row(sweets.across, sweets.every.x).flatMap((across, i) => {
          const n = k * sweets.across + i;
          return onStick(
            `lolly-${b + 1}-${n + 1}`,
            SHELVES.looks[(n * 2 + b) % SHELVES.looks.length],
            x + across,
            TOP + basket.h - 1,
            z + by,
            sweets,
          );
        }),
      ),
    ]),
    ...row(cakes.count, cakes.every).map((x, i) =>
      block(name(`gingerbread-${i + 1}`), i % 2 ? "barkBrown" : "signWood", place(cakes.x + x, TOP + cakes.h / 2, z), {
        w: cakes.w,
        h: cakes.h,
        d: cakes.d,
      }),
    ),
  ];
}

/**
 * The big ice cone on its foot and the board with what there is, before the
 * stand.
 *
 * @returns their parts
 */
function before(): BoxPart[] {
  const { d, cone, board } = SNACK;
  const cornet = { x: AT.x + cone.x, z: AT.z + cone.z };
  const sheet = place(board.x, 0, board.z - d / 2);
  const face = sheet.z + board.t / 2 + board.off;
  const half = board.w / 2 - board.edge;
  return [
    post(name("cone-foot"), "charcoal", cornet, GROUND, GROUND + cone.foot.h, cone.foot.r),
    turned(
      "cone",
      "signWood",
      [
        { r: 0, along: 0 },
        { r: cone.r / 2, along: 0 },
        { r: cone.r, along: cone.h },
        { r: 0, along: cone.h },
      ],
      { ...cornet, y: GROUND + cone.foot.h },
    ),
    ellipsoid(
      name("cone-ice"),
      "sumupWhite",
      { ...cornet, y: GROUND + cone.foot.h + cone.h - cone.r / 2 },
      cone.ice.r,
      cone.ice.h,
    ),
    block(name("board"), "sumupWhite", { ...sheet, y: GROUND + board.h / 2 }, { w: board.w, h: board.h, d: board.t }),
    picture(
      name("board-print"),
      "snackSigns",
      [
        { x: sheet.x - half, z: face },
        { x: sheet.x + half, z: face },
      ],
      GROUND + board.edge,
      board.h - 2 * board.edge,
      sheetClip(SNACK_SIGNS.size, SNACK_SIGNS.menu),
    ),
  ];
}

/**
 * The snack bar with everything in and before it.
 *
 * @returns its parts
 */
export function snackBar(): BoxPart[] {
  return [...shell(), ...hanging(), ...backWall(), ...goods(), ...before()];
}
