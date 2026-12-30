/**
 * Unit tests for the measured ground plan round the festival tent.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds } from "./box-model";
import { FESTIVAL_FENCE_PARTS } from "./festival-fences";
import { FESTIVAL_FAIR_SPOTS, FESTIVAL_GROUND, FESTIVAL_OUTSIDE_PARTS } from "./festival-scene";
import {
  GRAVEL_BAYS,
  LANE,
  laneEdgeAt,
  lineAt,
  PARK_WALK,
  PLANT_BED,
  ribbon,
  STREET_WIDTH,
  streetAt,
} from "./festival-survey";

/**
 * The middle of all parts whose names begin alike, seen from above.
 *
 * @param start - the beginning of their names
 * @returns the middle
 */
function middleOf(start: string): { x: number; z: number } {
  const all = [...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_FENCE_PARTS].filter((p) => p.name.startsWith(start));
  const { min, max } = modelBounds(all);
  return { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 };
}

describe("the measured ground plan", () => {
  it("goes straight on between a line's points and beyond its ends", () => {
    const line = [
      { x: 0, z: 0 },
      { x: 10, z: 10 },
      { x: 20, z: 0 },
    ];
    expect(lineAt(line, 5)).toBeCloseTo(5);
    expect(lineAt(line, 10)).toBeCloseTo(10);
    expect(lineAt(line, 15)).toBeCloseTo(5);
    expect(lineAt(line, -10)).toBeCloseTo(-10);
    expect(lineAt(line, 30)).toBeCloseTo(-10);
  });

  it("lets the street run in a bend: nearest to the tent by the way in, further off to both sides", () => {
    expect(streetAt(2200)).toBeCloseTo(1276, 5);
    expect(streetAt(-1400)).toBeGreaterThan(streetAt(0));
    expect(streetAt(0)).toBeGreaterThan(streetAt(2200) + 100);
    expect(streetAt(5000)).toBeGreaterThan(streetAt(3000) + 100);
    expect(STREET_WIDTH).toBe(575);
  });

  it("leaves the pavement past the car park between the bays and the street", () => {
    for (let x = 2003; x < FESTIVAL_GROUND.max.x; x += 100) {
      expect(lineAt(PARK_WALK.inner, x)).toBeGreaterThan(645);
      expect(lineAt(PARK_WALK.outer, x) - lineAt(PARK_WALK.inner, x)).toBeGreaterThan(150);
      expect(streetAt(x)).toBeGreaterThan(lineAt(PARK_WALK.outer, x) + 100);
    }
  });

  it("ends the lane at the map's far edge, the gravel along its bend, the bed along its other side", () => {
    expect(Math.min(...LANE.map((p) => p.z))).toBeCloseTo(FESTIVAL_GROUND.min.z, 0);
    for (const p of [...GRAVEL_BAYS.slice(1, 9), ...PLANT_BED.slice(0, 6)]) expect(LANE).toContainEqual(p);
    expect(laneEdgeAt(-5250)).toBeCloseTo(3850, 5);
    expect(laneEdgeAt(-6200)).toBeCloseTo(4095, 5);
  });

  it("draws a stretch along the street with corners where any other one has them", () => {
    const one = ribbon("one", "asphalt", [-330, 470], [streetAt, (x) => streetAt(x) + 50], -10, 4);
    const next = ribbon("next", "asphalt", [470, 900], [streetAt, (x) => streetAt(x) + 50], -10, 4);
    if (one.kind !== "flat" || next.kind !== "flat") throw new Error("no flat part");
    expect(one.outline.slice(0, 6).map((p) => p.x)).toEqual([-330, -200, 0, 200, 400, 470]);
    expect(one.outline).toHaveLength(12);
    expect(one.outline[5]).toEqual(next.outline[0]);
    expect(one.position.y).toBe(-8);
  });

  it("stands single things where they were measured", () => {
    const measured = {
      "outside-round-tree-trunk": { x: -2080, z: -3630 },
      "outside-entry-transformer": { x: 185, z: 719 },
      "outside-park-end-trough": { x: 3460, z: -3940 },
      "outside-park-end-pot": { x: 4040, z: -4205 },
      "outside-tennis-spot": { x: -2440, z: -4206 },
      "outside-fence-crate": { x: 820, z: -3800 },
    };
    for (const [name, at] of Object.entries(measured)) {
      const is = middleOf(name);
      expect(Math.hypot(is.x - at.x, is.z - at.z), name).toBeLessThan(20);
    }
    // the fair: the carousel's axis on the car park's edge, the railway by the kitchen's end
    const { carousel, railway } = FESTIVAL_FAIR_SPOTS;
    expect(Math.hypot(carousel.x - 3475, carousel.z + 1340)).toBeLessThan(20);
    expect(Math.hypot(railway.x - 2560, railway.z + 40)).toBeLessThan(20);
  });
});
