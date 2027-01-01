/**
 * What is printed on both sides of the small trailer beside the beer trailer,
 * drawn after a photo of it: the drinks delivery service's name and logo on
 * wooden boards, beside them two men in checked shirts and leather trousers,
 * each with a glass of wine. The two are drawn as in a comic and are nobody
 * in particular; of the telephone number only a hatching is left.
 *
 * @module
 */
import type * as THREE from "three";
import { painted } from "./painted-texture";
import { seededRandom } from "./wood-grain-canvas";

/** The colors. */
const COLORS = {
  green: "#76b82a",
  white: "#ffffff",
  ink: "#1d1a18",
  line: "#3a241a",
  skin: "#f0b98d",
  blush: "rgba(220, 90, 70, 0.28)",
  leather: "#5b3d28",
  seam: "#b08a55",
  check: "rgba(200, 24, 48, 0.5)",
  wine: "#b3142e",
  glass: "rgba(255, 255, 255, 0.45)",
};

/**
 * The print (units of the photo, each `sharp` pixels): what is seen of it, the
 * trailer's side is higher than the photo, so the boards go on above, by
 * which the writing and the figures come down; the light band behind the
 * writing.
 */
const PRINT = {
  w: 852,
  h: 516,
  sharp: 2,
  left: 54,
  down: { words: 58, logo: 74, figures: 80 },
  band: { y: 52, h: 171, color: "rgba(255, 252, 248, 0.86)" },
  glow: { x: 740, y: 300, r: 330, from: "rgba(255, 244, 226, 0.62)", to: "rgba(255, 244, 226, 0)" },
};

/** The boards: how wide, their colors in turns, the joints between them, the grain's fine lines on each. */
const BOARDS = {
  w: 96,
  seed: 11,
  colors: ["#8a6a4c", "#7c5d42", "#957356", "#84644a"],
  joint: { w: 2.5, color: "#3b2818" },
  grain: { count: 46, sway: 7, bends: { upper: 0.33, lower: 0.67 }, color: "rgba(60, 36, 18, 0.22)", w: 1.1 },
  knots: [
    { x: 260, y: 306, rx: 5, ry: 11 },
    { x: 505, y: 74, rx: 4, ry: 9 },
    { x: 905, y: 250, rx: 4, ry: 10 },
  ],
};

/** Writing: what, where it begins and its foot, how wide it is there, its font and color. */
interface Words {
  /** What it says. */
  text: string;
  /** Where it begins. */
  x: number;
  /** Where the letters stand. */
  y: number;
  /** How wide it is. */
  w: number;
  /** Its font. */
  font: string;
  /** Its color. */
  color: string;
}

/** What is written on the band. */
const WORDS: readonly Words[] = [
  { text: "Getränke-", x: 95, y: 108, w: 247, font: "bold 55px Arial, sans-serif", color: COLORS.green },
  { text: "Heimlieferservice", x: 95, y: 161, w: 436, font: "bold 55px Arial, sans-serif", color: COLORS.green },
  {
    text: "Getraenke@skyvibe.de | Tel.",
    x: 95,
    y: 207,
    w: 296,
    font: "bold 22px Arial, sans-serif",
    color: COLORS.ink,
  },
];

/** The hatching in place of the telephone number. */
const HATCHING = { x: 399, y: 207, count: 17, every: 7.8, lean: 6, h: 15, w: 2.2 };

/** The logo: its writing, the bottle, the glass and the line beside them, the sound waves either side of the name. */
const LOGO = {
  words: [
    { text: "skyvibe", x: 220, y: 370, w: 211, font: "900 46px 'Arial Black', Arial, sans-serif", color: COLORS.white },
    { text: ".de", x: 433, y: 370, w: 35, font: "24px Arial, sans-serif", color: COLORS.white },
    {
      text: "entertainment | dj-service | getränkewelt",
      x: 188,
      y: 406,
      w: 283,
      font: "bold 14px 'Century Gothic', Arial, sans-serif",
      color: COLORS.white,
    },
  ] satisfies Words[],
  bottle: "M116 339 L122 340.5 L119.5 354 Q125 360 123 370 L116 410 L99 407 L107 366 Q109 358 113 353Z",
  glass: "M129 352 Q125 378 139 381 L140 406 L131 409 H152 L143 406 L144 381 Q160 376 155 352",
  wine: "M128 365 Q140 362 155 367 Q154 378 142 379 Q129 378 128 365Z",
  divider: "M162.5 334 V410",
  waves: [
    "M190 337 Q166 357 190 377 Q176 357 190 337Z",
    "M204 340 Q183 357 204 374 Q192 357 204 340Z",
    "M215 343 Q197 357 215 371 Q205 357 215 343Z",
    "M475 343 Q493 357 475 371 Q485 357 475 343Z",
    "M487 340 Q508 357 487 374 Q499 357 487 340Z",
    "M500 337 Q524 357 500 377 Q514 357 500 337Z",
  ],
};

/** The checked cloth: how wide each stripe is, white between them. */
const CHECK = { s: 4 };

/** One shape of the comic: its outline, what fills it (nothing: only its line), whether a line runs round it. */
interface Shape {
  /** Its outline. */
  path: string;
  /** Its color, or the checked cloth. */
  fill?: string;
  /** How thick the line round it is (none when left out). */
  line?: number;
  /** That line's color (dark when left out). */
  color?: string;
}

/** What stands for the checked cloth among the colors. */
const CLOTH = "cloth";

/**
 * An oval's outline.
 *
 * @param at - its middle and half its width and height
 * @param at.x - its middle across
 * @param at.y - its middle down
 * @param at.rx - half its width
 * @param at.ry - half its height
 * @returns the outline
 */
function oval({ x, y, rx, ry }: { x: number; y: number; rx: number; ry: number }): string {
  return `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 -${2 * rx} 0Z`;
}

/**
 * A head looking out of the picture, round its own middle.
 *
 * @param hair - the hair's color
 * @param cut - the hair's outline
 * @returns its shapes
 */
function head(hair: string, cut: string): Shape[] {
  return [
    { path: oval({ x: -27, y: 2, rx: 5, ry: 8 }), fill: COLORS.skin, line: 2 },
    { path: oval({ x: 27, y: 2, rx: 5, ry: 8 }), fill: COLORS.skin, line: 2 },
    {
      path: "M-26 -10 Q-27 22 -12 33 Q0 40 12 33 Q27 22 26 -10 Q24 -34 0 -35 Q-24 -34 -26 -10Z",
      fill: COLORS.skin,
      line: 2,
    },
    { path: cut, fill: hair, line: 2 },
    { path: "M-16 -12 Q-10 -16 -5 -12 M5 -12 Q10 -16 16 -12", line: 2.6, color: hair },
    { path: oval({ x: -10, y: -4, rx: 2.8, ry: 3.8 }), fill: COLORS.ink },
    { path: oval({ x: 10, y: -4, rx: 2.8, ry: 3.8 }), fill: COLORS.ink },
    { path: oval({ x: -17, y: 9, rx: 6, ry: 4 }), fill: COLORS.blush },
    { path: oval({ x: 17, y: 9, rx: 6, ry: 4 }), fill: COLORS.blush },
    { path: "M1 -1 Q6 8 -1 9", line: 1.8 },
    { path: "M-12 15 Q0 30 12 15 Q0 19 -12 15Z", fill: COLORS.white, line: 1.8 },
  ];
}

/**
 * A glass of red wine and the hand round its stem.
 *
 * @returns its shapes, round the middle of the bowl
 */
function wineGlass(): Shape[] {
  return [
    { path: "M0 26 V58 M-11 60 H11", line: 2, color: COLORS.white },
    { path: "M-13 -24 Q-22 8 -8 22 Q0 29 8 22 Q22 8 13 -24Z", fill: COLORS.glass, line: 1.6, color: COLORS.white },
    { path: "M-16.5 2 Q0 6 16.5 2 Q15 16 7 21 Q0 26 -7 21 Q-15 16 -16.5 2Z", fill: COLORS.wine },
    {
      path: "M-14 34 Q-16 26 -4 27 L10 28 Q18 30 17 42 Q16 56 4 57 L-8 55 Q-15 50 -14 34Z",
      fill: COLORS.skin,
      line: 2,
    },
    { path: "M-13 37 H3 M-13 44 H3 M-11 50 H3", line: 1.5 },
  ];
}

/** Leather trousers' stitching, round the middle of their waistband. */
const STITCHING: readonly Shape[] = [
  { path: "M-50 10 H50", line: 2, color: COLORS.seam },
  { path: "M-20 12 L-17 44 H17 L20 12", line: 2, color: COLORS.seam },
  { path: "M-38 70 q8 -12 16 0 q-8 12 -16 0 M-30 82 v22", line: 2, color: COLORS.seam },
  { path: "M22 70 q8 -12 16 0 q-8 12 -16 0 M30 82 v22", line: 2, color: COLORS.seam },
];

/** The two men, what is behind first; each group of shapes `at` its place. */
const FIGURES: readonly { at: { x: number; y: number }; shapes: readonly Shape[] }[] = [
  // the one behind: his arm round the other's shoulders, trousers, shirt, the arm with the glass
  {
    at: { x: 0, y: 0 },
    shapes: [
      { path: "M735 114 Q680 112 616 140 L622 166 Q680 150 730 170Z", fill: CLOTH, line: 2.4 },
      { path: "M722 276 L834 274 L840 440 L786 440 L780 340 L772 440 L724 440Z", fill: COLORS.leather, line: 2.4 },
      { path: "M752 88 H784 V120 H752Z", fill: COLORS.skin, line: 2 },
      {
        path: "M748 104 Q704 114 692 146 L716 284 Q775 292 836 281 L838 190 Q840 124 808 110 L788 104 L768 122Z",
        fill: CLOTH,
        line: 2.4,
      },
      { path: "M748 104 L740 118 L760 128 L768 122Z M788 104 L796 118 L778 128 L768 122Z", fill: CLOTH, line: 2 },
      { path: "M768 128 V284", line: 1.6 },
    ],
  },
  { at: { x: 779, y: 280 }, shapes: STITCHING },
  {
    at: { x: 768, y: 64 },
    shapes: head(
      "#3b2a20",
      "M-28 -4 Q-34 -40 -8 -45 Q10 -52 22 -38 Q33 -28 28 -4 L24 -14 Q22 -26 10 -26 Q-6 -28 -19 -22 Q-25 -16 -25 -6Z",
    ),
  },
  {
    at: { x: 0, y: 0 },
    shapes: [
      {
        path: "M810 112 Q846 122 866 204 Q870 238 838 246 L806 242 L804 214 L830 208 L814 168Z",
        fill: CLOTH,
        line: 2.4,
      },
    ],
  },
  { at: { x: 790, y: 186 }, shapes: wineGlass() },
  // the one before
  {
    at: { x: 0, y: 0 },
    shapes: [
      { path: "M610 290 L720 290 L724 440 L674 440 L666 350 L656 440 L606 440Z", fill: COLORS.leather, line: 2.4 },
      { path: "M655 122 H686 V150 H655Z", fill: COLORS.skin, line: 2 },
      {
        path: "M651 136 Q612 146 600 184 L610 306 Q665 322 722 304 L724 180 Q718 148 692 136 L671 154Z",
        fill: CLOTH,
        line: 2.4,
      },
      { path: "M651 136 L643 150 L663 160 L671 154Z M692 136 L699 150 L681 160 L671 154Z", fill: CLOTH, line: 2 },
      { path: "M671 160 V312", line: 1.6 },
    ],
  },
  { at: { x: 666, y: 306 }, shapes: STITCHING },
  {
    at: { x: 670, y: 97 },
    shapes: head(
      "#9a6a3c",
      "M-28 -4 Q-33 -36 -14 -42 Q-4 -54 10 -44 Q32 -42 28 -4 L24 -12 Q24 -24 14 -22 Q2 -30 -10 -22 Q-24 -24 -25 -6Z",
    ),
  },
  {
    at: { x: 0, y: 0 },
    shapes: [
      {
        path: "M614 152 Q588 186 580 238 Q580 276 612 282 L698 254 L692 226 L630 238 L642 196Z",
        fill: CLOTH,
        line: 2.4,
      },
      // the other one's hand on his shoulder
      {
        path: "M604 136 Q592 142 596 152 Q594 160 602 164 Q608 172 618 166 L630 158 L624 138Z",
        fill: COLORS.skin,
        line: 2,
      },
      { path: "M598 151 L612 149 M603 162 L615 157", line: 1.5 },
    ],
  },
  { at: { x: 711, y: 190 }, shapes: wineGlass() },
];

/**
 * The wooden boards, side by side all over the picture.
 *
 * @param context - the canvas to draw on, in the print's units
 */
function drawBoards(context: CanvasRenderingContext2D): void {
  const { w: whole, h } = PRINT;
  const { w, seed, colors, joint, grain, knots } = BOARDS;
  const random = seededRandom(seed);
  Array.from({ length: Math.ceil(whole / w) }, (_, i) => i * w).forEach((x, i) => {
    context.fillStyle = colors[i % colors.length];
    context.fillRect(x, 0, w, h);
    context.save();
    context.beginPath();
    context.rect(x, 0, w, h);
    context.clip();
    context.strokeStyle = grain.color;
    Array.from({ length: grain.count }, () => {
      const from = x + random() * w;
      const sway = (): number => from + (random() - 1 / 2) * 2 * grain.sway;
      context.lineWidth = grain.w * (1 / 2 + random());
      context.beginPath();
      context.moveTo(from, 0);
      context.bezierCurveTo(sway(), h * grain.bends.upper, sway(), h * grain.bends.lower, sway(), h);
      context.stroke();
    });
    context.restore();
    context.fillStyle = joint.color;
    context.fillRect(x, 0, joint.w, h);
  });
  context.fillStyle = joint.color;
  knots.forEach((knot) => context.fill(new Path2D(oval(knot))));
}

/**
 * Writes lines, each as wide as in the photo whatever font there is.
 *
 * @param context - the canvas to draw on
 * @param lines - the lines
 */
function write(context: CanvasRenderingContext2D, lines: readonly Words[]): void {
  lines.forEach(({ text, x, y, w, font, color }) => {
    context.save();
    context.font = font;
    context.fillStyle = color;
    context.translate(x, y);
    context.scale(w / context.measureText(text).width, 1);
    context.fillText(text, 0, 0);
    context.restore();
  });
}

/**
 * The light band with the service's name, where to write to and the hatching
 * in place of the telephone number.
 *
 * @param context - the canvas to draw on
 */
function drawBand(context: CanvasRenderingContext2D): void {
  const { band, left, w } = PRINT;
  context.fillStyle = band.color;
  context.fillRect(left, band.y, w, band.h);
  write(context, WORDS);
  const { x, y, count, every, lean, h, w: thick } = HATCHING;
  context.strokeStyle = COLORS.ink;
  context.lineWidth = thick;
  Array.from({ length: count }, (_, i) => x + i * every).forEach((from) => {
    context.beginPath();
    context.moveTo(from, y);
    context.lineTo(from + lean, y - h);
    context.stroke();
  });
}

/**
 * The logo.
 *
 * @param context - the canvas to draw on
 */
function drawDrinksLogo(context: CanvasRenderingContext2D): void {
  const { words, bottle, glass, wine, divider, waves } = LOGO;
  context.fillStyle = COLORS.green;
  [bottle, wine, ...waves].forEach((path) => context.fill(new Path2D(path)));
  context.lineWidth = 1.6;
  context.strokeStyle = COLORS.green;
  context.stroke(new Path2D(glass));
  context.strokeStyle = COLORS.white;
  context.stroke(new Path2D(divider));
  write(context, words);
}

/**
 * The checked cloth of the shirts.
 *
 * @param context - the canvas it is for
 * @returns the pattern, or white where there is none
 */
function cloth(context: CanvasRenderingContext2D): CanvasPattern | string {
  const { s } = CHECK;
  const tile = document.createElement("canvas");
  tile.width = 2 * s;
  tile.height = 2 * s;
  const on = tile.getContext("2d");
  if (on) {
    on.fillStyle = COLORS.white;
    on.fillRect(0, 0, 2 * s, 2 * s);
    on.fillStyle = COLORS.check;
    on.fillRect(0, 0, s, 2 * s);
    on.fillRect(0, 0, 2 * s, s);
  }
  return context.createPattern(tile, "repeat") ?? COLORS.white;
}

/**
 * The two men.
 *
 * @param context - the canvas to draw on
 */
function drawFigures(context: CanvasRenderingContext2D): void {
  const shirt = cloth(context);
  context.lineJoin = "round";
  context.lineCap = "round";
  FIGURES.forEach(({ at, shapes }) => {
    context.save();
    context.translate(at.x, at.y);
    shapes.forEach(({ path, fill, line, color }) => {
      const outline = new Path2D(path);
      if (fill) {
        context.fillStyle = fill === CLOTH ? shirt : fill;
        context.fill(outline);
      }
      if (line) {
        context.lineWidth = line;
        context.strokeStyle = color ?? COLORS.line;
        context.stroke(outline);
      }
    });
    context.restore();
  });
}

/**
 * Draws the print on the trailer's sides.
 *
 * @returns its texture (to be disposed of by the caller)
 */
export function createDrinksService(): THREE.CanvasTexture {
  const { w, h, sharp, left, down, glow } = PRINT;
  const texture = painted(w * sharp, h * sharp, (context) => {
    context.scale(sharp, sharp);
    drawBoards(context);
    const light = context.createRadialGradient(glow.x - left, glow.y, 0, glow.x - left, glow.y, glow.r);
    light.addColorStop(0, glow.from);
    light.addColorStop(1, glow.to);
    context.fillStyle = light;
    context.fillRect(0, 0, w, h);
    [
      { by: down.words, draw: drawBand },
      { by: down.logo, draw: drawDrinksLogo },
      { by: down.figures, draw: drawFigures },
    ].forEach(({ by, draw }) => {
      context.save();
      context.translate(-left, by);
      draw(context);
      context.restore();
    });
  });
  texture.anisotropy = 8;
  return texture;
}
