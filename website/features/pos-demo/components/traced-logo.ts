/**
 * Logos traced from pictures as outlines, color by color, and how they are
 * drawn on the prints round the festival tent.
 *
 * @module
 */

/** One color of a logo. */
export interface LogoLayer {
  /** The color. */
  color: string;
  /** Its outlines (SVG path data, even-odd: the holes lie within the shapes). */
  path: string;
  /** How thick a line is drawn along them (they are filled when left out). */
  line?: number;
}

/** A logo: its layers lie one over the other. */
export interface TracedLogo {
  /** How wide its paths reach. */
  width: number;
  /** How high its paths reach. */
  height: number;
  /** Its colors, the lowest first. */
  layers: LogoLayer[];
}

/** A logo at its place on a print. */
export interface PlacedLogo {
  /** The logo. */
  logo: TracedLogo;
  /** Its left edge. */
  x: number;
  /** Its upper edge. */
  y: number;
  /** How wide it is there. */
  w: number;
}

/**
 * Draws a logo on a print, layer over layer.
 *
 * @param context - the canvas to draw on
 * @param placed - the logo and its place
 */
export function drawLogo(context: CanvasRenderingContext2D, placed: PlacedLogo): void {
  const { logo, x, y, w } = placed;
  const scale = w / logo.width;
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  logo.layers.forEach(({ color, path, line }) => {
    const shape = new Path2D(path);
    if (line === undefined) {
      context.fillStyle = color;
      context.fill(shape, "evenodd");
    } else {
      context.strokeStyle = color;
      context.lineWidth = line;
      context.stroke(shape);
    }
  });
  context.restore();
}
