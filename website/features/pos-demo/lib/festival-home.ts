/**
 * The senior citizens' home on the higher ground beyond the car park, after
 * the photos and the satellite picture: the front wing with its balconies
 * towards the car park, behind it the courtyard open to the street and the link
 * across its back. The link leads to a second wing like the first one; that one
 * lies past the map's edge and is left out, the courtyard and the link end at
 * the edge. The end towards the street, the front and the roofs are to be seen
 * in the pictures; the walls round the courtyard only from above. Heights from
 * the higher ground.
 *
 * @module
 */
import type { BoxMaterial, BoxPart } from "./box-model";
import { onWall, outOf, slab, solid, windowIn, type Reach, type Wall } from "./festival-houses";
import { FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS, type Placement, type TurnedParts } from "./festival-scene";
import type { Spot } from "./festival-shapes";

const { ground: GROUND, bank: HILL } = FESTIVAL_GROUNDS_SPOTS;

/** The front wing's corner towards the street and the car park, as measured, and how the wing is turned. */
const CORNER: Placement = { x: 5080, y: 0, z: -2830, turn: -0.222 };

/**
 * The front wing: `l` long, `d` deep, a ground floor and three more; at the street's
 * end of the top floor a terrace open to the sky (`l` long, `d` deep) within a
 * white frame of beams `t` thick, `h` high, on posts, over a sill.
 */
const WING = {
  l: 3600,
  d: 1500,
  floor: 300,
  uppers: 3,
  terrace: { l: 1400, d: 570, t: 40, h: 70, sill: 105, corner: 90, posts: [{ from: 470 }, { from: 940 }] },
};
/** How high its flat roof lies. */
const TOP = (WING.uppers + 1) * WING.floor;

/** The grey ground floor: how far it stands out, its glass entrances (from the street's end) and its windows. */
const LOWER = {
  t: 4,
  door: { w: 400, h: 240, at: [{ from: 700 }, { from: 1795 }] },
  windows: { w: 220, up: { from: 90, to: 240 } },
  gable: [
    { from: 165, to: 525, up: { from: 25, to: 255 } },
    { from: 685, to: 815, up: { from: 0, to: 255 } },
    { from: 945, to: 1305, up: { from: 25, to: 255 } },
  ],
};

/** The long balconies: how far out, the slab, the parapet, the bays with their doors, the fins between them. */
const BALCONY = { out: 160, slab: 20, h: 105, t: 8, bay: 600, fin: 20, door: { w: 320, h: 220, t: 4 } };

/** The yellow panels on the parapets, floor by floor: how long, where (shares of the length). */
const PANELS = {
  l: 520,
  t: 2,
  at: [
    [{ at: 0.12 }, { at: 0.55 }, { at: 1 }],
    [{ at: 0.3 }, { at: 0.72 }],
    [{ at: 0.1 }, { at: 0.5 }, { at: 1 }],
  ],
};

/** The narrow windows one over the other in the end towards the street. */
const END_WINDOW = { side: 1010, up: 60, w: 50, h: 215, columns: 1 };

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

/** The single balconies and the windows of a wing on the courtyard: how far from the street's end each one is. */
interface Court {
  /** The balconies' middles. */
  balconies: readonly { at: number }[];
  /** The windows' middles. */
  windows: readonly { at: number }[];
}
const COURT_BALCONY = { l: 320, out: 130, door: { w: 200, h: 220, columns: 2 } };
const COURT_WINDOW = { w: 150, h: 150, columns: 2, up: 80 };
const COURT: Court = {
  balconies: [{ at: 480 }, { at: 1280 }, { at: 3150 }],
  windows: [{ at: 880 }, { at: 1700 }],
};

/** The link to the second wing in the corner's frame: its outline, the green on it, its windows. */
const LINK = {
  outline: [
    { x: 1490, z: -2050 },
    { x: 3040, z: -2050 },
    { x: 2908, z: -2890 },
    { x: 1490, z: -2890 },
  ],
  green: [
    { x: 1540, z: -2090 },
    { x: 2620, z: -2090 },
    { x: 2620, z: -2850 },
    { x: 1540, z: -2850 },
  ],
  walls: [
    { axis: "z", at: -2050, way: 1 },
    { axis: "z", at: -2890, way: -1 },
  ] as Wall[],
  windows: { from: 1700, every: 330, count: 4, w: 230, h: 190, columns: 2, up: 60 },
};

/** The paved courtyard behind the front wing, on to before the front wing's end; the low concrete building at its mouth. */
const YARD = {
  outline: [
    { x: 940, z: 4 },
    { x: 940, z: 330 },
    { x: 2450, z: 330 },
    { x: 2930, z: 120 },
    { x: 3290, z: -395 },
    { x: 3040, z: -2050 },
    { x: 1500, z: -2050 },
    { x: 1500, z: 4 },
  ],
  h: 0.7,
  low: { across: { from: 2950, to: 3480 }, along: { from: -330, to: 110 }, h: 230, roof: { h: 8, in: 20 } },
};

/** The home's name with its blue mark on the front wing's end towards the street. */
const SIGN = { from: 330, to: 830, up: { from: 400, to: 460 }, t: 2, mark: { from: 170, w: 130, h: 95, up: 400 } };

/** Up from the higher ground, as the shapes count it: from the car park's ground. */
const over = ({ from, to }: Reach): Reach => ({ from: HILL.h + from, to: HILL.h + to });

/**
 * A wing with its balconies towards -x, round the middle of its front: its
 * long side along z, its end towards the street at +z.
 *
 * @param name - the start of its parts' names
 * @param court - what is on its side towards the courtyard
 * @returns its parts
 */
function wing(name: string, court: Court): BoxPart[] {
  const { l, d, floor, uppers, terrace } = WING;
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
        END_WINDOW,
      ),
    ).flat(),
    ...courtSide(name, court),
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
  const { l, d, floor } = WING;
  const { t, door, windows, gable } = LOWER;
  const end = l / 2;
  const front: Wall = { axis: "x", at: 0, way: -1 };
  const street: Wall = { axis: "z", at: end, way: 1 };
  const glass = { from: t, to: 2 * t };
  const entrances = door.at.map(({ from }) => end - from);
  const count = Math.floor(l / BALCONY.bay);
  return [
    onWall(
      `${name}-ground`,
      "concrete",
      front,
      { from: -end, to: end },
      { from: 0, to: HILL.h + floor },
      {
        from: 0,
        to: t,
      },
    ),
    ...entrances.map((z, k) =>
      onWall(
        `${name}-entrance-${k + 1}`,
        "tentWindow",
        front,
        { from: z - door.w / 2, to: z + door.w / 2 },
        over({ from: 0, to: door.h }),
        glass,
      ),
    ),
    ...Array.from({ length: count }, (_, k) => -end + ((k + 1 / 2) * l) / count)
      .filter((z) => entrances.every((at) => Math.abs(z - at) > (door.w + windows.w) / 2))
      .map((z, k) =>
        onWall(
          `${name}-ground-window-${k + 1}`,
          "tentWindow",
          front,
          { from: z - windows.w / 2, to: z + windows.w / 2 },
          over(windows.up),
          glass,
        ),
      ),
    onWall(`${name}-gable`, "concrete", street, { from: 0, to: d }, over({ from: 0, to: floor }), { from: 0, to: t }),
    ...gable.map(({ up, ...side }, k) =>
      onWall(`${name}-gable-glass-${k + 1}`, "denimGrey", street, side, over(up), glass),
    ),
  ];
}

/**
 * The long balcony of one of a wing's upper floors: its slab, the grey parapet
 * with the yellow panels, the fins between the flats, a glass door in each.
 *
 * @param name - the start of its parts' names
 * @param k - which floor, from 1
 * @returns its parts
 */
function balconies(name: string, k: number): BoxPart[] {
  const { l, floor, uppers, terrace } = WING;
  const { out, slab: slabH, h, t, bay, fin, door } = BALCONY;
  const end = l / 2;
  const whole = { from: -end, to: end };
  const front: Wall = { axis: "x", at: 0, way: -1 };
  const at = k * floor;
  const count = Math.floor(l / bay);
  const every = (l - fin) / count;
  const parapet = over({ from: at, to: at + h });
  // (behind the top floor's terrace there are no flats' walls and doors)
  const behind = k === uppers ? end - terrace.l : end;
  return [
    onWall(`${name}-balcony-${k}`, "concrete", front, whole, over({ from: at - slabH, to: at }), { from: 0, to: out }),
    onWall(`${name}-balcony-${k}-parapet`, "concrete", front, whole, parapet, { from: out - t, to: out }),
    ...[-1, 1].map((way, side) =>
      solid(`${name}-balcony-${k}-end-${side + 1}`, "concrete", { from: t - out, to: 0 }, parapet, {
        from: way < 0 ? -end : end - t,
        to: way < 0 ? t - end : end,
      }),
    ),
    ...PANELS.at[k - 1].map((panel, i) => {
      const from = -end + panel.at * (l - PANELS.l);
      return onWall(
        `${name}-balcony-${k}-panel-${i + 1}`,
        "pennantYellow",
        front,
        { from, to: from + PANELS.l },
        parapet,
        { from: out, to: out + PANELS.t },
      );
    }),
    ...Array.from({ length: count - 1 }, (_, i) => -end + (i + 1) * every)
      .filter((z) => z < behind)
      .map((z, i) =>
        onWall(
          `${name}-balcony-${k}-fin-${i + 1}`,
          "sumupWhite",
          front,
          { from: z, to: z + fin },
          over({ from: at, to: at + floor - slabH }),
          { from: 0, to: out - t },
        ),
      ),
    ...Array.from({ length: count }, (_, i) => -end + (i + 1 / 2) * every + fin / 2)
      .filter((z) => z + door.w / 2 < behind)
      .map((z, i) =>
        onWall(
          `${name}-balcony-${k}-door-${i + 1}`,
          "tentWindow",
          front,
          { from: z - door.w / 2, to: z + door.w / 2 },
          over({ from: at, to: at + door.h }),
          { from: 0, to: door.t },
        ),
      ),
  ];
}

/**
 * A wing's side towards the courtyard: on each upper floor its single
 * balconies and its windows, windows in the ground floor too.
 *
 * @param name - the start of its parts' names
 * @param court - where they are
 * @returns their parts
 */
function courtSide(name: string, court: Court): BoxPart[] {
  const { l, d, floor, uppers } = WING;
  const { out, l: long, door } = COURT_BALCONY;
  const wall: Wall = { axis: "x", at: d, way: 1 };
  const place = ({ at }: { at: number }): number => l / 2 - at;
  return Array.from({ length: uppers + 1 }, (_, k): BoxPart[] => {
    const at = k * floor;
    const windows = k === 0 ? [...court.windows, ...court.balconies] : court.windows;
    return [
      ...windows.flatMap((spot, i) =>
        windowIn(
          `${name}-court-window-${k}-${i + 1}`,
          wall,
          { side: place(spot), up: HILL.h + at + COURT_WINDOW.up },
          COURT_WINDOW,
        ),
      ),
      ...(k === 0 ? [] : court.balconies).flatMap((spot, i): BoxPart[] => {
        const side = { from: place(spot) - long / 2, to: place(spot) + long / 2 };
        const look: BoxMaterial = (k + i) % 2 === 0 ? "pennantYellow" : "concrete";
        const part = `${name}-court-balcony-${k}-${i + 1}`;
        return [
          onWall(part, "concrete", wall, side, over({ from: at - BALCONY.slab, to: at }), { from: 0, to: out }),
          onWall(`${part}-parapet`, look, wall, side, over({ from: at, to: at + BALCONY.h }), {
            from: out - BALCONY.t,
            to: out,
          }),
          ...windowIn(`${part}-door`, wall, { side: place(spot), up: HILL.h + at }, door),
        ];
      }),
    ];
  }).flat();
}

/**
 * The home's name and its mark on the front wing's end.
 *
 * @returns their parts
 */
function sign(): BoxPart[] {
  const { mark, t } = SIGN;
  const wall: Wall = { axis: "z", at: WING.l / 2, way: 1 };
  return [
    onWall("outside-senior-home-sign", "signResidence", wall, SIGN, over(SIGN.up), { from: 0, to: t }),
    {
      kind: "section",
      name: "outside-senior-home-mark",
      material: "tagBlue",
      thickness: t,
      outline: [
        { x: 0, y: 0 },
        { x: mark.w, y: 0 },
        { x: mark.w, y: mark.h },
      ],
      position: { x: mark.from, y: GROUND + HILL.h + mark.up, z: WING.l / 2 + t / 2 },
    },
  ];
}

/** The map's edge past the home, a little inside it: what ends there shows its cut face, no hollow inside. */
const EDGE = FESTIVAL_GROUND.max.x - 1;

/**
 * An outline in the corner's frame, cut off at the map's edge.
 *
 * @param outline - its corners
 * @returns the corners of what is left of it
 */
function withinMap(outline: readonly Spot[]): Spot[] {
  const past = (p: Spot): number => outOf(CORNER, p).x - EDGE;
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
 * The link, the paved courtyard and the low building at its mouth as far as
 * the map reaches, in the frame of the front wing's corner.
 *
 * @returns their parts
 */
function behind(): BoxPart[] {
  const name = (part: string): string => `outside-senior-home-${part}`;
  const { windows, walls } = LINK;
  const { low } = YARD;
  const roofed = TOP + ROOF.rim.h;
  const inner = rectangle(
    { from: low.across.from + low.roof.in, to: low.across.to - low.roof.in },
    { from: low.along.from + low.roof.in, to: low.along.to - low.roof.in },
  );
  const cut = (part: string, material: BoxMaterial, outline: readonly Spot[], up: Reach): BoxPart =>
    slab(name(part), material, withinMap(outline), over(up));
  return [
    cut("link", "sumupWhite", LINK.outline, { from: 0, to: TOP }),
    cut("link-roof", "steelSheet", LINK.outline, { from: TOP, to: roofed }),
    cut("link-roof-green", "grass", LINK.green, { from: roofed, to: roofed + ROOF.green.h }),
    ...walls.flatMap((wall, i) =>
      Array.from({ length: windows.count }, (_, k) => windows.from + k * windows.every)
        // (only whole windows)
        .filter((side) => outOf(CORNER, { x: side + windows.w / 2, z: wall.at }).x < EDGE)
        .flatMap((side, k) =>
          Array.from({ length: WING.uppers + 1 }, (_, floor) =>
            windowIn(
              name(`link-window-${i + 1}-${floor}-${k + 1}`),
              wall,
              { side, up: HILL.h + floor * WING.floor + windows.up },
              windows,
            ),
          ).flat(),
        ),
    ),
    cut("court", "paving", YARD.outline, { from: 0, to: YARD.h }),
    cut("low", "concrete", rectangle(low.across, low.along), { from: 0, to: low.h }),
    cut("low-roof", "asphalt", inner, { from: low.h, to: low.h + low.roof.h }),
  ];
}

/** The front wing with its balconies towards the car park, its frame round the middle of its front. */
export const FESTIVAL_HOME: TurnedParts = {
  parts: [...wing("outside-senior-home", COURT), ...sign()],
  at: { ...CORNER, ...outOf(CORNER, { x: 0, z: -WING.l / 2 }) },
};

/** What is behind it: the link, the courtyard, the low building at its mouth. */
export const FESTIVAL_HOME_COURT: TurnedParts = { parts: behind(), at: CORNER };
