/**
 * Draws a solar panel seen from before it: black cells with cut corners side
 * by side, thin silver lines along them, a light gap between them and the
 * aluminum frame round all.
 *
 * @module
 */
import type * as THREE from "three";
import { painted } from "./painted-texture";

/** The panel (pixels): its frame, the cells across and down, the lines on each. */
const PANEL = {
  width: 1024,
  height: 640,
  frame: { w: 14, color: "#b4b9bd" },
  ground: "#8b949c",
  cells: { across: 10, down: 6, gap: 4, cut: 13, from: "#182338", to: "#080c15" },
  lines: { count: 3, w: 2.5, color: "#a7b0b8" },
  fingers: { count: 16, w: 1, color: "rgba(150, 165, 185, 0.22)" },
};

/** What filters it when it is seen at a slant. */
const ANISOTROPY = 8;

/**
 * One cell, from its upper left corner.
 *
 * @param context - the canvas to draw on
 * @param w - how wide it is
 * @param h - how high it is
 */
function drawCell(context: CanvasRenderingContext2D, w: number, h: number): void {
  const { cells, lines, fingers } = PANEL;
  const { cut } = cells;
  const shade = context.createLinearGradient(0, 0, w, h);
  shade.addColorStop(0, cells.from);
  shade.addColorStop(1, cells.to);
  context.fillStyle = shade;
  context.fill(
    new Path2D(`M${cut} 0 H${w - cut} L${w} ${cut} V${h - cut} L${w - cut} ${h} H${cut} L0 ${h - cut} V${cut} Z`),
  );
  context.fillStyle = fingers.color;
  for (let k = 1; k < fingers.count; k++) context.fillRect((k * w) / fingers.count, 0, fingers.w, h);
  context.fillStyle = lines.color;
  for (let k = 0; k < lines.count; k++) context.fillRect(0, ((k + 1 / 2) * h) / lines.count, w, lines.w);
}

/**
 * Draws a solar panel.
 *
 * @returns its texture (to be disposed of by the caller)
 */
export function createSolarPanel(): THREE.CanvasTexture {
  const { width, height, frame, ground, cells } = PANEL;
  const texture = painted(width, height, (context) => {
    context.fillStyle = frame.color;
    context.fillRect(0, 0, width, height);
    context.fillStyle = ground;
    context.fillRect(frame.w, frame.w, width - 2 * frame.w, height - 2 * frame.w);
    const [w, h] = [(width - 2 * frame.w) / cells.across, (height - 2 * frame.w) / cells.down];
    for (let k = 0; k < cells.across * cells.down; k++) {
      context.save();
      context.translate(
        frame.w + (k % cells.across) * w + cells.gap / 2,
        frame.w + Math.floor(k / cells.across) * h + cells.gap / 2,
      );
      drawCell(context, w - cells.gap, h - cells.gap);
      context.restore();
    }
  });
  texture.anisotropy = ANISOTROPY;
  return texture;
}
