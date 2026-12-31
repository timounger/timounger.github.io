/**
 * Unit tests for the fire extinguishers at the places marked in the plan of
 * the festival: free standing, each with its sign over it facing the same way.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds } from "./box-model";
import { FESTIVAL_FLOOR, FESTIVAL_PARTS, FESTIVAL_REPEATS } from "./festival-scene";
import { copies, overlap, part, repeat } from "./festival-test-helpers";

/** Where the plan of the festival marks them, measured from the tent's posts (the bar's: in it at the side wall, as told). */
const PLAN = [
  { name: "chicken grill", x: 877, z: 445 },
  { name: "sink", x: -179, z: 230 },
  { name: "drinks", x: -583, z: -1395 },
  { name: "bar", x: -628, z: -2440 },
  { name: "exit by the stage", x: 1296, z: -3065 },
];
const middle = (b: Bounds): { x: number; z: number } => ({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 });
const meet = (a: Bounds, b: Bounds): boolean => overlap(a, b) && a.min.y < b.max.y - 1 && b.min.y < a.max.y - 1;

describe("fire extinguishers at the places in the plan", () => {
  const bottles = copies("fire-point");
  const signs = copies("fire-point-sign");

  it("stands one at each marked place, no more than about a meter from there", () => {
    expect(bottles).toHaveLength(PLAN.length);
    for (const [k, { name, x, z }] of PLAN.entries()) {
      const at = middle(bottles[k]);
      expect(Math.hypot(at.x - x, at.z - z), name).toBeLessThan(115);
    }
    expect(part("fire-point", repeat("fire-point").parts).material).toBe("tagRed");
  });

  it("stands them on the floor, clear of everything else", () => {
    const others = [
      ...FESTIVAL_PARTS.filter((p) => !p.name.startsWith("floor-boards-")).map((p) => ({
        name: p.name,
        b: partBounds(p),
      })),
      ...FESTIVAL_REPEATS.filter((r) => !r.name.startsWith("fire-point") && !r.name.startsWith("tent-wall")).flatMap(
        (r) => copies(r.name).map((b) => ({ name: r.name, b })),
      ),
    ];
    for (const [k, bottle] of bottles.entries()) {
      expect(bottle.min.y - FESTIVAL_FLOOR, PLAN[k].name).toBeGreaterThanOrEqual(0);
      expect(bottle.min.y - FESTIVAL_FLOOR, PLAN[k].name).toBeLessThan(5);
      expect(
        others.filter(({ b }) => meet(bottle, b)).map((o) => o.name),
        PLAN[k].name,
      ).toEqual([]);
      expect(
        others.filter(({ b }) => meet(signs[k], b)).map((o) => o.name),
        PLAN[k].name,
      ).toEqual([]);
    }
  });

  it("hangs the sign over each, turned the same way", () => {
    expect(signs).toHaveLength(bottles.length);
    expect(repeat("fire-point-sign").at.map((at) => at.turn)).toEqual(repeat("fire-point").at.map((at) => at.turn));
    for (const [k, sign] of signs.entries()) {
      const [a, b] = [middle(sign), middle(bottles[k])];
      expect(Math.hypot(a.x - b.x, a.z - b.z), PLAN[k].name).toBeLessThan(45);
      expect(sign.min.y, PLAN[k].name).toBeGreaterThan(bottles[k].max.y + 80);
    }
    expect(modelBounds(repeat("fire-point-sign").parts).max.z).toBeCloseTo(0, 5);
  });
});
