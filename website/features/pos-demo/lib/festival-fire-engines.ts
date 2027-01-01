/**
 * The fire brigade's vehicles behind the gates of its station, one in each
 * bay, their noses towards the street: three fire engines and, where the hall
 * is less deep, a small bus. Plain parts in centimeters, each vehicle in a
 * frame of its own with its nose towards +z and the ground at 0. Which ones
 * really stand there cannot be seen in the photos: they look like such
 * vehicles usually do.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, SidePoint } from "./box-model";
import { FIRE_BAYS, FIRE_FRAME } from "./festival-fire-station";
import { outOf } from "./festival-houses";
import { block, FESTIVAL_GROUNDS_SPOTS, type TurnedParts } from "./festival-scene";
import { picture } from "./festival-shapes";
import { across, axle, piece, van, VAN, type VanLook, windscreen } from "./festival-vehicles";

/**
 * A fire engine (cm): its cab for the whole crew from the side with the
 * windows, the body behind it with the silver shutters over its lockers, the
 * white bumper with the lights, the blue lights on the roof, the writing under
 * the windscreen, the ladder on its roof.
 */
const ENGINE = {
  w: 244,
  nose: 384,
  cab: [
    { z: 120, y: 55 },
    { z: 120, y: 285 },
    { z: 332, y: 285 },
    { z: 364, y: 165 },
    { z: 368, y: 55 },
  ],
  windows: [
    [
      { z: 142, y: 165 },
      { z: 142, y: 258 },
      { z: 235, y: 258 },
      { z: 235, y: 165 },
    ],
    [
      { z: 253, y: 165 },
      { z: 253, y: 258 },
      { z: 320, y: 258 },
      { z: 345, y: 165 },
    ],
  ],
  screen: { w: 214, from: { z: 362, y: 172 }, to: { z: 336, y: 270 }, proud: 2 },
  stripe: { up: { from: 140, to: 152 }, along: { from: 121, to: 362 } },
  body: { up: { from: 92, to: 296 }, along: { from: -376, to: 112 } },
  frame: { w: 90, up: { from: 55, to: 92 }, along: { from: -376, to: 130 } },
  shutters: {
    up: { from: 100, to: 262 },
    along: [
      { from: -360, to: -262 },
      { from: -128, to: -20 },
      { from: -8, to: 100 },
    ],
    over: { up: { from: 165, to: 262 }, along: { from: -250, to: -140 } },
  },
  grille: { w: 170, up: { from: 126, to: 152 }, along: { from: 340, to: 369 } },
  bumper: { up: { from: 42, to: 84 }, along: { from: 335, to: 384 } },
  light: { x: 92, y: 64, w: 38, h: 18, d: 4 },
  blue: { x: 84, y: 294, z: 300, w: 52, h: 18, d: 26 },
  mirror: { x: 131, y: 215, z: 350, w: 16, h: 52, d: 12 },
  sign: { w: 190, from: 90, h: 30, z: 368.5 },
  ladder: { x: 62, half: 20, up: { from: 308, to: 314 }, along: { from: -360, to: 90 }, rail: 5, rungs: 14 },
  wheel: { r: 48, at: [{ z: -190 }, { z: 250 }] },
  proud: 1.5,
};

/** The small bus: a van, shortened to this share of its length; the sign between the blue lights on its roof. */
const BUS = {
  share: 0.8,
  lights: { w: 150, sign: 84, up: { from: 199, to: 217 }, along: { from: 55, to: 78 } },
  stripe: { up: { from: 96, to: 108 }, along: { from: -196, to: 170 } },
  proud: 0.5,
};

/** How far behind the gates a fire engine and the bus stand. */
const BEHIND = { engine: 60, bus: 10 };

/** The bays' vehicles from the stream on: whether an engine has a ladder on its roof. */
const ENGINES = [{ ladder: true }, { ladder: true }, { ladder: false }];

/** How high the hall's floor lies. */
const FLOOR = FESTIVAL_GROUNDS_SPOTS.ground + FIRE_BAYS.floor;

/** The vehicles behind the gates, each in its frame. */
export const FESTIVAL_FIRE_ENGINES: readonly TurnedParts[] = [
  ...ENGINES.map(({ ladder }, k) => ({
    parts: engine(`outside-fire-engine-${k + 1}`, ladder),
    at: inBay(k, BEHIND.engine + ENGINE.nose),
  })),
  { parts: bus("outside-fire-bus"), at: inBay(ENGINES.length, BEHIND.bus + VAN.nose * BUS.share) },
];

/**
 * Where a vehicle stands.
 *
 * @param k - behind which gate, from the stream
 * @param back - how far its middle is behind the gate
 * @returns its place in the scene, the nose towards the street
 */
function inBay(k: number, back: number): TurnedParts["at"] {
  return {
    ...outOf(FIRE_FRAME, { x: FIRE_BAYS.middles[k], z: back }),
    y: FLOOR,
    turn: (FIRE_FRAME.turn ?? 0) + Math.PI,
  };
}

/**
 * "FEUERWEHR" on a vehicle, to be read from before it.
 *
 * @param name - its name
 * @param at - its place
 * @param at.w - how wide it is
 * @param at.from - its lower edge
 * @param at.h - how high it is
 * @param at.z - how far along the vehicle
 * @returns the writing
 */
function writing(name: string, { w, from, h, z }: { w: number; from: number; h: number; z: number }): BoxPart {
  return picture(
    name,
    "signFireEngine",
    [
      { x: -w / 2, z },
      { x: w / 2, z },
    ],
    from,
    h,
  );
}

/**
 * A fire engine.
 *
 * @param start - the start of its parts' names
 * @param withLadder - whether a ladder lies on its roof
 * @returns its parts
 */
function engine(start: string, withLadder: boolean): BoxPart[] {
  const { w, cab, windows, screen, stripe, body, frame, shutters, grille, bumper, light, blue, mirror } = ENGINE;
  const { sign, ladder, wheel, proud } = ENGINE;
  const name = (part: string): string => `${start}-${part}`;
  const pair = (part: string, look: BoxMaterial, at: typeof blue): BoxPart[] =>
    [-1, 1].map((side, i) =>
      block(name(`${part}-${i + 1}`), look, { x: side * at.x, y: at.y, z: at.z }, { w: at.w, h: at.h, d: at.d }),
    );
  const rung = (ladder.along.to - ladder.along.from) / ladder.rungs;
  const rails = [-1, 1].map((side, i) =>
    block(
      name(`ladder-rail-${i + 1}`),
      "stainless",
      {
        x: ladder.x + side * ladder.half,
        y: (ladder.up.from + ladder.up.to) / 2,
        z: (ladder.along.from + ladder.along.to) / 2,
      },
      { w: ladder.rail, h: ladder.up.to - ladder.up.from, d: ladder.along.to - ladder.along.from },
    ),
  );
  const rungs = Array.from({ length: ladder.rungs }, (_, k) =>
    block(
      name(`ladder-rung-${k + 1}`),
      "stainless",
      { x: ladder.x, y: ladder.up.from + ladder.rail / 2, z: ladder.along.from + (k + 1 / 2) * rung },
      { w: 2 * ladder.half, h: ladder.rail / 2, d: ladder.rail },
    ),
  );
  return [
    across(name("cab"), "tagRed", w, cab),
    ...windows.map((pane, k) => across(name(`window-${k + 1}`), "charcoal", w + proud, pane)),
    windscreen(name("windscreen"), screen),
    piece(name("stripe"), "sumupWhite", w + proud, stripe.up, stripe.along),
    piece(name("body"), "tagRed", w, body.up, body.along),
    piece(name("frame"), "charcoal", frame.w, frame.up, frame.along),
    ...shutters.along.map((along, k) => piece(name(`shutter-${k + 1}`), "routerSilver", w + proud, shutters.up, along)),
    piece(name("shutter-wheel"), "routerSilver", w + proud, shutters.over.up, shutters.over.along),
    piece(name("grille"), "charcoal", grille.w, grille.up, grille.along),
    piece(name("bumper"), "sumupWhite", w + proud, bumper.up, bumper.along),
    ...pair("light", "tentWindow", { ...light, z: bumper.along.to }),
    ...pair("blue", "tagBlue", blue),
    ...pair("mirror", "rubber", mirror),
    writing(name("sign"), sign),
    ...(withLadder ? [...rails, ...rungs] : []),
    ...wheel.at.flatMap(({ z }, i) => axle(name(`axle-${i + 1}`), wheel.r, z, w / 2 + proud)),
  ];
}

/**
 * The brigade's small bus.
 *
 * @param start - the start of its parts' names
 * @returns its parts
 */
function bus(start: string): BoxPart[] {
  const { share, lights, stripe, proud } = BUS;
  const { wheel, body, side, sill, screen, head, tail } = VAN;
  const shorter = <T extends { z: number }>(p: T): T => ({ ...p, z: p.z * share });
  const edge = (outline: SidePoint[]): SidePoint[] => outline.map(shorter);
  const look: VanLook = {
    ...VAN,
    wheel: { ...wheel, at: wheel.at.map(shorter) },
    body: edge(body),
    side: edge(side),
    sill: edge(sill),
    screen: { ...screen, from: shorter(screen.from), to: shorter(screen.to) },
    head: shorter(head),
    tail: shorter(tail),
  };
  return [
    ...van(start, "tagRed", look),
    piece(`${start}-stripe`, "sumupWhite", VAN.w + proud, stripe.up, stripe.along),
    piece(`${start}-blue`, "tagBlue", lights.w, lights.up, lights.along),
    writing(`${start}-sign`, {
      w: lights.sign,
      from: lights.up.from,
      h: lights.up.to - lights.up.from,
      z: lights.along.to + proud,
    }),
  ];
}
