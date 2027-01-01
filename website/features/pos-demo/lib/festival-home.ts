/**
 * The senior citizens' home on the higher ground beyond the car park, after
 * the photos and the satellite picture: the front wing with its balconies
 * towards the car park and its white end with the sign towards the street.
 * What is behind it is in `festival-home-court`. Heights from the higher
 * ground.
 *
 * @module
 */
import type { BoxPart } from "./box-model";
import { balconyDoor, glassFront, longBalcony, RAILING } from "./festival-balconies";
import { onWall, outOf, slab, solid, windowIn, type Reach, type Wall } from "./festival-houses";
import { FESTIVAL_GROUNDS_SPOTS, type Placement, type TurnedParts } from "./festival-scene";
import { picture, type Spot } from "./festival-shapes";

const { ground: GROUND, bank: HILL } = FESTIVAL_GROUNDS_SPOTS;

/** The front wing's corner towards the street and the car park, as measured, and how the wing is turned. */
export const HOME_CORNER: Placement = { x: 5080, y: 0, z: -2830, turn: -0.222 };

/**
 * The front wing: `l` long, `d` deep, a ground floor and three more; at the street's
 * end of the top floor a terrace open to the sky (`l` long, `d` deep) within a
 * white frame of beams `t` thick, `h` high, on posts, over a sill.
 */
export const HOME_WING = {
  l: 3600,
  d: 1500,
  floor: 300,
  uppers: 3,
  terrace: { l: 1400, d: 570, t: 40, h: 70, sill: 105, corner: 90, posts: [{ from: 470 }, { from: 940 }] },
};
/** How high its flat roof lies. */
const TOP = (HOME_WING.uppers + 1) * HOME_WING.floor;

/** The grey ground floor: how far it stands out, its glass entrances (from the street's end) and its windows. */
const LOWER = {
  t: 4,
  door: { w: 400, h: 240, panes: 4, at: [{ from: 700 }, { from: 1795 }] },
  windows: { w: 220, panes: 2, up: { from: 90, to: 240 } },
  gable: [
    { from: 165, to: 525, up: { from: 25, to: 262 }, panes: 3 },
    { from: 700, to: 820, up: { from: 2, to: 262 }, panes: 1 },
    { from: 960, to: 1330, up: { from: 2, to: 262 }, panes: 3 },
  ],
};

/** The long balconies' bays, a door in each, and the fins between them (how far out). */
const BALCONY = { bay: 600, fin: 20, out: 140, door: 320 };

/** The yellow panels before the balconies, floor by floor: how long, where (shares of the length), by turns in the lower and the upper row. */
const PANELS = {
  l: 520,
  at: [
    [{ at: 0.12 }, { at: 0.55 }, { at: 1 }],
    [{ at: 0.3 }, { at: 0.72 }],
    [{ at: 0.1 }, { at: 0.5 }, { at: 1 }],
  ],
};

/** The narrow windows one over the other in the end towards the street, the grey fields between them, the outlets under the roof. */
const END_WINDOW = {
  side: 760,
  up: 30,
  look: { w: 100, h: 215, columns: 1, low: 75, glass: "homeGlass" as const },
  outlets: { at: [{ x: 620 }, { x: 1040 }], down: 45, r: 5, out: 22 },
};

/** The home's sign on its white end, and the "4" on the grey corner below it: the strokes of the figure. */
const SIGN = {
  across: { from: 100, to: 550 },
  up: { from: 372, to: 487 },
  out: 1,
  figure: {
    x: 50,
    up: 258,
    t: 1.5,
    outline: [
      { x: 13, y: 0 },
      { x: 18, y: 0 },
      { x: 18, y: 8 },
      { x: 23, y: 8 },
      { x: 23, y: 12 },
      { x: 18, y: 12 },
      { x: 18, y: 32 },
      { x: 12, y: 32 },
      { x: 0, y: 12 },
      { x: 0, y: 8 },
      { x: 13, y: 8 },
    ],
    hole: [
      { x: 5, y: 12 },
      { x: 13, y: 12 },
      { x: 13, y: 26 },
    ],
  },
};

/** The flat roof: its light rim, the green on it, the vents and the skylights (from the wing's front and street end). */
const ROOF = {
  rim: { h: 24, out: 6 },
  green: { in: 40, h: 5 },
  vents: { w: 45, h: 40 },
  at: [
    { x: 850, z: -300 },
    { x: 1150, z: -900 },
    { x: 620, z: -1750 },
    { x: 700, z: -2150 },
    { x: 400, z: -2800 },
    { x: 850, z: -3100 },
    { x: 1200, z: -2500 },
  ],
  skylight: { across: { from: 900, to: 1090 }, along: { from: -2620, to: -2430 }, h: 30 },
};

/** Up from the higher ground, as the shapes count it: from the car park's ground. */
const over = ({ from, to }: Reach): Reach => ({ from: HILL.h + from, to: HILL.h + to });

/**
 * A wing with its balconies towards -x, round the middle of its front: its
 * long side along z, its end towards the street at +z.
 *
 * @param name - the start of its parts' names
 * @returns its parts
 */
function wing(name: string): BoxPart[] {
  const { l, d, floor, uppers, terrace } = HOME_WING;
  const end = l / 2;
  const whole = { from: -end, to: end };
  const across = { from: 0, to: d };
  const full = uppers * floor;
  const open = end - terrace.l;
  const street: Wall = { axis: "z", at: end, way: 1 };
  const header = over({ from: TOP - terrace.h, to: TOP });
  const topOutline = (inside: number): Spot[] => [
    { x: inside, z: -end + inside },
    { x: d - inside, z: -end + inside },
    { x: d - inside, z: end - inside },
    { x: terrace.d + inside, z: end - inside },
    { x: terrace.d + inside, z: open - inside },
    { x: inside, z: open - inside },
  ];
  const { green, rim, vents, skylight } = ROOF;
  const roofed = TOP + rim.h;
  return [
    solid(`${name}-body`, "sumupWhite", across, over({ from: 0, to: full }), whole),
    slab(`${name}-body-top`, "sumupWhite", topOutline(0), over({ from: full, to: TOP })),
    // the terrace's frame: beams along its front and its end, posts under them, the sill in the end
    solid(`${name}-frame-front`, "sumupWhite", { from: 0, to: terrace.t }, header, { from: open, to: end }),
    solid(`${name}-frame-end`, "sumupWhite", { from: 0, to: terrace.d }, header, { from: end - terrace.t, to: end }),
    solid(
      `${name}-frame-corner`,
      "sumupWhite",
      { from: 0, to: terrace.corner },
      over({ from: full, to: TOP - terrace.h }),
      { from: end - terrace.t, to: end },
    ),
    solid(
      `${name}-frame-sill`,
      "sumupWhite",
      { from: terrace.corner, to: terrace.d },
      over({ from: full, to: full + terrace.sill }),
      { from: end - terrace.t, to: end },
    ),
    ...terrace.posts.map(({ from }, k) =>
      solid(
        `${name}-frame-post-${k + 1}`,
        "sumupWhite",
        { from: 0, to: terrace.t },
        over({ from: full, to: TOP - terrace.h }),
        { from: end - from - terrace.t, to: end - from },
      ),
    ),
    // the roof: its rim, the green within it, what stands on it
    slab(`${name}-roof`, "steelSheet", topOutline(-rim.out), over({ from: TOP, to: roofed })),
    slab(`${name}-roof-green`, "grass", topOutline(green.in), over({ from: roofed, to: roofed + green.h })),
    ...ROOF.at.map(({ x, z }, k) =>
      solid(
        `${name}-vent-${k + 1}`,
        "concrete",
        { from: x - vents.w / 2, to: x + vents.w / 2 },
        over({ from: roofed, to: roofed + vents.h }),
        { from: end + z - vents.w / 2, to: end + z + vents.w / 2 },
      ),
    ),
    solid(`${name}-skylight`, "tentWindow", skylight.across, over({ from: roofed, to: roofed + skylight.h }), {
      from: end + skylight.along.from,
      to: end + skylight.along.to,
    }),
    ...groundFloor(name),
    ...Array.from({ length: uppers }, (_, k) => balconies(name, k + 1)).flat(),
    // the narrow windows in the end towards the street
    ...Array.from({ length: uppers }, (_, k) =>
      windowIn(
        `${name}-end-window-${k + 1}`,
        street,
        { side: END_WINDOW.side, up: HILL.h + (k + 1) * floor + END_WINDOW.up },
        END_WINDOW.look,
      ),
    ).flat(),
    ...Array.from({ length: uppers - 1 }, (_, k) =>
      onWall(
        `${name}-end-field-${k + 1}`,
        "homeGrey",
        street,
        { from: END_WINDOW.side - END_WINDOW.look.w / 2, to: END_WINDOW.side + END_WINDOW.look.w / 2 },
        over({
          from: (k + 1) * floor + END_WINDOW.up + END_WINDOW.look.h,
          to: (k + 2) * floor + END_WINDOW.up,
        }),
        { from: 0, to: 2 },
      ),
    ),
    ...END_WINDOW.outlets.at.map(({ x }, k): BoxPart => ({
      kind: "cylinder",
      name: `${name}-outlet-${k + 1}`,
      material: "stainless",
      radius: END_WINDOW.outlets.r,
      length: END_WINDOW.outlets.out,
      position: { x, y: GROUND + HILL.h + TOP - END_WINDOW.outlets.down, z: end + END_WINDOW.outlets.out / 2 },
    })),
  ];
}

/**
 * A wing's ground floor: grey towards the front, down to the yard at its far
 * end, with its entrances and windows, and grey in the end towards the street.
 *
 * @param name - the start of its parts' names
 * @returns its parts
 */
function groundFloor(name: string): BoxPart[] {
  const { l, d, floor } = HOME_WING;
  const { t, door, windows, gable } = LOWER;
  const end = l / 2;
  const front: Wall = { axis: "x", at: 0, way: -1 };
  const street: Wall = { axis: "z", at: end, way: 1 };
  const entrances = door.at.map(({ from }) => end - from);
  const count = Math.floor(l / BALCONY.bay);
  return [
    onWall(
      `${name}-ground`,
      "homeGrey",
      front,
      { from: -end, to: end },
      { from: 0, to: HILL.h + floor },
      {
        from: 0,
        to: t,
      },
    ),
    ...entrances.flatMap((z, k) =>
      glassFront(
        `${name}-entrance-${k + 1}`,
        front,
        { from: z - door.w / 2, to: z + door.w / 2 },
        over({ from: 0, to: door.h }),
        door.panes,
      ),
    ),
    ...Array.from({ length: count }, (_, k) => -end + ((k + 1 / 2) * l) / count)
      .filter((z) => entrances.every((at) => Math.abs(z - at) > (door.w + windows.w) / 2))
      .flatMap((z, k) =>
        glassFront(
          `${name}-ground-window-${k + 1}`,
          front,
          { from: z - windows.w / 2, to: z + windows.w / 2 },
          over(windows.up),
          windows.panes,
        ),
      ),
    onWall(`${name}-gable`, "homeGrey", street, { from: 0, to: d }, over({ from: 0, to: floor }), { from: 0, to: t }),
    ...gable.flatMap(({ up, panes, ...side }, k) =>
      glassFront(`${name}-gable-glass-${k + 1}`, street, side, over(up), panes),
    ),
  ];
}

/**
 * The long balcony of one of a wing's upper floors: its railing with the
 * yellow panels, the fins between the flats, a glass door in each.
 *
 * @param name - the start of its parts' names
 * @param k - which floor, from 1
 * @returns its parts
 */
function balconies(name: string, k: number): BoxPart[] {
  const { l, floor, uppers, terrace } = HOME_WING;
  const { out, bay, fin, door } = BALCONY;
  const end = l / 2;
  const front: Wall = { axis: "x", at: 0, way: -1 };
  const at = k * floor;
  const count = Math.floor(l / bay);
  const every = (l - fin) / count;
  const panels = PANELS.at[k - 1].map(({ at: share }) => {
    const from = -end + share * (l - PANELS.l);
    return { from, to: from + PANELS.l };
  });
  // (behind the top floor's terrace there are no flats' walls and doors)
  const behind = k === uppers ? end - terrace.l : end;
  return [
    ...longBalcony(`${name}-balcony-${k}`, {
      wall: front,
      side: { from: -end, to: end },
      at: HILL.h + at,
      yellow: { low: panels.filter((_, i) => i % 2 === 0), mid: panels.filter((_, i) => i % 2 === 1) },
      ends: ["grey", "grey"],
    }),
    ...Array.from({ length: count - 1 }, (_, i) => -end + (i + 1) * every)
      .filter((z) => z < behind)
      .map((z, i) =>
        onWall(
          `${name}-balcony-${k}-fin-${i + 1}`,
          "sumupWhite",
          front,
          { from: z, to: z + fin },
          over({ from: at, to: at + floor - RAILING.slab }),
          { from: 0, to: out },
        ),
      ),
    ...Array.from({ length: count }, (_, i) => -end + (i + 1 / 2) * every + fin / 2)
      .filter((z) => z + door / 2 < behind)
      .flatMap((z, i) => balconyDoor(`${name}-balcony-${k}-door-${i + 1}`, front, z, HILL.h + at)),
  ];
}

/**
 * The home's sign on the front wing's white end, and its number on the grey
 * corner below.
 *
 * @returns their parts
 */
function sign(): BoxPart[] {
  const { across, up, out, figure } = SIGN;
  const z = HOME_WING.l / 2;
  return [
    picture(
      "outside-senior-home-sign",
      "signResidence",
      [
        { x: across.from, z: z + out },
        { x: across.to, z: z + out },
      ],
      GROUND + HILL.h + up.from,
      up.to - up.from,
    ),
    {
      kind: "section",
      name: "outside-senior-home-number",
      material: "sumupWhite",
      thickness: figure.t,
      outline: figure.outline,
      holes: [figure.hole],
      position: { x: figure.x, y: GROUND + HILL.h + figure.up, z: z + LOWER.t + figure.t / 2 },
    },
  ];
}

/** The front wing with its balconies towards the car park, its frame round the middle of its front. */
export const FESTIVAL_HOME: TurnedParts = {
  parts: [...wing("outside-senior-home"), ...sign()],
  at: { ...HOME_CORNER, ...outOf(HOME_CORNER, { x: 0, z: -HOME_WING.l / 2 }) },
};
