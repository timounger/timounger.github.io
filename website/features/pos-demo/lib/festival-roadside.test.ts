/**
 * Unit tests for the traffic light at the crossing, the closed drive-in to the
 * home's forecourt, the bus stop and the pavements beside the street.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds, type BoxPart } from "./box-model";
import { FESTIVAL_GROUNDS_PARTS } from "./festival-grounds";
import { homeRiseAt } from "./festival-home-ground";
import { FESTIVAL_ROADSIDE_PARTS, FESTIVAL_TRAFFIC_LIGHTS } from "./festival-roadside";
import { FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS, FESTIVAL_OUTSIDE_PARTS } from "./festival-scene";
import { GUIDE_SIDES } from "./festival-guide-paving";
import { lineAt, PARK_WALK, streetAt, STREET_WIDTH } from "./festival-survey";
import { turnedBounds } from "./festival-turned";
import { festivalWalkWorld } from "./festival-walk";

const { ground, paved, bank, street } = FESTIVAL_GROUNDS_SPOTS;

/**
 * The parts whose names match.
 *
 * @param name - what their names look like
 * @returns the parts
 */
const parts = (name: RegExp): BoxPart[] =>
  [...FESTIVAL_ROADSIDE_PARTS, ...FESTIVAL_OUTSIDE_PARTS].filter((p) => name.test(p.name));

/**
 * The one part of a name.
 *
 * @param name - its name
 * @returns its box
 */
const only = (name: string): Bounds => {
  const found = parts(new RegExp(`^${name}$`));
  expect(found, name).toHaveLength(1);
  return partBounds(found[0]);
};

describe("the traffic light at the crossing", () => {
  it("has one pole on the pavement either side of the street, clear of the guide strips and of the tarmac", () => {
    expect(FESTIVAL_TRAFFIC_LIGHTS).toHaveLength(2);
    const [near, far] = FESTIVAL_TRAFFIC_LIGHTS;
    for (const light of FESTIVAL_TRAFFIC_LIGHTS) {
      const { x, y, z } = light.at;
      expect(y).toBe(paved);
      for (const { at, fields } of GUIDE_SIDES) {
        for (const { from, to, near: front, far: back } of fields) {
          const [a, b, c] = [at(from, front), at(to, front), at(from, back)];
          const share = (p: typeof a): number => {
            const l = Math.hypot(p.x - a.x, p.z - a.z);
            const by = ((x - a.x) * (p.x - a.x) + (z - a.z) * (p.z - a.z)) / l;
            return Math.max(-by, by - l);
          };
          // clear of it one way or the other, by more than the pole's radius
          expect(Math.max(share(b), share(c))).toBeGreaterThan(5);
        }
      }
      // nothing of it hangs over the street
      for (const b of turnedBounds(light)) {
        const off = [b.min.z - streetAt(b.min.x), b.max.z - streetAt(b.max.x)];
        expect(off.every((v) => v < -20) || off.every((v) => v > STREET_WIDTH + 20)).toBe(true);
      }
    }
    expect(near.at.z).toBeLessThan(streetAt(near.at.x));
    expect(far.at.z).toBeGreaterThan(streetAt(far.at.x) + STREET_WIDTH);
  });

  it("shows people a head across the street and the cars one each way, high enough to walk under", () => {
    for (const { parts: own } of FESTIVAL_TRAFFIC_LIGHTS) {
      const heads = own.filter((p) => /-(people|cars-\d)$/.test(p.name)).map(partBounds);
      expect(heads).toHaveLength(3);
      for (const b of heads) expect(b.min.y).toBeGreaterThan(210);
      expect(own.filter((p) => p.name.includes("-lens-"))).toHaveLength(8);
      const [people] = own.filter((p) => p.name.endsWith("-people-lens-1")).map(partBounds);
      const pole = partBounds(own[0]);
      expect(people.min.z).toBeGreaterThan(pole.max.z);
      expect(pole.max.y).toBeCloseTo(285, 5);
      for (const [i, a] of heads.entries())
        for (const b of heads.slice(i + 1))
          expect(a.max.x <= b.min.x || b.max.x <= a.min.x || a.max.z <= b.min.z || b.max.z <= a.min.z).toBe(true);
    }
  });
});

describe("the drive-in to the forecourt", () => {
  it("leads from the street's kerb to the pavement, wider at the street, closed with bollards across its mouth", () => {
    const paving = only("outside-drive-in");
    expect(paving.min.x).toBeCloseTo(4423, 5);
    expect(paving.max.x).toBeCloseTo(5351, 5);
    expect(paving.max.z).toBeCloseTo(streetAt(5351), 5);
    expect(paving.min.z).toBeCloseTo(lineAt(PARK_WALK.outer, 5020), 5);
    const bollards = [1, 2, 3].map((k) => modelBounds(parts(new RegExp(`^outside-drive-in-bollard-${k}-`))));
    const places = [4593, ...bollards.flatMap((b) => [b.min.x, b.max.x]), 5020];
    // no gap a car fits through
    for (let i = 0; i < places.length; i += 2) expect(places[i + 1] - places[i]).toBeLessThan(150);
    for (const b of bollards) {
      expect(b.max.y - b.min.y).toBeCloseTo(90, 5);
      expect(b.min.z).toBeGreaterThan(lineAt(PARK_WALK.outer, b.min.x));
    }
  });

  it("lets people walk from the street between the bollards gently up to the forecourt", () => {
    const world = festivalWalkWorld();
    const from = { x: 4745, y: ground, z: streetAt(4745) + 100 };
    const up = world.move(from, { x: 0, z: -900 - from.z });
    expect(up.z).toBeCloseTo(-900, 0);
    expect(up.y - ground).toBeGreaterThan(bank.h - 1);
    const down = world.move(up, { x: 0, z: from.z - up.z });
    expect(down.z).toBeCloseTo(from.z, 0);
    expect(down.y - ground).toBeLessThan(5);
  });

  it("has the forecourt lie on its slope, level with the pavement at its end", () => {
    const fields = FESTIVAL_GROUNDS_PARTS.filter((p) => /^outside-forecourt-(stripe-)?\d+$/.test(p.name));
    const aslant = fields.filter((p) => p.kind === "quad");
    expect(aslant).toHaveLength(12);
    for (const p of aslant)
      if (p.kind === "quad") for (const q of p.points) expect(q.y - ground).toBeCloseTo(homeRiseAt(q.x, q.z, bank), 5);
    expect(homeRiseAt(4700, bank.street.foot, bank)).toBe(0);
    // no steeper than a wheelchair gets up easily
    expect(bank.h / (bank.street.foot - bank.street.edge)).toBeLessThan(0.07);
    const foot = partBounds(FESTIVAL_GROUNDS_PARTS.filter((p) => p.name === "outside-forecourt-foot")[0]);
    expect(foot.min.z).toBeCloseTo(bank.street.foot, 5);
    expect(foot.max.z).toBeCloseTo(street.inner(foot.min.x), 5);
  });
});

describe("the bus stop", () => {
  it("has a platform along the kerb, a way to it from the pavement, its marking on the street", () => {
    const platform = only("outside-bus-stop");
    expect(platform.min.x).toBeCloseTo(5900, 5);
    expect(platform.max.x).toBeCloseTo(7600, 5);
    expect(platform.max.x).toBeLessThan(FESTIVAL_GROUND.max.x);
    expect(only("outside-bus-stop-link").min.z).toBeCloseTo(lineAt(PARK_WALK.outer, 5990), 5);
    const marks = parts(/^outside-bus-stop-zigzag-/).map(partBounds);
    expect(marks).toHaveLength(12);
    for (const b of marks) {
      expect(b.min.z).toBeGreaterThan(streetAt(b.min.x));
      expect(b.max.z).toBeLessThan(streetAt(b.max.x) + STREET_WIDTH / 2 + 20);
    }
  });

  it("has its sign on the platform, over people's heads", () => {
    const post = only("outside-bus-stop-post");
    expect(post.min.z).toBeGreaterThan(streetAt(post.max.x) - 220);
    expect(post.max.z).toBeLessThan(streetAt(post.min.x) - 30);
    const sign = only("outside-bus-stop-sign");
    expect(sign.min.y).toBeCloseTo(post.max.y, 5);
    expect(sign.min.y - ground).toBeGreaterThan(220);
    const faces = [1, 2].map((k) => only(`outside-bus-stop-sign-face-${k}`));
    expect(faces[0].min.x).toBeGreaterThan(sign.max.x);
    expect(faces[1].max.x).toBeLessThan(sign.min.x);
  });
});

describe("the pavements", () => {
  it("have edging stones, a gutter of setts along both kerbs and light concrete on the bridge", () => {
    for (const [k, off] of [0, STREET_WIDTH - 28].entries()) {
      const [gutter] = parts(new RegExp(`^outside-street-gutter-${k + 1}$`));
      expect(gutter.material).toBe("setts");
      if (gutter.kind !== "flat") throw new Error("the gutter is no flat part");
      for (const p of gutter.outline)
        expect([off, off + 28].some((v) => Math.abs(p.z - streetAt(p.x) - v) < 0.01)).toBe(true);
    }
    expect(parts(/^outside-street-edging-\d$/)).toHaveLength(6);
    for (const p of parts(/^outside-bridge-walk-\d$/)) {
      expect(p.material).toBe("concrete");
      expect([partBounds(p).min.x, partBounds(p).max.x]).toEqual([-2250, -980]);
    }
  });

  it("keep the verge's trees and bushes off the paving", () => {
    const paving = parts(/^outside-(drive-in|bus-stop|bus-stop-link)$/).map(partBounds);
    const green = parts(/^outside-verge-(tree-\d-trunk|bush-\d)$/).map(partBounds);
    expect(green).toHaveLength(11);
    for (const b of green) {
      expect(b.min.z).toBeGreaterThan(lineAt(PARK_WALK.outer, b.min.x));
      // (the drive-in is narrower up there than its box)
      for (const p of paving.slice(1))
        expect(b.max.x < p.min.x || b.min.x > p.max.x || b.max.z < streetAt(b.min.x) - 220).toBe(true);
      expect(b.max.x < 4550 || b.min.x > 5200).toBe(true);
    }
  });
});
