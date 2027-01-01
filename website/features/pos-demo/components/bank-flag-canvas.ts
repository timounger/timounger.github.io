/**
 * The print of the flag before the bank, drawn after a photo of it: blue with
 * the bank's name from the bottom up, an orange stripe along its free side and
 * a white foot with the emblem of the Volksbanken and their slogan.
 *
 * @module
 */
import type * as THREE from "three";
import { BANK_FLAG_SIZE } from "../lib/festival-bank-flag";
import { painted } from "./painted-texture";
import { drawLogo, type TracedLogo } from "./traced-logo";

/** The colors of the Volksbanken. */
const COLORS = { blue: "#0a438a", orange: "#e05f0c", white: "#ffffff" };

/** The emblem of the Volksbanken, its outlines as in the vector file of it on Wikimedia Commons. */
const EMBLEM: TracedLogo = {
  width: 608.28,
  height: 417.75,
  layers: [
    {
      color: COLORS.orange,
      path: "m370.406 328.312c-6.002 31.508-11.089 58.263-13.062 68.656l233.469 0 0-68.656-220.406 0zm-357.812.625 0 68.656 231.812 0-15.469-68.656-216.344 0z",
    },
    {
      color: COLORS.blue,
      path: "m126.49 171.516-16.872-71.024 143.955 0 46.62 203.878 1.99 0 29.37-130.602c14.8-59.299 20.391-73.276 103.797-73.276l59.989 0c0 0-12.12 54.661-27.199 113.977-5.739 22.628-55.829 19.947-53.329-1.184.263-2.204 2.631-18.105 4.506-29.419 2.73-16.28-16.264-18.319-19.684-2.204-2.434 11.544-13.435 68.837-23.713 122.709l214.896 0 0-292.744-578.236 0 0 292.744 209.848 0-29.896-132.756-66.041-.099z",
    },
  ],
};

/** So many canvas pixels for each centimeter of the cloth. */
const SCALE = 5;

/** The print's measures (cm, from the upper corner at the pole). */
const PRINT = {
  // (the blue reaches so far, then a thin white line, then the orange)
  blue: 91,
  line: 3,
  foot: 48,
  emblem: { x: 6, y: 264, w: 34 },
  // (the name's middle; it is read from the bottom up)
  name: { text: "Volksbank Plochingen", x: 48, y: 130, font: "bold 21px Arial, sans-serif", room: 222 },
  slogan: {
    lines: [
      { text: "Wir machen", y: 271 },
      { text: "den Weg frei.", y: 282 },
    ],
    x: 79,
    font: "italic 10px Arial, sans-serif",
    room: 68,
  },
};

/** What filters the print when it is seen at a slant. */
const ANISOTROPY = 8;

/**
 * Draws the print.
 *
 * @param context - the canvas to draw on
 */
function drawPrint(context: CanvasRenderingContext2D): void {
  const { w, h } = BANK_FLAG_SIZE;
  const { blue, line, foot, emblem, name, slogan } = PRINT;
  context.scale(SCALE, SCALE);
  context.fillStyle = COLORS.white;
  context.fillRect(0, 0, w, h);
  context.fillStyle = COLORS.blue;
  context.fillRect(0, 0, blue, h - foot);
  context.fillStyle = COLORS.orange;
  context.fillRect(blue + line, 0, w - blue - line, h - foot);
  drawLogo(context, { logo: EMBLEM, ...emblem });
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = COLORS.blue;
  context.font = slogan.font;
  slogan.lines.forEach(({ text, y }) => context.fillText(text, slogan.x, y, slogan.room));
  context.translate(name.x, name.y);
  context.rotate(-Math.PI / 2);
  context.fillStyle = COLORS.white;
  context.font = name.font;
  context.fillText(name.text, 0, 0, name.room);
}

/**
 * Draws the flag's print.
 *
 * @returns its texture (to be disposed of by the caller)
 */
export function createBankFlagPrint(): THREE.CanvasTexture {
  const texture = painted(BANK_FLAG_SIZE.w * SCALE, BANK_FLAG_SIZE.h * SCALE, drawPrint);
  texture.anisotropy = ANISOTROPY;
  return texture;
}
