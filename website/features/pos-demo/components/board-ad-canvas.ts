/**
 * Draws what stands on each side of the three-sided board on the lawn: that
 * the space for an ad is free.
 *
 * @module
 */
import type * as THREE from "three";
import { painted } from "./painted-texture";

/** The sign (canvas pixels): its ground, the frame round it `in` from its edge, its lines (`y`: their middle). */
const SIGN = {
  width: 1280,
  height: 656,
  ground: "#ffffff",
  frame: { in: 28, w: 10, color: "#1f4e8c" },
  room: 1120,
  lines: [
    { text: "Hier könnte", y: 170, font: "bold 130px Arial, sans-serif", color: "#15181c" },
    { text: "Ihre Werbung", y: 335, font: "bold 170px Arial, sans-serif", color: "#1f4e8c" },
    { text: "stehen!", y: 500, font: "bold 130px Arial, sans-serif", color: "#15181c" },
  ],
};

/** What filters it when it is seen at a slant. */
const ANISOTROPY = 8;

/**
 * Draws the sign.
 *
 * @returns its texture (to be disposed of by the caller)
 */
export function createBoardAd(): THREE.CanvasTexture {
  const { width, height, ground, frame, room, lines } = SIGN;
  const texture = painted(width, height, (context) => {
    context.fillStyle = ground;
    context.fillRect(0, 0, width, height);
    context.strokeStyle = frame.color;
    context.lineWidth = frame.w;
    context.strokeRect(frame.in, frame.in, width - 2 * frame.in, height - 2 * frame.in);
    context.textAlign = "center";
    context.textBaseline = "middle";
    lines.forEach(({ text, y, font, color }) => {
      context.font = font;
      context.fillStyle = color;
      context.fillText(text, width / 2, y, room);
    });
  });
  texture.anisotropy = ANISOTROPY;
  return texture;
}
