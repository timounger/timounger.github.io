/**
 * The sign on the senior citizens' home's white end, drawn after the photo of
 * it: the operator's blue sail with two small figures, "Evangelische
 * Heimstiftung" beside it, "Amalien-Residenz" below. Only the sign itself,
 * nothing round it: the plaster shows.
 *
 * @module
 */
import type * as THREE from "three";
import { disc, painted } from "./painted-texture";

/** The sign, in the canvas's pixels. */
const SIGN = {
  w: 2200,
  h: 560,
  blue: "#0f9bd8",
  // (the sail, a white band left out of it: the one figure's shoulder and the curve round its head)
  sail: "M2 308 L416 0 L416 84 C345 84 300 125 302 180 L274 180 L274 206 L416 212 L416 334 C310 272 150 280 2 308Z",
  heads: [
    { x: 380, y: 147, r: 37 },
    { x: 484, y: 147, r: 37 },
  ],
  lines: [
    { text: "Evangelische Heimstiftung", x: 452, y: 312, w: 1738, size: 148, font: "400", color: "#85898f" },
    { text: "Amalien-Residenz", x: 432, y: 522, w: 1248, size: 148, font: "600", color: "#4c4f55" },
  ],
  face: "'Segoe UI', 'Open Sans', Arial, sans-serif",
  sharp: 8,
};

/**
 * Draws the sign.
 *
 * @returns its texture, clear where nothing is written (to be disposed of by the caller)
 */
export function createResidenceSign(): THREE.CanvasTexture {
  const { w, h, blue, sail, heads, lines, face, sharp } = SIGN;
  const texture = painted(w, h, (context) => {
    context.fillStyle = blue;
    context.fill(new Path2D(sail));
    heads.forEach(({ x, y, r }) => disc(context, blue, x, y, r));
    context.textBaseline = "alphabetic";
    lines.forEach((line) => {
      context.save();
      context.font = `${line.font} ${line.size}px ${face}`;
      context.fillStyle = line.color;
      context.translate(line.x, line.y);
      // (as wide as on the wall, whatever font there is)
      context.scale(line.w / context.measureText(line.text).width, 1);
      context.fillText(line.text, 0, 0);
      context.restore();
    });
  });
  texture.anisotropy = sharp;
  return texture;
}
