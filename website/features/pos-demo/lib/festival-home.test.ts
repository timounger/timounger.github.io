/**
 * Unit tests for the senior citizens' home: the front wing at its measured
 * place on the higher ground, the courtyard and the link behind it as far as
 * the map reaches.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type BoxPart } from "./box-model";
import { FESTIVAL_HOME } from "./festival-home";
import { FESTIVAL_HOME_COURT } from "./festival-home-court";
import { outOf } from "./festival-houses";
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
    for (const name of ["link", "link-roof", "court", "terrace"]) {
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
    // (nothing else reaches past it)
    for (const p of parts) {
      const b = partBounds(p);
      if (p.kind !== "flat")
        expect(outOf(at, { x: b.max.x, z: b.min.z }).x, p.name).toBeLessThan(FESTIVAL_GROUND.max.x);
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
      const rail = partBounds(part(`${FRONT}-balcony-${k}-rail`, parts));
      expect(slab.max.x).toBeCloseTo(face, 5);
      expect(slab.max.y - base).toBeCloseTo(k * 300, 5);
      expect(rail.max.y - slab.max.y).toBeGreaterThan(95);
      const panels = all(parts, new RegExp(`^${FRONT}-balcony-${k}-yellow-`));
      expect(panels.length).toBeGreaterThanOrEqual(2);
      for (const panel of panels) expect(panel.material).toBe("homeYellow");
      const doors = all(parts, new RegExp(`^${FRONT}-balcony-${k}-door-\\d+$`)).map(partBounds);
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

  it("frames every door and window of its ground floor and divides them into panes, in front as in the courtyard", () => {
    const fronts = [...FESTIVAL_HOME.parts, ...FESTIVAL_HOME_COURT.parts].filter((p) =>
      /-(entrance|ground-window|gable-glass|court-glass|link-glass)-\d+$/.test(p.name),
    );
    expect(fronts.filter((p) => p.name.startsWith(`${FRONT}-entrance-`))).toHaveLength(2);
    for (const front of fronts) {
      expect(front.material, front.name).toBe("charcoal");
      const panes = all([...FESTIVAL_HOME.parts, ...FESTIVAL_HOME_COURT.parts], new RegExp(`^${front.name}-pane-`));
      expect(panes.length, front.name).toBeGreaterThan(0);
      for (const pane of panes) expect(pane.material).toBe("homeGlass");
    }
  });

  it("has the home's sign on the white end, left of the windows, over the grey ground floor", () => {
    const { parts } = FESTIVAL_HOME;
    const sign = partBounds(part(`${FRONT}-sign`, parts));
    const gable = partBounds(part(`${FRONT}-gable`, parts));
    const window = partBounds(part(`${FRONT}-end-window-1`, parts));
    expect(sign.min.y).toBeGreaterThan(gable.max.y);
    expect(sign.max.y).toBeLessThan(gable.max.y + 300);
    expect(sign.max.x).toBeLessThan(window.min.x);
    expect(sign.min.z).toBeGreaterThan(partBounds(part(`${FRONT}-body`, parts)).max.z);
  });

  it("closes the courtyard's balconies all round: every row of panels without a gap, both ends of the open ones", () => {
    const { parts } = FESTIVAL_HOME_COURT;
    for (const k of [1, 2, 3]) {
      for (const [side, axis] of [
        ["wing", "z"],
        ["link", "x"],
      ] as const) {
        const start = `${FRONT}-court-balcony-${k}-${side}`;
        const whole = partBounds(part(start, parts));
        for (const row of ["low", "mid"]) {
          const panels = all(parts, new RegExp(`^${start}-(yellow|grey)-${row}-`))
            .map(partBounds)
            .sort((a, b) => a.min[axis] - b.min[axis]);
          expect(panels[0].min[axis]).toBeCloseTo(whole.min[axis], 5);
          expect(panels[panels.length - 1].max[axis]).toBeCloseTo(whole.max[axis], 5);
          panels.slice(1).forEach((panel, i) => expect(panel.min[axis]).toBeCloseTo(panels[i].max[axis], 5));
        }
      }
      // towards the street's end of the wing, and before the stairwell on the upper floors
      expect(all(parts, new RegExp(`^${FRONT}-court-balcony-${k}-wing-end-2-`)).length).toBeGreaterThan(3);
      const link = all(parts, new RegExp(`^${FRONT}-court-balcony-${k}-link-end-2-`));
      expect(link.length > 0).toBe(k > 1);
    }
  });

  it("keeps the courtyard's tables, planters and terrace apart", () => {
    const { parts } = FESTIVAL_HOME_COURT;
    const things = all(parts, /-(table|planter|parasol-foot|terrace)-?\d*$/);
    expect(things.length).toBeGreaterThanOrEqual(11);
    const boxes = things.map(partBounds);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)));
  });
});
