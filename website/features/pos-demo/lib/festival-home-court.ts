/**
 * The courtyard of the senior citizens' home, drawn after the two photos into
 * it: the long balconies along the front wing and round on across the link,
 * the glass stairwell with the entrance below it, the grey ground floor with
 * its glass fronts, the striped paving with the parasols, tables and planters,
 * the concrete wall with its railing and the steps at its mouth. The second
 * wing, across the courtyard, lies past the map's edge and is left out, the
 * link and the courtyard end there. All in the frame of the front wing's
 * corner, in centimeters, heights from the higher ground.
 *
 * @module
 */
import type { BoxMaterial, BoxPart } from "./box-model";
import { balconyDoor, glassFront, longBalcony, RAILING, screen, type YellowPanels } from "./festival-balconies";
import { HOME_CORNER, HOME_WING } from "./festival-home";
import { onWall, outOf, slab, solid, type Reach, type Wall } from "./festival-houses";
import { FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS, type TurnedParts } from "./festival-scene";
import { bar, type Spot } from "./festival-shapes";

const { ground: GROUND, bank: HILL } = FESTIVAL_GROUNDS_SPOTS;

/** The map's edge past the home, a little inside it: what ends there shows its cut face, no hollow inside. */
const EDGE = FESTIVAL_GROUND.max.x - 1;

/** The front wing's side towards the courtyard, and the link's. */
const SIDE: Wall = { axis: "x", at: HOME_WING.d, way: 1 };
const BACK: Wall = { axis: "z", at: -2050, way: 1 };

/** The link to the second wing: how high it is, its roof's rim and the green on it, its outline. */
const LINK = {
  h: 1200,
  rim: 24,
  green: 5,
  outline: [
    { x: 1490, z: -2050 },
    { x: 3040, z: -2050 },
    { x: 2908, z: -2890 },
    { x: 1490, z: -2890 },
  ],
  lawn: [
    { x: 1540, z: -2090 },
    { x: 2620, z: -2090 },
    { x: 2620, z: -2850 },
    { x: 1540, z: -2850 },
  ],
};

/**
 * The balconies along the wing (from the street's end on) and across the link
 * (from the wing on): where the yellow panels are on each floor, the doors'
 * middles, the screens between the flats; on the second and third floor the
 * link's ends before the stairwell (`until`).
 */
const ALONG = {
  from: 60,
  yellow: [
    { low: [{ from: 60, to: 640 }], mid: [{ from: 620, to: 1380 }] },
    {
      low: [
        { from: 640, to: 1400 },
        { from: 1620, to: 1900 },
      ],
      mid: [{ from: 360, to: 900 }],
    },
    { low: [{ from: 1160, to: 1900 }], mid: [{ from: 640, to: 1160 }] },
  ],
  doors: [{ at: 280 }, { at: 820 }, { at: 1330 }, { at: 1780 }],
  screens: [[{ at: 540 }, { at: 1080 }], [{ at: 1080 }, { at: 1580 }], [{ at: 1580 }]],
} as const;
const ACROSS = {
  until: 2200,
  yellow: [
    { low: [{ from: 2050, to: 2780 }], mid: [{ from: 1800, to: 2310 }] },
    { low: [{ from: 1650, to: 2200 }], mid: [] },
    { low: [], mid: [{ from: 1850, to: 2060 }] },
  ],
  door: 1930,
} as const;

/** The white strip of wall beside the stairwell (cm): how far out and how far over the roof it stands. */
const STRIP = { from: 2200, to: 2290, out: 70, over: 55 };

/**
 * The glass stairwell: from the first floor up to the roof, its dark frame
 * with three panes side by side, on each floor a high and a low one.
 */
const STAIRWELL = {
  across: { from: 2290, to: 2710 },
  out: 24,
  frame: 9,
  deep: 3,
  columns: 3,
  rows: [
    { from: 8, to: 92 },
    { from: 100, to: 292 },
  ],
};

/** The grey ground floor of the wing (`from` the street's end on) with its glass fronts and its window. */
const WING_GROUND = {
  t: 4,
  glass: [
    { from: 250, to: 550, up: { from: 4, to: 262 }, panes: 3 },
    { from: 640, to: 880, up: { from: 4, to: 262 }, panes: 2 },
    { from: 1230, to: 1390, up: { from: 95, to: 235 }, panes: 1 },
    { from: 1560, to: 2040, up: { from: 4, to: 272 }, panes: 4 },
  ],
  lamp: { at: 150, up: 210, r: 11 },
};

/** The link's ground floor: its glass fronts between grey posts, the wide one is the entrance. */
const LINK_GROUND = {
  glass: [
    { from: 1510, to: 1820, panes: 3 },
    { from: 1850, to: 2170, panes: 3 },
    { from: 2300, to: 2830, panes: 5 },
  ],
  up: { from: 4, to: 272 },
  lamp: { at: 2240, up: 225, r: 11 },
};

/** The paving's outline (over the forecourt's own stripes, which run another way): behind the front wing, on to before its end and to the steps at the courtyard's mouth. */
const YARD = {
  h: 1.6,
  outline: [
    { x: 0, z: 4 },
    { x: 0, z: 330 },
    { x: 3400, z: 330 },
    { x: 3400, z: -395 },
    { x: 3040, z: -2050 },
    { x: 1500, z: -2050 },
    { x: 1500, z: 4 },
  ],
};

/** The dark stripes in it, irregular as in the photos: each from where to where along, `from` and `to` across. */
const STRIPES = {
  over: 0.25,
  rows: [
    { z: 262, d: 46, from: 0, to: 3400 },
    { z: 150, d: 58, from: 0, to: 2940 },
    { z: 40, d: 34, from: 0, to: 2940 },
    { z: -70, d: 62, from: 1510, to: 2940 },
    { z: -190, d: 40, from: 1510, to: 2940 },
    { z: -300, d: 30, from: 1510, to: 2500 },
    { z: -430, d: 70, from: 1510, to: 2940 },
    { z: -560, d: 36, from: 1510, to: 2940 },
    { z: -680, d: 60, from: 1900, to: 3000 },
    { z: -800, d: 30, from: 1510, to: 3000 },
    { z: -930, d: 66, from: 1510, to: 2600 },
    { z: -1060, d: 36, from: 1510, to: 3000 },
    { z: -1190, d: 60, from: 1510, to: 3000 },
    { z: -1330, d: 34, from: 2100, to: 3000 },
    { z: -1460, d: 60, from: 1510, to: 3000 },
    { z: -1600, d: 36, from: 1510, to: 2700 },
    { z: -1740, d: 56, from: 1510, to: 3000 },
  ],
};

/** The concrete terrace at the courtyard's mouth: how far it reaches, its railing of thin bars, the steps before it with their handrail. */
const TERRACE = {
  across: { from: 2950, to: 3480 },
  along: { from: -330, to: 110 },
  h: 200,
  wall: 20,
  rail: { h: 95, r: 1.8, bar: 0.9, every: 13, in: 10 },
  steps: { from: 2990, count: 6, rise: 16, d: 32, along: { from: 110, to: 262 }, cheek: 20 },
  handrail: { up: 88, r: 2.2, out: 9 },
};

/** The parasols before the wing's ground floor, the tables with their chairs under them, and the planters. */
const TABLES = {
  parasols: [
    { x: 1890, z: -620 },
    { x: 1890, z: -1150 },
  ],
  parasol: { half: 165, top: 6, low: 232, high: 300, post: 3, foot: { r: 28, h: 8 } },
  tables: [
    { x: 1800, z: -420 },
    { x: 1830, z: -760 },
    { x: 1830, z: -1020 },
    { x: 1830, z: -1320 },
  ],
  table: { s: 80, h: 73, t: 3, leg: 2.5 },
  chair: { s: 44, seat: 44, back: 84, t: 3, off: 64, leg: 1.6, in: 4 },
  planters: [
    { x: 2080, z: -300 },
    { x: 2110, z: -880 },
    { x: 2110, z: -1230 },
    { x: 2110, z: -1560 },
  ],
  planter: { l: 110, w: 42, h: 42, green: { h: 24, in: 5 }, bloom: { r: 5, count: 6 } },
};

const name = (part: string): string => `outside-senior-home-${part}`;

/** Up from the higher ground, as the shapes count it: from the car park's ground. */
const over = ({ from, to }: Reach): Reach => ({ from: HILL.h + from, to: HILL.h + to });

/**
 * How far across the frame the map reaches.
 *
 * @param z - where along the frame
 * @returns the place across at the map's edge
 */
function edgeAt(z: number): number {
  const turn = HOME_CORNER.turn ?? 0;
  return (EDGE - HOME_CORNER.x - z * Math.sin(turn)) / Math.cos(turn);
}

/**
 * An outline cut off at the map's edge.
 *
 * @param outline - its corners
 * @returns the corners of what is left of it
 */
function withinMap(outline: readonly Spot[]): Spot[] {
  const past = (p: Spot): number => outOf(HOME_CORNER, p).x - EDGE;
  return outline.flatMap((p, k) => {
    const next = outline[(k + 1) % outline.length];
    const [here, there] = [past(p), past(next)];
    const share = here / (here - there);
    const crossing = { x: p.x + (next.x - p.x) * share, z: p.z + (next.z - p.z) * share };
    return [...(here <= 0 ? [p] : []), ...(here < 0 !== there < 0 ? [crossing] : [])];
  });
}

/**
 * The corners of a rectangle.
 *
 * @param across - from where to where across
 * @param along - from where to where along
 * @returns its corners
 */
function rectangle(across: Reach, along: Reach): Spot[] {
  return [
    { x: across.from, z: along.from },
    { x: across.to, z: along.from },
    { x: across.to, z: along.to },
    { x: across.from, z: along.to },
  ];
}

/**
 * A slab cut off at the map's edge.
 *
 * @param part - its name's end
 * @param material - what it is made of
 * @param outline - its corners
 * @param up - from where to where up from the higher ground
 * @returns the part
 */
function cut(part: string, material: BoxMaterial, outline: readonly Spot[], up: Reach): BoxPart {
  return slab(name(part), material, withinMap(outline), over(up));
}

/**
 * Yellow stretches as a balcony wants them.
 *
 * @param panels - the stretches as the table gives them
 * @param place - where along the wall a place of the table is
 * @returns them, in their order along the wall
 */
function yellow(panels: YellowPanels, place: (at: number) => number): YellowPanels {
  const row = (stretches: readonly Reach[]): Reach[] =>
    stretches
      .map(({ from, to }) => [place(from), place(to)])
      .map((ends) => ({ from: Math.min(...ends), to: Math.max(...ends) }))
      .sort((a, b) => a.from - b.from);
  return { low: row(panels.low), mid: row(panels.mid) };
}

/**
 * The balconies of one floor: along the wing and round the corner across the
 * link, with their doors and screens.
 *
 * @param k - which floor, from 1
 * @returns their parts
 */
function floorOf(k: number): BoxPart[] {
  const at = HILL.h + k * HOME_WING.floor;
  const corner = SIDE.at + RAILING.out;
  const near = BACK.at + RAILING.out;
  // (on the first floor it goes on before the stairwell, up to the map's edge)
  const until = k === 1 ? edgeAt(BACK.at) : ACROSS.until;
  const within = ({ from, to }: Reach): Reach => ({ from, to: Math.min(to, until) });
  const beyond = yellow(ACROSS.yellow[k - 1], (x) => x);
  const part = name(`court-balcony-${k}`);
  return [
    ...longBalcony(`${part}-wing`, {
      wall: SIDE,
      side: { from: near, to: -ALONG.from },
      at,
      yellow: yellow(ALONG.yellow[k - 1], (z) => -z),
      ends: ["open", k === 1 ? "yellow" : "grey"],
    }),
    ...longBalcony(`${part}-link`, {
      wall: BACK,
      side: { from: corner, to: until },
      at,
      yellow: { low: beyond.low.map(within), mid: beyond.mid.map(within) },
      ends: ["open", k === 1 ? "open" : "grey"],
    }),
    // (the slab in the corner between the two)
    solid(
      `${part}-corner`,
      "sumupWhite",
      { from: SIDE.at, to: corner },
      { from: at - RAILING.slab, to: at },
      { from: BACK.at, to: near },
    ),
    ...ALONG.doors.flatMap((door, i) => balconyDoor(name(`court-door-${k}-${i + 1}`), SIDE, -door.at, at)),
    balconyDoor(name(`link-door-${k}`), BACK, ACROSS.door, at),
    ...ALONG.screens[k - 1].map((place, i) => screen(name(`court-screen-${k}-${i + 1}`), SIDE, -place.at, at)),
  ].flat();
}

/**
 * The glass stairwell over the entrance, and the white strip of wall beside it.
 *
 * @returns their parts
 */
function stairwell(): BoxPart[] {
  const { across, out, frame, deep, columns, rows } = STAIRWELL;
  const { floor, uppers } = HOME_WING;
  const every = (across.to - across.from - frame) / columns;
  return [
    onWall(
      name("strip"),
      "sumupWhite",
      BACK,
      STRIP,
      over({ from: HOME_WING.floor - RAILING.slab, to: LINK.h + STRIP.over }),
      { from: -STRIP.out, to: STRIP.out },
    ),
    onWall(name("stairwell"), "homeFrame", BACK, across, over({ from: floor, to: LINK.h + LINK.rim }), {
      from: 0,
      to: out,
    }),
    ...Array.from({ length: uppers }, (_, k) =>
      rows.flatMap((row, r) =>
        Array.from({ length: columns }, (_pane, i) => {
          const from = across.from + frame + i * every;
          const up = (k + 1) * floor;
          return onWall(
            name(`stairwell-pane-${k + 1}-${r + 1}-${i + 1}`),
            "stairGlass",
            BACK,
            { from, to: from + every - frame },
            over({ from: up + row.from, to: up + row.to }),
            { from: out, to: out + deep },
          );
        }),
      ),
    ).flat(),
  ];
}

/**
 * The grey ground floor round the courtyard with its glass fronts, the
 * entrance under the stairwell, and the round lamps.
 *
 * @returns its parts
 */
function groundFloor(): BoxPart[] {
  const { t, glass, lamp } = WING_GROUND;
  const top = HOME_WING.floor - RAILING.slab;
  const lampAt = (part: string, spot: Spot, up: number, r: number): BoxPart => ({
    kind: "lathe",
    name: name(part),
    material: "sumupWhite",
    axis: "y",
    profile: [
      { r: 0, along: -r },
      { r: r * Math.SQRT1_2, along: -r * Math.SQRT1_2 },
      { r, along: 0 },
      { r: r * Math.SQRT1_2, along: r * Math.SQRT1_2 },
      { r: 0, along: r },
    ],
    position: { ...spot, y: GROUND + HILL.h + up },
  });
  const until = edgeAt(BACK.at);
  return [
    onWall(name("court-ground"), "homeGrey", SIDE, { from: BACK.at, to: 0 }, over({ from: 0, to: top }), {
      from: 0,
      to: t,
    }),
    onWall(name("link-ground"), "homeGrey", BACK, { from: SIDE.at + t, to: until }, over({ from: 0, to: top }), {
      from: 0,
      to: t,
    }),
    ...glass.flatMap(({ from, to, up, panes }, i) =>
      glassFront(name(`court-glass-${i + 1}`), SIDE, { from: -to, to: -from }, over(up), panes),
    ),
    ...LINK_GROUND.glass.flatMap(({ from, to, panes }, i) =>
      glassFront(name(`link-glass-${i + 1}`), BACK, { from, to: Math.min(to, until) }, over(LINK_GROUND.up), panes),
    ),
    lampAt("court-lamp", { x: SIDE.at + t + lamp.r, z: -lamp.at }, lamp.up, lamp.r),
    lampAt("link-lamp", { x: LINK_GROUND.lamp.at, z: BACK.at + t + lamp.r }, LINK_GROUND.lamp.up, lamp.r),
  ];
}

/**
 * The concrete terrace at the courtyard's mouth with its railing, and the
 * steps up beside it.
 *
 * @returns its parts
 */
function terrace(): BoxPart[] {
  const { across, along, h, wall, rail, steps, handrail } = TERRACE;
  const top = GROUND + HILL.h + h;
  const last = Math.floor(edgeAt(along.from)) - 1;
  const [x, z] = [across.from + rail.in, along.to - rail.in];
  const corners: Spot[] = [
    { x, z: along.from + rail.in },
    { x, z },
    { x: last, z },
  ];
  const inner = rectangle(
    { from: across.from + wall, to: across.to },
    { from: along.from + wall, to: along.to - wall },
  );
  const end = steps.from + steps.count * steps.d;
  return [
    cut("terrace", "concrete", rectangle(across, along), { from: 0, to: h }),
    cut("terrace-ground", "gravel", inner, { from: h, to: h + 1 }),
    ...corners.slice(1).flatMap((to, k) => {
      const from = corners[k];
      const l = Math.hypot(to.x - from.x, to.z - from.z);
      const count = Math.floor(l / rail.every);
      const at = (i: number, y: number): { x: number; y: number; z: number } => ({
        x: from.x + ((to.x - from.x) * i) / count,
        y,
        z: from.z + ((to.z - from.z) * i) / count,
      });
      return [
        bar(name(`terrace-rail-${k + 1}`), "stainless", at(0, top + rail.h), at(count, top + rail.h), rail.r),
        bar(name(`terrace-foot-${k + 1}`), "stainless", at(0, top + rail.in), at(count, top + rail.in), rail.r),
        ...Array.from({ length: count + 1 }, (_, i) =>
          bar(name(`terrace-bar-${k + 1}-${i + 1}`), "stainless", at(i, top), at(i, top + rail.h), rail.bar),
        ),
      ];
    }),
    ...Array.from({ length: steps.count }, (_, i) =>
      cut(`steps-${i + 1}`, "concrete", rectangle({ from: steps.from + i * steps.d, to: across.to }, steps.along), {
        from: i * steps.rise,
        to: (i + 1) * steps.rise,
      }),
    ),
    bar(
      name("steps-rail"),
      "stainless",
      { x: steps.from, y: GROUND + HILL.h + handrail.up, z: along.to + handrail.out },
      {
        x: Math.min(end, last),
        y: GROUND + HILL.h + handrail.up + ((Math.min(end, last) - steps.from) / steps.d) * steps.rise,
        z: along.to + handrail.out,
      },
      handrail.r,
    ),
  ];
}

/**
 * The parasols, the tables with their chairs and the planters with flowers.
 *
 * @returns their parts
 */
function tables(): BoxPart[] {
  const { parasols, parasol, tables: spots, table, chair, planters, planter } = TABLES;
  const floor = YARD.h;
  const pole = (part: string, at: Spot, r: number, up: Reach, material: BoxMaterial = "stainless"): BoxPart => ({
    kind: "cylinder",
    name: name(part),
    material,
    axis: "y",
    radius: r,
    length: up.to - up.from,
    position: { ...at, y: GROUND + HILL.h + (up.from + up.to) / 2 },
  });
  const around = [
    { x: 1, z: 0 },
    { x: 0, z: 1 },
    { x: -1, z: 0 },
    { x: 0, z: -1 },
  ];
  const box = (part: string, material: BoxMaterial, at: Spot, half: Spot, up: Reach): BoxPart =>
    solid(name(part), material, { from: at.x - half.x, to: at.x + half.x }, over(up), {
      from: at.z - half.z,
      to: at.z + half.z,
    });
  return [
    ...parasols.flatMap((at, i): BoxPart[] => [
      pole(`parasol-foot-${i + 1}`, at, parasol.foot.r, { from: floor, to: parasol.foot.h }, "concrete"),
      pole(`parasol-pole-${i + 1}`, at, parasol.post, { from: floor, to: parasol.high }),
      // (its four sides up to the small top)
      ...around.map(({ x, z }, k): BoxPart => {
        const corner = (way: 1 | -1, half: number, y: number): { x: number; y: number; z: number } => ({
          x: at.x + half * (x - way * z),
          y: GROUND + HILL.h + y,
          z: at.z + half * (z + way * x),
        });
        return {
          kind: "quad",
          name: name(`parasol-${i + 1}-${k + 1}`),
          material: "sumupWhite",
          points: [
            corner(1, parasol.half, parasol.low),
            corner(-1, parasol.half, parasol.low),
            corner(-1, parasol.top, parasol.high),
            corner(1, parasol.top, parasol.high),
          ],
          position: { x: 0, y: 0, z: 0 },
        };
      }),
    ]),
    ...spots.flatMap((at, i) => [
      box(
        `table-${i + 1}`,
        "crateGrey",
        at,
        { x: table.s / 2, z: table.s / 2 },
        { from: table.h - table.t, to: table.h },
      ),
      pole(`table-leg-${i + 1}`, at, table.leg, { from: floor, to: table.h - table.t }),
      ...around.flatMap(({ x, z }, k) => {
        const seat = { x: at.x + x * chair.off, z: at.z + z * chair.off };
        const half = chair.s / 2;
        const back = { x: seat.x + x * half, z: seat.z + z * half };
        return [
          box(
            `chair-${i + 1}-${k + 1}`,
            "sumupWhite",
            seat,
            { x: half, z: half },
            { from: chair.seat - chair.t, to: chair.seat },
          ),
          box(
            `chair-back-${i + 1}-${k + 1}`,
            "sumupWhite",
            back,
            { x: x === 0 ? half : chair.t / 2, z: z === 0 ? half : chair.t / 2 },
            { from: chair.seat, to: chair.back },
          ),
          ...[-1, 1].flatMap((a) =>
            [-1, 1].map((b) =>
              pole(
                `chair-leg-${i + 1}-${k + 1}-${a < 0 ? "left" : "right"}-${b < 0 ? "far" : "near"}`,
                { x: seat.x + a * (half - chair.in), z: seat.z + b * (half - chair.in) },
                chair.leg,
                { from: floor, to: chair.seat - chair.t },
                "sumupWhite",
              ),
            ),
          ),
        ];
      }),
    ]),
    ...planters.flatMap((at, i): BoxPart[] => {
      const { l, w, h, green, bloom } = planter;
      return [
        box(`planter-${i + 1}`, "charcoal", at, { x: w / 2, z: l / 2 }, { from: floor, to: h }),
        box(
          `planter-green-${i + 1}`,
          "hedge",
          at,
          { x: w / 2 - green.in, z: l / 2 - green.in },
          { from: h, to: h + green.h },
        ),
        ...Array.from({ length: bloom.count }, (_, k): BoxPart => ({
          kind: "lathe",
          name: name(`planter-bloom-${i + 1}-${k + 1}`),
          material: k % 2 === 0 ? "plushPink" : "sumupWhite",
          axis: "y",
          profile: [
            { r: 0, along: 0 },
            { r: bloom.r, along: bloom.r },
            { r: 0, along: 2 * bloom.r },
          ],
          position: {
            x: at.x + (k % 2 === 0 ? 1 : -1) * bloom.r * 2,
            y: GROUND + HILL.h + h + green.h - bloom.r / 2,
            z: at.z + ((k + 1 / 2) / bloom.count - 1 / 2) * (l - 2 * green.in),
          },
        })),
      ];
    }),
  ];
}

/**
 * The link, the courtyard and all that is in it, as far as the map reaches.
 *
 * @returns their parts
 */
function court(): BoxPart[] {
  const roofed = LINK.h + LINK.rim;
  return [
    cut("link", "sumupWhite", LINK.outline, { from: 0, to: LINK.h }),
    cut("link-roof", "steelSheet", LINK.outline, { from: LINK.h, to: roofed }),
    cut("link-roof-green", "grass", LINK.lawn, { from: roofed, to: roofed + LINK.green }),
    ...Array.from({ length: HOME_WING.uppers }, (_, k) => floorOf(k + 1)).flat(),
    ...stairwell(),
    ...groundFloor(),
    cut("court", "paving", YARD.outline, { from: 0, to: YARD.h }),
    ...STRIPES.rows.map(({ z, d, ...across }, i) =>
      cut(`court-stripe-${i + 1}`, "crateGrey", rectangle(across, { from: z - d / 2, to: z + d / 2 }), {
        from: YARD.h,
        to: YARD.h + STRIPES.over,
      }),
    ),
    ...terrace(),
    ...tables(),
  ];
}

/** What is behind the front wing: the courtyard and the link, in the frame of the wing's corner. */
export const FESTIVAL_HOME_COURT: TurnedParts = { parts: court(), at: HOME_CORNER };
