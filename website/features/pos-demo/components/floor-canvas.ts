/**
 * Draws the festival tent's floors onto repeating canvases: the wooden boards
 * laid along the food side and the bar, and the gravel everywhere else. Their
 * coordinates are centimeters, like the wood grain's (along the boards across
 * the image).
 *
 * @module
 */

import { seededRandom } from "./wood-grain-canvas";

/**
 * The floor boards (canvas pixels for `cm` centimeters, repeating): `rows`
 * boards across the image, each with its own shade (`shade` either way), a
 * dark `seam` between them, and per board `joints` butt joints along it.
 */
const PLANKS = {
  size: 512,
  cm: 120,
  seed: 9,
  base: { r: 156, g: 114, b: 73 },
  shade: 14,
  rows: 8,
  seam: { color: "#4a3320", width: 2 },
  joints: 1,
  streaks: { count: 500, color: "#6e4c2c", alpha: 0.12, length: { min: 30, max: 140 } },
};

/**
 * The gravel (canvas pixels for `cm` centimeters, repeating): a `base` of
 * fine grit and `stones` pebbles in grey and beige tones, `r` round.
 */
const GRAVEL = {
  size: 256,
  cm: 40,
  seed: 5,
  base: "#8f8a82",
  stones: 1800,
  colors: ["#a8a39a", "#77736d", "#b9b2a4", "#65615c", "#9c968b", "#c4beb2"],
  r: { min: 1.2, max: 3.4 },
  shadow: { color: "#4f4b46", alpha: 0.35, offset: 0.8 },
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
 * Draws the floor boards: boards along the image, each a little lighter or
 * darker, seams between them and a butt joint in each, fine streaks of grain.
 *
 * @returns the canvas and the centimeters it stands for
 */
export function drawPlanks(): { canvas: HTMLCanvasElement; cm: number } {
  const { size, cm, seed, base, shade, rows, seam, joints, streaks } = PLANKS;
  const { canvas, context } = squareCanvas(size);
  if (!context) return { canvas, cm };
  const random = seededRandom(seed);
  const board = size / rows;
  for (let row = 0; row < rows; row++) {
    const top = row * board;
    const d = (random() * 2 - 1) * shade;
    context.fillStyle = `rgb(${base.r + d}, ${base.g + d}, ${base.b + d})`;
    context.fillRect(0, top, size, board);
    context.fillStyle = seam.color;
    context.fillRect(0, top, size, seam.width);
    for (let j = 0; j < joints; j++) context.fillRect(random() * size, top, seam.width, board);
  }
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
 * Draws the gravel: pebbles of different sizes and tones, each with a little
 * shadow, wrapping round the edges so the texture repeats without seams.
 *
 * @returns the canvas and the centimeters it stands for
 */
export function drawGravel(): { canvas: HTMLCanvasElement; cm: number } {
  const { size, cm, seed, base, stones, colors, r, shadow } = GRAVEL;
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
