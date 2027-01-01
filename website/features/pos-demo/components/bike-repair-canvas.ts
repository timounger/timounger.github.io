/**
 * The signs on the bicycle repair station before the festival tent, drawn
 * after its photo: the board with a plain white field, what it is and three
 * small pictures (no logos), the plates on the pump, the table and the warning
 * on the side.
 *
 * @module
 */
import type * as THREE from "three";
import { REPAIR_SIGNS } from "../lib/festival-bike-repair";
import { disc, painted } from "./painted-texture";

/** The signs' colors; the station's green is the material's. */
export const REPAIR_GREEN = "#43a01f";
const COLORS = {
  white: "#f6f6f2",
  black: "#17181a",
  grey: "#8b8f90",
  light: "#d9f0cc",
  red: "#cf3327",
};

/** Lettering on the signs: what it says, where its middle is, how big. */
interface Line {
  /** The words. */
  text: string;
  /** Its middle across. */
  x: number;
  /** Its middle down. */
  y: number;
  /** Its size. */
  size: number;
  /** Its color. */
  color: string;
  /** How much room it has across. */
  room: number;
}

/** The board on top (pixels). */
const BOARD = {
  sheet: { x: 58, y: 40, w: 490, h: 200 },
  lines: [
    { text: "FAHRRAD · REPARATURSTATION", x: 303, y: 280, size: 30, color: COLORS.white, room: 470 },
  ] satisfies Line[],
  tiles: [
    { x: 40, y: 330, w: 140, h: 190, look: COLORS.white },
    { x: 205, y: 305, w: 190, h: 240, look: COLORS.black },
    { x: 420, y: 330, w: 155, h: 190, look: COLORS.white },
  ],
  bike: { x: 300, y: 410, s: 150 },
  code: { x: 442, y: 348, cells: 11, s: 10, step: 3, every: 5 },
  hand: "M70 400 L110 372 L150 388 L138 420 L112 428 L112 488 L82 488 L84 432Z",
  screws: [
    { x: 56, y: 580, r: 9 },
    { x: 560, y: 580, r: 9 },
  ],
};

/** The plates on the pump (pixels, from their left edge): three black ones, `s` high, and the white one below. */
const PUMP = { s: 176, gap: 6, notice: { y: 556, h: 156, lines: 6, in: 20, long: 128, short: 84, t: 6 } };

/** The printing on the side (pixels, from its left edge): a table in three columns, and the warning below. */
const SIDE = {
  table: { y: 0, rows: 20, every: 15, columns: [{ x: 6 }, { x: 76 }, { x: 136 }], w: 50, h: 6 },
  warning: {
    y: 380,
    h: 110,
    triangle: "M14 92 L40 38 L66 92Z",
    lines: [{ y: 30 }, { y: 52 }, { y: 74 }],
    room: 78,
    t: 8,
  },
  stroke: { y: 600, h: 12 },
};

/** A wheelchair, a pram and a bicycle are drawn in a square of a hundred units. */
const SYMBOLS = {
  bike: {
    wheels: [
      { x: 24, y: 64, r: 18 },
      { x: 76, y: 64, r: 18 },
    ],
    frame: "M24 64 L40 36 L68 36 L50 64 L24 64 M50 64 L36 28 M28 28 L44 28 M76 64 L64 26 L74 24",
    fill: "",
  },
  pram: {
    wheels: [
      { x: 38, y: 80, r: 7 },
      { x: 66, y: 80, r: 7 },
    ],
    frame: "M80 42 L90 30",
    fill: "M50 42 L50 14 A30 30 0 0 0 22 44 C22 62 36 70 52 70 C70 70 80 60 82 42Z",
  },
  wheelchair: {
    wheels: [{ x: 46, y: 66, r: 22 }],
    frame: "M44 28 L46 56 L66 56 L74 82 L84 80 M45 40 L62 40",
    fill: "M44 10 A8 8 0 1 1 43.9 10Z",
  },
};

/**
 * Draws a symbol in white lines.
 *
 * @param context - the canvas to draw on
 * @param symbol - the symbol
 * @param at - its middle and size
 * @param at.x - its middle across
 * @param at.y - its middle down
 * @param at.s - how big it is
 */
function drawSymbol(
  context: CanvasRenderingContext2D,
  symbol: (typeof SYMBOLS)[keyof typeof SYMBOLS],
  { x, y, s }: { x: number; y: number; s: number },
): void {
  const units = 100;
  context.save();
  context.translate(x - s / 2, y - s / 2);
  context.scale(s / units, s / units);
  context.strokeStyle = COLORS.white;
  context.fillStyle = COLORS.white;
  context.lineWidth = 5;
  context.lineJoin = "round";
  symbol.wheels.forEach((wheel) => {
    context.beginPath();
    context.arc(wheel.x, wheel.y, wheel.r, 0, 2 * Math.PI);
    context.stroke();
  });
  context.stroke(new Path2D(symbol.frame));
  context.fill(new Path2D(symbol.fill));
  context.restore();
}

/**
 * The board on top.
 *
 * @param context - the canvas to draw on
 */
function drawBoard(context: CanvasRenderingContext2D): void {
  const { sheet, lines, tiles, bike, code, hand, screws } = BOARD;
  context.fillStyle = COLORS.white;
  context.fillRect(sheet.x, sheet.y, sheet.w, sheet.h);
  tiles.forEach(({ x, y, w, h, look }) => {
    context.fillStyle = look;
    context.fillRect(x, y, w, h);
  });
  context.textAlign = "center";
  context.textBaseline = "middle";
  lines.forEach(({ text, x, y, size, color, room }) => {
    context.font = `bold ${size}px Arial, sans-serif`;
    context.fillStyle = color;
    context.fillText(text, x, y, room);
  });
  drawSymbol(context, SYMBOLS.bike, bike);
  context.fillStyle = COLORS.black;
  context.fill(new Path2D(hand));
  // (a code of squares that leads nowhere: always the same, made by a rule)
  Array.from({ length: code.cells * code.cells }, (_, i) => ({ i: i % code.cells, k: Math.floor(i / code.cells) }))
    .filter(({ i, k }) => (i * i + code.step * k + i * k) % code.every < 2)
    .forEach(({ i, k }) => context.fillRect(code.x + i * code.s, code.y + k * code.s, code.s, code.s));
  screws.forEach(({ x, y, r }) => disc(context, COLORS.grey, x, y, r));
}

/**
 * The plates on the pump.
 *
 * @param context - the canvas to draw on, its origin at their upper left corner
 * @param w - how wide they are
 */
function drawPump(context: CanvasRenderingContext2D, w: number): void {
  const { s, gap, notice } = PUMP;
  [SYMBOLS.bike, SYMBOLS.pram, SYMBOLS.wheelchair].forEach((symbol, i) => {
    const y = i * (s + gap);
    context.fillStyle = COLORS.black;
    context.fillRect(0, y, w, s);
    drawSymbol(context, symbol, { x: w / 2, y: y + s / 2, s: w });
  });
  context.fillStyle = COLORS.white;
  context.fillRect(0, notice.y, w, notice.h);
  context.fillStyle = COLORS.grey;
  const every = notice.h / (notice.lines + 1);
  Array.from({ length: notice.lines }, (_, i) =>
    context.fillRect(notice.in, notice.y + (i + 1) * every, i % 2 === 0 ? notice.long : notice.short, notice.t),
  );
}

/**
 * The printing on the side.
 *
 * @param context - the canvas to draw on, its origin at its upper left corner
 * @param w - how wide it is
 */
function drawSide(context: CanvasRenderingContext2D, w: number): void {
  const { table, warning, stroke } = SIDE;
  context.fillStyle = COLORS.light;
  Array.from({ length: table.rows }, (_, i) =>
    table.columns.forEach(({ x }) => context.fillRect(x, table.y + i * table.every, table.w, table.h)),
  );
  context.fillStyle = COLORS.black;
  context.fillRect(0, warning.y, w, warning.h);
  context.save();
  context.translate(0, warning.y);
  context.fillStyle = COLORS.red;
  context.fill(new Path2D(warning.triangle));
  context.restore();
  context.fillStyle = COLORS.white;
  warning.lines.forEach(({ y }) => context.fillRect(w / 2, warning.y + y, warning.room, warning.t));
  context.fillStyle = COLORS.red;
  context.fillRect(0, stroke.y, w, stroke.h);
}

/**
 * Draws all its signs side by side, as `REPAIR_SIGNS` places them.
 *
 * @returns the texture (to be disposed of by the caller)
 */
export function createRepairSigns(): THREE.CanvasTexture {
  const { size, pump, side } = REPAIR_SIGNS;
  const sharp = 8;
  const texture = painted(size.w, size.h, (context) => {
    context.fillStyle = REPAIR_GREEN;
    context.fillRect(0, 0, size.w, size.h);
    drawBoard(context);
    context.save();
    context.translate(pump.x, pump.y);
    drawPump(context, pump.w);
    context.translate(side.x - pump.x, side.y - pump.y);
    drawSide(context, side.w);
    context.restore();
  });
  texture.anisotropy = sharp;
  return texture;
}
