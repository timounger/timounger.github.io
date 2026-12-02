/**
 * Draws the box's wood grain (plain or white-glazed spruce) onto a canvas: the
 * 3D view lays it on the boards, the framed app view on its wooden frame, so
 * both look alike.
 *
 * @module
 */

/** How a wood grain is drawn (canvas pixels for `cm` centimeters, repeating; the same each time by `seed`). */
export interface Grain {
  /** Canvas size. */
  size: number;
  /** Centimeters the canvas stands for. */
  cm: number;
  /** Start of the pseudo-random sequence. */
  seed: number;
  /** Size of the plain corners, without rings, for faces cut across the grain. */
  plain: number;
  /** The wood's (or the glaze's) color. */
  base: string;
  /** Growth rings: how many, their color, strength and width, and how they wave. */
  ring: {
    count: number;
    color: string;
    alpha: { min: number; max: number };
    width: { min: number; max: number };
    wave: number;
    waves: number;
    step: number;
  };
  /** Fine streaks: how many, their color, strength, length and drift. */
  streak: { count: number; color: string; alpha: number; length: { min: number; max: number }; drift: number };
}

/** Plain spruce: pale yellowish wood with darker, slightly wavy growth rings along the board and fine streaks. */
export const SPRUCE: Grain = {
  size: 512,
  cm: 20,
  seed: 7,
  plain: 16,
  base: "#ead9b4",
  ring: {
    count: 34,
    color: "#b0844e",
    alpha: { min: 0.25, max: 0.55 },
    width: { min: 1, max: 3.5 },
    wave: 6,
    waves: 2,
    step: 4,
  },
  streak: { count: 260, color: "#967040", alpha: 0.08, length: { min: 40, max: 160 }, drift: 2 },
};

/** Spruce under a white wood glaze: white, the grain only faintly showing through. */
export const GLAZED_SPRUCE: Grain = {
  ...SPRUCE,
  seed: 11,
  base: "#f3f0e9",
  ring: { ...SPRUCE.ring, color: "#c4ae86", alpha: { min: 0.1, max: 0.24 } },
  streak: { ...SPRUCE.streak, color: "#b29a70", alpha: 0.035 },
};

/** The constants of the mulberry32 pseudo-random generator, and the range of its 32-bit results. */
const MULBERRY32 = { step: 0x6d2b79f5, shift: { first: 15, second: 7, third: 14 }, mix: 61, range: 0x100000000 };

/**
 * A repeatable pseudo-random sequence (mulberry32), so the grain looks the same every time.
 *
 * @param seed - the start
 * @returns the next number in [0, 1) on each call
 */
export function seededRandom(seed: number): () => number {
  const { step, shift, mix, range } = MULBERRY32;
  let state = seed;
  return () => {
    state = (state + step) | 0;
    let t = Math.imul(state ^ (state >>> shift.first), 1 | state);
    t = (t + Math.imul(t ^ (t >>> shift.second), mix | t)) ^ t;
    return ((t ^ (t >>> shift.third)) >>> 0) / range;
  };
}

/**
 * Draws a wood grain onto a canvas that repeats seamlessly: the growth rings
 * run across the image (along the board), with fine streaks.
 *
 * @param grain - how the grain looks
 * @param plainCorners - leave the corners plain (where the 3D view puts faces cut across the grain)
 * @returns the canvas
 */
export function drawGrain(grain: Grain, plainCorners: boolean): HTMLCanvasElement {
  const { size, seed, base, ring, streak } = grain;
  const random = seededRandom(seed);
  const between = (range: { min: number; max: number }): number => range.min + random() * (range.max - range.min);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);
  // Growth rings along the board (across the image), each wavy with whole waves, so the texture repeats
  context.strokeStyle = ring.color;
  for (let i = 0; i < ring.count; i++) {
    const y = (size * (i + random())) / ring.count;
    const phase = random() * 2 * Math.PI;
    context.globalAlpha = between(ring.alpha);
    context.lineWidth = between(ring.width);
    context.beginPath();
    for (let x = 0; x <= size; x += ring.step) {
      const dy = ring.wave * Math.sin((2 * Math.PI * ring.waves * x) / size + phase);
      if (x === 0) context.moveTo(x, y + dy);
      else context.lineTo(x, y + dy);
    }
    context.stroke();
  }
  // Fine streaks of the grain
  context.strokeStyle = streak.color;
  context.globalAlpha = streak.alpha;
  context.lineWidth = 1;
  for (let i = 0; i < streak.count; i++) {
    const x = random() * size;
    const y = random() * size;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + between(streak.length), y + (random() - 1 / 2) * streak.drift);
    context.stroke();
  }
  context.globalAlpha = 1;
  if (plainCorners) {
    // Plain corners (they meet when it repeats): there faces cut across the grain take their color
    context.fillStyle = base;
    for (const x of [0, size - grain.plain]) {
      for (const y of [0, size - grain.plain]) context.fillRect(x, y, grain.plain, grain.plain);
    }
  }
  return canvas;
}

/**
 * The same grain turned a quarter turn: the rings running down the image, for upright boards.
 *
 * @param canvas - the grain, rings across
 * @returns a new canvas with the rings running down
 */
export function turnedGrain(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const turned = document.createElement("canvas");
  turned.width = canvas.height;
  turned.height = canvas.width;
  const context = turned.getContext("2d");
  if (!context) return turned;
  context.translate(turned.width, 0);
  context.rotate(Math.PI / 2);
  context.drawImage(canvas, 0, 0);
  return turned;
}
