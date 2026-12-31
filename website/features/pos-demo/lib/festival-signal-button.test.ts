/**
 * Unit tests for pressing the traffic light's button on foot.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, type Vec3 } from "./box-model";
import { FESTIVAL_TRAFFIC_LIGHTS } from "./festival-roadside";
import { aimsAt, buttonNear, POLE_BUTTONS } from "./festival-signal-button";
import { placed } from "./festival-turned";
import { festivalWalkWorld, WALKER } from "./festival-walk";

/**
 * The eyes of someone standing before a button.
 *
 * @param k - which button
 * @param far - how far before it
 * @returns where they are
 */
const before = (k: number, far: number): Vec3 => {
  const { at, face } = POLE_BUTTONS[k];
  const [x, z] = [at.x + face.x * far, at.z + face.z * far];
  return { x, y: FESTIVAL_TRAFFIC_LIGHTS[k].at.y + WALKER.eye, z };
};

/**
 * The way from one point to another, 1 long.
 *
 * @param a - from here
 * @param b - to there
 * @returns the way
 */
const towards = (a: Vec3, b: Vec3): Vec3 => {
  const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  return { x: (b.x - a.x) / l, y: (b.y - a.y) / l, z: (b.z - a.z) / l };
};

describe("the traffic light's buttons", () => {
  it("are where the yellow boxes are drawn", () => {
    POLE_BUTTONS.forEach(({ at, top }, k) => {
      const { parts, at: pole } = FESTIVAL_TRAFFIC_LIGHTS[k];
      const box = placed(modelBounds(parts.filter((p) => p.name.endsWith("-button"))), pole);
      expect(at.x).toBeCloseTo((box.min.x + box.max.x) / 2, 5);
      expect(at.z).toBeCloseTo((box.min.z + box.max.z) / 2, 5);
      expect(top).toBeCloseTo(box.max.y, 5);
    });
  });

  it("can be pressed from the pavement before them, where one can stand", () => {
    POLE_BUTTONS.forEach((button, k) => {
      const eye = before(k, 100);
      const feet = { ...eye, y: eye.y - WALKER.eye };
      const stood = festivalWalkWorld().move(feet, { x: 0, z: 0 });
      expect(Math.hypot(stood.x - feet.x, stood.z - feet.z)).toBeLessThan(1);
      expect(buttonNear(eye)).toBe(button);
      expect(aimsAt(button, eye, towards(eye, button.at))).toBe(true);
    });
  });

  it("cannot be pressed from afar, from behind, or by pointing past them", () => {
    POLE_BUTTONS.forEach((button, k) => {
      expect(buttonNear(before(k, 400))).toBeNull();
      expect(buttonNear(before(k, -100))).toBeNull();
      const eye = before(k, 100);
      expect(aimsAt(button, eye, towards(eye, { ...button.at, y: button.at.y + 40 }))).toBe(false);
      const away = towards(eye, button.at);
      expect(aimsAt(button, eye, { x: -away.x, y: -away.y, z: -away.z })).toBe(false);
    });
  });
});
