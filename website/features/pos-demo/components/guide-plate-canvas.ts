/**
 * Draws the white concrete plates for the blind seen from above, with studs
 * or with ribs, after a photo of them at a crossing: cream concrete, the
 * studs in rows set off against each other, the ribs side by side; each lit
 * from the sun's side with its shadow on the other. The picture repeats.
 *
 * @module
 */
import { GUIDE_PLATE } from "../lib/festival-guide-paving";
import { seededRandom } from "./wood-grain-canvas";

/** The canvas's width and height (a power of two, so it stays sharp far off). */
const SIZE = 1024;

/**
 * The plates (cm): each in one of the `tones`, dark `joint`s round it; the
 * studs `every` so far, another in the middle between four, `r` wide at the
 * bottom and `top` at the top; the ribs `every` so far, `w` wide at the bottom
 * and `top` at the top; how far a `shadow` falls; `grit` and `dirt` all over.
 */
const LOOK = {
  seed: 47,
  tones: ["#dcd7cb", "#d5d0c3", "#e0dbd0", "#d9d3c5"],
  joint: { color: "#77736b", w: 0.4 },
  light: "#f7f4ec",
  dark: "#a9a497",
  face: "#eae6db",
  shade: "rgba(70, 66, 58, 0.55)",
  shadow: 0.5,
  studs: { every: 7.5, r: 1.55, top: 1 },
  ribs: { every: 3.75, w: 2, top: 1.1 },
  grit: { count: 9000, r: 0.05, colors: ["#8f8a7f", "#fffdf6"], alpha: 0.35 },
  dirt: { count: 26, r: { min: 1.5, max: 6 }, color: "#6d675b", alpha: 0.035 },
};

/** The way to the sun as seen on the picture (right and down). */
const SUN = { x: 0.61, y: 0.79 };

/**
 * Draws some plates' concrete with what is on them.
 *
 * @param relief - draws what is on one plate, from its upper left corner on
 * @returns the canvas
 */
function drawPlates(relief: (context: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const { tones, joint, grit, dirt } = LOOK;
  const { s, across } = GUIDE_PLATE;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (context) {
    const random = seededRandom(LOOK.seed);
    const all = s * across;
    const spot = (x: number, y: number, r: number): void => {
      context.beginPath();
      context.arc(x, y, r, 0, 2 * Math.PI);
      context.fill();
    };
    context.scale(SIZE / all, SIZE / all);
    context.fillStyle = joint.color;
    context.fillRect(0, 0, all, all);
    for (const [k, tone] of tones.entries()) {
      context.save();
      context.translate((k % across) * s, Math.floor(k / across) * s);
      context.fillStyle = tone;
      context.fillRect(joint.w / 2, joint.w / 2, s - joint.w, s - joint.w);
      relief(context);
      context.restore();
    }
    context.globalAlpha = grit.alpha;
    for (let i = 0; i < grit.count; i++) {
      context.fillStyle = grit.colors[i % grit.colors.length];
      spot(random() * all, random() * all, grit.r);
    }
    context.globalAlpha = dirt.alpha;
    context.fillStyle = dirt.color;
    for (let i = 0; i < dirt.count; i++) {
      const r = dirt.r.min + random() * (dirt.r.max - dirt.r.min);
      // (whole, so that the picture repeats without a seam)
      spot(r + random() * (all - 2 * r), r + random() * (all - 2 * r), r);
    }
  }
  return canvas;
}

/**
 * Draws plates with studs: flat cones in rows set off against each other.
 *
 * @returns the canvas
 */
export function drawGuideStuds(): HTMLCanvasElement {
  const { studs, light, dark, face, shade, shadow } = LOOK;
  const { every, r, top } = studs;
  const count = GUIDE_PLATE.s / every;
  const middles = Array.from({ length: count * count }, (_, k) => {
    const half = every / 2;
    const [x, y] = [(k % count) * every + half / 2, Math.floor(k / count) * every + half / 2];
    return [
      { x, y },
      { x: x + half, y: y + half },
    ];
  }).flat();
  return drawPlates((context) => {
    const disc = (color: string | CanvasGradient, x: number, y: number, radius: number): void => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(x, y, radius, 0, 2 * Math.PI);
      context.fill();
    };
    for (const { x, y } of middles) {
      disc(shade, x - SUN.x * shadow, y - SUN.y * shadow, r);
      const side = context.createLinearGradient(x + SUN.x * r, y + SUN.y * r, x - SUN.x * r, y - SUN.y * r);
      side.addColorStop(0, light);
      side.addColorStop(1, dark);
      disc(side, x, y, r);
      disc(face, x, y, top);
    }
  });
}

/**
 * Draws plates with ribs, running up the picture.
 *
 * @returns the canvas
 */
export function drawGuideRibs(): HTMLCanvasElement {
  const { ribs, joint, light, dark, face, shade, shadow } = LOOK;
  const { every, w, top } = ribs;
  const slope = (w - top) / 2;
  const [from, l] = [joint.w / 2, GUIDE_PLATE.s - joint.w];
  return drawPlates((context) => {
    const stripe = (color: string, x: number, across: number): void => {
      context.fillStyle = color;
      context.fillRect(x, from, across, l);
    };
    for (let x = (every - w) / 2; x < GUIDE_PLATE.s; x += every) {
      stripe(shade, x - shadow, shadow);
      stripe(dark, x, slope);
      stripe(face, x + slope, top);
      stripe(light, x + slope + top, slope);
    }
  });
}
