/**
 * Unit tests for the houses next to the bank and the fire station: at their
 * measured places, clear of the street, the ways and each other.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type BoxPart, type Bounds } from "./box-model";
import { FESTIVAL_BANK } from "./festival-bank";
import { FESTIVAL_FIRE_STATION } from "./festival-fire-station";
import { outOf } from "./festival-houses";
import { FESTIVAL_NEIGHBOUR_GROUND_PARTS, FESTIVAL_NEIGHBOURS } from "./festival-neighbours";
import { FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS } from "./festival-scene";
import { streetAt } from "./festival-survey";
import { part } from "./festival-test-helpers";
import { turnedBounds } from "./festival-turned";

const { ground } = FESTIVAL_GROUNDS_SPOTS;
const [long, beside] = FESTIVAL_NEIGHBOURS;

/**
 * Whether two boxes overlap by more than a little.
 *
 * @param a - the one
 * @param b - the other
 * @returns whether they do
 */
const overlap = (a: Bounds, b: Bounds): boolean =>
  (["x", "y", "z"] as const).every((k) => a.min[k] < b.max[k] - 5 && b.min[k] < a.max[k] - 5);

const starting = (parts: readonly BoxPart[], start: string): BoxPart[] => parts.filter((p) => p.name.startsWith(start));

describe("the houses next to the bank and the fire station", () => {
  it("have names of their own and stand on the ground within the map", () => {
    const all = [...FESTIVAL_NEIGHBOURS.flatMap(({ parts }) => parts), ...FESTIVAL_NEIGHBOUR_GROUND_PARTS];
    const names = all.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    const boxes = [
      ...FESTIVAL_NEIGHBOURS.flatMap((house) => turnedBounds(house)),
      ...FESTIVAL_NEIGHBOUR_GROUND_PARTS.map(partBounds),
    ];
    const { min, max } = FESTIVAL_GROUND;
    for (const b of boxes) {
      expect(b.min.y).toBeGreaterThanOrEqual(ground - 0.01);
      expect(b.min.x).toBeGreaterThan(min.x);
      expect(b.max.x).toBeLessThan(max.x);
      expect(b.min.z).toBeGreaterThan(min.z);
      expect(b.max.z).toBeLessThan(max.z);
    }
  });

  it("puts the long house beside the bank, before the street, its front along the measured line", () => {
    const walls = partBounds(part("outside-long-house-1-walls", long.parts));
    // (the foot of its front, seen in the photo)
    const foot = outOf(long.at, { x: walls.max.x, z: -2890 });
    expect(Math.hypot(foot.x + 9019, foot.z - 613)).toBeLessThan(40);
    const front = outOf(long.at, { x: walls.max.x, z: walls.max.z });
    expect(front.z).toBeLessThan(streetAt(front.x) - 130);
    const bank = turnedBounds({ ...FESTIVAL_BANK, parts: starting(FESTIVAL_BANK.parts, "outside-bank-roof") });
    expect(Math.max(...turnedBounds(long).map((b) => b.max.x))).toBeLessThan(Math.min(...bank.map((b) => b.min.x)));
    // six dormers with a window each, on the roof towards the bank
    const dormers = long.parts.filter((p) => /-dormer-\d+$/.test(p.name)).map(partBounds);
    expect(dormers).toHaveLength(6);
    for (const b of dormers) expect(b.max.x).toBeLessThan(walls.max.x);
  });

  it("puts the white gable beside the fire station and the grey house behind it, clear of the station", () => {
    const station = FESTIVAL_FIRE_STATION.parts.filter((p) => /-(body|hall|annex|wing|path)$/.test(p.name));
    const houses = beside.parts.filter((p) => p.name.endsWith("-walls"));
    expect(houses).toHaveLength(2);
    for (const house of houses.map(partBounds)) {
      for (const p of station) expect(overlap(house, partBounds(p)), p.name).toBe(false);
    }
    const white = modelBounds(starting(beside.parts, "outside-white-house"));
    expect(white.max.y).toBeGreaterThan(partBounds(part("outside-fire-station-body", station)).max.y);
  });

  it("closes the balconies of the house behind the fire station at both ends", () => {
    const parts = FESTIVAL_NEIGHBOURS.flatMap((house) => house.parts);
    const ends = parts.filter((p) => p.name.includes("balcony-end-"));
    expect(ends.length).toBeGreaterThan(0);
    expect(ends.length % 2).toBe(0);
  });

  it("points to the depot across the street, with no mast left on the lawn", () => {
    const named = (name: string): Bounds => partBounds(part(name, FESTIVAL_NEIGHBOUR_GROUND_PARTS));
    const post = named("outside-signpost");
    const arm = named("outside-signpost-depot");
    // (at a right angle to the street)
    const arrow = part("outside-signpost-depot", FESTIVAL_NEIGHBOUR_GROUND_PARTS);
    if (arrow.kind !== "flat") throw new Error("the arm is no flat part");
    const [a, b] = arrow.outline;
    const street = (streetAt(-2300) - streetAt(-2360)) / 60;
    expect((b.x - a.x) / (b.z - a.z)).toBeCloseTo(-street, 2);
    expect(arm.min.z).toBeGreaterThanOrEqual(post.max.z - 1);
    // its writing on both sides of it
    expect(named("outside-signpost-depot-face-1").max.x).toBeGreaterThan(arm.max.x);
    expect(named("outside-signpost-depot-face-2").min.x).toBeLessThan(arm.min.x);
    expect(starting(FESTIVAL_NEIGHBOUR_GROUND_PARTS, "outside-mast")).toHaveLength(0);
  });
});
