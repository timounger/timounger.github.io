/**
 * Draws the festival tent's floors onto repeating canvases: the wood of the
 * floor laid along the food side and the bar, the gravel everywhere else, and the
 * concrete of the fences' feet outside. Their
 * coordinates are centimeters, like the wood grain's (along the boards across
 * the image).
 *
 * @module
 */

import { seededRandom } from "./wood-grain-canvas";

/**
 * The wood of the floor's slats (canvas pixels for `cm` centimeters,
 * repeating): its `base` color (weathered: a little greyer than the tables'
 * wood) with fine `streaks` of grain along it (the slats and the air between
 * them are parts of the scene, not drawn here).
 */
const PLANKS = {
  size: 512,
  cm: 120,
  seed: 9,
  base: "rgb(150, 123, 96)",
  streaks: { count: 500, color: "#66513c", alpha: 0.12, length: { min: 30, max: 140 } },
};

/** Ground made of little stones (canvas pixels for `cm` centimeters, repeating). */
interface Stones {
  /** The canvas's width and height. */
  size: number;
  /** The centimeters it stands for. */
  cm: number;
  /** What the random places start from. */
  seed: number;
  /** The color between the stones. */
  base: string;
  /** How many stones. */
  stones: number;
  /** Their colors. */
  colors: string[];
  /** How big they are (radius). */
  r: { min: number; max: number };
  /** Their shadows. */
  shadow: { color: string; alpha: number; offset: number };
}

/**
 * The gravel (canvas pixels for `cm` centimeters, repeating): a `base` of
 * fine grit and `stones` pebbles in grey and beige tones, `r` round.
 */
const GRAVEL: Stones = {
  size: 256,
  cm: 40,
  seed: 5,
  base: "#8f8a82",
  stones: 1800,
  colors: ["#a8a39a", "#77736d", "#b9b2a4", "#65615c", "#9c968b", "#c4beb2"],
  r: { min: 1.2, max: 3.4 },
  shadow: { color: "#4f4b46", alpha: 0.35, offset: 0.8 },
};

/** The rough concrete of the construction fences' feet, light grey: likewise, of much finer grains with a few pores. */
const ROUGH_CONCRETE: Stones = {
  size: 256,
  cm: 24,
  seed: 13,
  base: "#bfbfc0",
  stones: 5200,
  colors: ["#cbcbcc", "#b4b4b6", "#d6d6d7", "#c2c2c3", "#a9a9ab", "#c8c7c5", "#8f8f92"],
  r: { min: 0.5, max: 1.7 },
  shadow: { color: "#77777a", alpha: 0.3, offset: 0.5 },
};

/**
 * A square canvas of the given size, with its 2D context.
 *
 * @param size - its width and height
 * @returns the canvas and its context (none if the browser gives none)
 */
function squareCanvas(size: number): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D | null } {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return { canvas, context: canvas.getContext("2d") };
}

/**
 * Draws the wood of the floor's slats: fine streaks of grain along the image.
 *
 * @returns the canvas and the centimeters it stands for
 */
export function drawPlanks(): { canvas: HTMLCanvasElement; cm: number } {
  const { size, cm, seed, base, streaks } = PLANKS;
  const { canvas, context } = squareCanvas(size);
  if (!context) return { canvas, cm };
  const random = seededRandom(seed);
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);
  context.strokeStyle = streaks.color;
  context.globalAlpha = streaks.alpha;
  context.lineWidth = 1;
  for (let i = 0; i < streaks.count; i++) {
    const x = random() * size;
    const y = random() * size;
    const length = streaks.length.min + random() * (streaks.length.max - streaks.length.min);
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + length, y);
    context.stroke();
  }
  return { canvas, cm };
}

/**
 * Draws the gravel.
 *
 * @returns the canvas and the centimeters it stands for
 */
export function drawGravel(): { canvas: HTMLCanvasElement; cm: number } {
  return drawStones(GRAVEL);
}

/**
 * Draws the rough concrete of the construction fences' feet.
 *
 * @returns the canvas and the centimeters it stands for
 */
export function drawRoughConcrete(): { canvas: HTMLCanvasElement; cm: number } {
  return drawStones(ROUGH_CONCRETE);
}

/**
 * Draws little stones of different sizes and tones, each with a little
 * shadow, wrapping round the edges so the texture repeats without seams.
 *
 * @param look - how they look
 * @returns the canvas and the centimeters it stands for
 */
function drawStones(look: Stones): { canvas: HTMLCanvasElement; cm: number } {
  const { size, cm, seed, base, stones, colors, r, shadow } = look;
  const { canvas, context } = squareCanvas(size);
  if (!context) return { canvas, cm };
  const random = seededRandom(seed);
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);
  for (let i = 0; i < stones; i++) {
    const x = random() * size;
    const y = random() * size;
    const radius = r.min + random() * (r.max - r.min);
    const color = colors[Math.floor(random() * colors.length)];
    // drawn again across the edges it overlaps, so the texture repeats
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        context.globalAlpha = shadow.alpha;
        context.fillStyle = shadow.color;
        context.beginPath();
        context.arc(x + dx + shadow.offset, y + dy + shadow.offset, radius, 0, 2 * Math.PI);
        context.fill();
        context.globalAlpha = 1;
        context.fillStyle = color;
        context.beginPath();
        context.arc(x + dx, y + dy, radius, 0, 2 * Math.PI);
        context.fill();
      }
    }
  }
  return { canvas, cm };
}
