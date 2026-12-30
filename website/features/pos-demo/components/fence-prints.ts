/**
 * What is printed on the fences and containers round the festival tent (all on
 * one picture), and the fences' wire, drawn as textures after the aerial
 * photos.
 *
 * @module
 */
import * as THREE from "three";
import { FENCE_PRINTS, FENCE_SHEET, type FencePrint } from "../lib/festival-fences";
import { MUSIC_CLUB_LOGO, MUSIC_CLUB_LOGO_SIZE } from "./music-club-logo";
import { disc, painted } from "./painted-texture";
import { AMREIN_LOGO, EVENTS_LOGO, KUEBERT_LOGO, LUTZ_LOGO, LUTZ_TRADES_LOGO } from "./sponsor-logos";
import { drawLogo, type PlacedLogo, type TracedLogo } from "./traced-logo";

/** The fences' textures. */
export interface FencePrints {
  /** Every banner and label, side by side (see `FENCE_SHEET`). */
  banners: THREE.CanvasTexture;
  /** A construction fence's wire: white where it is, black between. */
  wire: THREE.CanvasTexture;
  /** The ball fence's wire, likewise. */
  ballWire: THREE.CanvasTexture;
}

/** One print's place on the picture (in the units the prints are laid out in). */
const CELL = { width: 512, height: 280 };

/** So many canvas pixels for each of these units: small writing stays readable from close by. */
const SHARPNESS = 1.5;

/** Writing on a print: what, its middle, how wide at most, its font and color. */
interface Line {
  /** What it says. */
  text: string;
  /** Its middle across. */
  x: number;
  /** Its middle down. */
  y: number;
  /** How wide it may be. */
  room: number;
  /** Its font. */
  font: string;
  /** Its color. */
  color: string;
}

/** A plain area of a print (canvas pixels). */
interface Area {
  /** Its left edge. */
  x: number;
  /** Its upper edge. */
  y: number;
  /** How wide. */
  w: number;
  /** How high. */
  h: number;
  /** Its color. */
  color: string;
}

/** A dot on a print (canvas pixels). */
interface Dot {
  /** Its middle across. */
  x: number;
  /** Its middle down. */
  y: number;
  /** Its radius. */
  r: number;
  /** Its color. */
  color: string;
}

/** What a print shows: its ground, on it areas, dots, writing and logos. */
interface Print {
  /** The ground's color. */
  ground: string;
  /** The areas on it. */
  areas?: Area[];
  /** The dots on it. */
  dots?: Dot[];
  /** The writing on it. */
  lines?: Line[];
  /** The logos on it. */
  logos?: PlacedLogo[];
}

/** The club's green logo the other way round: white, for its green ground. */
const WHITE_CLUB_LOGO: TracedLogo = {
  ...MUSIC_CLUB_LOGO_SIZE,
  layers: [{ color: "#ffffff", path: MUSIC_CLUB_LOGO }],
};

/** The prints, as in the photos. */
const PRINTS: Record<FencePrint, Print> = {
  kkl: {
    ground: "#2f6fc0",
    areas: [{ x: 0, y: 200, w: 512, h: 80, color: "#dfe9f5" }],
    dots: [
      { x: 90, y: 110, r: 44, color: "#ffffff" },
      { x: 90, y: 110, r: 26, color: "#2f6fc0" },
    ],
    lines: [{ text: "KKL", x: 300, y: 112, room: 300, font: "bold 130px Arial, sans-serif", color: "#ffffff" }],
  },
  maultaschenfest: {
    ground: "#c9cf2c",
    areas: [{ x: 190, y: 212, w: 300, h: 34, color: "#26261c" }],
    dots: [
      { x: 85, y: 85, r: 52, color: "#2c2a35" },
      { x: 70, y: 225, r: 48, color: "#b98a3c" },
      { x: 135, y: 245, r: 38, color: "#d3a956" },
    ],
    lines: [
      { text: "WERNAUER", x: 340, y: 60, room: 300, font: "bold 50px Arial, sans-serif", color: "#26261c" },
      { text: "MAULTASCHENFEST", x: 325, y: 120, room: 350, font: "bold 50px Arial, sans-serif", color: "#26261c" },
    ],
  },
  // (its address and telephone cannot be read in the photos: only thin lines)
  kuebert: {
    ground: "#74121a",
    areas: [
      { x: 86, y: 197, w: 340, h: 4, color: "#d9b9b6" },
      { x: 176, y: 212, w: 160, h: 4, color: "#d9b9b6" },
    ],
    lines: [
      {
        text: "www.schlosserei-kuebert.de",
        x: 256,
        y: 242,
        room: 330,
        font: "bold 28px Arial, sans-serif",
        color: "#ffffff",
      },
    ],
    logos: [{ logo: KUEBERT_LOGO, x: 71, y: 14, w: 370 }],
  },
  adamczyk: {
    ground: "#eceeec",
    areas: [
      { x: 20, y: 24, w: 150, h: 70, color: "#5f7a58" },
      { x: 20, y: 104, w: 110, h: 70, color: "#8b9298" },
      { x: 140, y: 104, w: 110, h: 70, color: "#4f5a4a" },
      { x: 20, y: 184, w: 150, h: 70, color: "#77856c" },
    ],
    lines: [{ text: "ADAMCZYK", x: 370, y: 62, room: 250, font: "bold 46px Arial, sans-serif", color: "#2f5a3c" }],
  },
  musikverein: {
    ground: "#1f774d",
    logos: [{ logo: WHITE_CLUB_LOGO, x: 21, y: 56, w: 470 }],
  },
  // (the small print of the next two cannot be read in the photos: only thin lines)
  lutz: {
    ground: "#f4f4f2",
    areas: [
      { x: 276, y: 134, w: 150, h: 4, color: "#a5a5a5" },
      { x: 276, y: 148, w: 190, h: 4, color: "#a5a5a5" },
      { x: 276, y: 162, w: 170, h: 4, color: "#a5a5a5" },
      { x: 276, y: 176, w: 180, h: 4, color: "#a5a5a5" },
      { x: 276, y: 190, w: 140, h: 4, color: "#a5a5a5" },
      { x: 24, y: 196, w: 110, h: 4, color: "#8d8d8d" },
      { x: 24, y: 211, w: 190, h: 4, color: "#8d8d8d" },
      { x: 24, y: 226, w: 130, h: 4, color: "#8d8d8d" },
      { x: 24, y: 246, w: 240, h: 7, color: "#6a6a6c" },
    ],
    logos: [
      { logo: LUTZ_LOGO, x: 18, y: 42, w: 236 },
      { logo: LUTZ_TRADES_LOGO, x: 268, y: 34, w: 232 },
    ],
  },
  events: {
    ground: "#2b2a2c",
    areas: [
      { x: 0, y: 252, w: 512, h: 28, color: "#cf4a2c" },
      { x: 280, y: 48, w: 130, h: 6, color: "#c9c9c9" },
      { x: 280, y: 74, w: 190, h: 6, color: "#c9c9c9" },
      { x: 280, y: 100, w: 175, h: 6, color: "#c9c9c9" },
      { x: 280, y: 113, w: 185, h: 6, color: "#c9c9c9" },
      { x: 280, y: 139, w: 140, h: 6, color: "#c9c9c9" },
      { x: 280, y: 152, w: 115, h: 6, color: "#c9c9c9" },
      { x: 280, y: 178, w: 145, h: 6, color: "#c9c9c9" },
      { x: 24, y: 176, w: 58, h: 58, color: "#e6e6e6" },
      // (the code's three corner marks)
      { x: 29, y: 181, w: 16, h: 16, color: "#4a4a52" },
      { x: 61, y: 181, w: 16, h: 16, color: "#4a4a52" },
      { x: 29, y: 213, w: 16, h: 16, color: "#4a4a52" },
      { x: 52, y: 204, w: 25, h: 25, color: "#8a8a92" },
    ],
    logos: [{ logo: EVENTS_LOGO, x: 20, y: 34, w: 226 }],
  },
  // (dark with light writing in the photos: the logo's blue is lighter for it)
  amrein: {
    ground: "#26262b",
    logos: [{ logo: AMREIN_LOGO, x: 28, y: 17, w: 456 }],
  },
  meadow: {
    ground: "#3d2c26",
    areas: [
      { x: 0, y: 196, w: 512, h: 84, color: "#6f9a2c" },
      { x: 190, y: 90, w: 180, h: 8, color: "#d9cfc4" },
      { x: 210, y: 120, w: 140, h: 8, color: "#d9cfc4" },
    ],
  },
  clothes: {
    ground: "#f4f4f4",
    areas: [
      { x: 236, y: 24, w: 40, h: 110, color: "#c62828" },
      { x: 201, y: 59, w: 110, h: 40, color: "#c62828" },
    ],
    lines: [
      { text: "KLEIDER", x: 256, y: 178, room: 460, font: "bold 66px Arial, sans-serif", color: "#33363a" },
      { text: "+ SCHUHE", x: 256, y: 242, room: 460, font: "bold 66px Arial, sans-serif", color: "#33363a" },
    ],
  },
  glass: {
    ground: "#6f7a86",
    areas: [{ x: 60, y: 70, w: 392, h: 140, color: "#b7413a" }],
    lines: [{ text: "GLAS", x: 256, y: 142, room: 360, font: "bold 110px Arial, sans-serif", color: "#f4f4f4" }],
  },
  barrier: {
    ground: "#f4f4f4",
    areas: [
      { x: 0, y: 0, w: 103, h: 280, color: "#cc2229" },
      { x: 205, y: 0, w: 102, h: 280, color: "#cc2229" },
      { x: 410, y: 0, w: 102, h: 280, color: "#cc2229" },
    ],
  },
};

/** A wire mesh (canvas pixels): the wires' distance across and down, how thick they are. */
interface Mesh {
  /** The canvas's width. */
  width: number;
  /** The canvas's height. */
  height: number;
  /** So many fields side by side. */
  across: number;
  /** So many fields one over the other. */
  down: number;
  /** How thick a wire is. */
  thick: number;
}

/** The construction fences' wire, and the ball fence's. */
const WIRES = {
  site: { width: 1024, height: 512, across: 30, down: 8, thick: 3 },
  ball: { width: 512, height: 1024, across: 20, down: 28, thick: 3 },
} satisfies Record<string, Mesh>;

/** How sharp the wire stays when seen aslant. */
const WIRE_ANISOTROPY = 8;

/**
 * Draws a print at its place.
 *
 * @param context - the canvas to draw on
 * @param print - what it shows
 */
function drawPrint(context: CanvasRenderingContext2D, print: Print): void {
  const { ground, areas = [], dots = [], lines = [], logos = [] } = print;
  context.fillStyle = ground;
  context.fillRect(0, 0, CELL.width, CELL.height);
  areas.forEach(({ x, y, w, h, color }) => {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  });
  dots.forEach(({ x, y, r, color }) => disc(context, color, x, y, r));
  context.textAlign = "center";
  context.textBaseline = "middle";
  lines.forEach(({ text, x, y, room, font, color }) => {
    context.font = font;
    context.fillStyle = color;
    context.fillText(text, x, y, room);
  });
  logos.forEach((placed) => drawLogo(context, placed));
}

/**
 * All the prints side by side.
 *
 * @param context - the canvas to draw on
 */
function drawSheet(context: CanvasRenderingContext2D): void {
  context.scale(SHARPNESS, SHARPNESS);
  FENCE_PRINTS.forEach((name, i) => {
    context.save();
    context.translate((i % FENCE_SHEET.columns) * CELL.width, Math.floor(i / FENCE_SHEET.columns) * CELL.height);
    drawPrint(context, PRINTS[name]);
    context.restore();
  });
}

/**
 * A wire mesh's texture: how much of the wire there is at each place.
 *
 * @param mesh - the mesh
 * @returns the texture
 */
function createWire(mesh: Mesh): THREE.CanvasTexture {
  const { width, height, across, down, thick } = mesh;
  const texture = painted(width, height, (context) => {
    context.fillStyle = "#000000";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#ffffff";
    Array.from({ length: across + 1 }, (_, i) => context.fillRect((i * (width - thick)) / across, 0, thick, height));
    Array.from({ length: down + 1 }, (_, i) => context.fillRect(0, (i * (height - thick)) / down, width, thick));
  });
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = WIRE_ANISOTROPY;
  return texture;
}

/**
 * Draws the fences' prints and wire.
 *
 * @returns their textures (to be disposed of by the caller)
 */
export function createFencePrints(): FencePrints {
  return {
    banners: painted(
      CELL.width * FENCE_SHEET.columns * SHARPNESS,
      CELL.height * FENCE_SHEET.rows * SHARPNESS,
      drawSheet,
    ),
    wire: createWire(WIRES.site),
    ballWire: createWire(WIRES.ball),
  };
}
