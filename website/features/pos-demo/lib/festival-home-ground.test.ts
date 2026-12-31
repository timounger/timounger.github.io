/**
 * Unit tests for the ground before the senior citizens' home: the ramp, the
 * stairs to its main entrance, the beds and the walk along its front.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Vec3 } from "./box-model";
import { HOME_GROUND_FROM, homeRiseAt } from "./festival-home-ground";
import { FESTIVAL_HOME } from "./festival-home";
import {
  FESTIVAL_GROUNDS_SPOTS,
  FESTIVAL_HOME_STAIRS,
  FESTIVAL_HOME_STEPS,
  FESTIVAL_OUTSIDE_PARTS,
  type Placement,
} from "./festival-scene";
import { festivalWalkWorld } from "./festival-walk";

const { ground, bank } = FESTIVAL_GROUNDS_SPOTS;

/**
 * Where a place in a turned frame lies.
 *
 * @param at - the frame
 * @param x - across it
 * @param z - along it
 * @returns the place in the scene
 */
const placedAt = (at: Placement, x: number, z: number): { x: number; z: number } => {
  const turn = at.turn ?? 0;
  return {
    x: at.x + x * Math.cos(turn) + z * Math.sin(turn),
    z: at.z - x * Math.sin(turn) + z * Math.cos(turn),
  };
};

describe("the ground before the home", () => {
  it("rises beside the car park, along the ramp and up the stairs, and comes down at the walk's far end", () => {
    const rise = (x: number, z: number): number => homeRiseAt(x, z, bank);
    // beside the car park: a slope, then the higher ground
    expect(rise(bank.foot, -1000)).toBe(0);
    expect(rise(bank.edge, -1000)).toBeCloseTo(bank.h, 5);
    // no step where the ramp begins to go down
    for (let x = bank.foot; x < 5000; x += 50) {
      expect(Math.abs(rise(x, HOME_GROUND_FROM + 1) - rise(x, HOME_GROUND_FROM - 1))).toBeLessThan(1);
    }
    // the ramp: half way down in its middle, level with the yard at its foot
    expect(rise(4650, -3625)).toBeCloseTo(bank.h / 2, 5);
    expect(rise(4650, -4300)).toBeCloseTo(0, 5);
    expect(rise(4650, -5500)).toBe(0);
    // the walk along the home's front: up at the stairs, down at its far end
    expect(rise(5450, -5000)).toBeCloseTo(bank.h, 5);
    expect(rise(5550, -5850)).toBeCloseTo(bank.h / 2, 5);
    expect(rise(5600, -6310)).toBeCloseTo(0, 5);
  });

  it("builds the stairs of six even steps between two concrete walls, a handrail beside them", () => {
    const steps = FESTIVAL_HOME_STEPS.parts.map(partBounds);
    expect(steps).toHaveLength(6);
    for (const [i, step] of steps.entries()) {
      expect(step.min.y).toBeCloseTo(ground, 5);
      if (i > 0) {
        expect(step.max.y - steps[i - 1].max.y).toBeCloseTo(bank.h / 6, 5);
        expect(step.min.x).toBeCloseTo(steps[i - 1].max.x, 5);
      }
    }
    expect(steps[5].max.y - ground - bank.h).toBeLessThan(1);
    const walls = FESTIVAL_HOME_STAIRS.parts.filter((p) => p.name.includes("-wall-"));
    expect(walls).toHaveLength(2);
    const [far, near] = walls.map(partBounds);
    expect(walls.every((wall) => wall.material === "concrete")).toBe(true);
    expect(far.max.y - ground).toBeCloseTo(200, 5);
    for (const step of steps) {
      expect(step.min.z).toBeGreaterThanOrEqual(far.max.z - 0.01);
      expect(step.max.z).toBeLessThanOrEqual(near.min.z + 0.01);
    }
    const rail = FESTIVAL_HOME_STAIRS.parts.find((p) => p.name === "outside-home-stairs-rail");
    if (rail?.kind !== "tube") throw new Error("the rail is no tube");
    expect(rail.points[1].y - rail.points[0].y).toBeCloseTo(bank.h, 5);
  });

  it("has the main entrance right at the stairs' upper end", () => {
    const steps = modelBounds(FESTIVAL_HOME_STEPS.parts);
    const top = placedAt(FESTIVAL_HOME_STEPS.at, steps.max.x, (steps.min.z + steps.max.z) / 2);
    const door = FESTIVAL_HOME.parts.find((p) => p.name === "outside-senior-home-entrance-2");
    if (!door) throw new Error("no main entrance");
    const { min, max } = partBounds(door);
    const at = placedAt(FESTIVAL_HOME.at, min.x, (min.z + max.z) / 2);
    expect(min.y).toBeCloseTo(ground + bank.h, 5);
    expect(Math.hypot(at.x - top.x, at.z - top.z)).toBeLessThan(350);
  });

  it("lets people walk up the stairs to the main entrance, on along the walk and down the ramp", () => {
    const world = festivalWalkWorld();
    const go = (from: Vec3, to: { x: number; z: number }): Vec3 => {
      const end = world.move(from, { x: to.x - from.x, z: to.z - from.z });
      expect(Math.hypot(end.x - to.x, end.z - to.z), `${JSON.stringify(to)}`).toBeLessThan(5);
      return end;
    };
    const { at } = FESTIVAL_HOME_STEPS;
    const foot = placedAt(at, 80, 140);
    const down = go({ ...placedAt(at, -80, 140), y: ground }, foot);
    expect(down.y - ground).toBeLessThan(5);
    const up = go(down, placedAt(at, 420, 140));
    expect(up.y - ground).toBeGreaterThan(bank.h - 1);
    expect(up.y - ground).toBeLessThan(bank.h + 5);
    // from there to the forecourt, down the ramp to the yard, and back to the stairs
    const court = go(go(up, { x: 5170, z: -3900 }), { x: 4960, z: -3000 });
    const ramp = go(go(court, { x: 4700, z: -2850 }), { x: 4650, z: -4500 });
    expect(ramp.y - ground).toBeLessThan(5);
    go(ramp, foot);
    // not through the walls beside the steps
    const beside = placedAt(at, 100, -120);
    const across = world.move({ ...placedAt(at, 100, 140), y: ground }, { x: beside.x - foot.x, z: beside.z - foot.z });
    expect(Math.hypot(across.x - beside.x, across.z - beside.z)).toBeGreaterThan(50);
  });

  it("plants the beds, clear of the paving", () => {
    const plants = FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-home-(plant|stone)-/.test(p.name));
    expect(plants.length).toBeGreaterThan(30);
    for (const { position } of plants) {
      const rise = homeRiseAt(position.x, position.z, bank);
      expect(position.y).toBeLessThan(ground + rise);
      expect(position.y).toBeGreaterThan(ground + rise - 20);
    }
  });
});
