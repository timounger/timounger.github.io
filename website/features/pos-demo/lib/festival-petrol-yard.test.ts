/**
 * Unit tests for what stands round the petrol station: at its measured
 * places, on the ground, clear of the station, the street and the stream.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds, type BoxPart } from "./box-model";
import { FESTIVAL_PETROL_YARD_PARTS } from "./festival-petrol-yard";
import { FESTIVAL_HOME } from "./festival-home";
import { FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS, FESTIVAL_PETROL, FESTIVAL_RIVER_FURTHER } from "./festival-scene";
import { STREET_WIDTH, streetAt } from "./festival-survey";
import { turnedBounds } from "./festival-turned";
import { festivalWalkWorld } from "./festival-walk";

const { ground } = FESTIVAL_GROUNDS_SPOTS;

/**
 * The parts whose names begin alike.
 *
 * @param start - how they begin (after `outside-petrol-`)
 * @returns the parts
 */
const named = (start: string): BoxPart[] =>
  FESTIVAL_PETROL_YARD_PARTS.filter((p) => p.name.startsWith(`outside-petrol-${start}`));

/**
 * Whether two boxes overlap by more than a little.
 *
 * @param a - the one
 * @param b - the other
 * @returns whether they do
 */
const overlap = (a: Bounds, b: Bounds): boolean =>
  (["x", "y", "z"] as const).every((k) => a.min[k] < b.max[k] - 5 && b.min[k] < a.max[k] - 5);

describe("what stands round the petrol station", () => {
  it("has a name of its own each, stands on the ground and within the map", () => {
    const names = FESTIVAL_PETROL_YARD_PARTS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    const all = modelBounds(FESTIVAL_PETROL_YARD_PARTS);
    expect(all.min.y).toBeGreaterThanOrEqual(ground - 0.01);
    expect(all.min.x).toBeGreaterThan(FESTIVAL_GROUND.min.x);
    expect(all.max.z).toBeLessThan(FESTIVAL_GROUND.max.z);
  });

  it("stands clear of the station's buildings and of the street", () => {
    const station = turnedBounds(FESTIVAL_PETROL);
    for (const p of FESTIVAL_PETROL_YARD_PARTS) {
      const b = partBounds(p);
      expect(b.min.z, p.name).toBeGreaterThan(streetAt(b.max.x) + STREET_WIDTH - 20);
      // (leaves may touch a wall, nothing built does; the shed standing aslant: see below)
      if (!/-(hedge|beech|tree|timber)-/.test(p.name)) {
        for (const other of station) expect(overlap(b, other), p.name).toBe(false);
      }
    }
    // the timber shed ends before the car wash's front, beside its corner
    const wash = turnedBounds({
      ...FESTIVAL_PETROL,
      parts: FESTIVAL_PETROL.parts.filter((p) => p.name === "outside-petrol-wash-shell-side-2"),
    });
    const beside = partBounds(named("timber-wall-right")[0]);
    expect(beside.max.z).toBeLessThan(Math.min(...wash.map((b) => b.min.z)));
    expect(FESTIVAL_HOME.at.x).toBeGreaterThan(modelBounds(named("house")).max.x);
  });

  it("puts the neighbours' house behind the station: two floors, a red saddle roof, the staircase tower before it", () => {
    const walls = partBounds(named("house-walls")[0]);
    const tower = partBounds(named("house-tower")[0]);
    const roof = partBounds(named("house-roof")[0]);
    // its corner as measured
    expect(Math.hypot(walls.min.x - 2556, walls.min.z - 6370)).toBeLessThan(5);
    expect(walls.max.y - ground).toBeGreaterThan(400);
    expect(roof.min.y).toBeLessThan(walls.max.y);
    expect(roof.max.y).toBeGreaterThan(walls.max.y + 300);
    expect(tower.min.z).toBeLessThan(walls.min.z);
    expect(tower.max.y).toBeGreaterThan(walls.max.y);
    // the windows on its front, none hidden behind the tower
    const frames = named("house-window").filter((p) => p.name.endsWith("-frame"));
    expect(frames.length).toBeGreaterThanOrEqual(6);
    for (const frame of frames.map(partBounds)) {
      expect(frame.max.z).toBeCloseTo(walls.min.z, 5);
      expect(frame.max.x < tower.min.x || frame.min.x > tower.max.x).toBe(true);
      expect(frame.min.x).toBeGreaterThan(walls.min.x);
      expect(frame.max.x).toBeLessThan(walls.max.x);
    }
  });

  it("sets the flagpole, the vacuum cleaner and the mill's sign on the meadow beside the stream", () => {
    const { at } = FESTIVAL_RIVER_FURTHER;
    const bank = (z: number): number =>
      at.x + (z - at.z) * Math.tan(at.turn ?? 0) + FESTIVAL_GROUNDS_SPOTS.stream.half / Math.cos(at.turn ?? 0);
    const pole = partBounds(named("flagpole")[0]);
    expect((pole.min.x + pole.max.x) / 2).toBeCloseTo(346, 0);
    expect(pole.max.y - ground).toBeCloseTo(600, 0);
    for (const b of [pole, modelBounds(named("vacuum")), modelBounds(named("mill"))]) {
      expect(b.min.x).toBeGreaterThan(bank(b.max.z) + 100);
    }
    // the sign on the board's face towards the street
    const board = partBounds(named("mill-board")[0]);
    const sign = named("mill-sign")[0];
    expect(sign.material).toBe("signMill");
    expect(partBounds(sign).min.z).toBeLessThan(board.min.z + 15);
    expect(partBounds(sign).max.y).toBeLessThan(board.max.y);
  });

  it("leaves the way to the back free to walk: from the street past the station to the carport", () => {
    const world = festivalWalkWorld();
    let at = { x: 800, y: ground, z: 2300 };
    for (const to of [
      { x: 900, z: 3600 },
      { x: 960, z: 5000 },
      { x: 1050, z: 6000 },
    ]) {
      at = world.move(at, { x: to.x - at.x, z: to.z - at.z });
      expect(Math.hypot(at.x - to.x, at.z - to.z), JSON.stringify(to)).toBeLessThan(5);
    }
  });

  it("lets people walk under the canopy, between the pumps and the shop", () => {
    const world = festivalWalkWorld();
    const { at } = FESTIVAL_PETROL;
    const from = { x: at.x - 600, y: ground, z: at.z + 250 };
    const end = world.move(from, { x: 1100, z: -90 });
    expect(Math.hypot(end.x - at.x - 500, end.z - at.z - 160)).toBeLessThan(5);
  });
});
