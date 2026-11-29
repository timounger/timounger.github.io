/**
 * The symbols printed beside the Epson printer's feed button and LEDs, and the
 * triangle on its cover-open lever (traced from the photo of the printer), in
 * shares of a square (0 to 1, from the top left). The 3D view paints them into
 * textures, the framed app view draws them as SVG: both look alike.
 *
 * @module
 */

/** A point on a symbol, in shares of its square. */
interface SymbolPoint {
  /** Across. */
  x: number;
  /** Down. */
  y: number;
}

/** A circle on a symbol, in shares of its square. */
interface SymbolCircle extends SymbolPoint {
  /** Radius. */
  r: number;
}

/** What a symbol is made of: open lines, closed outlines, filled shapes, rings and dots. */
export interface SymbolShape {
  /** Lines through their points. */
  lines?: SymbolPoint[][];
  /** Closed outlines. */
  outlines?: SymbolPoint[][];
  /** Filled shapes. */
  fills?: SymbolPoint[][];
  /** Rings (outlined circles). */
  rings?: SymbolCircle[];
  /** Dots (filled circles). */
  dots?: SymbolCircle[];
}

/** Line width of the symbols' lines and rings, in shares of their square. */
export const SYMBOL_LINE = 0.078;

/** The printer's symbols. */
export type PrinterSymbol = "feed" | "paper" | "error" | "power" | "mark";

/** How each of the printer's symbols is drawn. */
export const PRINTER_SYMBOLS: Record<PrinterSymbol, SymbolShape> = {
  // paper feed: a tray open at the top (a bar with its ends bent up), a bold arrow down from it
  feed: {
    lines: [
      [
        { x: 0.1, y: 0.12 },
        { x: 0.1, y: 0.44 },
        { x: 0.9, y: 0.44 },
        { x: 0.9, y: 0.12 },
      ],
    ],
    fills: [
      [
        { x: 0.4, y: 0.3 },
        { x: 0.6, y: 0.3 },
        { x: 0.6, y: 0.58 },
        { x: 0.76, y: 0.58 },
        { x: 0.5, y: 0.9 },
        { x: 0.24, y: 0.58 },
        { x: 0.4, y: 0.58 },
      ],
    ],
  },
  // paper: the roll's end with its core, the roll running down to the right with its round far
  // end, and the sheet coming off it up to the right
  paper: {
    rings: [{ x: 0.32, y: 0.51, r: 0.17 }],
    dots: [{ x: 0.32, y: 0.51, r: 0.05 }],
    lines: [
      [
        { x: 0.17, y: 0.6 },
        { x: 0.44, y: 0.9 },
        { x: 0.55, y: 0.93 },
        { x: 0.66, y: 0.9 },
        { x: 0.75, y: 0.82 },
        { x: 0.78, y: 0.73 },
        { x: 0.74, y: 0.66 },
        { x: 0.6, y: 0.55 },
      ],
      [
        { x: 0.34, y: 0.33 },
        { x: 0.62, y: 0.11 },
        { x: 0.9, y: 0.38 },
        { x: 0.6, y: 0.55 },
      ],
    ],
  },
  // error: an "i", its dot on top and its stem growing broader downwards
  error: {
    dots: [{ x: 0.5, y: 0.17, r: 0.11 }],
    fills: [
      [
        { x: 0.44, y: 0.38 },
        { x: 0.56, y: 0.38 },
        { x: 0.61, y: 0.95 },
        { x: 0.39, y: 0.95 },
      ],
    ],
  },
  // power: a ring with a filled flash in it, reaching from its left edge up, steeply down and
  // out to its right edge
  power: {
    rings: [{ x: 0.5, y: 0.5, r: 0.4 }],
    fills: [
      [
        { x: 0.13, y: 0.53 },
        { x: 0.58, y: 0.2 },
        { x: 0.57, y: 0.6 },
        { x: 0.87, y: 0.47 },
        { x: 0.42, y: 0.8 },
        { x: 0.42, y: 0.43 },
      ],
    ],
  },
  // the lever's triangle, pointing down
  mark: {
    fills: [
      [
        { x: 0.05, y: 0.1 },
        { x: 0.95, y: 0.1 },
        { x: 0.5, y: 0.9 },
      ],
    ],
  },
};

/**
 * Draws a symbol's shapes (the context scaled to its square).
 *
 * @param c - the canvas context
 * @param shape - the symbol's shapes
 */
export function drawSymbol(c: CanvasRenderingContext2D, shape: SymbolShape): void {
  const path = (points: SymbolPoint[], close: boolean): void => {
    c.beginPath();
    points.forEach((p, i) => (i === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y)));
    if (close) c.closePath();
  };
  const circle = ({ x, y, r }: SymbolCircle): void => {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
  };
  for (const points of shape.lines ?? []) {
    path(points, false);
    c.stroke();
  }
  for (const points of shape.outlines ?? []) {
    path(points, true);
    c.stroke();
  }
  for (const points of shape.fills ?? []) {
    path(points, true);
    c.fill();
  }
  for (const ring of shape.rings ?? []) {
    circle(ring);
    c.stroke();
  }
  for (const dot of shape.dots ?? []) {
    circle(dot);
    c.fill();
  }
}

/** An SVG element of a symbol, in its square's shares (the SVG's view box is 0 0 1 1). */
export type SymbolElement =
  { kind: "path"; d: string; filled: boolean } | { kind: "circle"; cx: number; cy: number; r: number; filled: boolean };

/**
 * A symbol as SVG elements, for drawing it as SVG.
 *
 * @param shape - the symbol's shapes
 * @returns the elements, outlines to be stroked, fills to be filled
 */
export function symbolElements(shape: SymbolShape): SymbolElement[] {
  const d = (points: SymbolPoint[], close: boolean): string =>
    points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ") + (close ? " Z" : "");
  return [
    ...(shape.lines ?? []).map((p): SymbolElement => ({ kind: "path", d: d(p, false), filled: false })),
    ...(shape.outlines ?? []).map((p): SymbolElement => ({ kind: "path", d: d(p, true), filled: false })),
    ...(shape.fills ?? []).map((p): SymbolElement => ({ kind: "path", d: d(p, true), filled: true })),
    ...(shape.rings ?? []).map((c): SymbolElement => ({ kind: "circle", cx: c.x, cy: c.y, r: c.r, filled: false })),
    ...(shape.dots ?? []).map((c): SymbolElement => ({ kind: "circle", cx: c.x, cy: c.y, r: c.r, filled: true })),
  ];
}
