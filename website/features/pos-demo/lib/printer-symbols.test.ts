/**
 * Unit tests for the printer's symbols.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { PRINTER_SYMBOLS, symbolElements } from "./printer-symbols";

describe("PRINTER_SYMBOLS", () => {
  it("draws the feed symbol as a tray open at the top with an arrow pointing down below it", () => {
    const [tray] = PRINTER_SYMBOLS.feed.lines ?? [];
    const bar = tray[1].y;
    // the tray's ends rise above its bar
    expect(tray[0].y).toBeLessThan(bar);
    expect(tray[tray.length - 1].y).toBeLessThan(bar);
    // the arrow's tip is its lowest point, well below the bar
    const [arrow] = PRINTER_SYMBOLS.feed.fills ?? [];
    const tip = arrow.reduce((low, p) => (p.y > low.y ? p : low));
    expect(tip.x).toBeCloseTo(0.5, 5);
    expect(tip.y).toBeGreaterThan(bar + 0.3);
  });

  it("draws the error symbol as an i: its dot above its stem, the stem broader at the bottom", () => {
    const [dot] = PRINTER_SYMBOLS.error.dots ?? [];
    const [stem] = PRINTER_SYMBOLS.error.fills ?? [];
    const top = Math.min(...stem.map((p) => p.y));
    expect(dot.y + dot.r).toBeLessThan(top);
    const width = (y: number): number => {
      const xs = stem.filter((p) => Math.abs(p.y - y) < 1e-9).map((p) => p.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(width(Math.max(...stem.map((p) => p.y)))).toBeGreaterThan(width(top));
  });

  it("keeps every symbol within its square", () => {
    for (const [name, shape] of Object.entries(PRINTER_SYMBOLS)) {
      for (const el of symbolElements(shape)) {
        const nums =
          el.kind === "circle"
            ? [el.cx - el.r, el.cx + el.r, el.cy - el.r, el.cy + el.r]
            : el.d.match(/[\d.]+/g)!.map(Number);
        for (const n of nums) {
          expect(n, name).toBeGreaterThanOrEqual(0);
          expect(n, name).toBeLessThanOrEqual(1);
        }
      }
    }
  });
});
