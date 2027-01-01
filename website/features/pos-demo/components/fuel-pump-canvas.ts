/**
 * Everything printed on the petrol station's pumps and its pay machine, side
 * by side on one picture (see `PUMP_SHEET`), drawn after a photo of such ones:
 * the fuels' labels, the shields on the nozzles, the display, the pay
 * machine's letters and its operating panel.
 *
 * @module
 */
import type * as THREE from "three";
import { PUMP_FUELS, PUMP_SHEET, type PumpCell } from "../lib/festival-fuel-pumps";
import { disc, painted } from "./painted-texture";

/** The white labels: the fuel's name read from the bottom up, a green dot beside it. */
const LABEL = {
  ground: "#eceff0",
  ink: "#1c1e20",
  font: "bold 62px Arial, sans-serif",
  x: 56,
  foot: 22,
  room: 400,
  dot: { x: 92, y: 200, r: 16, color: "#1f9a4a" },
  // (the small print at its top)
  lines: { count: 3, x: 16, y: 16, w: 60, h: 3, every: 9, color: "#9aa0a4" },
};

/** The shields: blue fading to light, the fuel's name in the field at the foot (black for Diesel, red otherwise). */
const SHIELD = {
  outline: "M66 6 L168 6 L186 100 A90 90 0 0 1 6 128 Z",
  from: "#1b8fd0",
  to: "#d4ecf8",
  field: { y: 140, petrol: "#c8202a", diesel: "#17181a" },
  lines: { count: 5, x: 64, y: 30, w: 92, h: 5, every: 15, color: "#e8f5fc" },
  dot: { x: 46, y: 116, r: 13, color: "#d8262e" },
  ink: "#ffffff",
  font: "bold 27px Arial, sans-serif",
  text: { x: 96, y: 161, line: 25, room: 116 },
  edge: { color: "#101113", w: 8 },
};

/** The display's dark glass: each row its word, the digits on their pale field and the unit. */
const DISPLAY = {
  ground: "#141518",
  sheen: { path: "M330 288 L560 70 L560 288Z", color: "#24262b" },
  rows: [
    { word: "Betrag", digits: "000.00", unit: "EUR" },
    { word: "Abgabe", digits: "000.00", unit: "Liter" },
    { word: "Preis/l", digits: "0.000", unit: "EUR" },
  ],
  y: 62,
  every: 82,
  word: { x: 30, font: "bold 30px Arial, sans-serif", color: "#e6e8ea" },
  field: { x: 170, w: 210, h: 56, color: "#a9ad72" },
  digits: { x: 368, font: "bold 48px Courier New, monospace", color: "#23251a" },
  unit: { x: 400 },
};

/** The pay machine's name, letter under letter. */
const LETTERS = { ground: "#d9dcdd", ink: "#b81f2a", word: "TANKAUTOMAT", font: "bold 84px Arial, sans-serif" };

/** The operating panel: the screen, the keys, the slots for cards and notes, the flap for the receipt. */
const PANEL = {
  ground: "#b9bec1",
  edge: { color: "#7d8386", w: 6 },
  screen: {
    x: 24,
    y: 24,
    w: 192,
    h: 120,
    color: "#12355e",
    ink: "#dfeaf6",
    font: "bold 24px Arial, sans-serif",
    lines: ["Bitte Säule", "wählen"],
    line: 32,
  },
  keys: { x: 30, y: 168, across: 3, every: 36, s: 28, color: "#e9ebec", ink: "#1c1e20" },
  names: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"],
  keyFont: "bold 17px Arial, sans-serif",
  slots: [
    { text: "Karte", x: 152, y: 176, w: 64, h: 12 },
    { text: "Geldscheine", x: 152, y: 250, w: 64, h: 18 },
  ],
  slotColor: "#17181a",
  slotFont: "14px Arial, sans-serif",
  slotInk: "#1c1e20",
  under: 16,
  flap: { text: "Quittung", x: 50, y: 350, w: 140, h: 96, color: "#3a3e42", ink: "#e9ebec" },
};

/** What filters the prints when they are seen at a slant. */
const ANISOTROPY = 8;

/** The full turn's quarter: the labels are read from the bottom up. */
const QUARTER = Math.PI / 2;

/**
 * Draws in a cell of the picture, from its upper left corner.
 *
 * @param context - the canvas to draw on
 * @param cell - the cell
 * @param k - how many cells of its size further right
 * @param draw - draws in it
 */
function inCell(context: CanvasRenderingContext2D, cell: PumpCell, k: number, draw: () => void): void {
  context.save();
  context.translate(cell.x + k * cell.w, cell.y);
  context.textBaseline = "middle";
  draw();
  context.restore();
}

/**
 * Small print, as lines only.
 *
 * @param context - the canvas to draw on
 * @param lines - how many, where the first one is, how far apart, their color
 */
function drawLines(
  context: CanvasRenderingContext2D,
  lines: PumpCell & { count: number; every: number; color: string },
): void {
  context.fillStyle = lines.color;
  for (let k = 0; k < lines.count; k++) context.fillRect(lines.x, lines.y + k * lines.every, lines.w, lines.h);
}

/**
 * A fuel's label.
 *
 * @param context - the canvas to draw on, in its cell
 * @param fuel - the fuel's name
 */
function drawLabel(context: CanvasRenderingContext2D, fuel: string): void {
  const { w, h } = PUMP_SHEET.label;
  context.fillStyle = LABEL.ground;
  context.fillRect(0, 0, w, h);
  drawLines(context, LABEL.lines);
  disc(context, LABEL.dot.color, LABEL.dot.x, LABEL.dot.y, LABEL.dot.r);
  context.translate(LABEL.x, h - LABEL.foot);
  context.rotate(-QUARTER);
  context.fillStyle = LABEL.ink;
  context.font = LABEL.font;
  context.fillText(fuel, 0, 0, LABEL.room);
}

/**
 * The shield on a fuel's nozzle; round it the picture stays clear.
 *
 * @param context - the canvas to draw on, in its cell
 * @param fuel - the fuel's name
 */
function drawShield(context: CanvasRenderingContext2D, fuel: string): void {
  const { w, h } = PUMP_SHEET.shield;
  const { field, text, edge, dot } = SHIELD;
  const outline = new Path2D(SHIELD.outline);
  context.save();
  context.clip(outline);
  const fade = context.createLinearGradient(0, 0, 0, field.y);
  fade.addColorStop(0, SHIELD.from);
  fade.addColorStop(1, SHIELD.to);
  context.fillStyle = fade;
  context.fillRect(0, 0, w, h);
  drawLines(context, SHIELD.lines);
  disc(context, dot.color, dot.x, dot.y, dot.r);
  context.fillStyle = fuel === "Diesel" ? field.diesel : field.petrol;
  context.fillRect(0, field.y, w, h - field.y);
  context.restore();
  context.strokeStyle = edge.color;
  context.lineWidth = edge.w;
  context.stroke(outline);
  context.fillStyle = SHIELD.ink;
  context.font = SHIELD.font;
  context.textAlign = "center";
  fuel.split(" ").forEach((word, k) => context.fillText(word, text.x, text.y + k * text.line, text.room));
}

/**
 * The display's glass.
 *
 * @param context - the canvas to draw on, in its cell
 */
function drawDisplay(context: CanvasRenderingContext2D): void {
  const { ground, sheen, rows, y, every, word, field, digits, unit } = DISPLAY;
  context.fillStyle = ground;
  context.fillRect(0, 0, PUMP_SHEET.display.w, PUMP_SHEET.display.h);
  context.fillStyle = sheen.color;
  context.fill(new Path2D(sheen.path));
  rows.forEach((row, k) => {
    const middle = y + k * every;
    context.fillStyle = field.color;
    context.fillRect(field.x, middle - field.h / 2, field.w, field.h);
    context.fillStyle = word.color;
    context.font = word.font;
    context.textAlign = "left";
    context.fillText(row.word, word.x, middle);
    context.fillText(row.unit, unit.x, middle);
    context.fillStyle = digits.color;
    context.font = digits.font;
    context.textAlign = "right";
    context.fillText(row.digits, digits.x, middle);
  });
}

/**
 * The pay machine's letters.
 *
 * @param context - the canvas to draw on, in their cell
 */
function drawLetters(context: CanvasRenderingContext2D): void {
  const { w, h } = PUMP_SHEET.letters;
  const every = h / LETTERS.word.length;
  context.fillStyle = LETTERS.ground;
  context.fillRect(0, 0, w, h);
  context.fillStyle = LETTERS.ink;
  context.font = LETTERS.font;
  context.textAlign = "center";
  [...LETTERS.word].forEach((letter, k) => context.fillText(letter, w / 2, every * (k + 1 / 2)));
}

/**
 * The pay machine's operating panel.
 *
 * @param context - the canvas to draw on, in its cell
 */
function drawPanel(context: CanvasRenderingContext2D): void {
  const { w, h } = PUMP_SHEET.panel;
  const { edge, screen, keys, names, slots, flap } = PANEL;
  context.fillStyle = PANEL.ground;
  context.fillRect(0, 0, w, h);
  context.strokeStyle = edge.color;
  context.lineWidth = edge.w;
  context.strokeRect(edge.w / 2, edge.w / 2, w - edge.w, h - edge.w);
  context.textAlign = "center";
  context.fillStyle = screen.color;
  context.fillRect(screen.x, screen.y, screen.w, screen.h);
  context.fillStyle = screen.ink;
  context.font = screen.font;
  screen.lines.forEach((text, k) =>
    context.fillText(
      text,
      screen.x + screen.w / 2,
      screen.y + screen.h / 2 + (k - (screen.lines.length - 1) / 2) * screen.line,
    ),
  );
  context.font = PANEL.keyFont;
  names.forEach((key, k) => {
    const x = keys.x + (k % keys.across) * keys.every;
    const y = keys.y + Math.floor(k / keys.across) * keys.every;
    context.fillStyle = keys.color;
    context.fillRect(x, y, keys.s, keys.s);
    context.fillStyle = keys.ink;
    context.fillText(key, x + keys.s / 2, y + keys.s / 2, keys.s);
  });
  context.font = PANEL.slotFont;
  slots.forEach((slot) => {
    context.fillStyle = PANEL.slotColor;
    context.fillRect(slot.x, slot.y, slot.w, slot.h);
    context.fillStyle = PANEL.slotInk;
    context.fillText(slot.text, slot.x + slot.w / 2, slot.y + slot.h + PANEL.under, slot.w);
  });
  context.fillStyle = flap.color;
  context.fillRect(flap.x, flap.y, flap.w, flap.h);
  context.fillStyle = flap.ink;
  context.fillText(flap.text, flap.x + flap.w / 2, flap.y + flap.h / 2, flap.w);
}

/**
 * Draws the picture with all the prints.
 *
 * @returns its texture, clear round the shields (to be disposed of by the caller)
 */
export function createPumpPrints(): THREE.CanvasTexture {
  const { width, height, label, shield, display, panel, letters } = PUMP_SHEET;
  const texture = painted(width, height, (context) => {
    PUMP_FUELS.forEach((fuel, k) => {
      inCell(context, label, k, () => drawLabel(context, fuel));
      inCell(context, shield, k, () => drawShield(context, fuel));
    });
    inCell(context, display, 0, () => drawDisplay(context));
    inCell(context, panel, 0, () => drawPanel(context));
    inCell(context, letters, 0, () => drawLetters(context));
  });
  texture.anisotropy = ANISOTROPY;
  return texture;
}
