/**
 * Unit tests for the flag before the bank: at its pole by the wall, in one
 * piece and with its whole print the right way round.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds } from "./box-model";
import { FESTIVAL_BANK } from "./festival-bank";
import { BANK_FLAG_SIZE } from "./festival-bank-flag";
import { part } from "./festival-test-helpers";

const { parts } = FESTIVAL_BANK;
const cloth = parts.filter((p) => p.name.startsWith("outside-bank-flag-cloth-"));
const fields = cloth.flatMap((p) => (p.kind === "quad" ? [p] : []));
const bounds = modelBounds(cloth);
const box = (name: string) => partBounds(part(`outside-bank-${name}`, parts));

describe("the flag before the bank", () => {
  it("hangs at its pole from the arm, over the heads of those who walk by", () => {
    const [pole, arm] = [box("flag-pole"), box("flag-arm")];
    expect(bounds.min.x).toBeGreaterThan(pole.max.x);
    expect(bounds.min.x - pole.max.x).toBeLessThan(5);
    expect(bounds.max.y).toBeLessThan(pole.max.y);
    expect(bounds.max.y).toBeGreaterThan(arm.min.y);
    expect(bounds.max.y - bounds.min.y).toBeCloseTo(BANK_FLAG_SIZE.h, 5);
    expect(bounds.min.y - pole.min.y).toBeGreaterThan(200);
  });

  it("stands behind the wall by the tree and touches neither the wall, the sign nor the crown", () => {
    expect(box("flag-pole").max.z).toBeLessThan(box("tree-wall").min.z);
    expect(bounds.min.y).toBeGreaterThan(box("sign").max.y);
    const crown = box("tree-crown");
    const middle = { x: (crown.min.x + crown.max.x) / 2, z: (crown.min.z + crown.max.z) / 2 };
    const pole = box("flag-pole");
    const r = (crown.max.x - crown.min.x) / 2;
    expect(Math.hypot(pole.min.x - middle.x, pole.min.z - middle.z)).toBeGreaterThan(r);
  });

  it("is one cloth: every field shows its piece of the print and meets the next one", () => {
    expect(fields).toHaveLength(cloth.length);
    const area = fields.reduce(
      (sum, { clip }) => sum + (clip ? (clip.right - clip.left) * (clip.top - clip.bottom) : 0),
      0,
    );
    expect(area).toBeCloseTo(1, 5);
    const [first, second] = fields;
    expect(second.points[0]).toEqual(first.points[1]);
    expect(second.points[3]).toEqual(first.points[2]);
    // (the print's left edge at the pole, its upper edge at the arm)
    expect(first.clip).toMatchObject({ left: 0, top: 1 });
    expect(first.points[3].x).toBeCloseTo(bounds.min.x, 5);
    expect(first.points[3].y).toBeCloseTo(bounds.max.y, 5);
  });
});
