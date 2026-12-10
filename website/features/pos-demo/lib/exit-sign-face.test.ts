/**
 * Unit tests for the emergency exit sign's face: the running figure, the arrow
 * pointing down and the door, laid out as on the signs in the tent.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { EXIT_SIGN_FACE } from "./exit-sign-face";

const { width, height, head, strokes, arrow, door } = EXIT_SIGN_FACE;
const figure = strokes.flatMap((stroke) => stroke.points);
const arrowPoints = [...arrow.head, { x: arrow.shaft.x - arrow.shaft.w / 2, y: arrow.shaft.from }];

describe("emergency exit sign's face", () => {
  it("shows, as in the photo, a running figure, then an arrow pointing down, then a filled door", () => {
    // all on the face
    for (const p of [...figure, ...arrowPoints, ...door]) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(width);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(height);
    }
    // left to right: the figure, the arrow, the door
    const arrowLeft = Math.min(...arrowPoints.map((p) => p.x));
    const arrowRight = Math.max(...arrow.head.map((p) => p.x));
    for (const p of figure) expect(p.x).toBeLessThan(arrowLeft);
    expect(head.x + head.r).toBeLessThan(arrowLeft);
    for (const p of door) expect(p.x).toBeGreaterThan(arrowRight);
  });

  it("points the arrow straight down: a shaft from the top, the head's tip below it in its middle", () => {
    const tip = arrow.head.reduce((a, b) => (b.y > a.y ? b : a));
    expect(tip.y).toBeGreaterThan(arrow.shaft.to);
    expect(tip.x).toBeCloseTo(arrow.shaft.x, 5);
    expect(arrow.shaft.to).toBeGreaterThan(arrow.shaft.from + height / 4);
    const base = arrow.head.filter((p) => p !== tip);
    for (const p of base) expect(p.y).toBeCloseTo(arrow.shaft.to, 5);
    expect(Math.abs(base[0].x - base[1].x)).toBeGreaterThan(3 * arrow.shaft.w);
  });

  it("fills the door, tall, on the right", () => {
    const ys = door.map((p) => p.y);
    expect(door.length).toBe(4);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.6 * height);
    expect(Math.min(...door.map((p) => p.x))).toBeGreaterThan(0.7 * width);
  });

  it("draws the figure in thick blocky limbs, running towards the door: its head forward, its back leg stretched behind", () => {
    for (const stroke of strokes) expect(stroke.w).toBeGreaterThanOrEqual(10);
    expect(EXIT_SIGN_FACE.cap).toBe("butt");
    expect(strokes.length).toBe(5);
    const middle = figure.reduce((sum, p) => sum + p.x, 0) / figure.length;
    expect(head.x).toBeGreaterThan(middle);
    expect(head.y).toBeLessThan(Math.min(...figure.map((p) => p.y)));
    // the back leg's foot the furthest back, the front leg's foot the lowest
    const back = Math.min(...figure.map((p) => p.x));
    const low = figure.reduce((a, b) => (b.y > a.y ? b : a));
    expect(back).toBeLessThan(head.x - 3 * head.r);
    expect(low.x).toBeGreaterThan(back + 4 * head.r);
    expect(low.y).toBeGreaterThan(0.85 * height);
  });
});
