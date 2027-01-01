/**
 * Unit tests for the white paving for the blind at the crossing.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { partBounds, type BoxPart } from "./box-model";
import { GUIDE_PLATE, GUIDE_SIDES, guidePaving } from "./festival-guide-paving";
import { KERB_STONE } from "./festival-kerbs";
import { FESTIVAL_GROUNDS_SPOTS, FESTIVAL_OUTSIDE_PARTS } from "./festival-scene";
import { streetAt, STREET_WIDTH } from "./festival-survey";

const PAVED = 10;
const PARTS = guidePaving(PAVED);

/**
 * The parts whose names begin so.
 *
 * @param start - how their names begin
 * @returns the parts
 */
const parts = (start: string): BoxPart[] => PARTS.filter((p) => p.name.startsWith(start));

describe("the paving for the blind", () => {
  it("lies outside the tent", () => {
    const names = new Set(FESTIVAL_OUTSIDE_PARTS.map((p) => p.name));
    expect(PARTS.every((p) => names.has(p.name))).toBe(true);
  });

  it("has four slabs right behind the kerb stones on either side, none on them", () => {
    for (const side of [1, 2]) {
      const slabs = parts(`outside-guide-slab-${side}-`).map(partBounds);
      expect(slabs).toHaveLength(4);
      for (const b of slabs) {
        const off = side === 1 ? streetAt(b.min.x) - b.max.z : b.min.z - streetAt(b.max.x) - STREET_WIDTH;
        expect(Math.abs(off - KERB_STONE.w)).toBeLessThan(4);
      }
    }
  });

  it("ends on the pavement on the tent's side, before the grass", () => {
    const { inner } = FESTIVAL_GROUNDS_SPOTS.street;
    const strip = partBounds(parts("outside-guide-field-1-2")[0]);
    expect(strip.min.z).toBeGreaterThan(Math.max(inner(strip.min.x), inner(strip.max.x)));
  });

  it("leads to the kerb with studs, then shows the way across with ribs, in whole plates", () => {
    for (const { fields } of GUIDE_SIDES) {
      const [end, strip, beside] = fields;
      expect(fields.map((f) => f.look)).toEqual(["guideRibs", "guideStuds", "guideRibs"]);
      expect([strip.from, strip.to, strip.near]).toEqual([end.from, end.to, end.far]);
      expect(beside.from).toBeGreaterThan(end.to);
      for (const { from, to, near, far } of fields) {
        expect((to - from) % GUIDE_PLATE.s).toBe(0);
        expect((far - near) % GUIDE_PLATE.s).toBe(0);
      }
    }
  });

  it("shows each plate's picture upright, towards the sun's side, and at its real size", () => {
    const fields = PARTS.filter((p) => p.kind === "quad");
    expect(fields).toHaveLength(6);
    for (const { points, clip } of fields) {
      const [a, b, , d] = points;
      expect(b.x).toBeGreaterThan(a.x);
      expect(d.z).toBeLessThan(a.z);
      const picture = GUIDE_PLATE.s * GUIDE_PLATE.across;
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeCloseTo((clip?.right ?? 0) * picture, 5);
      expect(Math.hypot(d.x - a.x, d.z - a.z)).toBeCloseTo((clip?.top ?? 0) * picture, 5);
    }
  });
});
