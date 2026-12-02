/**
 * Unit tests for fitting lettering onto a plate.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { fitScale } from "./lettering";

describe("fitScale", () => {
  it("shrinks lettering wider than the room so it fits", () => {
    // "Geschirrrückgabe" in the wooden signs' font is wider than their board
    expect(fitScale(640, 460)).toBeCloseTo(460 / 640, 10);
    expect(640 * fitScale(640, 460)).toBeLessThanOrEqual(460);
  });

  it("keeps lettering that fits as it is (never larger)", () => {
    expect(fitScale(200, 460)).toBe(1);
    expect(fitScale(460, 460)).toBe(1);
  });
});
