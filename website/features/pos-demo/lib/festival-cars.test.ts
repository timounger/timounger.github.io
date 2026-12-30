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
import { FESTIVAL_FAIR_PARTS } from "./festival-fair";
import { FESTIVAL_BANK, FESTIVAL_OUTSIDE_PARTS } from "./festival-scene";
import { STREET_WIDTH, streetAt } from "./festival-survey";

/** The car parks' grounds: every car stands wholly on one of them. */
const GROUNDS = /^outside-(bays-\d+|car-park|bank-lot|petrol-bays|end-bays-\d+)$/;
/** The car parks right before the tent: kept mostly free. */
const BEFORE_TENT = /^outside-bays-\d+$/;
/** The gravel bays along the lane's bend: one each. */
const GRAVEL = /^outside-end-bays-/;
/** The car parks with two rows of bays. */
const TWO_ROWS = /^outside-(bays-\d+|bank-lot)$/;
/** How close to a quarter turn the cars stand (radians). */
const ASLANT = 0.05;
/** How the bank's car park is turned (its cars stand in its own frame). */
const BANK_TURN = FESTIVAL_BANK.at.turn ?? 0;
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
  const grounds = [...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_BANK.parts]
    .filter((p) => GROUNDS.test(p.name))
    .map((p) => ({ name: p.name, box: partBounds(p) }));
  // (the bank's cars turned back into its own frame, where its car park lies straight)
  const straight = FESTIVAL_CARS.map((car) => {
    const { at } = FESTIVAL_BANK;
    const [dx, dz] = [car.at.x - at.x, car.at.z - at.z];
    const back = {
      x: dx * Math.cos(BANK_TURN) - dz * Math.sin(BANK_TURN),
      y: car.at.y,
      z: dx * Math.sin(BANK_TURN) + dz * Math.cos(BANK_TURN),
      turn: (car.at.turn ?? 0) - BANK_TURN,
    };
    return car.at.x < -2000 ? { ...car, at: back } : car;
  });
  const boxes = straight.map(carBounds);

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
    const others = grounds.filter((g) => !BEFORE_TENT.test(g.name) && !GRAVEL.test(g.name));
    const gravel = grounds.filter((g) => GRAVEL.test(g.name));
    const onGravel = gravel.reduce((sum, g) => sum + (cars(g) > 0 ? 1 : 0), 0);
    expect(onGravel).toBeGreaterThan(gravel.length / 3);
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

  it("leaves the ground free where the fair stands", () => {
    const fair = FESTIVAL_FAIR_PARTS.map(partBounds);
    boxes.forEach((box, i) => {
      expect(
        fair.some((b) => overlap(box, b)),
        `car ${i}`,
      ).toBe(false);
    });
    // (the short block, where the railway is, has none; the long one keeps its few)
    const [long, short] = [1, 2].map((k) => grounds.find((g) => g.name === `outside-bays-${k}`));
    expect(boxes.filter((box) => short !== undefined && overlap(box, short.box))).toHaveLength(0);
    expect(boxes.filter((box) => long !== undefined && overlap(box, long.box)).length).toBeGreaterThan(2);
  });

  it("stands every car on a car park, on its ground", () => {
    straight.forEach((car, i) => {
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
    for (const car of straight) {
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
  /** The seconds looked at: several rounds of every car, in small steps. */
  const times = Array.from({ length: 4000 }, (_, k) => k / 10);

  it("drives both ways, every car on the right of the street's middle", () => {
    expect(FESTIVAL_TRAFFIC.some((car) => car.way > 0)).toBe(true);
    expect(FESTIVAL_TRAFFIC.some((car) => car.way < 0)).toBe(true);
    for (const car of FESTIVAL_TRAFFIC) {
      const half = CAR_MODELS[car.model].w / 2;
      // (driving towards +x, the right-hand side is towards +z; seen towards +z, +x is on the left)
      if (car.way > 0) expect(car.off - half).toBeGreaterThan(STREET_WIDTH / 2);
      else expect(car.off + half).toBeLessThan(STREET_WIDTH / 2);
      expect(car.off - half).toBeGreaterThan(0);
      expect(car.off + half).toBeLessThan(STREET_WIDTH);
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
        // (in its lane all through the street's bend, looking along it: a quarter turn puts the front, +z, to +x)
        expect(at.z - streetAt(at.x)).toBeCloseTo(car.off, 5);
        expect(Math.sin(at.turn ?? 0) * car.way).toBeGreaterThan(0.95);
        const slope = (streetAt(at.x + 300) - streetAt(at.x - 300)) / 600;
        expect(Math.cos(at.turn ?? 0) / Math.sin(at.turn ?? 0)).toBeCloseTo(slope, 5);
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
