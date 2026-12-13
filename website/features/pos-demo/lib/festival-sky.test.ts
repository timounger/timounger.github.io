/**
 * Tests for the sky over the festival tent.
 *
 * @module
 */

import { describe, expect, it } from "vitest";
import { SKY, skySpot, skyStretch } from "./festival-sky";

describe("festival sky", () => {
  it("finds a direction's spot in the picture: straight up at the top, the horizon half way down", () => {
    expect(skySpot({ x: 0, y: 5, z: 0 }).v).toBeCloseTo(0, 5);
    expect(skySpot({ x: 0, y: -1, z: 0 }).v).toBeCloseTo(1, 5);
    for (const level of [
      { x: 1, y: 0, z: 0 },
      { x: -3, y: 0, z: 0 },
      { x: 0, y: 0, z: 2 },
      { x: 0, y: 0, z: -1 },
    ]) {
      const spot = skySpot(level);
      expect(spot.v).toBeCloseTo(0.5, 5);
      expect(spot.u).toBeGreaterThanOrEqual(0);
      expect(spot.u).toBeLessThan(1);
    }
    // once round the horizon is once across the picture: a quarter turn is a quarter of its width
    expect(skySpot({ x: -1, y: 0, z: 0 }).u).toBeCloseTo(0, 5);
    expect(skySpot({ x: 0, y: 0, z: 1 }).u).toBeCloseTo(0.25, 5);
    expect(skySpot({ x: 1, y: 0, z: 0 }).u).toBeCloseTo(0.5, 5);
    expect(skySpot({ x: 0, y: 0, z: -1 }).u).toBeCloseTo(0.75, 5);
    // higher up is further up the picture
    expect(skySpot({ x: 1, y: 1, z: 0 }).v).toBeCloseTo(0.25, 5);
  });

  it("stretches what is drawn away from the horizon, so it looks round on the dome", () => {
    expect(skyStretch(0.5)).toBeCloseTo(1, 5);
    expect(skyStretch(0.25)).toBeCloseTo(Math.SQRT2, 5);
    expect(skyStretch(0.3)).toBeGreaterThan(skyStretch(0.4));
    expect(Number.isFinite(skyStretch(0))).toBe(true);
  });

  it("has a small sun well above the horizon, over the petrol station across the street, in a cloudless sky", () => {
    const { direction, r, halo } = SKY.sun;
    // towards the street (+z) and to the left seen from the tent (+x), where the petrol station stands
    expect(direction.z).toBeGreaterThan(direction.x);
    expect(direction.x).toBeGreaterThan(0);
    const spot = skySpot(direction);
    expect(spot.v).toBeGreaterThan(0.15);
    expect(spot.v).toBeLessThan(0.4);
    expect(r).toBeLessThan(0.015);
    expect(halo).toBeGreaterThan(r);
    expect("clouds" in SKY).toBe(false);
    // the dome lies inside what the camera draws
    expect(SKY.radius).toBeGreaterThan(1000);
  });
});
