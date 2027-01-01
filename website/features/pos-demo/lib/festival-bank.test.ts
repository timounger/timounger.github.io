/**
 * Unit tests for the bank: at its measured place across from the fire
 * station, its floors, balconies and roof, its way in and its car park.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type BoxPart, type Bounds } from "./box-model";
import { FESTIVAL_BANK } from "./festival-bank";
import { outOf } from "./festival-houses";
import { FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS } from "./festival-scene";
import { part } from "./festival-test-helpers";
import { turnedBounds } from "./festival-turned";

const { ground, street } = FESTIVAL_GROUNDS_SPOTS;
const { at, parts } = FESTIVAL_BANK;

const one = (name: string): BoxPart => part(`outside-bank-${name}`, parts);
const box = (name: string): Bounds => partBounds(one(name));
const all = (name: RegExp): BoxPart[] => parts.filter((p) => name.test(p.name.replace("outside-bank-", "")));

/**
 * The outline of a flat part.
 *
 * @param name - the part's name
 * @returns its corners
 */
function outline(name: string): { x: number; z: number }[] {
  const flat = one(name);
  if (flat.kind !== "flat") throw new Error(`${name} is no flat part`);
  return flat.outline;
}

describe("the bank", () => {
  it("stands where it was measured, on the tent's side of the street, within the map", () => {
    const names = parts.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    // (the roof's front corner towards the stream)
    const roof = box("roof");
    const corner = outOf(at, { x: roof.max.x, z: roof.max.z });
    expect(Math.hypot(corner.x + 5360, corner.z - 1012)).toBeLessThan(25);
    for (const b of turnedBounds(FESTIVAL_BANK)) {
      expect(b.min.x).toBeGreaterThan(FESTIVAL_GROUND.min.x);
      expect(b.min.y).toBeGreaterThanOrEqual(ground - 0.01);
    }
    // nothing built on the pavement or the street (a crown may reach over it)
    for (const p of parts.filter(({ name }) => !name.endsWith("-crown"))) {
      const b = partBounds(p);
      const corners = p.kind === "flat" ? p.outline : [b.min.x, b.max.x].map((x) => ({ x, z: b.max.z }));
      for (const front of corners.map((corner) => outOf(at, corner))) {
        expect(front.z, p.name).toBeLessThan(street.inner(front.x) + 0.01);
      }
    }
  });

  it("has two floors under a broad roof edge, balconies out under it, the round tower at the back", () => {
    const [body, upper, roof] = [box("body"), box("upper"), box("roof")];
    expect(body.min.y).toBeCloseTo(ground, 5);
    expect(upper.min.y).toBeCloseTo(body.max.y, 5);
    expect(roof.min.y).toBeCloseTo(upper.max.y, 5);
    expect(roof.max.y - ground).toBeCloseTo(800, 5);
    expect(roof.max.z).toBeGreaterThan(upper.max.z + 200);
    expect(roof.max.x).toBeGreaterThan(upper.max.x + 100);
    expect(box("balcony-1").max.x).toBeGreaterThan(roof.max.x);
    for (const parapet of all(/^parapet-/).map(partBounds)) {
      expect(parapet.max.y).toBeLessThan(roof.min.y - 100);
      expect(parapet.min.y).toBeGreaterThan(ground + 300);
    }
    // (the tower goes up through all floors)
    for (const b of [body, upper, roof]) expect(b.min.z).toBeCloseTo(-390, 5);
    // on the roof's edge and the terrace's parapet solar panels, five in each row
    expect(all(/^solar-1-/)).toHaveLength(5);
    expect(all(/^solar-2-/)).toHaveLength(5);
    for (const panel of all(/^solar-/)) expect(panel.material).toBe("printSolar");
    expect(modelBounds(all(/^solar-1-/)).max.y).toBeLessThan(roof.max.y);
  });

  it("is come into up the steps, beside the tree behind its wall", () => {
    const terrace = box("terrace");
    expect(box("entrance-1").min.y).toBeCloseTo(terrace.max.y, 5);
    expect(box("canopy").min.y).toBeGreaterThan(box("entrance-1").max.y);
    let above = terrace;
    const steps = all(/^step-/).map(partBounds);
    expect(steps).toHaveLength(4);
    for (const step of steps) {
      expect(above.max.y - step.max.y).toBeCloseTo(14, 5);
      expect(step.min.z).toBeCloseTo(above.max.z, 5);
      above = step;
    }
    expect(above.max.y).toBeGreaterThan(ground + 5);
    const [wall, trunk, hedge] = [box("tree-wall"), box("tree-trunk"), box("tree-wall-hedge")];
    expect(trunk.min.z).toBeGreaterThan(above.max.z);
    expect(trunk.max.z).toBeLessThan(wall.min.z);
    expect(hedge.min.z).toBeCloseTo(wall.max.z, 5);
    // the ramp's wall is beside the steps, not in them
    expect(box("ramp-wall").min.x).toBeGreaterThan(terrace.max.x - 20);
  });

  it("has its car park beside it, open to the pavement, a row of cars along each side", () => {
    const lot = outline("lot");
    const open = lot.filter((p) => {
      const place = outOf(at, p);
      return Math.abs(place.z - street.inner(place.x)) < 0.01;
    });
    expect(open.length).toBeGreaterThan(3);
    // (its corners at the bridge and at the lawn, as measured)
    const [bridge, , , lawn] = lot.slice(open.length).map((p) => outOf(at, p));
    expect(Math.hypot(bridge.x + 2341, bridge.z - 1240)).toBeLessThan(60);
    expect(Math.hypot(lawn.x + 3438, lawn.z - 23)).toBeLessThan(60);
    const rows = [1, 2].map((row) => all(new RegExp(`^lot-line-${row}-`)).map(partBounds));
    expect(rows.map((lines) => lines.length)).toEqual([13, 6]);
    for (const line of rows.flat()) {
      expect(line.min.y).toBeCloseTo(box("lot").max.y, 5);
      expect(line.min.x).toBeGreaterThanOrEqual(box("lot").min.x);
      expect(line.max.x).toBeLessThanOrEqual(box("lot").max.x);
    }
    expect(rows[1][0].min.x - rows[0][0].max.x).toBeGreaterThan(500);
    // the building and its hedge are clear of it
    expect(box("roof").max.x).toBeLessThan(box("lot").min.x);
    expect(box("lot-hedge").max.x).toBeLessThan(box("lot").min.x);
  });
});
