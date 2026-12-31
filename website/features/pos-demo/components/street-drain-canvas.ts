/**
 * Draws a street drain seen from above, after a photo of one: a rusty cast
 * iron frame with its lettering, six bars across it towards the kerb, two
 * webs under them, and the dark shaft between.
 *
 * @module
 */
import { STREET_DRAIN } from "../lib/festival-details";
import { seededRandom } from "./wood-grain-canvas";

/** The canvas's pixels per centimeter. */
const SCALE = 14;

/** Lettering cast on the frame (cm): its middle; it reads up the frame. */
interface Lettering {
  /** What is written. */
  text: string;
  /** Its middle along the kerb. */
  x: number;
  /** Its middle away from the kerb. */
  y: number;
}

/**
 * The drain (cm, from its left end and from the kerb), as measured in the
 * photo: the `grooves` between its frame and its grate; the `openings` between
 * the webs, from `left` to `right`, `corner` round; the `bars` (their middles,
 * from their upper to their lower end), with the light on one side and their
 * shadow on the other; the lettering; the `rust` spots all over.
 */
const DRAIN = {
  seed: 31,
  iron: "#7d5a4f",
  light: "#a88474",
  dark: "#3a2822",
  shaft: "#0d0b0b",
  wall: "#33251f",
  grooves: [{ x: 3.6 }, { x: 48.2 }],
  groove: 0.35,
  openings: [
    { from: 2.3, to: 8 },
    { from: 12, to: 24 },
    { from: 27.7, to: 34.3 },
  ],
  left: 8,
  right: 44.2,
  corner: 2.4,
  depth: 0.9,
  bars: [{ x: 11.8 }, { x: 17.5 }, { x: 23.1 }, { x: 28.8 }, { x: 34.5 }, { x: 40.1 }],
  bar: { from: 2, to: 33.4, w: 2.5, round: 0.8, edge: 0.35, shadow: 0.7 },
  letters: [
    { text: "BUDERUS", x: 50.1, y: 24 },
    { text: "EN 124", x: 50.1, y: 8 },
    { text: "C 250", x: 1.8, y: 8 },
    { text: "500 x 500", x: 1.8, y: 25 },
  ] as Lettering[],
  font: "bold 1.9px Arial, sans-serif",
  rust: { count: 5200, colors: ["#94685a", "#6a4a40", "#8b6256", "#a0786a", "#573c34"], r: { min: 0.05, max: 0.2 } },
  strength: 0.45,
};

/**
 * Draws a street drain seen from above, the kerb on top (see {@link DRAIN}).
 *
 * @returns the canvas
 */
export function drawStreetDrain(): HTMLCanvasElement {
  const { l, w } = STREET_DRAIN;
  const { iron, light, dark, shaft, wall, openings, left, right, corner, depth, bars, bar, rust } = DRAIN;
  const canvas = document.createElement("canvas");
  canvas.width = l * SCALE;
  canvas.height = w * SCALE;
  const context = canvas.getContext("2d");
  if (context) {
    const random = seededRandom(DRAIN.seed);
    const plate = (color: string, x: number, y: number, across: number, down: number, round = 0): void => {
      context.fillStyle = color;
      context.beginPath();
      context.roundRect(x, y, across, down, round);
      context.fill();
    };
    context.scale(SCALE, SCALE);
    plate(iron, 0, 0, l, w);
    for (const { x } of DRAIN.grooves) plate(dark, x - DRAIN.groove / 2, 0, DRAIN.groove, w);
    // the openings: the iron's edge lit from the kerb's side, the shaft's wall, the dark below
    for (const { from, to } of openings) {
      plate(light, left, from, right - left, to - from + DRAIN.groove, corner);
      plate(wall, left, from, right - left, to - from, corner);
      plate(shaft, left + depth, from + depth, right - left - depth, to - from - depth, corner);
    }
    for (const { x } of bars) {
      plate(shaft, x - bar.w / 2 + bar.shadow, bar.from + bar.shadow, bar.w, bar.to - bar.from, bar.round);
      plate(dark, x - bar.w / 2, bar.from, bar.w, bar.to - bar.from, bar.round);
      plate(light, x - bar.w / 2, bar.from, bar.w - bar.edge, bar.to - bar.from - bar.edge, bar.round);
      plate(iron, x - bar.w / 2 + bar.edge, bar.from, bar.w - 2 * bar.edge, bar.to - bar.from - bar.edge, bar.round);
    }
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = DRAIN.font;
    for (const { text, x, y } of DRAIN.letters) {
      context.save();
      context.translate(x, y);
      context.rotate(-Math.PI / 2);
      context.fillStyle = dark;
      context.fillText(text, DRAIN.groove / 2, DRAIN.groove / 2);
      context.fillStyle = light;
      context.fillText(text, 0, 0);
      context.restore();
    }
    // rust all over the iron (hardly seen in the dark)
    context.globalAlpha = DRAIN.strength;
    const hollow = (x: number, y: number): boolean =>
      x > left &&
      x < right &&
      openings.some(({ from, to }) => y > from && y < to) &&
      bars.every((b) => Math.abs(b.x - x) > bar.w / 2);
    for (let i = 0; i < rust.count; i++) {
      const [x, y] = [random() * l, random() * w];
      const r = rust.r.min + random() * (rust.r.max - rust.r.min);
      context.fillStyle = rust.colors[Math.floor(random() * rust.colors.length)];
      if (!hollow(x, y)) {
        context.beginPath();
        context.arc(x, y, r, 0, 2 * Math.PI);
        context.fill();
      }
    }
  }
  return canvas;
}
