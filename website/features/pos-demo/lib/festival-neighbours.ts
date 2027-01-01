/**
 * The houses next to the bank and the fire station, as far as the photos show
 * them: the long house with the red roof and its dormers beside the bank, the
 * big white gable beside the fire station and the house behind it; the
 * signpost on the meadow by the stream and the path across it. The
 * fronts are measured; how deep the houses are on their hidden sides is
 * estimated.
 *
 * @module
 */
import type { BoxPart } from "./box-model";
import { FIRE_FRAME } from "./festival-fire-station";
import {
  balconyEnds,
  onWall,
  saddleHouse,
  solid,
  windowIn,
  type Reach,
  type SaddleHouse,
  type Wall,
} from "./festival-houses";
import { ellipsoid, FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS, outsideTree, plot, post } from "./festival-scene";
import type { Placement, TurnedParts } from "./festival-scene";
import { beam, picture, type Spot } from "./festival-shapes";
import { streetAt } from "./festival-survey";

const { ground: GROUND } = FESTIVAL_GROUNDS_SPOTS;

/** The house beside the bank: its frame at its corner towards the street and the bank, z towards the street. */
const LONG_FRAME: Placement = { x: -8377, y: 0, z: 3432, turn: 0.221 };

/** Its front part and the lower one behind it. */
const LONG_PARTS: readonly SaddleHouse[] = [
  { across: { from: -1250, to: 0 }, along: { from: -1443, to: 0 }, eaves: 660, ridge: 1190, walls: "wallCream" },
  { across: { from: -1190, to: -60 }, along: { from: -3430, to: -1443 }, eaves: 640, ridge: 1090, walls: "wallCream" },
];

/** Its wall towards the bank (two rows of windows) and its gable towards the street (rows getting shorter upwards). */
const LONG_WINDOWS = {
  look: { w: 125, h: 135, columns: 2 },
  side: {
    ups: [{ up: 95 }, { up: 370 }],
    walls: [
      { at: 0, from: -1290, to: -150, count: 5 },
      { at: -60, from: -3280, to: -1600, count: 7 },
    ],
  },
  gable: [
    { up: 95, from: -1050, to: -200, count: 4 },
    { up: 370, from: -1050, to: -200, count: 4 },
    { up: 660, from: -850, to: -400, count: 3 },
    { up: 900, from: -625, to: -625, count: 1 },
  ],
};

/** Its dormers on the roof towards the bank: small gables, a window in each. */
const DORMERS = {
  w: 150,
  h: 120,
  gable: 60,
  l: 260,
  t: 10,
  over: 14,
  out: { x: -150, up: 715 },
  at: [{ z: -330 }, { z: -720 }, { z: -1110 }, { z: -1800 }, { z: -2300 }, { z: -2800 }],
  window: { w: 95, h: 90, columns: 2 },
};

/** Its chimneys, on the ridge. */
const CHIMNEY = {
  w: 60,
  h: 90,
  at: [
    { x: -640, z: -980, up: 1160 },
    { x: -640, z: -2500, up: 1060 },
  ],
};

/** The white house beside the fire station, its closed gable towards the street, and the grey one behind the station. */
const WHITE_HOUSE: SaddleHouse = {
  across: { from: -3068, to: -1428 },
  along: { from: 448, to: 1900 },
  eaves: 710,
  ridge: 1330,
  walls: "sumupWhite",
};
const BACK_HOUSE: SaddleHouse = {
  across: { from: -1150, to: -10 },
  along: { from: 1020, to: 2600 },
  eaves: 800,
  ridge: 1110,
  walls: "houseGrey",
};

/** The grey house's side towards the stream: its windows on three floors, its small balconies. */
const BACK_SIDE = {
  ups: [{ up: 100 }, { up: 360 }, { up: 610 }],
  window: { w: 130, h: 130, columns: 2 },
  from: 1200,
  to: 2440,
  count: 5,
  balcony: { l: 330, out: 120, slab: 16, h: 95, t: 6, under: 40, ups: [{ up: 360 }, { up: 610 }], at: { z: 1820 } },
};

/**
 * The signpost at the bridge: "Brunnenwiesenweg" on an arm read from the street; under it the arm to the `depot`,
 * pointing straight across the street to the way beside the fire station (`print`: how far its writing lies before it;
 * the street's run is taken from so far to either side, `near`).
 */
const SIGNPOST = {
  at: { x: -2330, z: 1385 },
  r: 3,
  h: 265,
  lane: { up: { from: 243, to: 262 }, w: 95 },
  depot: { up: { from: 212, to: 234 }, w: 66, print: 0.2, near: 50 },
  t: 3,
};

/** The path from the car park's back end right across the meadow to the map's far edge (cm), along these points. */
const MEADOW_PATH = {
  w: 200,
  h: 0.4,
  in: 1,
  points: [
    { x: -4383, z: -1530 },
    { x: -4467, z: -1836 },
    { x: -4820, z: -3050 },
    { x: -5214, z: -4458 },
    { x: -6029, z: FESTIVAL_GROUND.min.z },
  ],
};

/** The bushes and trees round the houses. */
const BUSHES: readonly (Spot & { r: number; h: number })[] = [
  { x: -7880, z: 2650, r: 150, h: 230 },
  { x: -8050, z: 2250, r: 160, h: 260 },
  { x: -8230, z: 1750, r: 150, h: 240 },
  { x: -8350, z: 1250, r: 170, h: 280 },
  { x: -8480, z: 700, r: 160, h: 250 },
  { x: -8000, z: 200, r: 180, h: 300 },
  { x: -7500, z: -250, r: 190, h: 320 },
  { x: -6900, z: -700, r: 180, h: 300 },
];
const TREES: readonly { at: Spot; trunk: { r: number; h: number }; crown: { r: number; h: number } }[] = [
  { at: { x: -7700, z: 1500 }, trunk: { r: 18, h: 220 }, crown: { r: 260, h: 520 } },
  { at: { x: -6300, z: -1300 }, trunk: { r: 20, h: 230 }, crown: { r: 290, h: 600 } },
  { at: { x: -5350, z: -1600 }, trunk: { r: 16, h: 210 }, crown: { r: 240, h: 520 } },
  { at: { x: -1730, z: 3950 }, trunk: { r: 22, h: 250 }, crown: { r: 290, h: 720 } },
  { at: { x: -1590, z: 4480 }, trunk: { r: 20, h: 250 }, crown: { r: 270, h: 680 } },
];

/**
 * Places evenly spread along a wall.
 *
 * @param reach - from the first one to the last one
 * @param count - how many
 * @returns the places
 */
function spread(reach: Reach, count: number): number[] {
  const every = count > 1 ? (reach.to - reach.from) / (count - 1) : 0;
  return Array.from({ length: count }, (_, k) => reach.from + k * every);
}

/**
 * The long house beside the bank.
 *
 * @returns its parts
 */
function longHouse(): BoxPart[] {
  const name = (part: string): string => `outside-long-house-${part}`;
  const { look, side, gable } = LONG_WINDOWS;
  const front: Wall = { axis: "z", at: 0, way: 1 };
  const { w, h, l, t, over, out } = DORMERS;
  return [
    ...LONG_PARTS.flatMap((part, k) => saddleHouse(name(`${k + 1}`), part)),
    ...side.walls.flatMap(({ at, count, ...reach }, i) =>
      side.ups.flatMap(({ up }, floor) =>
        spread(reach, count).flatMap((z, k) =>
          windowIn(name(`window-${i + 1}-${floor + 1}-${k + 1}`), { axis: "x", at, way: 1 }, { side: z, up }, look),
        ),
      ),
    ),
    ...gable.flatMap(({ up, count, ...reach }, floor) =>
      spread(reach, count).flatMap((x, k) =>
        windowIn(name(`gable-window-${floor + 1}-${k + 1}`), front, { side: x, up }, look),
      ),
    ),
    ...DORMERS.at.flatMap(({ z }, k): BoxPart[] => {
      const position = { x: out.x - l / 2, y: GROUND + out.up, z };
      return [
        {
          kind: "profile",
          name: name(`dormer-${k + 1}`),
          material: "wallCream",
          thickness: l,
          outline: [
            { z: -w / 2, y: 0 },
            { z: w / 2, y: 0 },
            { z: w / 2, y: h },
            { z: 0, y: h + DORMERS.gable },
            { z: -w / 2, y: h },
          ],
          position,
        },
        {
          kind: "profile",
          name: name(`dormer-roof-${k + 1}`),
          material: "roofTiles",
          thickness: l + 2 * over,
          outline: [
            { z: -w / 2 - over, y: h - over },
            { z: 0, y: h + DORMERS.gable },
            { z: w / 2 + over, y: h - over },
            { z: w / 2 + over, y: h - over + t },
            { z: 0, y: h + DORMERS.gable + t },
            { z: -w / 2 - over, y: h - over + t },
          ],
          position,
        },
        ...windowIn(
          name(`dormer-window-${k + 1}`),
          { axis: "x", at: out.x, way: 1 },
          { side: z, up: out.up + (h - DORMERS.window.h) / 2 },
          DORMERS.window,
        ),
      ];
    }),
    ...CHIMNEY.at.map(({ x, z, up }, k) =>
      solid(
        name(`chimney-${k + 1}`),
        "plaster",
        { from: x - CHIMNEY.w / 2, to: x + CHIMNEY.w / 2 },
        { from: up, to: up + CHIMNEY.h },
        { from: z - CHIMNEY.w / 2, to: z + CHIMNEY.w / 2 },
      ),
    ),
  ];
}

/**
 * The house behind the fire station with its balconies towards the stream.
 *
 * @returns its parts
 */
function backHouse(): BoxPart[] {
  const name = (part: string): string => `outside-back-house-${part}`;
  const wall: Wall = { axis: "x", at: BACK_HOUSE.across.to, way: 1 };
  const { ups, window: look, count, balcony } = BACK_SIDE;
  const along = { from: balcony.at.z - balcony.l / 2, to: balcony.at.z + balcony.l / 2 };
  return [
    ...saddleHouse("outside-back-house", BACK_HOUSE),
    ...ups.flatMap(({ up }, floor) =>
      spread(BACK_SIDE, count).flatMap((z, k) =>
        windowIn(name(`window-${floor + 1}-${k + 1}`), wall, { side: z, up }, look),
      ),
    ),
    ...balcony.ups.flatMap(({ up }, k) => {
      const floor = up - balcony.under;
      return [
        onWall(
          name(`balcony-${k + 1}`),
          "concrete",
          wall,
          along,
          { from: floor - balcony.slab, to: floor },
          {
            from: 0,
            to: balcony.out,
          },
        ),
        onWall(
          name(`balcony-parapet-${k + 1}`),
          "tableWood",
          wall,
          along,
          { from: floor, to: floor + balcony.h },
          {
            from: balcony.out - balcony.t,
            to: balcony.out,
          },
        ),
        ...balconyEnds(
          name(`balcony-end-${k + 1}`),
          "tableWood",
          wall,
          along,
          { from: floor, to: floor + balcony.h },
          balcony.out - balcony.t,
          balcony.t,
        ),
      ];
    }),
  ];
}

/**
 * The signpost's two arms.
 *
 * @returns their parts
 */
function signArms(): BoxPart[] {
  const { at, r, t, lane, depot } = SIGNPOST;
  const from = at.z + r;
  const foot = GROUND + depot.up.from;
  const tall = depot.up.to - depot.up.from;
  // straight across the street: at a right angle to its kerb there
  const rise = streetAt(at.x + depot.near) - streetAt(at.x - depot.near);
  const l = Math.hypot(rise, 2 * depot.near);
  const way = { x: -rise / l, z: (2 * depot.near) / l };
  const spot = (out: number, aside: number): Spot => ({
    x: at.x + way.x * out + way.z * aside,
    z: at.z + way.z * out - way.x * aside,
  });
  const [near, far] = [r, r + depot.w];
  const half = t / 2 + depot.print;
  return [
    solid("outside-signpost-lane", "signMeadowLane", { from: at.x - lane.w / 2, to: at.x + lane.w / 2 }, lane.up, {
      from,
      to: from + t,
    }),
    beam("outside-signpost-depot", "sumupWhite", [spot(near, 0), spot(far, 0)], foot, tall, t),
    // (seen from the bridge the street is on the left, from the bank on the right)
    picture("outside-signpost-depot-face-1", "signDepot", [spot(far, half), spot(near, half)], foot, tall),
    picture("outside-signpost-depot-face-2", "signDepotRight", [spot(near, -half), spot(far, -half)], foot, tall),
  ];
}

/** The houses next to the bank and the fire station, each in its frame. */
export const FESTIVAL_NEIGHBOURS: readonly TurnedParts[] = [
  { parts: longHouse(), at: LONG_FRAME },
  { parts: [...saddleHouse("outside-white-house", WHITE_HOUSE), ...backHouse()], at: FIRE_FRAME },
];

/** The path across the meadow, in one piece. */
export const FESTIVAL_MEADOW_PATH: BoxPart = (() => {
  const { w, h, in: inside, points } = MEADOW_PATH;
  // (cut off straight across, just before the map's edge)
  const side = (way: 1 | -1): Spot[] =>
    points.map((p) => ({ x: p.x + (way * w) / 2, z: Math.max(p.z, FESTIVAL_GROUND.min.z + inside) }));
  return plot("outside-meadow-path", "paving", [...side(1), ...side(-1).reverse()], GROUND, h);
})();

/** What else is round them, in the scene's own place: the signpost, the path, bushes and trees. */
export const FESTIVAL_NEIGHBOUR_GROUND_PARTS: readonly BoxPart[] = [
  post("outside-signpost", "stainless", SIGNPOST.at, GROUND, GROUND + SIGNPOST.h, SIGNPOST.r),
  ...signArms(),
  FESTIVAL_MEADOW_PATH,
  ...BUSHES.map(({ x, z, r, h }, k) =>
    ellipsoid(
      `outside-neighbour-bush-${k + 1}`,
      k % 2 === 0 ? "leavesDark" : "lindenLeaves",
      { x, y: GROUND, z },
      r,
      h,
    ),
  ),
  ...TREES.flatMap(({ at, trunk, crown }, k) => outsideTree(`outside-neighbour-tree-${k + 1}`, at, trunk, crown)),
];
