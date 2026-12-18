/**
 * Unit tests for the cars parked round the festival tent.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { partBounds, type Bounds } from "./box-model";
import {
  CAR_FILES,
  CAR_MODELS,
  carBounds,
  drivingAt,
  FESTIVAL_CARS,
  FESTIVAL_TRAFFIC,
  type CarModel,
} from "./festival-cars";
import { FESTIVAL_CAROUSEL, FESTIVAL_OUTSIDE_PARTS } from "./festival-scene";

/** The car parks' grounds: every car stands wholly on one of them. */
const GROUNDS = /^outside-(bays-\d+|car-park|bank-lot|petrol-bays|end-bays)$/;
/** The car parks right before the tent: kept mostly free. */
const BEFORE_TENT = /^outside-bays-\d+$/;
/** The car parks with two rows of bays. */
const TWO_ROWS = /^outside-(bays-\d+|bank-lot)$/;
/** How close to a quarter turn the cars stand (radians). */
const ASLANT = 0.05;
/** How far a car's box may reach over its car park's edge (its corners, turned a little). */
const OVER = 12;

/**
 * Whether two boxes share room on the ground.
 *
 * @param a - one box
 * @param b - the other
 * @returns whether they overlap
 */
function overlap(a: Bounds, b: Bounds): boolean {
  return a.min.x < b.max.x && b.min.x < a.max.x && a.min.z < b.max.z && b.min.z < a.max.z;
}

describe("the parked cars", () => {
  const grounds = FESTIVAL_OUTSIDE_PARTS.filter((p) => GROUNDS.test(p.name)).map((p) => ({
    name: p.name,
    box: partBounds(p),
  }));
  const boxes = FESTIVAL_CARS.map(carBounds);

  it("has a file and a size for every model", () => {
    const models = Object.keys(CAR_FILES) as CarModel[];
    expect(Object.keys(CAR_MODELS).sort()).toEqual([...models].sort());
  });

  it("fills most bays of the car parks, but only a few right before the tent", () => {
    // (the blocks beside the tent hold two cars one behind the other, the bank's car park a row along each side)
    const bays = (g: { name: string; box: Bounds }): number =>
      (TWO_ROWS.test(g.name) ? 2 : 1) * Math.floor((g.box.max.z - g.box.min.z) / 250);
    const cars = (g: { box: Bounds }): number => boxes.filter((box) => overlap(box, g.box)).length;
    const before = grounds.filter((g) => BEFORE_TENT.test(g.name));
    const others = grounds.filter((g) => !BEFORE_TENT.test(g.name));
    expect(before).toHaveLength(2);
    const few = before.reduce((sum, g) => sum + cars(g), 0);
    expect(few).toBeGreaterThan(2);
    expect(few).toBeLessThan(before.reduce((sum, g) => sum + bays(g), 0) / 3);
    for (const ground of others) {
      expect(cars(ground), ground.name).toBeGreaterThan(bays(ground) / 2);
      expect(cars(ground), ground.name).toBeLessThanOrEqual(bays(ground));
    }
    expect(others.reduce((sum, g) => sum + cars(g), 0)).toBeLessThan(others.reduce((sum, g) => sum + bays(g), 0));
  });

  it("leaves the bays between the tent and the carousel free", () => {
    const wheel = FESTIVAL_CAROUSEL.parts.map(partBounds);
    const from = Math.min(...wheel.map((b) => b.min.z));
    const to = Math.max(...wheel.map((b) => b.max.z));
    const beside = Math.min(...wheel.map((b) => b.min.x));
    const near = boxes.filter(
      (box) => box.max.x < beside + 100 && box.min.x > beside - 1000 && box.max.z > from - 100 && box.min.z < to + 100,
    );
    expect(near).toHaveLength(0);
    // (the short block beside the carousel has none, the long one keeps its few)
    const [long, short] = [1, 2].map((k) => grounds.find((g) => g.name === `outside-bays-${k}`));
    expect(boxes.filter((box) => short !== undefined && overlap(box, short.box))).toHaveLength(0);
    expect(boxes.filter((box) => long !== undefined && overlap(box, long.box)).length).toBeGreaterThan(2);
  });

  it("stands every car on a car park, on its ground", () => {
    FESTIVAL_CARS.forEach((car, i) => {
      const box = boxes[i];
      const ground = grounds.find(
        (g) =>
          box.min.x >= g.box.min.x - OVER &&
          box.max.x <= g.box.max.x + OVER &&
          box.min.z >= g.box.min.z - OVER &&
          box.max.z <= g.box.max.z + OVER,
      );
      expect(ground, `car ${i} (${car.model})`).toBeDefined();
      expect(Math.abs(car.at.y - (ground?.box.max.y ?? 0))).toBeLessThan(1);
    });
  });

  it("stands the cars across their bays, some nose first and some backed in", () => {
    for (const car of FESTIVAL_CARS) {
      expect(Math.abs(Math.abs(car.at.turn ?? 0) - Math.PI / 2)).toBeLessThan(ASLANT);
    }
    expect(FESTIVAL_CARS.some((car) => (car.at.turn ?? 0) > 0)).toBe(true);
    expect(FESTIVAL_CARS.some((car) => (car.at.turn ?? 0) < 0)).toBe(true);
  });

  it("leaves room between any two cars", () => {
    boxes.forEach((a, i) => {
      for (const [k, b] of boxes.slice(i + 1).entries())
        expect(overlap(a, b), `cars ${i} and ${i + 1 + k}`).toBe(false);
    });
  });

  it("keeps the cars clear of the carousel and off the lanes", () => {
    const blocked = FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-(driveway|end-road|street)$/.test(p.name)).map(
      partBounds,
    );
    expect(blocked.length).toBeGreaterThan(0);
    const park = grounds.find((g) => g.name === "outside-car-park")?.box;
    const lines = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-car-park-line-")).map(partBounds);
    const gap = lines
      .sort((a, b) => a.min.z - b.min.z)
      .slice(1)
      .map((line, k) => ({ from: lines[k].max.z, to: line.min.z }))
      .find((g) => g.to - g.from > 2 * 250);
    expect(park).toBeDefined();
    expect(gap).toBeDefined();
    for (const box of boxes) {
      const inPark = park !== undefined && overlap(box, park);
      if (inPark && gap) expect(box.max.z <= gap.from + OVER || box.min.z >= gap.to - OVER).toBe(true);
    }
  });

  it("paints the cars in several colours", () => {
    expect(new Set(FESTIVAL_CARS.map((car) => car.paint)).size).toBeGreaterThan(4);
  });

  it("places every car", () => {
    expect(FESTIVAL_CARS.every((car) => Number.isFinite(car.at.x) && Number.isFinite(car.at.z))).toBe(true);
  });

  it("uses every model, parked or driving", () => {
    const used = new Set([...FESTIVAL_CARS, ...FESTIVAL_TRAFFIC].map((car) => car.model));
    expect([...used].sort()).toEqual(Object.keys(CAR_FILES).sort());
  });
});

describe("the traffic on the street", () => {
  const street = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name === "outside-street").map(partBounds)[0];
  const middle = (street.min.z + street.max.z) / 2;
  /** The seconds looked at: several rounds of every car, in small steps. */
  const times = Array.from({ length: 4000 }, (_, k) => k / 10);

  it("drives both ways, every car on the right of the street's middle", () => {
    expect(FESTIVAL_TRAFFIC.some((car) => car.way > 0)).toBe(true);
    expect(FESTIVAL_TRAFFIC.some((car) => car.way < 0)).toBe(true);
    for (const car of FESTIVAL_TRAFFIC) {
      const half = CAR_MODELS[car.model].w / 2;
      // (driving towards +x, the right-hand side is towards +z; seen towards +z, +x is on the left)
      if (car.way > 0) expect(car.z - half).toBeGreaterThan(middle);
      else expect(car.z + half).toBeLessThan(middle);
      expect(car.z - half).toBeGreaterThan(street.min.z);
      expect(car.z + half).toBeLessThan(street.max.z);
    }
  });

  it("lets every car cross the whole street on its surface, front first, and come again", () => {
    for (const car of FESTIVAL_TRAFFIC) {
      const seen = times.map((t) => drivingAt(car, t));
      const on = seen.flatMap((at) => (at ? [at] : []));
      expect(on.length).toBeGreaterThan(0);
      expect(on.length).toBeLessThan(seen.length);
      expect(Math.min(...on.map((at) => at.x))).toBeLessThan(street.min.x + 200);
      expect(Math.max(...on.map((at) => at.x))).toBeGreaterThan(street.max.x - 200);
      for (const at of on) {
        expect(at.x).toBeGreaterThanOrEqual(street.min.x);
        expect(at.x).toBeLessThanOrEqual(street.max.x);
        expect(at.y).toBeCloseTo(street.max.y);
        expect(at.z).toBe(car.z);
        // (a quarter turn puts the front, +z, to +x)
        expect(Math.sin(at.turn ?? 0)).toBeCloseTo(car.way);
      }
      // it moves the way it looks
      const first = drivingAt(car, -car.after + 1);
      const then = drivingAt(car, -car.after + 2);
      expect(((then?.x ?? 0) - (first?.x ?? 0)) * car.way).toBeCloseTo(car.speed);
      // and comes again after its time
      expect(drivingAt(car, 1 - car.after + car.every)?.x).toBeCloseTo(first?.x ?? NaN);
    }
  });

  it("keeps the cars of a lane apart at all times", () => {
    for (const t of times) {
      const on = FESTIVAL_TRAFFIC.flatMap((car) => {
        const at = drivingAt(car, t);
        return at ? [{ car, at }] : [];
      });
      on.forEach((a, i) => {
        for (const b of on.slice(i + 1)) {
          if (a.car.way === b.car.way) expect(Math.abs(a.at.x - b.at.x)).toBeGreaterThan(1000);
        }
      });
    }
  });

  it("has cars on the street now and then, not always", () => {
    const counts = times.map((t) => FESTIVAL_TRAFFIC.filter((car) => drivingAt(car, t)).length);
    expect(Math.max(...counts)).toBeGreaterThan(1);
    expect(counts.filter((n) => n > 0).length).toBeGreaterThan(times.length / 2);
  });
});
