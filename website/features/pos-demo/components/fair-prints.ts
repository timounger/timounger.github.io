/**
 * What is printed on the fair's rides and booths beside the festival tent,
 * drawn as textures after the aerial photos.
 *
 * @module
 */
import type * as THREE from "three";
import { painted } from "./painted-texture";
import { createDiceDots, createShootingWall } from "./shooting-wall-canvas";
import { createPopcorn, createSnackSigns } from "./snack-canvas";
import { createTicketSigns } from "./ticket-canvas";

/** The fair's prints. */
export interface FairPrints {
  /** The banner with the carousel's name. */
  galaxy: THREE.CanvasTexture;
  /** The walls of the carousel's ticket booth, the signs of both booths. */
  galaxyBooth: THREE.CanvasTexture;
  /** The sign over the "Western Saloon". */
  saloonSign: THREE.CanvasTexture;
  /** The wall behind the prizes in it. */
  saloonInside: THREE.CanvasTexture;
  /** The dots of the cloth dice in it. */
  dice: THREE.CanvasTexture;
  /** The snack bar's walls. */
  snack: THREE.CanvasTexture;
  /** The snack bar's name. */
  snackHeader: THREE.CanvasTexture;
  /** The gingerbread hearts, cards and panels at the snack bar. */
  snackSigns: THREE.CanvasTexture;
  /** The popcorn in its bags. */
  popcorn: THREE.CanvasTexture;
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
    galaxyBooth: createTicketSigns(),
    saloonSign: createBanner(BANNERS.saloon),
    saloonInside: createShootingWall(),
    dice: createDiceDots(),
    snack: painted(SWEETS.width, SWEETS.height, drawSweets),
    snackHeader: createBanner(BANNERS.snack),
    snackSigns: createSnackSigns(),
    popcorn: createPopcorn(),
  };
}
