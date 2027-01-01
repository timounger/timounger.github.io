/**
 * Unit tests for the barriers and signs across the way in beside the festival
 * tent and for the cable bridges across the ways.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds } from "./box-model";
import { BARRIER_LENGTH, FESTIVAL_BARRIERS } from "./festival-barriers";
import { CABLE_BRIDGE, CABLE_BRIDGE_PICTURE, FESTIVAL_CABLE_BRIDGES } from "./festival-cable-bridges";
import { carBounds, FESTIVAL_CARS } from "./festival-cars";
import { FESTIVAL_FAIR_PARTS } from "./festival-fair";
import { FESTIVAL_FENCE_PARTS } from "./festival-fences";
import { FESTIVAL_GROUNDS_PARTS } from "./festival-grounds";
import { FESTIVAL_FAIR_SPOTS, FESTIVAL_FENCE_SPOTS, FESTIVAL_OUTSIDE_PARTS, type TurnedParts } from "./festival-scene";
import { FESTIVAL_TURNED_SOLIDS, turnedBounds } from "./festival-turned";

const { ground, way } = FESTIVAL_FENCE_SPOTS;

/**
 * Both ends of a barrier on the ground plan.
 *
 * @param barrier - the barrier
 * @param barrier.at - where it stands
 * @returns its left and its right end
 */
const ends = ({ at }: TurnedParts): { x: number; z: number }[] =>
  [-1, 1].map((side) => ({
    x: at.x + (side * BARRIER_LENGTH * Math.cos(at.turn ?? 0)) / 2,
    z: at.z - (side * BARRIER_LENGTH * Math.sin(at.turn ?? 0)) / 2,
  }));

/**
 * Whether two boxes share room.
 *
 * @param a - one box
 * @param b - the other
 * @returns whether they overlap
 */
const overlap = (a: Bounds, b: Bounds): boolean =>
  (["x", "y", "z"] as const).every((axis) => a.min[axis] < b.max[axis] && b.min[axis] < a.max[axis]);

/** What lies flat enough to be stood on: the ground, its paving and kerbs. */
const FLAT = 2;

/** Everything else outside that stands up from the ground. */
const others = [
  ...[...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_FAIR_PARTS, ...FESTIVAL_FENCE_PARTS, ...FESTIVAL_GROUNDS_PARTS].map(
    (p) => ({ name: p.name, box: partBounds(p) }),
  ),
  ...FESTIVAL_TURNED_SOLIDS.filter((group) => !/barrier|cable-bridge/.test(group.parts[0].name)).flatMap((group) =>
    turnedBounds(group).map((box) => ({ name: group.parts[0].name, box })),
  ),
  ...FESTIVAL_CARS.map((car, i) => ({ name: `car ${i}`, box: carBounds(car) })),
].filter(({ box }) => box.max.y > ground + FLAT);

/**
 * What turned parts run into.
 *
 * @param group - the parts
 * @returns the names of what they touch
 */
const hits = (group: TurnedParts): string[] =>
  turnedBounds(group).flatMap((box) => others.filter((other) => overlap(box, other.box)).map(({ name }) => name));

describe("the barriers across the way in", () => {
  it("are 2 m long and 1 m high, with two striped sheets and two feet each", () => {
    for (const { parts } of FESTIVAL_BARRIERS) {
      const { min, max } = modelBounds(parts.filter((p) => !p.name.endsWith("-handle")));
      expect(max.x - min.x).toBeGreaterThan(BARRIER_LENGTH - 5);
      expect(max.x - min.x).toBeLessThan(BARRIER_LENGTH + 2);
      expect(min.y).toBeCloseTo(ground, 5);
      expect(Math.abs(max.y - ground - 100)).toBeLessThan(2);
      expect(parts.filter((p) => /-red-[12]-\d$/.test(p.name))).toHaveLength(12);
      expect(parts.filter((p) => /-foot-/.test(p.name))).toHaveLength(2);
    }
  });

  it("stand in the middle of the street, in one straight row from edge to edge", () => {
    expect(FESTIVAL_BARRIERS).toHaveLength(4);
    expect(new Set(FESTIVAL_BARRIERS.map(({ at }) => at.z)).size).toBe(1);
    for (const { at } of FESTIVAL_BARRIERS) expect(at.turn).toBe(0);
    const joints = FESTIVAL_BARRIERS.map(ends);
    const [left, right] = [joints[0][0], joints[joints.length - 1][1]];
    expect((left.x + right.x) / 2).toBeCloseTo((way.from + way.to) / 2, 5);
    expect(left.x).toBeLessThan(way.from);
    expect(right.x).toBeGreaterThan(way.to);
    joints.slice(1).forEach(([next], i) => {
      const end = joints[i][1];
      expect(Math.hypot(next.x - end.x, next.z - end.z)).toBeLessThan(10);
    });
  });

  it("run into nothing", () => {
    // (the box round the fence's last panel, aslant, reaches over the first one: see below)
    const met = FESTIVAL_BARRIERS.flatMap(hits);
    expect(met.filter((name) => !name.startsWith("outside-fence-street-panel-8-"))).toEqual([]);
  });

  it("begin right beside the fence along the street, not in it", () => {
    const [a, b] = [1, 2].map((k) => {
      const { min, max } = partBounds(
        FESTIVAL_FENCE_PARTS.filter((p) => p.name === `outside-fence-street-panel-8-upright-${k}`)[0],
      );
      return { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 };
    });
    // how far each end of the first barrier is to the right of the panel's line
    const [near, far] = ends(FESTIVAL_BARRIERS[0]).map(
      (p) => ((p.x - a.x) * (a.z - b.z) + (p.z - a.z) * (b.x - a.x)) / Math.hypot(b.x - a.x, b.z - a.z),
    );
    expect(near).toBeGreaterThan(8);
    expect(near).toBeLessThan(40);
    expect(far).toBeGreaterThan(near);
  });
});

describe("the cable bridges", () => {
  it("are as big as the bought ones, their picture's bands as wide as their faces", () => {
    for (const { parts } of FESTIVAL_CABLE_BRIDGES) {
      const { min, max } = modelBounds(parts.filter((p) => !p.name.includes("-lug-")));
      expect((max.x - min.x) / CABLE_BRIDGE.l).toBeCloseTo(parts.filter((p) => p.name.endsWith("-top")).length, 5);
      expect(max.z - min.z).toBeCloseTo(CABLE_BRIDGE.w, 5);
      expect(max.y - min.y).toBeCloseTo(CABLE_BRIDGE.h, 5);
      expect(min.y).toBeCloseTo(FESTIVAL_FAIR_SPOTS.ground, 5);
    }
    expect(2 * CABLE_BRIDGE_PICTURE.slope + CABLE_BRIDGE_PICTURE.lid).toBeCloseTo(1, 10);
  });

  it("lead across the whole street beside the tent", () => {
    const boxes = turnedBounds(FESTIVAL_CABLE_BRIDGES[0]);
    // (the street runs straight along the tent there: right across it)
    expect(FESTIVAL_CABLE_BRIDGES[0].at.turn).toBe(0);
    expect(Math.min(...boxes.map((b) => b.min.x))).toBeLessThan(way.from);
    expect(Math.abs(Math.max(...boxes.map((b) => b.max.x)) - way.to)).toBeLessThan(5);
  });

  it("lead across the whole way through the car park, in its middle, in one row", () => {
    expect(FESTIVAL_CABLE_BRIDGES).toHaveLength(2);
    const [, park] = FESTIVAL_CABLE_BRIDGES;
    const boxes = turnedBounds({ ...park, parts: park.parts.filter((p) => !p.name.includes("-lug-")) });
    const [from, to] = [Math.min(...boxes.map((b) => b.min.z)), Math.max(...boxes.map((b) => b.max.z))];
    const bays = FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-bays-[12]$/.test(p.name)).map(partBounds);
    const [low, high] = [Math.min(...bays.map((b) => b.max.z)), Math.max(...bays.map((b) => b.min.z))];
    expect(from).toBeGreaterThan(low);
    expect(to).toBeLessThan(high);
    expect(to - from).toBeGreaterThan(high - low - 20);
    expect(Math.abs(from - low - (high - to))).toBeLessThan(1);
  });

  it("run into nothing", () => {
    expect(FESTIVAL_CABLE_BRIDGES.flatMap(hits)).toEqual([]);
  });
});
