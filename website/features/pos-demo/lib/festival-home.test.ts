/**
 * Unit tests for the senior citizens' home: the front wing at its measured
 * place on the higher ground, the courtyard and the link behind it as far as
 * the map reaches.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type BoxPart, type Bounds } from "./box-model";
import { FESTIVAL_HOME, FESTIVAL_HOME_COURT } from "./festival-home";
import { into, outOf } from "./festival-houses";
import { FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS, FESTIVAL_OUTSIDE_PARTS } from "./festival-scene";
import { overlap, part } from "./festival-test-helpers";
import { turnedBounds } from "./festival-turned";

const { ground, bank } = FESTIVAL_GROUNDS_SPOTS;
const base = ground + bank.h;
const FRONT = "outside-senior-home";
const all = (parts: readonly BoxPart[], name: RegExp): BoxPart[] => parts.filter((p) => name.test(p.name));

describe("senior citizens' home on the higher ground", () => {
  it("stands where it was measured, all of it on the higher ground within the map", () => {
    const names = [FESTIVAL_HOME, FESTIVAL_HOME_COURT].flatMap(({ parts }) => parts.map((p) => p.name));
    expect(new Set(names).size).toBe(names.length);
    const body = partBounds(part(`${FRONT}-body`, FESTIVAL_HOME.parts));
    const corner = outOf(FESTIVAL_HOME.at, { x: body.min.x, z: body.max.z });
    expect(Math.hypot(corner.x - 5080, corner.z + 2830)).toBeLessThan(1);
    expect(FESTIVAL_HOME.at.turn).toBeCloseTo(-0.222, 5);
    const hill = partBounds(part("outside-embankment", FESTIVAL_OUTSIDE_PARTS));
    const { min, max } = FESTIVAL_GROUND;
    expect(body.min.y).toBeCloseTo(hill.max.y, 5);
    for (const b of turnedBounds(FESTIVAL_HOME)) {
      expect(b.min.x).toBeGreaterThan(min.x);
      expect(b.max.x).toBeLessThan(max.x);
      expect(b.min.z).toBeGreaterThan(min.z);
    }
  });

  it("has a courtyard open to the street and a link across its back, both cut off at the map's edge", () => {
    const { at, parts } = FESTIVAL_HOME_COURT;
    const body = partBounds(part(`${FRONT}-body`, FESTIVAL_HOME.parts));
    for (const name of ["link", "link-roof", "court", "low"]) {
      const p = part(`${FRONT}-${name}`, parts);
      if (p.kind !== "flat") throw new Error(`${name} is no flat part`);
      const xs = p.outline.map((spot) => outOf(at, spot).x);
      expect(FESTIVAL_GROUND.max.x - Math.max(...xs), name).toBeCloseTo(1, 5);
      // (a straight cut: two corners on the edge)
      expect(
        xs.filter((x) => Math.abs(x - Math.max(...xs)) < 0.01),
        name,
      ).toHaveLength(2);
    }
    const windows = all(parts, /-link-window-/);
    expect(windows.length).toBeGreaterThan(0);
    for (const p of windows) {
      const b = partBounds(p);
      expect(outOf(at, { x: b.max.x, z: b.max.z }).x, p.name).toBeLessThan(FESTIVAL_GROUND.max.x);
    }
    const link = partBounds(part(`${FRONT}-link`, parts));
    expect(link.min.x).toBeLessThan(body.max.x - body.min.x);
    expect(link.max.z).toBeLessThan(-1500);
    expect(link.min.z).toBeGreaterThan(body.min.z - body.max.z);
  });

  it("has its balconies towards the car park, a door in each bay, none before the roof terrace", () => {
    const { parts } = FESTIVAL_HOME;
    const body = partBounds(part(`${FRONT}-body`, parts));
    const face = body.min.x;
    const counts = [1, 2, 3].map((k) => {
      const slab = partBounds(part(`${FRONT}-balcony-${k}`, parts));
      const parapet = partBounds(part(`${FRONT}-balcony-${k}-parapet`, parts));
      expect(slab.max.x).toBeCloseTo(face, 5);
      expect(slab.max.y - base).toBeCloseTo(k * 300, 5);
      expect(parapet.min.y).toBeCloseTo(slab.max.y, 5);
      const panels = all(parts, new RegExp(`^${FRONT}-balcony-${k}-panel-`));
      expect(panels.length).toBeGreaterThanOrEqual(2);
      for (const panel of panels) expect(panel.material).toBe("pennantYellow");
      const doors = all(parts, new RegExp(`^${FRONT}-balcony-${k}-door-`)).map(partBounds);
      const fins = all(parts, new RegExp(`^${FRONT}-balcony-${k}-fin-`)).map(partBounds);
      for (const door of doors) for (const fin of fins) expect(overlap(door, fin)).toBe(false);
      return doors.length;
    });
    expect(counts[0]).toBe(6);
    expect(counts[1]).toBe(6);
    expect(counts[2]).toBeLessThan(6);
    // the terrace is open to the sky within its frame, at the street's end
    const top = part(`${FRONT}-body-top`, parts);
    if (top.kind !== "flat") throw new Error("the top floor is no flat part");
    expect(top.outline).toHaveLength(6);
    const frame = modelBounds(all(parts, new RegExp(`^${FRONT}-frame-`)));
    expect(frame.max.z).toBeCloseTo(body.max.z, 5);
    expect(frame.max.y).toBeCloseTo(partBounds(top).max.y, 5);
  });

  it("keeps the courtyard's balconies and windows clear of the link", () => {
    const { at } = FESTIVAL_HOME_COURT;
    const link = part(`${FRONT}-link`, FESTIVAL_HOME_COURT.parts);
    const b: Bounds = partBounds(link);
    for (const p of all(FESTIVAL_HOME.parts, /-court-(balcony|window)-/)) {
      const own = partBounds(p);
      for (const z of [own.min.z, own.max.z]) {
        const place = into(at, outOf(FESTIVAL_HOME.at, { x: (own.min.x + own.max.x) / 2, z }));
        expect(place.z > b.max.z || place.z < b.min.z, p.name).toBe(true);
      }
    }
  });
});
