/**
 * The petrol station's price sign, drawn after the photo: its prices can be
 * replaced by the current ones.
 *
 * @module
 */
import type * as THREE from "three";
import type { FuelRow } from "../lib/fuel-prices";
import { painted } from "./painted-texture";

/**
 * The petrol station's price sign, as in the photo (canvas pixels, one face
 * of its panel). At the top the `header` (`h` high): white, across it
 * `stripes` slanting up to the right (each `w` wide, `lean`ing that far
 * across over the header's height, beginning `at` these places across), on
 * it the station's `name` in `font`, `color` with an `edge` (`w` wide)
 * round it, slanted by `slant`, its middle `at` this share across. Under it
 * the red `board`: white `rows` in the board's order (a fuel's name left in
 * the `name` font, a line for each of its words, the lines `line` apart; its price right in `font`, the last digit
 * raised and `small`er), each on a `band` of its own with a `gap` between,
 * `pad` from the board's edges (the prices as in the photo). At the bottom the `foot` strip (`h` high, white, its
 * corners `r` round): the `ec` card symbol (a `w` wide box, its left half
 * `blue` with a white "E", its right half `red` with a white "C", in
 * `font`) and beside it the `text` in `textFont`.
 */
const FUEL_PRICES = {
  width: 384,
  height: 814,
  header: {
    h: 270,
    plate: "#ffffff",
    stripe: "#ef7d1a",
    stripes: { w: 70, lean: 250, at: [{ x: 60 }, { x: 170 }, { x: 280 }] },
    name: "bft",
    font: "italic 900 150px Arial Black, Arial, sans-serif",
    color: "#111111",
    edge: { w: 14, color: "#ffffff" },
    at: 0.5,
  },
  board: {
    plate: "#c8281e",
    band: "#1d1d1f",
    color: "#ffffff",
    pad: 16,
    gap: 12,
    font: "bold 64px Courier New, monospace",
    name: "bold 30px Arial, sans-serif",
    line: 30,
    small: 0.6,
    rows: [
      { fuel: ["Diesel"], price: "1.73", last: "9" },
      { fuel: ["Super", "E10"], price: "1.83", last: "9" },
      { fuel: ["Super"], price: "1.89", last: "9" },
      { fuel: ["Super", "Plus"], price: "1.98", last: "9" },
    ],
  },
  foot: {
    h: 84,
    plate: "#ffffff",
    r: 8,
    ec: { w: 76, blue: "#1c4fa1", red: "#d2232a", color: "#ffffff", font: "bold 40px Arial, sans-serif" },
    text: "24h Tankautomat",
    textFont: "bold 30px Arial, sans-serif",
    color: "#111111",
  },
};

/** The price sign. */
export interface FuelSign {
  /** Its face. */
  texture: THREE.CanvasTexture;
  /**
   * Writes other prices on it.
   *
   * @param rows - its lines
   */
  show: (rows: readonly FuelRow[]) => void;
}

/**
 * Draws the petrol station's price sign (see {@link FUEL_PRICES}).
 *
 * @param context - the canvas to draw on
 * @param rows - its lines
 */
function drawSign(context: CanvasRenderingContext2D, rows: readonly FuelRow[]): void {
  const { width, height, header, board, foot } = FUEL_PRICES;
  // the header: white, orange stripes slanting up to the right, the name on them
  context.fillStyle = header.plate;
  context.fillRect(0, 0, width, header.h);
  context.save();
  context.beginPath();
  context.rect(0, 0, width, header.h);
  context.clip();
  context.fillStyle = header.stripe;
  for (const stripe of header.stripes.at) {
    context.beginPath();
    context.moveTo(stripe.x, header.h);
    context.lineTo(stripe.x + header.stripes.w, header.h);
    context.lineTo(stripe.x + header.stripes.w + header.stripes.lean, 0);
    context.lineTo(stripe.x + header.stripes.lean, 0);
    context.closePath();
    context.fill();
  }
  context.restore();
  context.font = header.font;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineJoin = "round";
  context.lineWidth = header.edge.w;
  context.strokeStyle = header.edge.color;
  context.strokeText(header.name, width * header.at, header.h / 2, width - 2 * board.pad);
  context.fillStyle = header.color;
  context.fillText(header.name, width * header.at, header.h / 2, width - 2 * board.pad);
  // the board: a dark band for each fuel, its name left, its price right
  const boardTop = header.h;
  const boardH = height - header.h - foot.h - board.pad;
  context.fillStyle = board.plate;
  context.fillRect(0, boardTop, width, height - boardTop);
  const row = (boardH - 2 * board.pad - (rows.length - 1) * board.gap) / rows.length;
  rows.forEach(({ fuel, price, last }, k) => {
    const top = boardTop + board.pad + k * (row + board.gap);
    const middle = top + row / 2;
    context.fillStyle = board.band;
    context.fillRect(board.pad, top, width - 2 * board.pad, row);
    context.fillStyle = board.color;
    context.textAlign = "left";
    context.font = board.name;
    fuel.forEach((word, i) => {
      const y = middle + (i - (fuel.length - 1) / 2) * board.line;
      context.fillText(word, 2 * board.pad, y, width / 2 - 2 * board.pad);
    });
    // the price at the right, its last digit raised and smaller
    context.textAlign = "right";
    context.font = board.font;
    context.save();
    context.translate(width - 2 * board.pad, top + row * board.small * board.small);
    context.scale(board.small, board.small);
    context.fillText(last, 0, 0);
    const lastWidth = context.measureText(last).width * board.small;
    context.restore();
    context.fillText(price, width - 2 * board.pad - lastWidth, middle, width / 2 - lastWidth);
  });
  // the foot strip: the card symbol and the text
  const footTop = height - foot.h - board.pad;
  const footW = width - 2 * board.pad;
  context.fillStyle = foot.plate;
  context.beginPath();
  context.roundRect(board.pad, footTop, footW, foot.h, foot.r);
  context.fill();
  const ecX = 2 * board.pad;
  const ecH = foot.h - 2 * board.pad;
  const ecY = footTop + board.pad;
  context.font = foot.ec.font;
  context.textAlign = "center";
  [
    { letter: "E", color: foot.ec.blue },
    { letter: "C", color: foot.ec.red },
  ].forEach((half, i) => {
    const x = ecX + (i * foot.ec.w) / 2;
    context.fillStyle = half.color;
    context.fillRect(x, ecY, foot.ec.w / 2, ecH);
    context.fillStyle = foot.ec.color;
    context.fillText(half.letter, x + foot.ec.w / 2 / 2, ecY + ecH / 2, foot.ec.w / 2);
  });
  context.fillStyle = foot.color;
  context.font = foot.textFont;
  context.textAlign = "left";
  const textX = ecX + foot.ec.w + board.pad / 2;
  context.fillText(foot.text, textX, footTop + foot.h / 2, board.pad + footW - textX - board.pad / 2);
}

/**
 * The petrol station's price sign, first with the prices as in the photo.
 *
 * @returns the sign (its texture to be disposed of by the caller)
 */
export function createFuelSign(): FuelSign {
  const { width, height, board } = FUEL_PRICES;
  const texture = painted(width, height, (context) => drawSign(context, board.rows));
  return {
    texture,
    show: (rows) => {
      const context = texture.image.getContext("2d");
      if (context) drawSign(context, rows);
      texture.needsUpdate = true;
    },
  };
}
