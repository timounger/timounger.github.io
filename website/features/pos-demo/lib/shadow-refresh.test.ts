/**
 * Tests for when the 3D view's shadows are drawn anew.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { SHADOW_IDLE_MS, SHADOW_NEAR, shadowsDue } from "./shadow-refresh";

const FAR = { x: SHADOW_NEAR, z: SHADOW_NEAR };

describe("shadowsDue", () => {
  it("keeps the shadows while nothing near the box moves", () => {
    expect(shadowsDue(false, 0, [])).toBe(false);
    expect(shadowsDue(false, SHADOW_IDLE_MS - 1, [FAR])).toBe(false);
  });

  it("draws them in every picture while the box moves", () => {
    expect(shadowsDue(true, 0, [])).toBe(true);
  });

  it("draws them in every picture while someone walks near the box", () => {
    expect(shadowsDue(false, 0, [FAR, { x: 0, z: 1 - SHADOW_NEAR }])).toBe(true);
  });

  it("draws them now and then otherwise", () => {
    expect(shadowsDue(false, SHADOW_IDLE_MS, [FAR])).toBe(true);
  });
});
