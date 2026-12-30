/**
 * Drawing textures on a canvas: what the prints on the trailers and the fair
 * outside the festival tent share.
 *
 * @module
 */
import * as THREE from "three";

/**
 * Draws on a canvas and makes a texture of it.
 *
 * @param width - the canvas's width
 * @param height - its height
 * @param draw - draws on it
 * @returns the texture
 */
export function painted(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * A filled circle.
 *
 * @param context - the canvas to draw on
 * @param color - its color
 * @param x - its middle across
 * @param y - its middle down
 * @param r - its radius
 */
export function disc(context: CanvasRenderingContext2D, color: string, x: number, y: number, r: number): void {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, r, 0, 2 * Math.PI);
  context.fill();
}
