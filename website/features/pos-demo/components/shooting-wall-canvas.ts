/**
 * The pictures in the shooting booth at the fair, drawn after photos of such
 * booths: the yellow wall behind the prizes, with its rows of white clay
 * tubes, flowers and little flags stuck in them, toys in bags and paper
 * targets; and the dots of the cloth dice.
 *
 * @module
 */
import type * as THREE from "three";
import { disc, painted } from "./painted-texture";

/** The wall (cm): how wide and high it is, and how many pixels a centimeter has. */
const WALL = { w: 860, h: 180, scale: 3 };

/** The wall's paint, worn by shots: its ground, paler patches, the specks; the dark wood above `up`. */
const PAINT = {
  ground: "#e2b416",
  band: { h: 22, color: "#d98a1c" },
  patch: { every: 97, w: 58, color: "#ecd98a", h: 28 },
  specks: { count: 700, r: 0.5, color: "#a9924a", across: 137.5, down: 61.8 },
  wood: { up: 150, color: "#3a2417" },
};

/** The dark rails with the white clay tubes: each one's lower edge `up`. */
const RAILS = {
  at: [{ up: 22 }, { up: 51 }, { up: 82 }, { up: 113 }],
  h: 6,
  color: "#26282c",
  tube: { every: 3.3, w: 1.4, h: 4, color: "#f1efe8" },
};

/** The flowers in the lowest tubes: their stems and blossoms. */
const FLOWERS = {
  up: 27,
  every: 7,
  stem: { w: 0.5, h: 12, color: "#3f7d2e" },
  r: 2.4,
  colors: ["#d8407a", "#f2f0e8", "#c62828", "#8a4fb8", "#f2c230"],
};

/** The little flags among them: every so far one, its stripes from the top down. */
const FLAGS = {
  up: 27,
  every: 43,
  from: 20,
  w: 14,
  h: 9,
  pole: { w: 0.5, h: 21, color: "#e8e4d8" },
  looks: [
    ["#1c1c1e", "#c62828", "#f2c230"],
    ["#c62828", "#f4f4f4", "#c62828"],
    ["#2e8b3a", "#f4f4f4", "#c62828"],
    ["#f4f4f4", "#1f4fb4", "#c62828"],
  ],
};

/** The toys in bags hanging over the top rail. */
const BAGS = {
  up: 122,
  every: 19,
  w: 14,
  h: 20,
  header: { h: 5, color: "#f4f0e6" },
  colors: ["#7a2fa8", "#1f7fc4", "#c62857", "#2b2d33", "#2e8b3a", "#e2702c"],
  toy: { r: 3.6, colors: ["#f2c230", "#f4f4f4", "#e86aa0", "#9ed33a"] },
};

/** The paper targets on their black boards, one either side of the middle. */
const TARGETS = {
  at: [{ x: 280 }, { x: 580 }],
  up: 59,
  w: 26,
  h: 21,
  board: "#1c1c1e",
  cards: [{ x: 7 }, { x: 19 }],
  card: { s: 10.5, color: "#f4ece0" },
  rings: [
    { r: 4, color: "#d8604a" },
    { r: 3, color: "#f4ece0" },
    { r: 1.6, color: "#c62828" },
  ],
};

/** The dice's picture: one look beside the other, each `s` pixels square, with five dots. */
const DICE = {
  s: 64,
  looks: [
    { cloth: "#f2c230", dot: "#c62828" },
    { cloth: "#c62828", dot: "#f2c230" },
    { cloth: "#9ed33a", dot: "#c62828" },
  ],
  dots: [
    { x: 16, y: 16 },
    { x: 48, y: 16 },
    { x: 32, y: 32 },
    { x: 16, y: 48 },
    { x: 48, y: 48 },
  ],
  r: 6,
};

/**
 * The wall behind the prizes.
 *
 * @returns its texture
 */
export function createShootingWall(): THREE.CanvasTexture {
  const { w, h, scale } = WALL;
  return painted(w * scale, h * scale, (context) => {
    // from here on in centimeters, up from the wall's lower edge through `box` and `dot`
    context.scale(scale, scale);
    drawPaint(context);
    drawRails(context);
    drawStuck(context);
    drawBags(context);
    drawTargets(context);
  });
}

/**
 * The dice's looks side by side.
 *
 * @returns their texture
 */
export function createDiceDots(): THREE.CanvasTexture {
  const { s, looks, dots, r } = DICE;
  return painted(s * looks.length, s, (context) => {
    looks.forEach(({ cloth, dot: color }, i) => {
      context.fillStyle = cloth;
      context.fillRect(i * s, 0, s, s);
      dots.forEach(({ x, y }) => disc(context, color, i * s + x, y, r));
    });
  });
}

/**
 * Something rectangular on the wall.
 *
 * @param context - the canvas to draw on
 * @param color - its color
 * @param x - its left edge
 * @param up - its lower edge over the wall's
 * @param w - its width
 * @param h - its height
 */
function box(context: CanvasRenderingContext2D, color: string, x: number, up: number, w: number, h: number): void {
  context.fillStyle = color;
  context.fillRect(x, WALL.h - up - h, w, h);
}

/**
 * Something round on the wall.
 *
 * @param context - the canvas to draw on
 * @param color - its color
 * @param x - its middle across
 * @param up - its middle over the wall's lower edge
 * @param r - its radius
 */
function dot(context: CanvasRenderingContext2D, color: string, x: number, up: number, r: number): void {
  disc(context, color, x, WALL.h - up, r);
}

/**
 * The places along the wall of things one `every` so far.
 *
 * @param every - how far from one to the next
 * @param from - where the first one is
 * @returns the places
 */
function along(every: number, from = every / 2): number[] {
  return Array.from({ length: Math.ceil((WALL.w - from) / every) }, (_, i) => from + i * every);
}

/**
 * The worn yellow paint, the orange band at the foot and the dark wood on top.
 *
 * @param context - the canvas to draw on
 */
function drawPaint(context: CanvasRenderingContext2D): void {
  const { ground, band, patch, specks, wood } = PAINT;
  box(context, ground, 0, 0, WALL.w, WALL.h);
  RAILS.at.forEach(({ up }, k) =>
    along(patch.every, ((k + 1) * patch.every) / RAILS.at.length).forEach((x) =>
      box(context, patch.color, x, up, patch.w, patch.h),
    ),
  );
  // (strewn evenly, but in no order to be seen)
  Array.from({ length: specks.count }, (_, i) =>
    dot(context, specks.color, (i * specks.across) % WALL.w, (i * specks.down) % wood.up, specks.r),
  );
  box(context, band.color, 0, 0, WALL.w, band.h);
  box(context, wood.color, 0, wood.up, WALL.w, WALL.h - wood.up);
}

/**
 * The rails with their clay tubes.
 *
 * @param context - the canvas to draw on
 */
function drawRails(context: CanvasRenderingContext2D): void {
  const { at, h, color, tube } = RAILS;
  at.forEach(({ up }) => {
    box(context, color, 0, up, WALL.w, h);
    along(tube.every).forEach((x) => box(context, tube.color, x, up + (h - tube.h) / 2, tube.w, tube.h));
  });
}

/**
 * The flowers and the little flags stuck in the lowest tubes.
 *
 * @param context - the canvas to draw on
 */
function drawStuck(context: CanvasRenderingContext2D): void {
  const { stem, r, colors } = FLOWERS;
  along(FLOWERS.every).forEach((x, i) => {
    box(context, stem.color, x - stem.w / 2, FLOWERS.up, stem.w, stem.h);
    dot(context, colors[i % colors.length], x, FLOWERS.up + stem.h, r);
  });
  const { w, h, pole, looks } = FLAGS;
  along(FLAGS.every, FLAGS.from).forEach((x, i) => {
    const stripes = looks[i % looks.length];
    const top = FLAGS.up + pole.h;
    box(context, pole.color, x, FLAGS.up, pole.w, pole.h);
    stripes.forEach((color, k) =>
      box(context, color, x + pole.w, top - ((k + 1) * h) / stripes.length, w, h / stripes.length),
    );
  });
}

/**
 * The toys in bags.
 *
 * @param context - the canvas to draw on
 */
function drawBags(context: CanvasRenderingContext2D): void {
  const { up, w, h, header, colors, toy } = BAGS;
  along(BAGS.every).forEach((x, i) => {
    box(context, colors[i % colors.length], x - w / 2, up, w, h);
    box(context, header.color, x - w / 2, up + h, w, header.h);
    dot(context, toy.colors[i % toy.colors.length], x, up + h / 2, toy.r);
  });
}

/**
 * The paper targets.
 *
 * @param context - the canvas to draw on
 */
function drawTargets(context: CanvasRenderingContext2D): void {
  const { at, up, w, h, board, cards, card, rings } = TARGETS;
  at.forEach(({ x }) => {
    box(context, board, x - w / 2, up, w, h);
    cards.forEach((place) => {
      const middle = { x: x - w / 2 + place.x, up: up + h / 2 };
      box(context, card.color, middle.x - card.s / 2, middle.up - card.s / 2, card.s, card.s);
      rings.forEach(({ r, color }) => dot(context, color, middle.x, middle.up, r));
    });
  });
}
