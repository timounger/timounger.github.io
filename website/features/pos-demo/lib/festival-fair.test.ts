/**
 * Unit tests for the fair on the car park beside the festival tent.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds, type BoxPart } from "./box-model";
import { FESTIVAL_CAROUSEL, FESTIVAL_CAROUSEL_SPIN, FESTIVAL_FAIR_PARTS } from "./festival-fair";
import { FESTIVAL_FAIR_SPOTS, FESTIVAL_OUTSIDE_PARTS, FESTIVAL_PARTS } from "./festival-scene";

/**
 * The fair's parts whose names begin alike.
 *
 * @param start - the beginning, after `outside-fair-`
 * @returns the parts
 */
const fair = (start: string): BoxPart[] =>
  FESTIVAL_FAIR_PARTS.filter((p) => p.name.startsWith(`outside-fair-${start}`));

/**
 * The box round one of the outside parts.
 *
 * @param name - its name
 * @returns the box
 */
const outside = (name: string): Bounds => modelBounds(FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name === name));

/**
 * Whether two boxes share room on the ground.
 *
 * @param a - one box
 * @param b - the other
 * @returns whether they overlap
 */
const overlap = (a: Bounds, b: Bounds): boolean =>
  a.min.x < b.max.x && b.min.x < a.max.x && a.min.z < b.max.z && b.min.z < a.max.z;

describe("the fair on the car park", () => {
  const rides = ["carousel-", "railway-", "saloon-", "snack-"];
  const tent = modelBounds(FESTIVAL_PARTS.filter((p) => p.name === "tent-floor"));
  const ground = FESTIVAL_FAIR_SPOTS.ground;

  it("stands on its ground, every ride clear of the others, of the tent and of the embankment", () => {
    const boxes = rides.map((ride) => modelBounds(fair(ride)));
    const bank = outside("outside-embankment");
    boxes.forEach((box, i) => {
      expect(box.min.y, rides[i]).toBeCloseTo(ground, 5);
      // (room for people on the street beside the tent)
      expect(box.min.x - tent.max.x, rides[i]).toBeGreaterThan(450);
      expect(box.max.x, rides[i]).toBeLessThan(bank.min.x);
      for (const [k, other] of boxes.entries()) if (k > i) expect(overlap(box, other), `${i} ${k}`).toBe(false);
    });
    expect(new Set(FESTIVAL_FAIR_PARTS.map((p) => p.name)).size).toBe(FESTIVAL_FAIR_PARTS.length);
  });

  it("lays them out like the photos: the railway by the street, then the snack bar, then the saloon", () => {
    const [carousel, railway, saloon, snack] = rides.map((ride) => modelBounds(fair(ride)));
    expect(overlap(railway, outside("outside-bays-2"))).toBe(true);
    expect(railway.min.z).toBeGreaterThan(snack.max.z);
    expect(snack.min.z).toBeGreaterThan(saloon.max.z);
    // the carousel beyond them, on the lane and the car park behind it
    expect(carousel.min.x).toBeGreaterThan(saloon.max.x);
    expect(carousel.min.x).toBeGreaterThan(snack.max.x);
    expect(overlap(carousel, outside("outside-car-park"))).toBe(true);
  });

  it("turns the carousel's eight seats inside its ring, clear of the ground, of the base and of the banners", () => {
    const { axis, parts } = FESTIVAL_CAROUSEL;
    const seats = parts.filter((p) => /^outside-carousel-seat-\d+$/.test(p.name)).map(partBounds);
    expect(seats).toHaveLength(8);
    const all = modelBounds(parts);
    const reach = Math.max(all.max.x - axis.x, axis.x - all.min.x, all.max.z - axis.z, axis.z - all.min.z);
    expect(reach).toBeLessThan(FESTIVAL_FAIR_SPOTS.carousel.r - 60);
    for (const seat of seats) {
      expect(seat.min.y - ground).toBeGreaterThan(50);
      expect(overlap(seat, modelBounds(fair("carousel-base")))).toBe(false);
    }
    expect(FESTIVAL_CAROUSEL_SPIN).toBeGreaterThan(0.03);
    expect(FESTIVAL_CAROUSEL_SPIN).toBeLessThan(0.3);
  });

  it("leaves a way in through the ring, the ride's name beside it", () => {
    const { x, z, r } = FESTIVAL_FAIR_SPOTS.carousel;
    const panels = fair("carousel-ring-").filter((p) => /ring-\d+-\d+$/.test(p.name));
    expect(panels.length).toBe(14);
    expect(fair("carousel-ring-").filter((p) => p.material === "printGalaxy")).toHaveLength(3);
    // the ring's points without a panel: the way in and the ticket booth
    const covered = (turn: number): boolean => {
      const at = { x: x + r * Math.cos(turn), z: z + r * Math.sin(turn) };
      return panels
        .map(partBounds)
        .some((b) => at.x > b.min.x - 15 && at.x < b.max.x + 15 && at.z > b.min.z - 15 && at.z < b.max.z + 15);
    };
    expect(covered(0.36 * 2 * Math.PI)).toBe(false);
    expect(covered(0.75 * 2 * Math.PI)).toBe(true);
  });

  it("stands the train on the rails: an engine and three wagons inside the fence", () => {
    const fence = modelBounds(fair("railway-fence-"));
    const rails = modelBounds(fair("railway-rail-"));
    for (const which of ["engine", "wagon-1", "wagon-2", "wagon-3"]) {
      const wheels = fair(`railway-${which}-wheel-`).map(partBounds);
      expect(wheels, which).toHaveLength(4);
      for (const wheel of wheels) {
        expect(wheel.min.y).toBeCloseTo(rails.max.y, 1);
        expect(wheel.min.z).toBeGreaterThan(fence.min.z + 50);
      }
    }
    expect(rails.min.x).toBeGreaterThan(fence.min.x + 20);
    expect(rails.max.x).toBeLessThan(fence.max.x - 20);
    expect(rails.max.z).toBeLessThan(modelBounds(fair("railway-wall")).min.z);
  });

  it("opens the saloon towards the tent and the snack bar towards the street, awning and flap over people's heads", () => {
    const body = modelBounds(fair("saloon-body"));
    const awning = modelBounds(fair("saloon-awning"));
    expect(awning.max.x).toBeCloseTo(body.min.x, 5);
    expect(awning.min.y - ground).toBeGreaterThan(200);
    const bar = modelBounds(fair("snack-body"));
    const flap = modelBounds(fair("snack-flap"));
    expect(flap.min.z).toBeCloseTo(bar.max.z, 5);
    expect(flap.min.y - ground).toBeGreaterThan(200);
    expect(fair("snack-header")[0].material).toBe("printSnackHeader");
    // one sees into it: nothing of its walls in the opening, sweets on and over the counter
    const counter = modelBounds(fair("snack-counter"));
    const inOpening = fair("snack-body").filter((p) => {
      const b = modelBounds([p]);
      return b.max.z > bar.max.z - 1 && b.min.y < ground + 150 && b.max.y > ground + 150;
    });
    expect(inOpening.map((p) => p.name)).toEqual([
      "outside-fair-snack-body-pier-left",
      "outside-fair-snack-body-pier-right",
    ]);
    for (const goods of ["bin-", "apple-", "basket-", "lolly-"])
      expect(modelBounds(fair(`snack-${goods}`)).min.y, goods).toBeGreaterThanOrEqual(counter.max.y - 1e-6);
    expect(fair("snack-heart-").filter((p) => !p.name.endsWith("-cord"))).toHaveLength(19);
    expect(fair("saloon-sign-face")[0].material).toBe("printSaloonSign");
  });

  it("lets one look into both ticket booths: nothing but clear panes in their openings, a till on the counter", () => {
    for (const { start, top } of [
      { start: "carousel-booth", top: 160 },
      { start: "railway-hut", top: 150 },
    ]) {
      const parts = fair(start);
      const counter = partBounds(parts.filter((p) => p.name.endsWith("-counter"))[0]);
      const middle = (counter.min.z + counter.max.z) / 2;
      // the ray of sight from the tent over the counter, as far as the stool
      const stool = partBounds(parts.filter((p) => p.name.endsWith("-stool-seat"))[0]);
      const before = parts.filter((p) => {
        const b = partBounds(p);
        const y = ground + top;
        return b.min.x < stool.min.x && b.min.y < y && b.max.y > y && b.min.z < middle && b.max.z > middle;
      });
      expect(
        before.filter((p) => p.material !== "gateGlass").map((p) => p.name),
        start,
      ).toEqual([]);
      const cash = partBounds(parts.filter((p) => p.name.endsWith("-till-cash"))[0]);
      expect(cash.min.y).toBeCloseTo(counter.max.y, 5);
      expect(cash.min.x).toBeGreaterThan(counter.min.x);
      expect(cash.max.x).toBeLessThan(counter.max.x);
      const box = modelBounds(parts);
      expect(stool.min.x).toBeGreaterThan(counter.max.x);
      expect(stool.max.x).toBeLessThan(box.max.x);
    }
    // the hut's door stands open, clear of the fence
    expect(overlap(modelBounds(fair("railway-hut-door-")), modelBounds(fair("railway-fence-7")))).toBe(false);
  });
});
