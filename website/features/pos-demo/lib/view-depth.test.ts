/**
 * Unit tests for the 3D view's depth range: thin layers (the signs'
 * lettering, the monitors' screens) stay apart from the boards and frames
 * they lie on, near and far.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { FESTIVAL_CAMERA_REACH, FESTIVAL_GROUND } from "./festival-scene";
import { VIEW_DEPTH, depthStep, nearPlane } from "./view-depth";

/** The thinnest layer lying on another one in the scenes: the hanging signs' lettering (cm). */
const THINNEST_LAYER = 0.05;
/** The thinnest layer lying on the ground outside the festival tent: the parking bays' lines (cm). */
const GROUND_LAYER = 0.1;
/** From how far (cm) one looks at things inside the tent: down the hall. */
const HALL = 2500;

describe("the 3D view's depth range", () => {
  it("keeps the thinnest layers apart from what they lie on, up to twice as far as the view's middle", () => {
    for (const distance of [20, 60, 150, 500, 1000, 2000, HALL]) {
      const near = nearPlane(distance);
      const step = depthStep(2 * distance, near, VIEW_DEPTH.far);
      expect(step, `${distance} cm away`).toBeLessThan(THINNEST_LAYER / 2);
    }
  });

  it("keeps the lines on the ground apart from it when the whole map is looked at from above", () => {
    const step = depthStep(FESTIVAL_CAMERA_REACH, nearPlane(FESTIVAL_CAMERA_REACH), VIEW_DEPTH.far);
    expect(step).toBeLessThan(GROUND_LAYER / 2);
  });

  it("reaches from one corner of the map to the other", () => {
    const { min, max } = FESTIVAL_GROUND;
    expect(VIEW_DEPTH.far).toBeGreaterThan(Math.hypot(max.x - min.x, FESTIVAL_CAMERA_REACH, max.z - min.z));
  });

  it("clips nothing near the view's middle, and lets the camera come close to the box", () => {
    for (const distance of [20, 150, 2000, FESTIVAL_CAMERA_REACH])
      expect(nearPlane(distance)).toBeLessThan(distance / 10);
    expect(nearPlane(10)).toBe(VIEW_DEPTH.near);
  });

  it("measures the depth buffer's step: finer near the camera, coarser with a closer near plane", () => {
    expect(depthStep(100, 1, 6000)).toBeLessThan(depthStep(1000, 1, 6000));
    expect(depthStep(1000, 10, 6000)).toBeLessThan(depthStep(1000, 1, 6000));
    // the old fixed near plane: the lettering 20 m away fought with its board
    expect(depthStep(2000, 0.5, 6000)).toBeGreaterThan(THINNEST_LAYER);
  });
});
