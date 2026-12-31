/**
 * Unit tests for the small things round the festival tent (lamps, signs,
 * covers, the board), the vehicles standing there and the meadow's path.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds, type BoxPart } from "./box-model";
import { FESTIVAL_BANK } from "./festival-bank";
import { carBounds, FESTIVAL_CARS } from "./festival-cars";
import { FESTIVAL_FAIR_PARTS } from "./festival-fair";
import { FESTIVAL_FENCE_PARTS } from "./festival-fences";
import { FESTIVAL_GROUNDS_PARTS } from "./festival-grounds";
import { homeRiseAt } from "./festival-home-ground";
import { FESTIVAL_MEADOW_PATH } from "./festival-neighbours";
import { FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS, FESTIVAL_OUTSIDE_PARTS, type TurnedParts } from "./festival-scene";
import { FESTIVAL_SURROUNDINGS_PARTS } from "./festival-surroundings";
import { placed, turnedBounds } from "./festival-turned";
import { FESTIVAL_VEHICLES } from "./festival-vehicles";

const { ground, paved, bank } = FESTIVAL_GROUNDS_SPOTS;

/**
 * The small things whose names match.
 *
 * @param name - what their names look like
 * @returns the parts
 */
const parts = (name: RegExp): BoxPart[] => FESTIVAL_SURROUNDINGS_PARTS.filter((p) => name.test(p.name));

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

/** Whatever stands up from the ground and is no part of these small things. */
const STANDING = [...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_FENCE_PARTS, ...FESTIVAL_FAIR_PARTS, ...FESTIVAL_GROUNDS_PARTS]
  .filter(
    (p) => !FESTIVAL_SURROUNDINGS_PARTS.includes(p) && !/^outside-(embankment|home-|forecourt-\D*\d+$)/.test(p.name),
  )
  .map((p) => ({ name: p.name, box: partBounds(p) }))
  .filter(({ box }) => box.max.y > paved + 5);

describe("the path across the meadow", () => {
  it("runs from the bank's car park right to the map's far edge, no tree on it", () => {
    const path = partBounds(FESTIVAL_MEADOW_PATH);
    expect(path.min.z - FESTIVAL_GROUND.min.z).toBeLessThan(2);
    expect(path.min.z).toBeGreaterThan(FESTIVAL_GROUND.min.z);
    const lot = FESTIVAL_BANK.parts.find((p) => p.name === "outside-bank-lot");
    if (lot?.kind !== "flat" || FESTIVAL_MEADOW_PATH.kind !== "flat") throw new Error("no car park or path");
    const corners = lot.outline.map((p) => {
      const at = { x: p.x, y: 0, z: p.z };
      return placed({ min: at, max: at }, FESTIVAL_BANK.at).min;
    });
    // (the car park's back end reaches at least that far where the path begins)
    expect(Math.min(...corners.map((p) => p.z))).toBeLessThan(path.max.z);
    expect(corners.some((p) => p.x < path.max.x && p.z < path.max.z + 10)).toBe(true);
    const { outline } = FESTIVAL_MEADOW_PATH;
    const half = outline.length / 2;
    const trunks = FESTIVAL_GROUNDS_PARTS.filter((p) => p.name.endsWith("-trunk")).map(partBounds);
    for (let i = 1; i < half; i++) {
      const [a, b] = [outline[i - 1], outline[i]];
      for (const t of trunks.filter((box) => box.max.z > b.z && box.min.z < a.z)) {
        const right = a.x + ((t.min.z - a.z) / (b.z - a.z)) * (b.x - a.x);
        expect(t.min.x > right || t.max.x < right - 200).toBe(true);
      }
    }
  });
});

describe("the small things round the tent", () => {
  it("stand free of everything else", () => {
    for (const p of FESTIVAL_SURROUNDINGS_PARTS) {
      const box = partBounds(p);
      if (box.max.y > paved + 5 && !p.name.startsWith("outside-poster-") && !p.name.includes("-head"))
        expect(
          STANDING.filter((other) => overlap(box, other.box)).map((other) => other.name),
          p.name,
        ).toEqual([]);
    }
  });

  it("has lamps, a column and a board standing on the ground before the home", () => {
    const poles = parts(/^outside-home-lamp-\d-pole$/).map(partBounds);
    expect(poles).toHaveLength(4);
    for (const b of poles)
      expect(b.min.y - ground).toBeCloseTo(homeRiseAt((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, bank), 5);
    const column = modelBounds(parts(/^outside-charging-column/));
    expect(column.max.y - column.min.y).toBeCloseTo(190, 5);
    const board = parts(/^outside-board-side-/);
    expect(board).toHaveLength(3);
    expect(modelBounds(board).max.x).toBeLessThan(FESTIVAL_GROUND.max.x);
  });

  it("has the covers and slabs flush with the tarmac", () => {
    const flush = parts(/^outside-(cover|corner-slabs)-/).map(partBounds);
    expect(flush).toHaveLength(2 * (8 + 4) + 2);
    for (const b of flush) {
      expect(b.max.y).toBeGreaterThan(paved);
      expect(b.max.y - paved).toBeLessThan(0.5);
    }
  });
});

/**
 * Whether a box reaches into the room a turned vehicle takes, seen in the
 * vehicle's own frame (the boxes round its slanting parts are bigger than it).
 *
 * @param vehicle - the vehicle
 * @param box - the box
 * @returns whether it does
 */
function reachesInto(vehicle: TurnedParts, box: Bounds): boolean {
  const { at, parts: own } = vehicle;
  const [cos, sin] = [Math.cos(at.turn ?? 0), Math.sin(at.turn ?? 0)];
  const corners = [box.min.x, box.max.x].flatMap((x) =>
    [box.min.z, box.max.z].map((z) => ({
      x: (x - at.x) * cos - (z - at.z) * sin,
      z: (x - at.x) * sin + (z - at.z) * cos,
    })),
  );
  const { min, max } = modelBounds(own);
  return (
    Math.min(...corners.map((p) => p.x)) < max.x &&
    Math.max(...corners.map((p) => p.x)) > min.x &&
    Math.min(...corners.map((p) => p.z)) < max.z &&
    Math.max(...corners.map((p) => p.z)) > min.z
  );
}

describe("the vehicles round the tent", () => {
  const boxes = FESTIVAL_VEHICLES.map((vehicle) => modelBounds(vehicle.parts)).map((b, i) =>
    placed(b, FESTIVAL_VEHICLES[i].at),
  );

  it("are a lorry with its trailer, five vans, a tractor and a small trailer, on the ground on their wheels", () => {
    expect(FESTIVAL_VEHICLES).toHaveLength(9);
    for (const { parts: own, at } of FESTIVAL_VEHICLES) {
      const wheels = own.filter((p) => p.name.includes("-wheel-")).map(partBounds);
      expect(wheels).toHaveLength(4);
      for (const b of wheels) expect(b.min.y).toBeCloseTo(0, 5);
      expect([ground, paved]).toContain(at.y);
    }
    const names = FESTIVAL_VEHICLES.flatMap((vehicle) => vehicle.parts.map((p) => p.name));
    expect(new Set(names).size).toBe(names.length);
  });

  it("have a silver van by the tree before the kitchen end, between the cabinet and the fence, its nose to the stream", () => {
    const vans = FESTIVAL_VEHICLES.filter(({ parts: own }) => own[0].material === "routerSilver");
    expect(vans).toHaveLength(1);
    const [{ parts: own, at }] = vans;
    const box = placed(modelBounds(own), at);
    const [cabinet] = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name === "outside-entry-cabinet").map(partBounds);
    const [trunk] = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name === "outside-entry-tree-trunk").map(partBounds);
    expect(box.max.x).toBeLessThan(trunk.min.x);
    expect(box.min.x).toBeLessThan(cabinet.min.x);
    expect(at.z).toBeGreaterThan(cabinet.max.z);
    expect(Math.sin(at.turn ?? 0)).toBeLessThan(-0.99);
  });

  it("have the butcher's logo on one bonnet only, square and to be read from before it", () => {
    const signs = FESTIVAL_VEHICLES.flatMap(({ parts: own }) => own.filter((p) => p.material === "printVan"));
    expect(signs).toHaveLength(1);
    const [sign] = signs;
    expect(sign.name).toBe("outside-van-5-sign");
    const [lowerLeft, lowerRight, , upperLeft] = sign.kind === "quad" ? sign.points : [];
    const wide = lowerRight.x - lowerLeft.x;
    // (left to right as one looks at its nose; the lower edge towards the nose)
    expect(wide).toBeGreaterThan(0);
    expect(lowerLeft.z).toBeGreaterThan(upperLeft.z);
    expect(Math.hypot(upperLeft.y - lowerLeft.y, upperLeft.z - lowerLeft.z)).toBeCloseTo(wide, 1);
  });

  it("stand clear of each other, of the cars, the fair and everything else", () => {
    boxes.forEach((a, i) => {
      for (const b of boxes.slice(i + 1)) expect(overlap(a, b)).toBe(false);
      const own = turnedBounds(FESTIVAL_VEHICLES[i]);
      expect(FESTIVAL_CARS.filter((car) => own.some((b) => overlap(b, carBounds(car))))).toEqual([]);
      expect(
        STANDING.filter(({ box }) => own.some((b) => overlap(b, box)) && reachesInto(FESTIVAL_VEHICLES[i], box)).map(
          ({ name }) => name,
        ),
        FESTIVAL_VEHICLES[i].parts[0].name,
      ).toEqual([]);
    });
  });
});
