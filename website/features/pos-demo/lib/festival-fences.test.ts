/**
 * Unit tests for the fences, barriers and containers round the festival tent.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds, type BoxPart } from "./box-model";
import { FESTIVAL_FAIR_PARTS } from "./festival-fair";
import { FENCE_PRINTS, FENCE_SHEET, fenceClip, FESTIVAL_FENCE_PARTS } from "./festival-fences";
import {
  FESTIVAL_FENCE_SPOTS,
  FESTIVAL_FLOOR,
  FESTIVAL_GROUNDS_SPOTS,
  FESTIVAL_OUTSIDE_PARTS,
  FESTIVAL_PARTS,
  FESTIVAL_RIVER,
} from "./festival-scene";
import { streetAt } from "./festival-survey";
import { festivalWalkWorld } from "./festival-walk";

/**
 * The parts whose names begin alike.
 *
 * @param start - the beginning, after `outside-`
 * @returns the parts
 */
const parts = (start: string): BoxPart[] => FESTIVAL_FENCE_PARTS.filter((p) => p.name.startsWith(`outside-${start}`));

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

describe("the fences round the festival tent", () => {
  const { ground, wall, way } = FESTIVAL_FENCE_SPOTS;
  const tent = modelBounds(FESTIVAL_PARTS.filter((p) => p.name === "tent-floor"));

  it("stands on the ground, every part with a name of its own", () => {
    expect(modelBounds(FESTIVAL_FENCE_PARTS).min.y).toBeCloseTo(ground, 5);
    const names = [...FESTIVAL_FENCE_PARTS, ...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_FAIR_PARTS].map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("runs into nothing else outside: no trailer, tree, hedge or ride", () => {
    // (what lies flat on the ground may be stood on)
    const others = [...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_FAIR_PARTS].filter(
      (p) => partBounds(p).max.y > FESTIVAL_FLOOR + 5 && !/round-(hedge|bench)/.test(p.name),
    );
    for (const own of FESTIVAL_FENCE_PARTS)
      for (const other of others)
        expect(overlap(partBounds(own), partBounds(other)), `${own.name} ${other.name}`).toBe(false);
  });

  it("hangs the sponsors' banners along the street in the photos' order", () => {
    const banners = parts("fence-street-").filter((p) => p.name.endsWith("-banner"));
    const shown = banners.map((p) => (p.kind === "quad" ? p.clip : undefined));
    const order = ["kkl", "maultaschenfest", "kuebert", "adamczyk", "musikverein", "lutz", "events", "amrein"] as const;
    expect(shown).toEqual(order.map(fenceClip));
    const lefts = banners.map((p) => partBounds(p).min.x);
    expect([...lefts].sort((a, b) => a - b)).toEqual(lefts);
    // along the pavement in its bend: room to walk past it; no banner is as far as the way in
    for (const p of banners) {
      const b = partBounds(p);
      expect(streetAt((b.min.x + b.max.x) / 2) - b.max.z).toBeGreaterThan(180);
    }
    expect(modelBounds(banners).max.x).toBeLessThan(way.from);
    expect(modelBounds(banners).min.x).toBeGreaterThan(-973);
  });

  it("gives every print its own place on their picture", () => {
    expect(FENCE_PRINTS.length).toBeLessThanOrEqual(FENCE_SHEET.columns * FENCE_SHEET.rows);
    expect(fenceClip("kkl")).toEqual({ left: 0, right: 1 / 4, bottom: 1 - 1 / 3, top: 1 });
    expect(new Set(FENCE_PRINTS.map((print) => JSON.stringify(fenceClip(print)))).size).toBe(FENCE_PRINTS.length);
  });

  it("closes the way in to cars, not to people on foot", () => {
    const barriers = modelBounds(parts("barrier-").filter((p) => !p.name.includes("sign")));
    expect(barriers.min.x - way.from).toBeLessThan(25);
    const gap = way.to - barriers.max.x;
    expect(gap).toBeGreaterThan(80);
    expect(gap).toBeLessThan(150);
  });

  it("puts the ball fence at the pitch and the containers beyond the stage's yard", () => {
    const posts = parts("ball-fence-post-");
    expect(posts).toHaveLength(10);
    expect(modelBounds(posts).max.y - ground).toBeCloseTo(535, 5);
    const yard = modelBounds(parts("fence-yard-"));
    const containers = modelBounds([...parts("container-clothes-"), ...parts("container-glass-")]);
    expect(yard.max.z).toBeLessThan(tent.min.z);
    expect(containers.max.z).toBeLessThan(yard.min.z - 150);
    expect(containers.min.x).toBeCloseTo(-714, -1);
    expect(containers.min.z).toBeGreaterThan(modelBounds(posts).min.z);
    expect(modelBounds(parts("container-grey-")).max.x).toBeLessThan(wall);
  });

  it("leads the bare fence past the table tennis table to the stream's bank and back along it, and on behind the goal", () => {
    const { world, half } = FESTIVAL_GROUNDS_SPOTS.stream;
    // how far a place is from the edge of the stream's trench (its bank falls off there)
    const [a, b] = [world(half, 0), world(half, -1000)];
    const off = (p: { x: number; z: number }): number =>
      ((p.x - a.x) * (a.z - b.z) - (p.z - a.z) * (a.x - b.x)) / Math.hypot(a.x - b.x, a.z - b.z);
    const feet = (name: string): number[] =>
      parts(`fence-${name}-foot-`).map((p) => {
        const { min, max } = partBounds(p);
        return off({ x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 });
      });
    const on = feet("pitch");
    expect(on).toHaveLength(8);
    // (the sixth is the corner: about a meter from the bank, the fence before it comes from far off)
    expect(on[5]).toBeGreaterThan(0);
    expect(on[5]).toBeLessThan(120);
    expect(on[0]).toBeGreaterThan(1000);
    for (const at of on.slice(5)) expect(at).toBeLessThan(250);
    const behind = feet("goal");
    expect(behind).toHaveLength(4);
    for (const at of behind) {
      expect(at).toBeGreaterThan(20);
      expect(at).toBeLessThan(250);
    }
    // no tree stands in a fence
    const { at: frame, parts: river } = FESTIVAL_RIVER;
    const turn = frame.turn ?? 0;
    const panels = [...parts("fence-pitch-foot-"), ...parts("fence-goal-foot-")].map(partBounds);
    for (const trunk of river.filter((p) => p.name.endsWith("-trunk"))) {
      const { x, z } = trunk.position;
      const place = {
        x: frame.x + x * Math.cos(turn) + z * Math.sin(turn),
        z: frame.z - x * Math.sin(turn) + z * Math.cos(turn),
      };
      for (const { min, max } of panels)
        expect(Math.hypot(place.x - (min.x + max.x) / 2, place.z - (min.z + max.z) / 2)).toBeGreaterThan(60);
    }
  });

  it("stands the table tennis table on its paved spot, 76 cm high", () => {
    const top = modelBounds(parts("tennis-top"));
    const spot = modelBounds(parts("tennis-spot"));
    expect(top.max.y - ground).toBeCloseTo(76, 5);
    expect(top.min.x).toBeGreaterThan(spot.min.x);
    expect(top.max.x).toBeLessThan(spot.max.x);
    expect(top.min.z).toBeGreaterThan(spot.min.z);
    expect(top.max.z).toBeLessThan(spot.max.z);
  });

  it("lets nobody through a fence, but to the toilets and out to the street", () => {
    const world = festivalWalkWorld();
    /**
     * Walks straight somewhere.
     *
     * @param from - where they start
     * @param from.x - across
     * @param from.z - along
     * @param to - where they want to go
     * @param to.x - across
     * @param to.z - along
     * @returns how far they are from there in the end
     */
    const left = (from: { x: number; z: number }, to: { x: number; z: number }): number => {
      const end = world.move({ ...from, y: ground }, { x: to.x - from.x, z: to.z - from.z });
      return Math.hypot(end.x - to.x, end.z - to.z);
    };
    // through the banners along the street, and through the ball fence: no
    expect(left({ x: 700, z: 1150 }, { x: 700, z: 950 })).toBeGreaterThan(50);
    const { world: placed, top } = FESTIVAL_FENCE_SPOTS.pitch;
    const middle = placed(100, top + 200);
    const beyond = placed(100, top + 5);
    expect(left(middle, beyond)).toBeGreaterThan(50);
    // past the barriers at the car park's side, and behind the yard's fence to the toilet trailer: yes
    const gap = way.to - 45;
    expect(left({ x: gap, z: 540 }, { x: gap, z: 840 })).toBeLessThan(5);
    // (along the lane between the yard and the containers)
    const path = -4150;
    expect(left({ x: way.from + 200, z: path }, { x: wall + 100, z: path })).toBeLessThan(5);
  });
});
