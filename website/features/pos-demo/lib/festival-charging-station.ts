/**
 * The charging station for electric cars at the car park, before the bay with
 * the red car, drawn after its photo: a black column with the operator's name
 * up both its broad sides, a silver frame over its top and down one edge, on
 * each broad side a silver socket with its display, in the narrow side a door
 * with the holder for a plug. In centimeters.
 *
 * @module
 */
import type { BoxPart } from "./box-model";
import { homeRiseAt } from "./festival-home-ground";
import { block, FESTIVAL_GROUNDS_SPOTS, type TurnedParts } from "./festival-scene";
import { picture, sheetClip } from "./festival-shapes";

/** What the picture of its signs is made of: where on it (pixels) each of them is; a centimeter is `scale` of them. */
export const CHARGER_SIGNS = {
  size: { w: 720, h: 1860 },
  scale: 10,
  /** A broad side: the name, the small stickers round the socket, the lock. */
  side: { x: 0, y: 0, w: 480, h: 1860 },
  /** The socket's plate: the display, the symbols, the round socket. */
  socket: { x: 500, y: 0, w: 150, h: 260 },
  /** The two stickers over the door. */
  door: { x: 500, y: 300, w: 200, h: 90 },
};

/**
 * The column (cm), its broad sides towards the car park and away from it:
 * `w` broad, `d` deep, `h` high; the `frame` round it; the `socket`'s plate so
 * far from the broad side's left edge and `up` (its middles), `half` its
 * outline from the top's middle down; the `door` in the narrow side and the
 * `holder` on it.
 */
const COLUMN = {
  w: 52,
  d: 36,
  h: 190,
  frame: { t: 4, r: 9, proud: 1, steps: 6 },
  socket: {
    x: 38.5,
    up: 136.5,
    t: 2.5,
    half: [
      { z: 5.4, y: 13 },
      { z: 6.8, y: 12.2 },
      { z: 7.3, y: 10.5 },
      { z: 6.5, y: 0 },
      { z: 7.2, y: -3.5 },
      { z: 7.3, y: -6 },
      { z: 6.3, y: -9.6 },
      { z: 4, y: -12 },
      { z: 1.4, y: -13 },
    ],
  },
  door: { in: 2, from: 4, to: 170, t: 0.8, stickers: 175 },
  holder: { x: 9, up: 128, w: 7, h: 20, t: 4, hook: { w: 5, h: 8, t: 4 } },
  off: 0.15,
};

/** Where its middle stands. */
const AT = { x: 4212, z: 370 };

const name = (part: string): string => `outside-charging-station-${part}`;

/**
 * The rounded corner where the top goes over into the edge.
 *
 * @param r - how round it is
 * @param edge - how far its two sides are out: along (z) and up (y)
 * @param edge.z - along
 * @param edge.y - up
 * @returns its points, from the top to the edge
 */
function corner(r: number, edge: { z: number; y: number }): { z: number; y: number }[] {
  const { steps } = COLUMN.frame;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i / steps) * (Math.PI / 2);
    return { z: edge.z - r + r * Math.sin(angle), y: edge.y - r + r * Math.cos(angle) };
  });
}

/**
 * The column and its silver frame.
 *
 * @returns their parts
 */
function column(): BoxPart[] {
  const { w, d, h, frame } = COLUMN;
  const half = w / 2;
  const inner = { z: half - frame.t, y: h - frame.t };
  const bend = corner(frame.r - frame.t, inner);
  const position = { x: 0, y: 0, z: 0 };
  return [
    {
      kind: "profile",
      name: name("body"),
      material: "charcoal",
      thickness: d - 2 * frame.proud,
      outline: [{ z: -half, y: 0 }, { z: -half, y: inner.y }, ...bend, { z: inner.z, y: 0 }],
      position,
    },
    {
      kind: "profile",
      name: name("frame"),
      material: "stainless",
      thickness: d,
      outline: [
        { z: -half, y: inner.y },
        { z: -half, y: h },
        ...corner(frame.r, { z: half, y: h }),
        { z: half, y: 0 },
        { z: inner.z, y: 0 },
        ...[...bend].reverse(),
      ],
      position,
    },
  ];
}

/**
 * What is on one of its broad sides: the printing and the socket.
 *
 * @param way - which one: -1 towards the car park, 1 away from it
 * @returns its parts
 */
function broadSide(way: -1 | 1): BoxPart[] {
  const { w, d, h, frame, socket, off } = COLUMN;
  const { size, scale, side, socket: plate } = CHARGER_SIGNS;
  const face = d / 2 - frame.proud;
  // (so far from its left edge as one stands before it)
  const left = way < 0 ? -w / 2 : w / 2 - frame.t;
  const along = (x: number): number => left - way * x;
  const shown = (part: string, from: number, to: number, out: number, up: number, high: number, clip: typeof side) =>
    picture(
      name(`${part}-${way < 0 ? 1 : 2}`),
      "chargerSigns",
      [
        { x: way * out, z: along(from) },
        { x: way * out, z: along(to) },
      ],
      up,
      high,
      sheetClip(size, clip),
    );
  const [pw, ph] = [plate.w / scale, plate.h / scale];
  return [
    shown("side", 0, side.w / scale, face + off, h - frame.t - side.h / scale, side.h / scale, side),
    {
      kind: "profile",
      name: name(`socket-${way < 0 ? 1 : 2}`),
      material: "stainless",
      thickness: socket.t,
      outline: [...socket.half, ...[...socket.half].reverse().map(({ z, y }) => ({ z: -z, y }))],
      position: { x: way * (face + socket.t / 2), y: socket.up, z: along(socket.x) },
    },
    shown("plate", socket.x - pw / 2, socket.x + pw / 2, face + socket.t + off, socket.up - ph / 2, ph, plate),
  ];
}

/**
 * The narrow side: its door, the stickers over it, the holder for a plug.
 *
 * @returns its parts
 */
function door(): BoxPart[] {
  const { w, d, frame, door: leaf, holder, off } = COLUMN;
  const { size, scale, door: stickers } = CHARGER_SIGNS;
  const face = -w / 2;
  const { hook } = holder;
  const [sw, sh] = [stickers.w / scale, stickers.h / scale];
  return [
    block(
      name("door"),
      "black",
      { x: 0, y: (leaf.from + leaf.to) / 2, z: face - leaf.t / 2 },
      { w: d - 2 * (frame.proud + leaf.in), h: leaf.to - leaf.from, d: leaf.t },
    ),
    picture(
      name("stickers"),
      "chargerSigns",
      // (towards -z: its left end is the one further across)
      [
        { x: sw / 2, z: face - off },
        { x: -sw / 2, z: face - off },
      ],
      leaf.stickers,
      sh,
      sheetClip(size, stickers),
    ),
    block(
      name("holder"),
      "rubber",
      { x: -holder.x, y: holder.up, z: face - leaf.t - holder.t / 2 },
      { w: holder.w, h: holder.h, d: holder.t },
    ),
    block(
      name("holder-hook"),
      "rubber",
      { x: -holder.x, y: holder.up - holder.h / 2 + hook.h / 2, z: face - leaf.t - holder.t - hook.t / 2 },
      { w: hook.w, h: hook.h, d: hook.t },
    ),
  ];
}

/** The charging station where it stands, on the green strip before the bays. */
export const FESTIVAL_CHARGING_STATION: TurnedParts = {
  parts: [...column(), ...broadSide(-1), ...broadSide(1), ...door()],
  at: { ...AT, y: FESTIVAL_GROUNDS_SPOTS.ground + homeRiseAt(AT.x, AT.z, FESTIVAL_GROUNDS_SPOTS.bank), turn: 0 },
};
