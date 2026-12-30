/**
 * What is printed on the fair's rides and booths beside the festival tent,
 * drawn as textures after the aerial photos.
 *
 * @module
 */
import type * as THREE from "three";
import { disc, painted } from "./painted-texture";

/** The fair's prints. */
export interface FairPrints {
  /** The banner with the carousel's name. */
  galaxy: THREE.CanvasTexture;
  /** The walls of the carousel's ticket booth. */
  galaxyBooth: THREE.CanvasTexture;
  /** The sign over the "Western Saloon". */
  saloonSign: THREE.CanvasTexture;
  /** The prizes on the shelves in it. */
  saloonInside: THREE.CanvasTexture;
  /** The snack bar's walls. */
  snack: THREE.CanvasTexture;
  /** The snack bar's name. */
  snackHeader: THREE.CanvasTexture;
}

/** A banner with a name on it. */
interface Banner {
  /** Canvas width in pixels. */
  width: number;
  /** Canvas height in pixels. */
  height: number;
  /** The ground's colors from left to right. */
  ground: string[];
  /** What it says. */
  text: string;
  /** The lettering's font. */
  font: string;
  /** The lettering's color. */
  ink: string;
  /** The color of the edge round the letters. */
  edge: string;
  /** How wide that edge is. */
  line: number;
  /** How wide the lettering may be. */
  room: number;
}

/** The banners. */
const BANNERS = {
  galaxy: {
    width: 640,
    height: 280,
    ground: ["#2a1660", "#7a2fa8", "#3a1c86", "#c03a86"],
    text: "GALAXY",
    font: "italic bold 120px Arial, sans-serif",
    ink: "#f2ecff",
    edge: "#20104a",
    line: 12,
    room: 560,
  },
  saloon: {
    width: 1740,
    height: 190,
    ground: ["#2f6d9c", "#6fb3d6", "#6fb3d6", "#2f6d9c"],
    text: "WESTERN SALOON",
    font: "bold 140px Georgia, serif",
    ink: "#c23a24",
    edge: "#f6ead0",
    line: 16,
    room: 1500,
  },
  snack: {
    width: 720,
    height: 124,
    ground: ["#28b8dc", "#3fd0e8", "#28b8dc"],
    text: "PETERS SNACKWELT",
    font: "bold 74px Arial, sans-serif",
    ink: "#5fc12f",
    edge: "#ffffff",
    line: 12,
    room: 660,
  },
} satisfies Record<string, Banner>;

/** The ticket booth's wall (canvas pixels): its ground, the glowing spots on it, the opening and the word over it. */
const BOOTH = {
  width: 300,
  height: 500,
  ground: ["#2a1660", "#1f4fb4", "#7a2fa8"],
  spots: [
    { x: 60, y: 400, r: 50, color: "#d8407a" },
    { x: 220, y: 440, r: 38, color: "#3f9be0" },
    { x: 160, y: 370, r: 24, color: "#f08a3c" },
  ],
  window: { x: 50, y: 110, w: 200, h: 170, color: "#15131f" },
  word: { text: "KASSE", y: 70, font: "bold 56px Arial, sans-serif", color: "#f2ecff" },
};

/** The shelves in the "Western Saloon" (canvas pixels): their boards and the colorful prizes on them. */
const SHELVES = {
  width: 1720,
  height: 280,
  back: "#3a2417",
  board: { color: "#8a5a32", h: 10 },
  rows: 3,
  prize: { every: 46, r: 21, colors: ["#e2b32c", "#c62828", "#f4f0e6", "#3f9be0", "#d8407a", "#7a4a26", "#2e8b3a"] },
};

/** The snack bar's walls (canvas pixels): cyan with colorful sweets strewn over it. */
const SWEETS = {
  width: 480,
  height: 320,
  ground: "#35c3e2",
  sweets: [
    { x: 60, y: 60, w: 26, h: 13, turn: 0.5, color: "#d8282f" },
    { x: 170, y: 110, w: 32, h: 14, turn: -0.6, color: "#b6d92a" },
    { x: 300, y: 55, w: 24, h: 24, turn: 0, color: "#f2c21e" },
    { x: 410, y: 120, w: 30, h: 16, turn: 0.8, color: "#6a3fb0" },
    { x: 90, y: 200, w: 22, h: 22, turn: 0, color: "#f08a3c" },
    { x: 230, y: 230, w: 34, h: 13, turn: 0.3, color: "#6a3fb0" },
    { x: 350, y: 215, w: 28, h: 15, turn: -0.9, color: "#d8282f" },
    { x: 440, y: 270, w: 24, h: 24, turn: 0, color: "#b6d92a" },
    { x: 150, y: 285, w: 28, h: 13, turn: 0.9, color: "#f4f0e6" },
  ],
};

/**
 * Fills the canvas with colors running into each other from left to right.
 *
 * @param context - the canvas to draw on
 * @param width - its width
 * @param height - its height
 * @param colors - the colors
 */
function shaded(context: CanvasRenderingContext2D, width: number, height: number, colors: readonly string[]): void {
  const ground = context.createLinearGradient(0, 0, width, 0);
  colors.forEach((color, i) => ground.addColorStop(i / (colors.length - 1), color));
  context.fillStyle = ground;
  context.fillRect(0, 0, width, height);
}

/**
 * A banner's texture.
 *
 * @param banner - what is on it
 * @returns the texture
 */
function createBanner(banner: Banner): THREE.CanvasTexture {
  const { width, height, ground, text, font, ink, edge, line, room } = banner;
  return painted(width, height, (context) => {
    shaded(context, width, height, ground);
    context.font = font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    context.strokeStyle = edge;
    context.lineWidth = line;
    context.strokeText(text, width / 2, height / 2, room);
    context.fillStyle = ink;
    context.fillText(text, width / 2, height / 2, room);
  });
}

/**
 * The ticket booth's wall.
 *
 * @param context - the canvas to draw on
 */
function drawBooth(context: CanvasRenderingContext2D): void {
  const { width, height, ground, spots, window: opening, word } = BOOTH;
  shaded(context, width, height, ground);
  spots.forEach(({ color, x, y, r }) => disc(context, color, x, y, r));
  context.fillStyle = opening.color;
  context.fillRect(opening.x, opening.y, opening.w, opening.h);
  context.fillStyle = word.color;
  context.font = word.font;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(word.text, width / 2, word.y, width);
}

/**
 * The prizes on their shelves.
 *
 * @param context - the canvas to draw on
 */
function drawShelves(context: CanvasRenderingContext2D): void {
  const { width, height, back, board, rows, prize } = SHELVES;
  context.fillStyle = back;
  context.fillRect(0, 0, width, height);
  Array.from({ length: rows }, (_, row) => {
    const bottom = ((row + 1) * height) / rows;
    context.fillStyle = board.color;
    context.fillRect(0, bottom - board.h, width, board.h);
    Array.from({ length: Math.floor(width / prize.every) }, (_p, i) =>
      disc(
        context,
        // (each shelf begins with another color)
        prize.colors[(i * (row + 2) + row) % prize.colors.length],
        (i + 1 / 2) * prize.every,
        bottom - board.h - prize.r,
        prize.r,
      ),
    );
  });
}

/**
 * The snack bar's walls.
 *
 * @param context - the canvas to draw on
 */
function drawSweets(context: CanvasRenderingContext2D): void {
  context.fillStyle = SWEETS.ground;
  context.fillRect(0, 0, SWEETS.width, SWEETS.height);
  SWEETS.sweets.forEach(({ x, y, w, h, turn, color }) => {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, w, h, turn, 0, 2 * Math.PI);
    context.fill();
  });
}

/**
 * Draws the fair's prints.
 *
 * @returns their textures (to be disposed of by the caller)
 */
export function createFairPrints(): FairPrints {
  return {
    galaxy: createBanner(BANNERS.galaxy),
    galaxyBooth: painted(BOOTH.width, BOOTH.height, drawBooth),
    saloonSign: createBanner(BANNERS.saloon),
    saloonInside: painted(SHELVES.width, SHELVES.height, drawShelves),
    snack: painted(SWEETS.width, SWEETS.height, drawSweets),
    snackHeader: createBanner(BANNERS.snack),
  };
}
