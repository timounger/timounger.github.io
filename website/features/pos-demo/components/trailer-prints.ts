/**
 * What is printed on the trailers behind the festival tent, drawn as textures
 * after the aerial photos: the brewery's name and pictures on the beer
 * trailer, the red print on the smaller trailer beside it, the caterer's name
 * on the refrigerated trailer by the street, the butcher's logo on the van
 * behind the construction fence.
 *
 * @module
 */
import type * as THREE from "three";
import { drawButcherLogo } from "./butcher-logo";
import { BREWERY_NAME, GOLD_OCHSEN_LOGO, type BreweryWord } from "./gold-ochsen-logo";
import { disc, painted } from "./painted-texture";
import { drawLogo, type LogoLayer } from "./traced-logo";

/** The trailers' prints. */
export interface TrailerPrints {
  /** The beer trailer's side towards the tent. */
  beerSide: THREE.CanvasTexture;
  /** The beer trailer's rear doors. */
  beerRear: THREE.CanvasTexture;
  /** The smaller trailer's side away from the tent. */
  small: THREE.CanvasTexture;
  /** The refrigerated trailer's sides. */
  cool: THREE.CanvasTexture;
  /** The sign on the van's bonnet. */
  van: THREE.CanvasTexture;
}

/** The prints' colors. */
const COLORS = {
  white: "#f4f3ee",
  ink: "#3a2a18",
  gold: "#b8862f",
  pink: "#e3a9b4",
  lilac: "#dcd5e4",
  script: "#c2273d",
  yellow: "#e2b32c",
  cream: "#f3ead2",
  brown: "#8a6a35",
  red: "#b8252b",
  redDark: "#8f1a20",
};

/** So many canvas pixels for each unit the beer trailer's prints are laid out in: the logo stays clear from close by. */
const SHARPNESS = 1.5;

/** The gap between the name's words, in its units. */
const WORD_GAP = 26;

/** How wide the golden edge round the name's letters is, in its units. */
const LETTER_EDGE = 5;

/** The word under the logo on the two pictures, in red handwriting. */
const SCRIPT = { text: "Original", font: "italic bold 44px 'Segoe Script', 'Brush Script MT', cursive" };

/**
 * The beer trailer's side (2 units to the centimeter): the trim's thickness;
 * at its end towards the street the leaning pictures, the pink one and the
 * yellow one before it, each with the logo and red handwriting; right of them
 * the logo over the name.
 */
const SIDE = {
  width: 1120,
  height: 524,
  trim: 8,
  pictures: [
    {
      color: COLORS.pink,
      path: "M12 32 212 32 196 180 318 492 48 492Z",
    },
    {
      color: COLORS.lilac,
      path: "M222 60 362 60 398 236 218 236 196 180Z",
    },
    {
      color: COLORS.brown,
      path: "M190 180 364 98 370 110 196 194Z",
    },
    {
      color: COLORS.gold,
      path: "M222 236 392 236 468 492 318 492Z",
    },
    {
      color: COLORS.yellow,
      path: "M250 248 382 248 450 492 334 492Z",
    },
  ] satisfies LogoLayer[],
  pictureLogos: [
    { x: 30, y: 72, w: 158 },
    { x: 282, y: 288, w: 122 },
  ],
  pictureName: { x: 144, y: 318, w: 170 },
  scripts: [
    { x: 160, y: 396, room: 150 },
    { x: 376, y: 432, room: 104 },
  ],
  logo: { x: 638, y: 66, w: 266 },
  name: { x: 775, y: 392, w: 510 },
};

/** The beer trailer's rear doors (the same units): the logo over the name in two lines. */
const REAR = {
  width: 500,
  height: 524,
  trim: 8,
  logo: { x: 160, y: 88, w: 180 },
  // (each word's middle across, the first one's foot, the lines' distance, the size of the letters)
  name: { x: 250, y: 308, line: 66, scale: 0.86 },
};

/** The smaller trailer's side (canvas pixels): how high its cream band reaches, the red shapes' and stripe's measures. */
const SMALL = {
  width: 710,
  height: 430,
  cream: { y: 70, h: 130 },
  stripe: { y: 215, h: 14 },
  figures: { from: 70, every: 75, count: 3, head: 28, y: 95, w: 62 },
};

/** The sign on the van's bonnet (canvas pixels). */
const VAN_SIGN = { size: 768, anisotropy: 8 };

/** The refrigerated trailer's side (canvas pixels): its dark blue, a silver frame, the name and what they do. */
const COOL = {
  width: 700,
  height: 500,
  ground: "#1c2747",
  frame: { color: "#b9bec6", t: 14 },
  lines: [
    { text: "TiLa", y: 200, font: "bold 170px Arial, sans-serif" },
    { text: "Gastronomie-Service", y: 325, font: "52px Arial, sans-serif" },
  ],
  room: 600,
};

/**
 * The white plate with a golden trim along its top and its bottom.
 *
 * @param context - the canvas to draw on
 * @param size - the plate and its trim
 * @param size.width - how wide it is
 * @param size.height - how high it is
 * @param size.trim - how thick the trim is
 */
function plate(
  context: CanvasRenderingContext2D,
  { width, height, trim }: { width: number; height: number; trim: number },
): void {
  context.fillStyle = COLORS.white;
  context.fillRect(0, 0, width, height);
  context.fillStyle = COLORS.gold;
  context.fillRect(0, trim, width, trim / 2);
  context.fillRect(0, height - 2 * trim, width, trim / 2);
}

/**
 * Words of the brewery's name in one line, dark with a golden edge.
 *
 * @param context - the canvas to draw on
 * @param words - the words
 * @param at - where and how big
 * @param at.x - their middle across
 * @param at.y - where the letters stand
 * @param at.scale - how many times their traced size
 */
function lettering(
  context: CanvasRenderingContext2D,
  words: BreweryWord[],
  { x, y, scale }: { x: number; y: number; scale: number },
): void {
  context.save();
  context.translate(x - (nameWidth(words) * scale) / 2, y);
  context.scale(scale, scale);
  context.lineJoin = "round";
  context.lineWidth = LETTER_EDGE;
  context.strokeStyle = COLORS.gold;
  context.fillStyle = COLORS.ink;
  words.forEach(({ width, baseline, path }) => {
    const outline = new Path2D(path);
    context.translate(0, -baseline);
    context.stroke(outline);
    context.fill(outline, "evenodd");
    context.translate(width + WORD_GAP, baseline);
  });
  context.restore();
}

/**
 * How wide words of the brewery's name are in one line.
 *
 * @param words - the words
 * @returns their width in their own units
 */
function nameWidth(words: BreweryWord[]): number {
  return words.reduce((sum, { width }) => sum + width, (words.length - 1) * WORD_GAP);
}

/**
 * The beer trailer's side towards the tent.
 *
 * @param context - the canvas to draw on
 */
function drawBeerSide(context: CanvasRenderingContext2D): void {
  const { pictures, pictureLogos, pictureName, scripts, logo, name } = SIDE;
  const scaleTo = (w: number): number => w / nameWidth(BREWERY_NAME);
  context.scale(SHARPNESS, SHARPNESS);
  plate(context, SIDE);
  pictures.forEach(({ color, path }) => {
    context.fillStyle = color;
    context.fill(new Path2D(path));
  });
  [...pictureLogos, logo].forEach((place) => drawLogo(context, { logo: GOLD_OCHSEN_LOGO, ...place }));
  lettering(context, BREWERY_NAME, { ...pictureName, scale: scaleTo(pictureName.w) });
  lettering(context, BREWERY_NAME, { ...name, scale: scaleTo(name.w) });
  context.font = SCRIPT.font;
  context.fillStyle = COLORS.script;
  context.textAlign = "center";
  context.textBaseline = "middle";
  scripts.forEach(({ x, y, room }) => context.fillText(SCRIPT.text, x, y, room));
}

/**
 * The beer trailer's rear doors.
 *
 * @param context - the canvas to draw on
 */
function drawBeerRear(context: CanvasRenderingContext2D): void {
  const { logo, name } = REAR;
  context.scale(SHARPNESS, SHARPNESS);
  plate(context, REAR);
  drawLogo(context, { logo: GOLD_OCHSEN_LOGO, ...logo });
  BREWERY_NAME.forEach((word, i) => lettering(context, [word], { ...name, y: name.y + i * name.line }));
}

/**
 * The smaller trailer's side away from the tent: red, a cream band with a
 * stripe under it, red figures at one end.
 *
 * @param context - the canvas to draw on
 */
function drawSmall(context: CanvasRenderingContext2D): void {
  const { width, height, cream, stripe, figures } = SMALL;
  context.fillStyle = COLORS.red;
  context.fillRect(0, 0, width, height);
  context.fillStyle = COLORS.cream;
  context.fillRect(0, cream.y, width, cream.h);
  context.fillRect(0, stripe.y, width, stripe.h);
  Array.from({ length: figures.count }, (_, i) => width - figures.from - i * figures.every).forEach((x, i) => {
    const color = i % 2 === 0 ? COLORS.redDark : COLORS.red;
    disc(context, color, x, figures.y, figures.head);
    context.fillRect(x - figures.w / 2, figures.y + figures.head, figures.w, height - figures.y);
  });
}

/**
 * The refrigerated trailer's side.
 *
 * @param context - the canvas to draw on
 */
function drawCool(context: CanvasRenderingContext2D): void {
  const { width, height, ground, frame, lines, room } = COOL;
  context.fillStyle = frame.color;
  context.fillRect(0, 0, width, height);
  context.fillStyle = ground;
  context.fillRect(frame.t, frame.t, width - 2 * frame.t, height - 2 * frame.t);
  context.fillStyle = COLORS.white;
  context.textAlign = "center";
  context.textBaseline = "middle";
  lines.forEach(({ text, y, font }) => {
    context.font = font;
    context.fillText(text, width / 2, y, room);
  });
}

/**
 * Draws the trailers' prints.
 *
 * @returns their textures (to be disposed of by the caller)
 */
export function createTrailerPrints(): TrailerPrints {
  const van = painted(VAN_SIGN.size, VAN_SIGN.size, (context) => drawButcherLogo(context, VAN_SIGN.size));
  // (seen at a slant from the ground: stays sharp)
  van.anisotropy = VAN_SIGN.anisotropy;
  return {
    beerSide: painted(SIDE.width * SHARPNESS, SIDE.height * SHARPNESS, drawBeerSide),
    beerRear: painted(REAR.width * SHARPNESS, REAR.height * SHARPNESS, drawBeerRear),
    small: painted(SMALL.width, SMALL.height, drawSmall),
    cool: painted(COOL.width, COOL.height, drawCool),
    van,
  };
}
