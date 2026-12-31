/**
 * Draws the figures in the traffic light for people on foot, white on black
 * (the lamp gives them their color): the one who stands and the one who walks.
 *
 * @module
 */

/** The canvas's width and height, and how many units the figures' coordinates count across it. */
const CANVAS = { size: 128, units: 100, black: "#050505", white: "#ffffff" };

/** A point of a figure. */
interface Point {
  /** From the left. */
  x: number;
  /** From the top. */
  y: number;
}

/** A figure: its round head, and its limbs, each a thick line with round ends through some points. */
interface Figure {
  /** The head's middle and radius. */
  head: Point & { r: number };
  /** The limbs, each so thick. */
  limbs: { w: number; line: Point[] }[];
}

/** Who stands: seen from the front, the arms held down, the legs together. */
const STANDING: Figure = {
  head: { x: 50, y: 14, r: 9 },
  limbs: [
    {
      w: 20,
      line: [
        { x: 50, y: 36 },
        { x: 50, y: 56 },
      ],
    },
    {
      w: 8,
      line: [
        { x: 40, y: 32 },
        { x: 33, y: 42 },
        { x: 32, y: 60 },
      ],
    },
    {
      w: 8,
      line: [
        { x: 60, y: 32 },
        { x: 67, y: 42 },
        { x: 68, y: 60 },
      ],
    },
    {
      w: 9.5,
      line: [
        { x: 45, y: 58 },
        { x: 45, y: 93 },
      ],
    },
    {
      w: 9.5,
      line: [
        { x: 55, y: 58 },
        { x: 55, y: 93 },
      ],
    },
  ],
};

/** Who walks: seen from the side, striding out to the left. */
const WALKING: Figure = {
  head: { x: 48, y: 14, r: 9 },
  limbs: [
    {
      w: 18,
      line: [
        { x: 51, y: 35 },
        { x: 53, y: 55 },
      ],
    },
    {
      w: 7.5,
      line: [
        { x: 47, y: 32 },
        { x: 34, y: 44 },
        { x: 25, y: 56 },
      ],
    },
    {
      w: 7.5,
      line: [
        { x: 56, y: 32 },
        { x: 68, y: 44 },
        { x: 73, y: 58 },
      ],
    },
    {
      w: 10,
      line: [
        { x: 51, y: 58 },
        { x: 37, y: 73 },
        { x: 25, y: 92 },
      ],
    },
    {
      w: 10,
      line: [
        { x: 55, y: 58 },
        { x: 64, y: 74 },
        { x: 77, y: 91 },
      ],
    },
  ],
};

/**
 * Draws one of the figures.
 *
 * @param figure - the figure
 * @returns the canvas
 */
function drawFigure(figure: Figure): HTMLCanvasElement {
  const { size, units, black, white } = CANVAS;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    context.scale(size / units, size / units);
    context.fillStyle = black;
    context.fillRect(0, 0, units, units);
    context.fillStyle = white;
    context.strokeStyle = white;
    context.lineCap = "round";
    context.lineJoin = "round";
    const { head, limbs } = figure;
    context.beginPath();
    context.arc(head.x, head.y, head.r, 0, 2 * Math.PI);
    context.fill();
    for (const { w, line } of limbs) {
      context.lineWidth = w;
      context.beginPath();
      for (const { x, y } of line) context.lineTo(x, y);
      context.stroke();
    }
  }
  return canvas;
}

/**
 * Draws the figure that stands (red).
 *
 * @returns the canvas
 */
export function drawStandingFigure(): HTMLCanvasElement {
  return drawFigure(STANDING);
}

/**
 * Draws the figure that walks (green).
 *
 * @returns the canvas
 */
export function drawWalkingFigure(): HTMLCanvasElement {
  return drawFigure(WALKING);
}
