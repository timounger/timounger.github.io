/**
 * The fire station across the street beyond the bridge, measured from the
 * aerial photos and the photos from the street: the blue-grey block with its
 * four red folding gates side by side, the upper floor over three of them, the
 * planted flat roof, the low wing with the address towards the stream, the low
 * annex and the carport on the other side; before the gates the yard with its
 * bays marked by rows of stones, behind their panes the hall, beside the wing the way back along the
 * stream. In its own frame: its origin is the block's front corner towards the
 * stream, x towards the stream, z back from the street. The block's back is
 * not to be seen in the photos.
 *
 * @module
 */
import type { BoxMaterial, BoxPart } from "./box-model";
import { followed, into, onWall, slab, solid, windowIn, type Reach, type Wall } from "./festival-houses";
import { block, ellipsoid, FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS, post } from "./festival-scene";
import type { Placement, TurnedParts } from "./festival-scene";
import { bar, beam, type Spot } from "./festival-shapes";

const { ground: GROUND, street: STREET } = FESTIVAL_GROUNDS_SPOTS;

/** Where the block's front corner towards the stream stands and how the station is turned, as measured. */
export const FIRE_FRAME: Placement = { x: -2688, y: 0, z: 3362, turn: 0.331 };

/** Its front towards the street and its side towards the stream. */
const FRONT: Wall = { axis: "z", at: 0, way: -1 };

/** The block over three gates, and the hall going on under the fourth. */
const BODY = { across: { from: -1424, to: 0 }, d: 1010, h: 830, rim: 14, out: 6 };
const HALL = { across: { from: -1900, to: -1424 }, d: 440, h: 430 };

/**
 * The vehicle hall behind the gates, to be looked into through their panes: how
 * high it is, its walls, the white `lining` inside them, its floor's height;
 * under the block it is as deep as that, beyond it as the hall there.
 */
const ROOM = { h: 360, t: 20, lining: 2, floor: 2 };

/** The gates: the first one's edge, all as wide, of red leaves with clear panes over a closed foot (`PANE_ROWS`: their heights). */
const GATES = { from: -104, count: 4, w: 448, gap: 6, h: 360, t: 6, leaves: 4, frame: 9, pane: 2, foot: 18 };
const PANE_ROWS = [{ h: 130 }, { h: 130 }, { h: 76 }];

/** The concrete edge over the gates. */
const FASCIA = { from: 373, to: 430, out: 50, over: 12 };

/** The windows over the first three gates, the blinds' box over each, the station's name. */
const WINDOWS = { count: 3, w: 350, h: 205, up: 445, low: 45, columns: 3, box: { h: 42, t: 5 } };
const SIGN = { w: 710, up: 683, h: 104, t: 4 };

/** The low wing towards the stream: its window, the address over it. */
const WING = {
  across: { from: 0, to: 200 },
  d: 535,
  h: 270,
  rim: 10,
  window: { side: 100, up: 78, w: 160, h: 130 },
  sign: { from: 25, to: 175, up: 224, h: 26, t: 3 },
  side: { side: 300, up: 90, w: 130, h: 120 },
};

/** The plants on the flat roof: where, how big, their colour. */
const ROOF_PLANTS: readonly (Spot & { r: number; look: BoxMaterial })[] = [
  { x: -200, z: 220, r: 60, look: "pennantYellow" },
  { x: -430, z: 610, r: 75, look: "leavesDark" },
  { x: -700, z: 300, r: 65, look: "leavesCopper" },
  { x: -930, z: 760, r: 70, look: "pennantYellow" },
  { x: -1180, z: 380, r: 60, look: "leavesDark" },
  { x: -1270, z: 830, r: 55, look: "leavesCopper" },
  { x: -180, z: 830, r: 60, look: "leavesDark" },
];
const ROOF_GREEN = { in: 25, h: 6, plant: 16 };

/** The red and white post at the wing's corner with the no-stopping sign on it. */
const BOLLARD = { x: -12, z: -40, r: 7, h: 110, stripes: 5, pole: 2.5, sign: { r: 30, in: 23, up: 215, t: 3 } };

/** The annex set back beyond the gates with its strip of windows, before it the carport with the bins. */
const ANNEX = { across: { from: -2560, to: -1912 }, along: { from: 230, to: 440 }, h: 400, strip: { up: 285, h: 55 } };
const CARPORT = {
  across: { from: -2900, to: -1950 },
  along: { from: -60, to: 225 },
  up: 228,
  h: 18,
  post: { r: 5, in: 25, count: 4 },
  bins: { from: -2860, w: 120, gap: 14, count: 6, h: 165, along: { from: 60, to: 180 } },
};

/** The yard: from the way beside the wing to beyond the carport; the lighter concrete lane across it. */
const YARD = { from: -2950, to: 215, back: 60, lane: { from: -2550, to: -1950 } };

/** The rows of stones round the bays before the gates (each between its ends), their width. */
const BAY_LINES: readonly [Spot, Spot][] = [
  [
    { x: 277, z: -793 },
    { x: -955, z: -872 },
  ],
  [
    { x: 202, z: -106 },
    { x: 277, z: -793 },
  ],
  [
    { x: -86, z: -205 },
    { x: -33, z: -802 },
  ],
  [
    { x: -488, z: -211 },
    { x: -418, z: -854 },
  ],
  [
    { x: -916, z: -223 },
    { x: -839, z: -867 },
  ],
];
const BAY_LINE = 14;

/** The way back along the stream: beside the station and the house behind it, then as a path to the map's edge. */
const WAY = { from: 215, to: 545, back: 2600, end: { from: -1130, to: -900 } };

/** The hydrant and the sign of the 30 zone on the verge beside the way. */
const HYDRANT = { x: 600, z: -690, r: 13, h: 95, cap: { r: 17, h: 22 }, nozzle: { r: 7, l: 52, up: 62 } };
const ZONE_SIGN = {
  x: 620,
  z: -540,
  r: 3,
  h: 300,
  plate: { w: 70, h: 62, t: 3 },
  ring: { r: 26, in: 20, t: 1 },
  number: { w: 26, h: 18, t: 0.5 },
};

/** The downpipes on the block's side towards the stream. */
const PIPES = { r: 6, at: [{ z: 560 }, { z: 960 }] };

/** The bays in the vehicle hall: the middle of each behind its gate, from the stream on; how high their floor lies. */
export const FIRE_BAYS = {
  middles: Array.from({ length: GATES.count }, (_, k) => GATES.from - (k + 1 / 2) * GATES.w),
  floor: ROOM.floor,
};

const name = (part: string): string => `outside-fire-station-${part}`;

/**
 * One of the red folding gates: its leaves, in each a clear pane over the other.
 *
 * @param k - which one, from the stream
 * @returns its parts
 */
function gate(k: number): BoxPart[] {
  const right = GATES.from - k * GATES.w - GATES.gap / 2;
  const w = GATES.w - GATES.gap;
  const leaf = w / GATES.leaves;
  const panes = PANE_ROWS.flatMap(({ h }, row) => {
    const from = PANE_ROWS.slice(0, row).reduce((sum, below) => sum + below.h, GATES.foot);
    return Array.from({ length: GATES.leaves }, (_, column) => ({
      side: {
        from: right - (column + 1) * leaf + GATES.frame / 2,
        to: right - column * leaf - GATES.frame / 2,
      },
      up: { from: from + GATES.frame / 2, to: from + h - GATES.frame / 2 },
    }));
  });
  const corners = (side: Reach, up: Reach): { x: number; y: number }[] => [
    { x: side.from, y: up.from },
    { x: side.to, y: up.from },
    { x: side.to, y: up.to },
    { x: side.from, y: up.to },
  ];
  const glass = { from: (GATES.t - GATES.pane) / 2, to: (GATES.t + GATES.pane) / 2 };
  return [
    {
      kind: "section",
      name: name(`gate-${k + 1}`),
      material: "tagRed",
      thickness: GATES.t,
      outline: corners({ from: right - w, to: right }, { from: 0, to: GATES.h }),
      // (the other way round than the outline)
      holes: panes.map(({ side, up }) => corners(side, up).reverse()),
      position: { x: 0, y: GROUND, z: -GATES.t / 2 },
    },
    ...panes.map(({ side, up }, i) => onWall(name(`gate-${k + 1}-pane-${i + 1}`), "gateGlass", FRONT, side, up, glass)),
  ];
}

/**
 * The vehicle hall: its walls and piers between the gates, white inside, and
 * its floor.
 *
 * @returns its parts
 */
function room(): BoxPart[] {
  const { h, t, lining, floor } = ROOM;
  const up = { from: 0, to: h };
  const inside = { from: floor, to: h };
  const west = BODY.across.from;
  const [left, right] = [HALL.across.from, BODY.across.to];
  const wall = (part: string, across: Reach, along: Reach): BoxPart =>
    solid(name(`wall-${part}`), "houseBlue", across, up, along);
  const lined = (part: string, across: Reach, along: Reach): BoxPart =>
    solid(name(`lining-${part}`), "sumupWhite", across, inside, along);
  const back = BODY.d - t;
  const near = HALL.d - t;
  return [
    wall("stream", { from: right - t, to: right }, { from: 0, to: BODY.d }),
    wall("back", { from: west, to: right - t }, { from: back, to: BODY.d }),
    wall("step", { from: west, to: west + t }, { from: HALL.d, to: back }),
    wall("hall-back", { from: left, to: west + t }, { from: near, to: HALL.d }),
    wall("hall-side", { from: left, to: left + t }, { from: 0, to: near }),
    wall("pier", { from: GATES.from - GATES.gap / 2, to: right - t }, { from: 0, to: t }),
    ...Array.from({ length: GATES.count - 1 }, (_, k) => {
      const x = GATES.from - (k + 1) * GATES.w;
      return wall(`pier-${k + 1}`, { from: x - GATES.gap, to: x + GATES.gap }, { from: 0, to: t });
    }),
    lined("stream", { from: right - t - lining, to: right - t }, { from: t, to: back }),
    lined("back", { from: west + t, to: right - t }, { from: back - lining, to: back }),
    lined("step", { from: west + t, to: west + t + lining }, { from: near, to: back }),
    lined("hall-back", { from: left + t, to: west + t }, { from: near - lining, to: near }),
    lined("hall-side", { from: left + t, to: left + t + lining }, { from: 0, to: near }),
    solid(name("floor"), "concrete", { from: west, to: right }, { from: 0, to: floor }, { from: 0, to: BODY.d }),
    solid(name("hall-floor"), "concrete", { from: left, to: west }, { from: 0, to: floor }, { from: 0, to: HALL.d }),
    solid(
      name("ceiling"),
      "sumupWhite",
      { from: west + t, to: right - t },
      { from: h - lining, to: h },
      { from: t, to: back },
    ),
    solid(
      name("hall-ceiling"),
      "sumupWhite",
      { from: left + t, to: west + t },
      { from: h - lining, to: h },
      { from: t, to: near },
    ),
  ];
}

/**
 * The vehicle hall and the block over it: its walls, the planted roof, the gates, the
 * windows and the name over them.
 *
 * @returns its parts
 */
function house(): BoxPart[] {
  const { across, d, h, rim, out } = BODY;
  const top = GROUND + h;
  const over = { from: across.from - out, to: across.to + out };
  const windowX = (k: number): number => FIRE_BAYS.middles[k];
  const box = WINDOWS.up + WINDOWS.h;
  return [
    ...room(),
    solid(name("body"), "houseBlue", across, { from: ROOM.h, to: h }, { from: 0, to: d }),
    solid(name("hall"), "houseBlue", HALL.across, { from: ROOM.h, to: HALL.h }, { from: 0, to: HALL.d }),
    solid(name("rim"), "steelSheet", over, { from: h, to: h + rim }, { from: -out, to: d + out }),
    solid(
      name("roof-green"),
      "grass",
      { from: across.from + ROOF_GREEN.in, to: across.to - ROOF_GREEN.in },
      { from: h + rim, to: h + rim + ROOF_GREEN.h },
      { from: ROOF_GREEN.in, to: d - ROOF_GREEN.in },
    ),
    ...ROOF_PLANTS.map(({ x, z, r, look }, k) =>
      ellipsoid(name(`roof-plant-${k + 1}`), look, { x, y: top + rim, z }, r, ROOF_GREEN.plant),
    ),
    onWall(
      name("fascia"),
      "concrete",
      FRONT,
      { from: HALL.across.from - FASCIA.over, to: across.to + FASCIA.over },
      FASCIA,
      { from: 0, to: FASCIA.out },
    ),
    ...Array.from({ length: GATES.count }, (_, k) => gate(k)).flat(),
    ...Array.from({ length: WINDOWS.count }, (_, k) => [
      ...windowIn(name(`window-${k + 1}`), FRONT, { side: windowX(k), up: WINDOWS.up }, WINDOWS),
      onWall(
        name(`blinds-${k + 1}`),
        "houseGrey",
        FRONT,
        { from: windowX(k) - WINDOWS.w / 2, to: windowX(k) + WINDOWS.w / 2 },
        { from: box, to: box + WINDOWS.box.h },
        { from: 0, to: WINDOWS.box.t },
      ),
    ]).flat(),
    onWall(
      name("sign"),
      "signFireStation",
      FRONT,
      { from: windowX(1) - SIGN.w / 2, to: windowX(1) + SIGN.w / 2 },
      { from: SIGN.up, to: SIGN.up + SIGN.h },
      { from: 0, to: SIGN.t },
    ),
    ...PIPES.at.map(({ z }, k) =>
      post(name(`pipe-${k + 1}`), "steelSheet", { x: across.to + PIPES.r, z }, GROUND, top, PIPES.r),
    ),
  ];
}

/**
 * The low wing towards the stream, the post with the sign at its corner.
 *
 * @returns their parts
 */
function wing(): BoxPart[] {
  const { across, d, h, rim, window: pane, sign, side } = WING;
  const { x, z, r, stripes, pole } = BOLLARD;
  const stripe = BOLLARD.h / stripes;
  const disc = (part: string, look: BoxMaterial, radius: number, out: number): BoxPart => ({
    kind: "cylinder",
    name: name(`no-stopping-${part}`),
    material: look,
    axis: "z",
    radius,
    length: BOLLARD.sign.t,
    position: { x, y: GROUND + BOLLARD.sign.up, z: z - pole - out },
  });
  return [
    solid(name("wing"), "houseGrey", across, { from: 0, to: h }, { from: 0, to: d }),
    solid(name("wing-roof"), "leavesDark", across, { from: h, to: h + rim }, { from: 0, to: d }),
    ...windowIn(name("wing-window"), FRONT, pane, { ...pane, columns: 1 }),
    onWall(
      name("wing-sign"),
      "signFireAddress",
      FRONT,
      sign,
      { from: sign.up, to: sign.up + sign.h },
      {
        from: 0,
        to: sign.t,
      },
    ),
    ...windowIn(name("wing-side-window"), { axis: "x", at: across.to, way: 1 }, side, { ...side, columns: 2 }),
    ...Array.from({ length: stripes }, (_, k) =>
      post(
        name(`bollard-${k + 1}`),
        k % 2 === 0 ? "tagRed" : "sumupWhite",
        { x, z },
        GROUND + k * stripe,
        GROUND + (k + 1) * stripe,
        r,
      ),
    ),
    post(name("no-stopping-pole"), "stainless", { x, z }, GROUND + BOLLARD.h, GROUND + BOLLARD.sign.up, pole),
    disc("ring", "tagRed", BOLLARD.sign.r, 0),
    disc("face", "tagBlue", BOLLARD.sign.in, 1),
    ...[-1, 1].map((way, k) => {
      const reach = (BOLLARD.sign.in / Math.SQRT2) * way;
      const y = GROUND + BOLLARD.sign.up;
      const face = z - pole - BOLLARD.sign.t;
      return bar(
        name(`no-stopping-bar-${k + 1}`),
        "tagRed",
        { x: x - reach, y: y - Math.abs(reach), z: face },
        { x: x + reach, y: y + Math.abs(reach), z: face },
        pole,
      );
    }),
  ];
}

/**
 * The low annex beyond the gates with its strip of windows, before it the
 * carport with the bins.
 *
 * @returns their parts
 */
function annex(): BoxPart[] {
  const { across, along, h, strip } = ANNEX;
  const { bins, post: pole } = CARPORT;
  const every = (CARPORT.across.to - CARPORT.across.from - 2 * pole.in) / (pole.count - 1);
  return [
    solid(name("annex"), "houseGrey", across, { from: 0, to: h }, along),
    onWall(name("annex-window"), "tentWindow", { axis: "z", at: along.from, way: -1 }, across, {
      from: strip.up,
      to: strip.up + strip.h,
    }),
    solid(
      name("carport-roof"),
      "charcoal",
      CARPORT.across,
      { from: CARPORT.up, to: CARPORT.up + CARPORT.h },
      CARPORT.along,
    ),
    ...Array.from({ length: pole.count }, (_, k) =>
      post(
        name(`carport-post-${k + 1}`),
        "steelSheet",
        { x: CARPORT.across.from + pole.in + k * every, z: CARPORT.along.from + pole.in },
        GROUND,
        GROUND + CARPORT.up,
        pole.r,
      ),
    ),
    ...Array.from({ length: bins.count }, (_, k) => {
      const from = bins.from + k * (bins.w + bins.gap);
      return solid(name(`bin-${k + 1}`), "crateGrey", { from, to: from + bins.w }, { from: 0, to: bins.h }, bins.along);
    }),
  ];
}

/**
 * The yard up to the pavement with its bays, the way back along the stream,
 * the hydrant and the sign beside it.
 *
 * @returns their parts
 */
function yard(): BoxPart[] {
  const { h, line, far } = STREET;
  const { max } = FESTIVAL_GROUND;
  const edge = (from: number, to: number): Spot[] => followed(FIRE_FRAME, far, from, to);
  const over = { from: h, to: h + line };
  const end = [WAY.end.to, WAY.end.from].map((x) => into(FIRE_FRAME, { x, z: max.z }));
  const { ring, plate, number } = ZONE_SIGN;
  const face = ZONE_SIGN.z - ZONE_SIGN.r - plate.t;
  const disc = (part: string, look: BoxMaterial, radius: number, out: number): BoxPart => ({
    kind: "cylinder",
    name: name(`zone-sign-${part}`),
    material: look,
    axis: "z",
    radius,
    length: ring.t,
    position: { x: ZONE_SIGN.x, y: GROUND + ZONE_SIGN.h - plate.h / 2, z: face - out },
  });
  return [
    slab(
      name("yard"),
      "asphalt",
      [...edge(YARD.from, YARD.to), { x: YARD.to, z: YARD.back }, { x: YARD.from, z: YARD.back }],
      { from: 0, to: h },
    ),
    slab(
      name("yard-lane"),
      "concrete",
      [
        ...edge(YARD.lane.from, YARD.lane.to),
        { x: YARD.lane.to, z: -FASCIA.out },
        { x: YARD.lane.from, z: CARPORT.along.from },
      ],
      over,
    ),
    ...BAY_LINES.map((ends, k) => beam(name(`bay-line-${k + 1}`), "sumupWhite", ends, GROUND + h, line, BAY_LINE)),
    slab(
      name("path"),
      "asphalt",
      [...edge(WAY.from, WAY.to), { x: WAY.to, z: WAY.back }, ...end, { x: WAY.from, z: WAY.back }],
      { from: 0, to: h },
    ),
    post(name("hydrant"), "tagBlue", HYDRANT, GROUND, GROUND + HYDRANT.h - HYDRANT.cap.h, HYDRANT.r),
    post(name("hydrant-cap"), "tagRed", HYDRANT, GROUND + HYDRANT.h - HYDRANT.cap.h, GROUND + HYDRANT.h, HYDRANT.cap.r),
    {
      kind: "cylinder",
      name: name("hydrant-nozzle"),
      material: "tagRed",
      axis: "x",
      radius: HYDRANT.nozzle.r,
      length: HYDRANT.nozzle.l,
      position: { x: HYDRANT.x, y: GROUND + HYDRANT.nozzle.up, z: HYDRANT.z },
    },
    post(name("zone-sign-post"), "stainless", ZONE_SIGN, GROUND, GROUND + ZONE_SIGN.h, ZONE_SIGN.r),
    block(
      name("zone-sign"),
      "sumupWhite",
      { x: ZONE_SIGN.x, y: GROUND + ZONE_SIGN.h - plate.h / 2, z: face + plate.t / 2 },
      { w: plate.w, h: plate.h, d: plate.t },
    ),
    disc("ring", "tagRed", ring.r, 0),
    disc("face", "sumupWhite", ring.in, ring.t),
    solid(
      name("zone-sign-number"),
      "signZone",
      { from: ZONE_SIGN.x - number.w / 2, to: ZONE_SIGN.x + number.w / 2 },
      { from: ZONE_SIGN.h - (plate.h + number.h) / 2, to: ZONE_SIGN.h - (plate.h - number.h) / 2 },
      { from: face - 2 * ring.t - number.t, to: face - 2 * ring.t },
    ),
  ];
}

/** The fire station with its yard, in its own frame. */
export const FESTIVAL_FIRE_STATION: TurnedParts = {
  parts: [...yard(), ...house(), ...wing(), ...annex()],
  at: FIRE_FRAME,
};
