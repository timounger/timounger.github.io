/**
 * Unit tests for the charging station at the festival's car park.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { overlap } from "./festival-test-helpers";
import { modelBounds, partBounds } from "./box-model";
import { carBounds, FESTIVAL_CARS } from "./festival-cars";
import { FESTIVAL_CHARGING_STATION } from "./festival-charging-station";
import { turnedBounds } from "./festival-turned";

const { parts } = FESTIVAL_CHARGING_STATION;

describe("the charging station at the car park", () => {
  it("is a column as high as measured, standing clear of the cars, one of them right before it", () => {
    const { min, max } = modelBounds(parts);
    expect(min.y).toBeCloseTo(0, 5);
    expect(max.y).toBeCloseTo(190, 5);
    const boxes = turnedBounds(FESTIVAL_CHARGING_STATION);
    const cars = FESTIVAL_CARS.map(carBounds);
    expect(cars.filter((car) => boxes.some((box) => overlap(box, car)))).toEqual([]);
    const [left, front] = [Math.min(...boxes.map((b) => b.min.x)), FESTIVAL_CHARGING_STATION.at.z];
    expect(cars.some((car) => car.min.z < front && car.max.z > front && left - car.max.x < 120)).toBe(true);
  });

  it("has its name and a socket on both broad sides, the printing just before the column", () => {
    const body = partBounds(parts.filter((p) => p.name.endsWith("-body"))[0]);
    const sides = parts.filter((p) => /-side-\d$/.test(p.name)).map(partBounds);
    expect(sides).toHaveLength(2);
    expect(body.min.x - sides[0].min.x).toBeCloseTo(0.15, 5);
    expect(sides[1].max.x - body.max.x).toBeCloseTo(0.15, 5);
    expect(parts.filter((p) => /-socket-\d$/.test(p.name))).toHaveLength(2);
  });
});
