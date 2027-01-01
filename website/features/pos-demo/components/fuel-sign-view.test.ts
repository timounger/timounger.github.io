/**
 * Unit tests for when the petrol station's price sign is read.
 *
 * @module
 */
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { partBounds } from "../lib/box-model";
import { FESTIVAL_PETROL, FESTIVAL_START_VIEW } from "../lib/festival-scene";
import { placed } from "../lib/festival-turned";
import { readsFuelSign } from "./fuel-sign-view";

/** The sign's middle, from its panel's box. */
const SIGN = ((): THREE.Vector3 => {
  const [panel] = FESTIVAL_PETROL.parts.filter(({ name }) => name === "outside-petrol-pylon-panel");
  const { min, max } = placed(partBounds(panel), FESTIVAL_PETROL.at);
  return new THREE.Vector3((min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2);
})();

/**
 * A camera by the sign.
 *
 * @param from - where it is, seen from the sign
 * @param to - where it looks, seen from the sign
 * @returns the camera
 */
function camera(from: [number, number, number], to: [number, number, number] = [0, 0, 0]): THREE.PerspectiveCamera {
  const eye = new THREE.PerspectiveCamera(35, 1.6, 1, 60_000);
  eye.position.copy(SIGN).add(new THREE.Vector3(...from));
  eye.lookAt(SIGN.clone().add(new THREE.Vector3(...to)));
  return eye;
}

describe("the petrol station's price sign", () => {
  it("is read near it, from either side", () => {
    expect(readsFuelSign(camera([800, 0, 0]))).toBe(true);
    expect(readsFuelSign(camera([-2500, 200, 300]))).toBe(true);
  });

  it("is not read from far away, along its edge or looking elsewhere", () => {
    expect(readsFuelSign(camera([-4000, 0, 0]))).toBe(false);
    expect(readsFuelSign(camera([0, 0, 800]))).toBe(false);
    expect(readsFuelSign(camera([800, 0, 0], [1600, 0, 0]))).toBe(false);
    expect(readsFuelSign(camera([800, 0, 0], [800, 0, 800]))).toBe(false);
  });

  it("is not read from where the view of the tent starts", () => {
    const { from, at } = FESTIVAL_START_VIEW;
    const eye = camera([0, 0, 0], [1, 0, 0]);
    eye.position.set(from.x, from.y, from.z);
    eye.lookAt(at.x, at.y, at.z);
    expect(readsFuelSign(eye)).toBe(false);
  });
});
