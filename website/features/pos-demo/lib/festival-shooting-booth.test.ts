/**
 * Unit tests for the shooting booth at the fair: a room to look into, its
 * prizes inside it, the rifles on the counter.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type BoxPart } from "./box-model";
import { shootingBooth } from "./festival-shooting-booth";

const PARTS = shootingBooth();
const START = "outside-fair-saloon-";

/**
 * The booth's parts whose names begin alike.
 *
 * @param start - the beginning, after the booth's own name
 * @returns the parts
 */
const booth = (start: string): BoxPart[] => PARTS.filter((p) => p.name.startsWith(START + start));

describe("the shooting booth", () => {
  const wall = modelBounds(booth("inside"));
  const below = modelBounds(booth("body-below"));
  const above = modelBounds(booth("body-above"));
  const counter = modelBounds(booth("counter"));

  it("is open over its counter, so that one looks at the wall at its back", () => {
    expect(above.min.y - counter.max.y).toBeGreaterThan(100);
    expect(wall.min.x - below.max.x).toBeGreaterThan(150);
    expect(booth("inside")[0].material).toBe("printSaloonInside");
  });

  it("has its prizes inside, between the two ends, none through the wall or the counter", () => {
    const ends = [booth("lining-far"), booth("lining-near")].map(modelBounds);
    for (const p of ["toy-", "hanging-", "pile-", "basket-", "can"].flatMap(booth)) {
      const { min, max } = partBounds(p);
      expect(min.x, p.name).toBeGreaterThan(below.max.x - 0.01);
      expect(max.x, p.name).toBeLessThanOrEqual(wall.max.x + 1.01);
      expect(min.z, p.name).toBeGreaterThan(ends[0].max.z - 0.01);
      expect(max.z, p.name).toBeLessThan(ends[1].min.z + 0.01);
      const overCounter = min.x < counter.max.x && min.y < counter.max.y;
      expect(overCounter, p.name).toBe(false);
    }
  });

  it("has three rifles lying on the counter, each on a chain", () => {
    for (const which of [1, 2, 3]) {
      const stock = partBounds(booth(`rifle-${which}-stock`)[0]);
      const barrel = partBounds(booth(`rifle-${which}-barrel`)[0]);
      expect(stock.min.y).toBeCloseTo(counter.max.y, 5);
      expect(stock.min.x).toBeGreaterThan(counter.min.x);
      expect(stock.max.x).toBeLessThan(counter.max.x);
      expect(barrel.max.z).toBeGreaterThan(stock.max.z + 30);
      expect(booth(`rifle-${which}-chain`)).toHaveLength(1);
    }
  });

  it("has a pyramid of six cans, each row standing on the one below", () => {
    const cans = booth("can-").map(partBounds);
    expect(cans).toHaveLength(6);
    expect(cans[0].min.y).toBeCloseTo(modelBounds(booth("cans-ledge")).max.y, 5);
    expect(cans[3].min.y).toBeCloseTo(cans[0].max.y, 5);
    expect(cans[5].min.y).toBeCloseTo(cans[3].max.y, 5);
  });
});
