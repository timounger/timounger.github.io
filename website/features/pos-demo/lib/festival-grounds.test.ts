/**
 * Unit tests for the trees, the way in's corners and the forecourt round the festival tent.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds, type BoxPart } from "./box-model";
import { carBounds, FESTIVAL_CARS } from "./festival-cars";
import { FESTIVAL_FAIR_PARTS } from "./festival-fair";
import { FESTIVAL_FENCE_PARTS } from "./festival-fences";
import { FESTIVAL_GROUNDS_PARTS } from "./festival-grounds";
import { FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS, FESTIVAL_OUTSIDE_PARTS, FESTIVAL_PARTS } from "./festival-scene";
import { streetAt } from "./festival-survey";
import { festivalWalkWorld } from "./festival-walk";

/**
 * The parts whose names match.
 *
 * @param name - what their names look like
 * @returns the parts
 */
const parts = (name: RegExp): BoxPart[] => FESTIVAL_GROUNDS_PARTS.filter((p) => name.test(p.name));

/**
 * Whether two boxes share room.
 *
 * @param a - one box
 * @param b - the other
 * @returns whether they overlap
 */
const overlap = (a: Bounds, b: Bounds): boolean =>
  a.min.x < b.max.x &&
  b.min.x < a.max.x &&
  a.min.y < b.max.y &&
  b.min.y < a.max.y &&
  a.min.z < b.max.z &&
  b.min.z < a.max.z;

describe("the grounds round the festival tent", () => {
  const { ground, wall, way, bank, stream, entrance } = FESTIVAL_GROUNDS_SPOTS;

  it("gives every part a name of its own and keeps them on the ground there is", () => {
    const names = [
      ...FESTIVAL_GROUNDS_PARTS,
      ...FESTIVAL_FENCE_PARTS,
      ...FESTIVAL_OUTSIDE_PARTS,
      ...FESTIVAL_FAIR_PARTS,
    ].map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    const all = modelBounds(FESTIVAL_GROUNDS_PARTS);
    expect(all.min.x).toBeGreaterThan(FESTIVAL_GROUND.min.x);
    expect(all.max.x).toBeLessThan(FESTIVAL_GROUND.max.x);
    expect(all.min.z).toBeGreaterThan(FESTIVAL_GROUND.min.z);
    expect(all.max.z).toBeLessThan(FESTIVAL_GROUND.max.z);
    // (but for the thicket behind the fences: that stands on the stream's bank, over its water)
    const thicket = parts(/^outside-thicket-/);
    expect(thicket.length).toBeGreaterThan(10);
    const level = FESTIVAL_GROUNDS_PARTS.filter((p) => !thicket.includes(p));
    expect(modelBounds(level).min.y).toBeGreaterThanOrEqual(ground - 0.01);
    for (const { min, max } of thicket.map(partBounds)) {
      expect(min.y).toBeLessThan(ground);
      expect(min.y).toBeGreaterThan(ground - 130);
      expect(max.y).toBeGreaterThan(ground);
    }
  });

  it("lines the stream with trees and bushes, clear of the water, the tent and all that stands outside", () => {
    const trunks = parts(/^outside-wood-.*-trunk$/);
    const bushes = parts(/^outside-bush-/);
    expect(trunks.length).toBeGreaterThan(20);
    expect(bushes.length).toBeGreaterThan(20);
    const origin = stream.world(0, 0);
    const along = stream.world(0, 1);
    for (const p of [...trunks, ...bushes]) {
      const { min, max } = partBounds(p);
      const at = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 };
      const fromStream = Math.abs((at.x - origin.x) * (along.z - origin.z) - (at.z - origin.z) * (along.x - origin.x));
      expect(fromStream, p.name).toBeGreaterThan(stream.half + (max.x - min.x) / 2);
    }
    const others = [...FESTIVAL_PARTS, ...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_FENCE_PARTS]
      .filter((p) => p.name !== "outside-grass")
      .map(partBounds);
    for (const p of parts(/^outside-(wood|bush)-/))
      expect(
        others.some((b) => overlap(partBounds(p), b)),
        p.name,
      ).toBe(false);
  });

  it("stands the young trees between the parked cars and the rides, the pots beside the entrance", () => {
    const taken = [...FESTIVAL_CARS.map(carBounds), ...FESTIVAL_FAIR_PARTS.map(partBounds)];
    const green = parts(/^outside-(young-tree|pot)-/);
    expect(parts(/^outside-young-tree-.*-trunk$/)).toHaveLength(3);
    for (const p of green)
      expect(
        taken.some((b) => overlap(partBounds(p), b)),
        p.name,
      ).toBe(false);
    for (const pot of parts(/^outside-pot-\d$/).map(partBounds)) {
      expect(pot.min.x).toBeGreaterThan(wall);
      // nobody has to walk round them to get in
      expect(Math.abs((pot.min.z + pot.max.z) / 2 - entrance.z)).toBeGreaterThan(entrance.w / 2);
    }
  });

  it("rounds the way in's corners at the street, round to its kerb", () => {
    const [left, right] = [1, 2].map((k) => partBounds(parts(new RegExp(`^outside-corner-${k}-tarmac$`))[0]));
    expect(left.max.x).toBeCloseTo(way.from, 5);
    expect(right.min.x).toBeCloseTo(way.to, 5);
    // each 5.4 m round, as measured, and ending on the kerb
    for (const [b, end] of [
      [left, left.min.x],
      [right, right.max.x],
    ] as [Bounds, number][]) {
      expect(b.max.x - b.min.x).toBeCloseTo(540, 5);
      expect(Math.abs(b.max.z - Math.max(streetAt(end), streetAt(b.min.x), streetAt(b.max.x)))).toBeLessThan(1);
    }
  });

  it("lays the forecourt on the higher ground before the home, the stairs up to it from the car park", () => {
    // (its far fields are level, the others run down towards the street)
    const court = modelBounds(parts(/^outside-forecourt-(stripe-)?[1-7]$/));
    const stairs = modelBounds(parts(/^outside-stairs-/));
    expect(court.min.y).toBeCloseTo(ground + bank.h, 5);
    expect(court.min.x).toBeGreaterThan(bank.edge);
    expect(stairs.min.x).toBeCloseTo(bank.foot, 5);
    expect(stairs.max.x).toBeCloseTo(court.min.x, 5);
    expect(stairs.min.y).toBeCloseTo(ground, 5);
    expect(stairs.max.y - court.max.y).toBeGreaterThan(0);
    expect(stairs.max.y - court.max.y).toBeLessThan(5);
  });

  it("lets people walk up the stairs, over the forecourt to the home's front, and down again", () => {
    const world = festivalWalkWorld();
    const stairs = modelBounds(parts(/^outside-stairs-/));
    const z = (stairs.min.z + stairs.max.z) / 2;
    const from = { x: bank.foot - 80, y: ground, z };
    const up = world.move(from, { x: stairs.max.x + 60 - from.x, z: 0 });
    expect(up.x).toBeCloseTo(stairs.max.x + 60, 0);
    expect(up.y - ground).toBeGreaterThan(bank.h - 1);
    expect(up.y - ground).toBeLessThan(bank.h + 5);
    // along the forecourt and the path, then up to the home's front: no invisible wall far before it (its front
    // from the measured corner on, -0.222 aslant; the walls reach a little over it, cut into boxes)
    const beside = -4400;
    const frontAt = 5080 - (beside + 2830) * Math.tan(0.222);
    const clear = world.move(up, { x: 100, z: 0 });
    const along = world.move(clear, { x: 0, z: beside - up.z });
    expect(along.z).toBeCloseTo(beside, 0);
    const front = world.move(along, { x: 1500, z: 0 });
    expect(front.x).toBeLessThan(frontAt);
    expect(frontAt - front.x).toBeLessThan(400);
    const down = world.move(up, { x: from.x - up.x, z: 0 });
    expect(down.x).toBeCloseTo(from.x, 0);
    expect(down.y - ground).toBeLessThan(5);
  });

  it("leaves the way from the entrance to the street free", () => {
    const x = way.to - 45;
    const world = festivalWalkWorld();
    const from = { x, y: ground, z: entrance.z };
    // up to the barriers, round them over the car park's corner and its verge
    const before = world.move(from, { x: 0, z: 560 - from.z });
    const beside = world.move(before, { x: way.to + 230 - x, z: 0 });
    const street = streetAt(beside.x) + 100;
    const end = world.move(beside, { x: 0, z: street - beside.z });
    expect(end.x).toBeCloseTo(way.to + 230, 0);
    expect(Math.abs(end.z - street)).toBeLessThan(5);
  });
});
