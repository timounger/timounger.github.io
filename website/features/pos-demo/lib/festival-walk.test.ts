/**
 * Unit tests for walking through the festival tent on foot.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Vec3 } from "./box-model";
import { FESTIVAL_FENCE_PARTS } from "./festival-fences";
import { FESTIVAL_BANK } from "./festival-bank";
import { FESTIVAL_HOME_COURT } from "./festival-home-court";
import { outOf } from "./festival-houses";
import { FESTIVAL_FLOOR, FESTIVAL_GROUNDS_SPOTS, FESTIVAL_WALK_START } from "./festival-scene";
import { turnedBounds } from "./festival-turned";
import { copies, group, part } from "./festival-test-helpers";
import { festivalWalkWorld, WALKER, walkWorld } from "./festival-walk";

/** How far apart the places are that are tried walking to. */
const GRID = 20;

/**
 * Every place someone gets to on foot from the start, on a grid.
 *
 * @returns the places (their feet there)
 */
function reached(): Vec3[] {
  const world = festivalWalkWorld();
  const seen = new Map<string, Vec3>();
  const key = (p: Vec3): string => `${Math.round(p.x / GRID)}:${Math.round(p.z / GRID)}:${Math.round(p.y / GRID)}`;
  const queue: Vec3[] = [FESTIVAL_WALK_START];
  seen.set(key(FESTIVAL_WALK_START), FESTIVAL_WALK_START);
  for (let i = 0; i < queue.length; i++) {
    const from = queue[i];
    for (const [dx, dz] of [
      [GRID, 0],
      [-GRID, 0],
      [0, GRID],
      [0, -GRID],
    ]) {
      const ground = world.stand(from.x + dx, from.z + dz, from.y);
      // (only straight steps: the walker also gets through wherever these do)
      const half = world.stand(from.x + dx / 2, from.z + dz / 2, from.y);
      if (ground === null || half === null) continue;
      const to = { x: from.x + dx, y: ground, z: from.z + dz };
      if (seen.has(key(to))) continue;
      seen.set(key(to), to);
      queue.push(to);
    }
  }
  return [...seen.values()];
}

describe("walking through the festival tent", () => {
  const places = reached();
  const inside = (p: Vec3, b: { min: Vec3; max: Vec3 }, room = 0): boolean =>
    p.x > b.min.x - room && p.x < b.max.x + room && p.z > b.min.z - room && p.z < b.max.z + room;

  it("starts on the floor before the food counter, with room to stand", () => {
    const world = festivalWalkWorld();
    const ground = world.stand(FESTIVAL_WALK_START.x, FESTIVAL_WALK_START.z, FESTIVAL_WALK_START.y);
    expect(Math.abs((ground ?? Infinity) - FESTIVAL_FLOOR)).toBeLessThan(1);
    expect(FESTIVAL_WALK_START.z).toBeLessThan(partBounds(part("counter-tarp-front")).min.z - WALKER.radius);
  });

  it("gets all through the hall, to the bar and behind the counter", () => {
    const tent = group("tent-");
    const onFloor = places.filter((p) => Math.abs(p.y - FESTIVAL_FLOOR) < 10 && inside(p, tent));
    // far along the tent and across it
    expect(Math.min(...onFloor.map((p) => p.z))).toBeLessThan(tent.min.z + 200);
    expect(Math.min(...onFloor.map((p) => p.x))).toBeLessThan(tent.min.x + 100);
    expect(Math.max(...onFloor.map((p) => p.x))).toBeGreaterThan(tent.max.x - 100);
    // before the bar's tables, where the waiters fetch the drinks
    const barTables = copies("bar-table");
    for (const table of barTables) {
      expect(
        onFloor.some((p) => p.x > table.max.x && p.x < table.max.x + 80 && p.z > table.min.z && p.z < table.max.z),
      ).toBe(true);
    }
    // into the kitchen behind the counter
    const counterBack = partBounds(part("counter-tarp-back")).max.z;
    expect(onFloor.some((p) => p.z > counterBack + 40)).toBe(true);
  });

  it("never gets onto or through tables, benches, the counter and the walls", () => {
    const tables = [
      ...copies("beer-set"),
      ...copies("bar-table"),
      ...copies("white-table"),
      partBounds(part("counter-tarp-top")),
      partBounds(part("counter-tarp-chicken-top")),
    ];
    // (the sets' boxes hold the room between table and bench too: nobody fits in there standing)
    const among = places.filter((p) => tables.some((table) => inside(p, table, -WALKER.radius)));
    expect(among.map((p) => `${p.x},${p.z}`)).toEqual([]);
    // nobody stands on a table: the only heights reached above a step are the stage and what lies on it, and
    // the terrace up the steps and the ramp before the bank, and the higher ground up the embankment
    const deck = partBounds(part("stage-deck"));
    const stage = group("stage-");
    const steps = FESTIVAL_BANK.parts.filter((p) => /^outside-bank-(terrace|step-|ramp$)/.test(p.name));
    const terrace = turnedBounds({ ...FESTIVAL_BANK, parts: steps });
    const { foot } = FESTIVAL_GROUNDS_SPOTS.bank;
    // (and the low pile of boards in the yard behind the stage)
    const boards = modelBounds(FESTIVAL_FENCE_PARTS.filter((p) => p.name.startsWith("outside-fence-board-")));
    const high = places.filter((p) => p.y > FESTIVAL_FLOOR + WALKER.step);
    expect(
      high
        .filter(
          (p) =>
            !inside(p, stage) && !terrace.some((b) => inside(p, b, WALKER.radius)) && !inside(p, boards) && p.x < foot,
        )
        .map((p) => `${p.x},${p.y},${p.z}`),
    ).toEqual([]);
    // (nor higher than the stage, but on the steps at the home's courtyard)
    const courtSteps = FESTIVAL_HOME_COURT.parts.filter((p) => /-home-steps-\d$/.test(p.name));
    const onSteps = turnedBounds({ ...FESTIVAL_HOME_COURT, parts: courtSteps });
    const others = high.filter((p) => !onSteps.some((b) => inside(p, b, WALKER.radius)));
    expect(Math.max(...others.map((p) => p.y))).toBeLessThan(deck.max.y + WALKER.step);
  });

  it("comes up the stairs onto the stage, and only up the stairs", () => {
    const deck = partBounds(part("stage-deck"));
    const onStage = places.filter((p) => inside(p, deck, -WALKER.radius) && Math.abs(p.y - deck.max.y) < 10);
    expect(onStage.length).toBeGreaterThan(50);
    // all over it: by its front edge and far back, left and right
    expect(Math.max(...onStage.map((p) => p.z))).toBeGreaterThan(deck.max.z - 80);
    expect(Math.max(...onStage.map((p) => p.x)) - Math.min(...onStage.map((p) => p.x))).toBeGreaterThan(400);
    // on each step of both stairs
    for (const side of ["left", "right"]) {
      for (const step of [1, 2, 3]) {
        const tread = group(`stage-stair-${side}-step-${step}`);
        expect(
          places.some((p) => inside(p, tread) && Math.abs(p.y - tread.max.y) < 1),
          `${side} ${step}`,
        ).toBe(true);
      }
    }
    // not straight up its front: a step from the floor onto the deck is too high
    const world = festivalWalkWorld();
    const middle = (deck.min.x + deck.max.x) / 2;
    const before = { x: middle, y: FESTIVAL_FLOOR, z: deck.max.z + 100 };
    expect(world.stand(before.x, before.z, before.y)).not.toBeNull();
    const pushed = world.move(before, { x: 0, z: -300 });
    expect(Math.abs(pushed.y - FESTIVAL_FLOOR)).toBeLessThan(1);
    expect(pushed.z).toBeGreaterThan(deck.max.z);
  });

  it("slides along what is in the way and steps up only what is low enough", () => {
    const floor = { min: { x: -500, y: -10, z: -500 }, max: { x: 500, y: 0, z: 500 } };
    const wall = { min: { x: 100, y: 0, z: -500 }, max: { x: 110, y: 200, z: 500 } };
    const step = { min: { x: -200, y: 0, z: -100 }, max: { x: -100, y: 25, z: 100 } };
    const table = { min: { x: -100, y: 70, z: 200 }, max: { x: 100, y: 76, z: 300 } };
    const world = walkWorld([floor, wall, step, table]);
    // against the wall at a slant: stopped before it, still getting on along it
    const slid = world.move({ x: 0, y: 0, z: 0 }, { x: 200, z: 100 });
    expect(slid.x).toBeLessThanOrEqual(wall.min.x - WALKER.radius + 0.001);
    expect(slid.x).toBeGreaterThan(wall.min.x - WALKER.radius - WALKER.stride);
    expect(slid.z).toBeCloseTo(100, 5);
    // up the step and down again
    const up = world.move({ x: 0, y: 0, z: 0 }, { x: -150, z: 0 });
    expect(up.y).toBe(25);
    expect(world.move(up, { x: 150, z: 0 }).y).toBe(0);
    // not under or onto the table top (its legs left out: the top alone is in the way of the body)
    const stopped = world.move({ x: 0, y: 0, z: 0 }, { x: 0, z: 400 });
    expect(stopped.z).toBeLessThanOrEqual(table.min.z - WALKER.radius + 0.001);
    // not off the floor's edge
    expect(world.stand(600, 0, 0)).toBeNull();
  });
});

describe("walking up to the bank", () => {
  it("goes up the ramp evenly, without a step, for wheelchairs too", () => {
    const { at } = FESTIVAL_BANK;
    const foot = outOf(at, { x: -155, z: 2192 });
    const top = outOf(at, { x: -512, z: 1683 });
    const world = festivalWalkWorld();
    const count = 60;
    const heights: (number | null)[] = [];
    let feet = FESTIVAL_WALK_START.y;
    for (let k = 0; k <= count; k++) {
      const share = k / count;
      const ground = world.stand(foot.x + (top.x - foot.x) * share, foot.z + (top.z - foot.z) * share, feet);
      heights.push(ground);
      feet = ground ?? feet;
    }
    expect(heights).not.toContain(null);
    const levels = heights.map(Number);
    const steps = levels.slice(1).map((level, k) => Math.abs(level - levels[k]));
    // (nowhere more than a little edge where it meets the terrace, far less than a stair)
    expect(Math.max(...steps)).toBeLessThan(8);
    expect(levels[count] - levels[0]).toBeGreaterThan(55);
  });
});
