/**
 * What is printed on the charging station at the festival's car park, drawn
 * after its photo: the operator's name up its broad side with the small
 * stickers round the socket, the socket's plate, the stickers over the door.
 * Nothing round them: the column shows.
 *
 * @module
 */
import type * as THREE from "three";
import { CHARGER_SIGNS } from "../lib/festival-charging-station";
import { disc, painted } from "./painted-texture";

/** The colors. */
const COLORS = {
  green: "#0cff6e",
  leaf: "#7ec242",
  white: "#f2f3f1",
  ink: "#1b1d20",
  grey: "#8d9296",
  silver: "#d5d8da",
  display: "#9fc9c4",
  yellow: "#f2b820",
};

/**
 * The name, as it is read: its strokes, `t` thick, with round bends (in units
 * of its own, the letters 117 high), then how much bigger it is on the side
 * and where its beginning is there; it runs upwards.
 */
const NAME = {
  strokes: [
    "M0 11.5 H52.5 A47 47 0 0 1 52.5 105.5 H0",
    "M242 11.5 H180.5 A47 47 0 0 0 180.5 105.5 H242 M145 58.5 H242",
    "M373 11.5 H311.5 A47 47 0 0 0 311.5 105.5 H373 M276 58.5 H373",
    "M503 11.5 H442.5 A47 47 0 0 0 395.5 58.5 V117",
  ],
  t: 23,
  scale: 2.2,
  at: { x: 138, y: 1722 },
};

/** The small things on the side (pixels): the lock, the code, the label with the "C", the green sticker below the socket. */
const SIDE = {
  lock: { x: 205, y: 90, r: 15, hole: 6 },
  code: { x: 352, y: 232, w: 66, h: 110, foot: 24, cells: 9, s: 6, in: 6, step: 3, every: 5 },
  label: { x: 236, y: 420, w: 62, h: 110, mark: { x: 267, y: 482, r: 22 } },
  eco: { x: 330, y: 655, w: 104, h: 48, r: 24, text: { x: 354, y: 679 } },
};

/** The socket's plate (pixels, from its upper left corner): the display, the maker's line, two symbols, the socket. */
const PLATE = {
  display: { x: 32, y: 22, w: 86, h: 58, r: 5, lines: [{ y: 36 }, { y: 50 }, { y: 64 }] },
  maker: { x: 38, y: 92, w: 74, h: 7 },
  symbols: [
    { x: 46, y: 124 },
    { x: 104, y: 124 },
  ],
  s: 15,
  socket: { x: 75, y: 190, rings: [{ r: 54 }, { r: 43 }, { r: 36 }] },
  pins: [
    { x: 60, y: 178 },
    { x: 90, y: 178 },
    { x: 53, y: 194 },
    { x: 75, y: 192 },
    { x: 97, y: 194 },
    { x: 64, y: 210 },
    { x: 86, y: 210 },
  ],
  pin: 5,
};

/** The stickers over the door (pixels, from their upper left corner): a white one with a code, a yellow warning. */
const DOOR = {
  white: { x: 20, y: 10, w: 50, h: 70, cells: 6, s: 6, in: 7, step: 2, every: 4 },
  warning: { x: 110, y: 10, w: 54, h: 54, sign: "M137 18 L157 54 H117Z" },
};

/** Squares as in a printed code, that leads nowhere: how many, how big, how far in, and the rule they are made by. */
interface Code {
  /** The left edge. */
  x: number;
  /** The upper edge. */
  y: number;
  /** How many squares side by side. */
  cells: number;
  /** How big each is. */
  s: number;
  /** How far in they begin. */
  in: number;
  /** The rule's factor. */
  step: number;
  /** The rule's divisor. */
  every: number;
}

/**
 * Draws such squares.
 *
 * @param context - the canvas to draw on
 * @param code - the squares
 */
function drawCode(context: CanvasRenderingContext2D, code: Code): void {
  const { x, y, cells, s, step, every } = code;
  context.fillStyle = COLORS.ink;
  Array.from({ length: cells * cells }, (_, i) => ({ i: i % cells, k: Math.floor(i / cells) }))
    .filter(({ i, k }) => (i * i + step * k + i * k) % every < 2)
    .forEach(({ i, k }) => context.fillRect(x + code.in + i * s, y + code.in + k * s, s, s));
}

/**
 * Draws the six-sided mark with the "C" in it, that stands for the plug.
 *
 * @param context - the canvas to draw on
 * @param at - its middle and size
 * @param at.x - its middle across
 * @param at.y - its middle down
 * @param at.r - how big it is
 */
function drawPlugMark(context: CanvasRenderingContext2D, { x, y, r }: { x: number; y: number; r: number }): void {
  const sides = 6;
  context.beginPath();
  Array.from({ length: sides }, (_, i) => (2 * Math.PI * (i + 1 / 2)) / sides).forEach((angle) =>
    context.lineTo(x + r * Math.cos(angle), y + r * Math.sin(angle)),
  );
  context.closePath();
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 3;
  context.stroke();
  context.fillStyle = COLORS.ink;
  context.font = `bold ${r}px Arial, sans-serif`;
  context.fillText("C", x, y + 1);
}

/**
 * A broad side.
 *
 * @param context - the canvas to draw on, its origin at the side's upper left corner
 */
function drawSide(context: CanvasRenderingContext2D): void {
  const { lock, code, label, eco } = SIDE;
  context.save();
  context.translate(NAME.at.x, NAME.at.y);
  context.rotate(-Math.PI / 2);
  context.scale(NAME.scale, NAME.scale);
  context.strokeStyle = COLORS.green;
  context.lineWidth = NAME.t;
  NAME.strokes.forEach((stroke) => context.stroke(new Path2D(stroke)));
  context.restore();
  disc(context, COLORS.silver, lock.x, lock.y, lock.r);
  disc(context, COLORS.ink, lock.x, lock.y, lock.hole);
  context.fillStyle = COLORS.white;
  context.fillRect(code.x, code.y, code.w, code.h);
  context.fillStyle = COLORS.leaf;
  context.fillRect(code.x, code.y + code.h - code.foot, code.w, code.foot);
  drawCode(context, code);
  context.fillStyle = COLORS.white;
  context.fillRect(label.x, label.y, label.w, label.h);
  drawPlugMark(context, label.mark);
  context.fillStyle = COLORS.silver;
  context.beginPath();
  context.roundRect(eco.x, eco.y, eco.w, eco.h, eco.r);
  context.fill();
  disc(context, COLORS.leaf, eco.text.x, eco.text.y, eco.r);
  context.fillStyle = COLORS.white;
  context.font = "bold 40px Arial, sans-serif";
  context.fillText("e", eco.text.x, eco.text.y - 2);
}

/**
 * The socket's plate.
 *
 * @param context - the canvas to draw on, its origin at the plate's upper left corner
 */
function drawPlate(context: CanvasRenderingContext2D): void {
  const { display, maker, symbols, s, socket, pins, pin } = PLATE;
  context.fillStyle = COLORS.grey;
  context.beginPath();
  context.roundRect(display.x, display.y, display.w, display.h, display.r);
  context.fill();
  const edge = 4;
  context.fillStyle = COLORS.display;
  context.fillRect(display.x + edge, display.y + edge, display.w - 2 * edge, display.h - 2 * edge);
  context.fillStyle = COLORS.ink;
  display.lines.forEach(({ y }, i) =>
    context.fillRect(display.x + 2 * edge, y, (display.w - 2 * edge) / (i + 1) - edge, edge),
  );
  context.fillRect(maker.x, maker.y, maker.w, maker.h);
  // the card held before it, the plug's mark
  const [card, mark] = symbols;
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 3;
  context.strokeRect(card.x - s, card.y - s / 2, 2 * s, s);
  drawPlugMark(context, { ...mark, r: s });
  socket.rings.forEach(({ r }, i) => disc(context, [COLORS.grey, COLORS.white, COLORS.ink][i], socket.x, socket.y, r));
  pins.forEach(({ x, y }) => disc(context, COLORS.grey, x, y, pin));
}

/**
 * The stickers over the door.
 *
 * @param context - the canvas to draw on, its origin at their upper left corner
 */
function drawDoor(context: CanvasRenderingContext2D): void {
  const { white, warning } = DOOR;
  context.fillStyle = COLORS.white;
  context.fillRect(white.x, white.y, white.w, white.h);
  drawCode(context, white);
  context.fillStyle = COLORS.yellow;
  context.fillRect(warning.x, warning.y, warning.w, warning.h);
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 4;
  context.stroke(new Path2D(warning.sign));
}

/**
 * Draws all its signs side by side, as `CHARGER_SIGNS` places them.
 *
 * @returns the texture, clear where nothing is printed (to be disposed of by the caller)
 */
export function createChargerSigns(): THREE.CanvasTexture {
  const { size, side, socket, door } = CHARGER_SIGNS;
  const sharp = 8;
  const texture = painted(size.w, size.h, (context) => {
    context.textAlign = "center";
    context.textBaseline = "middle";
    [
      { at: side, draw: drawSide },
      { at: socket, draw: drawPlate },
      { at: door, draw: drawDoor },
    ].forEach(({ at, draw }) => {
      context.save();
      context.translate(at.x, at.y);
      draw(context);
      context.restore();
    });
  });
  texture.anisotropy = sharp;
  return texture;
}
