/**
 * Unit tests for the fire station: at its measured place across the street
 * beyond the bridge, its gates side by side, its yard up to the pavement.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type BoxPart, type Bounds } from "./box-model";
import { FESTIVAL_FIRE_ENGINES } from "./festival-fire-engines";
import { FESTIVAL_FIRE_STATION } from "./festival-fire-station";
import { into, outOf } from "./festival-houses";
import { FESTIVAL_FRAME_PARTS, FESTIVAL_GROUND, FESTIVAL_GROUNDS_SPOTS } from "./festival-scene";
import { STREET_WIDTH, streetAt } from "./festival-survey";
import { overlap, part } from "./festival-test-helpers";
import { turnedBounds } from "./festival-turned";

const { ground } = FESTIVAL_GROUNDS_SPOTS;
const { at, parts } = FESTIVAL_FIRE_STATION;
/** How wide the pavement across the street is. */
const WALK = 195;

const one = (name: string): BoxPart => part(`outside-fire-station-${name}`, parts);
const box = (name: string): Bounds => partBounds(one(name));
const all = (name: RegExp): BoxPart[] => parts.filter((p) => name.test(p.name.replace("outside-fire-station-", "")));

describe("the fire station", () => {
  it("stands where it was measured, across the street from the tent, within the map", () => {
    const names = parts.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    // (the wing's corner in two photos)
    const wing = box("wing");
    const corner = outOf(at, { x: wing.max.x, z: wing.min.z });
    expect(Math.hypot(corner.x + 2500, corner.z - 3308)).toBeLessThan(25);
    const tent = modelBounds(FESTIVAL_FRAME_PARTS);
    for (const b of turnedBounds(FESTIVAL_FIRE_STATION)) {
      expect(b.min.z).toBeGreaterThan(tent.max.z);
      expect(b.min.x).toBeGreaterThan(FESTIVAL_GROUND.min.x);
      expect(b.min.y).toBeGreaterThanOrEqual(ground - 0.01);
    }
    // nothing of it on the street
    for (const p of parts) {
      const b = partBounds(p);
      const front = outOf(at, { x: (b.min.x + b.max.x) / 2, z: b.min.z });
      expect(front.z - streetAt(front.x) - STREET_WIDTH, p.name).toBeGreaterThan(WALK / 2);
    }
  });

  it("has four red gates side by side under the edge, the upper floor over three of them", () => {
    const [body, hall, fascia] = [box("body"), box("hall"), box("fascia")];
    expect(one("body").material).toBe("houseBlue");
    expect(body.max.y - ground).toBeCloseTo(830, 5);
    const gates = all(/^gate-\d+$/);
    expect(gates).toHaveLength(4);
    gates.map(partBounds).forEach((gate, k, boxes) => {
      expect(gates[k].material).toBe("tagRed");
      expect(gate.min.y).toBeCloseTo(ground, 5);
      expect(gate.max.y).toBeLessThan(fascia.min.y);
      // (one right beside the other)
      if (k > 0) expect(boxes[k - 1].min.x - gate.max.x).toBeLessThan(10);
      if (k > 0) expect(boxes[k - 1].min.x).toBeGreaterThan(gate.max.x);
      const panes = all(new RegExp(`^gate-${k + 1}-pane-`)).map(partBounds);
      expect(panes).toHaveLength(12);
      for (const pane of panes) {
        expect(pane.min.x).toBeGreaterThan(gate.min.x);
        expect(pane.max.x).toBeLessThan(gate.max.x);
        expect(pane.max.y).toBeLessThan(gate.max.y);
        expect(pane.max.z).toBeLessThan(gate.max.z);
        expect(pane.min.z).toBeGreaterThan(gate.min.z);
      }
    });
    expect(partBounds(gates[3]).min.x).toBeGreaterThan(hall.min.x);
    expect(partBounds(gates[3]).max.x).toBeLessThan(body.min.x + 60);
    expect(fascia.max.y).toBeCloseTo(hall.max.y, 5);
    const windows = all(/^window-\d$/).map(partBounds);
    expect(windows).toHaveLength(3);
    windows.forEach((window, k) => {
      const gate = partBounds(gates[k]);
      expect((window.min.x + window.max.x) / 2).toBeCloseTo((gate.min.x + gate.max.x) / 2, 5);
      expect(window.min.y).toBeGreaterThan(fascia.max.y);
      expect(window.min.x).toBeGreaterThan(body.min.x);
      expect(window.max.x).toBeLessThan(body.max.x);
    });
    const sign = box("sign");
    expect(sign.min.y).toBeGreaterThan(Math.max(...windows.map((b) => b.max.y)));
    expect(sign.max.y).toBeLessThan(body.max.y);
  });

  it("has the low wing with the address towards the stream, the annex and the carport on the other side", () => {
    const [body, wing, annex, roof] = [box("body"), box("wing"), box("annex"), box("carport-roof")];
    expect(wing.min.x).toBeCloseTo(body.max.x, 5);
    expect(wing.min.z).toBeCloseTo(body.min.z, 5);
    expect(wing.max.y).toBeLessThan(box("gate-1").max.y);
    const sign = box("wing-sign");
    expect(one("wing-sign").material).toBe("signFireAddress");
    expect(sign.min.y).toBeGreaterThan(box("wing-window").max.y);
    expect(sign.max.y).toBeLessThan(wing.max.y);
    expect(annex.max.x).toBeLessThan(box("hall").min.x);
    expect(annex.min.z).toBeGreaterThan(body.min.z);
    expect(roof.max.z).toBeLessThan(annex.min.z);
    for (const bin of all(/^bin-/).map(partBounds)) {
      expect(bin.max.y).toBeLessThan(roof.min.y);
      expect(bin.min.x).toBeGreaterThan(roof.min.x);
      expect(bin.max.x).toBeLessThan(roof.max.x);
    }
  });

  it("has its yard up to the pavement, the way beside it back to the map's edge", () => {
    for (const which of ["yard", "path"]) {
      const ground = one(which);
      if (ground.kind !== "flat") throw new Error(`the ${which} is no flat part`);
      expect(ground.material).toBe("asphalt");
      const places = ground.outline.map((p) => outOf(at, p));
      const edge = places.filter((p) => Math.abs(p.z - streetAt(p.x) - STREET_WIDTH - WALK) < 0.01);
      expect(edge.length).toBeGreaterThan(2);
    }
    const path = one("path");
    if (path.kind !== "flat") throw new Error("the path is no flat part");
    const far = path.outline.map((p) => outOf(at, p).z);
    expect(Math.max(...far)).toBeCloseTo(FESTIVAL_GROUND.max.z, 3);
    // beside the wing
    expect(Math.min(...path.outline.slice(0, 3).map((p) => p.x))).toBeGreaterThan(box("wing").max.x);
  });

  it("can be looked into through clear panes, a vehicle of the brigade behind each gate", () => {
    for (const pane of all(/^gate-\d-pane-/)) expect(pane.material).toBe("gateGlass");
    expect(FESTIVAL_FIRE_ENGINES).toHaveLength(4);
    const walls = all(/^(wall|lining)-/).map(partBounds);
    FESTIVAL_FIRE_ENGINES.forEach(({ parts: own, at: place }, k) => {
      const gate = box(`gate-${k + 1}`);
      const middle = into(at, place);
      expect(middle.x).toBeCloseTo((gate.min.x + gate.max.x) / 2, 5);
      // its nose towards the street
      expect(Math.cos((place.turn ?? 0) - (at.turn ?? 0))).toBeCloseTo(-1, 5);
      const b = modelBounds(own);
      const room = {
        min: { x: middle.x - b.max.x, y: place.y + b.min.y, z: middle.z - b.max.z },
        max: { x: middle.x - b.min.x, y: place.y + b.max.y, z: middle.z - b.min.z },
      };
      expect(room.min.z).toBeGreaterThan(gate.max.z);
      expect(room.max.y).toBeLessThan(box("ceiling").min.y);
      expect(room.min.y).toBeCloseTo(box("floor").max.y, 5);
      expect(own.some((p) => p.material === "signFireEngine")).toBe(true);
      for (const wall of walls) expect(overlap(room, wall), `${k + 1}`).toBe(false);
    });
  });

  it("finds a place in its frame and back again", () => {
    const place = { x: -3000, z: 4000 };
    const back = outOf(at, into(at, place));
    expect(back.x).toBeCloseTo(place.x, 6);
    expect(back.z).toBeCloseTo(place.z, 6);
  });
});
