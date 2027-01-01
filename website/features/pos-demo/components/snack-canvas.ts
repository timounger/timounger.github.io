/**
 * What is drawn at the snack bar "Peters Snackwelt": the gingerbread hearts,
 * the panels under its counter, the cards at the bins and the board with what
 * there is, all on one picture; and the popcorn in its bags.
 *
 * @module
 */
import type * as THREE from "three";
import { SNACK_SIGNS } from "../lib/festival-snack-bar";
import { disc, painted } from "./painted-texture";
import { seededRandom } from "./wood-grain-canvas";

/** The colors. */
const COLORS = {
  bread: "#7a3f1d",
  crust: "#5c2c12",
  icing: "#fff8ee",
  pink: "#e0479e",
  deep: "#a81f6c",
  yellow: "#f6c634",
  frame: "#1c9a8d",
  paper: "#fdfbf4",
  ink: "#33241c",
};

/** A heart in a square of a hundred units. */
const HEART =
  "M50 93 C18 68 4 48 4 29 C4 13 16 5 28 5 C38 5 46 11 50 20 C54 11 62 5 72 5 C84 5 96 13 96 29 C96 48 82 68 50 93Z";

/** The hearts: the color of the icing round each and what is written on it, line by line. */
const HEARTS = [
  { edge: "#f4f4f4", lines: ["Ich liebe", "Dich"] },
  { edge: "#e65aa6", lines: ["Mein", "Schatz"] },
  { edge: "#49b36b", lines: ["Für die", "Beste"] },
  { edge: "#f0b429", lines: ["Du bist", "süß"] },
  { edge: "#3f8fd2", lines: ["Schönster", "Papa"] },
  { edge: "#e2503f", lines: ["Gruß vom", "Fest"] },
];

/** How a heart is drawn, in its hundred units: the icing's dots (how long and how far apart, how big), the lettering. */
const ICING = { dash: 0.1, every: 7.4, r: 3.1, size: 16, line: 17, middle: 41, room: 66 };

/** What is written on the cards at the bins, as they lie in `festival-snack-bar`. */
const CARDS = { texts: ["Mandeln", "Popcorn", "Nougat", "Cashews", "Magenbrot"], room: 180 };

/** The board before the stand: its heading and what there is (pixels, from its upper left corner). */
const MENU = {
  title: { text: "Leckereien", y: 62, size: 46 },
  items: ["Popcorn", "Zuckerwatte", "Gebrannte Mandeln", "Lebkuchenherzen", "Liebesäpfel", "Magenbrot", "Eis"],
  from: 136,
  every: 52,
  size: 28,
  room: 250,
};

/** The panel under the counter (pixels, from its upper left corner): its frame, the shield, the heart on it. */
const PANEL = {
  edge: 14,
  shield:
    "M150 50 Q190 74 230 46 Q320 20 410 46 Q450 74 490 50 Q470 96 498 140 Q470 186 490 230 Q450 208 410 236 Q320 258 230 236 Q190 208 150 230 Q170 186 142 140 Q170 96 150 50Z",
  heart: { x: 320, y: 142, s: 150, which: 0 },
  sweets: [
    { x: 205, y: 120, r: 15 },
    { x: 222, y: 168, r: 11 },
    { x: 436, y: 112, r: 11 },
    { x: 430, y: 166, r: 15 },
  ],
};

/** The popcorn (canvas pixels): puffs of a few round blobs each, strewn all over. */
const POPCORN = {
  size: 512,
  seed: 5,
  ground: "#c99a4e",
  puffs: 620,
  blobs: 5,
  r: { min: 7, max: 13 },
  spread: 11,
  shadow: { x: 2, y: 4 },
  colors: ["#fff3d0", "#f8e2ac", "#fdeec4", "#eecb85", "#fff9e6"],
  shade: "rgba(140, 90, 30, 0.35)",
};

/**
 * Draws a gingerbread heart.
 *
 * @param context - the canvas to draw on
 * @param which - which of them
 * @param at - its middle and size
 * @param at.x - its middle across
 * @param at.y - its middle down
 * @param at.s - how big it is
 */
function drawHeart(context: CanvasRenderingContext2D, which: number, { x, y, s }: { x: number; y: number; s: number }) {
  const { edge, lines } = HEARTS[which];
  const units = 100;
  const heart = new Path2D(HEART);
  context.save();
  context.translate(x - s / 2, y - s / 2);
  context.scale(s / units, s / units);
  context.fillStyle = COLORS.bread;
  context.fill(heart);
  context.strokeStyle = COLORS.crust;
  context.lineWidth = 2;
  context.stroke(heart);
  // the icing: dots along a smaller heart, drawn as a dashed line of round caps
  context.save();
  const small = 0.86;
  context.translate((units * (1 - small)) / 2, (units * (1 - small)) / 2);
  context.scale(small, small);
  context.strokeStyle = edge;
  context.lineWidth = ICING.r * 2;
  context.lineCap = "round";
  context.setLineDash([ICING.dash, ICING.every]);
  context.stroke(heart);
  context.restore();
  context.fillStyle = COLORS.icing;
  context.font = `italic bold ${ICING.size}px Georgia, serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  lines.forEach((line, i) =>
    context.fillText(line, units / 2, ICING.middle + (i - (lines.length - 1) / 2) * ICING.line, ICING.room),
  );
  context.restore();
}

/**
 * The panel under the counter.
 *
 * @param context - the canvas to draw on, its origin at the panel's upper left corner
 * @param w - how wide it is
 * @param h - how high it is
 */
function drawPanel(context: CanvasRenderingContext2D, w: number, h: number): void {
  const { edge, shield, heart, sweets } = PANEL;
  context.fillStyle = COLORS.frame;
  context.fillRect(0, 0, w, h);
  context.fillStyle = COLORS.yellow;
  context.fillRect(edge, edge, w - 2 * edge, h - 2 * edge);
  const outline = new Path2D(shield);
  context.fillStyle = COLORS.pink;
  context.fill(outline);
  context.strokeStyle = COLORS.deep;
  context.lineWidth = 5;
  context.stroke(outline);
  sweets.forEach(({ x, y, r }, i) => {
    disc(context, HEARTS[i + 1].edge, x, y, r);
    disc(context, COLORS.icing, x, y, r / 2);
  });
  drawHeart(context, heart.which, heart);
}

/**
 * The board with what there is.
 *
 * @param context - the canvas to draw on, its origin at the board's upper left corner
 * @param w - how wide it is
 * @param h - how high it is
 */
function drawMenu(context: CanvasRenderingContext2D, w: number, h: number): void {
  const { title, items, from, every, size, room } = MENU;
  context.fillStyle = COLORS.yellow;
  context.fillRect(0, 0, w, h);
  context.fillStyle = COLORS.deep;
  context.font = `italic bold ${title.size}px Georgia, serif`;
  context.fillText(title.text, w / 2, title.y, room);
  context.fillStyle = COLORS.ink;
  context.font = `bold ${size}px Arial, sans-serif`;
  items.forEach((item, i) => context.fillText(item, w / 2, from + i * every, room));
}

/**
 * Draws all the stand's signs, as `SNACK_SIGNS` places them.
 *
 * @returns the texture, clear round the hearts (to be disposed of by the caller)
 */
export function createSnackSigns(): THREE.CanvasTexture {
  const { size, hearts, panel, cards, menu } = SNACK_SIGNS;
  const sharp = 8;
  const at = (context: CanvasRenderingContext2D, { x, y }: { x: number; y: number }, draw: () => void): void => {
    context.save();
    context.translate(x, y);
    draw();
    context.restore();
  };
  const texture = painted(size.w, size.h, (context) => {
    HEARTS.forEach((_, i) =>
      drawHeart(context, i, {
        x: ((i % hearts.columns) + 1 / 2) * hearts.w,
        y: (Math.floor(i / hearts.columns) + 1 / 2) * hearts.h,
        s: hearts.h,
      }),
    );
    context.textAlign = "center";
    context.textBaseline = "middle";
    at(context, panel, () => drawPanel(context, panel.w, panel.h));
    at(context, menu, () => drawMenu(context, menu.w, menu.h));
    CARDS.texts.forEach((text, i) => {
      const y = cards.y + i * cards.every;
      context.fillStyle = COLORS.paper;
      context.fillRect(cards.x, y, cards.w, cards.h);
      context.fillStyle = COLORS.deep;
      context.font = "italic bold 38px Georgia, serif";
      context.fillText(text, cards.x + cards.w / 2, y + cards.h / 2, CARDS.room);
    });
  });
  texture.anisotropy = sharp;
  return texture;
}

/**
 * Draws popcorn close together.
 *
 * @returns the texture (to be disposed of by the caller)
 */
export function createPopcorn(): THREE.CanvasTexture {
  const { size, seed, ground, puffs, blobs, r, spread, shadow, colors, shade } = POPCORN;
  const random = seededRandom(seed);
  return painted(size, size, (context) => {
    context.fillStyle = ground;
    context.fillRect(0, 0, size, size);
    Array.from({ length: puffs }, () => {
      const [x, y] = [random() * size, random() * size];
      disc(context, shade, x + shadow.x, y + shadow.y, r.max + spread / 2);
      Array.from({ length: blobs }, () => {
        const color = colors[Math.floor(random() * colors.length)];
        const by = { x: (random() - 1 / 2) * 2 * spread, y: (random() - 1 / 2) * 2 * spread };
        disc(context, color, x + by.x, y + by.y, r.min + random() * (r.max - r.min));
      });
    });
  });
}
