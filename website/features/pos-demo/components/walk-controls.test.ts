/**
 * Unit tests for the walk's touch stick: which way a push moves the walker.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { stickPush } from "./walk-controls";

describe("walk controls", () => {
  it("walks forward with the stick pushed up, back with it pulled down, sideways to the side it is pushed", () => {
    expect(stickPush(0, -36)).toMatchObject({ forward: 1, right: 0 });
    expect(stickPush(0, 36)).toMatchObject({ forward: -1, right: 0 });
    expect(stickPush(36, 0)).toMatchObject({ forward: 0, right: 1 });
    expect(stickPush(-36, 0)).toMatchObject({ forward: 0, right: -1 });
  });

  it("walks slower with the stick pushed only part of the way, and not at all when it is barely touched", () => {
    expect(stickPush(0, -18).forward).toBeCloseTo(0.5, 5);
    expect(stickPush(2, -3)).toMatchObject({ forward: 0, right: 0 });
    expect(stickPush(0, 0)).toMatchObject({ forward: 0, right: 0, knob: { x: 0, y: 0 } });
  });

  it("is pushed no further than its edge: the knob stays on its base, the pace at its most", () => {
    const far = stickPush(300, -400);
    expect(Math.hypot(far.forward, far.right)).toBeCloseTo(1, 5);
    expect(far.forward).toBeCloseTo(0.8, 5);
    expect(far.right).toBeCloseTo(0.6, 5);
    expect(Math.hypot(far.knob.x, far.knob.y)).toBeCloseTo(36, 5);
    // below its edge the knob is where the thumb is
    expect(stickPush(10, -20).knob).toEqual({ x: 10, y: -20 });
  });
});
