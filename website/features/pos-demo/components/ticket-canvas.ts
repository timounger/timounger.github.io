/**
 * What is printed on the fair's ticket booths: the carousel booth's walls with
 * a colorful night sky and its band with "KASSE", the railway hut's sign and
 * the notice about the chips inside.
 *
 * @module
 */
import type * as THREE from "three";
import { TICKET_SIGNS } from "../lib/festival-ticket-booths";
import { disc, painted } from "./painted-texture";
import { seededRandom } from "./wood-grain-canvas";

/** How many pixels a unit of the sheet has. */
const SHARP = 2;

/** The booth's wall (units): the sky's colors from the top, glowing clouds on it, stars, planets, the warning stripes at both edges. */
const SKY = {
  ground: ["#2a1660", "#3b2f9c", "#1f4fb4", "#7a2fa8"],
  clouds: [
    { x: 210, y: 70, r: 120, color: "216, 64, 150" },
    { x: 70, y: 150, r: 110, color: "70, 130, 240" },
    { x: 240, y: 220, r: 120, color: "60, 190, 240" },
    { x: 80, y: 280, r: 110, color: "230, 60, 90" },
    { x: 220, y: 370, r: 130, color: "240, 110, 150" },
    { x: 40, y: 400, r: 80, color: "60, 150, 240" },
  ],
  strength: 0.85,
  stars: { seed: 5, count: 90, r: 1.6, color: "#ffffff" },
  planets: [
    { x: 196, y: 130, r: 26, color: "#f08a3c", shade: "#b4502a" },
    { x: 96, y: 330, r: 36, color: "#5fc4f0", shade: "#2b6fb8" },
    { x: 226, y: 300, r: 14, color: "#f2d24a", shade: "#c0902a" },
  ],
  ring: { x: 196, y: 130, rx: 44, ry: 10, turn: -0.35, color: "#ffe2b0", w: 4 },
  stripes: { w: 20, to: 190, every: 24, lean: 14, yellow: "#f4c81a", black: "#17151c" },
};

/** The writing: on the band, on the hut's sign, on the notice (units from each one's corner). */
const WRITING = {
  band: { ground: ["#3a1c86", "#7a2fa8", "#3a1c86"], text: "KASSE", font: "italic bold 62px Arial, sans-serif" },
  ink: "#f6f0ff",
  edge: { color: "#20104a", w: 9 },
  sign: { ground: "#fdf8ee", edge: "#b8252b", w: 6, text: "KASSE", font: "bold 42px Georgia, serif" },
  notice: {
    ground: "#fffdf4",
    edge: "#b8252b",
    w: 6,
    ink: "#22201e",
    lines: [
      { text: "Fahrchips", y: 34, font: "bold 28px Arial, sans-serif" },
      { text: "hier an der Kasse", y: 60, font: "15px Arial, sans-serif" },
      { text: "Bitte Kleingeld", y: 176, font: "bold 16px Arial, sans-serif" },
      { text: "bereithalten", y: 198, font: "bold 16px Arial, sans-serif" },
    ],
    chips: [
      { x: 44, y: 116, r: 24, color: "#e0b020" },
      { x: 84, y: 116, r: 24, color: "#c8282f" },
      { x: 124, y: 116, r: 24, color: "#2a5cc0" },
    ],
    hole: { r: 15, color: "#ffffff" },
    mark: { text: "1", font: "bold 22px Arial, sans-serif" },
  },
};

/**
 * The booth's wall.
 *
 * @param context - the canvas to draw on, its corner at the wall's
 */
function drawSky(context: CanvasRenderingContext2D): void {
  const { w, h } = TICKET_SIGNS.wall;
  const { ground, clouds, strength, stars, planets, ring, stripes } = SKY;
  const sky = context.createLinearGradient(0, 0, 0, h);
  ground.forEach((color, i) => sky.addColorStop(i / (ground.length - 1), color));
  context.fillStyle = sky;
  context.fillRect(0, 0, w, h);
  clouds.forEach(({ x, y, r, color }) => {
    const glow = context.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(${color}, ${strength})`);
    glow.addColorStop(1, `rgba(${color}, 0)`);
    context.fillStyle = glow;
    context.fillRect(0, 0, w, h);
  });
  const random = seededRandom(stars.seed);
  Array.from({ length: stars.count }, () => {
    disc(context, stars.color, random() * w, random() * h, stars.r * random());
  });
  planets.forEach(({ x, y, r, color, shade }) => {
    const ball = context.createRadialGradient(x - r / 2, y - r / 2, 0, x, y, r);
    ball.addColorStop(0, color);
    ball.addColorStop(1, shade);
    context.fillStyle = ball;
    context.beginPath();
    context.arc(x, y, r, 0, 2 * Math.PI);
    context.fill();
  });
  context.strokeStyle = ring.color;
  context.lineWidth = ring.w;
  context.beginPath();
  context.ellipse(ring.x, ring.y, ring.rx, ring.ry, ring.turn, 0, 2 * Math.PI);
  context.stroke();
  [0, w - stripes.w].forEach((x) => {
    context.save();
    context.beginPath();
    context.rect(x, 0, stripes.w, stripes.to);
    context.clip();
    context.fillStyle = stripes.yellow;
    context.fillRect(x, 0, stripes.w, stripes.to);
    context.fillStyle = stripes.black;
    Array.from({ length: Math.ceil(stripes.to / stripes.every) + 1 }, (_, i) => i * stripes.every).forEach((y) => {
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + stripes.w, y - stripes.lean);
      context.lineTo(x + stripes.w, y - stripes.lean + stripes.every / 2);
      context.lineTo(x, y + stripes.every / 2);
      context.fill();
    });
    context.restore();
  });
}

/**
 * The band round the booth's top.
 *
 * @param context - the canvas to draw on, its corner at the band's
 */
function drawBand(context: CanvasRenderingContext2D): void {
  const { w, h } = TICKET_SIGNS.band;
  const { band, ink, edge } = WRITING;
  const ground = context.createLinearGradient(0, 0, w, 0);
  band.ground.forEach((color, i) => ground.addColorStop(i / (band.ground.length - 1), color));
  context.fillStyle = ground;
  context.fillRect(0, 0, w, h);
  context.font = band.font;
  context.strokeStyle = edge.color;
  context.lineWidth = edge.w;
  context.strokeText(band.text, w / 2, h / 2);
  context.fillStyle = ink;
  context.fillText(band.text, w / 2, h / 2);
}

/**
 * A sign's ground with a line round it.
 *
 * @param context - the canvas to draw on, its corner at the sign's
 * @param size - how big the sign is
 * @param size.w - across
 * @param size.h - down
 * @param look - its ground, its line's color and how wide that is
 * @param look.ground - the ground
 * @param look.edge - the line's color
 * @param look.w - how wide it is
 */
function framed(
  context: CanvasRenderingContext2D,
  size: { w: number; h: number },
  look: { ground: string; edge: string; w: number },
): void {
  context.fillStyle = look.ground;
  context.fillRect(0, 0, size.w, size.h);
  context.strokeStyle = look.edge;
  context.lineWidth = look.w;
  context.strokeRect(look.w / 2, look.w / 2, size.w - look.w, size.h - look.w);
}

/**
 * The hut's sign.
 *
 * @param context - the canvas to draw on, its corner at the sign's
 */
function drawSign(context: CanvasRenderingContext2D): void {
  const { sign } = WRITING;
  const size = TICKET_SIGNS.sign;
  framed(context, size, sign);
  context.fillStyle = sign.edge;
  context.font = sign.font;
  context.fillText(sign.text, size.w / 2, size.h / 2);
}

/**
 * The notice about the chips.
 *
 * @param context - the canvas to draw on, its corner at the notice's
 */
function drawNotice(context: CanvasRenderingContext2D): void {
  const { notice } = WRITING;
  const size = TICKET_SIGNS.notice;
  framed(context, size, notice);
  context.fillStyle = notice.ink;
  notice.lines.forEach(({ text, y, font }) => {
    context.font = font;
    context.fillText(text, size.w / 2, y);
  });
  context.font = notice.mark.font;
  notice.chips.forEach(({ x, y, r, color }) => {
    disc(context, color, x, y, r);
    disc(context, notice.hole.color, x, y, notice.hole.r);
    context.fillStyle = color;
    context.fillText(notice.mark.text, x, y);
  });
}

/**
 * Draws the ticket booths' prints.
 *
 * @returns their texture (to be disposed of by the caller)
 */
export function createTicketSigns(): THREE.CanvasTexture {
  const { size, wall, band, sign, notice } = TICKET_SIGNS;
  const texture = painted(size.w * SHARP, size.h * SHARP, (context) => {
    context.scale(SHARP, SHARP);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    [
      { at: wall, draw: drawSky },
      { at: band, draw: drawBand },
      { at: sign, draw: drawSign },
      { at: notice, draw: drawNotice },
    ].forEach(({ at, draw }) => {
      context.save();
      context.translate(at.x, at.y);
      draw(context);
      context.restore();
    });
  });
  texture.anisotropy = 8;
  return texture;
}
