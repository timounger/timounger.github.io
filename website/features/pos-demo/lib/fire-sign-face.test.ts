/**
 * Unit tests for the fire extinguisher sign's face: the extinguisher and its
 * hose, laid out as on the sign in the photo.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { FIRE_SIGN_FACE } from "./fire-sign-face";

const { size, border, body, base, slot, highlights, neck, handle, nozzle, hose } = FIRE_SIGN_FACE;

describe("fire extinguisher sign's face", () => {
  it("is a red square in a white border, everything drawn on the red", () => {
    expect(FIRE_SIGN_FACE.red).not.toBe(FIRE_SIGN_FACE.white);
    expect(border).toBeGreaterThan(0);
    const points = [
      ...hose.points,
      ...nozzle.points,
      ...highlights.flatMap((line) => line.points),
      { x: body.left, y: body.top },
      { x: body.right, y: body.bottom },
      { x: base.x, y: base.y },
      { x: base.x + base.w, y: base.y + base.h },
      { x: handle.x, y: handle.y },
    ];
    for (const p of points) {
      expect(p.x).toBeGreaterThan(border);
      expect(p.x).toBeLessThan(size - border);
      expect(p.y).toBeGreaterThan(border);
      expect(p.y).toBeLessThan(size - border);
    }
  });

  it("draws the extinguisher upright: a base with a slot, the body with a rounded shoulder, two highlights, neck and handle on top", () => {
    // the body taller than wide, its dome above its straight sides
    expect(body.bottom - body.top).toBeGreaterThan(1.5 * (body.right - body.left));
    expect(body.top).toBeLessThan(body.shoulder);
    expect(body.shoulder).toBeLessThan(body.bottom);
    // the base under it, as wide as the body's outline, the slot inside it
    expect(base.y).toBeLessThanOrEqual(body.bottom);
    expect(base.x).toBeCloseTo(body.left - body.w / 2, 0);
    expect(base.x + base.w).toBeCloseTo(body.right + body.w / 2, 0);
    expect(slot.x).toBeGreaterThan(base.x);
    expect(slot.x + slot.w).toBeLessThan(base.x + base.w);
    expect(slot.y).toBeGreaterThan(base.y);
    expect(slot.y + slot.h).toBeLessThan(base.y + base.h);
    // two highlights down the body's left half, the second shorter
    expect(highlights.length).toBe(2);
    for (const line of highlights) {
      for (const p of line.points) {
        expect(p.x).toBeGreaterThan(body.left + body.w / 2);
        expect(p.x).toBeLessThan((body.left + body.right) / 2);
        expect(p.y).toBeLessThan(body.bottom);
      }
    }
    expect(highlights[1].points[1].y).toBeLessThan(highlights[0].points[1].y);
    // the neck in the body's middle up to the handle, wider than it
    const middle = (body.left + body.right) / 2;
    expect(neck.x + neck.w / 2).toBeCloseTo(middle, 0);
    expect(neck.y + neck.h).toBeGreaterThanOrEqual(body.top);
    expect(handle.y + handle.h).toBeCloseTo(neck.y, 0);
    expect(handle.w).toBeGreaterThan(3 * neck.w);
    // the nozzle's stub at the shoulder, out to the left and up
    expect(nozzle.points[1].x).toBeLessThan(body.left);
    expect(nozzle.points[1].y).toBeLessThan(nozzle.points[0].y);
  });

  it("bows the hose from the neck over the handle, round to the right and back down to the body, getting thicker", () => {
    const [first] = hose.points;
    const last = hose.points[hose.points.length - 1];
    expect(first.x).toBeGreaterThanOrEqual(neck.x);
    expect(first.y).toBeGreaterThan(neck.y);
    expect(first.y).toBeLessThan(neck.y + neck.h);
    // over the handle, far out to the right of the body
    expect(Math.min(...hose.points.map((p) => p.y))).toBeLessThan(handle.y - 10);
    expect(Math.max(...hose.points.map((p) => p.x))).toBeGreaterThan(body.right + 40);
    // ending low inside the body
    expect(last.x).toBeGreaterThan(body.left);
    expect(last.x).toBeLessThan(body.right);
    expect(last.y).toBeGreaterThan(body.shoulder + 60);
    expect(last.y).toBeLessThan(base.y);
    expect(hose.w.to).toBeGreaterThan(2 * hose.w.from);
  });
});
