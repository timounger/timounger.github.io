/**
 * The petrol station's pumps and its pay machine, drawn after a photo of such
 * ones and the photo of the station from the street. A pump is the same from
 * both sides: a beige hose tower with four fuels side by side - each its
 * label, below it the niche its nozzle hangs in, the hose down from that and
 * back up in the dark slot beside it -, next to it a low white cabinet and
 * over that the dark display. The pay machine is a steel column with its name
 * in red letters on both sides; on its one front, towards the car wash, are
 * the operating panel and a light on a slanting arm over whoever pays there.
 *
 * @module
 */
import type { BoxMaterial, BoxPart, PictureClip, Vec3 } from "./box-model";
import { ORIGIN, type Spot } from "./festival-shapes";

/** A piece of the picture with everything printed on them (canvas pixels, from its upper left corner). */
export interface PumpCell {
  /** Its left edge. */
  x: number;
  /** Its upper edge. */
  y: number;
  /** How wide it is. */
  w: number;
  /** How high it is. */
  h: number;
}

/** The fuels, from the left as seen from before a pump (in the order of the price sign). */
export const PUMP_FUELS = ["Diesel", "Super E10", "Super", "Super Plus"] as const;

/** The picture: its size, and where on it the first label and nozzle shield (one a fuel, side by side) and the rest lie. */
export const PUMP_SHEET = {
  width: 1280,
  height: 1024,
  label: { x: 0, y: 0, w: 112, h: 480 },
  shield: { x: 0, y: 480, w: 192, h: 224 },
  display: { x: 448, y: 0, w: 560, h: 288 },
  panel: { x: 800, y: 300, w: 240, h: 514 },
  letters: { x: 1152, y: 0, w: 128, h: 1024 },
} satisfies Record<string, number | PumpCell>;

/** From where to where something reaches (cm). */
interface Reach {
  /** Where it begins. */
  from: number;
  /** Where it ends. */
  to: number;
}

/** A piece of a front: across it to the right of its middle, up from the foot, out from the middle of the machine. */
interface Piece {
  /** From where to where across. */
  across: Reach;
  /** From where to where up. */
  up: Reach;
  /** From where to where out. */
  out: Reach;
}

/** The hose tower: its dark core, the beige front before it: head, foot and sides. */
const TOWER = { w: 80, d: 50, h: 220, core: 36, head: 14, foot: 8, side: { left: 4, right: 8 } };

/** The dark ground of the slots and niches, on the core. */
const DARK = 0.5;

/** One fuel's strip on the tower: a beige column and the slot right of it, closed by a cover above `cover`. */
const FUEL = { every: 17, column: 10, cover: { up: 186, in: 3 } };

/** The niche in each column for the nozzle, its cheeks this thick; the label over it. */
const NICHE = { up: 128, h: 46, cheek: 1 };
const LABEL = { w: 7.8, h: 31, up: 174 };

/** The nozzle: its steel spout out of the niche, its body with the printed shield, the grip, the swivel's ring, the boot. */
const NOZZLE = {
  spout: { r: 1.1, from: { u: 2.4, v: 160, out: 20 }, to: { u: 0.4, v: 148, out: 28 } },
  body: { across: 4.4, up: { from: 137, to: 148 }, out: { from: 24.5, to: 28.4 } },
  shield: { w: 11, h: 12.8, up: 136, out: 28.6 },
  grip: { r: 1.9, from: 122, to: 137, out: 27 },
  ring: { r: 2.1, from: 120, to: 122 },
  boot: { r: 1.9, from: 106, to: 120 },
};

/** The hose from the boot: down, round and up again in the slot (across from the column's middle, up, out). */
const HOSE = {
  r: 1.5,
  way: [
    { u: 0, v: 106, out: 27 },
    { u: -1.6, v: 78, out: 29 },
    { u: -1.4, v: 46, out: 29 },
    { u: 1.2, v: 24, out: 28 },
    { u: 5.4, v: 20, out: 25.5 },
    { u: 8.2, v: 38, out: 22.5 },
    { u: 8.5, v: 90, out: 21 },
    { u: 8.5, v: 184, out: 21 },
  ],
  segments: { along: 22, round: 7 },
};

/** The cabinet beside the tower: white on a dark base, a beige lid on it. */
const CABINET = { w: 125, d: 46, h: 100, base: 12, lid: { h: 3, out: 1 } };

/** The display at the tower over the cabinet: its beige housing, the dark glass in it. */
const DISPLAY = { w: 92, d: 42, up: { from: 166, to: 217 }, glass: { w: 84, h: 43, out: 0.3 } };

/**
 * The pay machine: its body (`w` across its front, `d` deep), the letters on its sides (`back` from their middle),
 * the white columns at its front edges that carry the light's arm, the operating panel and the alarm button.
 */
const PAY = {
  body: { w: 46, d: 54, h: 185 },
  letters: { back: 6, w: 18, h: 144, up: 32 },
  column: { t: 3, from: 18, to: 24, h: 205 },
  arm: { rise: 14, reach: 44, t: 4 },
  lights: { count: 4, every: 9, r: 1.2, out: 36, h: 0.8 },
  panel: { w: 24, h: 51.4, up: 88 },
  alarm: { w: 8, up: { from: 148, to: 157 }, out: 4, button: { r: 2, out: 1 } },
};

/** How far a print lies before what it is on. */
const PRINT = 0.3;

/** A front of a machine: the machine's middle on the ground, its foot, which way it faces. */
interface Front {
  /** The machine's middle. */
  at: Spot;
  /** The height of its foot. */
  base: number;
  /** Which way it faces along z (1 or -1); 0: towards +x. */
  way: number;
}

/**
 * A point before a front.
 *
 * @param front - the front
 * @param u - how far right of its middle, as seen from before it
 * @param v - how far up from the foot
 * @param out - how far out from the machine's middle
 * @returns the point
 */
function pointAt(front: Front, u: number, v: number, out: number): Vec3 {
  const { at, base, way } = front;
  return way === 0
    ? { x: at.x + out, y: base + v, z: at.z - u }
    : { x: at.x + way * u, y: base + v, z: at.z + way * out };
}

/**
 * A solid piece of a front.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param front - the front
 * @param piece - where it reaches to
 * @returns the part
 */
function solidAt(name: string, material: BoxMaterial, front: Front, piece: Piece): BoxPart {
  const { across, up, out } = piece;
  const [wide, deep] = [across.to - across.from, out.to - out.from];
  return {
    name,
    material,
    size: front.way === 0 ? { w: deep, h: up.to - up.from, d: wide } : { w: wide, h: up.to - up.from, d: deep },
    position: pointAt(front, (across.from + across.to) / 2, (up.from + up.to) / 2, (out.from + out.to) / 2),
  };
}

/**
 * From where to where something reaches that lies evenly round a middle.
 *
 * @param middle - the middle
 * @param size - how wide it is
 * @returns the reach
 */
function round(middle: number, size: number): Reach {
  return { from: middle - size / 2, to: middle + size / 2 };
}

/**
 * Which part of the picture a cell is.
 *
 * @param cell - the cell
 * @param k - how many cells of its size further right it lies
 * @returns the part of the picture
 */
function clipOf(cell: PumpCell, k = 0): PictureClip {
  const { width, height } = PUMP_SHEET;
  const left = cell.x + k * cell.w;
  return {
    left: left / width,
    right: (left + cell.w) / width,
    bottom: 1 - (cell.y + cell.h) / height,
    top: 1 - cell.y / height,
  };
}

/**
 * A print on a front.
 *
 * @param name - its name
 * @param front - the front
 * @param across - from where to where across
 * @param up - from where to where up
 * @param out - how far out it lies
 * @param clip - which part of the picture it is
 * @returns the part
 */
function printAt(name: string, front: Front, across: Reach, up: Reach, out: number, clip: PictureClip): BoxPart {
  return {
    kind: "quad",
    name,
    material: "printPump",
    picture: true,
    clip,
    points: [
      pointAt(front, across.from, up.from, out),
      pointAt(front, across.to, up.from, out),
      pointAt(front, across.to, up.to, out),
      pointAt(front, across.from, up.to, out),
    ],
    position: ORIGIN,
  };
}

/**
 * An upright round piece before a front.
 *
 * @param name - its name
 * @param material - what it is made of
 * @param front - the front
 * @param u - its middle across
 * @param out - how far out its middle is
 * @param piece - its radius, its lower and its upper end
 * @returns the part
 */
function rodAt(
  name: string,
  material: BoxMaterial,
  front: Front,
  u: number,
  out: number,
  piece: Reach & { r: number },
): BoxPart {
  const { from, to, r } = piece;
  return {
    kind: "cylinder",
    name,
    material,
    axis: "y",
    radius: r,
    length: to - from,
    position: pointAt(front, u, (from + to) / 2, out),
  };
}

/**
 * One fuel on a front of the hose tower: its column with label and niche, the
 * slot's cover beside it, its nozzle and its hose.
 *
 * @param name - makes the whole name of one of its parts
 * @param front - the front
 * @param k - which fuel it is, from the left
 * @returns its parts
 */
function fuelStrip(name: (part: string) => string, front: Front, k: number): BoxPart[] {
  const u = -TOWER.w / 2 + TOWER.side.left + k * FUEL.every + FUEL.column / 2;
  const column = round(u, FUEL.column);
  const face = TOWER.d / 2;
  const out = { from: TOWER.core / 2 + DARK, to: face };
  const nicheTop = NICHE.up + NICHE.h;
  const niche = { from: NICHE.up, to: nicheTop };
  const { spout, body, shield, grip, ring, boot } = NOZZLE;
  return [
    solidAt(name("column"), "pumpHousing", front, { across: column, up: { from: TOWER.foot, to: NICHE.up }, out }),
    solidAt(name("column-top"), "pumpHousing", front, {
      across: column,
      up: { from: nicheTop, to: TOWER.h - TOWER.head },
      out,
    }),
    ...[
      { from: column.from, to: column.from + NICHE.cheek },
      { from: column.to - NICHE.cheek, to: column.to },
    ].map((across, side) => solidAt(name(`cheek-${side + 1}`), "pumpHousing", front, { across, up: niche, out })),
    solidAt(name("cover"), "pumpHousing", front, {
      across: { from: column.to, to: column.from + FUEL.every },
      up: { from: FUEL.cover.up, to: TOWER.h - TOWER.head },
      out: { from: out.from, to: face - FUEL.cover.in },
    }),
    printAt(
      name("label"),
      front,
      round(u, LABEL.w),
      { from: LABEL.up, to: LABEL.up + LABEL.h },
      face + PRINT,
      clipOf(PUMP_SHEET.label, k),
    ),
    {
      kind: "tube",
      name: name("spout"),
      material: "stainless",
      radius: spout.r,
      points: [spout.from, spout.to].map((p) => pointAt(front, u + p.u, p.v, p.out)),
      position: ORIGIN,
      segments: { along: 1, round: HOSE.segments.round },
    },
    solidAt(name("nozzle"), "black", front, { across: round(u, body.across), up: body.up, out: body.out }),
    printAt(
      name("shield"),
      front,
      round(u, shield.w),
      { from: shield.up, to: shield.up + shield.h },
      shield.out,
      clipOf(PUMP_SHEET.shield, k),
    ),
    rodAt(name("grip"), "black", front, u, grip.out, grip),
    rodAt(name("ring"), "stainless", front, u, grip.out, ring),
    rodAt(name("boot"), "rubber", front, u, grip.out, boot),
    {
      kind: "tube",
      name: name("hose"),
      material: "rubber",
      radius: HOSE.r,
      points: HOSE.way.map((p) => pointAt(front, u + p.u, p.v, p.out)),
      position: ORIGIN,
      segments: HOSE.segments,
    },
  ];
}

/**
 * One side of the hose tower: its dark ground, the beige frame round it and
 * the four fuels.
 *
 * @param name - makes the whole name of one of its parts
 * @param front - the front
 * @param side - its number, for the parts' names
 * @returns its parts
 */
function towerFront(name: (part: string) => string, front: Front, side: number): BoxPart[] {
  const { w, d, h, core, head, foot } = TOWER;
  const [left, right] = [-w / 2, w / 2];
  const inner = { from: left + TOWER.side.left, to: right - TOWER.side.right };
  const out = { from: core / 2, to: d / 2 };
  const between = { from: foot, to: h - head };
  return [
    solidAt(name(`recess-${side}`), "charcoal", front, {
      across: inner,
      up: between,
      out: { from: core / 2, to: core / 2 + DARK },
    }),
    ...[
      { across: { from: left, to: right }, up: { from: h - head, to: h } },
      { across: { from: left, to: right }, up: { from: 0, to: foot } },
      { across: { from: left, to: inner.from }, up: between },
      { across: { from: inner.to, to: right }, up: between },
    ].map((piece, k) => solidAt(name(`frame-${side}-${k + 1}`), "pumpHousing", front, { ...piece, out })),
    ...PUMP_FUELS.flatMap((_, k) => fuelStrip((part) => name(`${part}-${side}-${k + 1}`), front, k)),
  ];
}

/**
 * A pump of the petrol station, the tower on the left as seen from the street.
 *
 * @param start - the start of its parts' names
 * @param at - its middle on the island
 * @param base - the island's top
 * @returns its parts
 */
export function fuelPump(start: string, at: Spot, base: number): BoxPart[] {
  const name = (part: string): string => `${start}-${part}`;
  const tower = { x: at.x + CABINET.w / 2, z: at.z };
  // (seen from the shop's side, right is towards +x)
  const along: Front = { at, base, way: 1 };
  const cabinet = round(-TOWER.w / 2, CABINET.w);
  const deep = round(0, CABINET.d);
  const { lid } = CABINET;
  const display = { from: cabinet.to - DISPLAY.w, to: cabinet.to };
  const glassX = at.x + (display.from + display.to) / 2;
  const glassUp = round((DISPLAY.up.from + DISPLAY.up.to) / 2, DISPLAY.glass.h);
  return [
    solidAt(
      name("tower"),
      "pumpHousing",
      { ...along, at: tower },
      {
        across: round(0, TOWER.w),
        up: { from: 0, to: TOWER.h },
        out: round(0, TOWER.core),
      },
    ),
    solidAt(name("cabinet-base"), "charcoal", along, { across: cabinet, up: { from: 0, to: CABINET.base }, out: deep }),
    solidAt(name("cabinet"), "sumupWhite", along, {
      across: cabinet,
      up: { from: CABINET.base, to: CABINET.h - lid.h },
      out: deep,
    }),
    solidAt(name("cabinet-lid"), "pumpHousing", along, {
      across: { from: cabinet.from - lid.out, to: cabinet.to },
      up: { from: CABINET.h - lid.h, to: CABINET.h },
      out: round(0, CABINET.d + 2 * lid.out),
    }),
    solidAt(name("display"), "pumpHousing", along, { across: display, up: DISPLAY.up, out: round(0, DISPLAY.d) }),
    ...[-1, 1].flatMap((way, side) => [
      ...towerFront(name, { at: tower, base, way }, side + 1),
      printAt(
        name(`screen-${side + 1}`),
        { at: { x: glassX, z: at.z }, base, way },
        round(0, DISPLAY.glass.w),
        glassUp,
        DISPLAY.d / 2 + DISPLAY.glass.out,
        clipOf(PUMP_SHEET.display),
      ),
    ]),
  ];
}

/**
 * The light's arm over the pay machine's front: between the two columns, then
 * slanting up and out, the lights in its underside.
 *
 * @param name - makes the whole name of one of its parts
 * @param front - the machine's front
 * @returns its parts
 */
function payLight(name: (part: string) => string, front: Front): BoxPart[] {
  const { body, column, arm, lights } = PAY;
  const face = body.d / 2;
  const tip = face + arm.reach;
  // (the arm's underside: level between the columns, from the front on up and out)
  const under = (out: number): number => column.h - arm.t + (arm.rise * (out - face)) / arm.reach;
  const back = column.from;
  return [
    {
      kind: "section",
      name: name("arm"),
      material: "sumupWhite",
      thickness: body.w + 2 * column.t,
      outline: [
        { x: back, y: column.h - arm.t },
        { x: face, y: under(face) },
        { x: tip, y: under(tip) },
        { x: tip, y: under(tip) + arm.t },
        { x: face, y: column.h },
        { x: back, y: column.h },
      ],
      position: pointAt(front, 0, 0, 0),
    },
    ...Array.from({ length: lights.count }, (_, k) => {
      const out = face + lights.out;
      return rodAt(name(`light-${k + 1}`), "ledPanel", front, (k - (lights.count - 1) / 2) * lights.every, out, {
        r: lights.r,
        from: under(out) - lights.h,
        to: under(out) + lights.h,
      });
    }),
  ];
}

/**
 * The petrol station's pay machine: its front with the one operating panel
 * faces +x, towards the car wash, its name is on both sides.
 *
 * @param start - the start of its parts' names
 * @param at - its middle
 * @param base - the ground there
 * @returns its parts
 */
export function payMachine(start: string, at: Spot, base: number): BoxPart[] {
  const name = (part: string): string => `${start}-${part}`;
  const { body, letters, column, panel, alarm } = PAY;
  const front: Front = { at, base, way: 0 };
  const face = body.d / 2;
  const side = body.w / 2;
  const knob = face + alarm.out + alarm.button.out / 2;
  return [
    solidAt(name("body"), "stainless", front, {
      across: round(0, body.w),
      up: { from: 0, to: body.h },
      out: round(0, body.d),
    }),
    printAt(
      name("panel"),
      front,
      round(0, panel.w),
      { from: panel.up, to: panel.up + panel.h },
      face + PRINT,
      clipOf(PUMP_SHEET.panel),
    ),
    solidAt(name("alarm"), "tagRed", front, {
      across: round(0, alarm.w),
      up: alarm.up,
      out: { from: face, to: face + alarm.out },
    }),
    {
      kind: "cylinder",
      name: name("alarm-button"),
      material: "black",
      axis: "x",
      radius: alarm.button.r,
      length: alarm.button.out,
      position: pointAt(front, 0, (alarm.up.from + alarm.up.to) / 2, knob),
    },
    ...payLight(name, front),
    ...[-1, 1].flatMap((way, k): BoxPart[] => [
      solidAt(name(`column-${k + 1}`), "sumupWhite", front, {
        across: round(way * (side + column.t / 2), column.t),
        up: { from: 0, to: column.h - PAY.arm.t },
        out: { from: column.from, to: column.to },
      }),
      // (away from the front: on the one side that is to the left, on the other to the right)
      printAt(
        name(`letters-${k + 1}`),
        { at, base, way },
        round(-way * letters.back, letters.w),
        { from: letters.up, to: letters.up + letters.h },
        side + PRINT,
        clipOf(PUMP_SHEET.letters),
      ),
    ]),
  ];
}
