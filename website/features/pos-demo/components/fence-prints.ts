/**
 * What is printed on the fences and containers round the festival tent (all on
 * one picture), and the fences' wire, drawn as textures after the aerial
 * photos.
 *
 * @module
 */
import * as THREE from "three";
import { FENCE_PRINTS, FENCE_SHEET, PRINT_SIZE as CELL, type FencePrint } from "../lib/festival-fences";
import { ADAMCZYK_BANNER, WERNAU_BANNER } from "./banner-art";
import { MUSIC_CLUB_LOGO, MUSIC_CLUB_LOGO_SIZE } from "./music-club-logo";
import { painted } from "./painted-texture";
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

/** So many canvas pixels for each unit the prints are laid out in (`CELL`): small writing stays readable from close by. */
const SHARPNESS = 2;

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

/** One of the website's pictures on a print (canvas pixels). */
interface Photo {
  /** The picture. */
  src: string;
  /** Its left edge. */
  x: number;
  /** Its upper edge. */
  y: number;
  /** How wide. */
  w: number;
  /** How high. */
  h: number;
}

/** What a print shows: its ground, on it areas, logos, writing and, as soon as they are loaded, photos. */
interface Print {
  /** The ground's color. */
  ground: string;
  /** The areas on it. */
  areas?: Area[];
  /** The writing on it. */
  lines?: Line[];
  /** The logos on it. */
  logos?: PlacedLogo[];
  /** The photos on it. */
  photos?: Photo[];
}

/** The club's green logo the other way round: white, for its green ground. */
const WHITE_CLUB_LOGO: TracedLogo = {
  ...MUSIC_CLUB_LOGO_SIZE,
  layers: [{ color: "#ffffff", path: MUSIC_CLUB_LOGO }],
};

/** Where the writing in the club's logo is: right of this, its first line above the `middle`, its second above the `foot`. */
const CLUB_NAME = { x: 200, middle: 103, foot: 175 };

/**
 * Some of the white logo's shapes.
 *
 * @param wanted - whether a shape beginning at a place (x, y) is among them
 * @returns these, as a logo as big as the whole
 */
function clubPiece(wanted: (x: number, y: number) => boolean): TracedLogo {
  const shapes = MUSIC_CLUB_LOGO.match(/M[^M]*/g) ?? [];
  const path = shapes
    .filter((shape) => {
      const [x, y] = shape.slice(1).split(" ").map(parseFloat);
      return wanted(x, y);
    })
    .join("");
  return { ...WHITE_CLUB_LOGO, layers: [{ color: "#ffffff", path }] };
}

/** The font of the smallest writing. */
const SMALL_PRINT = "bold 15px Arial, sans-serif";

/** The prints, as in the photos. */
const PRINTS: Record<FencePrint, Print> = {
  maultaschenfest: {
    ground: "#efefec",
    logos: [{ logo: WERNAU_BANNER, x: 0, y: -1, w: 512 }],
    lines: [
      { text: "BAUR", x: 37, y: 27, room: 40, font: "italic 18px Georgia, serif", color: "#b3242b" },
      { text: "Metzgerei & Service", x: 48, y: 35.5, room: 36, font: "italic 5px Arial, sans-serif", color: "#25262c" },
      { text: "Die Stadt am Neckar", x: 137, y: 256, room: 32, font: "4px Georgia, serif", color: "#25262c" },
    ],
    photos: [{ src: "/img/maultaschen.webp", x: 0, y: 144, w: 171.8, h: 105.8 }],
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
  // (his telephone number is not to be read: only hatching in its place)
  adamczyk: {
    ground: "#ffffff",
    logos: [{ logo: ADAMCZYK_BANNER, x: 6, y: 12, w: 500 }],
    lines: [
      { text: "www.Gartenbau-Adamczyk.de", x: 136, y: 211, room: 216, font: SMALL_PRINT, color: "#1c1a1b" },
      { text: "Telefon", x: 326, y: 211, room: 56, font: SMALL_PRINT, color: "#1c1a1b" },
      { text: "Ihr Meisterbetrieb in Hochdorf", x: 256, y: 238, room: 230, font: SMALL_PRINT, color: "#1c1a1b" },
    ],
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
  // (the shield and both lines of the logo side by side, in the upper part: see `CLUB_STRIP`)
  club: {
    ground: "#1f774d",
    logos: [
      { logo: clubPiece((x) => x < CLUB_NAME.x), x: 0, y: -4, w: 310 },
      { logo: clubPiece((x, y) => x > CLUB_NAME.x && y < CLUB_NAME.middle), x: -20, y: 20, w: 310 },
      {
        logo: clubPiece((x, y) => x > CLUB_NAME.x && y > CLUB_NAME.middle && y < CLUB_NAME.foot),
        x: 192,
        y: -8,
        w: 310,
      },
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
  const { ground, areas = [], lines = [], logos = [] } = print;
  context.fillStyle = ground;
  context.fillRect(0, 0, CELL.width, CELL.height);
  areas.forEach(({ x, y, w, h, color }) => {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  });
  logos.forEach((placed) => drawLogo(context, placed));
  context.textAlign = "center";
  context.textBaseline = "middle";
  lines.forEach(({ text, x, y, room, font, color }) => {
    context.font = font;
    context.fillStyle = color;
    context.fillText(text, x, y, room);
  });
}

/**
 * All the prints side by side.
 *
 * @param context - the canvas to draw on
 */
function drawSheet(context: CanvasRenderingContext2D): void {
  context.scale(SHARPNESS, SHARPNESS);
  FENCE_PRINTS.forEach((name, i) => {
    const { x, y } = cellAt(i);
    context.save();
    context.beginPath();
    context.rect(x, y, CELL.width, CELL.height);
    context.clip();
    context.translate(x, y);
    drawPrint(context, PRINTS[name]);
    context.restore();
  });
}

/**
 * Where a print's place on the picture begins.
 *
 * @param i - which print
 * @returns its upper left corner
 */
function cellAt(i: number): { x: number; y: number } {
  return { x: (i % FENCE_SHEET.columns) * CELL.width, y: Math.floor(i / FENCE_SHEET.columns) * CELL.height };
}

/**
 * Loads the prints' photos and draws each on its print.
 *
 * @param banners - the picture with all the prints
 */
function addPhotos(banners: THREE.CanvasTexture): void {
  const context = (banners.image as HTMLCanvasElement).getContext("2d");
  FENCE_PRINTS.forEach((name, i) => {
    const cell = cellAt(i);
    (PRINTS[name].photos ?? []).forEach(({ src, x, y, w, h }) => {
      const image = new Image();
      image.onload = () => {
        // (the canvas is still scaled as `drawSheet` left it)
        context?.drawImage(image, cell.x + x, cell.y + y, w, h);
        banners.needsUpdate = true;
      };
      image.src = src;
    });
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
  const banners = painted(
    CELL.width * FENCE_SHEET.columns * SHARPNESS,
    CELL.height * FENCE_SHEET.rows * SHARPNESS,
    drawSheet,
  );
  addPhotos(banners);
  return {
    banners,
    wire: createWire(WIRES.site),
    ballWire: createWire(WIRES.ball),
  };
}
