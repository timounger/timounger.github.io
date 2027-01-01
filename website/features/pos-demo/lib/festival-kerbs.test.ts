/**
 * Unit tests for the kerb stones along the street: high and low ones with a
 * slanting one between them, and the ground rising up to them.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { partBounds, type BoxPart } from "./box-model";
import { FESTIVAL_GROUNDS_SPOTS } from "./festival-scene";
import { FESTIVAL_KERB_PARTS, KERB_SIDES, KERB_STONE, kerbHeightAt } from "./festival-kerbs";
import { STREET_WIDTH, streetAt } from "./festival-survey";

const { ground, street, way, petrol } = FESTIVAL_GROUNDS_SPOTS;
const [tent, station] = KERB_SIDES;

const all = (name: RegExp): BoxPart[] => FESTIVAL_KERB_PARTS.filter((p) => name.test(p.name));

describe("the kerb stones", () => {
  it("are low at the ways in and the crossing, high between them", () => {
    // the bank's car park, the crossing, the drive-in
    for (const x of [-3500, -2900, -800, -450, 4700, 5300]) expect(kerbHeightAt(tent, x), `${x}`).toBe(KERB_STONE.low);
    for (const x of [-5000, -1500, 0, 3500, 6500]) expect(kerbHeightAt(tent, x), `${x}`).toBe(KERB_STONE.high);
    // the fire station, the crossing, the petrol station's way and its entrance
    for (const x of [-5000, -2500, -500, 600, 3080, 4050])
      expect(kerbHeightAt(station, x), `${x}`).toBe(KERB_STONE.low);
    for (const x of [-7000, -1500, 2000, 6000]) expect(kerbHeightAt(station, x), `${x}`).toBe(KERB_STONE.high);
  });

  it("change their height over one slanting stone", () => {
    for (const side of KERB_SIDES) {
      for (const { from, to } of side.low) {
        for (const [low, high] of [
          [from, from - KERB_STONE.l],
          [to, to + KERB_STONE.l],
        ]) {
          expect(kerbHeightAt(side, low)).toBe(KERB_STONE.low);
          expect(kerbHeightAt(side, (low + high) / 2)).toBeCloseTo((KERB_STONE.low + KERB_STONE.high) / 2, 5);
          expect(kerbHeightAt(side, high)).toBe(KERB_STONE.high);
        }
      }
    }
  });

  it("lie along the street's two kerbs, never over the street, each with a name of its own", () => {
    expect(new Set(FESTIVAL_KERB_PARTS.map((p) => p.name)).size).toBe(FESTIVAL_KERB_PARTS.length);
    for (const [k, off, side] of [
      [1, 0, -1],
      [2, STREET_WIDTH, 1],
    ]) {
      for (const p of all(new RegExp(`^outside-kerbstone-${k}-\\d`))) {
        if (p.kind !== "quad") throw new Error(`${p.name} is no face`);
        for (const { x, y, z } of p.points) {
          const back = side * (z - streetAt(x) - off);
          expect(back, p.name).toBeGreaterThan(-8);
          expect(back, p.name).toBeLessThan(KERB_STONE.broad + 8);
          expect(y - ground).toBeLessThan(KERB_STONE.high + 0.01);
        }
      }
    }
  });

  it("leave the way in open, and come down round its corners to the pavement", () => {
    for (const p of all(/^outside-kerbstone-1-\d+-\d+-top$/)) {
      const { min, max } = partBounds(p);
      expect(max.x < way.from - 500 || min.x > way.to + 500, p.name).toBe(true);
    }
    for (const which of [1, 2]) {
      const tops = all(new RegExp(`^outside-kerbstone-corner-${which}-\\d+-top$`)).map((p) => partBounds(p).max.y);
      expect(tops[0] - ground).toBeCloseTo(KERB_STONE.high, 1);
      expect(tops[tops.length - 1] - ground).toBeCloseTo(KERB_STONE.low, 5);
      for (let i = 1; i < tops.length; i++) expect(tops[i]).toBeLessThanOrEqual(tops[i - 1]);
    }
  });

  it("have the ground behind them rise to their top, nowhere beyond the pavement or the verge", () => {
    const rises = all(/^outside-kerbstone-\d-rise-/);
    expect(rises.length).toBeGreaterThan(100);
    for (const p of rises) {
      const { min, max } = partBounds(p);
      expect(max.y - ground, p.name).toBeGreaterThan(KERB_STONE.low);
      expect(min.y - ground, p.name).toBeLessThan(1);
      expect(min.z > street.inner(max.x) - 60 && max.z < street.far(max.x) + 60, p.name).toBe(true);
    }
    expect(petrol.verge).toBeLessThan(street.far(0) - streetAt(0) - STREET_WIDTH);
  });
});
