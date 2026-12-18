/**
 * Unit tests for the festival tent scene around the box.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import {
  BOX_PARTS,
  KITCHEN_PRINTER_PARTS,
  kitchenLidPose,
  modelBounds,
  partBounds,
  terminalPose,
  type BoxPart,
  type Bounds,
  type Vec3,
} from "./box-model";
import {
  BEER_SET,
  FESTIVAL_CAMERA_REACH,
  FESTIVAL_PAN,
  FESTIVAL_START_VIEW,
  FESTIVAL_POWER_PARTS,
  FESTIVAL_BOX_RISE,
  FESTIVAL_KITCHEN_PRINTER,
  FESTIVAL_FLOOR,
  FESTIVAL_FRAME_PARTS,
  FESTIVAL_PARTS,
  FESTIVAL_REPEATS,
  FESTIVAL_SPIN,
  FESTIVAL_SPITS,
  FESTIVAL_CAROUSEL,
  FESTIVAL_CAROUSEL_SPIN,
  FESTIVAL_OUTSIDE_PARTS,
  FESTIVAL_GROUND,
  FESTIVAL_HOME,
  FESTIVAL_PITCH,
  FESTIVAL_PLAY,
  FESTIVAL_RIVER,
  drink,
  floorRise,
  holdCameraInTent,
  mug,
} from "./festival-scene";
import { copies, group, overlap, part, repeat } from "./festival-test-helpers";
import { FESTIVAL_PEOPLE_REPEATS } from "./festival-people";

const box = modelBounds(BOX_PARTS);
/**
 * The wooden floor's top: what stands on it stands that much over the tent's
 * floor level (the box's table too: the 3D view draws the tent that much
 * lower, so the table's top is the box's floor).
 */
const WOODEN_FLOOR = FESTIVAL_FLOOR + FESTIVAL_BOX_RISE;
/** Length of a beer table (the drawing). */
const BEER_TABLE_LENGTH = 180;

/**
 * Expects a joint where two tables or benches stand end to end: a thin gap
 * that shows where one ends and the next begins.
 *
 * @param gap - the room between their tops
 */
function expectJoint(gap: number): void {
  expect(gap).toBeGreaterThan(0.2);
  expect(gap).toBeLessThan(1);
}

/**
 * Points along the smooth curve the 3D view draws a cable through its points
 * (a centripetal Catmull-Rom curve, like three.js's, its ends extended
 * straight).
 *
 * @param points - the cable's points
 * @param steps - samples between two points
 * @returns the samples
 */
function curveThrough(points: readonly Vec3[], steps = 20): Vec3[] {
  const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
  const scale = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
  const mix = (a: Vec3, b: Vec3, ta: number, tb: number, t: number): Vec3 =>
    add(scale(a, (tb - t) / (tb - ta)), scale(b, (t - ta) / (tb - ta)));
  const gap = (a: Vec3, b: Vec3): number => {
    const d = Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
    return d < 1e-4 ? 1 : d;
  };
  const out: Vec3[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const p0 = i > 0 ? points[i - 1] : add(p1, sub(p1, p2));
    const p3 = i + 2 < points.length ? points[i + 2] : add(p2, sub(p2, p1));
    const t0 = 0;
    const t1 = t0 + gap(p0, p1);
    const t2 = t1 + gap(p1, p2);
    const t3 = t2 + gap(p2, p3);
    for (let k = 0; k <= steps; k++) {
      const t = t1 + ((t2 - t1) * k) / steps;
      const a1 = mix(p0, p1, t0, t1, t);
      const a2 = mix(p1, p2, t1, t2, t);
      const a3 = mix(p2, p3, t2, t3, t);
      const b1 = mix(a1, a2, t0, t2, t);
      const b2 = mix(a2, a3, t1, t3, t);
      out.push(mix(b1, b2, t1, t2, t));
    }
  }
  return out;
}

/**
 * The middle of bounds.
 *
 * @param b - the bounds
 * @returns their middle
 */
function centre(b: Bounds): Vec3 {
  return { x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2 };
}

/**
 * Bounds of the outside's parts whose names start with a prefix.
 *
 * @param prefix - the start of their names
 * @returns their bounds
 */
function outside(prefix: string): Bounds {
  const parts = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith(prefix));
  if (parts.length === 0) throw new Error(`no outside parts ${prefix}`);
  return modelBounds(parts);
}

describe("fire station beyond the bridge", () => {
  it("stands on the stream's far bank across the street from the tent, its gates towards the street", () => {
    const tent = modelBounds(FESTIVAL_FRAME_PARTS);
    const grass = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS));
    const ground = grass.max.y;
    const all = outside("outside-fire-station-");
    const body = partBounds(part("outside-fire-station-body", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-fire-station-body", FESTIVAL_OUTSIDE_PARTS).material).toBe("plaster");
    // on the ground, two floors high, within the ground there is
    expect(body.min.y).toBeCloseTo(ground, 5);
    expect(body.max.y - ground).toBeGreaterThan(700);
    expect(body.max.y - ground).toBeLessThan(1100);
    expect(all.min.x).toBeGreaterThan(grass.min.x);
    // beyond the bridge: left of the stream's trench and its trees, all along it
    const deck = partBounds(part("outside-bridge-deck", FESTIVAL_OUTSIDE_PARTS));
    expect(all.max.x).toBeLessThan(deck.min.x);
    expect(deck.min.x - all.max.x).toBeLessThan(1500);
    const { at } = FESTIVAL_RIVER;
    const turn = at.turn ?? 0;
    const placed = (x: number, z: number): { x: number; z: number } => ({
      x: at.x + x * Math.cos(turn) + z * Math.sin(turn),
      z: at.z - x * Math.sin(turn) + z * Math.cos(turn),
    });
    for (const p of FESTIVAL_RIVER.parts.filter((q) => /^outside-river-(bank|tree)-left/.test(q.name))) {
      const b = partBounds(p);
      const corners = [b.min.x, b.max.x].flatMap((x) => [b.min.z, b.max.z].map((z) => placed(x, z)));
      for (const corner of corners.filter((c) => c.z > all.min.z - 100 && c.z < all.max.z + 100)) {
        expect(corner.x, p.name).toBeGreaterThan(all.max.x);
      }
    }
    // across the street from the tent, its tarmac yard reaching the street
    const street = partBounds(part("outside-street", FESTIVAL_OUTSIDE_PARTS));
    expect(street.min.z).toBeGreaterThan(tent.max.z);
    expect(all.max.z).toBeLessThanOrEqual(grass.max.z);
    const yard = partBounds(part("outside-fire-station-yard", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-fire-station-yard", FESTIVAL_OUTSIDE_PARTS).material).toBe("asphalt");
    expect(yard.min.z).toBeCloseTo(street.max.z, 5);
    expect(yard.max.z).toBeCloseTo(body.min.z, 5);
    expect(body.min.z).toBeGreaterThan(street.max.z + 300);
    // three red glazed gates in its front, side by side, plaster between them, from the ground up
    const gates = [1, 2, 3].map((k) => partBounds(part(`outside-fire-station-gate-${k}`, FESTIVAL_OUTSIDE_PARTS)));
    for (const [k, gate] of gates.entries()) {
      expect(part(`outside-fire-station-gate-${k + 1}`, FESTIVAL_OUTSIDE_PARTS).material).toBe("tagRed");
      expect(gate.min.y).toBeCloseTo(ground, 5);
      expect(gate.max.y - gate.min.y).toBeGreaterThan(350);
      expect(gate.max.z).toBeCloseTo(body.min.z, 5);
      expect(gate.min.x).toBeGreaterThan(body.min.x);
      expect(gate.max.x).toBeLessThan(body.max.x);
      if (k > 0) expect(gate.min.x).toBeGreaterThan(gates[k - 1].max.x + 10);
      const panes = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith(`outside-fire-station-gate-${k + 1}-pane-`));
      expect(panes.length).toBe(12);
      for (const pane of panes) {
        const b = partBounds(pane);
        expect(pane.material).toBe("tentWindow");
        expect(b.min.x).toBeGreaterThan(gate.min.x);
        expect(b.max.x).toBeLessThan(gate.max.x);
        expect(b.min.y).toBeGreaterThan(gate.min.y + 50);
        expect(b.max.y).toBeLessThan(gate.max.y);
        expect(b.max.z).toBeCloseTo(gate.min.z, 5);
      }
      // over it the fascia, then the upper floor's windows
      const fascia = partBounds(part("outside-fire-station-fascia", FESTIVAL_OUTSIDE_PARTS));
      expect(fascia.min.y).toBeGreaterThanOrEqual(gate.max.y);
      expect(fascia.min.z).toBeLessThan(gate.min.z - 20);
      const window = outside(`outside-fire-station-window-${k + 1}`);
      expect(window.min.y).toBeGreaterThan(fascia.max.y + 50);
      expect((window.min.x + window.max.x) / 2).toBeCloseTo((gate.min.x + gate.max.x) / 2, 5);
      expect(window.max.y).toBeLessThan(body.max.y);
    }
    // "FEUERWEHR" over the windows, on the front
    const sign = partBounds(part("outside-fire-station-sign", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-fire-station-sign", FESTIVAL_OUTSIDE_PARTS).material).toBe("signFireStation");
    expect(sign.min.y).toBeGreaterThan(outside("outside-fire-station-window-").max.y);
    expect(sign.max.y).toBeLessThan(body.max.y);
    expect(sign.max.z).toBeCloseTo(body.min.z, 5);
    expect((sign.max.x - sign.min.x) / (sign.max.y - sign.min.y)).toBeGreaterThan(5);
    // a small low annex at the side towards the stream (left of the gates, seen from the street), flush with
    // the gates, a window in its front, a red and white bollard before its corner
    const wing = partBounds(part("outside-fire-station-wing", FESTIVAL_OUTSIDE_PARTS));
    expect(wing.min.x).toBeCloseTo(body.max.x, 5);
    expect(wing.max.y - ground).toBeLessThan(300);
    expect(wing.max.y).toBeLessThan(gates[0].max.y);
    expect(wing.max.x - wing.min.x).toBeLessThan(300);
    expect(wing.min.z).toBeCloseTo(body.min.z, 5);
    expect(wing.max.z).toBeLessThan(body.max.z - 300);
    expect(wing.min.y).toBeCloseTo(ground, 5);
    const pane = partBounds(part("outside-fire-station-wing-window", FESTIVAL_OUTSIDE_PARTS));
    expect(pane.max.z).toBeCloseTo(wing.min.z, 5);
    expect(pane.min.x).toBeGreaterThan(wing.min.x);
    expect(pane.max.x).toBeLessThan(wing.max.x);
    expect(pane.max.y).toBeLessThan(wing.max.y);
    const bollard = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-fire-station-bollard-"));
    expect(new Set(bollard.map((p) => p.material))).toEqual(new Set(["tagRed", "sumupWhite"]));
    expect(modelBounds(bollard).min.y).toBeCloseTo(ground, 5);
    expect(modelBounds(bollard).max.z).toBeLessThan(wing.min.z);
    // left of the annex a paved footpath, from the pavement back past the building to the ground's edge
    const way = partBounds(part("outside-fire-station-path", FESTIVAL_OUTSIDE_PARTS));
    const walk = partBounds(part("outside-pavement-far", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-fire-station-path", FESTIVAL_OUTSIDE_PARTS).material).toBe("paving");
    expect(way.min.x).toBeCloseTo(wing.max.x, 5);
    expect(way.max.x - way.min.x).toBeGreaterThan(150);
    expect(way.min.z).toBeCloseTo(walk.max.z, 5);
    expect(way.max.z).toBeCloseTo(grass.max.z, 5);
    expect(way.max.z).toBeGreaterThan(body.max.z);
  });
});

describe("petrol station across the street", () => {
  it("stands before the bridge on the fire station's side of the street, its canopy over the pumps", () => {
    const grass = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS));
    const street = partBounds(part("outside-street", FESTIVAL_OUTSIDE_PARTS));
    const deck = partBounds(part("outside-bridge-deck", FESTIVAL_OUTSIDE_PARTS));
    const fire = outside("outside-fire-station-");
    const all = outside("outside-petrol-");
    const court = partBounds(part("outside-petrol-forecourt", FESTIVAL_OUTSIDE_PARTS));
    const top = court.max.y;
    // from the street: a narrow green verge, the paved path, a narrow green strip with bushes, then the forecourt
    const path = partBounds(part("outside-petrol-path", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-petrol-path", FESTIVAL_OUTSIDE_PARTS).material).toBe("paving");
    expect(path.min.z - street.max.z).toBeGreaterThan(100);
    expect(path.min.z - street.max.z).toBeLessThan(250);
    expect(path.max.z - path.min.z).toBeGreaterThan(150);
    expect(court.min.z - path.max.z).toBeGreaterThan(100);
    expect(court.min.z - path.max.z).toBeLessThan(300);
    // (the path runs on along the street to the ground's edge)
    expect(path.min.x).toBeCloseTo(court.min.x, 5);
    expect(path.max.x).toBeCloseTo(grass.max.x, 5);
    const bushes = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-petrol-bush-"));
    expect(bushes.length).toBeGreaterThanOrEqual(4);
    for (const bush of bushes) {
      const b = partBounds(bush);
      expect(bush.material).toBe("hedge");
      expect(b.min.z).toBeGreaterThan(path.max.z);
      expect(b.max.z).toBeLessThan(court.min.z);
      expect(b.min.x).toBeGreaterThan(court.min.x);
      expect(b.max.x).toBeLessThan(court.max.x);
    }
    // within the ground there is
    expect(all.max.z).toBeLessThanOrEqual(grass.max.z);
    expect(court.max.x).toBeLessThan(grass.max.x);
    expect(all.max.z).toBeCloseTo(court.max.z, 5);
    // on the street's other side a pavement too: from the ground's edge over the bridge and past the fire
    // station up to the way, its kerb at the street
    const far = partBounds(part("outside-pavement-far", FESTIVAL_OUTSIDE_PARTS));
    const farKerb = partBounds(part("outside-pavement-far-kerb", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-pavement-far", FESTIVAL_OUTSIDE_PARTS).material).toBe("paving");
    expect(farKerb.min.z).toBeCloseTo(street.max.z, 5);
    expect(far.min.z).toBeCloseTo(farKerb.max.z, 5);
    expect(far.max.z - street.max.z).toBeGreaterThan(150);
    expect(far.min.x).toBeCloseTo(grass.min.x, 5);
    expect(far.min.x).toBeLessThan(fire.min.x);
    expect(far.max.x).toBeGreaterThan(deck.max.x);
    expect(far.max.z).toBeCloseTo(deck.max.z, 5);
    // beside it, towards the stream, the tarmac way from the street to the back, parking bays along it there
    const way = partBounds(part("outside-petrol-way", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-petrol-way", FESTIVAL_OUTSIDE_PARTS).material).toBe("asphalt");
    expect(way.min.z).toBeCloseTo(street.max.z, 5);
    expect(way.max.z).toBeCloseTo(court.max.z, 5);
    expect(way.max.x).toBeCloseTo(court.min.x, 5);
    expect(far.max.x).toBeCloseTo(way.min.x, 5);
    // across the way the paving joins the pavement from the bridge and the path: as wide as both together
    const crossing = partBounds(part("outside-petrol-path-crossing", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-petrol-path-crossing", FESTIVAL_OUTSIDE_PARTS).material).toBe("paving");
    expect(crossing.min.x).toBeCloseTo(way.min.x, 5);
    expect(crossing.max.x).toBeCloseTo(way.max.x, 5);
    expect(crossing.min.z).toBeCloseTo(street.max.z, 5);
    expect(crossing.max.z).toBeCloseTo(path.max.z, 5);
    expect(crossing.max.y).toBeGreaterThan(way.max.y);
    expect(crossing.max.z - crossing.min.z).toBeGreaterThan(path.max.z - path.min.z + 100);
    expect(way.max.x - way.min.x).toBeGreaterThan(350);
    const bays = partBounds(part("outside-petrol-bays", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-petrol-bays", FESTIVAL_OUTSIDE_PARTS).material).toBe("paving");
    expect(bays.max.x).toBeCloseTo(way.min.x, 5);
    expect(bays.max.z).toBeCloseTo(court.max.z, 5);
    expect(bays.min.z).toBeGreaterThan(court.min.z);
    expect(all.min.x).toBeCloseTo(bays.min.x, 5);
    const lines = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-petrol-bays-line-"));
    expect(lines.length).toBeGreaterThanOrEqual(4);
    for (const line of lines.map(partBounds)) {
      expect(line.min.y).toBeCloseTo(bays.max.y, 5);
      expect(line.min.z).toBeGreaterThanOrEqual(bays.min.z - 0.01);
      expect(line.max.z).toBeLessThanOrEqual(bays.max.z + 0.01);
    }
    // the stream, the bridge and the fire station on its one side (right of it, seen from the street)
    expect(all.min.x).toBeGreaterThan(deck.max.x);
    expect(fire.max.x).toBeLessThan(deck.min.x);
    expect(fire.min.z).toBeGreaterThan(street.max.z - 1);
    const { at } = FESTIVAL_RIVER;
    const turn = at.turn ?? 0;
    const placed = (x: number, z: number): { x: number; z: number } => ({
      x: at.x + x * Math.cos(turn) + z * Math.sin(turn),
      z: at.z - x * Math.sin(turn) + z * Math.cos(turn),
    });
    for (const p of FESTIVAL_RIVER.parts.filter((q) => /^outside-river-(bank|tree)-right/.test(q.name))) {
      const b = partBounds(p);
      const corners = [b.min.x, b.max.x].flatMap((x) => [b.min.z, b.max.z].map((z) => placed(x, z)));
      for (const corner of corners.filter((c) => c.z > bays.min.z - 100 && c.z < bays.max.z + 100)) {
        expect(corner.x, p.name).toBeLessThan(bays.min.x);
      }
    }
    // the canopy: flat, white, well over head height, an orange and a red stripe round it
    const canopy = partBounds(part("outside-petrol-canopy", FESTIVAL_OUTSIDE_PARTS));
    expect(canopy.min.y - top).toBeGreaterThan(400);
    expect(canopy.min.z).toBeGreaterThan(court.min.z + 100);
    const stripes = [1, 2].map((k) => part(`outside-petrol-canopy-stripe-${k}`, FESTIVAL_OUTSIDE_PARTS));
    expect(stripes.map((p) => p.material)).toEqual(["stationOrange", "tagRed"]);
    for (const stripe of stripes.map(partBounds)) {
      expect(stripe.min.y).toBeGreaterThan(canopy.min.y);
      expect(stripe.max.y).toBeLessThan(canopy.max.y);
      expect(stripe.min.x).toBeLessThan(canopy.min.x);
      expect(stripe.max.z).toBeGreaterThan(canopy.max.z);
    }
    // on two columns standing on two pump islands, a pump on each, all under the canopy; the islands in
    // one row along the street, one after the other
    const islands = [1, 2].map((i) => partBounds(part(`outside-petrol-island-${i}`, FESTIVAL_OUTSIDE_PARTS)));
    expect(islands[1].min.z).toBeCloseTo(islands[0].min.z, 5);
    expect(islands[1].min.x).toBeGreaterThan(islands[0].max.x);
    for (const i of [1, 2]) {
      const island = partBounds(part(`outside-petrol-island-${i}`, FESTIVAL_OUTSIDE_PARTS));
      expect(island.min.y).toBeCloseTo(top, 5);
      const pump = outside(`outside-petrol-pump-${i}`);
      expect(pump.min.y).toBeCloseTo(island.max.y, 5);
      expect(pump.max.y - pump.min.y).toBeGreaterThan(150);
      expect(pump.max.y).toBeLessThan(canopy.min.y - 100);
      // each pump, the same from both sides: the tall hose tower, in each face a dark recess with four
      // nozzles and their hanging hoses; beside it the low white cabinet with the display on it
      const tower = partBounds(part(`outside-petrol-pump-${i}-tower`, FESTIVAL_OUTSIDE_PARTS));
      const cabinet = partBounds(part(`outside-petrol-pump-${i}-cabinet`, FESTIVAL_OUTSIDE_PARTS));
      const display = partBounds(part(`outside-petrol-pump-${i}-display`, FESTIVAL_OUTSIDE_PARTS));
      expect(part(`outside-petrol-pump-${i}-cabinet`, FESTIVAL_OUTSIDE_PARTS).material).toBe("sumupWhite");
      expect(tower.max.y - island.max.y).toBeGreaterThan(200);
      expect(cabinet.max.y).toBeLessThan(tower.max.y - 80);
      expect(Math.min(Math.abs(cabinet.min.x - tower.max.x), Math.abs(cabinet.max.x - tower.min.x))).toBeLessThan(1);
      expect(cabinet.max.x - cabinet.min.x).toBeGreaterThan(tower.max.x - tower.min.x);
      expect(display.min.y).toBeGreaterThan(cabinet.max.y);
      expect(display.max.y).toBeLessThan(tower.max.y);
      for (const side of [1, 2]) {
        const recess = partBounds(part(`outside-petrol-pump-${i}-recess-${side}`, FESTIVAL_OUTSIDE_PARTS));
        const front = side === 1 ? recess.max.z <= tower.min.z + 0.01 : recess.min.z >= tower.max.z - 0.01;
        expect(front).toBe(true);
        const nozzles = FESTIVAL_OUTSIDE_PARTS.filter((p) =>
          p.name.startsWith(`outside-petrol-pump-${i}-nozzle-${side}-`),
        );
        expect(nozzles.length).toBe(4);
        for (const [k, nozzle] of nozzles.map(partBounds).entries()) {
          const hose = partBounds(part(`outside-petrol-pump-${i}-hose-${side}-${k + 1}`, FESTIVAL_OUTSIDE_PARTS));
          const tag = part(`outside-petrol-pump-${i}-nozzle-tag-${side}-${k + 1}`, FESTIVAL_OUTSIDE_PARTS);
          expect(nozzle.min.x).toBeGreaterThan(recess.min.x);
          expect(nozzle.max.x).toBeLessThan(recess.max.x);
          expect(nozzle.max.y).toBeLessThan(recess.max.y);
          expect(partBounds(tag).min.y).toBeCloseTo(nozzle.max.y, 5);
          expect(["tagGreen", "tagBlue"]).toContain(tag.material);
          expect(hose.max.y).toBeCloseTo(nozzle.min.y, 5);
          expect(hose.min.y).toBeGreaterThan(island.max.y);
          expect(hose.max.y - hose.min.y).toBeGreaterThan(100);
        }
      }
      const column = partBounds(part(`outside-petrol-column-${i}`, FESTIVAL_OUTSIDE_PARTS));
      expect(column.min.y).toBeCloseTo(island.max.y, 5);
      expect(column.max.y).toBeCloseTo(canopy.min.y, 5);
      expect(overlap(column, island)).toBe(true);
      expect(overlap(column, pump)).toBe(false);
      for (const b of [island, pump]) {
        expect(b.min.x).toBeGreaterThan(canopy.min.x);
        expect(b.max.x).toBeLessThan(canopy.max.x);
        expect(b.min.z).toBeGreaterThan(canopy.min.z);
        expect(b.max.z).toBeLessThan(canopy.max.z);
      }
    }
    // behind it the shop with its glass front, beside it (left, seen from the street) the car wash with its sign
    const shop = partBounds(part("outside-petrol-shop", FESTIVAL_OUTSIDE_PARTS));
    const wash = outside("outside-petrol-wash-shell-");
    expect(shop.min.z).toBeGreaterThan(canopy.max.z);
    expect(shop.max.y).toBeLessThan(canopy.min.y);
    // joined to the shop's end, its front nearly flush with the shop's: cars drive on between it and the pumps
    expect(wash.min.x).toBeCloseTo(shop.max.x, 5);
    expect(shop.min.z - wash.min.z).toBeLessThan(50);
    expect(wash.min.z - islands[1].max.z).toBeGreaterThan(250);
    expect(wash.min.z).toBeLessThan(shop.min.z);
    const glass = partBounds(part("outside-petrol-shop-glass", FESTIVAL_OUTSIDE_PARTS));
    expect(glass.max.z).toBeCloseTo(shop.min.z, 5);
    expect(partBounds(part("outside-petrol-shop-band", FESTIVAL_OUTSIDE_PARTS)).min.y).toBeCloseTo(glass.max.y, 5);
    const gate = partBounds(part("outside-petrol-wash-gate", FESTIVAL_OUTSIDE_PARTS));
    const sign = partBounds(part("outside-petrol-wash-sign", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-petrol-wash-sign", FESTIVAL_OUTSIDE_PARTS).material).toBe("signCarWash");
    // the wash is an open bay between two piers, a gate at its back; over the bay the sign on the tiles
    expect(gate.min.y).toBeCloseTo(top, 5);
    expect(gate.max.z).toBeCloseTo(wash.max.z, 5);
    expect(sign.min.y).toBeGreaterThan(gate.max.y);
    expect(sign.max.y).toBeLessThan(wash.max.y);
    expect(sign.max.z).toBeLessThanOrEqual(wash.min.z);
    expect(wash.min.z - sign.max.z).toBeLessThan(5);
    const piers = [1, 2].map((k) => partBounds(part(`outside-petrol-wash-shell-side-${k}`, FESTIVAL_OUTSIDE_PARTS)));
    const over = partBounds(part("outside-petrol-wash-shell-top", FESTIVAL_OUTSIDE_PARTS));
    expect(piers[1].min.x - piers[0].max.x).toBeGreaterThan(350);
    expect(over.min.y - top).toBeGreaterThan(250);
    expect(over.min.x).toBeCloseTo(piers[0].max.x, 5);
    expect(over.max.x).toBeCloseTo(piers[1].min.x, 5);
    expect(gate.min.x).toBeCloseTo(piers[0].max.x, 5);
    expect(gate.max.y).toBeCloseTo(over.min.y, 5);
    for (const [k, pier] of piers.entries()) {
      const tiles = part(`outside-petrol-wash-tiles-pier-${k + 1}`, FESTIVAL_OUTSIDE_PARTS);
      expect(tiles.material).toBe("washTilesPier");
      expect(partBounds(tiles).max.z).toBeCloseTo(pier.min.z, 5);
      expect(partBounds(tiles).min.x).toBeCloseTo(pier.min.x, 5);
      expect(partBounds(tiles).max.x).toBeCloseTo(pier.max.x, 5);
      expect(partBounds(part(`outside-petrol-wash-plinth-${k + 1}`, FESTIVAL_OUTSIDE_PARTS)).min.z).toBeLessThan(
        partBounds(tiles).min.z,
      );
    }
    expect(part("outside-petrol-wash-tiles-lintel", FESTIVAL_OUTSIDE_PARTS).material).toBe("washTilesLintel");
    // in the bay: the floor with its rails and the gantry's brushes, standing each side and lying over the car
    const inBay = ["floor", "rail-1", "rail-2", "brush-1", "brush-2", "brush-top", "gantry-beam"].map((n) =>
      partBounds(part(`outside-petrol-wash-${n}`, FESTIVAL_OUTSIDE_PARTS)),
    );
    for (const b of inBay) {
      expect(b.min.x).toBeGreaterThanOrEqual(piers[0].max.x);
      expect(b.max.x).toBeLessThanOrEqual(piers[1].min.x);
      expect(b.min.z).toBeGreaterThanOrEqual(wash.min.z);
      expect(b.max.z).toBeLessThanOrEqual(gate.min.z);
      expect(b.max.y).toBeLessThan(over.min.y);
      expect(b.min.y).toBeGreaterThanOrEqual(top - 0.01);
    }
    expect(part("outside-petrol-wash-floor", FESTIVAL_OUTSIDE_PARTS).material).toBe("washFloor");
    // on the piers notes, on the shop's the pay box; a bin and a bucket before them
    const pay = partBounds(part("outside-petrol-wash-pay-box", FESTIVAL_OUTSIDE_PARTS));
    expect(pay.min.x).toBeGreaterThan(piers[0].min.x);
    expect(pay.max.x).toBeLessThan(piers[0].max.x);
    expect(pay.max.z).toBeLessThanOrEqual(wash.min.z);
    const notes = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-petrol-wash-note-")).map(partBounds);
    expect(notes.length).toBeGreaterThanOrEqual(6);
    for (const note of notes) {
      expect(piers.some((pier) => note.min.x > pier.min.x && note.max.x < pier.max.x)).toBe(true);
      expect(note.max.z).toBeLessThanOrEqual(wash.min.z);
      expect(note.max.y).toBeLessThan(over.min.y);
    }
    for (const n of ["bin", "bucket"]) {
      const b = partBounds(part(`outside-petrol-wash-${n}`, FESTIVAL_OUTSIDE_PARTS));
      expect(b.min.y).toBeCloseTo(top, 5);
      expect(b.max.z).toBeLessThan(wash.min.z);
      expect(b.max.x <= piers[0].max.x || b.min.x >= piers[1].min.x).toBe(true);
    }
    // in the corner at the shop's wall (right of the wash, seen from the street): five tyres, one on the other
    const tyres = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-petrol-wash-tyre-"));
    expect(tyres.length).toBe(5);
    for (const [k, tyre] of tyres.map(partBounds).entries()) {
      expect(tyres[k].material).toBe("rubber");
      expect(tyre.max.x).toBeLessThan(wash.min.x);
      expect(wash.min.x - tyre.max.x).toBeLessThan(20);
      expect(tyre.max.z).toBeLessThan(shop.min.z);
      expect(shop.min.z - tyre.max.z).toBeLessThan(20);
      expect(tyre.max.z).toBeGreaterThan(wash.min.z);
      expect(tyre.min.x).toBeGreaterThan(glass.max.x);
      if (k === 0) expect(tyre.min.y).toBeCloseTo(top, 5);
      else expect(tyre.min.y).toBeGreaterThanOrEqual(partBounds(tyres[k - 1]).max.y);
    }
    // before the car wash an entrance: concrete over the verge and the strip, the path on across it
    const inVerge = partBounds(part("outside-petrol-entrance-verge", FESTIVAL_OUTSIDE_PARTS));
    const inStrip = partBounds(part("outside-petrol-entrance-strip", FESTIVAL_OUTSIDE_PARTS));
    expect(inVerge.min.z).toBeCloseTo(street.max.z, 5);
    expect(inVerge.max.z).toBeCloseTo(path.min.z, 5);
    expect(inStrip.min.z).toBeCloseTo(path.max.z, 5);
    expect(inStrip.max.z).toBeCloseTo(court.min.z, 5);
    for (const piece of [inVerge, inStrip]) {
      expect(piece.min.x).toBeCloseTo(wash.min.x, 5);
      expect(piece.max.x).toBeCloseTo(wash.max.x, 5);
      expect(piece.max.y).toBeLessThan(path.max.y);
    }
    expect(path.min.x).toBeLessThan(inVerge.min.x);
    expect(path.max.x).toBeGreaterThan(inVerge.max.x);
    for (const bush of bushes.map(partBounds)) expect(bush.max.x).toBeLessThan(inStrip.min.x);
    // in the strip with the bushes the price sign on its two posts, higher than the canopy
    const pylon = outside("outside-petrol-pylon");
    expect(pylon.min.z).toBeGreaterThan(path.max.z);
    expect(pylon.max.z).toBeLessThan(court.min.z);
    expect(pylon.max.y).toBeGreaterThan(canopy.max.y);
    // on it the price board, across the street: the prices are read driving along the street, either way
    const panel = partBounds(part("outside-petrol-pylon-panel", FESTIVAL_OUTSIDE_PARTS));
    expect(panel.max.z - panel.min.z).toBeGreaterThan(150);
    // taller than wide: the name on top, the prices, the cash machine's strip; between its two posts
    expect(panel.max.y - panel.min.y).toBeGreaterThan(1.5 * (panel.max.z - panel.min.z));
    const posts = [1, 2].map((k) => partBounds(part(`outside-petrol-pylon-post-${k}`, FESTIVAL_OUTSIDE_PARTS)));
    expect(posts[0].max.z).toBeCloseTo(panel.min.z, 5);
    expect(posts[1].min.z).toBeCloseTo(panel.max.z, 5);
    for (const post of posts) {
      expect(post.min.y).toBeCloseTo(top, 5);
      expect(post.max.y).toBeGreaterThanOrEqual(panel.max.y);
    }
    expect(panel.max.z - panel.min.z).toBeGreaterThan(5 * (panel.max.x - panel.min.x));
    expect(panel.min.z).toBeGreaterThan(path.max.z);
    expect(panel.max.z).toBeLessThan(court.min.z);
    expect(panel.min.y - top).toBeGreaterThan(250);
    const prices = [1, 2].map((k) => part(`outside-petrol-pylon-prices-${k}`, FESTIVAL_OUTSIDE_PARTS));
    for (const face of prices) {
      const b = partBounds(face);
      expect(face.material).toBe("signFuelPrices");
      expect(b.min.z).toBeGreaterThan(panel.min.z);
      expect(b.max.z).toBeLessThan(panel.max.z);
      expect(b.min.y).toBeGreaterThan(panel.min.y);
      expect(b.max.y).toBeLessThan(panel.max.y);
    }
    expect(partBounds(prices[0]).max.x).toBeCloseTo(panel.min.x, 5);
    expect(partBounds(prices[1]).min.x).toBeCloseTo(panel.max.x, 5);
  });
});

describe("bank across the street from the fire station", () => {
  it("has its car park at the pavement beyond the stream, the white building beside it, further from the stream", () => {
    const grass = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS));
    const ground = grass.max.y;
    const pavement = partBounds(part("outside-pavement-1", FESTIVAL_OUTSIDE_PARTS));
    const deck = partBounds(part("outside-bridge-deck", FESTIVAL_OUTSIDE_PARTS));
    const fire = outside("outside-fire-station-");
    const all = outside("outside-bank-");
    const lot = partBounds(part("outside-bank-lot", FESTIVAL_OUTSIDE_PARTS));
    const body = partBounds(part("outside-bank-body", FESTIVAL_OUTSIDE_PARTS));
    // on the tent's side of the street, across it from the fire station, beyond the bridge like it
    expect(all.max.z).toBeCloseTo(pavement.min.z, 5);
    expect(pavement.min.z - lot.max.z).toBeLessThan(200);
    expect(fire.min.z).toBeGreaterThan(pavement.max.z);
    expect(all.max.x).toBeLessThan(deck.min.x);
    expect(Math.min(all.max.x, fire.max.x) - Math.max(all.min.x, fire.min.x)).toBeGreaterThan(1000);
    expect(all.min.x).toBeGreaterThan(grass.min.x);
    // clear of the stream's trench and its trees
    const { at } = FESTIVAL_RIVER;
    const turn = at.turn ?? 0;
    const placed = (x: number, z: number): { x: number; z: number } => ({
      x: at.x + x * Math.cos(turn) + z * Math.sin(turn),
      z: at.z - x * Math.sin(turn) + z * Math.cos(turn),
    });
    for (const p of FESTIVAL_RIVER.parts.filter((q) => /^outside-river-(bank|tree)-left/.test(q.name))) {
      const b = partBounds(p);
      const corners = [b.min.x, b.max.x].flatMap((x) => [b.min.z, b.max.z].map((z) => placed(x, z)));
      for (const corner of corners.filter((c) => c.z > all.min.z - 100 && c.z < all.max.z + 100)) {
        expect(corner.x, p.name).toBeGreaterThan(all.max.x);
      }
    }
    // the car park: tarmac, reaching back from the street, a row of bays along each side: the cars stand
    // across (their lines run across it), the lane between the rows from the street back
    expect(part("outside-bank-lot", FESTIVAL_OUTSIDE_PARTS).material).toBe("asphalt");
    expect(lot.max.z - lot.min.z).toBeGreaterThan(900);
    const rows = [1, 2].map((row) => {
      const lines = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith(`outside-bank-lot-line-${row}-`));
      expect(lines.length).toBeGreaterThanOrEqual(5);
      for (const line of lines.map(partBounds)) {
        expect(line.max.x - line.min.x).toBeGreaterThan(10 * (line.max.z - line.min.z));
        expect(line.min.y).toBeCloseTo(lot.max.y, 5);
      }
      return modelBounds(lines);
    });
    for (const row of rows) {
      expect(row.min.z).toBeCloseTo(lot.min.z, 5);
      expect(row.max.z).toBeCloseTo(lot.max.z, 5);
    }
    expect(rows[0].min.x).toBeCloseTo(lot.min.x, 5);
    expect(rows[1].max.x).toBeCloseTo(lot.max.x, 5);
    expect(rows[1].min.x - rows[0].max.x).toBeGreaterThan(500);
    // its entrance: tarmac over the green verge in the lane's width, up to the pavement (which runs on across it)
    const entrance = partBounds(part("outside-bank-entrance", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-bank-entrance", FESTIVAL_OUTSIDE_PARTS).material).toBe("asphalt");
    expect(entrance.min.z).toBeCloseTo(lot.max.z, 5);
    expect(entrance.max.z).toBeCloseTo(pavement.min.z, 5);
    expect(entrance.max.z - entrance.min.z).toBeGreaterThan(50);
    expect(entrance.min.x).toBeCloseTo(rows[0].max.x, 5);
    expect(entrance.max.x).toBeCloseTo(rows[1].min.x, 5);
    expect(pavement.min.x).toBeLessThan(entrance.min.x);
    expect(pavement.max.x).toBeGreaterThan(entrance.max.x);
    // beside it, further from the stream, the building: white, two floors, flat-roofed, an attic set back on
    // its roof; its front towards the street, well further back than the car park's
    expect(part("outside-bank-body", FESTIVAL_OUTSIDE_PARTS).material).toBe("sumupWhite");
    expect(all.max.x).toBeCloseTo(lot.max.x, 5);
    expect(body.max.x).toBeLessThan(lot.min.x);
    expect(lot.min.x - body.max.x).toBeLessThan(300);
    expect(body.max.z).toBeLessThan(lot.max.z - 700);
    expect(body.max.z).toBeGreaterThan(lot.min.z);
    expect(body.min.y).toBeCloseTo(ground, 5);
    expect(body.max.y - ground).toBeGreaterThan(500);
    const roof = partBounds(part("outside-bank-roof", FESTIVAL_OUTSIDE_PARTS));
    const attic = partBounds(part("outside-bank-attic", FESTIVAL_OUTSIDE_PARTS));
    expect(roof.min.y).toBeCloseTo(body.max.y, 5);
    expect(roof.max.z).toBeGreaterThan(body.max.z);
    expect(attic.min.y).toBeCloseTo(roof.max.y, 5);
    expect(attic.max.z).toBeLessThan(body.max.z - 100);
    expect(attic.min.z).toBeGreaterThan(body.min.z);
    expect(attic.max.x - attic.min.x).toBeLessThan(body.max.x - body.min.x);
    // towards the car park: the glass door, windows each side, the balcony along the upper floor
    const door = partBounds(part("outside-bank-door", FESTIVAL_OUTSIDE_PARTS));
    expect(door.min.z).toBeCloseTo(body.max.z, 5);
    // before the building its paved forecourt up to the pavement; steps lead up to the terrace at the door
    const court = partBounds(part("outside-bank-forecourt", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-bank-forecourt", FESTIVAL_OUTSIDE_PARTS).material).toBe("paving");
    expect(court.min.z).toBeCloseTo(body.max.z, 5);
    expect(court.max.z).toBeCloseTo(pavement.min.z, 5);
    expect(court.min.x).toBeCloseTo(body.min.x, 5);
    expect(court.max.x).toBeCloseTo(body.max.x, 5);
    const terrace = partBounds(part("outside-bank-terrace", FESTIVAL_OUTSIDE_PARTS));
    expect(terrace.max.y).toBeCloseTo(door.min.y, 5);
    expect(terrace.max.y - ground).toBeGreaterThan(40);
    expect(terrace.min.z).toBeCloseTo(body.max.z, 5);
    expect(terrace.min.x).toBeLessThan(door.min.x);
    expect(terrace.max.x).toBeGreaterThan(door.max.x);
    const steps = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-bank-step-")).map(partBounds);
    expect(steps.length).toBeGreaterThanOrEqual(3);
    let above = terrace;
    for (const step of steps) {
      expect(step.max.y).toBeLessThan(above.max.y);
      expect(above.max.y - step.max.y).toBeLessThan(20);
      expect(step.max.y).toBeGreaterThan(ground);
      expect(step.max.z).toBeGreaterThan(above.max.z + 25);
      expect(step.min.x).toBeLessThan(above.min.x);
      expect(step.max.x).toBeGreaterThan(above.max.x);
      above = step;
    }
    // before the steps a tree in a small round bed of soil, before that a small concrete wall, a small hedge
    // at its front
    const planter = partBounds(part("outside-bank-tree-wall", FESTIVAL_OUTSIDE_PARTS));
    const bed = partBounds(part("outside-bank-tree-bed", FESTIVAL_OUTSIDE_PARTS));
    const trunk = partBounds(part("outside-bank-tree-trunk", FESTIVAL_OUTSIDE_PARTS));
    const crown = partBounds(part("outside-bank-tree-crown", FESTIVAL_OUTSIDE_PARTS));
    const small = partBounds(part("outside-bank-tree-wall-hedge", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-bank-tree-wall", FESTIVAL_OUTSIDE_PARTS).material).toBe("concrete");
    expect(bed.min.z).toBeGreaterThan(above.max.z);
    expect(bed.max.z).toBeLessThan(planter.min.z);
    expect(bed.max.y).toBeGreaterThan(court.max.y);
    expect(bed.max.y - court.max.y).toBeLessThan(5);
    expect(bed.max.x - bed.min.x).toBeLessThan(150);
    expect(planter.max.z - planter.min.z).toBeLessThan(60);
    expect(planter.max.z).toBeLessThan(pavement.min.z - 200);
    expect(trunk.min.x).toBeGreaterThan(bed.min.x);
    expect(trunk.max.x).toBeLessThan(bed.max.x);
    expect(trunk.min.z).toBeGreaterThan(bed.min.z);
    expect(trunk.max.z).toBeLessThan(bed.max.z);
    expect(trunk.min.x).toBeGreaterThan(planter.min.x);
    expect(trunk.max.x).toBeLessThan(planter.max.x);
    expect(trunk.max.y).toBeGreaterThan(planter.max.y + 100);
    expect(crown.min.y).toBeCloseTo(trunk.max.y, 5);
    expect(crown.max.z).toBeLessThan(pavement.min.z);
    expect(small.min.z).toBeCloseTo(planter.max.z, 5);
    expect(small.max.y).toBeLessThan(planter.max.y);
    // left of the steps low hedges on concrete walls; right of them a wall, bushes and a flag (seen from the
    // street, towards -z, +x is on the right)
    const hedges = FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-bank-hedge-\d+$/.test(p.name));
    expect(hedges.length).toBe(2);
    for (const [k, hedge] of hedges.entries()) {
      const b = partBounds(hedge);
      const under = partBounds(part(`outside-bank-hedge-wall-${k + 1}`, FESTIVAL_OUTSIDE_PARTS));
      expect(hedge.material).toBe("hedge");
      expect(b.min.y).toBeCloseTo(under.max.y, 5);
      expect(under.min.y).toBeCloseTo(ground, 5);
      expect(b.max.y - ground).toBeLessThan(120);
      expect(b.max.x).toBeLessThan(planter.min.x);
      expect(b.max.x < above.min.x || b.min.z > above.max.z).toBe(true);
      expect(b.min.x).toBeGreaterThanOrEqual(court.min.x);
      expect(b.min.z).toBeGreaterThan(body.max.z);
    }
    const right = ["outside-bank-wall", "outside-bank-bush-1", "outside-bank-bush-2", "outside-bank-flag-pole"];
    for (const b of right.map((n) => partBounds(part(n, FESTIVAL_OUTSIDE_PARTS)))) {
      expect(b.min.x).toBeGreaterThan(above.max.x);
      expect(b.max.x).toBeLessThanOrEqual(court.max.x);
      expect(b.min.z).toBeGreaterThan(body.max.z);
      expect(b.min.y).toBeCloseTo(ground, 5);
    }
    const pole = partBounds(part("outside-bank-flag-pole", FESTIVAL_OUTSIDE_PARTS));
    const flag = partBounds(part("outside-bank-flag", FESTIVAL_OUTSIDE_PARTS));
    expect(pole.max.y - ground).toBeGreaterThan(500);
    expect(flag.max.y).toBeCloseTo(pole.max.y, 5);
    expect(flag.max.x).toBeCloseTo(pole.min.x, 5);
    // solar panels stand along the roof's front edge
    const solar = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-bank-solar-")).map(partBounds);
    expect(solar.length).toBeGreaterThanOrEqual(3);
    for (const panel of solar) {
      expect(panel.min.y).toBeCloseTo(roof.max.y, 5);
      expect(panel.max.z).toBeLessThanOrEqual(roof.max.z);
      expect(panel.min.z).toBeGreaterThan(body.max.z);
      expect(panel.min.x).toBeGreaterThan(roof.min.x);
    }
    const balcony = partBounds(part("outside-bank-balcony", FESTIVAL_OUTSIDE_PARTS));
    const parapet = partBounds(part("outside-bank-balcony-parapet", FESTIVAL_OUTSIDE_PARTS));
    expect(balcony.min.y).toBeGreaterThan(door.max.y);
    expect(balcony.max.z - body.max.z).toBeGreaterThan(100);
    expect(balcony.max.z).toBeLessThan(pavement.min.z);
    expect(parapet.min.y).toBeCloseTo(balcony.max.y, 5);
    expect(parapet.max.z).toBeCloseTo(balcony.max.z, 5);
    const windows = FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-bank-window-\d+$/.test(p.name));
    expect(windows.length).toBe(4);
    for (const [k, window] of windows.map(partBounds).entries()) {
      expect(window.max.y).toBeLessThan(balcony.min.y);
      expect(window.min.x >= door.max.x || window.max.x <= door.min.x).toBe(true);
      expect(window.min.x).toBeGreaterThan(body.min.x);
      expect(window.max.x).toBeLessThan(body.max.x);
      const upper = partBounds(part(`outside-bank-window-upper-${k + 1}`, FESTIVAL_OUTSIDE_PARTS));
      expect(upper.min.y).toBeCloseTo(balcony.max.y, 5);
      expect(upper.max.y).toBeLessThan(body.max.y);
      expect((upper.min.x + upper.max.x) / 2).toBeCloseTo((window.min.x + window.max.x) / 2, 5);
    }
  });
});

describe("tree at the way in to the car park", () => {
  it("stands on the green strip before the tent's kitchen end, at its corner by the street beside the tent", () => {
    const trunk = partBounds(part("outside-entry-tree-trunk", FESTIVAL_OUTSIDE_PARTS));
    const crown = partBounds(part("outside-entry-tree-crown", FESTIVAL_OUTSIDE_PARTS));
    const gravel = partBounds(part("outside-gravel-end-2", FESTIVAL_OUTSIDE_PARTS));
    const exit = partBounds(part("outside-driveway-exit", FESTIVAL_OUTSIDE_PARTS));
    const walk = FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-pavement-\d+$/.test(p.name)).map(partBounds);
    const ground = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS)).max.y;
    // on the grass between the tent's gravel and the pavement, near the tent's corner, off the way in
    expect(trunk.min.y).toBeCloseTo(ground, 5);
    expect(trunk.min.z).toBeGreaterThan(gravel.max.z);
    expect(trunk.max.z).toBeLessThan(Math.min(...walk.map((b) => b.min.z)));
    expect(trunk.max.x).toBeLessThan(exit.min.x);
    expect(exit.min.x - trunk.max.x).toBeLessThan(300);
    // its crown over head height, clear of the tent's end
    expect(crown.min.y).toBeCloseTo(trunk.max.y, 5);
    expect(crown.min.y - ground).toBeGreaterThan(220);
    expect(crown.min.z).toBeGreaterThan(gravel.min.z);
    // on the same grass: by the tree, right at the tent's corner, a yellow charger on its post; about at the
    // middle of the tent's width a grey network cabinet and, a little apart, the bigger transformer house
    const charger = partBounds(part("outside-entry-charger", FESTIVAL_OUTSIDE_PARTS));
    const post = partBounds(part("outside-entry-charger-post", FESTIVAL_OUTSIDE_PARTS));
    const cabinet = partBounds(part("outside-entry-cabinet", FESTIVAL_OUTSIDE_PARTS));
    const house = partBounds(part("outside-entry-transformer", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-entry-charger", FESTIVAL_OUTSIDE_PARTS).material).toBe("pennantYellow");
    expect(post.min.y).toBeCloseTo(ground, 5);
    expect(charger.min.y).toBeCloseTo(post.max.y, 5);
    expect(charger.max.y - ground).toBeLessThan(170);
    expect(charger.min.x).toBeGreaterThan(trunk.max.x);
    expect(charger.max.x).toBeLessThan(exit.min.x);
    expect(cabinet.max.x).toBeLessThan(trunk.min.x);
    expect(charger.min.z - gravel.max.z).toBeLessThan(60);
    expect(cabinet.min.x - house.max.x).toBeGreaterThan(50);
    expect(cabinet.min.x - house.max.x).toBeLessThan(200);
    const tentMiddle = (gravel.min.x + gravel.max.x) / 2;
    expect(house.max.x).toBeLessThan(tentMiddle);
    expect(cabinet.min.x).toBeGreaterThan(tentMiddle);
    expect(Math.abs((house.min.x + cabinet.max.x) / 2 - tentMiddle)).toBeLessThan(150);
    expect(house.max.y).toBeGreaterThan(cabinet.max.y + 40);
    expect(house.max.z - house.min.z).toBeGreaterThan(cabinet.max.z - cabinet.min.z);
    for (const b of [post, charger, cabinet, house]) {
      expect(b.min.z).toBeGreaterThan(gravel.max.z);
      expect(b.max.z).toBeLessThan(Math.min(...walk.map((w) => w.min.z)));
    }
    expect(house.min.y).toBeCloseTo(ground, 5);
    // (the refrigerated trailer stands further along the strip, at the tent's other corner)
    const cool = partBounds(part("outside-cool-trailer-body", FESTIVAL_OUTSIDE_PARTS));
    expect(cool.max.x).toBeLessThan(house.min.x);
  });
});

describe("toilet trailer behind the tent", () => {
  it("stands beyond the stage's end wall at its left, in line with the left wall, two open doors with steps on its inner side", () => {
    const wall = partBounds(part("outside-gravel-side-1", FESTIVAL_OUTSIDE_PARTS)).max.x;
    const end = partBounds(part("outside-gravel-end-1", FESTIVAL_OUTSIDE_PARTS));
    const ground = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS)).max.y;
    const body = partBounds(part("outside-toilet-trailer-body", FESTIVAL_OUTSIDE_PARTS));
    // behind the tent, clear of its gravel, its outer side in line with the tent's left wall, on along the tent
    expect(body.max.z).toBeLessThan(end.min.z);
    expect(end.min.z - body.max.z).toBeLessThan(300);
    expect(body.min.x).toBeCloseTo(wall, 5);
    expect(body.max.z - body.min.z).toBeGreaterThan(2 * (body.max.x - body.min.x));
    expect(body.min.y - ground).toBeGreaterThan(40);
    const wheels = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-toilet-trailer-wheel-"));
    expect(wheels).toHaveLength(4);
    for (const wheel of wheels.map(partBounds)) expect(wheel.min.y).toBeCloseTo(ground, 5);
    // two doorways in its side towards the tent's middle (away from the left wall's line), the leaf of each open beside it, steps from the ground up to the sill
    for (const i of [1, 2]) {
      const door = partBounds(part(`outside-toilet-trailer-door-${i}`, FESTIVAL_OUTSIDE_PARTS));
      const leaf = partBounds(part(`outside-toilet-trailer-door-${i}-leaf`, FESTIVAL_OUTSIDE_PARTS));
      expect(door.min.x).toBeCloseTo(body.max.x, 5);
      expect(door.min.y).toBeCloseTo(body.min.y, 5);
      expect(door.max.y - door.min.y).toBeGreaterThan(180);
      expect(leaf.min.z).toBeCloseTo(door.max.z, 5);
      expect(leaf.max.z).toBeLessThan(body.max.z);
      const treads = FESTIVAL_OUTSIDE_PARTS.filter((p) =>
        p.name.startsWith(`outside-toilet-trailer-door-${i}-step-`),
      ).map(partBounds);
      expect(treads.length).toBeGreaterThanOrEqual(3);
      treads.forEach((tread, k) => {
        expect(tread.min.x).toBeGreaterThanOrEqual(body.max.x);
        expect(tread.min.z).toBeGreaterThanOrEqual(door.min.z - 1);
        expect(tread.max.y).toBeLessThan(body.min.y);
        if (k > 0) {
          expect(tread.max.y).toBeGreaterThan(treads[k - 1].max.y);
          expect(tread.max.x).toBeLessThan(treads[k - 1].max.x);
        }
      });
      const rail = partBounds(part(`outside-toilet-trailer-door-${i}-rail`, FESTIVAL_OUTSIDE_PARTS));
      expect(rail.max.y - body.min.y).toBeGreaterThan(80);
    }
    const doors = [1, 2].map((i) => partBounds(part(`outside-toilet-trailer-door-${i}-leaf`, FESTIVAL_OUTSIDE_PARTS)));
    expect(doors[1].min.z).toBeGreaterThan(doors[0].max.z);
    // red and white stripes up that side's corners, a window in each end
    const stripes = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-toilet-trailer-stripe-"));
    expect(new Set(stripes.map((p) => p.material))).toEqual(new Set(["tagRed", "sumupWhite"]));
    expect(modelBounds(stripes).max.y).toBeCloseTo(body.min.y + (partBounds(stripes[0]).max.y - body.min.y) * 10, 5);
    for (const e of [1, 2]) {
      expect(part(`outside-toilet-trailer-window-${e}`, FESTIVAL_OUTSIDE_PARTS).material).toBe("tentWindow");
    }
  });
});

describe("way to the toilet trailer", () => {
  it("is gravel like the strip round the tent, behind the tent to the trailer's doors, as wide as the trailer is long", () => {
    const path = partBounds(part("outside-toilet-path", FESTIVAL_OUTSIDE_PARTS));
    const body = partBounds(part("outside-toilet-trailer-body", FESTIVAL_OUTSIDE_PARTS));
    const strip = partBounds(part("outside-gravel-end-1", FESTIVAL_OUTSIDE_PARTS));
    const drive = partBounds(part("outside-driveway", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-toilet-path", FESTIVAL_OUTSIDE_PARTS).material).toBe("gravel");
    // from the trailer's doors along the tent's end wall to the street beside the tent (towards the car park)
    expect(path.min.x).toBeCloseTo(body.max.x, 5);
    // (the street begins in line with the outer edge of the gravel strip at the tent's side: no step there)
    expect(path.max.x).toBeCloseTo(drive.min.x, 5);
    expect(drive.min.x).toBeCloseTo(partBounds(part("outside-gravel-side-2", FESTIVAL_OUTSIDE_PARTS)).max.x, 5);
    // from the gravel at the wall to the trailer's far end
    expect(path.max.z).toBeCloseTo(strip.min.z, 5);
    expect(path.min.z).toBeCloseTo(body.min.z, 5);
    expect(path.min.y).toBeCloseTo(strip.min.y, 5);
    expect(path.max.y).toBeCloseTo(strip.max.y, 5);
    expect(FESTIVAL_OUTSIDE_PARTS.some((p) => /^outside-toilet-path-/.test(p.name))).toBe(false);
    for (const door of FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-toilet-trailer-door-\d+$/.test(p.name))) {
      expect(partBounds(door).min.z).toBeGreaterThan(path.min.z);
      expect(partBounds(door).max.z).toBeLessThan(path.max.z);
    }
  });
});

describe("refrigerated trailer before the tent", () => {
  it("stands on the green strip before the kitchen end, right at the tent, its coupling at the pavement", () => {
    const wall = partBounds(part("outside-gravel-side-1", FESTIVAL_OUTSIDE_PARTS)).max.x;
    const gravel = partBounds(part("outside-gravel-end-2", FESTIVAL_OUTSIDE_PARTS));
    const walk = Math.min(
      ...FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-pavement-\d+$/.test(p.name)).map((p) => partBounds(p).min.z),
    );
    const ground = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS)).max.y;
    const toilets = partBounds(part("outside-toilet-trailer-body", FESTIVAL_OUTSIDE_PARTS));
    const body = partBounds(part("outside-cool-trailer-body", FESTIVAL_OUTSIDE_PARTS));
    // a small white box in line with the left wall, at the tent's other end from the toilet trailer: right
    // before the tent's gravel, towards the street
    expect(part("outside-cool-trailer-body", FESTIVAL_OUTSIDE_PARTS).material).toBe("sumupWhite");
    expect(body.min.x).toBeCloseTo(wall, 5);
    expect(body.min.z).toBeGreaterThanOrEqual(gravel.max.z);
    expect(body.min.z - gravel.max.z).toBeLessThan(30);
    expect(body.min.z).toBeGreaterThan(toilets.max.z + 3000);
    expect(body.max.z - body.min.z).toBeLessThan(toilets.max.z - toilets.min.z);
    expect(body.max.x - body.min.x).toBeLessThan(toilets.max.x - toilets.min.x);
    // on one axle: a wheel each side of the box; the drawbar towards the street, its coupling ending at the
    // pavement's edge, a jockey wheel under it
    for (const which of ["left", "right"]) {
      const wheel = partBounds(part(`outside-cool-trailer-wheel-${which}`, FESTIVAL_OUTSIDE_PARTS));
      expect(wheel.min.y).toBeCloseTo(ground, 5);
      expect(centre(wheel).z).toBeCloseTo(centre(body).z, 5);
      const bar = partBounds(part(`outside-cool-trailer-drawbar-${which}`, FESTIVAL_OUTSIDE_PARTS));
      expect(bar.min.z).toBeLessThanOrEqual(body.max.z + 5);
      expect(bar.max.y).toBeLessThanOrEqual(body.min.y + 1);
    }
    const coupling = partBounds(part("outside-cool-trailer-coupling", FESTIVAL_OUTSIDE_PARTS));
    expect(coupling.max.z).toBeCloseTo(walk, 5);
    expect(coupling.min.z).toBeGreaterThan(body.max.z + 50);
    const jockey = partBounds(part("outside-cool-trailer-jockey-wheel", FESTIVAL_OUTSIDE_PARTS));
    expect(jockey.min.y).toBeCloseTo(ground, 5);
    expect(jockey.max.z).toBeLessThan(coupling.min.z);
    expect(jockey.min.z).toBeGreaterThan(body.max.z);
    // the cooling unit on its front end, towards the street
    const unit = partBounds(part("outside-cool-trailer-unit", FESTIVAL_OUTSIDE_PARTS));
    expect(unit.min.z).toBeCloseTo(body.max.z, 5);
    expect(unit.max.y).toBeLessThan(body.max.y);
    expect(unit.min.y).toBeGreaterThan(centre(body).y);
  });
});

describe("sunken football pitch beyond the toilet trailer", () => {
  it("lies along the stream, lower than the meadow behind the tent, slopes down to it, one goal on its goal line", () => {
    const { parts, at } = FESTIVAL_PITCH;
    const turn = at.turn ?? 0;
    // turned like the stream, not like the tent
    expect(turn).toBeCloseTo(FESTIVAL_RIVER.at.turn ?? 0, 5);
    expect(Math.abs(turn)).toBeGreaterThan(0.1);
    const placed = (x: number, z: number): { x: number; z: number } => ({
      x: at.x + x * Math.cos(turn) + z * Math.sin(turn),
      z: at.z - x * Math.sin(turn) + z * Math.cos(turn),
    });
    const grass = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS));
    const ground = grass.max.y;
    const toilets = outside("outside-toilet-trailer-");
    const hedge = partBounds(part("outside-round-hedge", FESTIVAL_OUTSIDE_PARTS));
    const driveway = partBounds(part("outside-driveway", FESTIVAL_OUTSIDE_PARTS));
    const floor = partBounds(part("outside-pitch-floor", parts));
    const near = partBounds(part("outside-pitch-slope-near", parts));
    const sides = ["left", "right"].map((which) => partBounds(part(`outside-pitch-slope-${which}`, parts)));
    // grass, well below the meadow
    expect(part("outside-pitch-floor", parts).material).toBe("grass");
    expect(ground - floor.max.y).toBeGreaterThan(80);
    // its upper edge towards the tent: beyond the toilet trailer and a stretch of meadow, clear of the round
    // bench's hedge, of the stream and of the street beside the tent
    const edge = [near.min.x, near.max.x].map((x) => placed(x, near.max.z));
    for (const corner of edge) {
      expect(corner.x).toBeLessThan(driveway.min.x);
      expect(corner.x).toBeGreaterThan(grass.min.x);
      expect(corner.x < hedge.min.x || corner.x > hedge.max.x || corner.z < hedge.min.z).toBe(true);
    }
    // (the edge runs aslant: where it passes behind the toilet trailer)
    const share = ((toilets.min.x + toilets.max.x) / 2 - edge[0].x) / (edge[1].x - edge[0].x);
    expect(share).toBeGreaterThan(0);
    expect(share).toBeLessThan(1);
    expect(toilets.min.z - (edge[0].z + share * (edge[1].z - edge[0].z))).toBeGreaterThan(200);
    // wide: from near the stream's bank on across, and wholly beyond the round bench with its hedge
    expect(near.min.x).toBeGreaterThan(500);
    expect(near.min.x).toBeLessThan(1000);
    expect(near.max.x - near.min.x).toBeGreaterThan(3500);
    const hedgeShare = ((hedge.min.x + hedge.max.x) / 2 - edge[0].x) / (edge[1].x - edge[0].x);
    expect(hedgeShare).toBeGreaterThan(0);
    expect(hedge.min.z - (edge[0].z + hedgeShare * (edge[1].z - edge[0].z))).toBeGreaterThan(100);
    // it runs on to the ground's far end, cut off aslant there
    const outline = part("outside-pitch-floor", parts);
    const ends = (outline.kind === "flat" ? outline.outline : []).map((p) => placed(p.x, p.z).z);
    expect(ends.filter((z) => Math.abs(z - grass.min.z) < 0.01)).toHaveLength(2);
    expect(Math.min(...ends)).toBeGreaterThan(grass.min.z - 0.01);
    // the slopes: from the meadow's level down to the pitch, round three sides
    expect(near.max.y).toBeCloseTo(ground, 5);
    expect(near.min.z).toBeLessThanOrEqual(floor.max.z);
    expect(near.min.x).toBeCloseTo(sides[0].min.x, 5);
    expect(near.max.x).toBeCloseTo(sides[1].max.x, 5);
    for (const side of sides) {
      expect(side.max.y).toBeCloseTo(ground, 5);
      expect(side.min.y).toBeCloseTo(floor.max.y, 5);
      // (the slab of the slope towards the tent reaches a little under the meadow's edge)
      expect(near.max.z - side.max.z).toBeGreaterThanOrEqual(0);
      expect(near.max.z - side.max.z).toBeLessThan(40);
    }
    expect(sides[0].max.x).toBeCloseTo(floor.min.x, 5);
    expect(sides[1].min.x).toBeCloseTo(floor.max.x, 5);
    // white lines on the pitch: the goal line across, the goal area before it
    const line = partBounds(part("outside-pitch-line-goal", parts));
    expect(line.min.y).toBeCloseTo(floor.max.y, 5);
    expect(line.max.z).toBeLessThan(floor.max.z);
    const front = partBounds(part("outside-pitch-line-box-front", parts));
    expect(front.max.z).toBeLessThan(line.min.z - 400);
    expect(placed(front.min.x, front.min.z).z).toBeGreaterThan(grass.min.z);
    expect(placed(front.max.x, front.min.z).z).toBeGreaterThan(grass.min.z);
    // one goal on the line: 7.32 m wide, 2.44 m high, its back to the tent
    const posts = [1, 2].map((k) => partBounds(part(`outside-pitch-goal-post-${k}`, parts)));
    const bar = partBounds(part("outside-pitch-goal-crossbar", parts));
    expect(centre(posts[1]).x - centre(posts[0]).x).toBeCloseTo(732, 0);
    expect(centre(bar).y - floor.max.y).toBeCloseTo(244, 0);
    for (const post of posts) {
      expect(centre(post).z).toBeCloseTo(centre(line).z, 5);
      expect(post.min.x).toBeGreaterThan(floor.min.x);
      expect(post.max.x).toBeLessThan(floor.max.x);
    }
    const back = partBounds(part("outside-pitch-goal-ground-bar", parts));
    expect(back.min.z).toBeGreaterThan(line.max.z);
    expect(back.max.z).toBeLessThan(floor.max.z);
    expect(back.min.y).toBeCloseTo(floor.max.y, 5);
  });
});

describe("beer trailer behind the site trailer", () => {
  it("stands outside the left wall at the tap counter, close to it, its hoses in under the wall", () => {
    // (the tent's left wall: where the gravel strip outside it begins)
    const wall = partBounds(part("outside-gravel-side-1", FESTIVAL_OUTSIDE_PARTS)).max.x;
    const ground = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS)).max.y;
    const site = outside("outside-site-trailer-");
    const body = partBounds(part("outside-beer-trailer-body", FESTIVAL_OUTSIDE_PARTS));
    const counter = partBounds(part("bar-tap-counter", FESTIVAL_PARTS));
    // a white box bigger than the site trailer, outside the wall and nearer to it, along it, behind the site
    // trailer, at the taps
    expect(part("outside-beer-trailer-body", FESTIVAL_OUTSIDE_PARTS).material).toBe("sumupWhite");
    expect(body.max.x).toBeLessThan(wall - 50);
    expect(body.max.x).toBeGreaterThan(site.max.x);
    expect(body.max.z).toBeLessThan(site.min.z);
    expect(body.max.z - body.min.z).toBeGreaterThan(2 * (body.max.x - body.min.x));
    expect(body.max.y).toBeGreaterThan(site.max.y);
    expect(body.min.z).toBeLessThan(counter.min.z);
    expect(body.max.z).toBeGreaterThan(counter.max.z);
    // on four wheels, an axle near each end
    const wheels = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-beer-trailer-wheel-"));
    expect(wheels).toHaveLength(4);
    for (const wheel of wheels.map(partBounds)) {
      expect(wheel.min.y).toBeCloseTo(ground, 5);
      expect(wheel.max.y).toBeLessThanOrEqual(body.min.y);
      expect(wheel.min.z).toBeGreaterThan(body.min.z);
      expect(wheel.max.z).toBeLessThan(body.max.z);
    }
    // the drawbar with its eye at the front end: towards the round bench with the hedge, away from the site trailer
    const hedge = partBounds(part("outside-round-hedge", FESTIVAL_OUTSIDE_PARTS));
    const eye = partBounds(part("outside-beer-trailer-drawbar-eye", FESTIVAL_OUTSIDE_PARTS));
    expect(eye.max.z).toBeLessThan(body.min.z - 100);
    expect(centre(hedge).z).toBeLessThan(eye.min.z);
    for (const which of ["left", "right"]) {
      const bar = partBounds(part(`outside-beer-trailer-drawbar-${which}`, FESTIVAL_OUTSIDE_PARTS));
      expect(bar.min.z).toBeLessThan(eye.max.z + 5);
      expect(bar.max.z).toBeGreaterThan(body.min.z);
      expect(bar.max.y).toBeLessThan(body.min.y);
    }
    // a thick hose for each tap out of the trailer's side to the tent's wall; none inside the tent
    const taps = FESTIVAL_PARTS.filter((p) => /^bar-tap-\d+-post$/.test(p.name));
    const hoses = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-beer-trailer-hose-"));
    expect(hoses).toHaveLength(taps.length);
    for (const hose of hoses) {
      const b = partBounds(hose);
      expect(hose.kind === "tube" ? hose.radius : 0).toBeGreaterThanOrEqual(2.5);
      expect(b.min.x).toBeLessThanOrEqual(body.max.x);
      expect(b.max.x).toBeLessThan(wall + 10);
      expect(b.max.x).toBeGreaterThan(wall - 10);
      expect(b.min.z).toBeGreaterThan(counter.min.z);
      expect(b.max.z).toBeLessThan(counter.max.z);
    }
    expect(FESTIVAL_PARTS.some((p) => /beer-(line|hose)/.test(p.name))).toBe(false);
  });
});

describe("senior citizens' home on the higher ground", () => {
  it("stands on the embankment's top at the map's far end, meadow before it, balconies towards the tent", () => {
    const HOME = FESTIVAL_HOME.parts;
    const { at } = FESTIVAL_HOME;
    const turn = at.turn ?? 0;
    // (where a box of the home's own frame lies on the ground: the box round its turned corners)
    const placed = (b: Bounds): Bounds => {
      const corners = [b.min.x, b.max.x].flatMap((x) =>
        [b.min.z, b.max.z].map((z) => ({
          x: at.x + x * Math.cos(turn) + z * Math.sin(turn),
          z: at.z - x * Math.sin(turn) + z * Math.cos(turn),
        })),
      );
      return {
        min: { x: Math.min(...corners.map((c) => c.x)), y: b.min.y, z: Math.min(...corners.map((c) => c.z)) },
        max: { x: Math.max(...corners.map((c) => c.x)), y: b.max.y, z: Math.max(...corners.map((c) => c.z)) },
      };
    };
    const tent = modelBounds(FESTIVAL_FRAME_PARTS);
    const grass = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS));
    const hill = partBounds(part("outside-embankment", FESTIVAL_OUTSIDE_PARTS));
    const street = partBounds(part("outside-street", FESTIVAL_OUTSIDE_PARTS));
    const park = partBounds(part("outside-car-park", FESTIVAL_OUTSIDE_PARTS));
    const own = modelBounds(HOME.filter((p) => p.name.startsWith("outside-senior-home-")));
    const all = placed(own);
    // not in line with the tent: a little aslant, the other way than the stream
    expect(turn * (FESTIVAL_RIVER.at.turn ?? 0)).toBeLessThan(0);
    expect(Math.abs(turn)).toBeGreaterThan(0.05);
    expect(Math.abs(turn)).toBeLessThan(Math.abs(FESTIVAL_RIVER.at.turn ?? 0));
    expect(FESTIVAL_OUTSIDE_PARTS.some((p) => p.name.startsWith("outside-senior-home-"))).toBe(false);
    // before its front a road along it, on the higher ground, clear of the balconies and of the slope
    const road = partBounds(part("outside-home-road", HOME));
    expect(part("outside-home-road", HOME).material).toBe("asphalt");
    expect(road.max.x).toBeLessThan(own.min.x - 50);
    expect(road.max.x - road.min.x).toBeGreaterThan(300);
    expect(road.min.z).toBeLessThan(own.min.z);
    expect(road.max.z).toBeGreaterThan(own.max.z);
    expect(road.min.y).toBeCloseTo(hill.max.y, 5);
    expect(road.max.y - road.min.y).toBeLessThan(2);
    const slope = hill.max.y - grass.max.y;
    expect(placed(road).min.x).toBeGreaterThan(hill.min.x + 2 * slope);
    const body = partBounds(part("outside-senior-home-body", HOME));
    expect(part("outside-senior-home-body", HOME).material).toBe("sumupWhite");
    // on the higher ground beyond the car park, well off its slope, within the ground there is
    expect(body.min.y).toBeCloseTo(hill.max.y, 5);
    expect(hill.max.y).toBeGreaterThan(grass.max.y + 50);
    expect(all.min.x).toBeGreaterThan(park.max.x + 500);
    expect(all.max.x).toBeLessThan(hill.max.x);
    // at the map's far end, beyond the stage: far from the street, meadow between them
    expect(all.min.z).toBeGreaterThan(grass.min.z);
    expect(all.min.z - grass.min.z).toBeLessThan(600);
    expect(street.min.z - all.max.z).toBeGreaterThan(3000);
    expect((all.min.z + all.max.z) / 2).toBeLessThan(tent.min.z);
    // long along the tent, a ground floor and three more, the top one shorter at the street's end
    expect(body.max.z - body.min.z).toBeGreaterThan(2 * (body.max.x - body.min.x));
    const upper = partBounds(part("outside-senior-home-body-top", HOME));
    expect(upper.min.y).toBeCloseTo(body.max.y, 5);
    expect(upper.max.y - body.min.y).toBeGreaterThan(1100);
    expect(upper.min.z).toBeCloseTo(body.min.z, 5);
    expect(body.max.z - upper.max.z).toBeGreaterThan(300);
    // towards the tent the grey ground floor with its glass entrance
    const ground = partBounds(part("outside-senior-home-ground", HOME));
    const entrance = partBounds(part("outside-senior-home-entrance", HOME));
    expect(ground.max.x).toBeCloseTo(body.min.x, 5);
    expect(entrance.min.y).toBeCloseTo(body.min.y, 5);
    expect(entrance.max.x).toBeCloseTo(ground.min.x, 5);
    for (const p of HOME.filter((q) => q.name.startsWith("outside-senior-home-ground-window-"))) {
      expect(overlap(partBounds(p), entrance)).toBe(false);
    }
    // and a balcony along each upper floor: its slab, the grey parapet with yellow panels, fins, glass doors
    const panelPlaces: string[] = [];
    for (const k of [1, 2, 3]) {
      const slab = partBounds(part(`outside-senior-home-balcony-${k}`, HOME));
      const parapet = partBounds(part(`outside-senior-home-balcony-${k}-parapet`, HOME));
      const storey = k < 3 ? body : upper;
      expect(slab.max.x).toBeCloseTo(body.min.x, 5);
      expect(body.min.x - slab.min.x).toBeGreaterThan(100);
      expect(slab.max.y - body.min.y).toBeCloseTo(k * 300, 5);
      expect(slab.min.z).toBeCloseTo(storey.min.z, 5);
      expect(slab.max.z).toBeCloseTo(storey.max.z, 5);
      expect(parapet.min.y).toBeCloseTo(slab.max.y, 5);
      expect(parapet.min.x).toBeCloseTo(slab.min.x, 5);
      expect(parapet.max.y - parapet.min.y).toBeGreaterThan(90);
      const yellow = HOME.filter((p) => p.name.startsWith(`outside-senior-home-balcony-${k}-panel-`));
      expect(yellow.length).toBeGreaterThanOrEqual(2);
      for (const panel of yellow) {
        const b = partBounds(panel);
        expect(panel.material).toBe("pennantYellow");
        expect(b.max.x).toBeCloseTo(parapet.min.x, 5);
        expect(b.min.y).toBeCloseTo(parapet.min.y, 5);
        expect(b.max.y).toBeCloseTo(parapet.max.y, 5);
        expect(b.min.z).toBeGreaterThanOrEqual(parapet.min.z - 0.01);
        expect(b.max.z).toBeLessThanOrEqual(parapet.max.z + 0.01);
      }
      panelPlaces.push(yellow.map((p) => Math.round(partBounds(p).min.z)).join(","));
      const doors = HOME.filter((p) => p.name.startsWith(`outside-senior-home-balcony-${k}-door-`));
      const fins = HOME.filter((p) => p.name.startsWith(`outside-senior-home-balcony-${k}-fin-`));
      expect(doors.length).toBeGreaterThanOrEqual(4);
      expect(fins.length).toBe(doors.length + 1);
      for (const glass of doors.map(partBounds)) {
        expect(glass.max.x).toBeCloseTo(body.min.x, 5);
        expect(glass.min.y).toBeCloseTo(slab.max.y, 5);
        for (const wall of fins.map(partBounds)) expect(overlap(glass, wall)).toBe(false);
      }
    }
    // (the panels sit differently on each floor)
    expect(new Set(panelPlaces).size).toBe(3);
  });
});

describe("festival scene", () => {
  it("has unique part names", () => {
    const names = FESTIVAL_PARTS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("puts a wooden chair at the second register too, nobody on it", () => {
    const mine = partBounds(part("chair-seat"));
    const other = partBounds(part("second-chair-seat"));
    expect(part("second-chair-seat").material).toBe("beechWood");
    // like mine, behind the second register
    expect(other.min.z).toBeCloseTo(mine.min.z, 5);
    expect(other.min.y).toBeCloseTo(mine.min.y, 5);
    const second = copies("register").find((b) => b.min.x > box.max.x && b.min.z > -100);
    if (!second) throw new Error("no second register");
    expect((other.min.x + other.max.x) / 2).toBeGreaterThan(second.min.x);
    expect((other.min.x + other.max.x) / 2).toBeLessThan(second.max.x);
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("second-chair-")).length).toBe(
      FESTIVAL_PARTS.filter((p) => p.name.startsWith("chair-")).length,
    );
  });

  it("stands the box on a beer table on the wooden floor, its top at the box's floor (the tent drawn lower by the floor)", () => {
    const top = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-top-")));
    expect(FESTIVAL_BOX_RISE).toBeGreaterThan(0);
    expect(top.max.y).toBeCloseTo(FESTIVAL_BOX_RISE, 5);
    expect(top.min.x).toBeLessThan(box.min.x);
    expect(top.max.x).toBeGreaterThan(box.max.x);
    expect(top.min.z).toBeLessThan(-20);
    expect(top.max.z).toBeGreaterThan(20);
    expect(FESTIVAL_FLOOR).toBeCloseTo(-76, 5);
    const feet = FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-leg") && p.name.endsWith("-foot"));
    expect(feet.length).toBe(2);
    for (const foot of feet) expect(partBounds(foot).min.y).toBeCloseTo(WOODEN_FLOOR, 1);
  });

  it("builds the beer table sets like the drawing: table 180 × 60 cm, 76 cm high, its top one board; benches 180 × 25 cm, 46 cm high; on folding frames with braces", () => {
    const set = repeat("beer-set").parts;
    const inSet = (name: string): BoxPart => {
      const found = set.find((p) => p.name === name);
      if (!found) throw new Error(`missing ${name}`);
      return found;
    };
    // one board from end to end: tables joined end to end meet where one ends and the next begins
    const tops = set.filter((p) => p.name.startsWith("beer-set-table-top-"));
    expect(tops.length).toBe(1);
    const top = modelBounds(tops);
    expect(top.max.x - top.min.x).toBeCloseTo(180, 0);
    expect(top.max.z - top.min.z).toBeCloseTo(60, 0);
    expect(top.max.y - FESTIVAL_FLOOR).toBeCloseTo(76, 1);
    for (const side of ["back", "front"]) {
      const seat = partBounds(inSet(`beer-set-bench-${side}-top`));
      expect(seat.max.x - seat.min.x).toBeCloseTo(180, 0);
      expect(seat.max.z - seat.min.z).toBeCloseTo(25, 0);
      expect(seat.max.y - FESTIVAL_FLOOR).toBeCloseTo(46, 1);
      // beside the table, not under it
      expect(
        Math.min(
          Math.abs(seat.min.z - (top.min.z + top.max.z) / 2),
          Math.abs(seat.max.z - (top.min.z + top.max.z) / 2),
        ),
      ).toBeGreaterThan(30);
    }
    // each table (the box's too) and bench on two folding frames of square steel: two legs and a
    // foot along the floor (square corners, as in the drawing), two rails under the top and two
    // diagonals crossing between them
    for (const prefix of ["table", "beer-set-table", "beer-set-bench-back", "beer-set-bench-front"]) {
      const all = prefix === "table" ? FESTIVAL_PARTS : set;
      const frames = all.filter((p) => p.name.startsWith(`${prefix}-leg-`));
      expect(frames.length).toBe(6);
      for (const f of frames) expect(f.kind).toBeUndefined();
      const feet = frames.filter((f) => f.name.endsWith("-foot"));
      expect(feet.length).toBe(2);
      // (the box's table on the wooden floor, the hall's sets on the gravel)
      for (const f of feet)
        expect(partBounds(f).min.y).toBeCloseTo(prefix === "table" ? WOODEN_FLOOR : FESTIVAL_FLOOR, 1);
      const braces = all.filter((p) => p.name.startsWith(`${prefix}-brace-`));
      expect(braces.length).toBe(8);
      expect(braces.filter((p) => "tilt" in p && p.tilt !== undefined && p.tilt !== 0).length).toBe(4);
    }
  });

  it("puts a chair in front of the box, its seat at sitting height", () => {
    const seat = partBounds(part("chair-seat"));
    expect(seat.min.z).toBeGreaterThan(box.max.z);
    expect(seat.max.y - FESTIVAL_FLOOR).toBeGreaterThan(40);
    expect(seat.max.y - FESTIVAL_FLOOR).toBeLessThan(50);
  });

  it("seats a person on the chair facing the box, one hand on the monitor's screen, the other on the table", () => {
    const seat = partBounds(part("chair-seat"));
    const head = partBounds(part("person-head"));
    expect(head.min.y).toBeGreaterThan(box.max.y - 15);
    expect((head.min.z + head.max.z) / 2).toBeGreaterThan(box.max.z);
    expect((head.min.z + head.max.z) / 2).toBeLessThan(seat.max.z);
    // the right hand in front of the screen, within its width, its index finger touching it
    const screen = BOX_PARTS.find((p) => p.name === "screen");
    if (!screen || (screen.kind !== undefined && screen.kind !== "cuboid")) throw new Error("no screen");
    const tilt = screen.tilt ?? 0;
    const normal = { y: -Math.sin(tilt), z: Math.cos(tilt) };
    // (the person on the wooden floor with the table: the box is drawn that much higher than the tent)
    const offScreen = (p: { y: number; z: number }): number =>
      (p.y - FESTIVAL_BOX_RISE - screen.position.y) * normal.y + (p.z - screen.position.z) * normal.z;
    const hand = centre(partBounds(part("person-hand-right")));
    expect(offScreen(hand)).toBeGreaterThan(0);
    expect(offScreen(hand)).toBeLessThan(8);
    expect(Math.abs(hand.x - screen.position.x)).toBeLessThan(screen.size.w / 2);
    const finger = part("person-finger-right-index");
    if (finger.kind !== "tube") throw new Error("the index finger is no tube");
    const tip = finger.points[finger.points.length - 1];
    expect(offScreen(tip)).toBeGreaterThan(0);
    expect(offScreen(tip)).toBeLessThan(2);
    // the left hand resting flat on the table, beside the box, its fingers too
    const left = partBounds(part("person-hand-left"));
    expect(left.min.y - FESTIVAL_BOX_RISE).toBeGreaterThan(-0.5);
    expect(left.min.y - FESTIVAL_BOX_RISE).toBeLessThan(1);
    expect(left.max.x).toBeLessThan(box.min.x + 25);
    const fingers = FESTIVAL_PARTS.filter((p) => p.name.startsWith("person-finger-left-"));
    expect(fingers.length).toBe(5);
    for (const f of fingers) expect(partBounds(f).min.y - FESTIVAL_BOX_RISE).toBeGreaterThan(-0.001);
    // clear of the SumUp beside the box, also of its device taken out and laid before the cradle (on the counter)
    const laid = terminalPose(1).middle;
    const terminal = part("sumup-device", BOX_PARTS);
    if (terminal.kind !== "roundedPlate") throw new Error("the device is no rounded plate");
    const rest = {
      min: { x: laid.x - terminal.size.w / 2, z: laid.z - terminal.size.h / 2 },
      max: { x: laid.x + terminal.size.w / 2, z: laid.z + terminal.size.h / 2 },
    };
    for (const p of [part("person-hand-left"), ...fingers]) {
      const b = partBounds(p);
      expect(b.max.x < rest.min.x || b.min.x > rest.max.x || b.max.z < rest.min.z || b.min.z > rest.max.z).toBe(true);
    }
    const counter = partBounds(part("counter-tarp-top"));
    expect(rest.min.x).toBeGreaterThan(counter.min.x);
    expect(rest.max.z).toBeLessThan(counter.max.z);
    const sumup = modelBounds(BOX_PARTS.filter((p) => p.name.startsWith("sumup-") && !p.name.includes("cable")));
    // (its coiled cable lies behind the cradle, well behind the hand, on the counter)
    const coil = modelBounds(BOX_PARTS.filter((p) => p.name.startsWith("sumup-cable")));
    for (const p of [part("person-hand-left"), ...fingers]) {
      const b = partBounds(p);
      expect(b.max.x < sumup.min.x || b.min.x > sumup.max.x || b.min.z > sumup.max.z).toBe(true);
      expect(b.max.x < coil.min.x || b.min.z > coil.max.z + 1).toBe(true);
    }
    expect(coil.min.x).toBeGreaterThan(partBounds(part("table-top-board")).min.x);
    expect(coil.min.z).toBeGreaterThan(counter.min.z);
  });

  it("stands the kitchen printer on the chicken's counter in the tent, its front towards those serving", () => {
    const moved = (b: Bounds): Bounds => ({
      min: {
        x: b.min.x + FESTIVAL_KITCHEN_PRINTER.x,
        y: b.min.y + FESTIVAL_KITCHEN_PRINTER.y + FESTIVAL_BOX_RISE,
        z: b.min.z + FESTIVAL_KITCHEN_PRINTER.z,
      },
      max: {
        x: b.max.x + FESTIVAL_KITCHEN_PRINTER.x,
        y: b.max.y + FESTIVAL_KITCHEN_PRINTER.y + FESTIVAL_BOX_RISE,
        z: b.max.z + FESTIVAL_KITCHEN_PRINTER.z,
      },
    });
    const box = moved(modelBounds(KITCHEN_PRINTER_PARTS.filter((p) => p.printer !== "open")));
    // with its lid taken off and laid beside it
    const lid = moved(modelBounds(KITCHEN_PRINTER_PARTS.filter((p) => p.movesWithKitchenLid)));
    const laid = kitchenLidPose(1);
    const room = { ...box, max: { ...box.max, x: lid.max.x + laid.x } };
    // on the chicken's tarp: standing on it, all of it (and the lid laid aside) over it
    const tarp = partBounds(part("counter-tarp-chicken-top"));
    expect(box.min.y).toBeCloseTo(tarp.max.y, 5);
    expect(room.min.x).toBeGreaterThan(tarp.min.x);
    expect(room.max.x).toBeLessThan(tarp.max.x);
    expect(room.min.z).toBeGreaterThan(tarp.min.z);
    expect(room.max.z).toBeLessThan(tarp.max.z);
    // far from the cash box, on the counter's other end
    expect(box.min.x).toBeGreaterThan(modelBounds(BOX_PARTS).max.x + 200);
    // nothing else of the tent stands where it does (the plates of chicken are on the table beside it)
    const clash = FESTIVAL_PARTS.filter((p) => {
      const b = partBounds(p);
      return (
        p.name !== "counter-tarp-chicken-top" &&
        b.max.x > room.min.x &&
        b.min.x < room.max.x &&
        b.max.z > room.min.z &&
        b.min.z < room.max.z &&
        b.max.y > room.min.y + 0.01 &&
        b.min.y < room.max.y
      );
    });
    expect(clash.map((p) => p.name)).toEqual([]);
    // its front (where the receipts come out) towards those serving, behind the counter like the cashier
    const printer = moved(
      modelBounds(KITCHEN_PRINTER_PARTS.filter((p) => p.name.startsWith("kitchen-printer-") && p.printer !== "open")),
    );
    expect(printer.max.z).toBeGreaterThan((box.min.z + box.max.z) / 2 + 10);
    const cashier = partBounds(part("person-hand-left"));
    expect(Math.sign(cashier.min.z)).toBe(1);
    // exactly in the middle of the chicken's two tables together (over their joint), across and from back to front
    const tables = FESTIVAL_PARTS.filter((p) => /^counter-\d+-top-board$/.test(p.name))
      .map((p) => partBounds(p))
      .sort((a, b) => b.max.x - a.max.x)
      .slice(0, 2);
    expect((box.min.x + box.max.x) / 2).toBeCloseTo((tables[0].min.x + tables[1].max.x) / 2, 5);
    expect(tables[0].min.x - tables[1].max.x).toBeLessThan(1);
    expect((box.min.z + box.max.z) / 2).toBeCloseTo((tables[0].min.z + tables[0].max.z) / 2, 5);
  });

  it("draws the person in detail: a face on the front of the head, hair, ears, collar, belt, sleeves", () => {
    const head = partBounds(part("person-head"));
    const middle = centre(head);
    for (const name of ["eye", "pupil", "brow"]) {
      for (const side of ["left", "right"]) {
        const p = centre(partBounds(part(`person-${name}-${side}`)));
        // in front of the head's middle (the person faces the box, -z), above the nose
        expect(p.z).toBeLessThan(middle.z - 7);
        expect(p.y).toBeGreaterThan(middle.y);
        expect(Math.sign(p.x)).toBe(side === "left" ? -1 : 1);
      }
    }
    // the pupils in front of the eyes, the brows above them
    expect(partBounds(part("person-pupil-left")).min.z).toBeLessThan(partBounds(part("person-eye-left")).min.z);
    expect(centre(partBounds(part("person-brow-left"))).y).toBeGreaterThan(
      centre(partBounds(part("person-eye-left"))).y,
    );
    const nose = partBounds(part("person-nose"));
    expect(nose.min.z).toBeLessThan(head.min.z);
    const mouth = centre(partBounds(part("person-mouth")));
    expect(mouth.y).toBeLessThan(centre(nose).y);
    expect(mouth.z).toBeLessThan(middle.z - 7);
    for (const side of ["left", "right"]) {
      const ear = centre(partBounds(part(`person-ear-${side}`)));
      expect(Math.abs(ear.x)).toBeGreaterThan(head.max.x - 2);
    }
    // hair on top and at the back, leaving the forehead free
    const hair = partBounds(part("person-hair"));
    expect(hair.max.y).toBeGreaterThan(head.max.y);
    expect(hair.min.y).toBeGreaterThan(centre(partBounds(part("person-brow-left"))).y);
    expect(centre(partBounds(part("person-hair-back"))).z).toBeGreaterThan(middle.z);
    for (const name of ["person-belt", "person-buckle"]) expect(part(name)).toBeDefined();
  });

  it("dresses the person at my register like the staff: a white T-shirt and black trousers", () => {
    const helper = repeat("helper", FESTIVAL_PEOPLE_REPEATS).parts;
    expect(part("person-shirt").material).toBe("sumupWhite");
    expect(part("person-trousers").material).toBe("black");
    expect(helper.find((p) => p.name === "helper-torso")?.material).toBe(part("person-shirt").material);
    expect(helper.find((p) => p.name === "helper-pelvis")?.material).toBe(part("person-trousers").material);
  });

  it("models the body as smooth surfaces, the limbs flowing into each other without seams", () => {
    // skin (neck, arms, hands), shirt (torso, shoulders, sleeves, collar), trousers (hips, legs)
    for (const name of ["person-skin", "person-shirt", "person-trousers"]) {
      const p = part(name);
      if (p.kind !== "smooth") throw new Error(`${name} is not smooth`);
      expect(p.blend).toBeGreaterThan(1);
      expect(p.shapes.length).toBeGreaterThanOrEqual(3);
    }
    // no separate tubes or blocks for the limbs any more
    const limbs = FESTIVAL_PARTS.filter((p) =>
      /^person-(arm|leg|sleeve|torso|hips|shoulder|elbow|neck|collar)/.test(p.name),
    );
    expect(limbs).toEqual([]);
    // the bare arms reach out of the shirt to the table, the trousers' legs down into the shoes
    const shirt = partBounds(part("person-shirt"));
    const skin = partBounds(part("person-skin"));
    expect(skin.min.x).toBeLessThan(shirt.min.x);
    const trousers = partBounds(part("person-trousers"));
    expect(trousers.min.y).toBeLessThan(partBounds(part("person-shoe-left")).max.y);
  });

  it("starts the tent's view from the counter's end, high in the middle, looking down the hall to the stage", () => {
    const { from, at } = FESTIVAL_START_VIEW;
    const floor = partBounds(part("tent-floor"));
    const middle = (floor.min.x + floor.max.x) / 2;
    // inside the tent, where the camera may be
    expect(holdCameraInTent(from)).toEqual(from);
    // in the middle across, by the counter's end, well above the people
    expect(Math.abs(from.x - middle)).toBeLessThan(1);
    expect(floor.max.z - from.z).toBeLessThan(300);
    expect(from.y - FESTIVAL_FLOOR).toBeGreaterThan(300);
    // looking straight down the hall, at its middle (not at the box)
    expect(Math.abs(at.x - middle)).toBeLessThan(1);
    expect(Math.abs(at.z - (floor.min.z + floor.max.z) / 2)).toBeLessThan(200);
    expect(at.y).toBeLessThan(from.y);
    // the stage in the picture (within the view's half height)
    const stage = partBounds(part("stage-deck"));
    const way = { x: at.x - from.x, y: at.y - from.y, z: at.z - from.z };
    const toStage = {
      x: (stage.min.x + stage.max.x) / 2 - from.x,
      y: stage.max.y - from.y,
      z: (stage.min.z + stage.max.z) / 2 - from.z,
    };
    const length = (v: Vec3): number => Math.hypot(v.x, v.y, v.z);
    const cos = (way.x * toStage.x + way.y * toStage.y + way.z * toStage.z) / (length(way) * length(toStage));
    expect(Math.acos(cos)).toBeLessThan((15 * Math.PI) / 180);
    // within the camera's reach of the view's middle, which lies where it may be moved
    expect(length(way)).toBeLessThan(FESTIVAL_CAMERA_REACH);
    for (const axis of ["x", "y", "z"] as const) {
      expect(at[axis]).toBeGreaterThanOrEqual(FESTIVAL_PAN.min[axis]);
      expect(at[axis]).toBeLessThanOrEqual(FESTIVAL_PAN.max[axis]);
    }
  });

  it("frames the box, the table's middle, the chair and the person, and keeps the camera inside the tent", () => {
    const frame = modelBounds(FESTIVAL_FRAME_PARTS);
    expect(frame.max.z).toBeGreaterThanOrEqual(partBounds(part("chair-seat")).max.z);
    expect(frame.min.y).toBeCloseTo(WOODEN_FLOOR, 0);
    // far enough to look down the hall to the stage
    const floor = partBounds(part("tent-floor"));
    expect(FESTIVAL_CAMERA_REACH).toBeGreaterThan((floor.max.z - floor.min.z) / 3);
    // the camera is held inside the tent: below the roof (lower at the walls), off the walls and the floor
    const roof = (x: number): number => {
      const ridge = group("tent-roof-");
      const mid = (floor.min.x + floor.max.x) / 2;
      const eaves = FESTIVAL_FLOOR + 300;
      return eaves + (ridge.max.y - eaves) * (1 - Math.abs(x - mid) / ((floor.max.x - floor.min.x) / 2));
    };
    for (const p of [
      { x: 0, y: 2000, z: 0 },
      { x: -5000, y: 100, z: 300 },
      { x: 5000, y: -500, z: -9000 },
      { x: floor.min.x + 50, y: 400, z: 9000 },
    ]) {
      const held = holdCameraInTent(p);
      expect(held.x).toBeGreaterThan(floor.min.x);
      expect(held.x).toBeLessThan(floor.max.x);
      expect(held.z).toBeGreaterThan(floor.min.z);
      expect(held.z).toBeLessThan(floor.max.z);
      expect(held.y).toBeGreaterThan(FESTIVAL_FLOOR);
      expect(held.y).toBeLessThan(roof(held.x));
    }
    // and out of the dish trailer in the corner
    const trailer = group("dish-trailer-body-");
    const inside = {
      x: (trailer.min.x + trailer.max.x) / 2,
      y: (trailer.min.y + trailer.max.y) / 2,
      z: (trailer.min.z + trailer.max.z) / 2 - 20,
    };
    const out = holdCameraInTent(inside);
    const clear = out.x > trailer.max.x || out.z < trailer.min.z;
    expect(clear).toBe(true);
    // also just above its roof (the tent's roof leaves no room above it)
    const above = holdCameraInTent({ x: inside.x, y: trailer.max.y + 5, z: inside.z });
    expect(above.x > trailer.max.x || above.z < trailer.min.z).toBe(true);
    // the view's middle may be moved all over the tent: to the stage and the bar
    for (const b of [group("stage-"), group("bar-tap-"), group("dish-trailer-body-")]) {
      expect(FESTIVAL_PAN.min.x).toBeLessThanOrEqual(b.min.x);
      expect(FESTIVAL_PAN.max.x).toBeGreaterThanOrEqual(b.max.x);
      expect(FESTIVAL_PAN.min.z).toBeLessThanOrEqual(b.min.z);
      expect(FESTIVAL_PAN.max.z).toBeGreaterThanOrEqual(b.max.z);
    }
    expect(FESTIVAL_PAN.min.x).toBeGreaterThan(floor.min.x);
    expect(FESTIVAL_PAN.max.z).toBeLessThan(floor.max.z);
    // a point well inside stays where it is
    expect(holdCameraInTent({ x: 100, y: 50, z: -300 })).toEqual({ x: 100, y: 50, z: -300 });
  });

  it("lays the surroundings out like the map: a stream lower than the ground behind the site trailer, aslant to the tent, a street past the kitchen end", () => {
    const tent = partBounds(part("tent-floor"));
    const ground = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS)).max.y;
    const { parts, at } = FESTIVAL_RIVER;
    const turn = at.turn ?? 0;
    // where a point of the stream (across it, along it) lies in the scene
    const placed = (across: number, along: number): { x: number; z: number } => ({
      x: at.x + across * Math.cos(turn) + along * Math.sin(turn),
      z: at.z - across * Math.sin(turn) + along * Math.cos(turn),
    });
    const riverPart = (name: string): BoxPart => part(`outside-river-${name}`, parts);
    // its water well below the ground, between two grass banks sloping down to it
    const water = partBounds(riverPart("water"));
    expect(riverPart("water").material).toBe("water");
    expect(ground - water.max.y).toBeGreaterThan(100);
    expect(water.max.x - water.min.x).toBeGreaterThan(200);
    for (const side of ["left", "right"]) {
      const bank = partBounds(riverPart(`bank-${side}`));
      expect(riverPart(`bank-${side}`).material).toBe("grass");
      expect(bank.max.y).toBeCloseTo(ground, 5);
      expect(bank.min.y).toBeLessThan(water.min.y + 0.01);
      expect(side === "left" ? bank.max.x : bank.min.x).toBeCloseTo(side === "left" ? water.min.x : water.max.x, 5);
    }
    const banks = modelBounds([riverPart("bank-left"), riverPart("bank-right")]);
    // left of the tent, behind the site trailer, all along the tent and on past both its ends; nearer to the
    // tent at the kitchen end than at the stage's
    const trailer = outside("outside-site-trailer-");
    const middleAt = (z: number): number => placed(0, (z - at.z) / Math.cos(turn)).x;
    const half = (banks.max.x - banks.min.x) / 2 / Math.cos(turn);
    expect(banks.max.z - banks.min.z).toBeGreaterThan(tent.max.z - tent.min.z + 2000);
    for (const z of [trailer.min.z, trailer.max.z]) {
      expect(middleAt(z) + half).toBeLessThan(trailer.min.x - 50);
    }
    expect(tent.min.x - middleAt(tent.max.z)).toBeGreaterThan(600);
    expect(tent.min.x - middleAt(tent.max.z)).toBeLessThan(1200);
    expect(tent.min.x - middleAt(tent.min.z)).toBeGreaterThan(2000);
    // it runs right through the ground: on past both its edges, the grass cut out exactly over its trench from
    // one edge to the other (but for a rim that keeps the grass in one piece)
    const grass = part("outside-grass", FESTIVAL_OUTSIDE_PARTS);
    if (grass.kind !== "flat" || grass.holes?.length !== 1) throw new Error("no trench cut out of the grass");
    const meadow = partBounds(grass);
    for (const x of [banks.min.x, banks.max.x]) {
      expect(placed(x, banks.min.z).z).toBeLessThan(meadow.min.z);
      expect(placed(x, banks.max.z).z).toBeGreaterThan(meadow.max.z);
    }
    // (what runs on past the map's rectangle is cut off there when drawn: the rectangle is the grass's)
    expect(FESTIVAL_GROUND.min.x).toBeCloseTo(meadow.min.x, 5);
    expect(FESTIVAL_GROUND.max.x).toBeCloseTo(meadow.max.x, 5);
    expect(FESTIVAL_GROUND.min.z).toBeCloseTo(meadow.min.z, 5);
    expect(FESTIVAL_GROUND.max.z).toBeCloseTo(meadow.max.z, 5);
    const sides = [1, 1, -1, -1];
    const ends = [meadow.max.z, meadow.min.z, meadow.min.z, meadow.max.z];
    grass.holes[0].forEach((p, i) => {
      const z = grass.position.z + p.z;
      expect(Math.abs(z - ends[i])).toBeLessThan(2);
      expect(Math.abs(z - ends[i])).toBeGreaterThan(0);
      expect(grass.position.x + p.x).toBeCloseTo(middleAt(z) + sides[i] * half, 5);
    });
    // trees on both banks, beside the trench
    for (const side of ["left", "right"]) {
      const crowns = parts.filter((p) => new RegExp(`^outside-river-tree-${side}-\\d+-crown$`).test(p.name));
      expect(crowns.length).toBeGreaterThanOrEqual(6);
      for (const crown of crowns) {
        const trunk = partBounds(riverPart(crown.name.replace("outside-river-", "").replace("crown", "trunk")));
        expect(crown.material).toBe("lindenLeaves");
        expect(trunk.min.y).toBeCloseTo(ground, 5);
        expect(partBounds(crown).min.y).toBeCloseTo(trunk.max.y, 5);
        // small ones
        expect(partBounds(crown).max.y - ground).toBeGreaterThan(300);
        expect(partBounds(crown).max.y - ground).toBeLessThan(600);
        expect(side === "left" ? trunk.max.x < banks.min.x : trunk.min.x > banks.max.x).toBe(true);
      }
    }
    // between the stream and the tent by the stage's end (as marked on the map) a bigger tree, beside it the
    // half circle of a bench without a back, behind the bench a hedge
    const big = outside("outside-round-tree-");
    const trunk = partBounds(part("outside-round-tree-trunk", FESTIVAL_OUTSIDE_PARTS));
    const treeAt = { x: (trunk.min.x + trunk.max.x) / 2, z: (trunk.min.z + trunk.max.z) / 2 };
    expect(big.max.y - ground).toBeGreaterThan(800);
    expect(tent.min.x - treeAt.x).toBeGreaterThan(800);
    expect(tent.min.x - treeAt.x).toBeLessThan(1500);
    expect(Math.abs(treeAt.z - tent.min.z)).toBeLessThan(300);
    const seat = part("outside-round-bench-seat", FESTIVAL_OUTSIDE_PARTS);
    const hedge = part("outside-round-hedge", FESTIVAL_OUTSIDE_PARTS);
    const benchBounds = outside("outside-round-bench-");
    const hedgeBounds = partBounds(hedge);
    expect(FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-round-bench-")).length).toBe(2);
    expect(benchBounds.min.y).toBeCloseTo(ground, 5);
    expect(benchBounds.max.y - ground).toBeGreaterThan(40);
    expect(benchBounds.max.y - ground).toBeLessThan(50);
    expect(hedge.material).toBe("hedge");
    expect(hedgeBounds.max.y - ground).toBeGreaterThan(100);
    for (const ring of [seat, hedge]) {
      if (ring.kind !== "flat") throw new Error(`${ring.name} is no half ring`);
      // a half circle in line with the stream, not with the tent: seen along the stream all of it lies up the
      // stream from its middle, as wide across as twice its radius
      const radii = ring.outline.map((p) => Math.hypot(p.x, p.z));
      const along = ring.outline.map((p) => p.x * Math.sin(turn) + p.z * Math.cos(turn));
      const across = ring.outline.map((p) => p.x * Math.cos(turn) - p.z * Math.sin(turn));
      for (const a of along) expect(a).toBeLessThanOrEqual(0.01);
      expect(Math.min(...along)).toBeCloseTo(-Math.max(...radii), 0);
      expect(Math.max(...across) - Math.min(...across)).toBeCloseTo(2 * Math.max(...radii), 0);
      expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(30);
      expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(80);
      // the tree not in its middle but beside it, on its open side, down the stream
      const toTree = { x: treeAt.x - ring.position.x, z: treeAt.z - ring.position.z };
      expect(toTree.x * Math.sin(turn) + toTree.z * Math.cos(turn)).toBeGreaterThan(250);
      expect(toTree.x * Math.sin(turn) + toTree.z * Math.cos(turn)).toBeLessThan(450);
      expect(toTree.x * Math.cos(turn) - toTree.z * Math.sin(turn)).toBeCloseTo(0, 5);
    }
    // the hedge behind the bench, a gap between them; all of it clear of the stream's trench and its trees
    if (seat.kind !== "flat" || hedge.kind !== "flat") throw new Error("no half rings");
    expect(Math.min(...hedge.outline.map((p) => Math.hypot(p.x, p.z)))).toBeGreaterThan(
      Math.max(...seat.outline.map((p) => Math.hypot(p.x, p.z))) + 20,
    );
    expect(hedgeBounds.min.x).toBeGreaterThan(middleAt(treeAt.z) + half + 300);
    expect(big.max.x).toBeLessThan(tent.min.x - 100);
    // the street: tarmac across past the kitchen end, clear of the tent, over the stream, a dashed line in its middle
    const street = partBounds(part("outside-street", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-street", FESTIVAL_OUTSIDE_PARTS).material).toBe("asphalt");
    expect(street.min.z - tent.max.z).toBeGreaterThan(300);
    expect(street.min.z - tent.max.z).toBeLessThan(1000);
    expect(street.max.z - street.min.z).toBeGreaterThan(500);
    expect(street.min.x).toBeLessThan(middleAt(street.min.z) - half);
    expect(street.max.x).toBeGreaterThan(tent.max.x + 2000);
    expect(street.max.y - ground).toBeLessThan(2);
    // the stream runs on beyond the street, which crosses it on a bridge: a concrete deck under the tarmac
    // over the whole trench, a railing with posts along each edge of the street there
    expect(banks.max.z * Math.cos(turn) + at.z).toBeGreaterThan(street.max.z + 500);
    const deck = partBounds(part("outside-bridge-deck", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-bridge-deck", FESTIVAL_OUTSIDE_PARTS).material).toBe("concrete");
    expect(deck.max.y).toBeCloseTo(ground, 5);
    expect(deck.max.y - deck.min.y).toBeGreaterThan(20);
    // (it carries the street's pavements too: one along each side)
    const pavement = partBounds(part("outside-pavement-1", FESTIVAL_OUTSIDE_PARTS));
    const farPavement = partBounds(part("outside-pavement-far", FESTIVAL_OUTSIDE_PARTS));
    expect(deck.min.z).toBeCloseTo(pavement.min.z, 5);
    expect(deck.max.z).toBeCloseTo(farPavement.max.z, 5);
    expect(farPavement.min.z).toBeGreaterThanOrEqual(street.max.z);
    expect(farPavement.min.x).toBeLessThan(deck.min.x);
    expect(farPavement.max.x).toBeGreaterThan(deck.max.x);
    expect(farPavement.max.y).toBeCloseTo(pavement.max.y, 5);
    // no tree stands on the street or its pavement: those that would, stand beside it
    const trunks = parts.filter((p) => /^outside-river-tree-.*-trunk$/.test(p.name)).map((p) => partBounds(p));
    const besideStreet = trunks.map((trunk) => {
      const where = placed((trunk.min.x + trunk.max.x) / 2, (trunk.min.z + trunk.max.z) / 2);
      return Math.max(deck.min.z - where.z, where.z - deck.max.z);
    });
    for (const clear of besideStreet) expect(clear).toBeGreaterThan(100);
    // (one was moved there: it stands right beside the street)
    expect(Math.min(...besideStreet)).toBeLessThan(200);
    for (const k of [1, 2]) {
      const railing = outside(`outside-bridge-railing-${k}-`);
      const z = (railing.min.z + railing.max.z) / 2;
      // at a pavement's outer edge, over the trench there and a little onto both banks
      expect(Math.min(Math.abs(z - pavement.min.z), Math.abs(z - farPavement.max.z))).toBeLessThan(20);
      expect(railing.min.x).toBeLessThan(middleAt(z) - half - 50);
      expect(railing.max.x).toBeGreaterThan(middleAt(z) + half + 50);
      expect(railing.min.x).toBeGreaterThanOrEqual(deck.min.x - 3);
      expect(railing.max.x).toBeLessThanOrEqual(deck.max.x + 3);
      // (both stand on the pavements' paving)
      const stands = pavement.max.y;
      expect(railing.min.y).toBeCloseTo(stands, 5);
      expect(railing.max.y - stands).toBeGreaterThan(90);
      const posts = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith(`outside-bridge-railing-${k}-post-`));
      expect(posts.length).toBeGreaterThanOrEqual(5);
      // blue, as in the photo: a top and a low rail, many thin upright bars between them
      const own = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith(`outside-bridge-railing-${k}-`));
      for (const p of own) expect(p.material).toBe("railingBlue");
      const upper = partBounds(part(`outside-bridge-railing-${k}-top`, FESTIVAL_OUTSIDE_PARTS));
      const lower = partBounds(part(`outside-bridge-railing-${k}-low`, FESTIVAL_OUTSIDE_PARTS));
      expect(lower.max.y - stands).toBeLessThan(25);
      const bars = own.filter((p) => p.name.includes("-bar-")).map(partBounds);
      expect(bars.length).toBeGreaterThan(5 * posts.length);
      for (const b of bars) {
        expect(b.max.x - b.min.x).toBeLessThan(3);
        expect(b.min.y).toBeGreaterThanOrEqual(lower.min.y);
        expect(b.max.y).toBeLessThanOrEqual(upper.max.y);
        expect(b.max.y - b.min.y).toBeGreaterThan(70);
      }
      const places = bars.map((b) => b.min.x).sort((a, b) => a - b);
      for (let i = 1; i < places.length; i++) expect(places[i] - places[i - 1]).toBeLessThan(15);
    }
    expect(outside("outside-bridge-railing-1-").max.z).toBeLessThan(outside("outside-bridge-railing-2-").min.z - 500);
    // along the street's side towards the tent a paved pavement, level with it, a kerb at the street; between it and
    // the tent and its parking a green strip. Both are open only where the street beside the tent runs on out to
    // the street across; the lane by the car park ends at the green strip (the tarmac and the paving end at the
    // kitchen's end there)
    const drive = partBounds(part("outside-driveway", FESTIVAL_OUTSIDE_PARTS));
    const grassAll = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS));
    const firstBays = partBounds(part("outside-bays-1", FESTIVAL_OUTSIDE_PARTS));
    const walks = FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-pavement-\d+$/.test(p.name));
    expect(walks.length).toBe(2);
    for (const walk of walks) {
      const b = partBounds(walk);
      const walkKerb = partBounds(part(walk.name.replace("pavement", "pavement-kerb"), FESTIVAL_OUTSIDE_PARTS));
      expect(walk.material).toBe("paving");
      expect(Math.abs(b.max.y - street.max.y)).toBeLessThan(1);
      expect(b.max.z - b.min.z).toBeGreaterThan(150);
      expect(walkKerb.min.z).toBeCloseTo(b.max.z, 5);
      expect(walkKerb.max.z).toBeCloseTo(street.min.z, 5);
      expect(walkKerb.max.x - walkKerb.min.x).toBeCloseTo(b.max.x - b.min.x, 5);
      expect(b.min.z - tent.max.z).toBeGreaterThan(400);
      expect(b.min.z - tent.max.z).toBeLessThan(500);
    }
    const [walkLeft, walkRight] = walks.map(partBounds);
    const exit = partBounds(part("outside-driveway-exit", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-driveway-exit", FESTIVAL_OUTSIDE_PARTS).material).toBe("asphalt");
    // the one gap: as wide as the street beside the tent, from the tent's wall to the bays
    expect(walkLeft.min.x).toBeCloseTo(grassAll.min.x, 5);
    expect(walkLeft.max.x).toBeCloseTo(tent.max.x, 0);
    expect(walkRight.min.x).toBeCloseTo(firstBays.min.x, 5);
    expect(walkRight.max.x).toBeCloseTo(grassAll.max.x, 5);
    expect(exit.min.x).toBeCloseTo(walkLeft.max.x, 5);
    expect(exit.max.x).toBeCloseTo(walkRight.min.x, 5);
    expect(exit.min.z).toBeCloseTo(tent.max.z, 5);
    expect(exit.max.z).toBeCloseTo(street.min.z, 5);
    // everything else on the tent's side ends at the kitchen's end: the lane and all the paving (the petrol
    // station's and the fire station's footpath lie across the street, the bank's forecourt beyond the stream)
    expect(drive.max.z).toBeCloseTo(tent.max.z, 5);
    // beyond the stage it ends at the car park's far end: a paved strip across the bays and the lane there,
    // behind it the road across
    expect(drive.min.z).toBeLessThan(tent.min.z - 500);
    const bays = partBounds(part("outside-bays-1", FESTIVAL_OUTSIDE_PARTS));
    const parking = partBounds(part("outside-car-park", FESTIVAL_OUTSIDE_PARTS));
    const strip = partBounds(part("outside-park-end", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-park-end", FESTIVAL_OUTSIDE_PARTS).material).toBe("paving");
    expect(strip.max.z).toBeCloseTo(bays.min.z, 5);
    expect(strip.min.x).toBeCloseTo(bays.min.x, 5);
    expect(strip.max.x).toBeCloseTo(parking.max.x, 5);
    expect(strip.max.z - strip.min.z).toBeGreaterThan(200);
    expect(strip.min.z).toBeGreaterThan(drive.min.z + 400);
    // on the strip at the lane's end a square stone trough with a shrub, at the bays' end a plant bed with rocks
    const trough = partBounds(part("outside-park-end-trough", FESTIVAL_OUTSIDE_PARTS));
    const shrub = partBounds(part("outside-park-end-shrub", FESTIVAL_OUTSIDE_PARTS));
    expect(trough.max.x - trough.min.x).toBeCloseTo(trough.max.z - trough.min.z, 5);
    expect(trough.min.y).toBeCloseTo(strip.max.y, 5);
    expect(trough.min.x).toBeGreaterThan(bays.max.x);
    expect(trough.max.x).toBeLessThan(parking.min.x);
    expect(trough.min.z).toBeGreaterThan(strip.min.z);
    expect(trough.max.z).toBeLessThan(strip.max.z);
    expect(shrub.min.y).toBeCloseTo(trough.max.y, 5);
    const bed = partBounds(part("outside-park-end-bed", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-park-end-bed", FESTIVAL_OUTSIDE_PARTS).material).toBe("grass");
    expect(bed.min.x).toBeCloseTo(bays.min.x, 5);
    expect(bed.max.x).toBeLessThan(bays.max.x);
    expect(bed.min.y).toBeCloseTo(strip.max.y, 5);
    const inBed = FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-park-end-(rock-\d+|tuft)$/.test(p.name));
    expect(inBed.length).toBe(3);
    for (const b of inBed.map(partBounds)) {
      expect(b.min.x).toBeGreaterThan(bed.min.x);
      expect(b.max.x).toBeLessThan(bed.max.x);
      expect(b.min.z).toBeGreaterThan(bed.min.z);
      expect(b.max.z).toBeLessThan(bed.max.z);
      expect(b.min.y).toBeCloseTo(bed.max.y, 5);
    }
    // at the car park's end on the strip: three steel bicycle racks, a terracotta pot, a street lamp
    for (const k of [1, 2, 3]) {
      const rack = outside(`outside-park-end-rack-${k}-`);
      expect(rack.min.y).toBeCloseTo(strip.max.y, 5);
      expect(rack.max.y - rack.min.y).toBeGreaterThan(70);
      expect(rack.max.y - rack.min.y).toBeLessThan(100);
      expect(rack.min.x).toBeGreaterThan(parking.min.x);
      expect(rack.max.x).toBeLessThan(parking.max.x);
      expect(rack.min.z).toBeGreaterThan(strip.min.z);
      expect(rack.max.z).toBeLessThan(strip.max.z);
      expect(rack.max.z - rack.min.z).toBeGreaterThan(5 * (rack.max.x - rack.min.x));
    }
    const pot = partBounds(part("outside-park-end-pot", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-park-end-pot", FESTIVAL_OUTSIDE_PARTS).material).toBe("terracotta");
    expect(pot.min.y).toBeCloseTo(strip.max.y, 5);
    expect(pot.max.x).toBeLessThanOrEqual(strip.max.x);
    expect(pot.min.x).toBeGreaterThan(outside("outside-park-end-rack-3-").max.x);
    expect(pot.min.z).toBeGreaterThan(strip.min.z);
    expect(pot.max.z).toBeLessThan(strip.max.z);
    // (one lamp only, at the strip: none among the bays)
    const poles = FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-lamp-\d+-pole$/.test(p.name)).map(partBounds);
    expect(poles).toHaveLength(1);
    expect(poles[0].max.y - poles[0].min.y).toBeGreaterThan(600);
    expect(partBounds(part("outside-lamp-1-head", FESTIVAL_OUTSIDE_PARTS)).min.y).toBeCloseTo(poles[0].max.y, 5);
    expect(poles[0].max.z).toBeLessThan(bays.min.z);
    // behind the strip the tarmac turns away from the tent: a road on in the lane's line to the ground's far
    // end (not up to the senior citizens' home), gravel bays along it towards the meadow
    const endRoad = partBounds(part("outside-end-road", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-end-road", FESTIVAL_OUTSIDE_PARTS).material).toBe("asphalt");
    expect(endRoad.max.z).toBeCloseTo(drive.min.z, 5);
    expect(endRoad.min.z).toBeLessThan(grassAll.min.z);
    expect(endRoad.min.x).toBeCloseTo(bays.max.x, 5);
    expect(endRoad.max.x - endRoad.min.x).toBeGreaterThan(500);
    // (its edges run on straight from the lane's: no step)
    expect(endRoad.max.x).toBeCloseTo(drive.max.x, 5);
    expect(endRoad.max.x).toBeLessThan(partBounds(part("outside-embankment", FESTIVAL_OUTSIDE_PARTS)).min.x);
    expect(FESTIVAL_OUTSIDE_PARTS.some((p) => p.name.startsWith("outside-cross-road"))).toBe(false);
    const endBays = partBounds(part("outside-end-bays", FESTIVAL_OUTSIDE_PARTS));
    const endKerb = partBounds(part("outside-end-bays-kerb", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-end-bays", FESTIVAL_OUTSIDE_PARTS).material).toBe("gravel");
    expect(endKerb.max.x).toBeCloseTo(endRoad.min.x, 5);
    expect(endBays.max.x).toBeCloseTo(endKerb.min.x, 5);
    expect(endBays.max.x - endBays.min.x).toBeGreaterThan(400);
    expect(endBays.max.z - endBays.min.z).toBeGreaterThan(1000);
    expect(endBays.max.z).toBeLessThan(drive.min.z);
    expect(endBays.min.z).toBeGreaterThan(grassAll.min.z);
    // in the meadow's corner there a wooden wobble bridge: two decks, posts and beams, slats hanging on chains
    // (its parts round its middle, turned about 70 degrees: aslant to the road)
    const PLAY = FESTIVAL_PLAY.parts;
    const play = modelBounds([...PLAY]);
    const spot = FESTIVAL_PLAY.at;
    const reach = Math.hypot(play.max.x, play.max.z);
    expect(Math.abs(spot.turn ?? 0)).toBeGreaterThan(1.1);
    expect(Math.abs(spot.turn ?? 0)).toBeLessThan(1.4);
    expect(spot.x + reach).toBeLessThan(endBays.min.x);
    expect(spot.z + reach).toBeLessThan(drive.min.z);
    expect(drive.min.z - spot.z).toBeLessThan(600);
    expect(spot.x - reach).toBeGreaterThan(drive.min.x);
    expect(FESTIVAL_OUTSIDE_PARTS.some((p) => p.name.startsWith("outside-play-"))).toBe(false);
    const decks = [1, 2].map((k) => partBounds(part(`outside-play-deck-${k}`, PLAY)));
    expect(decks[1].min.x - decks[0].max.x).toBeGreaterThan(250);
    const slats = PLAY.filter((p) => /^outside-play-slat-\d+$/.test(p.name)).map(partBounds);
    expect(slats.length).toBeGreaterThanOrEqual(6);
    for (const [k, slat] of slats.entries()) {
      expect(slat.min.x).toBeGreaterThan(decks[0].max.x);
      expect(slat.max.x).toBeLessThan(decks[1].min.x);
      expect(slat.max.y).toBeLessThanOrEqual(decks[0].max.y);
      expect(slat.min.y).toBeGreaterThan(play.min.y + 10);
      for (const i of [1, 2]) {
        const chain = partBounds(part(`outside-play-chain-${k + 1}-${i}`, PLAY));
        expect(chain.min.y).toBeCloseTo(slat.max.y, 5);
        expect(chain.max.y).toBeCloseTo(partBounds(part(`outside-play-beam-${i}`, PLAY)).min.y, 5);
      }
    }
    expect(play.max.y - play.min.y).toBeGreaterThan(130);
    // brown weathered wood, as in the photo
    for (const p of PLAY.filter((q) => !q.name.includes("-chain-"))) expect(p.material).toBe("playWood");
    for (const p of FESTIVAL_OUTSIDE_PARTS.filter(
      (q) => q.material === "paving" && !/^outside-(pavement|petrol|fire-station|bank)-/.test(q.name),
    )) {
      expect(partBounds(p).max.z, p.name).toBeLessThanOrEqual(tent.max.z + 0.01);
    }
    const dashes = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-street-dash-")).map(partBounds);
    expect(dashes.length).toBeGreaterThan(10);
    for (const dash of dashes) {
      expect((dash.min.z + dash.max.z) / 2).toBeCloseTo((street.min.z + street.max.z) / 2, 5);
      expect(dash.min.y).toBeCloseTo(street.max.y, 5);
    }
  });

  it("shows what is outside through the open entrances: a site trailer on the left, a tarmac driveway, a car park and a carousel on the right", () => {
    const tent = partBounds(part("tent-floor"));
    // the entrances by the counter: the tent's second field
    const field = { near: tent.max.z - 500, far: tent.max.z - 1000 };
    const overField = (b: Bounds): boolean => b.min.z < field.near && b.max.z > field.far;
    // grass all round, below the tent's floor
    const grass = partBounds(part("outside-grass", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-grass", FESTIVAL_OUTSIDE_PARTS).material).toBe("grass");
    expect(grass.max.y).toBeLessThan(tent.max.y);
    expect(grass.min.x).toBeLessThan(tent.min.x - 1000);
    expect(grass.max.x).toBeGreaterThan(tent.max.x + 2000);
    // before the left entrance, outside, a site trailer on wheels (as in the photo): its door, one window, steps
    // up to the door, no stovepipe
    const trailer = outside("outside-site-trailer-");
    expect(trailer.max.x).toBeLessThan(tent.min.x - 100);
    expect(tent.min.x - trailer.max.x).toBeLessThan(500);
    expect(overField(trailer)).toBe(true);
    expect(FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-site-trailer-wheel-")).length).toBe(4);
    for (const name of ["door-slat-", "door-handle", "window-1", "step-1", "step-stringer-", "board-side-"]) {
      expect(
        FESTIVAL_OUTSIDE_PARTS.some((p) => p.name.startsWith(`outside-site-trailer-${name}`)),
        name,
      ).toBe(true);
    }
    expect(trailer.min.y).toBeCloseTo(grass.max.y, 1);
    // dark brown, its door at the end towards the dish trailer
    expect(part("outside-site-trailer-body", FESTIVAL_OUTSIDE_PARTS).material).toBe("wagonBrown");
    const named = (start: string): BoxPart[] =>
      FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith(`outside-site-trailer-${start}`));
    for (const gone of ["window-2", "stovepipe"]) expect(named(gone).length, gone).toBe(0);
    const body = partBounds(part("outside-site-trailer-body", FESTIVAL_OUTSIDE_PARTS));
    // clad with single upright boards on the side towards the tent and on both ends, dark like the body
    const sideBoards = named("board-side-");
    expect(sideBoards.length).toBeGreaterThan(30);
    expect(named("board-end-near-").length).toBeGreaterThan(10);
    expect(named("board-end-far-").length).toBeGreaterThan(10);
    for (const p of [...sideBoards, ...named("board-end-")]) {
      expect(p.material).toBe("wagonBrown");
      expect(p.grain).toBe("y");
    }
    for (const b of sideBoards.map(partBounds)) {
      expect(b.min.x).toBeCloseTo(body.max.x, 1);
      expect(b.max.z - b.min.z).toBeLessThan(15);
    }
    // the door closed, flat on the side towards the tent: lighter upright slats, a handle on it
    const doorSlats = named("door-slat-");
    expect(doorSlats.length).toBeGreaterThanOrEqual(5);
    for (const p of doorSlats) expect(p.material).toBe("tableWood");
    const door = modelBounds(doorSlats);
    expect(door.min.x).toBeCloseTo(body.max.x, 1);
    expect(door.max.x - door.min.x).toBeLessThan(5);
    expect(door.max.y - door.min.y).toBeGreaterThan(170);
    for (const b of sideBoards.map(partBounds)) expect(b.max.z <= door.min.z || b.min.z >= door.max.z).toBe(true);
    const handle = modelBounds(named("door-handle"));
    expect(handle.min.x).toBeGreaterThanOrEqual(door.max.x - 0.01);
    expect(handle.min.z).toBeGreaterThanOrEqual(door.min.z);
    expect(handle.max.z).toBeLessThanOrEqual(door.max.z);
    // the axles far apart: one under the door, the other as far from the trailer's middle
    const wheels = named("wheel-").map(partBounds);
    const axles = [...new Set(wheels.map((b) => Math.round((b.min.z + b.max.z) / 2)))].sort((a, b) => a - b);
    expect(axles.length).toBe(2);
    expect(axles[1]).toBeCloseTo((door.min.z + door.max.z) / 2, 0);
    expect(axles[1] - axles[0]).toBeGreaterThan(350);
    expect((axles[0] + axles[1]) / 2).toBeCloseTo((body.min.z + body.max.z) / 2, 0);
    // wooden steps up to the door: treads rising towards it on two stringers, from the ground to its sill
    const treads = named("step-")
      .filter((p) => /step-\d+$/.test(p.name))
      .map(partBounds);
    expect(treads.length).toBeGreaterThanOrEqual(3);
    for (const [k, b] of treads.entries()) {
      expect(b.min.x).toBeGreaterThanOrEqual(door.max.x - 3.01);
      expect(b.min.z).toBeGreaterThanOrEqual(door.min.z - 0.01);
      expect(b.max.z).toBeLessThanOrEqual(door.max.z + 0.01);
      expect(b.max.y).toBeLessThan(door.min.y);
      if (k === 0) continue;
      expect(b.max.y).toBeGreaterThan(treads[k - 1].max.y + 5);
      expect(b.max.x).toBeLessThan(treads[k - 1].max.x);
    }
    const stringers = named("step-stringer-").map(partBounds);
    expect(stringers.length).toBe(2);
    for (const b of stringers) {
      expect(b.min.y).toBeCloseTo(grass.max.y, 1);
      expect(b.max.y).toBeCloseTo(door.min.y, 1);
    }
    const dishTrailer = group("dish-trailer-");
    expect((door.min.z + door.max.z) / 2).toBeGreaterThan((trailer.min.z + trailer.max.z) / 2);
    expect(dishTrailer.min.z).toBeGreaterThan((trailer.min.z + trailer.max.z) / 2);
    // on the right, straight from the gravel strip at the tent's wall (no grass between), plain tarmac along
    // it: the way into the car park, not a road (no lines on it)
    const drive = partBounds(part("outside-driveway", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-driveway", FESTIVAL_OUTSIDE_PARTS).material).toBe("asphalt");
    expect(drive.min.x).toBeCloseTo(partBounds(part("outside-gravel-side-2", FESTIVAL_OUTSIDE_PARTS)).max.x, 5);
    expect(drive.min.x - tent.max.x).toBeLessThan(60);
    expect(drive.max.z - drive.min.z).toBeGreaterThan(tent.max.z - tent.min.z);
    expect(drive.max.x - drive.min.x).toBeGreaterThan(500);
    expect(FESTIVAL_OUTSIDE_PARTS.some((p) => p.name.startsWith("outside-road"))).toBe(false);
    // beyond it, joined to it, the car park, with its lines, and a carousel on it, in line with the right entrance
    const park = partBounds(part("outside-car-park", FESTIVAL_OUTSIDE_PARTS));
    expect(park.min.x).toBeCloseTo(drive.max.x, 1);
    expect(
      FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-car-park-line-")).length,
    ).toBeGreaterThanOrEqual(6);
    // the street is tarmac, the parking bays are paved, level with it (all as high), laid out as on the map: beside the
    // tent the wide street, then two blocks of bays two cars deep with a way through between them, then a lane,
    // then the car park with its row of bays at the lane; kerbs along the paving
    expect(part("outside-car-park", FESTIVAL_OUTSIDE_PARTS).material).toBe("paving");
    expect(park.max.y).toBeGreaterThan(drive.max.y);
    expect(park.max.y - drive.max.y).toBeLessThan(1);
    expect(park.max.z - park.min.z).toBeGreaterThan(tent.max.z - tent.min.z);
    const blocks = [1, 2].map((k) => partBounds(part(`outside-bays-${k}`, FESTIVAL_OUTSIDE_PARTS)));
    expect(FESTIVAL_OUTSIDE_PARTS.filter((p) => /^outside-bays-\d+$/.test(p.name)).length).toBe(2);
    for (const [i, bays] of blocks.entries()) {
      expect(part(`outside-bays-${i + 1}`, FESTIVAL_OUTSIDE_PARTS).material).toBe("paving");
      expect(bays.max.y).toBeCloseTo(park.max.y, 5);
      // a wide street between the tent and them, a lane between them and the car park
      expect(bays.min.x - tent.max.x).toBeGreaterThan(550);
      expect(park.min.x - bays.max.x).toBeGreaterThan(500);
      // deep enough for two cars one behind the other, a line along the middle between the two
      expect(bays.max.x - bays.min.x).toBeGreaterThan(800);
      expect(bays.max.x - bays.min.x).toBeLessThan(1000);
      const middle = partBounds(part(`outside-bays-${i + 1}-middle`, FESTIVAL_OUTSIDE_PARTS));
      expect((middle.min.x + middle.max.x) / 2).toBeCloseTo((bays.min.x + bays.max.x) / 2, 5);
      expect(middle.max.z - middle.min.z).toBeCloseTo(bays.max.z - bays.min.z, 5);
      const bayLines = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith(`outside-bays-${i + 1}-line-`)).map(
        partBounds,
      );
      expect(bayLines.length).toBeGreaterThanOrEqual(4);
      for (const line of bayLines) {
        expect(line.min.y).toBeCloseTo(bays.max.y, 5);
        expect(line.min.x).toBeGreaterThan(bays.min.x);
        expect(line.max.x).toBeLessThan(bays.max.x);
        expect(line.min.z).toBeGreaterThanOrEqual(bays.min.z - 5);
        expect(line.max.z).toBeLessThanOrEqual(bays.max.z + 5);
      }
    }
    // the long block from the stage's end, the short one by the kitchen's, a way through between them; both
    // right entrances open onto the street before a block
    const [long, short] = blocks;
    expect(long.max.z - long.min.z).toBeGreaterThan(2 * (short.max.z - short.min.z));
    expect(long.min.z).toBeLessThan(tent.min.z + 1);
    expect(short.max.z).toBeCloseTo(tent.max.z, 0);
    expect(short.min.z - long.max.z).toBeGreaterThan(300);
    expect(short.min.z - long.max.z).toBeLessThan(600);
    const kerbs = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-kerb-"));
    expect(kerbs.length).toBe(5);
    for (const kerb of kerbs) {
      expect(kerb.material).toBe("concrete");
      expect(partBounds(kerb).max.y).toBeGreaterThan(park.max.y);
      expect(partBounds(kerb).max.y - park.max.y).toBeLessThan(0.5);
    }
    const carousel = modelBounds(FESTIVAL_CAROUSEL.parts);
    // (the car park is only a narrow row of bays; the carousel stands forward, half on it and half on the lane)
    expect(park.max.x - park.min.x).toBeLessThan(600);
    expect(carousel.min.x).toBeLessThan(park.min.x - 300);
    expect(carousel.max.x).toBeGreaterThan(park.min.x + 300);
    expect(carousel.max.x).toBeLessThan(park.max.x + 50);
    expect(carousel.min.x).toBeGreaterThan(partBounds(part("outside-bays-2", FESTIVAL_OUTSIDE_PARTS)).max.x);
    // behind the row grass again, then an embankment of about 1 m rising at 30 degrees to higher ground
    const bank = part("outside-embankment", FESTIVAL_OUTSIDE_PARTS);
    if (bank.kind !== "section") throw new Error("the embankment is no section");
    const bankBounds = partBounds(bank);
    expect(bank.material).toBe("grass");
    expect(bankBounds.min.x - park.max.x).toBeGreaterThan(100);
    expect(bankBounds.min.x - park.max.x).toBeLessThan(400);
    expect(bankBounds.max.y - bankBounds.min.y).toBeCloseTo(100, 5);
    expect(bankBounds.min.y).toBeLessThan(park.max.y);
    const crest = Math.min(...bank.outline.filter((p) => p.y === bankBounds.max.y).map((p) => p.x));
    expect((Math.atan2(100, crest - bankBounds.min.x) * 180) / Math.PI).toBeCloseTo(30, 5);
    expect(bankBounds.max.x - crest).toBeGreaterThan(1000);
    expect(bankBounds.max.z).toBeCloseTo(tent.max.z, 5);
    expect(bankBounds.min.z).toBeLessThan(tent.min.z - 2000);
    expect(overlap(bankBounds, carousel)).toBe(false);
    expect(carousel.min.y).toBeCloseTo(park.max.y, 1);
    expect(FESTIVAL_CAROUSEL.axis.z).toBeLessThan(field.near);
    expect(FESTIVAL_CAROUSEL.axis.z).toBeGreaterThan(field.far);
    for (const name of ["platform", "roof", "column"]) {
      expect(
        FESTIVAL_CAROUSEL.parts.some((p) => p.name.startsWith(`outside-carousel-${name}`)),
        name,
      ).toBe(true);
    }
    expect(
      FESTIVAL_CAROUSEL.parts.filter((p) => /^outside-carousel-seat-\d+$/.test(p.name)).length,
    ).toBeGreaterThanOrEqual(8);
    // the lines clear of the carousel
    for (const line of FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-car-park-line-"))) {
      expect(overlap(partBounds(line), carousel)).toBe(false);
    }
    // turning slowly
    expect(FESTIVAL_CAROUSEL_SPIN).toBeGreaterThan(0.03);
    expect(FESTIVAL_CAROUSEL_SPIN).toBeLessThan(0.3);
  });

  it("builds the tent like the data sheet: 20 m wide, 40 m long, 3 m sides, the ridge at 6.40 m", () => {
    const floor = partBounds(part("tent-floor"));
    expect(floor.max.x - floor.min.x).toBeCloseTo(2000, 0);
    expect(floor.max.z - floor.min.z).toBeCloseTo(4000, 0);
    const roof = group("tent-roof-");
    expect(roof.max.y - FESTIVAL_FLOOR).toBeGreaterThanOrEqual(640);
    expect(roof.max.y - FESTIVAL_FLOOR).toBeLessThan(650);
    // the side tarps hang from a pipe just under the eaves
    const tarpTop = partBounds(repeat("tent-wall-half").parts.find((p) => p.name === "tent-wall-sheet") ?? part("")).max
      .y;
    expect(tarpTop - FESTIVAL_FLOOR).toBeGreaterThan(280);
    expect(tarpTop - FESTIVAL_FLOOR).toBeLessThan(300);
    // a binder every 5 m: 9 for 40 m, each two posts of the 202 × 122 mm profile and two rafters
    const posts = FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-post-/.test(p.name));
    expect(posts.length).toBe(18);
    const post = partBounds(posts[0]);
    expect(post.max.x - post.min.x).toBeCloseTo(20.2, 1);
    expect(post.max.z - post.min.z).toBeCloseTo(12.2, 1);
    expect(FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-rafter-/.test(p.name)).length).toBe(18);
    const zs = [...new Set(posts.map((p) => Math.round(p.position.z)))].sort((a, b) => a - b);
    for (let i = 1; i < zs.length; i++) expect(zs[i] - zs[i - 1]).toBeCloseTo(500, 0);
    // three gable posts at each end, wind bracing in the end fields, arched windows in the side walls
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("tent-gable-post-")).length).toBe(6);
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("tent-bracing-")).length).toBeGreaterThanOrEqual(4);
    // the end fields' bracing in the side walls too: crossed steel rods from the posts' feet up to the eaves
    const wallBraces = FESTIVAL_PARTS.filter((p) => /^tent-bracing-wall-\w+-\w+-\d$/.test(p.name)).map(partBounds);
    expect(wallBraces.length).toBe(8);
    // every rod (in the walls and under the roof) hooked into an eye bolt at both ends: a ring before the
    // steel (a binder's profile; in the walls at the bottom the foot's upright lug, through a hole in its
    // middle, not the post), its thick thread through it, a big hexagon nut on the back
    const rods = FESTIVAL_PARTS.filter((p) => /^tent-bracing-(wall-)?\w+-\w+-\d$/.test(p.name));
    expect(rods.length).toBe(16);
    const binders = FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-(post|rafter)-/.test(p.name)).map(partBounds);
    const lugs = FESTIVAL_PARTS.filter((p) => /^post-foot-binder-\d+-\w+-lug$/.test(p.name)).map(partBounds);
    for (const rod of rods) {
      if (rod.kind !== "tube") throw new Error(`${rod.name} is no tube`);
      for (const k of [1, 2]) {
        const eye = part(`${rod.name}-eye-${k}`);
        const ring = partBounds(eye);
        const bolt = partBounds(part(`${rod.name}-eye-${k}-bolt`));
        const nut = partBounds(part(`${rod.name}-eye-${k}-nut`));
        const nutPart = part(`${rod.name}-eye-${k}-nut`);
        if (eye.kind !== "tube" || nutPart.kind !== "section") throw new Error("no eye bolt");
        expect(nutPart.outline.length).toBe(6);
        // a small ring, thinner than the rod
        expect(ring.max.z - ring.min.z).toBeGreaterThan(4);
        expect(ring.max.z - ring.min.z).toBeLessThan(8);
        expect(eye.radius).toBeLessThan(rod.radius);
        // the thread through a binder's profile: the ring on its one side, the nut on its other
        const atFoot = rod.name.includes("-wall-") && k === 1;
        const through = (atFoot ? lugs : binders).filter(
          (b) =>
            b.min.x < bolt.min.x &&
            bolt.max.x < b.max.x &&
            b.min.y < bolt.min.y &&
            bolt.max.y < b.max.y &&
            bolt.min.z < b.min.z &&
            b.max.z < bolt.max.z,
        );
        expect(through.length, `${rod.name} ${k}`).toBe(1);
        const [profile] = through;
        if (atFoot) {
          // in the lug's middle
          expect((bolt.min.x + bolt.max.x) / 2).toBeCloseTo((profile.min.x + profile.max.x) / 2, 5);
          expect((bolt.min.y + bolt.max.y) / 2).toBeCloseTo((profile.min.y + profile.max.y) / 2, 5);
        }
        // a thick thread, the nut bigger still
        expect(bolt.max.y - bolt.min.y).toBeGreaterThan(rod.radius * 2);
        expect(nut.max.x - nut.min.x).toBeGreaterThan(bolt.max.x - bolt.min.x + 1);
        const ringBefore = ring.min.z > profile.max.z;
        expect(ringBefore || ring.max.z < profile.min.z).toBe(true);
        if (ringBefore) expect(nut.max.z).toBeCloseTo(profile.min.z, 5);
        else expect(nut.min.z).toBeCloseTo(profile.max.z, 5);
        // the rod's hook in the ring: its end there bent back, through the ring
        const end = k === 1 ? rod.points.slice(0, 4) : rod.points.slice(-4);
        expect(end.some((q) => q.z > ring.min.z && q.z < ring.max.z)).toBe(true);
        const tip = k === 1 ? rod.points[0] : rod.points[rod.points.length - 1];
        const bend = k === 1 ? rod.points[4] : rod.points[rod.points.length - 5];
        expect(Math.hypot(tip.x - bend.x, tip.y - bend.y, tip.z - bend.z)).toBeGreaterThan(3);
      }
    }
    for (const b of wallBraces) {
      const inWall = Math.min(Math.abs(b.min.x - floor.min.x), Math.abs(b.max.x - floor.max.x));
      // (in the posts' middle)
      expect(inWall).toBeLessThan(15);
      expect(b.min.y - FESTIVAL_FLOOR).toBeLessThan(30);
      expect(b.max.y - FESTIVAL_FLOOR).toBeGreaterThan(300 - 40);
      // (from eye to eye between two binders, 5 m apart)
      expect(b.max.z - b.min.z).toBeGreaterThan(470);
      expect(b.max.z - b.min.z).toBeLessThan(500);
      const endField = b.max.z > floor.max.z - 600 || b.min.z < floor.min.z + 600;
      expect(endField).toBe(true);
    }
    // on each roof slope three purlins between the eaves' and the ridge's, evenly, just under the canvas
    const ridgePurlin = partBounds(part("tent-purlin-ridge"));
    // all of them against the roof's canvas, no gap
    const roofUnder = (x: number): number =>
      FESTIVAL_FLOOR + 300 + 340 * (1 - Math.abs(x - (floor.min.x + floor.max.x) / 2) / 1000);
    for (const name of ["ridge", "left-1", "left-2", "left-3", "right-1", "right-2", "right-3"]) {
      const b = partBounds(part(`tent-purlin-${name}`));
      const gap = Math.min(roofUnder(b.min.x), roofUnder(b.max.x)) - b.max.y;
      expect(gap).toBeGreaterThanOrEqual(-0.01);
      expect(gap).toBeLessThan(0.01);
    }
    for (const side of ["left", "right"]) {
      // (counted from the posts' middles at the eaves; no purlin there: the tarps' pipe runs outside the posts)
      const eave = partBounds(part(`tent-binder-0-post-${side}`));
      const xs = [1, 2, 3].map((k) => {
        const b = partBounds(part(`tent-purlin-${side}-${k}`));
        expect(b.max.z - b.min.z).toBeCloseTo(floor.max.z - floor.min.z, 0);
        // as far under the roof as the ridge's
        const x = (b.min.x + b.max.x) / 2;
        const t =
          (x - (eave.min.x + eave.max.x) / 2) /
          ((ridgePurlin.min.x + ridgePurlin.max.x) / 2 - (eave.min.x + eave.max.x) / 2);
        expect(t).toBeGreaterThan(0);
        expect(t).toBeLessThan(1);
        return x;
      });
      // thinner than the ridge's
      for (const k of [1, 2, 3]) {
        const b = partBounds(part(`tent-purlin-${side}-${k}`));
        expect(b.max.y - b.min.y).toBeLessThan(ridgePurlin.max.y - ridgePurlin.min.y);
      }
      const middleOf = (b: Bounds): number => (b.min.x + b.max.x) / 2;
      const all = [middleOf(eave), ...xs, middleOf(ridgePurlin)];
      for (let k = 1; k < all.length; k++) expect(all[k] - all[k - 1]).toBeCloseTo(all[1] - all[0], 5);
    }
    // windows only on the road's side (right): the side wall towards the site trailer (left) plain canvas
    expect(FESTIVAL_PARTS.filter((p) => /^tent-window-\d+-right-1$/.test(p.name)).length).toBeGreaterThanOrEqual(4);
    // two windows side by side in each panel with windows, the same, evenly either side of its middle
    const windowed = [...new Set(FESTIVAL_PARTS.map((p) => /^tent-window-(\d+)-right-\d$/.exec(p.name)?.[1]))];
    for (const k of windowed.filter((n) => n !== undefined)) {
      const windows = FESTIVAL_PARTS.filter((p) => new RegExp(`^tent-window-${k}-right-\\d$`).test(p.name)).map(
        partBounds,
      );
      expect(windows.length, `${k}`).toBe(2);
      const [a, b] = windows.sort((p, q) => p.min.z - q.min.z);
      expect(overlap(a, b)).toBe(false);
      expect(a.max.y).toBeCloseTo(b.max.y, 5);
      expect(a.max.z - a.min.z).toBeCloseTo(b.max.z - b.min.z, 5);
      // the field (between two binders) they are in
      const middle = (a.min.z + b.max.z) / 2;
      const i = zs.findIndex((z, n) => n < zs.length - 1 && z <= middle && middle <= zs[n + 1]);
      const field = { from: zs[i], to: zs[i + 1] };
      const fieldMiddle = (field.from + field.to) / 2;
      expect(a.min.z).toBeGreaterThan(field.from);
      expect(b.max.z).toBeLessThan(field.to);
      // the binders' places are rounded above
      expect(fieldMiddle - (a.min.z + a.max.z) / 2).toBeCloseTo((b.min.z + b.max.z) / 2 - fieldMiddle, 0);
      for (const n of [1, 2]) {
        expect(part(`tent-window-${k}-right-${n}-bar-1`).material).toBe("sumupWhite");
        expect(part(`tent-window-${k}-right-${n}-bar-2`).material).toBe("sumupWhite");
      }
    }
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("tent-window-") && p.name.includes("-left"))).toBe(false);
    const trailerSide = outside("outside-site-trailer-");
    expect((trailerSide.min.x + trailerSide.max.x) / 2).toBeLessThan(partBounds(part("tent-floor")).min.x);
    // no windows where the side walls are braced: in the first and the last field
    const fieldCount = zs.length - 1;
    for (const side of ["left", "right"]) {
      for (const k of [0, fieldCount - 1]) {
        expect(
          FESTIVAL_PARTS.some((p) => p.name.startsWith(`tent-window-${k}-${side}-`)),
          `${k} ${side}`,
        ).toBe(false);
      }
    }
  });

  it("lays the tent out like the sketch: food counter with the registers, dish trailer, drinks bar, stage", () => {
    const tent = partBounds(part("tent-floor"));
    // the food counter: four tables joined in a row to the box's table (a joint where two meet), their end by
    // the chicken grill at the far side of the end wall's gable post right of the tent's middle; by the grill
    // only the last two, right at the side wall, a gap before them
    const counter = FESTIVAL_PARTS.filter((p) => /^counter-\d+-top-board$/.test(p.name));
    expect(counter.length).toBe(6);
    const tables = [modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-top-")))].concat(
      counter.map((_, k) => modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith(`counter-${k + 1}-top-`)))),
    );
    const aisleAt = tables.length - 2;
    for (let k = 1; k < tables.length; k++) {
      const gap = tables[k].min.x - tables[k - 1].max.x;
      if (k === aisleAt) {
        expect(gap).toBeGreaterThan(90);
        expect(gap).toBeLessThan(130);
      } else expectJoint(gap);
    }
    const gablePost = partBounds(part("tent-gable-post-front-3"));
    expect(tables[aisleAt - 1].max.x).toBeCloseTo(gablePost.max.x, 0);
    // both registers on the box's table
    for (const register of copies("register")) {
      expect(register.min.x).toBeGreaterThan(tables[0].min.x);
      expect(register.max.x).toBeLessThan(tables[0].max.x);
    }
    // the last one right at the side wall, clear of the binder's post there
    expect(tent.max.x - tables[tables.length - 1].max.x).toBeLessThan(30);
    for (const p of FESTIVAL_PARTS.filter((q) => /^tent-binder-\d+-post-right$/.test(q.name))) {
      for (const q of FESTIVAL_PARTS.filter((r) => /^counter-(\d+|tarp)-/.test(r.name))) {
        expect(overlap(partBounds(q), partBounds(p)), `${q.name} ${p.name}`).toBe(false);
      }
    }
    // its front (the customers' side) flush with a binder's post
    const front = tables[0].min.z;
    const posts = FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-post-right$/.test(p.name)).map(partBounds);
    expect(posts.some((b) => Math.abs(b.min.z - front) < 0.01)).toBe(true);
    // under a green tarp hanging down its front nearly to the floor
    const tarp = partBounds(part("counter-tarp-front"));
    expect(part("counter-tarp-front").material).toBe("tarpGreen");
    expect(tarp.max.z).toBeLessThanOrEqual(front);
    expect(tarp.min.y - FESTIVAL_FLOOR).toBeLessThan(10);
    expect(tarp.min.x).toBeLessThanOrEqual(tables[0].min.x);
    expect(tarp.max.x).toBeGreaterThanOrEqual(tables[aisleAt - 1].max.x);
    expect(tarp.max.x).toBeLessThan(tables[aisleAt].min.x);
    // the two by the chicken grill under a tarp of their own
    const chickenTarp = partBounds(part("counter-tarp-chicken-front"));
    expect(chickenTarp.min.x).toBeLessThanOrEqual(tables[aisleAt].min.x);
    expect(chickenTarp.min.x).toBeGreaterThan(tarp.max.x);
    expect(chickenTarp.max.x).toBeGreaterThanOrEqual(tables[tables.length - 1].max.x);
    // a second register (without a person) on the box's table too, towards the food: mine (with me at it) the
    // outer one, at the counter's end; the two spread over the one table, as far from its middle either; food on
    // the other tables
    const registers = [...copies("register"), ...copies("waiter-register")];
    // the waiters' registers with their customer displays stowed inside, the second register's mounted
    const waiterParts = repeat("waiter-register").parts;
    expect(waiterParts.some((p) => p.display === "lid")).toBe(false);
    expect(waiterParts.some((p) => p.display === "inside")).toBe(true);
    expect(repeat("register").parts.some((p) => p.display === "lid")).toBe(true);
    // my register without its cable lying out (in the tent it runs to the power strip under the table)
    const mine = modelBounds(BOX_PARTS.filter((p) => p.cable === undefined && !p.name.startsWith("sumup-")));
    const second = registers.find((b) => b.min.x > mine.max.x && b.max.x <= tables[0].max.x);
    expect(second).toBeDefined();
    if (!second) throw new Error("no second register");
    // a little room between them
    expect(second.min.x - mine.max.x).toBeGreaterThan(6);
    expect(second.min.x - mine.max.x).toBeLessThan(25);
    expect(tables[0].max.x - second.max.x).toBeCloseTo(mine.min.x - tables[0].min.x, 0);
    expect(box.min.x).toBeGreaterThanOrEqual(tables[0].min.x);
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("food-")).length).toBeGreaterThan(4);
    const onFirst = FESTIVAL_PARTS.filter((p) => p.name.startsWith("food-")).map(partBounds);
    for (const f of onFirst) expect(f.min.x).toBeGreaterThan(tables[0].max.x - 0.01);
    // the registers stand without their cables lying out (they run to the power strip under the table)
    expect(repeat("register").parts.some((p) => p.name === "power-cable" || p.name.startsWith("power-plug"))).toBe(
      false,
    );
    expect(repeat("register").parts.some((p) => p.name.startsWith("sumup-"))).toBe(false);
    // the kitchen behind the counter, against the end wall
    expect(group("kitchen-").min.z).toBeGreaterThan(partBounds(part("chair-seat")).max.z);
    // the dish trailer along the bar's side wall, its end towards the hall flush with the first binder's posts
    const trailer = group("dish-trailer-");
    const box3 = group("dish-trailer-body-");
    expect(box3.max.z - box3.min.z).toBeGreaterThan(box3.max.x - box3.min.x);
    expect(box3.min.x - tent.min.x).toBeLessThan(40);
    expect(box3.min.z).toBeCloseTo(partBounds(part("tent-binder-1-post-left")).max.z, 0);
    expect(trailer.max.z).toBeLessThan(tent.max.z);
    expect(trailer.max.x).toBeLessThan(box.min.x);
    // the drinks bar: beer tables joined along the side wall, closed off towards the counter by two
    // more tables across, the waiters' two registers on those
    const bar = group("bar-");
    expect(bar.min.x - tent.min.x).toBeLessThan(5);
    const barTables = copies("bar-table").sort((a, b) => b.max.z - a.max.z);
    expect(barTables.length).toBeGreaterThanOrEqual(4);
    expect(barTables.length).toBeLessThanOrEqual(6);
    for (const t of barTables) {
      expect(t.max.z - t.min.z).toBeCloseTo(BEER_TABLE_LENGTH, 0);
      expect(t.max.x - tent.min.x).toBeLessThan(450);
    }
    for (let k = 1; k < barTables.length; k++) expectJoint(barTables[k - 1].min.z - barTables[k].max.z);
    const nearest = barTables[0];
    const ends = [1, 2].map((k) => modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith(`bar-end-${k}-top-`))));
    for (const end of ends) {
      // across the bar (along the side wall's normal), just beyond its nearest table
      expect(end.max.x - end.min.x).toBeCloseTo(BEER_TABLE_LENGTH, 0);
      expect(end.min.z).toBeGreaterThanOrEqual(nearest.max.z - 0.01);
      expect(end.min.z - nearest.max.z).toBeLessThan(5);
      expect(end.min.x).toBeGreaterThanOrEqual(tent.min.x);
      expect(end.max.x).toBeLessThanOrEqual(nearest.max.x + 0.01);
    }
    // the waiters' tables begin at the binder's posts 5 m from the counter (like the beer sets)
    const leftPosts = FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-post-left$/.test(p.name))
      .map(partBounds)
      .sort((a, b) => b.min.z - a.min.z);
    const fivePost = leftPosts[2];
    const closingTop = Math.max(...ends.map((end) => end.max.z));
    expect(fivePost.min.z - closingTop).toBeGreaterThanOrEqual(-0.01);
    expect(fivePost.min.z - closingTop).toBeLessThan(5);
    // the serving two fields long (to the fourth binder), then the wooden bar two fields long
    const fourth = leftPosts[4];
    const servingEnd = Math.min(...barTables.map((t) => t.min.z));
    // (but for the way in left at its end by the wooden bar: a table wide or a little more)
    expect(fourth.min.z).toBeLessThan(servingEnd);
    expect(servingEnd - fourth.min.z).toBeGreaterThanOrEqual(BEER_TABLE_LENGTH);
    expect(servingEnd - fourth.min.z).toBeLessThan(2 * BEER_TABLE_LENGTH);
    const woodenBar = group("bar-lounge-");
    expect(woodenBar.max.z - woodenBar.min.z).toBeCloseTo(1000, 0);
    const waiterBoxes = registers.filter((b) => b.max.x < tables[0].min.x);
    expect(waiterBoxes.length).toBe(2);
    const closing = modelBounds(
      FESTIVAL_PARTS.filter((p) => p.name.startsWith("bar-end-1-top-") || p.name.startsWith("bar-end-2-top-")),
    );
    for (const b of waiterBoxes) {
      // on the closing table by the tent's wall, close together (the hall's side stays free)
      expect(b.min.x).toBeGreaterThanOrEqual(closing.min.x - 0.01);
      expect(b.max.x).toBeLessThan((closing.min.x + closing.max.x) / 2);
      expect(b.min.y).toBeGreaterThanOrEqual(FESTIVAL_FLOOR + 76 - 0.01);
    }
    waiterBoxes.sort((a, b) => a.min.x - b.min.x);
    expect(overlap(waiterBoxes[0], waiterBoxes[1])).toBe(false);
    expect(waiterBoxes[1].min.x - waiterBoxes[0].max.x).toBeLessThan(20);
    // the two in the middle of their table
    const theirTable = ends.find((end) => end.min.x < waiterBoxes[0].min.x && end.max.x > waiterBoxes[1].max.x);
    if (!theirTable) throw new Error("the waiters' registers not on one table");
    expect(waiterBoxes[0].min.x - theirTable.min.x).toBeCloseTo(theirTable.max.x - waiterBoxes[1].max.x, 0);
    expect(waiterBoxes[0].min.x - theirTable.min.x).toBeGreaterThan(15);
    // the beer taps on their own tap counter behind the bar's tables, towards the stage
    const tapCounter = partBounds(part("bar-tap-counter"));
    expect(tapCounter.max.x).toBeLessThan(Math.min(...barTables.map((t) => t.min.x)));
    const taps = group("bar-tap-");
    // the taps close to the fridges
    const fridges = group("bar-fridge-");
    // two fridges of drinks
    expect(FESTIVAL_PARTS.filter((p) => /^bar-fridge-\d+$/.test(p.name)).length).toBe(2);
    expect(fridges.min.z - taps.max.z).toBeLessThan(150);
    expect(taps.max.z).toBeLessThan(fridges.min.z + 0.01);
    // beyond the bar's tables a bar built in with wooden boards, its entrance at the front (+x)
    const lounge = group("bar-lounge-");
    expect(lounge.max.z).toBeLessThanOrEqual(Math.min(...barTables.map((t) => t.min.z)) + 0.01);
    const fronts = [1, 2].map((k) => group(`bar-lounge-front-${k}-`)).sort((a, b) => b.max.z - a.max.z);
    expect(fronts.length).toBe(2);
    // no boards all in one: single upright slats side by side, a gap between two (as in the photo)
    for (const stretch of ["front-1", "front-2", "end-near"]) {
      expect(FESTIVAL_PARTS.some((p) => p.name === `bar-lounge-${stretch}`)).toBe(false);
      const slats = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`bar-lounge-${stretch}-slat-`));
      expect(slats.length).toBeGreaterThan(10);
      const alongZ = stretch !== "end-near";
      const spans = slats
        .map(partBounds)
        .map((b) => (alongZ ? { min: b.min.z, max: b.max.z } : { min: b.min.x, max: b.max.x }))
        .sort((a, b) => a.min - b.min);
      for (const [k, s] of spans.entries()) {
        expect(s.max - s.min).toBeCloseTo(10, 1);
        if (k === 0) continue;
        expect(s.min - spans[k - 1].max).toBeGreaterThan(2);
        expect(s.min - spans[k - 1].max).toBeLessThan(6);
      }
      for (const p of slats) {
        expect(p.material).toBe("tableWood");
        expect(p.grain).toBe("y");
        expect(partBounds(p).min.y).toBeCloseTo(WOODEN_FLOOR, 1);
      }
    }
    // behind the slats, inside, a black panel all in one: nearly up to their top, about half a meter free under it;
    // under it a cross rail the slats are nailed to
    for (const stretch of ["front-1", "front-2", "end-near"]) {
      const slats = group(`bar-lounge-${stretch}-slat-`);
      const panel = partBounds(part(`bar-lounge-panel-${stretch}`));
      const rail = partBounds(part(`bar-lounge-rail-${stretch}`));
      expect(part(`bar-lounge-panel-${stretch}`).material).toBe("black");
      expect(part(`bar-lounge-rail-${stretch}`).material).toBe("tableWood");
      expect(panel.min.y - FESTIVAL_FLOOR).toBeGreaterThan(40);
      expect(panel.min.y - FESTIVAL_FLOOR).toBeLessThan(60);
      expect(slats.max.y - panel.max.y).toBeGreaterThan(0);
      expect(slats.max.y - panel.max.y).toBeLessThan(20);
      expect(rail.max.y).toBeLessThan(panel.min.y);
      expect(rail.min.y).toBeGreaterThan(FESTIVAL_FLOOR);
      for (const b of [panel, rail]) {
        // along the whole stretch, right behind the slats (towards the bar's inside)
        if (stretch === "end-near") {
          expect(b.min.x).toBeCloseTo(slats.min.x, 1);
          expect(b.max.x).toBeCloseTo(slats.max.x, 1);
          expect(b.max.z).toBeCloseTo(slats.min.z, 1);
        } else {
          expect(b.min.z).toBeCloseTo(slats.min.z, 1);
          expect(b.max.z).toBeCloseTo(slats.max.z, 1);
          expect(b.max.x).toBeCloseTo(slats.min.x, 1);
        }
      }
    }
    // no wooden beam of its own for the cloths, neither up under the roof nor between the front's posts
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("bar-lounge-tie"))).toBe(false);
    // four light green cloths spread over the bar (as in the photo: two between its first posts, two beyond the
    // entrance on the wood towards the stage, none over the entrance): each from the side wall's eaves up to the
    // tent's own first aluminum purlin on the roof's slope, laid over it, hanging down loosely from it (sagging,
    // not stretched straight) to the slats' top edge, fastened there; gaps between them, clear of the posts
    const purlin = partBounds(part("tent-purlin-left-1"));
    expect(part("tent-purlin-left-1").material).toBe("stainless");
    const cloths = FESTIVAL_PARTS.filter((p) => p.name.startsWith("canopy-cloth-"));
    expect(cloths.length).toBe(4);
    const clothBounds = cloths.map(partBounds).sort((a, b) => b.max.z - a.max.z);
    const lintelBeam = partBounds(part("bar-lounge-lintel"));
    const middlePost = Math.max(lintelBeam.max.z, fronts[1].max.z);
    expect(clothBounds.filter((b) => b.min.z > middlePost).length).toBe(2);
    expect(clothBounds.filter((b) => b.max.z < middlePost).length).toBe(2);
    // none over the entrance: the two beyond the middle post over the slats towards the stage
    for (const b of clothBounds) expect(b.max.z < lintelBeam.min.z || b.min.z > lintelBeam.max.z).toBe(true);
    expect(clothBounds.filter((b) => b.max.z <= fronts[1].max.z && b.min.z >= fronts[1].min.z).length).toBe(2);
    // the entrance a little narrower than two tables' width
    expect(lintelBeam.max.z - lintelBeam.min.z).toBeGreaterThan(120);
    expect(lintelBeam.max.z - lintelBeam.min.z).toBeLessThan(170);
    for (const [k, b] of clothBounds.entries()) {
      const slatsTop = fronts[0].max.y;
      const edge = fronts[0];
      const cloth = cloths[k];
      expect(cloth.material).toBe("clothLime");
      if (cloth.kind !== "section") throw new Error("the cloth is no section");
      expect(b.min.x - tent.min.x).toBeLessThan(30);
      // over the purlin: its highest point right on the purlin's top
      expect(b.max.y).toBeGreaterThanOrEqual(purlin.max.y);
      expect(b.max.y - purlin.max.y).toBeLessThan(2);
      const highest = cloth.outline.filter((q) => q.y > purlin.max.y);
      expect(Math.min(...highest.map((q) => q.x))).toBeCloseTo(purlin.min.x, 1);
      expect(Math.max(...highest.map((q) => q.x))).toBeCloseTo(purlin.max.x, 1);
      // down to the slats' top edge, ending on it
      expect(b.max.x).toBeCloseTo(edge.max.x, 1);
      expect(b.min.y).toBeGreaterThanOrEqual(slatsTop - 0.01);
      for (const q of cloth.outline.filter((o) => o.x >= edge.min.x - 0.01)) {
        expect(q.y - slatsTop).toBeLessThan(2);
      }
      // hanging through between the purlin and the slats: halfway well below the straight line between them
      const halfway = (purlin.max.x + edge.min.x) / 2;
      const straight = (purlin.max.y + slatsTop) / 2;
      const there = cloth.outline.filter((q) => Math.abs(q.x - halfway) < 1);
      expect(there.length).toBeGreaterThan(0);
      for (const q of there) expect(straight - q.y).toBeGreaterThan(20);
      expect(b.max.z).toBeLessThanOrEqual(lounge.max.z);
      expect(b.min.z).toBeGreaterThanOrEqual(lounge.min.z);
      if (k > 0) expect(clothBounds[k - 1].min.z - b.max.z).toBeGreaterThan(50);
      for (const p of FESTIVAL_PARTS.filter((q) => /^bar-lounge-post-\d+$/.test(q.name)).map(partBounds)) {
        expect(b.max.z < p.min.z || b.min.z > p.max.z).toBe(true);
      }
    }
    // open at its end towards the stage: no boards across it there, only the front's and the post in its corner
    expect(FESTIVAL_PARTS.some((p) => p.name === "bar-lounge-end-far")).toBe(false);
    expect(lounge.min.z).toBeCloseTo(fronts[1].min.z, 1);
    for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith("bar-lounge-"))) {
      const b = partBounds(p);
      expect(b.min.z > fronts[1].min.z + 20 || b.min.x > fronts[1].min.x - 20, p.name).toBe(true);
    }
    expect(fronts[0].min.z - fronts[1].max.z).toBeGreaterThanOrEqual(90);
    expect(fronts[0].min.x).toBeGreaterThan(lounge.min.x + 100);
    // "BAR" in big letters on a wooden sign over its entrance, facing the hall; nothing on the boards beside it
    const sign = partBounds(part("bar-lounge-sign"));
    expect(part("bar-lounge-sign").material).toBe("signBar");
    const signBoard = partBounds(part("bar-lounge-sign-board"));
    expect(part("bar-lounge-sign-board").material).toBe("tableWood");
    const nearFront = group("bar-lounge-front-1-");
    expect(sign.min.x).toBeGreaterThanOrEqual(signBoard.max.x - 0.01);
    expect(sign.max.x - signBoard.max.x).toBeLessThan(1);
    expect(sign.min.z).toBeGreaterThanOrEqual(signBoard.min.z);
    expect(sign.max.z).toBeLessThanOrEqual(signBoard.max.z);
    expect(sign.min.y).toBeGreaterThanOrEqual(signBoard.min.y);
    expect(sign.max.y).toBeLessThanOrEqual(signBoard.max.y);
    expect(sign.max.z - sign.min.z).toBeGreaterThan(80);
    expect(sign.max.y - sign.min.y).toBeGreaterThan(30);
    // over the entrance (above the beam across it), across its width
    expect(signBoard.min.z).toBeCloseTo(fronts[1].max.z, 1);
    expect(signBoard.max.z).toBeCloseTo(fronts[0].min.z, 1);
    expect(signBoard.min.y).toBeGreaterThanOrEqual(partBounds(part("bar-lounge-lintel")).min.y - 0.01);
    expect(signBoard.max.x).toBeCloseTo(nearFront.max.x, 1);
    for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith("bar-lounge-sign"))) {
      const b = partBounds(p);
      expect(b.min.z >= nearFront.max.z || b.max.z <= nearFront.min.z || b.min.y >= nearFront.max.y).toBe(true);
    }
    for (const p of FESTIVAL_PARTS.filter((q) => /^bar-tap-\d/.test(q.name))) {
      const b = partBounds(p);
      expect(b.min.y).toBeGreaterThanOrEqual(tapCounter.max.y - 0.01);
      expect(b.max.x).toBeLessThanOrEqual(tapCounter.max.x + 0.01);
    }
    // the stage at the far end, opposite the counter, about 1 m high
    const stage = group("stage-");
    expect(stage.min.z - tent.min.z).toBeLessThan(100);
    expect(partBounds(part("stage-deck")).max.y - FESTIVAL_FLOOR).toBeCloseTo(100, 0);
    expect(stage.max.x - stage.min.x).toBeGreaterThan(800);
    // its front edge one and a half fields before the back end wall, its back just before the end binder's
    // posts (a little gap left): wider than deep
    const deck = partBounds(part("stage-deck"));
    expect(deck.max.z - tent.min.z).toBeCloseTo(1.5 * 500, 0);
    expect(deck.max.x - deck.min.x).toBeGreaterThan(deck.max.z - deck.min.z + 200);
    // the back end wall's gable posts stand further in than the binder's: the deck and its railing clear of them
    const gablePosts = FESTIVAL_PARTS.filter((p) => p.name.startsWith("tent-gable-post-back-")).map(partBounds);
    const endPost = gablePosts.reduce((a, b) => (b.max.z > a.max.z ? b : a));
    const railing = group("stage-railing-");
    expect(railing.min.z - endPost.max.z).toBeGreaterThan(0);
    expect(deck.min.z - endPost.max.z).toBeLessThan(20);
    expect(deck.max.z - deck.min.z).toBeGreaterThan(700);
    // up to it a wide stair at each of its sides, in the side's middle
    expect(FESTIVAL_PARTS.some((p) => /^stage-step-\d+$/.test(p.name))).toBe(false);
    for (const side of ["left", "right"]) {
      const stair = group(`stage-stair-${side}-`);
      expect(stair.max.z - stair.min.z).toBeGreaterThanOrEqual(180);
      // its top step level with the deck's boards
      expect(stair.max.y).toBeCloseTo(group("stage-deck-board-").max.y, 1);
      if (side === "left") expect(stair.max.x).toBeLessThanOrEqual(deck.min.x + 0.01);
      else expect(stair.min.x).toBeGreaterThanOrEqual(deck.max.x - 0.01);
      expect((stair.min.z + stair.max.z) / 2).toBeCloseTo((deck.min.z + deck.max.z) / 2, 0);
      expect(stair.min.x).toBeGreaterThan(tent.min.x);
      expect(stair.max.x).toBeLessThan(tent.max.x);
    }
    // many chairs for an orchestra: in arcs round the conductor's podium at the front, each facing it
    const chairs = copies("stage-chair");
    const places = repeat("stage-chair").at;
    expect(chairs.length).toBeGreaterThanOrEqual(40);
    const podium = partBounds(part("stage-podium"));
    const centre = { x: (podium.min.x + podium.max.x) / 2, z: (podium.min.z + podium.max.z) / 2 };
    const radii = new Set<number>();
    for (const [i, chair] of chairs.entries()) {
      expect(chair.min.y).toBeCloseTo(deck.max.y, 1);
      expect(chair.min.x).toBeGreaterThan(deck.min.x);
      expect(chair.max.x).toBeLessThan(deck.max.x);
      expect(chair.min.z).toBeGreaterThan(deck.min.z);
      expect(chair.max.z).toBeLessThan(podium.min.z);
      const at = places[i];
      radii.add(Math.round(Math.hypot(at.x - centre.x, at.z - centre.z) / 10));
      // turned to face the podium: its front (+z when not turned) points at it
      const turn = at.turn ?? 0;
      const facing = { x: Math.sin(turn), z: Math.cos(turn) };
      const towards = { x: centre.x - at.x, z: centre.z - at.z };
      const length = Math.hypot(towards.x, towards.z);
      expect((facing.x * towards.x + facing.z * towards.z) / length).toBeGreaterThan(0.99);
      for (const other of [group("stage-speaker-left-"), group("stage-speaker-right-"), podium]) {
        expect(overlap(chair, other)).toBe(false);
      }
    }
    expect(radii.size).toBeGreaterThanOrEqual(3);
    // no microphone stand; the conductor's music stand before her podium (towards the band), on the deck,
    // its desk leaning back and facing her, the score on it, no chair in its way
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("stage-mic"))).toBe(false);
    const stand = group("stage-music-stand-");
    expect(stand.min.y).toBeCloseTo(deck.max.y, 0);
    expect(stand.max.y - deck.max.y).toBeGreaterThan(110);
    expect(stand.max.y - deck.max.y).toBeLessThan(140);
    expect(stand.max.z).toBeLessThan(podium.min.z);
    expect(podium.min.z - stand.max.z).toBeLessThan(40);
    expect(Math.abs((stand.min.x + stand.max.x) / 2 - centre.x)).toBeLessThan(1);
    const desk = part("stage-music-stand-desk");
    expect(desk.kind === undefined && (desk.tilt ?? 0)).toBeLessThan(0);
    expect(part("stage-music-stand-score").material).toBe("sumupWhite");
    for (const chair of chairs) expect(overlap(chair, stand)).toBe(false);
    // the rows wide apart: room for the music stands between them
    const rows = [...radii].sort((a, b) => a - b);
    for (let k = 1; k < rows.length; k++) expect((rows[k] - rows[k - 1]) * 10).toBeGreaterThanOrEqual(100); // wooden chairs
    for (const p of repeat("stage-chair").parts) expect(p.material, p.name).toBe("beechWood");
    // at the front edge a flower bed on the left, one on the right and one in the middle between the wedge
    // monitors: a wooden box, soil, leaves, flowers
    const stageMiddle = (deck.min.x + deck.max.x) / 2;
    const wedgeBounds = [1, 2].map((n) => partBounds(part(`stage-wedge-${n}`)));
    const keepFree = [
      group("stage-speaker-left-"),
      group("stage-speaker-right-"),
      podium,
      ...[1, 2, 3, 4].map((k) => partBounds(part(`stage-linden-${k}-trunk`))),
    ];
    for (const side of ["left", "middle", "right"]) {
      const bed = group(`stage-flowers-${side}-`);
      const box = partBounds(part(`stage-flowers-${side}-box`));
      expect(part(`stage-flowers-${side}-box`).material).toBe("tableWood");
      expect(box.min.y).toBeCloseTo(deck.max.y, 1);
      expect(deck.max.z - box.max.z).toBeLessThan(10);
      expect(box.max.z).toBeLessThanOrEqual(deck.max.z);
      if (side === "left") expect(box.max.x).toBeLessThan(stageMiddle);
      else if (side === "right") expect(box.min.x).toBeGreaterThan(stageMiddle);
      else {
        expect((box.min.x + box.max.x) / 2).toBeCloseTo(stageMiddle, 1);
        expect(bed.min.x).toBeGreaterThan(wedgeBounds[0].max.x);
        expect(bed.max.x).toBeLessThan(wedgeBounds[1].min.x);
      }
      const flowers = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`stage-flowers-${side}-flower-`));
      expect(flowers.length).toBeGreaterThanOrEqual(6);
      expect(new Set(flowers.map((f) => f.material)).size).toBeGreaterThanOrEqual(2);
      expect(FESTIVAL_PARTS.some((p) => p.name.startsWith(`stage-flowers-${side}-leaves-`))).toBe(true);
      for (const f of flowers) expect(partBounds(f).min.y).toBeGreaterThanOrEqual(box.max.y - 5);
      for (const other of keepFree) expect(overlap(bed, other)).toBe(false);
    }
    // at the back a drum kit as in the photo: the bass drum lying in the middle, two toms on it, the snare, the
    // floor tom, the hi-hat, cymbals and the drummer's stool
    const drums = group("stage-drums-");
    const kitMiddle = partBounds(part("stage-drums-throne-seat"));
    const kitX = (kitMiddle.min.x + kitMiddle.max.x) / 2;
    expect(drums.min.y).toBeCloseTo(deck.max.y, 1);
    expect(drums.min.z - deck.min.z).toBeLessThan(150);
    expect(Math.abs((drums.min.x + drums.max.x) / 2 - stageMiddle)).toBeLessThan(150);
    for (const name of ["bass", "snare", "floor-tom", "hi-hat", "throne", "tom-stand"]) {
      expect(
        FESTIVAL_PARTS.some((p) => p.name.startsWith(`stage-drums-${name}`)),
        name,
      ).toBe(true);
    }
    expect(FESTIVAL_PARTS.filter((p) => /^stage-drums-tom-\d+$/.test(p.name)).length).toBe(2);
    expect(FESTIVAL_PARTS.filter((p) => /^stage-drums-cymbal-\d+$/.test(p.name)).length).toBe(2);
    expect(part("stage-drums-cymbal-1").material).toBe("brass");
    // every drum a red shell with a chrome hoop round each head and white heads
    for (const name of ["bass", "tom-1", "tom-2", "snare", "floor-tom"]) {
      const shell = partBounds(part(`stage-drums-${name}`));
      expect(part(`stage-drums-${name}`).material, name).toBe("tagRed");
      for (const k of [1, 2]) {
        const hoop = partBounds(part(`stage-drums-${name}-hoop-${k}`));
        expect(part(`stage-drums-${name}-hoop-${k}`).material).toBe("chrome");
        expect(part(`stage-drums-${name}-head-${k}`).material).toBe("sumupWhite");
        expect(hoop.max.x - hoop.min.x).toBeGreaterThan(shell.max.x - shell.min.x);
      }
    }
    // the bass drum lying in the middle before the drummer, its heads towards the hall and towards him, just
    // off the stage, on two spurs, its pedal and beater at its back
    const bass = part("stage-drums-bass");
    const bassBounds = partBounds(bass);
    if (bass.kind !== "cylinder") throw new Error("the bass drum is no cylinder");
    expect(bass.axis).toBe("z");
    expect(bass.radius).toBeGreaterThan(24);
    expect((bassBounds.min.x + bassBounds.max.x) / 2).toBeCloseTo(kitX, 5);
    expect(bassBounds.min.z).toBeGreaterThan(kitMiddle.max.z);
    expect(bassBounds.min.y - deck.max.y).toBeLessThan(3);
    expect(FESTIVAL_PARTS.filter((p) => /^stage-drums-bass-spur-\d+$/.test(p.name)).length).toBe(2);
    const pedal = partBounds(part("stage-drums-bass-pedal"));
    expect(pedal.max.z).toBeCloseTo(bassBounds.min.z, 5);
    expect(pedal.min.y).toBeCloseTo(deck.max.y, 5);
    expect(partBounds(part("stage-drums-bass-beater")).max.z).toBeLessThan(bassBounds.min.z);
    // the toms on a mount on it, side by side over it
    const tomStand = partBounds(part("stage-drums-tom-stand"));
    expect(tomStand.min.y).toBeCloseTo(bassBounds.max.y, 1);
    const toms = [1, 2].map((k) => partBounds(part(`stage-drums-tom-${k}`)));
    for (const tom of toms) {
      expect(tom.min.y).toBeGreaterThan(bassBounds.max.y);
      expect(tom.min.y - bassBounds.max.y).toBeLessThan(15);
    }
    expect(toms[0].max.x).toBeLessThan(kitX);
    expect(toms[1].min.x).toBeGreaterThan(kitX);
    // the snare and the hi-hat on the drummer's left (he faces the hall: +x), the floor tom on his right, on
    // three legs; a cymbal on either side
    const snare = partBounds(part("stage-drums-snare"));
    const hiHat = partBounds(part("stage-drums-hi-hat-top"));
    const floorTom = partBounds(part("stage-drums-floor-tom"));
    expect(snare.min.x).toBeGreaterThan(kitX);
    expect(hiHat.min.x).toBeGreaterThan((snare.min.x + snare.max.x) / 2);
    expect(hiHat.min.y).toBeGreaterThan(snare.max.y);
    expect(floorTom.max.x).toBeLessThan(kitX);
    expect(floorTom.min.y - deck.max.y).toBeGreaterThan(10);
    expect(FESTIVAL_PARTS.filter((p) => /^stage-drums-floor-tom-leg-\d+$/.test(p.name)).length).toBe(3);
    expect(partBounds(part("stage-drums-hi-hat-pedal")).min.y).toBeCloseTo(deck.max.y, 5);
    const [crash, ride] = [1, 2].map((k) => partBounds(part(`stage-drums-cymbal-${k}`)));
    expect(crash.min.x).toBeGreaterThan(kitX);
    expect(ride.max.x).toBeLessThan(kitX);
    expect(ride.max.x - ride.min.x).toBeGreaterThan(crash.max.x - crash.min.x);
    for (const cymbal of [crash, ride]) expect(cymbal.min.y).toBeGreaterThan(Math.max(...toms.map((tom) => tom.max.y)));
    // the stands on three legs each, down to the stage
    for (const name of ["throne", "snare-stand", "hi-hat-stand", "cymbal-1-stand", "cymbal-2-stand"]) {
      const legs = FESTIVAL_PARTS.filter((p) => new RegExp(`^stage-drums-${name}-leg-\\d+$`).test(p.name));
      expect(legs.length, name).toBe(3);
      for (const leg of legs) expect(partBounds(leg).min.y).toBeCloseTo(deck.max.y, 1);
    }
    // the drums clear of each other
    const shells = ["bass", "tom-1", "tom-2", "snare", "floor-tom"].map((name) => ({
      name,
      b: partBounds(part(`stage-drums-${name}`)),
    }));
    for (const [i, a] of shells.entries()) {
      for (const other of shells.slice(i + 1)) {
        // (the round shells' boxes may touch at their corners: the bass drum lies, round across)
        const apart =
          Math.max(a.b.min.x - other.b.max.x, other.b.min.x - a.b.max.x) > -9 ||
          Math.max(a.b.min.y - other.b.max.y, other.b.min.y - a.b.max.y) > 0 ||
          Math.max(a.b.min.z - other.b.max.z, other.b.min.z - a.b.max.z) > -4;
        expect(apart, `${a.name} / ${other.name}`).toBe(true);
      }
    }
    // beside the kit (on the hall's left), the big drum upright on its legs, its heads to the sides
    const bigDrum = part("stage-big-drum");
    if (bigDrum.kind !== "cylinder") throw new Error("the big drum is no cylinder");
    expect(bigDrum.axis).toBe("x");
    const big = group("stage-big-drum");
    expect(big.min.y).toBeCloseTo(deck.max.y, 1);
    expect(big.max.x).toBeLessThan(drums.min.x);
    expect(drums.min.x - big.max.x).toBeLessThan(120);
    const legs = FESTIVAL_PARTS.filter((p) => /^stage-big-drum-leg-\d+$/.test(p.name));
    expect(legs.length).toBeGreaterThanOrEqual(3);
    for (const leg of legs) {
      expect(partBounds(leg).min.y).toBeCloseTo(deck.max.y, 1);
      expect(partBounds(leg).max.y).toBeGreaterThan(partBounds(bigDrum).min.y);
    }
    for (const chair of chairs) expect(overlap(big, chair)).toBe(false);
    for (const chair of chairs) expect(overlap(drums, chair)).toBe(false);
    // apart from each other however they are turned: further than a chair's diagonal
    const seatPart = repeat("stage-chair").parts.find((p) => p.name === "stage-chair-seat");
    if (!seatPart) throw new Error("no chair seat");
    const seat = partBounds(seatPart);
    const diagonal = Math.hypot(seat.max.x - seat.min.x, seat.max.z - seat.min.z);
    for (let i = 0; i < places.length; i++) {
      for (let j = i + 1; j < places.length; j++) {
        expect(Math.hypot(places[i].x - places[j].x, places[i].z - places[j].z)).toBeGreaterThan(diagonal);
      }
    }
    // a slim young tree standing right at each of its corners: a tall trunk, branches and leaves above the deck
    const corners = [deck.min.x, deck.max.x].flatMap((x) => [deck.min.z, deck.max.z].map((z) => ({ x, z })));
    for (const [k, corner] of corners.entries()) {
      const trunk = partBounds(part(`stage-linden-${k + 1}-trunk`));
      expect(part(`stage-linden-${k + 1}-trunk`).material).toBe("barkBrown");
      expect(
        Math.hypot((trunk.min.x + trunk.max.x) / 2 - corner.x, (trunk.min.z + trunk.max.z) / 2 - corner.z),
      ).toBeLessThan(8);
      expect(trunk.min.x).toBeGreaterThanOrEqual(deck.min.x);
      expect(trunk.max.x).toBeLessThanOrEqual(deck.max.x);
      expect(trunk.min.z).toBeGreaterThanOrEqual(deck.min.z);
      expect(trunk.max.z).toBeLessThanOrEqual(deck.max.z);
      expect(trunk.min.y).toBeCloseTo(deck.max.y, 1);
      expect(trunk.max.y - deck.max.y).toBeGreaterThan(250);
      const tree = group(`stage-linden-${k + 1}-`);
      expect(tree.max.y - deck.max.y).toBeGreaterThan(320);
      expect(tree.max.y - deck.max.y).toBeLessThan(420);
      expect(tree.max.x - tree.min.x).toBeGreaterThan(100);
      expect(
        FESTIVAL_PARTS.filter((p) => p.name.startsWith(`stage-linden-${k + 1}-branch-`)).length,
      ).toBeGreaterThanOrEqual(3);
      // leafy fronds: many single leaves along the branches, turned every way, no round balls
      const leaves = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`stage-linden-${k + 1}-leaf-`));
      expect(leaves.length).toBeGreaterThanOrEqual(60);
      for (const leaf of leaves) {
        expect(leaf.material).toBe("lindenLeaves");
        expect(leaf.kind === "flat" || leaf.kind === "section" || leaf.kind === "profile").toBe(true);
        const b = partBounds(leaf);
        expect(Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z)).toBeLessThan(12);
      }
      expect(new Set(leaves.map((leaf) => leaf.kind)).size).toBe(3);
      expect(FESTIVAL_PARTS.some((p) => p.name.startsWith(`stage-linden-${k + 1}-leaves-`))).toBe(false);
      // on the deck, inside the tent
      expect(tree.min.x).toBeGreaterThan(tent.min.x);
      expect(tree.max.x).toBeLessThan(tent.max.x);
      expect(tree.min.z).toBeGreaterThan(tent.min.z);
    }
  });

  it("stacks four speakers at each front corner of the stage, mirrored: two bass boxes, two wedges on them tilted towards the hall", () => {
    const deck = partBounds(part("stage-deck"));
    const middle = (deck.min.x + deck.max.x) / 2;
    expect(FESTIVAL_PARTS.some((p) => /^stage-speaker-\d$/.test(p.name))).toBe(false);
    const stacks = ["left", "right"].map((side) => group(`stage-speaker-${side}-`));
    // mirrored about the stage's middle
    expect(stacks[0].min.x - deck.min.x).toBeCloseTo(deck.max.x - stacks[1].max.x, 1);
    for (const axis of ["y", "z"] as const) {
      expect(stacks[0].min[axis]).toBeCloseTo(stacks[1].min[axis], 1);
      expect(stacks[0].max[axis]).toBeCloseTo(stacks[1].max[axis], 1);
    }
    expect(stacks[0].max.x).toBeLessThan(middle);
    for (const [k, side] of ["left", "right"].entries()) {
      const stack = stacks[k];
      // on the deck, at its front edge, near its side, clear of the flower bed and the linden trees
      expect(stack.min.y).toBeCloseTo(deck.max.y, 1);
      expect(stack.max.z).toBeLessThanOrEqual(deck.max.z);
      expect(deck.max.z - stack.max.z).toBeLessThan(30);
      // right out at the side, the tree at the corner beside it
      expect(Math.min(stack.min.x - deck.min.x, deck.max.x - stack.max.x)).toBeLessThan(25);
      expect(stack.max.y - deck.max.y).toBeGreaterThan(230);
      expect(stack.max.y - deck.max.y).toBeLessThan(290);
      expect(overlap(stack, group(`stage-flowers-${side}-`))).toBe(false);
      for (const n of [1, 2, 3, 4]) expect(overlap(stack, partBounds(part(`stage-linden-${n}-trunk`)))).toBe(false);
      // the trees' branches and leaves clear of the speakers
      const speakerParts = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`stage-speaker-${side}-`)).map(partBounds);
      for (const leafy of FESTIVAL_PARTS.filter((p) => p.name.startsWith("stage-linden-"))) {
        const b = partBounds(leafy);
        for (const box of speakerParts) {
          expect(overlap(b, box) && b.min.y < box.max.y && box.min.y < b.max.y, leafy.name).toBe(false);
        }
      }
      // a small speaker on the deck beside the stack, on its inner side, lower than it, turned towards the middle
      const monitor = part(`stage-speaker-${side}-monitor`);
      expect(monitor.material).toBe("black");
      if (monitor.kind !== "flat") throw new Error("the small speaker is not turned");
      const small = partBounds(monitor);
      const towards = Math.sign(middle - (stack.min.x + stack.max.x) / 2);
      const [lowBox] = [1].map((n) => partBounds(part(`stage-speaker-${side}-bass-${n}`)));
      expect(small.min.y).toBeCloseTo(deck.max.y, 1);
      expect(small.max.y - deck.max.y).toBeGreaterThan(50);
      expect(small.max.y - deck.max.y).toBeLessThan(lowBox.max.y - deck.max.y + 30);
      expect(overlap(small, lowBox)).toBe(false);
      const inner = towards > 0 ? small.min.x - lowBox.max.x : lowBox.min.x - small.max.x;
      expect(inner).toBeGreaterThan(0);
      expect(inner).toBeLessThan(20);
      // its front (the edge furthest towards the hall) faces the middle: its front corners lean that way
      const corners = [...monitor.outline].sort((a, b) => b.z - a.z);
      const [c1, c2] = corners;
      const normal = { x: -(c2.z - c1.z), z: c2.x - c1.x };
      const facing = Math.sign(normal.z) * normal.x;
      expect(facing * towards).toBeGreaterThan(0);
      expect(part(`stage-speaker-${side}-monitor-grille`).material).toBe("charcoal");
      // two black bass boxes, the same, one on the other, a grille on each front
      const bass = [1, 2].map((n) => part(`stage-speaker-${side}-bass-${n}`));
      const [low, high] = bass.map(partBounds);
      for (const box of bass) expect(box.material).toBe("black");
      expect(low.min.y).toBeCloseTo(deck.max.y, 1);
      expect(high.min.y).toBeCloseTo(low.max.y, 1);
      expect(high.max.x - high.min.x).toBeCloseTo(low.max.x - low.min.x, 5);
      expect(low.max.x - low.min.x).toBeGreaterThan(90);
      // tall for their width, as in the photo
      expect((low.max.y - low.min.y) / (low.max.x - low.min.x)).toBeGreaterThan(0.6);
      // two wedges on them, shaped other than the boxes: taller at the front than at the back, tilted down
      // towards the hall, the upper one more, one on the other
      const tilts = [1, 2].map((n) => {
        const top = part(`stage-speaker-${side}-top-${n}`);
        expect(top.kind).toBe("profile");
        expect(top.material).toBe("black");
        if (top.kind !== "profile") throw new Error("no wedge");
        const byDepth = [...top.outline].sort((a, b) => b.z - a.z);
        const [f1, f2] = byDepth;
        const [b1, b2] = byDepth.slice(-2);
        const front = Math.hypot(f1.z - f2.z, f1.y - f2.y);
        const back = Math.hypot(b1.z - b2.z, b1.y - b2.y);
        expect(front).toBeGreaterThan(back + 5);
        expect(front / (partBounds(top).max.x - partBounds(top).min.x)).toBeGreaterThan(0.45);
        // held at the back, in the middle, by a metal pin down to the box below (else it would tip backwards)
        const pin = part(`stage-speaker-${side}-top-${n}-pin`);
        expect(pin.material).toBe("chrome");
        if (pin.kind !== "tube") throw new Error("no pin");
        const [foot, head] = pin.points;
        const wedge = partBounds(top);
        expect(foot.x).toBeCloseTo((wedge.min.x + wedge.max.x) / 2, 1);
        expect(head.y - foot.y).toBeGreaterThan(3);
        expect(foot.z).toBeLessThan((wedge.min.z + wedge.max.z) / 2);
        const below =
          n === 1 ? partBounds(part(`stage-speaker-${side}-bass-2`)) : partBounds(part(`stage-speaker-${side}-top-1`));
        if (n === 1) expect(foot.y).toBeCloseTo(below.max.y, 1);
        expect(foot.y).toBeGreaterThan(below.min.y);
        expect(head.y).toBeLessThan(wedge.max.y);
        // the front face leaning forward at its top: its top further towards the hall than its bottom
        const [faceTop, faceBottom] = f1.y > f2.y ? [f1, f2] : [f2, f1];
        expect(faceTop.z).toBeGreaterThan(faceBottom.z);
        expect(partBounds(part(`stage-speaker-${side}-top-${n}-grille`))).toBeTruthy();
        return Math.atan2(faceTop.z - faceBottom.z, faceTop.y - faceBottom.y);
      });
      expect(tilts[0]).toBeGreaterThan(0.05);
      expect(tilts[1]).toBeGreaterThan(tilts[0] + 0.05);
      const tops = [1, 2].map((n) => partBounds(part(`stage-speaker-${side}-top-${n}`)));
      expect(tops[0].min.y).toBeCloseTo(high.max.y, 1);
      // the upper one resting on the lower one's front edge
      expect(tops[1].min.y).toBeCloseTo(tops[0].max.y, 1);
      for (const n of [1, 2]) {
        const grille = part(`stage-speaker-${side}-bass-${n}-grille`);
        expect(grille.material).toBe("charcoal");
        expect(partBounds(grille).max.z).toBeGreaterThan(partBounds(bass[n - 1]).max.z);
      }
    }
  });

  it("builds the stage of dark boards in an aluminum frame on legs, railed at the back and sides, open at the front but for a piece by each speaker stack", () => {
    const deck = partBounds(part("stage-deck"));
    expect(part("stage-deck").material).toBe("metal");
    // single elements of about 2 × 1 m, their dark boards side by side covering the deck but for thin seams
    const boards = FESTIVAL_PARTS.filter((p) => p.name.startsWith("stage-deck-board-"));
    expect(boards.length).toBeGreaterThanOrEqual(20);
    let covered = 0;
    for (const board of boards) {
      expect(board.material).toBe("stageBoard");
      const b = partBounds(board);
      expect(b.max.x - b.min.x).toBeGreaterThan(150);
      expect(b.max.x - b.min.x).toBeLessThan(250);
      expect(b.max.z - b.min.z).toBeGreaterThan(80);
      expect(b.max.z - b.min.z).toBeLessThan(120);
      expect(b.max.y).toBeCloseTo(deck.max.y, 0);
      expect(b.min.x).toBeGreaterThanOrEqual(deck.min.x);
      expect(b.max.x).toBeLessThanOrEqual(deck.max.x);
      expect(b.min.z).toBeGreaterThanOrEqual(deck.min.z);
      expect(b.max.z).toBeLessThanOrEqual(deck.max.z);
      covered += (b.max.x - b.min.x) * (b.max.z - b.min.z);
    }
    const area = (deck.max.x - deck.min.x) * (deck.max.z - deck.min.z);
    expect(covered / area).toBeGreaterThan(0.97);
    expect(covered / area).toBeLessThan(1);
    // the frame a narrow edge under them, the deck standing on aluminum legs (open beneath)
    expect(deck.max.y - deck.min.y).toBeLessThan(20);
    const legs = FESTIVAL_PARTS.filter((p) => p.name.startsWith("stage-deck-leg-"));
    expect(legs.length).toBeGreaterThanOrEqual(4);
    for (const leg of legs) {
      const b = partBounds(leg);
      expect(leg.material).toBe("metal");
      expect(b.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
      expect(b.max.y).toBeCloseTo(deck.min.y, 1);
      expect(b.min.x).toBeGreaterThanOrEqual(deck.min.x);
      expect(b.max.x).toBeLessThanOrEqual(deck.max.x);
    }
    // a black cloth along the front and the sides, hung straight on the outside of the frame from its top down to
    // the floor: nobody sees under the stage, its legs hidden
    for (const side of ["front", "left", "right"]) {
      const skirt = part(`stage-skirt-${side}`);
      const b = partBounds(skirt);
      expect(skirt.material).toBe("stageSkirt");
      expect(b.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
      expect(b.max.y).toBeCloseTo(deck.max.y, 1);
      if (side === "front") {
        expect(b.min.x).toBeCloseTo(deck.min.x, 0);
        expect(b.max.x).toBeCloseTo(deck.max.x, 0);
        expect(b.min.z).toBeCloseTo(deck.max.z, 1);
        expect(b.max.z - b.min.z).toBeLessThan(1);
      } else {
        expect(b.min.z).toBeCloseTo(deck.min.z, 0);
        expect(b.max.z).toBeCloseTo(deck.max.z, 0);
        if (side === "left") expect(b.max.x).toBeCloseTo(deck.min.x, 1);
        else expect(b.min.x).toBeCloseTo(deck.max.x, 1);
        expect(b.max.x - b.min.x).toBeLessThan(1);
      }
    }
    // the stairs at the sides built the same way: each step a dark board in an aluminum frame on legs, open beneath
    for (const side of ["left", "right"]) {
      const steps = FESTIVAL_PARTS.filter((p) => new RegExp(`^stage-stair-${side}-step-\\d+$`).test(p.name));
      expect(steps.length).toBeGreaterThanOrEqual(3);
      for (const step of steps) {
        const frame = partBounds(step);
        const board = part(`${step.name}-board`);
        const top = partBounds(board);
        expect(step.material).toBe("metal");
        expect(board.material).toBe("stageBoard");
        expect(frame.max.y - frame.min.y).toBeLessThan(15);
        expect(top.max.y).toBeGreaterThan(frame.max.y);
        expect(top.max.y - frame.max.y).toBeLessThan(1);
        expect(top.min.x).toBeGreaterThanOrEqual(frame.min.x);
        expect(top.max.x).toBeLessThanOrEqual(frame.max.x);
        const stepLegs = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`${step.name}-leg-`));
        expect(stepLegs.length).toBe(4);
        for (const leg of stepLegs) {
          expect(leg.material).toBe("metal");
          expect(partBounds(leg).min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
          expect(partBounds(leg).max.y).toBeCloseTo(frame.min.y, 1);
        }
      }
    }
    // an aluminum railing about 1 m high, just outside the deck's edge
    const rails = FESTIVAL_PARTS.filter((p) => p.name.startsWith("stage-railing-"));
    for (const rail of rails) expect(rail.material).toBe("metal");
    const railing = group("stage-railing-");
    expect(railing.max.y - deck.max.y).toBeGreaterThan(95);
    expect(railing.max.y - deck.max.y).toBeLessThan(110);
    const bounds = rails.map(partBounds);
    const outside = (b: Bounds): boolean =>
      b.max.x <= deck.min.x || b.min.x >= deck.max.x || b.max.z <= deck.min.z || b.min.z >= deck.max.z;
    expect(bounds.every(outside)).toBe(true);
    // along the whole back
    const back = bounds.filter((b) => b.max.z <= deck.min.z);
    expect(Math.min(...back.map((b) => b.min.x))).toBeLessThanOrEqual(deck.min.x);
    expect(Math.max(...back.map((b) => b.max.x))).toBeGreaterThanOrEqual(deck.max.x);
    // along both sides, from the back to the front, but open where the stairs come up
    for (const side of ["left", "right"]) {
      const along = bounds.filter((b) => (side === "left" ? b.max.x <= deck.min.x : b.min.x >= deck.max.x));
      expect(Math.min(...along.map((b) => b.min.z))).toBeLessThanOrEqual(deck.min.z);
      expect(Math.max(...along.map((b) => b.max.z))).toBeGreaterThanOrEqual(deck.max.z);
      const stair = group(`stage-stair-${side}-`);
      expect(along.some((b) => b.max.z > stair.min.z && b.min.z < stair.max.z)).toBe(false);
    }
    // at the front only a piece from each corner past the speaker stack and its monitor, the middle open
    const front = bounds.filter((b) => b.min.z >= deck.max.z);
    const stacks = { left: group("stage-speaker-left-"), right: group("stage-speaker-right-") };
    const flowers = { left: group("stage-flowers-left-"), right: group("stage-flowers-right-") };
    const pieces = {
      left: front.filter((b) => b.max.x < (deck.min.x + deck.max.x) / 2),
      right: front.filter((b) => b.min.x > (deck.min.x + deck.max.x) / 2),
    };
    expect(Math.max(...pieces.left.map((b) => b.max.x))).toBeGreaterThanOrEqual(stacks.left.max.x);
    expect(Math.max(...pieces.left.map((b) => b.max.x))).toBeLessThan(flowers.left.min.x);
    expect(Math.min(...pieces.right.map((b) => b.min.x))).toBeLessThanOrEqual(stacks.right.min.x);
    expect(Math.min(...pieces.right.map((b) => b.min.x))).toBeGreaterThan(flowers.right.max.x);
  });

  it("puts two wedge monitors on the stage's front edge, either side of the conductor, facing the orchestra", () => {
    const deck = partBounds(part("stage-deck"));
    const middle = (deck.min.x + deck.max.x) / 2;
    const podium = partBounds(part("stage-podium"));
    const wedges = [1, 2].map((n) => part(`stage-wedge-${n}`));
    const [a, b] = wedges.map(partBounds);
    // mirrored about the stage's middle, one on each side of the podium
    expect(a.max.x).toBeLessThan(podium.min.x);
    expect(b.min.x).toBeGreaterThan(podium.max.x);
    expect(middle - a.max.x).toBeCloseTo(b.min.x - middle, 1);
    expect(middle - a.max.x).toBeLessThan(150);
    for (const [k, wedge] of wedges.entries()) {
      const box = partBounds(wedge);
      expect(wedge.material).toBe("black");
      if (wedge.kind !== "profile") throw new Error("not a wedge");
      // low on the deck at its front edge, before the podium
      expect(box.min.y).toBeCloseTo(deck.max.y, 1);
      expect(box.max.y - deck.max.y).toBeLessThan(45);
      expect(box.max.z).toBeLessThanOrEqual(deck.max.z);
      expect(deck.max.z - box.max.z).toBeLessThan(40);
      expect(box.min.z).toBeGreaterThan(podium.max.z);
      expect(overlap(box, group("stage-flowers-left-"))).toBe(false);
      expect(overlap(box, group("stage-flowers-right-"))).toBe(false);
      expect(overlap(box, group("stage-flowers-middle-"))).toBe(false);
      expect(overlap(box, group("stage-music-stand-"))).toBe(false);
      // its slanted face towards the orchestra: high at the hall's side, low at the band's
      const top = wedge.outline.reduce((p, q) => (q.y > p.y ? q : p));
      expect(top.z).toBeGreaterThan((box.min.z + box.max.z) / 2);
      const grille = part(`stage-wedge-${k + 1}-grille`);
      expect(grille.material).toBe("charcoal");
      expect(grille.kind === undefined && (grille.tilt ?? 0)).toBeGreaterThan(0.3);
      expect(partBounds(grille).min.z).toBeLessThan(box.min.z + 10);
    }
  });

  it("hangs a lit emergency exit sign over both exits on the chicken grill's side (by the counter, by the stage), from the roof's first purlin up from the wall", () => {
    const tent = partBounds(part("tent-floor"));
    const stage = partBounds(part("stage-deck"));
    const grill = group("kitchen-chicken-grill-");
    const middleX = (tent.min.x + tent.max.x) / 2;
    // the exits: the tent's second field (by the counter) and its last but one (beside the stage)
    const fields = {
      counter: { near: tent.max.z - 500, far: tent.max.z - 1000 },
      stage: { near: tent.min.z + 1000, far: tent.min.z + 500 },
    };
    expect(FESTIVAL_PARTS.some((p) => /^exit-sign-(left|right)/.test(p.name))).toBe(false);
    for (const side of ["counter", "stage"] as const) {
      const sign = partBounds(part(`exit-sign-${side}`));
      const face = part(`exit-sign-${side}-face`);
      const purlin = partBounds(part("tent-purlin-right-1"));
      expect(face.material).toBe("exitSign");
      // on the chicken grill's side of the tent
      expect(Math.sign(sign.min.x - middleX)).toBe(Math.sign(grill.min.x - middleX));
      // under the purlin, hanging from it on two wires
      expect(sign.max.y).toBeLessThan(purlin.min.y);
      expect(purlin.min.y - sign.max.y).toBeLessThan(40);
      expect((sign.min.x + sign.max.x) / 2).toBeCloseTo((purlin.min.x + purlin.max.x) / 2, 0);
      expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith(`exit-sign-${side}-wire-`)).length).toBe(2);
      // over the exit's field, across it
      const z = (sign.min.z + sign.max.z) / 2;
      expect(z).toBeLessThan(fields[side].near);
      expect(z).toBeGreaterThan(fields[side].far);
      expect(sign.max.z - sign.min.z).toBeGreaterThan(sign.max.x - sign.min.x);
      // its lit face towards the tent's middle
      const f = partBounds(face);
      expect(f.max.x).toBeLessThanOrEqual(sign.min.x + 0.01);
      expect(Math.sign((f.min.x + f.max.x) / 2 - middleX)).toBe(1);
    }
    // the one by the stage beside it
    const byStage = partBounds(part("exit-sign-stage"));
    expect(byStage.max.z).toBeGreaterThan(stage.min.z);
    expect(byStage.min.z).toBeLessThan(stage.max.z);
  });

  it("hangs steel cables with wooden signs over the food counter and the drinks bar", () => {
    const tent = partBounds(part("tent-floor"));
    const counterFront = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-top-"))).min.z;
    // over the food counter: across the tent from post to post, up at the binder
    const cable = partBounds(part("counter-cable"));
    expect(cable.min.x - tent.min.x).toBeLessThan(25);
    expect(tent.max.x - cable.max.x).toBeLessThan(25);
    expect(cable.min.y - FESTIVAL_FLOOR).toBeGreaterThan(250);
    expect(Math.abs((cable.min.z + cable.max.z) / 2 - counterFront)).toBeLessThan(15);
    const sign = (name: string): Bounds => partBounds(part(`sign-${name}`));
    const counter = group("counter-");
    for (const name of ["chicken", "food", "register", "dishes"]) {
      const b = sign(name);
      // a plain wooden board, its lettering only on the customers' side (towards the hall, -z)
      expect(part(`sign-${name}`).material).toBe("signWood");
      const face = part(`sign-${name}-face`);
      expect(face.material).toBe(`sign${name[0].toUpperCase()}${name.slice(1)}`);
      expect(partBounds(face).max.z).toBeLessThanOrEqual(b.min.z + 0.01);
      // hanging below the cable, well above heads, over the counter's line
      expect(b.max.y).toBeLessThan(cable.min.y);
      expect(b.min.y - FESTIVAL_FLOOR).toBeGreaterThan(180);
      expect(b.min.z).toBeLessThan(cable.max.z + 5);
      expect(b.max.z).toBeGreaterThan(cable.min.z - 5);
      // hung from the cable on two wires
      expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith(`sign-${name}-wire-`)).length).toBe(2);
    }
    const middle = (b: Bounds): number => (b.min.x + b.max.x) / 2;
    // "1/2 Hähnchen" right, "Essen" in the middle of the food, "Kasse" over the register,
    // "Geschirrrückgabe" over the table beside the dish trailer
    expect(middle(sign("chicken"))).toBeGreaterThan(middle(sign("food")));
    expect(middle(sign("food"))).toBeGreaterThan(middle(sign("register")));
    expect(sign("chicken").max.x).toBeLessThanOrEqual(counter.max.x);
    expect(Math.abs(middle(sign("register")))).toBeLessThan(BEER_TABLE_LENGTH / 2);
    const trailer = group("dish-trailer-body-");
    expect(middle(sign("dishes"))).toBeGreaterThan(trailer.max.x);
    expect(middle(sign("dishes"))).toBeLessThan(middle(sign("register")));
    // over the drinks bar no cable: its signs (drinks and, towards the taps, beer and glasses) hang further
    // back, where the tube lights are, each on two cords from the purlin the lights are under
    expect(FESTIVAL_PARTS.some((p) => p.name === "bar-cable")).toBe(false);
    const barTables = copies("bar-table");
    const light = partBounds(part("tube-light-drinks"));
    const lightPurlin = FESTIVAL_PARTS.filter((p) => p.name.startsWith("tent-purlin-"))
      .map(partBounds)
      .filter((p) => p.min.x < light.max.x && p.max.x > light.min.x)[0];
    for (const name of ["drinks", "beer", "glasses"]) {
      const b = sign(name);
      // beside the lights towards the hall, below them, well above heads
      expect(b.min.x).toBeGreaterThanOrEqual(light.max.x);
      expect(b.min.x - light.max.x).toBeLessThan(2);
      expect(b.max.y).toBeLessThan(light.min.y - 20);
      expect(b.min.y - FESTIVAL_FLOOR).toBeGreaterThan(180);
      const cords = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`sign-${name}-wire-`));
      expect(cords.length).toBe(2);
      for (const cord of cords) {
        if (cord.kind !== "tube") throw new Error("the cord is no tube");
        expect(cord.material).toBe("cord");
        // from the board straight up and into the purlin
        expect(cord.points[0].y).toBeCloseTo(b.max.y, 5);
        const end = cord.points[cord.points.length - 1];
        expect(end.x).toBeGreaterThan(lightPurlin.min.x);
        expect(end.x).toBeLessThan(lightPurlin.max.x);
        expect(end.y).toBeGreaterThan(lightPurlin.min.y);
        expect(end.y).toBeLessThan(lightPurlin.max.y);
      }
      expect(b.max.z - b.min.z).toBeGreaterThan(b.max.x - b.min.x);
      // lettered only on the guests' side (towards the hall, +x)
      expect(part(`sign-${name}`).material).toBe("signWood");
      expect(partBounds(part(`sign-${name}-face`)).min.x).toBeGreaterThanOrEqual(b.max.x - 0.01);
    }
    expect(sign("beer").max.z).toBeLessThan(sign("drinks").min.z);
    expect(Math.abs(sign("beer").max.z - group("bar-tap-").max.z)).toBeLessThan(300);
    // beside the beer, over the bar's last table by the wooden bar: "Gläserrückgabe", no drinks on that table
    const glasses = partBounds(part("sign-glasses"));
    expect(part("sign-glasses").material).toBe("signWood");
    expect(part("sign-glasses-face").material).toBe("signGlasses");
    expect(glasses.max.z).toBeLessThan(sign("beer").min.z);
    const lastTable = barTables.reduce((a, b) => (b.min.z < a.min.z ? b : a));
    // the three signs evenly between the binders' posts (5 m apart, the bar's first at 476.1 - 1000): the
    // drinks' in the middle of the bar's first field, the beer's and the glasses' at the thirds of its second
    const signAt = (name: string): number => (sign(name).min.z + sign(name).max.z) / 2;
    const firstPost = 476.1 - 1000;
    expect(signAt("drinks")).toBeCloseTo(firstPost - 250, 5);
    // (the beer's a little back towards its table, clear of the post)
    expect(signAt("beer")).toBeCloseTo(firstPost - 500 - 500 / 3 + 80, 5);
    expect(sign("beer").max.z).toBeLessThan(firstPost - 500 - 30);
    // the beer standing ready under its sign (the one serving it stands behind it), still on its own table
    const beers = modelBounds(FESTIVAL_PARTS.filter((p) => /^bar-drink-\d+-\d+-beer$/.test(p.name)));
    expect(Math.abs((beers.min.z + beers.max.z) / 2 - signAt("beer"))).toBeLessThan(20);
    expect(beers.min.z).toBeGreaterThan(lastTable.max.z);
    expect(signAt("glasses")).toBeCloseTo(firstPost - 500 - 1000 / 3, 5);
    // (the glasses' still by the bar's last table, towards the wooden bar)
    expect(Math.abs(signAt("glasses") - (lastTable.min.z + lastTable.max.z) / 2)).toBeLessThan(150);
    const ready = FESTIVAL_PARTS.filter((p) => p.name.startsWith("bar-drink-")).map(partBounds);
    expect(ready.length).toBeGreaterThan(0);
    for (const d of ready) expect(d.min.z).toBeGreaterThan(lastTable.max.z);
  });

  it("cooks behind the counter: a chicken grill behind the chicken, a grill and a fryer behind the food", () => {
    const chair = partBounds(part("chair-seat"));
    const tent = partBounds(part("tent-floor"));
    const chicken = group("kitchen-chicken-grill-");
    const grill = group("kitchen-grill-");
    const fryer = group("kitchen-fryer-");
    for (const b of [chicken, grill, fryer]) {
      expect(b.min.z).toBeGreaterThan(chair.max.z);
      expect(b.max.z).toBeLessThan(tent.max.z);
      expect(b.min.y).toBeGreaterThanOrEqual(FESTIVAL_FLOOR - 0.01);
    }
    const sign = (name: string): number => {
      const b = partBounds(part(`sign-${name}`));
      return (b.min.x + b.max.x) / 2;
    };
    // turned along the side wall right of the chicken, in front of its window
    expect(tent.max.x - chicken.max.x).toBeLessThan(40);
    expect(chicken.max.z - chicken.min.z).toBeGreaterThan(chicken.max.x - chicken.min.x);
    // in the first field (by the end wall)
    expect(Math.abs((chicken.min.z + chicken.max.z) / 2 - (tent.max.z - 250))).toBeLessThan(60);
    expect(sign("chicken")).toBeLessThan(chicken.min.x);
    // the grill and the fryer behind the counter, between the registers and the chicken grill (their places in
    // the white tables' E: see there)
    for (const b of [grill, fryer]) {
      expect((b.min.x + b.max.x) / 2).toBeGreaterThan(sign("register"));
      expect(b.max.x).toBeLessThan(chicken.min.x);
    }
    // the chicken grill in detail (as in the photo): a tall stainless cabinet on castors, a plain side and a
    // control column with gas knobs, a drip tray, a hood with a sloping roof
    const grillPart = (name: string): BoxPart[] =>
      FESTIVAL_PARTS.filter((p) => p.name.startsWith(`kitchen-chicken-grill-${name}`));
    for (const name of ["side", "control", "knob-", "castor-", "drip-tray", "hood", "hood-roof", "back"]) {
      expect(grillPart(name).length, name).toBeGreaterThan(0);
    }
    for (const name of ["base", "side", "control", "hood", "hood-roof"]) {
      for (const p of grillPart(name)) expect(p.material).toBe("stainless");
    }
    // no doors, no glass, no motor box
    for (const name of ["door-", "glass-", "motor"]) expect(grillPart(name).length, name).toBe(0);
    // the flue pipe from the hood's top: up, round an elbow and out through the side wall
    const flue = part("kitchen-chicken-grill-flue");
    if (flue.kind !== "tube") throw new Error("the flue is no tube");
    expect(flue.material).toBe("stainless");
    const hoodTop = partBounds(part("kitchen-chicken-grill-hood-roof")).max.y;
    const foot = flue.points[0];
    const mouth = flue.points[flue.points.length - 1];
    expect(foot.y).toBeCloseTo(hoodTop, 5);
    expect(mouth.y - hoodTop).toBeGreaterThan(30);
    expect(mouth.x).toBeGreaterThan(tent.max.x + 10);
    expect(mouth.z).toBeCloseTo(foot.z, 5);
    expect(mouth.y + flue.radius).toBeLessThan(FESTIVAL_FLOOR + 290);
    // straight through the wall's canvas: no opening cut into it, the panel all in one
    const sheets = repeat("tent-wall-half").parts.filter((p) => p.name === "tent-wall-sheet");
    expect(sheets.length).toBe(1);
    expect("holes" in sheets[0]).toBe(false);
    // taller than a man, the roof narrowing towards its top

    const roof = part("kitchen-chicken-grill-hood-roof");
    if (roof.kind !== "section") throw new Error("the roof is no section");
    const roofTop = Math.max(...roof.outline.map((q) => q.y));
    const widthAt = (y: number): number => {
      const xs = roof.outline.filter((q) => Math.abs(q.y - y) < 0.01).map((q) => q.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(widthAt(roofTop)).toBeLessThan(widthAt(Math.min(...roof.outline.map((q) => q.y))) - 20);
    expect(partBounds(roof).max.y - FESTIVAL_FLOOR).toBeGreaterThan(190);
    expect(partBounds(roof).max.y - FESTIVAL_FLOOR).toBeLessThan(230);
    // seven spits one above the other, a gas knob for each on the control column, at its height; the
    // opening between the plain side and the column
    expect(FESTIVAL_SPITS.length).toBe(7);
    const control = partBounds(part("kitchen-chicken-grill-control"));
    const plain = partBounds(part("kitchen-chicken-grill-side"));
    const knobs = grillPart("knob-").map(partBounds);
    expect(knobs.length).toBe(FESTIVAL_SPITS.length);
    FESTIVAL_SPITS.forEach((spit, k) => {
      expect((knobs[k].min.y + knobs[k].max.y) / 2).toBeCloseTo(spit.axis.y, 5);
      expect(knobs[k].min.z).toBeGreaterThan(control.min.z);
      expect(knobs[k].max.z).toBeLessThan(control.max.z);
      expect(knobs[k].max.x).toBeCloseTo(control.min.x, 5);
      const b = modelBounds(spit.parts);
      expect(b.min.z).toBeGreaterThanOrEqual(plain.max.z);
      expect(b.max.z).toBeLessThanOrEqual(control.min.z);
      // six chickens on each
      expect(spit.parts.filter((q) => q.name.endsWith("-body")).length).toBe(6);
      if (k > 0) expect(spit.axis.y).toBeGreaterThan(FESTIVAL_SPITS[k - 1].axis.y + 15);
    });
    // no bars across the opening; the spits staggered: one further to the front, the next further back, and so on
    expect(grillPart("bar-").length).toBe(0);
    const depth = (control.min.x + control.max.x) / 2;
    FESTIVAL_SPITS.forEach((spit, k) => {
      expect(Math.abs(spit.axis.x - depth)).toBeGreaterThan(5);
      if (k > 0) expect(Math.sign(spit.axis.x - depth)).toBe(-Math.sign(FESTIVAL_SPITS[k - 1].axis.x - depth));
    });
    // foil at its back
    expect(part("kitchen-chicken-grill-back").material).toBe("steelSheet");
    // chickens on spits along it that turn slowly (drawn apart from the rest, so they can turn)
    for (const spit of FESTIVAL_SPITS) {
      const rod = spit.parts.find((q) => q.name.endsWith("-rod"));
      if (rod?.kind !== "cylinder") throw new Error("a spit without its rod");
      expect(rod.axis).toBe("z");
      expect(rod.position.x).toBeCloseTo(spit.axis.x, 5);
      expect(rod.position.y).toBeCloseTo(spit.axis.y, 5);
      const chickens = spit.parts.filter((q) => q.name.includes("-chicken-"));
      expect(chickens.length).toBeGreaterThanOrEqual(3 * 4);
      // inside the grill, between its ends
      const b = modelBounds(spit.parts);
      expect(b.min.z).toBeGreaterThan(chicken.min.z);
      expect(b.max.z).toBeLessThan(chicken.max.z);
      expect(b.min.x).toBeGreaterThan(chicken.min.x);
      expect(b.max.x).toBeLessThan(chicken.max.x);
      // legs and wings on one side, so the turning shows
      const middleX = (b.min.x + b.max.x) / 2;
      expect(Math.abs(middleX - spit.axis.x) + Math.abs((b.min.y + b.max.y) / 2 - spit.axis.y)).toBeGreaterThan(0.3);
    }
    // slowly: one turn in a few seconds
    expect(FESTIVAL_SPIN).toBeGreaterThan(0.05);
    expect(FESTIVAL_SPIN).toBeLessThan(0.3);
    // two big gas bottles beside it, joined at a changeover valve, one hose from it to the grill's back
    const bottles = [1, 2].map((k) => partBounds(part(`kitchen-gas-bottle-${k}`)));
    // yellow, their collars too
    for (const k of [1, 2]) {
      expect(part(`kitchen-gas-bottle-${k}`).material).toBe("pennantYellow");
      expect(part(`kitchen-gas-bottle-${k}-collar`).material).toBe("pennantYellow");
    }
    for (const b of bottles) {
      expect(b.max.y - b.min.y).toBeGreaterThan(110);
      expect(b.max.y - b.min.y).toBeLessThan(150);
      expect(b.max.x - b.min.x).toBeGreaterThan(28);
      expect(b.min.y).toBeCloseTo(WOODEN_FLOOR, 1);
      expect(overlap(b, chicken)).toBe(false);
      // beside it, but well away from its heat
      const away = Math.min(Math.abs(b.min.z - chicken.max.z), Math.abs(chicken.min.z - b.max.z));
      expect(away).toBeGreaterThan(50);
      expect(away).toBeLessThan(130);
    }
    const hose = (name: string): readonly Vec3[] => {
      const found = part(name);
      if (found.kind !== "tube") throw new Error(`${name} is no tube`);
      return found.points;
    };
    const changeover = partBounds(part("kitchen-gas-changeover"));
    const near = (q: Vec3, b: Bounds): boolean =>
      q.x > b.min.x - 3 &&
      q.x < b.max.x + 3 &&
      q.y > b.min.y - 3 &&
      q.y < b.max.y + 3 &&
      q.z > b.min.z - 3 &&
      q.z < b.max.z + 3;
    for (const k of [1, 2]) {
      const points = hose(`kitchen-gas-hose-${k}`);
      expect(near(points[0], partBounds(part(`kitchen-gas-bottle-${k}-valve`)))).toBe(true);
      expect(near(points[points.length - 1], changeover)).toBe(true);
    }
    const toGrill = hose("kitchen-gas-hose-grill");
    expect(near(toGrill[0], changeover)).toBe(true);
    const end = toGrill[toGrill.length - 1];
    // at its back, towards the wall
    expect(end.x).toBeGreaterThan((chicken.min.x + chicken.max.x) / 2);
    expect(end.z).toBeGreaterThan(chicken.min.z);
    expect(end.z).toBeLessThan(chicken.max.z);
    // two fridges for the food against the tent's end wall
    for (const k of [1, 2]) {
      const fridge = partBounds(part(`kitchen-fridge-${k}`));
      expect(tent.max.z - fridge.max.z).toBeLessThan(15);
      expect(fridge.min.y).toBeCloseTo(WOODEN_FLOOR, 1);
      expect(fridge.max.y - fridge.min.y).toBeGreaterThan(170);
      expect(FESTIVAL_PARTS.some((q) => q.name === `kitchen-fridge-${k}-door`)).toBe(true);
      // clear of the gable's posts and their steel feet (the feet's concrete pads are level with the ground)
      for (const post of FESTIVAL_PARTS.filter(
        (q) => /^(tent-gable-post|post-foot-gable)-front-/.test(q.name) && !q.name.endsWith("-pad"),
      ).map(partBounds)) {
        expect(fridge.min.x >= post.max.x || fridge.max.x <= post.min.x).toBe(true);
      }
    }
    // the fire extinguisher sign on the end wall's post beside the fridges, on its side towards the hall
    const firePost = partBounds(part("tent-gable-post-front-2"));
    const fridges = group("kitchen-fridge-");
    expect(fridges.min.x - firePost.max.x).toBeGreaterThan(20);
    expect(fridges.min.x - firePost.max.x).toBeLessThan(60);
    const fireSign = partBounds(part("fire-sign"));
    const fireFace = part("fire-sign-face");
    expect(fireFace.material).toBe("fireSign");
    expect(fireSign.max.z).toBeCloseTo(firePost.min.z, 1);
    expect(partBounds(fireFace).max.z).toBeCloseTo(fireSign.min.z, 1);
    expect((fireSign.min.x + fireSign.max.x) / 2).toBeCloseTo((firePost.min.x + firePost.max.x) / 2, 1);
    expect(fireSign.max.x - fireSign.min.x).toBeCloseTo(fireSign.max.y - fireSign.min.y, 1);
    expect(fireSign.min.y - WOODEN_FLOOR).toBeGreaterThan(140);
    expect(fireSign.max.y - WOODEN_FLOOR).toBeLessThan(200);
    // under it two red extinguishers on the wooden floor, side by side before the post's foot
    const footPlate = partBounds(part("post-foot-gable-front-2-plate"));
    const extinguishers = [1, 2].map((k) => group(`fire-extinguisher-${k}`));
    for (const [k, all] of extinguishers.entries()) {
      const name = `fire-extinguisher-${k + 1}`;
      expect(part(name).material).toBe("tagRed");
      expect(all.min.y).toBeCloseTo(WOODEN_FLOOR, 1);
      expect(all.max.y - all.min.y).toBeGreaterThan(45);
      expect(all.max.y - all.min.y).toBeLessThan(65);
      expect(all.max.y).toBeLessThan(fireSign.min.y);
      expect(all.max.z).toBeLessThan(footPlate.min.z);
      expect(footPlate.min.z - all.max.z).toBeLessThan(15);
      expect(all.max.x).toBeLessThan(fridges.min.x);
      expect(all.min.x).toBeGreaterThan(firePost.min.x - 15);
      expect(all.max.x).toBeLessThan(firePost.max.x + 15);
      // the valve on top, lever and grip towards the hall, the hose down its outer side
      const body = partBounds(part(name));
      expect(partBounds(part(`${name}-valve`)).min.y).toBeCloseTo(body.max.y, 1);
      expect(partBounds(part(`${name}-lever`)).min.z).toBeLessThan(body.min.z + 1);
      expect(partBounds(part(`${name}-grip`)).max.y).toBeLessThan(partBounds(part(`${name}-lever`)).min.y);
      const hose = partBounds(part(`${name}-hose`));
      expect(k === 0 ? hose.min.x <= body.min.x : hose.max.x >= body.max.x).toBe(true);
      expect(part(`${name}-boot`).material).toBe("black");
    }
    expect(extinguishers[1].min.x).toBeGreaterThan(extinguishers[0].max.x);
    // sausages on the grate, fries in the fryer's baskets
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("kitchen-grill-sausage-")).length).toBeGreaterThan(3);
    // (one basket apart: it is shaken now and then)
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("kitchen-fryer-basket-")).length).toBe(1);
  });

  it("stands what is on the wooden floor on its top, not sunk into it: the tables, the kitchen, the bar, the helpers", () => {
    const boards = group("floor-boards-food-");
    expect(boards.max.y).toBeCloseTo(WOODEN_FLOOR, 5);
    // on the wooden floor one stands higher by it, on the gravel not
    expect(floorRise(0, 0)).toBeCloseTo(boards.max.y - FESTIVAL_FLOOR, 5);
    expect(FESTIVAL_BOX_RISE).toBeCloseTo(floorRise(0, 0), 5);
    const hall = repeat("beer-set").at[0];
    expect(floorRise(hall.x, hall.z)).toBe(0);
    // nothing over the wooden floor reaches down into it (but the tent's own parts and the floor's)
    const standing = FESTIVAL_PARTS.filter((p) => !/^(tent-|post-foot-|floor-boards-)/.test(p.name)).filter((p) => {
      const at = centre(partBounds(p));
      return floorRise(at.x, at.z) > 0;
    });
    expect(standing.length).toBeGreaterThan(1000);
    for (const p of standing) expect(partBounds(p).min.y, p.name).toBeGreaterThan(WOODEN_FLOOR - 0.01);
    // and what stands there stands on it: the box's table, the chair, the counter, the kitchen, the bar
    for (const name of [
      "table-leg-",
      "chair-leg-",
      "second-chair-leg-",
      "counter-1-leg-",
      "kitchen-fridge-1",
      "kitchen-gas-bottle-1",
      "wash-basin-cabinet",
      "bar-end-1-leg-",
    ]) {
      expect(group(name).min.y, name).toBeCloseTo(WOODEN_FLOOR, 1);
    }
    // what turns in the kitchen with it: the spits in the chicken grill, in its opening
    const grill = group("kitchen-chicken-grill-");
    for (const spit of FESTIVAL_SPITS) {
      expect(spit.axis.y).toBeGreaterThan(grill.min.y);
      expect(modelBounds(spit.parts).max.y).toBeLessThan(grill.max.y);
      expect(Math.abs(centre(modelBounds(spit.parts)).y - spit.axis.y)).toBeLessThan(2);
    }
    // the copies too: the tables and registers behind the counter and the bar on the floor, the hall's on the gravel
    for (const name of ["bar-table", "white-table", "white-side-table"]) {
      for (const at of repeat(name).at) expect(at.y, name).toBeCloseTo(FESTIVAL_BOX_RISE, 5);
    }
    for (const at of repeat("register").at) expect(at.y).toBeGreaterThan(FESTIVAL_BOX_RISE);
    for (const name of ["beer-set", "corner-bench", "tent-wall-half"]) {
      for (const at of repeat(name).at) expect(at.y, name).toBe(0);
    }
    // the people: the helpers behind the counter and the bar on the floor, the guests and the customers not
    for (const name of ["helper", "helper-serving"]) {
      for (const at of repeat(name, FESTIVAL_PEOPLE_REPEATS).at) expect(at.y, name).toBeCloseTo(FESTIVAL_BOX_RISE, 5);
    }
    for (const name of ["guest-1", "customer"]) {
      for (const at of repeat(name, FESTIVAL_PEOPLE_REPEATS).at) expect(at.y, name).toBe(0);
    }
    // the waste bin before the wooden bar in the hall, on the gravel, all of it
    expect(group("bar-waste-bin-").min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
    expect(partBounds(part("bar-waste-bin-lid")).max.y).toBeLessThan(
      partBounds(part("bar-waste-bin-rim-back")).max.y + 10,
    );
  });

  it("serves the dishes on the counter on plates and in fries trays, not in chafing dishes", () => {
    expect(FESTIVAL_PARTS.some((p) => /^food-\d+-(dish|lid)-/.test(p.name))).toBe(false);
    const sign = (name: string): Bounds => partBounds(part(`sign-${name}`));
    const plates = FESTIVAL_PARTS.filter((p) => /^food-\d+-plate-\d+$/.test(p.name)).map(partBounds);
    expect(plates.length).toBe(4);
    for (const plate of plates) expect(plate.min.y).toBeGreaterThanOrEqual(0);
    // half chickens under their sign, sausages and fries trays under "Essen"
    const chickens = FESTIVAL_PARTS.filter((p) => /^food-\d+-chicken-\d+$/.test(p.name)).map(partBounds);
    expect(chickens.length).toBeGreaterThan(1);
    for (const c of chickens) expect(c.min.x).toBeGreaterThan(sign("food").max.x);
    expect(FESTIVAL_PARTS.filter((p) => /^food-\d+-sausage-\d+$/.test(p.name)).length).toBeGreaterThan(1);
    const trays = FESTIVAL_PARTS.filter((p) => /^food-\d+-tray-\d+$/.test(p.name)).map(partBounds);
    expect(trays.length).toBeGreaterThan(1);
    for (const t of trays) expect(t.max.x).toBeLessThan(sign("chicken").min.x);
  });

  it("keeps only a little ready before each of those serving: two dishes, a few bottles, three beers", () => {
    // (nobody serves food right beside the registers: nothing stands ready on the table next to the box's)
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("food-1-"))).toBe(false);
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("food-2-"))).toBe(true);
    // two dishes at a served table, none at the others: two tables of the food, one of the chicken
    const dishesAt = new Map<string, number>();
    for (const p of FESTIVAL_PARTS) {
      const found = /^food-(\d+)-(plate|tray)-\d+$/.exec(p.name);
      if (found) dishesAt.set(found[1], (dishesAt.get(found[1]) ?? 0) + 1);
    }
    expect([...dishesAt.values()]).toEqual([2, 2, 2]);
    expect(FESTIVAL_PARTS.filter((p) => /^food-\d+-chicken-\d+$/.test(p.name)).length).toBe(2);
    // each table's two close together in its middle, before the one serving there
    for (const table of dishesAt.keys()) {
      const top = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith(`counter-${table}-top-`)));
      const dishes = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith(`food-${table}-`)));
      expect(Math.abs((dishes.min.x + dishes.max.x) / 2 - (top.min.x + top.max.x) / 2)).toBeLessThan(5);
      expect(dishes.max.x - dishes.min.x).toBeLessThan(80);
    }
    // at the bar: a few bottles on each of the two tables with the drinks, three beers on one table
    const readyAt = new Map<string, string[]>();
    for (const p of FESTIVAL_PARTS) {
      const found = /^bar-drink-(\d+)-\d+-(beer|drink)$/.exec(p.name);
      if (found) readyAt.set(found[1], [...(readyAt.get(found[1]) ?? []), p.material]);
    }
    const ready = [...readyAt.values()];
    const bottles = ready.filter((materials) => !materials.includes("beer"));
    const beers = ready.filter((materials) => materials.includes("beer"));
    expect(bottles.length).toBe(2);
    for (const materials of bottles) {
      expect(materials.length).toBeGreaterThanOrEqual(3);
      expect(materials.length).toBeLessThanOrEqual(5);
    }
    expect(beers.map((materials) => materials.length)).toEqual([3]);
  });

  it("keeps plates of chicken warm under a food warmer on the white table by the chicken grill", () => {
    const warmer = group("kitchen-warmer-");
    const table = copies("white-side-table").reduce((a, b) => (b.max.x > a.max.x ? b : a));
    // on the table, within its top
    expect(warmer.min.y).toBeCloseTo(table.max.y, 5);
    expect(warmer.min.x).toBeGreaterThan(table.min.x);
    expect(warmer.max.x).toBeLessThan(table.max.x);
    expect(warmer.min.z).toBeGreaterThan(table.min.z);
    expect(warmer.max.z).toBeLessThan(table.max.z);
    // stainless, its heat lamps lit under the hood
    const hood = partBounds(part("kitchen-warmer-hood"));
    expect(part("kitchen-warmer-hood").material).toBe("stainless");
    const lamps = FESTIVAL_PARTS.filter((p) => p.name.startsWith("kitchen-warmer-lamp-"));
    expect(lamps.length).toBe(2);
    for (const lamp of lamps) {
      expect(lamp.material).toBe("bulb");
      expect(partBounds(lamp).max.y).toBeCloseTo(hood.min.y, 5);
    }
    // some plates of half chickens under it, side by side, clear of the lamps
    const plates = FESTIVAL_PARTS.filter((p) => /^kitchen-warmer-plate-\d+$/.test(p.name)).map(partBounds);
    const chickens = FESTIVAL_PARTS.filter((p) => /^kitchen-warmer-chicken-\d+$/.test(p.name)).map(partBounds);
    expect(plates.length).toBeGreaterThanOrEqual(3);
    expect(chickens.length).toBe(plates.length);
    plates.sort((a, b) => a.min.z - b.min.z);
    for (let k = 1; k < plates.length; k++) expect(plates[k].min.z).toBeGreaterThan(plates[k - 1].max.z);
    for (const c of chickens) {
      expect(c.max.y).toBeLessThan(hood.min.y - 10);
      expect(c.min.z).toBeGreaterThan(warmer.min.z);
      expect(c.max.z).toBeLessThan(warmer.max.z);
    }
  });

  it("leaves a few empty plates, and no glasses, on the table where the dishes come back", () => {
    const tarp = partBounds(part("return-tarp-top"));
    const plates = FESTIVAL_PARTS.filter((p) => /^return-plate-\d+$/.test(p.name)).map(partBounds);
    expect(plates.length).toBeGreaterThanOrEqual(3);
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("return-mug-"))).toBe(false);
    for (const b of plates) {
      expect(b.min.y).toBeGreaterThanOrEqual(tarp.max.y - 0.001);
      expect(b.min.x).toBeGreaterThan(tarp.min.x);
      expect(b.max.x).toBeLessThan(tarp.max.x);
      expect(b.min.z).toBeGreaterThan(tarp.min.z);
      expect(b.max.z).toBeLessThan(tarp.max.z);
    }
    // those on the tarp clear of each other (the others stacked on one of them)
    const lying = plates.filter((p) => p.min.y < tarp.max.y + 0.001);
    expect(lying.length).toBeGreaterThanOrEqual(2);
    for (const [i, a] of lying.entries()) {
      for (const b of lying.slice(i + 1)) expect(overlap(a, b)).toBe(false);
    }
  });

  it("makes the tap counter of metal, full mugs set down on it and empty ones by the taps", () => {
    const counter = partBounds(part("bar-tap-counter"));
    expect(part("bar-tap-counter").material).toBe("stainless");
    const glasses = (kind: string): Bounds[] =>
      FESTIVAL_PARTS.filter((p) => new RegExp(`^bar-tap-${kind}-[\\d-]+-glass$`).test(p.name)).map(partBounds);
    const full = glasses("full");
    const empty = glasses("empty");
    expect(full.length).toBeGreaterThanOrEqual(3);
    expect(empty.length).toBeGreaterThanOrEqual(2);
    expect(FESTIVAL_PARTS.filter((p) => /^bar-tap-full-\d+-beer$/.test(p.name)).length).toBe(full.length);
    expect(FESTIVAL_PARTS.some((p) => /^bar-tap-empty-[\d-]+-(beer|foam)$/.test(p.name))).toBe(false);
    // all standing on the counter, clear of each other and of the taps
    const taps = FESTIVAL_PARTS.filter((p) => /^bar-tap-\d+-(post|tray)$/.test(p.name)).map(partBounds);
    const all = [...full, ...empty];
    for (const [i, g] of all.entries()) {
      expect(g.min.y).toBeCloseTo(counter.max.y, 5);
      expect(g.min.x).toBeGreaterThan(counter.min.x);
      expect(g.max.x).toBeLessThan(counter.max.x);
      expect(g.min.z).toBeGreaterThan(counter.min.z);
      expect(g.max.z).toBeLessThan(counter.max.z);
      for (const other of [...all.slice(i + 1), ...taps]) expect(overlap(g, other)).toBe(false);
    }
    // the empty ones right beside a tap's tray
    const trays = FESTIVAL_PARTS.filter((p) => /^bar-tap-\d+-tray$/.test(p.name)).map(partBounds);
    for (const g of empty) {
      const gap = Math.min(...trays.map((t) => Math.max(t.min.z - g.max.z, g.min.z - t.max.z)));
      expect(gap).toBeLessThan(10);
    }
  });

  it("stands a black waste bin in the hall before the wooden bar's front, by the drinks bar, its wheels to the wall", () => {
    const bin = group("bar-waste-bin-");
    const lounge = group("bar-lounge-");
    const front = group("bar-lounge-front-1-");
    expect(part("bar-waste-bin-lid").material).toBe("black");
    // its wheels and its handle at its back, towards the wooden wall
    const lid = partBounds(part("bar-waste-bin-lid"));
    const whole = group("bar-waste-bin-body-");
    const middle = (whole.min.x + whole.max.x) / 2;
    // the lid open: flipped over, hanging down behind the back and the handle, clear of the wall
    expect(lid.max.y - lid.min.y).toBeGreaterThan(60);
    expect(lid.max.x - lid.min.x).toBeLessThan(6);
    expect(lid.max.y).toBeGreaterThanOrEqual(whole.max.y);
    expect(lid.max.y - whole.max.y).toBeLessThan(6);
    expect(lid.max.x).toBeLessThanOrEqual(partBounds(part("bar-waste-bin-handle")).min.x + 0.001);
    expect(lid.min.x).toBeGreaterThan(front.max.x);
    expect(lid.max.z - lid.min.z).toBeCloseTo(whole.max.z - whole.min.z + 4, 0);
    for (const back of ["wheel-left", "wheel-right", "handle"]) {
      const b = partBounds(part(`bar-waste-bin-${back}`));
      expect(b.max.x, back).toBeLessThan(middle - 15);
      expect(b.min.x, back).toBeGreaterThan(front.max.x);
    }
    const wheels = ["left", "right"].map((side) => partBounds(part(`bar-waste-bin-wheel-${side}`)));
    expect(Math.abs(wheels[0].min.z - wheels[1].min.z)).toBeGreaterThan(30);
    expect(wheels[0].min.y).toBeCloseTo(FESTIVAL_FLOOR, 5);
    const body = group("bar-waste-bin-body-");
    expect(body.min.y).toBeCloseTo(FESTIVAL_FLOOR, 5);
    expect(body.max.y - FESTIVAL_FLOOR).toBeGreaterThan(95);
    expect(part("bar-waste-bin-body-front").material).toBe("black");
    // hollow and empty: four thin walls round an open top and a thin floor, nothing in it
    const walls = ["front", "back", "left", "right"].map((side) => partBounds(part(`bar-waste-bin-body-${side}`)));
    const floorOfBin = partBounds(part("bar-waste-bin-body-floor"));
    expect(floorOfBin.max.y - floorOfBin.min.y).toBeLessThan(3);
    const [nearWall, farWall] = [walls[0], walls[1]].sort((a, b) => a.min.x - b.min.x);
    expect(nearWall.max.x - nearWall.min.x).toBeLessThan(3);
    expect(farWall.max.x - farWall.min.x).toBeLessThan(3);
    const inside = {
      min: { x: nearWall.max.x + 1, y: floorOfBin.max.y + 1, z: body.min.z + 8 },
      max: { x: farWall.min.x - 1, y: body.max.y + 30, z: body.max.z - 8 },
    };
    const within = FESTIVAL_PARTS.filter(
      (p) => p.name.startsWith("bar-waste-bin-") && !/-body-(left|right)$/.test(p.name),
    )
      .map(partBounds)
      .filter((b) => overlap(b, inside) && b.max.y > inside.min.y && b.min.y < inside.max.y);
    expect(within).toEqual([]);
    // a rim round its top, the ledge it is lifted by at its front, the handle on brackets, hub caps on the wheels
    const rimOfBin = group("bar-waste-bin-rim-");
    expect(rimOfBin.max.y).toBeCloseTo(body.max.y, 5);
    expect(rimOfBin.max.x).toBeGreaterThan(body.max.x);
    expect(partBounds(part("bar-waste-bin-lip")).min.x).toBeGreaterThanOrEqual(body.max.x - 0.001);
    for (const side of ["left", "right"]) {
      expect(FESTIVAL_PARTS.some((p) => p.name === `bar-waste-bin-handle-bracket-${side}`)).toBe(true);
      expect(FESTIVAL_PARTS.some((p) => p.name === `bar-waste-bin-hub-${side}`)).toBe(true);
      expect(FESTIVAL_PARTS.some((p) => p.name === `bar-waste-bin-hinge-${side}`)).toBe(true);
    }

    expect(bin.min.y).toBeCloseTo(FESTIVAL_FLOOR, 5);
    expect(bin.max.y - FESTIVAL_FLOOR).toBeGreaterThan(95);
    // in the hall, close before the wooden front, a little along from its end towards the drinks bar
    expect(bin.min.x).toBeGreaterThan(front.max.x);
    expect(bin.min.x - front.max.x).toBeLessThan(20);
    // beginning right at the corner where the wooden bar begins
    expect(bin.max.z).toBeCloseTo(lounge.max.z, 1);
    // not before the entrance
    expect(bin.min.z).toBeGreaterThan(front.min.z);
    // clear of the beer sets
    for (const set of copies("beer-set")) expect(overlap(bin, set)).toBe(false);
  });

  it("stands every tent post on a steel foot: a base plate with nail holes, nailed down, the post's shoe pinned to its lug's two eyes", () => {
    const posts = FESTIVAL_PARTS.filter((p) =>
      /^tent-(binder-\d+-post-(left|right)|gable-post-(front|back)-\d+)$/.test(p.name),
    );
    const plates = FESTIVAL_PARTS.filter((p) => /^post-foot-.*-plate$/.test(p.name));
    const gravel = partBounds(part("tent-floor")).max.y;
    const boardPieces = FESTIVAL_PARTS.filter((p) => p.name.startsWith("floor-boards-")).map(partBounds);
    const boardsFood = group("floor-boards-food-");
    // the boards' top over the plates, the nails' heads showing
    expect(boardsFood.max.y).toBeGreaterThan(gravel + 1.5);
    expect(posts.length).toBeGreaterThan(20);
    expect(plates.length).toBe(posts.length);
    for (const post of posts) {
      const b = partBounds(post);
      const middle = { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 };
      const plate = plates.find((p) => {
        const q = partBounds(p);
        return (
          Math.abs((q.min.x + q.max.x) / 2 - middle.x) < 0.01 && Math.abs((q.min.z + q.max.z) / 2 - middle.z) < 0.01
        );
      });
      if (!plate || plate.kind !== "flat") throw new Error(`no foot under ${post.name}`);
      const q = partBounds(plate);
      const name = plate.name.replace(/-plate$/, "");
      // the plate flat on the gravel (not on the boards), wider than the post all round, thin, of galvanised steel
      expect(plate.material).toBe("steelSheet");
      expect(q.min.y).toBeCloseTo(gravel, 5);
      // under it a square concrete pad a metre across, set into the ground: its top just over the
      // gravel (and over the grass and the street outside), the plate within it - no street, gravel or grass
      // shows at the foot
      const pad = partBounds(part(`${name}-pad`));
      expect(part(`${name}-pad`).material).toBe("concrete");
      expect(pad.max.x - pad.min.x).toBeCloseTo(100, 5);
      expect(pad.max.z - pad.min.z).toBeCloseTo(100, 5);
      expect((pad.min.x + pad.max.x) / 2).toBeCloseTo(middle.x, 5);
      expect((pad.min.z + pad.max.z) / 2).toBeCloseTo(middle.z, 5);
      expect(pad.max.y).toBeGreaterThan(gravel);
      expect(pad.max.y).toBeLessThan(q.max.y - 1);
      for (const ground of FESTIVAL_OUTSIDE_PARTS.map(partBounds).filter((o) => overlap(o, pad))) {
        expect(ground.max.y, post.name).toBeLessThan(pad.max.y);
      }
      // it lies in the tent's gravel, which reaches out past the walls: not in the street or the grass
      const floor = partBounds(part("tent-floor"));
      const strips = FESTIVAL_OUTSIDE_PARTS.filter((o) => o.name.startsWith("outside-gravel-"));
      expect(strips.length).toBe(4);
      for (const strip of strips) {
        expect(strip.material).toBe("gravel");
        expect(partBounds(strip).max.y).toBeCloseTo(gravel, 5);
        expect(overlap(partBounds(strip), floor)).toBe(false);
        // (over the grass and the tarmac it lies on)
        for (const under of FESTIVAL_OUTSIDE_PARTS.filter(
          (o) => /^outside-(grass|driveway|street|pavement)/.test(o.name) && overlap(partBounds(o), partBounds(strip)),
        )) {
          expect(partBounds(under).max.y, under.name).toBeLessThan(gravel);
        }
      }
      const graveled = modelBounds(strips);
      expect(pad.min.x).toBeGreaterThan(graveled.min.x);
      expect(pad.max.x).toBeLessThan(graveled.max.x);
      expect(pad.min.z).toBeGreaterThan(graveled.min.z);
      expect(pad.max.z).toBeLessThan(graveled.max.z);
      expect(floor.min.x - graveled.min.x).toBeGreaterThan(40);
      expect(floor.min.x - graveled.min.x).toBeLessThan(70);
      expect(pad.min.x).toBeLessThanOrEqual(q.min.x);
      expect(pad.max.x).toBeGreaterThanOrEqual(q.max.x);
      expect(pad.min.z).toBeLessThanOrEqual(q.min.z);
      expect(pad.max.z).toBeGreaterThanOrEqual(q.max.z);
      // where boards are laid they go round the plate only: none over or under it, but close by (the pad is
      // level with the ground: the boards lie over it, their top well above it)
      for (const board of boardPieces) expect(overlap(board, q), post.name).toBe(false);
      expect(boardsFood.max.y).toBeGreaterThan(pad.max.y + 1.5);
      const boarded = ["food", "return", "plank-end", "plank-side", "plank-bar"]
        .map((where) => group(`floor-boards-${where}-`))
        .some((b) => middle.x > b.min.x && middle.x < b.max.x && middle.z > b.min.z && middle.z < b.max.z);
      if (boarded) {
        const near = boardPieces.filter(
          (board) =>
            board.max.x > q.min.x - 3 &&
            board.min.x < q.max.x + 3 &&
            board.max.z > q.min.z - 3 &&
            board.min.z < q.max.z + 3,
        );
        expect(near.length, post.name).toBeGreaterThanOrEqual(1);
      }
      expect(q.max.y - q.min.y).toBeLessThan(3);
      // longer along the tent than across it, its two rows of holes along the tent
      expect(q.max.z - q.min.z).toBeGreaterThan(q.max.x - q.min.x + 5);
      expect(new Set((plate.holes ?? []).map((hole) => Math.sign(hole[0].x))).size).toBe(2);
      expect(q.min.x).toBeLessThan(b.min.x - 5);
      expect(q.max.x).toBeGreaterThan(b.max.x + 5);
      expect(q.min.z).toBeLessThan(b.min.z - 5);
      expect(q.max.z).toBeGreaterThan(b.max.z + 5);
      // holes for the ground nails, all beside the post
      expect(plate.holes?.length).toBe(6);
      for (const hole of plate.holes ?? []) {
        for (const p of hole) {
          const x = plate.position.x + p.x;
          expect(x < b.min.x || x > b.max.x).toBe(true);
          expect(plate.position.z + p.z).toBeGreaterThan(q.min.z);
          expect(plate.position.z + p.z).toBeLessThan(q.max.z);
        }
      }
      // a ground nail's big hexagon head on every hole, covering it
      for (let k = 1; k <= 6; k += 1) {
        const head = part(`${name}-nail-${k}`);
        const nail = partBounds(head);
        if (head.kind !== "flat") throw new Error(`${head.name} is no hexagon`);
        expect(head.outline.length).toBe(6);
        expect(nail.max.z - nail.min.z).toBeGreaterThan(5);
        expect(nail.max.y - nail.min.y).toBeGreaterThan(1.5);
        expect(nail.min.y).toBeCloseTo(q.max.y, 5);
        expect(nail.min.z).toBeGreaterThan(q.min.z);
        expect(nail.max.z).toBeLessThan(q.max.z);
        expect(nail.max.x < b.min.x || nail.min.x > b.max.x).toBe(true);
      }
      // the lug upright on the plate, its two eyes at the ends of its top, below the post
      const lug = partBounds(part(`${name}-lug`));
      // a round hole through its middle, in every foot (a wind brace's eye bolt goes through it where one is)
      const lugPart = part(`${name}-lug`);
      if (lugPart.kind !== "section") throw new Error("the lug is no section");
      expect(lugPart.holes?.length).toBe(1);
      const bore = lugPart.holes?.[0] ?? [];
      expect(bore.length).toBeGreaterThanOrEqual(12);
      for (const corner of bore) {
        expect(Math.hypot(corner.x, corner.y)).toBeGreaterThan(1);
        expect(Math.hypot(corner.x, corner.y)).toBeLessThan(1.5);
      }
      const eyes = [1, 2].map((k) => partBounds(part(`${name}-eye-${k}`)));
      expect(lug.min.y).toBeCloseTo(q.max.y, 5);
      for (const eye of eyes) {
        expect(eye.min.y).toBeGreaterThan(q.max.y + 5);
        expect(eye.max.y).toBeLessThan(b.min.y);
      }
      // the post stands on its steel shoe over the eyes; the shoe's tongue reaches down between them
      const shoe = partBounds(part(`${name}-shoe`));
      const tongue = partBounds(part(`${name}-tongue-eye`));
      expect(shoe.max.y).toBeCloseTo(b.min.y, 5);
      expect(shoe.min.y).toBeGreaterThan(eyes[0].max.y);
      expect(tongue.min.x).toBeCloseTo(eyes[0].max.x, 5);
      expect(tongue.max.x).toBeCloseTo(eyes[1].min.x, 5);
      expect(partBounds(part(`${name}-tongue`)).max.y).toBeCloseTo(shoe.min.y, 5);
      // one pin through both eyes and the tongue, showing at both ends, a head on one
      const pin = partBounds(part(`${name}-pin`));
      const head = partBounds(part(`${name}-pin-head`));
      expect(pin.min.x).toBeLessThan(eyes[0].min.x);
      expect(pin.max.x).toBeGreaterThan(eyes[1].max.x);
      expect((pin.min.y + pin.max.y) / 2).toBeCloseTo((eyes[0].min.y + eyes[0].max.y) / 2, 5);
      expect(pin.max.y - pin.min.y).toBeLessThan(eyes[0].max.y - eyes[0].min.y);
      expect(head.max.x).toBeCloseTo(pin.min.x, 5);
      expect(head.max.y - head.min.y).toBeGreaterThan(pin.max.y - pin.min.y);
    }
  });

  it("gives the beer tables' boards their grain along them, in darker wood", () => {
    const boards = [
      ...FESTIVAL_PARTS.filter((p) => /^(table|counter-\d+|bar-end-\d+)-top-/.test(p.name)),
      ...repeat("beer-set").parts.filter((p) => p.name.endsWith("-top") || p.name.includes("-top-")),
      ...repeat("bar-table").parts.filter((p) => p.name.includes("-top-")),
    ];
    expect(boards.length).toBeGreaterThan(10);
    for (const b of boards) {
      expect(b.material).toBe("tableWood");
      expect(b.grain).toBe("x");
    }
  });

  it("opens the dish trailer's side to two industrial dishwashers, a car's drawbar with a jockey wheel in front", () => {
    const body = group("dish-trailer-body-");
    const middle = (body.min.x + body.max.x) / 2;
    // the side towards the kitchen is open: no high part of the body there
    for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith("dish-trailer-body-"))) {
      const b = partBounds(p);
      expect(b.min.x < middle || b.max.y - b.min.y < 20).toBe(true);
    }
    // lower, a frame of rods under black tarp, nothing written on it
    expect(body.max.y - FESTIVAL_FLOOR).toBeLessThanOrEqual(215);
    for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith("dish-trailer-body-"))) {
      expect(p.material).toBe("black");
    }
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("dish-trailer-frame-")).length).toBeGreaterThanOrEqual(8);
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("dish-trailer-sign"))).toBe(false);
    const washers = FESTIVAL_PARTS.filter((p) => /^dish-trailer-dishwasher-\d+$/.test(p.name)).map(partBounds);
    expect(washers.length).toBe(2);
    // front loaders facing the open side: a control panel with buttons on top, a door folding down (the
    // first one open, its rack with plates inside, the second closed)
    for (const k of [1, 2]) {
      const shell = group(`dish-trailer-dishwasher-${k}-`);
      const panel = partBounds(part(`dish-trailer-dishwasher-${k}-panel`));
      const buttons = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`dish-trailer-dishwasher-${k}-button-`));
      expect(buttons.length).toBeGreaterThanOrEqual(3);
      // as in the photo: a dark blue strip across the top of its front, the buttons and display on its face, the
      // lid over it, under the door a lower front with a little sight glass
      expect(part(`dish-trailer-dishwasher-${k}-panel`).material).toBe("washerNavy");
      for (const button of buttons) {
        const b = partBounds(button);
        expect(b.min.x).toBeCloseTo(panel.max.x, 5);
        expect(b.min.y).toBeGreaterThanOrEqual(panel.min.y);
        expect(b.max.y).toBeLessThanOrEqual(panel.max.y);
      }
      const display = partBounds(part(`dish-trailer-dishwasher-${k}-display`));
      expect(display.min.x).toBeCloseTo(panel.max.x, 5);
      expect(partBounds(part(`dish-trailer-dishwasher-${k}-top`)).min.y).toBeCloseTo(panel.max.y, 5);
      const door = partBounds(part(`dish-trailer-dishwasher-${k}-door`));
      const front = partBounds(part(`dish-trailer-dishwasher-${k}-side-1`)).max.x;
      expect(panel.max.x).toBeGreaterThanOrEqual(front - 0.01);
      const sightGlass = partBounds(part(`dish-trailer-dishwasher-${k}-window`));
      expect(sightGlass.min.x).toBeGreaterThanOrEqual(front - 0.01);
      expect(sightGlass.max.y).toBeLessThan(door.min.y + 0.01);
      // standing well forward, at the open side's edge
      expect(body.max.x - front).toBeLessThan(5);
      if (k === 1) {
        // folded down: flat, reaching out of the front at the bottom
        expect(door.max.y - door.min.y).toBeLessThan(5);
        expect(door.max.x - front).toBeGreaterThan(50);
        expect(
          FESTIVAL_PARTS.filter((p) => p.name.startsWith("dish-trailer-dishwasher-1-plate-")).length,
        ).toBeGreaterThan(3);
      } else {
        expect(door.max.y - door.min.y).toBeGreaterThan(50);
        expect(door.min.x).toBeCloseTo(front, 5);
      }
      expect(shell.max.y - FESTIVAL_FLOOR).toBeLessThan(165);
      expect(FESTIVAL_PARTS.some((p) => p.name === `dish-trailer-dishwasher-${k}-hood`)).toBe(false);
    }
    for (const w of washers) {
      expect(group("dish-trailer-dishwasher-").max.y - FESTIVAL_FLOOR).toBeLessThan(165);
      expect(w.min.x).toBeGreaterThanOrEqual(body.min.x);
      expect(w.max.x).toBeLessThanOrEqual(body.max.x);
      expect(w.min.z).toBeGreaterThanOrEqual(body.min.z);
      expect(w.max.z).toBeLessThanOrEqual(body.max.z);
    }
    const floor = partBounds(part("dish-trailer-body-floor"));
    // between the dishwashers a stainless table on a red frame, racks on it (green, and white wire ones), canisters
    // under it on the floor
    const [first, second] = washers.sort((a, b) => a.min.z - b.min.z);
    const table = partBounds(part("dish-trailer-table-top"));
    expect(part("dish-trailer-table-top").material).toBe("stainless");
    expect(table.min.z).toBeGreaterThan(first.max.z);
    expect(table.max.z).toBeLessThan(second.min.z);
    expect(body.max.x - table.max.x).toBeLessThan(10);
    const legs = FESTIVAL_PARTS.filter((p) => p.name.startsWith("dish-trailer-table-leg-"));
    expect(legs.length).toBe(4);
    for (const leg of legs) {
      expect(leg.material).toBe("tagRed");
      expect(partBounds(leg).min.y).toBeCloseTo(floor.max.y, 1);
    }
    for (const look of ["green", "white"]) {
      const rack = group(`dish-trailer-rack-${look}-`);
      expect(rack.min.y).toBeCloseTo(table.max.y, 1);
      expect(rack.min.z).toBeGreaterThanOrEqual(table.min.z - 0.01);
      expect(rack.max.z).toBeLessThanOrEqual(table.max.z + 0.01);
      for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith(`dish-trailer-rack-${look}-`))) {
        expect(p.material).toBe(look === "green" ? "tagGreen" : "sumupWhite");
      }
    }
    const canisters = FESTIVAL_PARTS.filter((p) => /^dish-trailer-canister-\d+$/.test(p.name)).map(partBounds);
    expect(canisters.length).toBeGreaterThanOrEqual(2);
    for (const c of canisters) {
      expect(c.min.y).toBeCloseTo(floor.max.y, 1);
      expect(c.max.y).toBeLessThan(table.min.y);
      expect(c.min.z).toBeGreaterThanOrEqual(table.min.z);
      expect(c.max.z).toBeLessThanOrEqual(table.max.z);
    }
    // the open side's board folded down, hanging from the floor's edge along it
    const flap = partBounds(part("dish-trailer-flap"));
    expect(flap.min.x).toBeGreaterThanOrEqual(body.max.x - 0.01);
    expect(flap.max.x - flap.min.x).toBeLessThan(5);
    expect(flap.max.y).toBeCloseTo(floor.max.y, 1);
    expect(flap.max.y - flap.min.y).toBeGreaterThan(25);
    expect(flap.min.y).toBeGreaterThan(FESTIVAL_FLOOR);
    expect(flap.max.z - flap.min.z).toBeGreaterThan(0.9 * (body.max.z - body.min.z));
    // two wheels on each side under the floor, in the middle of its length: one before it, one behind
    const wheels = FESTIVAL_PARTS.filter((p) => p.name.startsWith("dish-trailer-wheel-")).map(partBounds);
    expect(wheels.length).toBe(4);
    for (const wheel of wheels) {
      expect(wheel.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
      expect(wheel.max.y).toBeLessThanOrEqual(floor.min.y);
      expect(wheel.min.x).toBeGreaterThanOrEqual(body.min.x);
      expect(wheel.max.x).toBeLessThanOrEqual(flap.min.x);
    }
    const halfway = (body.min.z + body.max.z) / 2;
    const centres = wheels.map((wheel) => (wheel.min.z + wheel.max.z) / 2);
    expect(centres.reduce((sum, z) => sum + z, 0) / centres.length).toBeCloseTo(halfway, 1);
    expect(centres.filter((z) => z < halfway).length).toBe(2);
    // on the drawbar a big square stainless rinsing basin, open on top; a rinsing arm fastened under it at its
    // back (away from the trailer, not out of its tarp), up behind it and over, its spray head hanging over the
    // basin's middle
    const basin = group("dish-trailer-basin-");
    expect(part("dish-trailer-basin-floor").material).toBe("stainless");
    expect(basin.max.x - basin.min.x).toBeCloseTo(basin.max.z - basin.min.z, 5);
    expect(basin.max.x - basin.min.x).toBeGreaterThanOrEqual(85);
    expect(basin.min.z).toBeGreaterThan(body.max.z);
    expect(basin.max.z).toBeLessThan(partBounds(part("dish-trailer-coupling")).min.z);
    // not in the trailer's middle: its side towards the kitchen flush with the trailer's open side
    expect(basin.max.x).toBeCloseTo(body.max.x, 1);
    expect(basin.min.y).toBeGreaterThan(FESTIVAL_FLOOR + 40);
    expect(partBounds(part("dish-trailer-basin-floor")).max.y).toBeLessThan(basin.max.y - 20);
    const sprayArm = part("dish-trailer-spray-arm");
    if (sprayArm.kind !== "tube") throw new Error("the rinsing arm is no tube");
    expect(sprayArm.points[0].y).toBeLessThan(basin.min.y);
    expect(sprayArm.points[0].z).toBeGreaterThan((basin.min.z + basin.max.z) / 2);
    for (const q of sprayArm.points) expect(q.z).toBeGreaterThan(body.max.z + 30);
    for (const q of curveThrough(sprayArm.points)) {
      const inWall =
        q.y > basin.min.y && q.y < basin.max.y && q.z > basin.max.z - 2 && q.z < basin.max.z + sprayArm.radius;
      expect(inWall).toBe(false);
    }
    expect(Math.max(...sprayArm.points.map((q) => q.y))).toBeGreaterThan(basin.max.y + 60);
    const sprayHead = partBounds(part("dish-trailer-spray-head"));
    expect(sprayHead.min.y).toBeGreaterThan(basin.max.y);
    expect(sprayHead.min.y - basin.max.y).toBeLessThan(40);
    expect((sprayHead.min.z + sprayHead.max.z) / 2).toBeCloseTo((basin.min.z + basin.max.z) / 2, 1);
    expect((sprayHead.min.x + sprayHead.max.x) / 2).toBeCloseTo((basin.min.x + basin.max.x) / 2, 1);
    // the drawbar ends in a coupling at its other end (towards the tent's end wall), the jockey wheel under it
    const coupling = partBounds(part("dish-trailer-coupling"));
    expect(coupling.min.z).toBeGreaterThan(body.max.z);
    expect(coupling.max.z).toBeLessThan(partBounds(part("tent-floor")).max.z);
    const jockey = partBounds(part("dish-trailer-jockey-wheel"));
    expect(jockey.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
    expect(jockey.min.z).toBeGreaterThan(body.max.z);
    expect(jockey.max.z).toBeLessThan(coupling.max.z);
  });

  it("puts a counter round a corner in the wooden bar: along the wall, then towards the hall at the drinks bar's end, a narrow ledge over a wider shelf on red posts, clad with wood", () => {
    expect(FESTIVAL_PARTS.some((p) => p.name === "bar-lounge-counter")).toBe(false);
    const wall = partBounds(part("tent-floor")).min.x;
    const near = group("bar-lounge-end-near-");
    const fronts = [1, 2].map((k) => group(`bar-lounge-front-${k}-`));
    const front = Math.min(...fronts.map((b) => b.min.x));
    // the bar's end towards the stage
    const far = Math.min(...fronts.map((b) => b.min.z));
    const legs = { long: "bar-lounge-counter-long", cross: "bar-lounge-counter-cross" };
    const feet = (name: string, side: "front" | "back"): Bounds[] =>
      FESTIVAL_PARTS.filter((p) => p.name.startsWith(`${name}-post-${side}-`)).map(partBounds);
    const bounds = Object.fromEntries(
      Object.entries(legs).map(([leg, name]) => [
        leg,
        {
          cladding: partBounds(part(`${name}-cladding`)),
          upper: partBounds(part(`${name}-upper`)),
          lower: partBounds(part(`${name}-lower`)),
        },
      ]),
    );
    for (const [leg, name] of Object.entries(legs)) {
      const { cladding, upper, lower } = bounds[leg];
      // clad with wooden boards towards the guests, from the floor up to the ledge
      expect(part(`${name}-cladding`).material).toBe("tableWood");
      expect(part(`${name}-cladding`).grain).toBe("y");
      expect(cladding.min.y).toBeCloseTo(WOODEN_FLOOR, 1);
      // the narrow ledge on top, the wider shelf below it, on the bartender's side
      expect(upper.min.y).toBeCloseTo(cladding.max.y, 1);
      expect(upper.max.y - FESTIVAL_FLOOR).toBeGreaterThan(100);
      expect(upper.max.y - FESTIVAL_FLOOR).toBeLessThan(120);
      // the wide shelf a good way below the ledge
      expect(lower.max.y - FESTIVAL_FLOOR).toBeGreaterThan(70);
      expect(upper.min.y - lower.max.y).toBeGreaterThan(25);
      const across = (b: Bounds): number => (leg === "long" ? b.max.x - b.min.x : b.max.z - b.min.z);
      expect(across(upper)).toBeLessThan(across(lower));
      if (leg === "long") expect(lower.max.x).toBeLessThanOrEqual(cladding.min.x + 0.01);
      else expect(lower.min.z).toBeGreaterThanOrEqual(cladding.max.z - 0.01);
      // standing on dark wine red metal feet down to the floor on both sides: at the front behind the cladding (the guests
      // see only the wood) up to the ledge, and at the shelf's back edge up to the shelf
      for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith(`${name}-post-`))) {
        expect(p.material).toBe("wineRed");
        expect(partBounds(p).min.y).toBeCloseTo(WOODEN_FLOOR, 1);
      }
      for (const b of feet(name, "front")) {
        expect(b.max.y).toBeCloseTo(upper.min.y, 1);
        if (leg === "long") expect(b.max.x).toBeLessThanOrEqual(cladding.min.x + 0.01);
        else expect(b.min.z).toBeGreaterThanOrEqual(cladding.max.z - 0.01);
        if (leg === "long") expect(b.min.x).toBeGreaterThanOrEqual(upper.min.x - 0.01);
        else expect(b.max.z).toBeLessThanOrEqual(upper.max.z + 0.01);
      }
      // the wooden cladding round its open end too: low across the shelf's depth up to the shelf, high before it up
      // to the ledge, beyond the shelf's end
      const end = partBounds(part(`${name}-end`));
      const endTop = partBounds(part(`${name}-end-top`));
      for (const panel of ["end", "end-top"]) {
        expect(part(`${name}-${panel}`).material).toBe("tableWood");
        expect(part(`${name}-${panel}`).grain).toBe("y");
      }
      expect(end.min.y).toBeCloseTo(WOODEN_FLOOR, 1);
      expect(end.max.y).toBeCloseTo(lower.max.y, 1);
      expect(endTop.min.y).toBeCloseTo(lower.max.y, 1);
      expect(endTop.max.y).toBeCloseTo(upper.min.y, 1);
      if (leg === "long") {
        expect(end.max.z).toBeCloseTo(lower.min.z, 1);
        expect(end.min.x).toBeCloseTo(lower.min.x, 1);
        expect(end.max.x).toBeCloseTo(cladding.max.x, 1);
        expect(endTop.max.x).toBeCloseTo(cladding.max.x, 1);
        expect(endTop.max.z).toBeCloseTo(lower.min.z, 1);
        for (const b of [...feet(name, "front"), ...feet(name, "back")]) {
          expect(b.min.z).toBeGreaterThanOrEqual(end.max.z - 0.01);
          if (b.max.y > lower.max.y) expect(b.min.x).toBeGreaterThanOrEqual(endTop.min.x - 0.01);
        }
      } else {
        expect(end.min.x).toBeCloseTo(lower.max.x, 1);
        expect(end.max.z).toBeCloseTo(lower.max.z, 1);
        expect(end.min.z).toBeCloseTo(cladding.min.z, 1);
        expect(endTop.min.z).toBeCloseTo(cladding.min.z, 1);
        expect(endTop.min.x).toBeCloseTo(lower.max.x, 1);
        for (const b of [...feet(name, "front"), ...feet(name, "back")]) {
          expect(b.max.x).toBeLessThanOrEqual(end.min.x + 0.01);
          if (b.max.y > lower.max.y) expect(b.max.z).toBeLessThanOrEqual(endTop.max.z + 0.01);
        }
      }
      for (const b of feet(name, "back")) {
        expect(b.max.y).toBeCloseTo(lower.min.y, 1);
        if (leg === "long") expect(b.min.x).toBeCloseTo(lower.min.x, 1);
        else expect(b.max.z).toBeCloseTo(lower.max.z, 1);
      }
    }
    const { long, cross } = bounds;
    // a pair of feet (before and behind) at each end, at the corner and in the long part's middle
    const longFront = feet(legs.long, "front");
    const longBack = feet(legs.long, "back");
    expect(longFront.length).toBe(3);
    expect(longBack.length).toBe(3);
    expect(feet(legs.cross, "front").length).toBeGreaterThanOrEqual(1);
    expect(feet(legs.cross, "back").length).toBeGreaterThanOrEqual(1);
    const along = (b: Bounds): number => (b.min.z + b.max.z) / 2;
    const zs = longFront.map(along).sort((a, b) => a - b);
    expect(zs[0]).toBeCloseTo(long.cladding.min.z, -1);
    expect(zs[1]).toBeCloseTo((long.cladding.min.z + long.cladding.max.z) / 2, -1);
    expect(zs[2]).toBeCloseTo(long.cladding.max.z, -1);
    // the corner's feet at the outer corner and at the shelf's inner corner
    expect(longBack.some((b) => Math.abs(b.max.z - cross.lower.max.z) < 0.01)).toBe(true);
    const crossEnd = cross.cladding.max.x;
    for (const side of ["front", "back"] as const) {
      expect(feet(legs.cross, side).some((b) => Math.abs(b.max.x - crossEnd) < 0.01)).toBe(true);
    }
    // the long part along the wall, room behind it for the bartender
    expect(long.cladding.max.z - long.cladding.min.z).toBeGreaterThan(250);
    expect(long.lower.min.x - wall).toBeGreaterThan(60);
    expect(long.cladding.min.z).toBeGreaterThan(far + 100);
    // round the corner at the end towards the drinks bar, out towards the hall up to the bar's front wall: room
    // behind it
    expect(cross.cladding.min.z).toBeCloseTo(long.cladding.max.z, 1);
    expect(cross.cladding.min.x).toBeLessThanOrEqual(long.cladding.min.x + 0.01);
    expect(cross.cladding.max.x - long.cladding.max.x).toBeGreaterThan(100);
    expect(near.min.z - cross.lower.max.z).toBeGreaterThan(60);
    // (against the rail behind the front's slats)
    const frontRail = partBounds(part("bar-lounge-rail-front-1")).min.x;
    expect(front - frontRail).toBeLessThan(6);
    expect(cross.upper.max.x).toBeCloseTo(frontRail, 1);
    expect(partBounds(part("bar-lounge-counter-cross-end")).max.x).toBeCloseTo(frontRail, 1);
    // in the corner of the tent's wall and the end towards the drinks bar a way through to it, the board beyond it
    expect(near.min.x - wall).toBeGreaterThan(80);
    expect(near.min.x - wall).toBeLessThan(150);
    expect(near.max.x).toBeCloseTo(Math.max(...fronts.map((b) => b.max.x)), 1);
    const through = {
      min: { x: wall, y: FESTIVAL_FLOOR, z: near.min.z - 50 },
      max: { x: near.min.x, y: FESTIVAL_FLOOR + 200, z: near.max.z + 50 },
    };
    for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith("bar-"))) {
      const b = partBounds(p);
      const inside =
        b.max.x > through.min.x + 0.01 &&
        b.min.x < through.max.x - 0.01 &&
        b.max.z > through.min.z &&
        b.min.z < through.max.z &&
        b.min.y < through.max.y;
      expect(inside, p.name).toBe(false);
    }
  });

  it("puts a wooden post up to the tent's roof at each corner of the wooden bar's boards and each end of them", () => {
    const near = group("bar-lounge-end-near-");
    const fronts = [1, 2].map((k) => group(`bar-lounge-front-${k}-`)).sort((a, b) => b.max.z - a.max.z);
    const front = fronts[0].min.x;
    // the bar's end towards the stage, open
    const far = fronts[1].min.z;
    const roof = partBounds(part("tent-roof-left"));
    // the roof's underside rising from the side wall to the ridge
    const roofAt = (x: number): number =>
      roof.min.y + ((roof.max.y - roof.min.y) * (x - roof.min.x)) / (roof.max.x - roof.min.x);
    const posts = FESTIVAL_PARTS.filter((p) => /^bar-lounge-post-\d+$/.test(p.name));
    const spots = [
      { x: front, z: near.min.z },
      { x: front, z: far },
      { x: front, z: fronts[0].min.z },
      { x: front, z: fronts[1].max.z },
      { x: near.min.x, z: near.min.z },
    ];
    expect(posts.length).toBe(spots.length);
    for (const spot of spots) {
      const at = posts.map(partBounds).filter((b) => {
        const x = Math.max(b.min.x - spot.x, 0, spot.x - b.max.x);
        const z = Math.max(b.min.z - spot.z, 0, spot.z - b.max.z);
        return Math.hypot(x, z) < 1;
      });
      expect(at.length, JSON.stringify(spot)).toBe(1);
    }
    // the entrance moved towards the stage: its side away from the stage under a binder's rafter (fastened there like
    // the others), its side towards the stage only a little above the boards, joined to the other by a beam over it
    const entrance = (z: number): Bounds =>
      posts.map(partBounds).find((b) => b.min.z - 0.01 <= z && z <= b.max.z + 0.01 && b.max.x > front - 20)!;
    const fastened = entrance(fronts[0].min.z);
    const short = entrance(fronts[1].max.z);
    const rafters = FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-rafter-left$/.test(p.name)).map(partBounds);
    const middle = (fastened.min.z + fastened.max.z) / 2;
    expect(rafters.some((r) => r.min.z <= middle && middle <= r.max.z)).toBe(true);
    expect(short.max.y).toBeGreaterThan(fronts[1].max.y + 10);
    expect(roofAt(short.min.x) - short.max.y).toBeGreaterThan(30);
    const beam = partBounds(part("bar-lounge-lintel"));
    expect(part("bar-lounge-lintel").material).toBe("tableWood");
    expect(beam.max.y).toBeCloseTo(short.max.y, 1);
    expect(beam.min.z).toBeCloseTo(short.max.z, 1);
    expect(beam.max.z).toBeCloseTo(fastened.min.z, 1);
    expect(beam.min.x).toBeCloseTo(short.min.x, 1);
    expect(beam.max.x).toBeCloseTo(short.max.x, 1);
    for (const post of posts) {
      const b = partBounds(post);
      expect(post.material).toBe("tableWood");
      expect(post.grain).toBe("y");
      expect(b.min.y).toBeCloseTo(WOODEN_FLOOR, 1);
      // up to the roof, fastened under it (but the one beside the entrance towards the stage)
      if (b.min.z !== short.min.z || b.min.x !== short.min.x) {
        expect(b.max.y).toBeLessThanOrEqual(roofAt(b.min.x) + 0.01);
        expect(roofAt(b.min.x) - b.max.y).toBeLessThan(5);
      }
      // inside the boards, not through them
      expect(b.max.x).toBeLessThanOrEqual(front + 0.01);
      expect(b.min.z).toBeGreaterThanOrEqual(far - 0.01);
      expect(b.max.z).toBeLessThanOrEqual(near.min.z + 0.01);
    }
  });

  it("stacks grey crates of beer glasses against the tent's wall behind the tap counter, the glasses upside down", () => {
    const crate = repeat("bar-glass-crate");
    const stacks = copies("bar-glass-crate");
    const wall = partBounds(part("tent-floor")).min.x;
    const counter = partBounds(part("bar-tap-counter"));
    expect(stacks.length).toBeGreaterThanOrEqual(8);
    // grey crates, their four sides a lattice the glasses show through
    expect(crate.parts.filter((p) => p.material === "crateLattice").length).toBe(4);
    expect(crate.parts.some((p) => p.material === "crateGrey")).toBe(true);
    const shell = modelBounds(crate.parts.filter((p) => p.material !== "mugGlass"));
    expect(shell.max.x - shell.min.x).toBeCloseTo(60, 0);
    expect(shell.max.z - shell.min.z).toBeCloseTo(40, 0);
    // full of glasses in rows, standing upside down: wide at the rim (on the crate's floor), narrower at the base
    const glasses = crate.parts.filter((p) => p.material === "mugGlass");
    expect(glasses.length).toBeGreaterThanOrEqual(20);
    for (const glass of glasses) {
      const b = partBounds(glass);
      expect(b.min.x).toBeGreaterThanOrEqual(shell.min.x);
      expect(b.max.x).toBeLessThanOrEqual(shell.max.x);
      expect(b.min.z).toBeGreaterThanOrEqual(shell.min.z);
      expect(b.max.z).toBeLessThanOrEqual(shell.max.z);
      expect(b.max.y).toBeLessThanOrEqual(shell.max.y);
      if (glass.kind !== "lathe") throw new Error(`${glass.name} is not turned`);
      expect(glass.profile[1].r).toBeGreaterThan(glass.profile[glass.profile.length - 2].r);
      for (const other of glasses) {
        if (other !== glass) expect(overlap(b, partBounds(other)), glass.name).toBe(false);
      }
    }
    for (const stack of stacks) {
      // against the wall behind the tap counter, along its stretch, room left for the bartender at the taps
      expect(stack.min.x - wall).toBeGreaterThanOrEqual(0);
      expect(stack.max.x).toBeLessThan(counter.min.x - 60);
      expect(stack.min.z).toBeGreaterThanOrEqual(counter.min.z);
      expect(stack.max.z).toBeLessThanOrEqual(counter.max.z);
      // on the floor or on the crate below
      const onCrate = stacks.some(
        (o) =>
          Math.abs(o.max.y - stack.min.y) < 0.01 &&
          Math.abs(o.min.x - stack.min.x) < 0.01 &&
          Math.abs(o.min.z - stack.min.z) < 0.01,
      );
      expect(Math.abs(stack.min.y - WOODEN_FLOOR) < 0.01 || onCrate).toBe(true);
      for (const o of stacks) {
        if (o !== stack) expect(overlap(o, stack) && o.min.y < stack.max.y && stack.min.y < o.max.y).toBe(false);
      }
      // nothing else of the bar or the tent's frame in their way
      for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith("bar-") || q.name.startsWith("tent-binder"))) {
        const b = partBounds(p);
        expect(overlap(b, stack) && b.min.y < stack.max.y && stack.min.y < b.max.y, p.name).toBe(false);
      }
    }
    // the row nearest the wall against it
    expect(Math.min(...stacks.map((b) => b.min.x)) - wall).toBeLessThan(5);
    // stacked several high, side by side
    expect(Math.max(...stacks.map((b) => b.max.y)) - FESTIVAL_FLOOR).toBeGreaterThan(80);
    expect(stacks.filter((b) => Math.abs(b.min.y - WOODEN_FLOOR) < 0.01).length).toBeGreaterThanOrEqual(2);
  });

  it("covers the bar's tables with green tarps, beer by the taps and bottles elsewhere, a glass washer by the taps", () => {
    const tables = copies("bar-table");
    const top = partBounds(part("bar-tarp-top"));
    const front = partBounds(part("bar-tarp-front"));
    for (const t of tables) {
      expect(top.min.z).toBeLessThanOrEqual(t.min.z + 0.01);
      expect(top.max.z).toBeGreaterThanOrEqual(t.max.z - 0.01);
    }
    // hanging down the front, towards the hall (+x), nearly to the floor
    expect(front.min.x).toBeGreaterThanOrEqual(Math.max(...tables.map((t) => t.max.x)) - 0.01);
    expect(front.min.y - FESTIVAL_FLOOR).toBeLessThan(10);
    const closing = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("bar-end-")));
    expect(top.max.z).toBeLessThanOrEqual(closing.min.z + 0.01);
    expect(part("bar-tarp-top").material).toBe("tarpGreen");
    // drinks ready on the bar's tables: only Maß on those by the taps, only bottles of cola, spezi and apple
    // spritzer on the others
    const drinks = FESTIVAL_PARTS.filter((p) => /^bar-drink-\d+-\d+-(beer|drink)$/.test(p.name));
    expect(drinks.length).toBeGreaterThanOrEqual(10);
    const tapSpan = partBounds(part("bar-tap-counter"));
    const byTaps = (b: Bounds): boolean => b.max.z > tapSpan.min.z && b.min.z < tapSpan.max.z;
    const beerTables = tables.filter(byTaps);
    expect(beerTables.length).toBeGreaterThan(0);
    expect(beerTables.length).toBeLessThan(tables.length);
    for (const d of drinks) {
      const b = partBounds(d);
      const onBeerTable = beerTables.some((t) => b.min.z >= t.min.z && b.max.z <= t.max.z);
      if (onBeerTable) expect(d.material, d.name).toBe("beer");
      else expect(d.material, d.name).not.toBe("beer");
    }
    for (const look of ["beer", "cola", "spezi", "appleSpritzer"]) {
      expect(
        drinks.some((p) => p.material === look),
        look,
      ).toBe(true);
    }
    // no crates or kegs stacked behind the taps
    expect(FESTIVAL_PARTS.some((p) => /^bar-(crate|keg)-/.test(p.name))).toBe(false);
    const glasses = FESTIVAL_PARTS.filter((p) => /^bar-drink-\d+-\d+-(glass|bottle)$/.test(p.name)).map(partBounds);
    for (const g of glasses) {
      expect(g.min.y).toBeCloseTo(top.max.y, 5);
      expect(g.min.x).toBeGreaterThan(Math.min(...tables.map((t) => t.min.x)));
      expect(g.max.x).toBeLessThan(Math.max(...tables.map((t) => t.max.x)));
      expect(g.min.z).toBeGreaterThan(Math.min(...tables.map((t) => t.min.z)));
      expect(g.max.z).toBeLessThan(Math.max(...tables.map((t) => t.max.z)));
    }
    // the glass washer beyond the tap counter (towards the stage), close to the wooden bar's wall, behind the
    // last table, where the glasses come back
    const washer = group("bar-glass-washer-");
    // two of them side by side, alike (as in the photo): stainless front loaders, the control panel with
    // its lights at the top of the front (towards the taps), the door with its handle bar under it
    const washers = [1, 2].map((k) => partBounds(part(`bar-glass-washer-${k}`)));
    expect(FESTIVAL_PARTS.some((p) => p.name === "bar-glass-washer-3")).toBe(false);
    expect(Math.abs(washers[0].min.z - washers[1].min.z)).toBeLessThan(0.01);
    const [first, second] = [...washers].sort((a, b) => a.min.x - b.min.x);
    expect(second.min.x - first.max.x).toBeGreaterThanOrEqual(0);
    expect(second.min.x - first.max.x).toBeLessThan(10);
    for (const k of [1, 2]) {
      const body = partBounds(part(`bar-glass-washer-${k}`));
      expect(part(`bar-glass-washer-${k}`).material).toBe("stainless");
      // each on a metal stand of its own, half a meter high: four legs from the floor, rails round its top and
      // lower down
      const legs = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`bar-glass-washer-${k}-stand-leg-`));
      const rails = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`bar-glass-washer-${k}-stand-rail-`));
      const stand = modelBounds([...legs, ...rails]);
      expect(legs.length).toBe(4);
      expect(rails.length).toBe(8);
      for (const p of [...legs, ...rails]) expect(p.material).toBe("metal");
      for (const leg of legs.map(partBounds)) {
        expect(leg.min.y).toBeCloseTo(WOODEN_FLOOR, 5);
        expect(leg.max.y - WOODEN_FLOOR).toBeCloseTo(50, 5);
      }
      expect(stand.max.y - WOODEN_FLOOR).toBeCloseTo(50, 5);
      expect(stand.min.x).toBeCloseTo(body.min.x, 5);
      expect(stand.max.x).toBeCloseTo(body.max.x, 5);
      expect(stand.min.z).toBeCloseTo(body.min.z, 5);
      expect(stand.max.z).toBeCloseTo(body.max.z, 5);
      // sitting right on the stand, no feet of its own
      expect(body.min.y).toBeCloseTo(stand.max.y, 5);
      expect(body.max.y - body.min.y).toBeGreaterThan(65);
      expect(body.max.y - body.min.y).toBeLessThan(95);
      expect(FESTIVAL_PARTS.some((p) => p.name.startsWith(`bar-glass-washer-${k}-foot-`))).toBe(false);
      const panel = partBounds(part(`bar-glass-washer-${k}-panel`));
      const door = partBounds(part(`bar-glass-washer-${k}-door`));
      const handle = partBounds(part(`bar-glass-washer-${k}-handle`));
      expect(panel.min.z).toBeCloseTo(body.max.z, 5);
      expect(panel.max.y).toBeCloseTo(body.max.y, 5);
      expect(door.min.z).toBeCloseTo(body.max.z, 5);
      expect(door.max.y).toBeLessThan(panel.min.y);
      expect(door.min.y).toBeGreaterThan(body.min.y);
      expect(handle.min.z).toBeGreaterThan(door.max.z);
      expect(handle.max.y).toBeLessThan(door.max.y);
      expect(handle.min.y).toBeGreaterThan((door.min.y + door.max.y) / 2);
      const lights = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`bar-glass-washer-${k}-light-`)).map(partBounds);
      expect(lights.length).toBeGreaterThanOrEqual(2);
      for (const light of lights) {
        expect(light.min.y).toBeGreaterThan(panel.min.y);
        expect(light.max.y).toBeLessThan(panel.max.y);
        expect(light.min.z).toBeGreaterThanOrEqual(panel.max.z - 0.001);
      }
    }
    const taps = partBounds(part("bar-tap-counter"));
    const woodenWall = group("bar-lounge-").max.z;
    const returnsTable = tables.reduce((a, b) => (b.min.z < a.min.z ? b : a));
    expect(washer.max.z).toBeLessThan(taps.min.z);
    expect(washer.min.z).toBeGreaterThanOrEqual(woodenWall);
    expect(washer.min.z - woodenWall).toBeLessThan(20);
    // beyond the last table: no table joins the wooden bar, a way in behind the bar is left there (a table wide
    // or more), the washers at its far side
    expect(returnsTable.min.z - woodenWall).toBeGreaterThanOrEqual(BEER_TABLE_LENGTH);
    expect(washer.max.z).toBeLessThan(returnsTable.min.z - 100);
    expect(washer.max.x).toBeLessThan(Math.min(...tables.map((t) => t.min.x)));
    // empty mugs given back on that table, on its tarp, clear of each other
    const returned = FESTIVAL_PARTS.filter((p) => /^bar-return-mug-\d+-glass$/.test(p.name)).map(partBounds);
    expect(returned.length).toBeGreaterThanOrEqual(4);
    // close together at the table's end towards the glass washers, not spread all along it
    const mugs = modelBounds(FESTIVAL_PARTS.filter((p) => /^bar-return-mug-\d+-glass$/.test(p.name)));
    expect(mugs.max.z - mugs.min.z).toBeLessThan(60);
    expect(mugs.min.z - returnsTable.min.z).toBeLessThan(15);
    expect(FESTIVAL_PARTS.some((p) => /^bar-return-mug-\d+-(beer|foam)$/.test(p.name))).toBe(false);
    for (const [i, g] of returned.entries()) {
      expect(g.min.y).toBeCloseTo(top.max.y, 5);
      expect(g.min.x).toBeGreaterThan(returnsTable.min.x);
      expect(g.max.x).toBeLessThan(returnsTable.max.x);
      expect(g.min.z).toBeGreaterThan(returnsTable.min.z);
      expect(g.max.z).toBeLessThan(returnsTable.max.z);
      for (const other of returned.slice(i + 1)) expect(overlap(g, other)).toBe(false);
    }
  });

  it("fastens a fluorescent tube light under the roof's first purlin over the exit to the site trailer, over the drinks and over the beer", () => {
    const purlin = partBounds(part("tent-purlin-left-1"));
    const middleZ = (b: Bounds): number => (b.min.z + b.max.z) / 2;
    const lights = FESTIVAL_PARTS.filter((p) => /^tube-light-[a-z]+$/.test(p.name));
    expect(lights.map((p) => p.name).sort()).toEqual(["tube-light-beer", "tube-light-drinks", "tube-light-exit"]);
    for (const light of lights) {
      const housing = partBounds(light);
      const tube = part(`${light.name}-tube`);
      const lit = partBounds(tube);
      expect(light.material).toBe("sumupWhite");
      expect(tube.material).toBe("ledPanel");
      // right under the purlin (as high as the emergency exit signs' one on the other side), along it
      expect(housing.max.y).toBeCloseTo(purlin.min.y, 5);
      expect((housing.min.x + housing.max.x) / 2).toBeCloseTo((purlin.min.x + purlin.max.x) / 2, 5);
      expect(purlin.min.y).toBeCloseTo(partBounds(part("tent-purlin-right-1")).min.y, 5);
      expect(housing.max.z - housing.min.z).toBeGreaterThan(100);
      // the tube right under the housing, a little shorter
      expect(lit.max.y).toBeLessThan(housing.min.y);
      expect(housing.min.y - lit.max.y).toBeLessThan(2);
      expect(lit.min.z).toBeGreaterThan(housing.min.z);
      expect(lit.max.z).toBeLessThan(housing.max.z);
      expect(lit.min.x).toBeGreaterThan(housing.min.x);
      expect(lit.max.x).toBeLessThan(housing.max.x);
    }
    // over the open field before the site trailer, between its two binders
    const exit = partBounds(part("tube-light-exit"));
    const site = outside("outside-site-trailer-");
    expect(exit.min.z).toBeGreaterThan(site.min.z);
    expect(exit.max.z).toBeLessThan(site.max.z);
    const posts = FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-post-left$/.test(p.name)).map(partBounds);
    for (const light of lights) for (const post of posts) expect(overlap(partBounds(light), post)).toBe(false);
    // each in the middle of its field, halfway between two binders: those of the signs "drinks" and "beer" (not
    // right over the signs)
    const binderZ = posts.map(middleZ).sort((a, b) => b - a);
    for (const light of lights) {
      const z = middleZ(partBounds(light));
      const k = binderZ.findIndex((b) => b < z);
      expect(z).toBeCloseTo((binderZ[k - 1] + binderZ[k]) / 2, 1);
    }
    for (const name of ["drinks", "beer"]) {
      const z = middleZ(partBounds(part(`tube-light-${name}`)));
      const sign = middleZ(group(`sign-${name}-`));
      expect(Math.abs(z - sign)).toBeLessThan(250);
      expect(binderZ.some((b) => (b - z) * (b - sign) < 0)).toBe(false);
    }
    expect(middleZ(partBounds(part("tube-light-drinks")))).toBeGreaterThan(
      middleZ(partBounds(part("tube-light-beer"))),
    );
  });

  it("stretches a string across the tent over the stage's front edge, two shotgun microphones in its middle aimed at the orchestra", () => {
    const line = part("mic-line");
    if (line.kind !== "tube") throw new Error("the string is no tube");
    const deck = partBounds(part("stage-deck"));
    const first = line.points[0];
    const last = line.points[line.points.length - 1];
    // over the stage's front edge, straight across
    for (const p of line.points) expect(p.z).toBeCloseTo(deck.max.z, 0);
    // from under the second purlin up the roof on the one side to that on the other
    for (const [end, side] of [
      [first, "left"],
      [last, "right"],
    ] as const) {
      const purlin = partBounds(part(`tent-purlin-${side}-2`));
      expect(end.x).toBeCloseTo((purlin.min.x + purlin.max.x) / 2, 1);
      expect(end.y).toBeCloseTo(purlin.min.y, 1);
    }
    // sagging a little in the middle
    const lowest = Math.min(...line.points.map((p) => p.y));
    expect(first.y - lowest).toBeGreaterThan(5);
    expect(first.y - lowest).toBeLessThan(30);
    const middleX = (deck.min.x + deck.max.x) / 2;
    const mics = [1, 2].map((k) => part(`mic-${k}`));
    const sides = mics.map((mic) => {
      if (mic.kind !== "tube") throw new Error("the microphone is no tube");
      const [back, front] = mic.points;
      // a slim tube some 30 cm long, a thicker foam shield on its front end
      expect(Math.hypot(front.x - back.x, front.y - back.y, front.z - back.z)).toBeGreaterThan(25);
      expect(mic.radius).toBeLessThan(2);
      const shield = part(`${mic.name}-shield`);
      if (shield.kind !== "tube") throw new Error("the shield is no tube");
      expect(shield.radius).toBeGreaterThan(mic.radius);
      expect(shield.points[1]).toEqual(front);
      // aimed at the orchestra: towards the stage and down, onto its deck
      expect(front.z).toBeLessThan(back.z);
      expect(front.y).toBeLessThan(back.y);
      const reach = (back.y - (deck.max.y + 100)) / (back.y - front.y);
      const hit = { x: back.x + reach * (front.x - back.x), z: back.z + reach * (front.z - back.z) };
      expect(hit.z).toBeLessThan(deck.max.z);
      expect(hit.z).toBeGreaterThan(deck.min.z);
      expect(hit.x).toBeGreaterThan(deck.min.x);
      expect(hit.x).toBeLessThan(deck.max.x);
      // hanging close under the string in its middle, on a clip
      const clip = part(`${mic.name}-clip`);
      if (clip.kind !== "tube") throw new Error("the clip is no tube");
      const middle = (back.x + front.x) / 2;
      expect(Math.abs(middle - middleX)).toBeLessThan(40);
      expect(clip.points[0].y - clip.points[1].y).toBeLessThan(15);
      expect(clip.points[0].y).toBeLessThanOrEqual(first.y);
      expect(clip.points[0].y).toBeGreaterThanOrEqual(lowest - 0.01);
      // turned a little outwards
      expect(Math.sign(front.x - back.x)).toBe(Math.sign(middle - middleX));
      return Math.sign(middle - middleX);
    });
    expect(sides).toEqual([-1, 1]);
    // high over the heads, under the roof
    expect(lowest - FESTIVAL_FLOOR).toBeGreaterThan(350);
  });

  it("lights the tent with two folding LED lamps hanging from the ridge on a chain, as in the photo", () => {
    const ridge = group("tent-roof-").max.y;
    const fields = FESTIVAL_PARTS.filter((p) => /^tent-window-\d+-right-1$/.test(p.name)).length;
    const lamps = FESTIVAL_PARTS.filter((p) => /^lamp-\d+-body$/.test(p.name)).map(partBounds);
    expect(lamps.length).toBe(2);
    // spread along the tent: one in each half
    const floor = partBounds(part("tent-floor"));
    const half = (floor.min.z + floor.max.z) / 2;
    expect(lamps.filter((l) => l.min.z > half).length).toBe(1);
    // each at a binder (not between two): the first after the counter's end wall, the third after the stage's
    const binderZ = FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-post-left$/.test(p.name))
      .map(partBounds)
      .map((b) => (b.min.z + b.max.z) / 2)
      .sort((a, b) => b - a);
    const lampZ = lamps.map((l) => (l.min.z + l.max.z) / 2).sort((a, b) => b - a);
    expect(lampZ[0]).toBeCloseTo(binderZ[1], 0);
    expect(lampZ[1]).toBeCloseTo(binderZ[binderZ.length - 4], 0);
    expect(fields).toBeLessThanOrEqual(9);
    for (const [i, body] of lamps.entries()) {
      const name = `lamp-${i + 1}`;
      const lamp = group(`${name}-`);
      expect(lamp.max.y).toBeLessThan(ridge);
      expect(lamp.min.y - FESTIVAL_FLOOR).toBeGreaterThan(400);
      // a black body, an LED face on each of its four sides, a round black cap over it wider than it
      expect(part(`${name}-body`).material).toBe("black");
      const leds = FESTIVAL_PARTS.filter((p) => new RegExp(`^${name}-led-\\d$`).test(p.name));
      expect(leds.length).toBe(4);
      for (const led of leds) expect(led.material).toBe("ledPanel");
      const cap = part(`${name}-cap`);
      expect(cap.material).toBe("black");
      const capBox = partBounds(cap);
      expect(capBox.max.x - capBox.min.x).toBeGreaterThan(body.max.x - body.min.x + 4);
      expect(capBox.min.y).toBeCloseTo(body.max.y, 1);
      // hanging some way down on a chain of links, turned every other way, from a hook at the ridge to the cap
      const links = FESTIVAL_PARTS.filter((p) => new RegExp(`^${name}-chain-\\d+$`).test(p.name));
      expect(links.length).toBeGreaterThanOrEqual(10);
      for (const link of links) {
        expect(link.material).toBe("chrome");
        expect(link.kind).toBe("tube");
      }
      const chain = modelBounds(links);
      expect(chain.max.y - chain.min.y).toBeGreaterThan(45);
      expect(Math.abs(chain.min.y - capBox.max.y)).toBeLessThan(1.5);
      expect(ridge - chain.max.y).toBeLessThan(30);
      const wide = links.map(partBounds).map((b) => b.max.x - b.min.x > b.max.z - b.min.z);
      for (let k = 1; k < wide.length; k++) expect(wide[k]).toBe(!wide[k - 1]);
      expect(part(`${name}-hook`).material).toBe("chrome");
      // under the body a black hub, four LED tubes folded out from it, slanting up and out to the tent's front,
      // back, left and right, black caps on their ends
      const hub = partBounds(part(`${name}-hub`));
      expect(hub.max.y).toBeCloseTo(body.min.y, 1);
      const ways = new Set<string>();
      for (const k of [1, 2, 3, 4]) {
        const arm = part(`${name}-arm-${k}`);
        expect(arm.material).toBe("ledPanel");
        if (arm.kind !== "tube") throw new Error("no tube");
        const [from, to] = [arm.points[0], arm.points[arm.points.length - 1]];
        expect(to.y - from.y).toBeGreaterThan(10);
        expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(10);
        const out = { x: to.x - from.x, z: to.z - from.z };
        expect(Math.min(Math.abs(out.x), Math.abs(out.z))).toBeLessThan(0.01);
        ways.add(Math.abs(out.x) > Math.abs(out.z) ? `x${Math.sign(out.x)}` : `z${Math.sign(out.z)}`);
        expect(from.y).toBeLessThan(hub.max.y + 1);
        expect(part(`${name}-arm-${k}-cap`).material).toBe("black");
      }
      expect(ways.size).toBe(4);
      expect(FESTIVAL_PARTS.some((p) => p.name === `${name}-arm-5`)).toBe(false);
      // its yellow cable from the hub up to the ridge and along it
      const cable = part(`${name}-cable`);
      expect(cable.material).toBe("pennantYellow");
      const wire = partBounds(cable);
      expect(wire.min.y).toBeLessThan(hub.max.y);
      expect(ridge - wire.max.y).toBeLessThan(30);
      expect(wire.max.z - wire.min.z).toBeGreaterThan(100);
    }
  });

  it("hangs the side walls' tarps like the photo: striped, on rings from a round pipe just outside the posts, two halves laced in the middle", () => {
    const sheet = repeat("tent-wall-half").parts.find((p) => p.name === "tent-wall-sheet") ?? part("");
    const sheetBounds = partBounds(sheet);
    // half a field wide, from the floor to just under the pipe
    expect(sheetBounds.max.x - sheetBounds.min.x).toBeCloseTo(250, 5);
    expect(sheetBounds.min.y).toBeCloseTo(FESTIVAL_FLOOR, 5);
    // stripes on the white, as wide as the white between them: dark green on the outside (+z), only faint inside
    const faint = repeat("tent-wall-half").parts.filter((p) => /^tent-wall-stripe-\d+-inside$/.test(p.name));
    const stripes = repeat("tent-wall-half").parts.filter((p) => /^tent-wall-stripe-\d+$/.test(p.name));
    expect(faint.length).toBe(stripes.length);
    for (const stripe of faint) {
      const b = partBounds(stripe);
      const outside = partBounds(part(stripe.name.replace("-inside", ""), repeat("tent-wall-half").parts));
      expect(stripe.material).toBe("tentStripeFaint");
      expect(b.min.z).toBeLessThan(sheetBounds.min.z);
      expect(b.max.z).toBeLessThanOrEqual(sheetBounds.min.z + 0.01);
      expect(b.min.x).toBeCloseTo(outside.min.x, 5);
      expect(b.max.x).toBeCloseTo(outside.max.x, 5);
    }
    expect(stripes.length).toBeGreaterThanOrEqual(8);
    let striped = 0;
    for (const stripe of stripes) {
      const b = partBounds(stripe);
      expect(stripe.material).toBe("tentStripe");
      expect(b.max.y - b.min.y).toBeCloseTo(sheetBounds.max.y - sheetBounds.min.y, 5);
      expect(b.max.z).toBeGreaterThan(sheetBounds.max.z);
      expect(b.min.z).toBeGreaterThanOrEqual(sheetBounds.max.z - 0.01);
      striped += b.max.x - b.min.x;
    }
    expect(striped).toBeCloseTo(125, 5);
    for (const side of ["left", "right"]) {
      // a round pipe all along the wall, outside the posts, no square purlin at the eaves
      const rail = part(`tent-rail-${side}`);
      const pipe = partBounds(rail);
      const post = partBounds(part(`tent-binder-0-post-${side}`));
      expect(rail.kind).toBe("cylinder");
      // over it the square purlin at the eaves, against the roof, a little further out
      const eavePurlin = partBounds(part(`tent-purlin-${side}`));
      expect(eavePurlin.max.y).toBeCloseTo(FESTIVAL_FLOOR + 300, 5);
      expect(eavePurlin.max.y - eavePurlin.min.y).toBeCloseTo(eavePurlin.max.x - eavePurlin.min.x, 5);
      expect(eavePurlin.min.y).toBeGreaterThan(pipe.max.y);
      expect(eavePurlin.min.y - pipe.max.y).toBeLessThan(5);
      const further = (eavePurlin.min.x + eavePurlin.max.x) / 2 - (pipe.min.x + pipe.max.x) / 2;
      expect(side === "left" ? -further : further).toBeGreaterThan(1);
      expect(Math.abs(further)).toBeLessThan(5);
      expect(pipe.max.z - pipe.min.z).toBeCloseTo(4000, 0);
      expect(side === "left" ? pipe.max.x < post.min.x : pipe.min.x > post.max.x).toBe(true);
      expect(Math.min(Math.abs(pipe.max.x - post.min.x), Math.abs(pipe.min.x - post.max.x))).toBeLessThan(3);
      expect(pipe.max.y).toBeLessThan(FESTIVAL_FLOOR + 300);
      // the tarp hangs right under it, a little gap between
      const pipeX = (pipe.min.x + pipe.max.x) / 2;
      // (turned so that its outside, +z, faces out of the tent)
      const halves = repeat("tent-wall-half").at.filter(
        (at) => Math.abs((at.turn ?? 0) - ((side === "left" ? -1 : 1) * Math.PI) / 2) < 0.01,
      );
      expect(halves.length).toBe(12);
      for (const at of halves) expect(at.x).toBeCloseTo(pipeX, 5);
      expect(sheetBounds.max.y).toBeLessThan(pipe.min.y);
      expect(pipe.min.y - sheetBounds.max.y).toBeLessThan(5);
      // every ring through the tarp's top and round the pipe, a dark patch at its eyelet
      const rings = repeat("tent-wall-half").parts.filter((p) => p.name.startsWith("tent-wall-ring-"));
      expect(rings.length).toBeGreaterThanOrEqual(8);
      for (const ring of rings) {
        const b = partBounds(ring);
        expect(b.min.y).toBeLessThan(sheetBounds.max.y);
        expect(b.max.y).toBeGreaterThan(pipe.max.y);
        expect(b.max.z - b.min.z).toBeGreaterThan(pipe.max.x - pipe.min.x);
        const patch = partBounds(
          repeat("tent-wall-half").parts.find((p) => p.name === ring.name.replace("ring", "patch")) ?? part(""),
        );
        expect(patch.max.y).toBeCloseTo(sheetBounds.max.y, 5);
        expect((patch.min.x + patch.max.x) / 2).toBeCloseTo((b.min.x + b.max.x) / 2, 5);
      }
    }
    // the closure in the middle of every closed field, between its two halves (as in the photo): the one's
    // edge lapping over the other's, staples of the tarp underneath through its eyelets, a tab through each
    const closure = repeat("tent-wall-closure");
    expect(closure.at.length).toBe(repeat("tent-wall-half").at.length / 2);
    for (const at of closure.at) {
      const beside = repeat("tent-wall-half").at.filter(
        (half) => half.turn === at.turn && Math.abs(Math.hypot(half.x - at.x, half.z - at.z) - 125) < 0.01,
      );
      expect(beside.length).toBe(2);
    }
    const named = (name: string): BoxPart => closure.parts.find((p) => p.name === name) ?? part("");
    const flap = partBounds(named("tent-wall-closure-flap"));
    expect(named("tent-wall-closure-flap").material).toBe("tentCanvas");
    // (from the seam over the other half, on its outside, as high as the tarp)
    expect(flap.max.x).toBeCloseTo(0, 5);
    expect(flap.max.x - flap.min.x).toBeGreaterThan(5);
    expect(flap.min.z).toBeGreaterThan(sheetBounds.max.z);
    expect(flap.max.y - flap.min.y).toBeCloseTo(sheetBounds.max.y - sheetBounds.min.y, 5);
    // outside nothing but that overlap: all else of the closure is inside (-z)
    for (const p of closure.parts.filter((q) => q.name !== "tent-wall-closure-flap")) {
      expect(partBounds(p).max.z, p.name).toBeLessThanOrEqual(sheetBounds.min.z + 0.01);
    }
    // (inside a dark green band along the inner tarp's edge at the seam)
    const band = partBounds(named("tent-wall-closure-edge"));
    expect(named("tent-wall-closure-edge").material).toBe("tentStripe");
    expect(band.max.x).toBeCloseTo(0, 5);
    const staples = closure.parts.filter((p) => /^tent-wall-closure-\d+-staple$/.test(p.name));
    expect(staples.length).toBeGreaterThanOrEqual(8);
    for (const [i, staple] of staples.entries()) {
      const s = partBounds(staple);
      const eyelet = partBounds(named(`tent-wall-closure-${i + 1}-eyelet`));
      const tab = partBounds(named(`tent-wall-closure-${i + 1}-tab`));
      // the metal staple standing in out of the inner tarp through its eyelet, within the overlap
      expect(staple.material).toBe("metal");
      expect(named(`tent-wall-closure-${i + 1}-eyelet`).material).toBe("metal");
      expect(sheetBounds.min.z - s.min.z).toBeGreaterThan(1.5);
      expect(s.min.x).toBeGreaterThan(eyelet.min.x);
      expect(s.max.x).toBeLessThan(eyelet.max.x);
      expect(eyelet.max.x).toBeLessThan(band.min.x + 0.01);
      expect(eyelet.min.x).toBeGreaterThan(flap.min.x);
      // the tab through it from above: between the tarp and the staple's bar, narrower than the staple
      expect(tab.max.y).toBeGreaterThan(s.max.y);
      expect(tab.min.y).toBeLessThan(s.min.y);
      expect(tab.max.z).toBeLessThanOrEqual(eyelet.min.z + 0.01);
      expect(tab.min.z).toBeGreaterThan(s.min.z + 0.3);
      expect(tab.max.x - tab.min.x).toBeLessThan(s.max.x - s.min.x - 0.6);
      // inside the tarp's height
      expect(eyelet.max.y).toBeLessThan(sheetBounds.max.y);
      expect(tab.min.y).toBeGreaterThan(sheetBounds.min.y);
    }
  });

  it("hangs a wooden arrow to the toilets left of the emergency exit sign by the chicken grill, pointing to the stage", () => {
    const exit = partBounds(part("exit-sign-counter"));
    const board = part("sign-toilets");
    const b = partBounds(board);
    if (board.kind !== "profile") throw new Error("the sign is no cut board");
    expect(board.material).toBe("signWood");
    // beside the exit sign (which stays over the middle of its entrance's field), on its side towards the
    // stage: left of it, seen from inside the tent; hanging as high, in line with it
    expect((exit.min.z + exit.max.z) / 2).toBeCloseTo(476.1 - 750, 5);
    expect(b.max.z).toBeLessThan(exit.min.z);
    expect(exit.min.z - b.max.z).toBeGreaterThan(20);
    expect(exit.min.z - b.max.z).toBeLessThan(50);
    expect(b.max.y).toBeCloseTo(exit.max.y, 5);
    expect((b.min.x + b.max.x) / 2).toBeCloseTo((exit.min.x + exit.max.x) / 2, 5);
    // lower than the other wooden signs, but more than half as high
    const other = partBounds(part("sign-beer"));
    expect(b.max.y - b.min.y).toBeLessThan(other.max.y - other.min.y - 5);
    expect(b.max.y - b.min.y).toBeGreaterThan((other.max.y - other.min.y) / 2 + 3);
    // cut as an arrow: one point at half its height, at its end towards the stage
    const tips = board.outline.filter((p) => Math.abs(p.z - b.min.z) < 0.01);
    expect(tips.length).toBe(1);
    expect(tips[0].y).toBeCloseTo((b.min.y + b.max.y) / 2, 5);
    expect(board.outline.filter((p) => Math.abs(p.z - b.max.z) < 0.01).length).toBe(2);
    // its lettering on the side towards the tent's middle, on the board's straight part
    const face = partBounds(part("sign-toilets-face"));
    expect(part("sign-toilets-face").material).toBe("signToilets");
    expect(face.max.x).toBeLessThanOrEqual(b.min.x + 0.01);
    expect(face.min.z).toBeGreaterThan(b.min.z + 5);
    expect(face.max.z).toBeCloseTo(b.max.z, 5);
    expect(face.max.y - face.min.y).toBeCloseTo(b.max.y - b.min.y, 5);
    // on two wires up to the purlin
    const purlin = partBounds(part("tent-purlin-right-1"));
    for (const k of [1, 2]) {
      const wire = partBounds(part(`sign-toilets-wire-${k}`));
      // (their own thickness aside)
      expect(Math.abs(wire.min.y - b.max.y)).toBeLessThan(0.5);
      expect(Math.abs(wire.max.y - purlin.min.y)).toBeLessThan(0.5);
      expect(wire.min.z).toBeGreaterThan(face.min.z);
      expect(wire.max.z).toBeLessThan(face.max.z);
    }
  });

  it("opens the second and the last but one side panel at both ends as entrances, their canvas drawn aside", () => {
    for (const side of ["left", "right"]) {
      // two halves of tarp in each of the other six fields
      const halves = repeat("tent-wall-half").at.filter(
        (at) => Math.abs((at.turn ?? 0) - ((side === "left" ? -1 : 1) * Math.PI) / 2) < 0.01,
      );
      expect(halves.length).toBe(2 * (8 - 2));
      for (const k of [1, 6]) {
        expect(halves.some((at) => at.z < 476.1 - k * 500 && at.z > 476.1 - (k + 1) * 500)).toBe(false);
      }
      // no window in an open field, its canvas drawn aside and gathered at both its edges
      for (const k of [1, 6]) {
        expect(FESTIVAL_PARTS.some((p) => p.name.startsWith(`tent-window-${k}-${side}-`))).toBe(false);
        const gathered = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`tent-gathered-${side}-${k}-`)).map(partBounds);
        expect(gathered.length).toBe(2);
        // drawn aside along the pipe, which runs on over the entrance: hanging under it, their rings bunched
        const pipe = partBounds(part(`tent-rail-${side}`));
        const rings = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`tent-drawn-ring-${side}-${k}-`)).map(partBounds);
        expect(rings.length).toBeGreaterThanOrEqual(2 * 8);
        for (const g of gathered) {
          expect((g.min.x + g.max.x) / 2).toBeCloseTo((pipe.min.x + pipe.max.x) / 2, 5);
          expect(g.max.y).toBeLessThan(pipe.min.y);
          expect(pipe.min.y - g.max.y).toBeLessThan(5);
          const own = rings.filter((r) => r.min.z >= g.min.z && r.max.z <= g.max.z);
          expect(own.length).toBe(rings.length / 2);
          for (const r of own) {
            expect(r.max.y).toBeGreaterThan(pipe.max.y);
            expect(r.min.y).toBeLessThan(g.max.y);
          }
        }
        const field = { near: 476.1 - k * 500, far: 476.1 - (k + 1) * 500 };
        for (const g of gathered) {
          expect(g.min.y - FESTIVAL_FLOOR).toBeLessThan(5);
          expect(g.max.y - FESTIVAL_FLOOR).toBeGreaterThan(280);
          const edge = Math.min(Math.abs(g.max.z - field.near), Math.abs(g.min.z - field.far));
          expect(edge).toBeLessThan(80);
        }
      }
    }
  });

  it("makes the gable over the food counter clear above the eaves, letting light in", () => {
    // below the eaves both end walls are striped tarps like the side walls', hanging from a pipe: four fields
    // of two halves each, their dark green stripes outside
    for (const end of [
      { name: "front", z: 476.1, turn: 0 },
      { name: "back", z: 476.1 - 4000, turn: Math.PI },
    ]) {
      const halves = repeat("tent-wall-half").at.filter((at) => Math.abs(at.z - end.z) < 0.01);
      expect(halves.length).toBe(8);
      for (const at of halves) expect(at.turn).toBeCloseTo(end.turn, 5);
      const xs = halves.map((at) => at.x).sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeCloseTo(250, 5);
      expect(xs[0]).toBeCloseTo(-654.6 + 125, 5);
      const pipe = partBounds(part(`tent-rail-${end.name}`));
      expect(pipe.max.x - pipe.min.x).toBeCloseTo(2000, 0);
      expect((pipe.min.z + pipe.max.z) / 2).toBeCloseTo(end.z, 5);
    }
    expect(FESTIVAL_PARTS.some((p) => p.name === "tent-wall-front")).toBe(false);
    const upper = part("tent-gable-front");
    expect(upper.material).toBe("gableClear");
    const b = partBounds(upper);
    expect(b.min.y - FESTIVAL_FLOOR).toBeCloseTo(300, 0);
    expect(b.max.y - FESTIVAL_FLOOR).toBeCloseTo(640, 0);
    // the other end stays closed canvas above the eaves, up to the ridge
    expect(part("tent-wall-back").material).toBe("tentCanvas");
    expect(partBounds(part("tent-wall-back")).min.y - FESTIVAL_FLOOR).toBeCloseTo(300, 0);
    expect(partBounds(part("tent-wall-back")).max.y - FESTIVAL_FLOOR).toBeCloseTo(640, 0);
  });

  it("sets white tables behind the food counter as an E, the grill and the fryer in its two bays", () => {
    // beer tables with a white wooden board laid on their brown top
    const parts = repeat("white-table").parts;
    const top = parts.find((p) => p.name === "white-table-top-board");
    const cover = parts.find((p) => p.name === "white-table-cover");
    expect(top?.material).toBe("tableWood");
    expect(cover?.material).toBe("tableWhite");
    if (!top || !cover) throw new Error("no top or cover");
    expect(partBounds(cover).min.y).toBeCloseTo(partBounds(top).max.y, 5);
    expect(partBounds(cover).max.x - partBounds(cover).min.x).toBeGreaterThanOrEqual(BEER_TABLE_LENGTH - 1);
    // the E: three arms turned across (from the one by the chicken grill on), joined by two straight ones
    const tables = copies("white-table");
    const placed = repeat("white-table").at;
    const arms = tables.filter((_, i) => Math.abs((placed[i].turn ?? 0) - Math.PI / 2) < 1e-6);
    const spine = tables.filter((_, i) => (placed[i].turn ?? 0) === 0);
    expect(arms.length).toBe(3);
    expect(spine.length).toBe(2);
    arms.sort((a, b) => a.min.x - b.min.x);
    spine.sort((a, b) => a.min.x - b.min.x);
    for (const [k, t] of spine.entries()) {
      // each straight one between two arms, at their front ends: the E's closed side towards the counter
      expect(t.min.x).toBeCloseTo(arms[k].max.x, 0);
      expect(t.max.x).toBeCloseTo(arms[k + 1].min.x, 0);
      expect(t.min.z).toBeCloseTo(arms[k].min.z, 0);
    }
    // a beer bench stowed under each of the two straight ones at its front, none under the arms
    const benches = copies("white-bench");
    expect(benches.length).toBe(2);
    benches.sort((a, b) => a.min.x - b.min.x);
    for (const [k, bench] of benches.entries()) {
      const t = spine[k];
      expect(bench.min.x).toBeGreaterThanOrEqual(t.min.x);
      expect(bench.max.x).toBeLessThanOrEqual(t.max.x);
      expect(bench.min.z).toBeGreaterThan(t.min.z);
      expect(bench.max.z).toBeLessThan(t.max.z);
      expect(bench.min.y).toBeCloseTo(t.min.y, 1);
      expect(bench.max.y - bench.min.y).toBeCloseTo(BEER_SET.bench.h, 0);
    }
    const benchTop = repeat("white-bench").parts.find((p) => p.name === "white-bench-top");
    expect(benchTop?.material).toBe("tableWood");
    // nearer the registers than the chicken grill: its first arm a little right of the box
    const chicken = group("kitchen-chicken-grill-");
    expect(arms[0].min.x - box.max.x).toBeGreaterThan(50);
    expect(arms[0].min.x - box.max.x).toBeLessThan(200);
    expect(chicken.min.x - arms[2].max.x).toBeGreaterThan(400);
    // in the bays between the arms, behind the spine: the grill in one, the fryer in the other
    const bays = [0, 1].map((k) => ({ from: arms[k].max.x, to: arms[k + 1].min.x, front: spine[k].max.z }));
    const inBay = (b: Bounds): number =>
      bays.findIndex(
        (bay) => b.min.x > bay.from && b.max.x < bay.to && b.min.z >= bay.front - 0.01 && b.max.z <= arms[0].max.z,
      );
    const grillBay = inBay(group("kitchen-grill-"));
    const fryerBay = inBay(group("kitchen-fryer-"));
    expect(grillBay).toBeGreaterThanOrEqual(0);
    expect(fryerBay).toBeGreaterThanOrEqual(0);
    expect(grillBay).not.toBe(fryerBay);
    // a walk away from the counter, clear of each other and of the kitchen's walls
    const counterBack = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-top-"))).max.z;
    const kitchen = group("kitchen-");
    for (const t of tables) {
      expect(t.min.z - counterBack).toBeGreaterThan(60);
      expect(t.max.z).toBeLessThan(kitchen.max.z);
      expect(t.min.x).toBeGreaterThan(box.max.x + BEER_TABLE_LENGTH / 2);
    }
    for (let i = 0; i < tables.length; i++) {
      for (let j = i + 1; j < tables.length; j++) expect(overlap(tables[i], tables[j])).toBe(false);
    }
  });

  it("stands a double sink behind the registers at the end wall's post, turned along the tent, a wooden wall behind it", () => {
    const basin = group("wash-basin-");
    // the cabinet with its top (the bowls' openings in it): hip high, long along the tent
    const cabinet = modelBounds([part("wash-basin-cabinet"), part("wash-basin-top")]);
    expect(part("wash-basin-cabinet").material).toBe("stainless");
    expect(cabinet.min.y).toBeCloseTo(WOODEN_FLOOR, 1);
    expect(cabinet.max.y - cabinet.min.y).toBeGreaterThan(80);
    expect(cabinet.max.y - cabinet.min.y).toBeLessThan(95);
    expect(cabinet.max.z - cabinet.min.z).toBeGreaterThan(cabinet.max.x - cabinet.min.x);
    // two bowls side by side along it
    const bowls = [1, 2].map((k) => partBounds(part(`wash-basin-bowl-${k}`)));
    expect(bowls[0].max.z).toBeLessThan(bowls[1].min.z);
    for (const bowl of bowls) {
      expect(bowl.min.x).toBeGreaterThanOrEqual(cabinet.min.x);
      expect(bowl.max.x).toBeLessThanOrEqual(cabinet.max.x);
      expect(bowl.max.y).toBeLessThan(cabinet.max.y);
    }
    // one tap between them, its spout long enough to swing over either bowl
    const tap = part("wash-basin-tap");
    if (tap.kind !== "tube") throw new Error("the tap is no tube");
    const foot = tap.points[0];
    expect(foot.z).toBeGreaterThan(bowls[0].max.z);
    expect(foot.z).toBeLessThan(bowls[1].min.z);
    const spoutTop = tap.points[1];
    const tip = tap.points[tap.points.length - 2];
    const reach = Math.hypot(tip.x - spoutTop.x, tip.z - spoutTop.z);
    for (const bowl of bowls) {
      const middle = { x: (bowl.min.x + bowl.max.x) / 2, z: (bowl.min.z + bowl.max.z) / 2 };
      expect(Math.abs(Math.hypot(middle.x - foot.x, middle.z - foot.z) - reach)).toBeLessThan(6);
    }
    // standing over one of the bowls
    const end = tap.points[tap.points.length - 1];
    expect(
      bowls.some((bowl) => end.x > bowl.min.x && end.x < bowl.max.x && end.z > bowl.min.z && end.z < bowl.max.z),
    ).toBe(true);
    // the wooden wall behind it, beside the post, the soap and the paper towels on it
    const wall = partBounds(part("wash-basin-wall"));
    expect(part("wash-basin-wall").material).toBe("tableWood");
    expect(wall.max.x).toBeLessThanOrEqual(cabinet.min.x + 0.01);
    expect(wall.max.y - cabinet.max.y).toBeGreaterThan(60);
    expect(wall.max.z - wall.min.z).toBeGreaterThanOrEqual(cabinet.max.z - cabinet.min.z - 0.01);
    // only soap on it: a dispenser over each bowl
    bowls.forEach((bowl, k) => {
      const b = partBounds(part(`wash-basin-soap-${k + 1}`));
      expect(b.min.x).toBeCloseTo(wall.max.x, 5);
      expect(b.min.y).toBeGreaterThan(cabinet.max.y);
      expect((b.min.z + b.max.z) / 2).toBeCloseTo((bowl.min.z + bowl.max.z) / 2, 5);
    });
    // following on towards the counter a single sink, a little lower, the wooden wall on behind it
    const single = modelBounds([part("wash-basin-single-cabinet"), part("wash-basin-single-top")]);
    expect(part("wash-basin-single-cabinet").material).toBe("stainless");
    expect(single.max.z).toBeCloseTo(cabinet.min.z, 5);
    expect(single.min.x).toBeCloseTo(cabinet.min.x, 5);
    expect(single.max.x).toBeCloseTo(cabinet.max.x, 5);
    expect(single.min.y).toBeCloseTo(WOODEN_FLOOR, 1);
    expect(cabinet.max.y - single.max.y).toBeGreaterThan(5);
    expect(cabinet.max.y - single.max.y).toBeLessThan(20);
    expect(single.max.z - single.min.z).toBeLessThan(cabinet.max.z - cabinet.min.z);
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("wash-basin-single-bowl")).length).toBe(1);
    const oneBowl = partBounds(part("wash-basin-single-bowl"));
    expect(oneBowl.min.z).toBeGreaterThan(single.min.z);
    expect(oneBowl.max.z).toBeLessThan(single.max.z);
    expect(oneBowl.max.y).toBeLessThan(single.max.y);
    const ownTap = part("wash-basin-single-tap");
    if (ownTap.kind !== "tube") throw new Error("the single sink's tap is no tube");
    const spout = ownTap.points[ownTap.points.length - 1];
    expect(spout.x).toBeGreaterThan(oneBowl.min.x);
    expect(spout.x).toBeLessThan(oneBowl.max.x);
    expect(spout.z).toBeGreaterThan(oneBowl.min.z);
    expect(spout.z).toBeLessThan(oneBowl.max.z);
    expect(spout.y).toBeGreaterThan(single.max.y);
    const singleWall = partBounds(part("wash-basin-single-wall"));
    expect(part("wash-basin-single-wall").material).toBe("tableWood");
    expect(singleWall.max.z).toBeCloseTo(wall.min.z, 5);
    expect(singleWall.min.z).toBeCloseTo(single.min.z, 5);
    expect(singleWall.max.y).toBeCloseTo(wall.max.y, 5);
    expect(singleWall.max.x).toBeCloseTo(wall.max.x, 5);
    // the paper towels on that wall, over the single sink
    const towels = partBounds(part("wash-basin-towels"));
    expect(towels.min.x).toBeCloseTo(singleWall.max.x, 5);
    expect(towels.min.y).toBeGreaterThan(single.max.y);
    expect(towels.max.y).toBeLessThan(singleWall.max.y);
    expect(towels.min.z).toBeGreaterThan(singleWall.min.z);
    expect(towels.max.z).toBeLessThan(singleWall.max.z);
    const posts = FESTIVAL_PARTS.filter((p) => /^tent-gable-post-front-\d$/.test(p.name)).map(partBounds);
    const middle = (b: Bounds): number => (b.min.x + b.max.x) / 2;
    const nearest = posts.sort((a, b) => Math.abs(middle(a) - middle(box)) - Math.abs(middle(b) - middle(box)))[0];
    expect(wall.min.x - nearest.max.x).toBeGreaterThanOrEqual(0);
    expect(wall.min.x - nearest.max.x).toBeLessThan(5);
    expect(basin.max.z).toBeLessThan(partBounds(part("tent-floor")).max.z);
    expect(cabinet.max.z).toBeGreaterThan(nearest.min.z);
    // behind the register, clear of everything else there
    expect(single.min.z).toBeGreaterThan(partBounds(part("chair-seat")).max.z);
    for (const other of [group("dish-trailer-"), group("kitchen-"), ...copies("white-table")]) {
      expect(overlap(basin, other)).toBe(false);
    }
  });

  it("sets two white tables one after the other right behind the sink, towards the dish trailer, and one alone by the chicken's counter", () => {
    const tables = copies("white-side-table");
    expect(repeat("white-side-table").parts.find((p) => p.name === "white-table-cover")?.material).toBe("tableWhite");
    expect(tables.length).toBe(3);
    const wall = partBounds(part("wash-basin-wall"));
    const trailer = group("dish-trailer-");
    const across = (b: Bounds): number => b.max.x - b.min.x;
    const along = (b: Bounds): number => b.max.z - b.min.z;
    // at the sink: right behind its wooden wall (on the dish trailer's side), lengthwise along it, the first
    // before the end wall's gable post there (clear of it and its foot), the second following on towards the counter
    const atSink = tables.filter((t) => t.max.x <= wall.min.x).sort((a, b) => b.max.z - a.max.z);
    expect(atSink.length).toBe(2);
    for (const t of atSink) {
      expect(along(t)).toBeGreaterThan(across(t));
      expect(wall.min.x - t.max.x).toBeGreaterThanOrEqual(0);
      expect(wall.min.x - t.max.x).toBeLessThan(20);
      expect(t.min.x - trailer.max.x).toBeGreaterThan(150);
    }
    expect(wall.max.z - atSink[0].max.z).toBeLessThan(50);
    // (the post's steel foot on the ground: nothing of a table stands on it either)
    const plate = partBounds(part("post-foot-gable-front-1-plate"));
    for (const t of atSink) {
      expect(overlap(t, partBounds(part("tent-gable-post-front-1")))).toBe(false);
      expect(t.max.z).toBeLessThan(plate.min.z);
    }
    expect(plate.min.z - atSink[0].max.z).toBeLessThan(20);
    expect(atSink[0].min.z - atSink[1].max.z).toBeGreaterThanOrEqual(0);
    expect(atSink[0].min.z - atSink[1].max.z).toBeLessThan(5);
    expect(Math.abs(atSink[0].min.x - atSink[1].min.x)).toBeLessThan(0.01);
    // by the chicken's counter: alone behind it (and the aisle before it), turned across it (as the E's arms),
    // between the white E and the chicken grill
    const chickenCounter = modelBounds(FESTIVAL_PARTS.filter((p) => /^counter-[56]-/.test(p.name)));
    const byChicken = tables.filter((t) => t.max.x > chickenCounter.min.x);
    expect(byChicken.length).toBe(1);
    const [alone] = byChicken;
    expect(along(alone)).toBeGreaterThan(across(alone));
    expect(alone.min.z - chickenCounter.max.z).toBeGreaterThan(60);
    expect(alone.max.x).toBeLessThan(chickenCounter.max.x + 1);
    expect(alone.min.x).toBeGreaterThan(Math.max(...copies("white-table").map((t) => t.max.x)) + 60);
    expect(group("kitchen-chicken-grill-").min.x - alone.max.x).toBeGreaterThan(60);
    // halfway between the white E and the chicken grill's cabinet: as much room on either side
    const cabinet = partBounds(part("kitchen-chicken-grill-base"));
    const lastArm = Math.max(...copies("white-table").map((t) => t.max.x));
    expect(cabinet.min.x - alone.max.x).toBeCloseTo(alone.min.x - lastArm, 0);
    expect(cabinet.min.x - alone.max.x).toBeGreaterThan(200);
    // clear of everything there (the kitchen's things each on its own: together they span the whole kitchen)
    // (but for the food warmer, which stands on the one alone)
    const kitchen = FESTIVAL_PARTS.filter(
      (p) => p.name.startsWith("kitchen-") && !p.name.startsWith("kitchen-warmer-"),
    ).map(partBounds);
    for (const t of tables) {
      for (const other of [
        group("dish-trailer-"),
        group("wash-basin-"),
        ...kitchen,
        group("return-"),
        group("waste-bin-"),
        ...copies("white-table"),
      ]) {
        expect(overlap(t, other)).toBe(false);
      }
    }
  });

  it("puts a bench under each counter table, both registers plugged into a power strip on the one below them", () => {
    const tableTops = [
      modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-top-"))),
      ...FESTIVAL_PARTS.filter((p) => /^counter-\d+-top-board$/.test(p.name)).map((_, k) =>
        modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith(`counter-${k + 1}-top-`))),
      ),
    ];
    for (const [k, top] of tableTops.entries()) {
      const bench = partBounds(part(`under-bench-${k}-top`));
      // joined end to end like the tables, a joint between two benches (the aisle before the chicken's)
      const before = k > 0 ? tableTops[k].min.x - tableTops[k - 1].max.x : 0;
      if (k > 0 && before < 1) expectJoint(bench.min.x - partBounds(part(`under-bench-${k - 1}-top`)).max.x);
      expect(bench.max.y).toBeLessThan(0);
      expect((bench.min.x + bench.max.x) / 2).toBeCloseTo((top.min.x + top.max.x) / 2, 5);
      expect(Math.abs((bench.min.z + bench.max.z) / 2)).toBeLessThan(20);
    }
    // in the festival tent both registers' cables run down to a black power strip on the bench under them
    const named = (name: string): BoxPart => {
      const found = FESTIVAL_POWER_PARTS.find((p) => p.name === name);
      if (!found) throw new Error(`missing ${name}`);
      return found;
    };
    const stripPart = named("power-strip");
    expect(stripPart.material).toBe("black");
    if (stripPart.kind !== "flat") throw new Error("the strip is no flat part");
    expect(stripPart.holes?.length).toBe(3);
    const strip = partBounds(stripPart);
    const bench = partBounds(part("under-bench-0-top"));
    expect(strip.min.y).toBeCloseTo(bench.max.y, 5);
    expect(strip.min.x).toBeGreaterThanOrEqual(bench.min.x);
    expect(strip.max.x).toBeLessThanOrEqual(bench.max.x);
    // three German sockets, detailed like the strip in the box: a recess, two pin holes, two earthing clips
    for (let i = 1; i <= 3; i++) {
      const socket = partBounds(named(`power-strip-socket-${i}`));
      expect(strip.max.y - socket.max.y).toBeGreaterThan(1);
      expect(FESTIVAL_POWER_PARTS.filter((p) => p.name.startsWith(`power-strip-socket-${i}-pin-`)).length).toBe(2);
      expect(FESTIVAL_POWER_PARTS.filter((p) => p.name.startsWith(`power-strip-socket-${i}-earth-`)).length).toBe(2);
    }
    // both plugged in: a plug down in a socket each, its cable ending on its top
    const boxCable = BOX_PARTS.find((p) => p.name === "power-cable");
    if (boxCable?.kind !== "tube") throw new Error("no cable");
    const second = repeat("register").at[0];
    for (const [i, name] of ["power-festival-cable", "power-festival-cable-2"].entries()) {
      const cable = named(name);
      if (cable.kind !== "tube") throw new Error(`${name} is no tube`);
      const start = boxCable.points[0];
      // (the box on its table on the wooden floor)
      const at = i === 0 ? { x: 0, y: FESTIVAL_BOX_RISE, z: 0 } : second;
      const from = { x: start.x + at.x, y: start.y + at.y, z: start.z + at.z };
      expect(cable.points[0].x).toBeCloseTo(from.x, 5);
      expect(cable.points[0].y).toBeCloseTo(from.y, 5);
      expect(cable.points[0].z).toBeCloseTo(from.z, 5);
      // the box (on the left) in the first socket, the second register (on the right) in the second
      const plug = partBounds(named(`power-strip-plug-${i + 1}`));
      const socket = partBounds(named(`power-strip-socket-${i + 1}`));
      expect(plug.min.y).toBeCloseTo(socket.max.y, 5);
      const end = cable.points[cable.points.length - 1];
      expect(end.y).toBeCloseTo(plug.max.y, 1);
      expect(end.x).toBeGreaterThan(plug.min.x);
      expect(end.x).toBeLessThan(plug.max.x);
      // over the table's back edge, not through its top
      expect(Math.max(...cable.points.map((q) => q.z))).toBeGreaterThan(30);
    }
    // the cables lie on the tarp and run through no wood: not the table's top, its frames or the bench
    const wood = FESTIVAL_PARTS.filter(
      (p) =>
        p.name.startsWith("table-top-") ||
        p.name.startsWith("table-leg-") ||
        p.name.startsWith("table-brace-") ||
        p.name.startsWith("under-bench-0-") ||
        p.name.startsWith("counter-tarp-"),
    ).map((p) => ({ name: p.name, b: partBounds(p) }));
    // the strip's own cord too: round the bench, not through it
    for (const name of ["power-festival-cable", "power-festival-cable-2", "power-strip-cord"]) {
      const cable = named(name);
      if (cable.kind !== "tube") throw new Error(`${name} is no tube`);
      // along the curve the 3D view draws through its points, not just at them
      const samples = curveThrough(cable.points);
      for (const q of samples) {
        for (const { name: other, b } of wood) {
          // the cable's axis closer to the part than its radius (round an edge it may come close to the corner)
          const away = Math.hypot(
            Math.max(b.min.x - q.x, 0, q.x - b.max.x),
            Math.max(b.min.y - q.y, 0, q.y - b.max.y),
            Math.max(b.min.z - q.z, 0, q.z - b.max.z),
          );
          const inside = away < cable.radius - 0.01;
          expect(inside, `${name} in ${other} at ${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)}`).toBe(false);
        }
      }
      if (name === "power-strip-cord") continue;
      // where it runs over the table, it lies on the tarp
      const tarp = partBounds(part("counter-tarp-top"));
      // (its lowest run over the table a millimeter above it at most, so the smooth curve never dips into it)
      const over = cable.points.filter((c) => c.y > tarp.min.y && Math.abs(c.z) < 30);
      const lowest = Math.min(...over.map((c) => c.y));
      expect(lowest - cable.radius - tarp.max.y).toBeGreaterThanOrEqual(0);
      expect(lowest - cable.radius - tarp.max.y).toBeLessThan(0.15);
      // a run along it, not just a touch
      const run = over.filter((c) => c.y === lowest);
      expect(Math.max(...run.map((c) => c.x)) - Math.min(...run.map((c) => c.x))).toBeGreaterThan(5);
    }
    // each cable down the back edge beside its own register, under neither
    const myBox = modelBounds(BOX_PARTS.filter((p) => p.cable === undefined && !p.name.startsWith("sumup-")));
    const secondBox = copies("register").find((b) => b.min.x > myBox.max.x);
    if (!secondBox) throw new Error("no second register");
    for (const name of ["power-festival-cable", "power-festival-cable-2"]) {
      const cable = named(name);
      if (cable.kind !== "tube") throw new Error(`no tube ${name}`);
      for (const q of cable.points.filter((c) => c.z > myBox.max.z)) {
        for (const b of [myBox, secondBox]) expect(q.x <= b.min.x || q.x >= b.max.x, name).toBe(true);
      }
    }
  });

  it("lets the green tarps hang down about 10 cm over the tables' back edges too", () => {
    const backs = [
      { tarp: "counter-tarp", tables: modelBounds(FESTIVAL_PARTS.filter((p) => /^counter-\d+-top-/.test(p.name))) },
      {
        tarp: "counter-tarp-chicken",
        tables: modelBounds(FESTIVAL_PARTS.filter((p) => /^counter-\d+-top-/.test(p.name))),
      },
      { tarp: "return-tarp", tables: modelBounds(FESTIVAL_PARTS.filter((p) => /^return-table-\d-top-/.test(p.name))) },
    ];
    for (const { tarp, tables } of backs) {
      const top = partBounds(part(`${tarp}-top`));
      const back = partBounds(part(`${tarp}-back`));
      expect(part(`${tarp}-back`).material).toBe("tarpGreen");
      // behind the back edge (+z), from the tarp's top down about 10 cm
      expect(back.min.z).toBeGreaterThanOrEqual(tables.max.z);
      expect(back.max.y).toBeCloseTo(top.max.y, 5);
      expect(top.max.y - back.min.y).toBeGreaterThan(8);
      expect(top.max.y - back.min.y).toBeLessThan(12);
      expect(back.max.x - back.min.x).toBeCloseTo(top.max.x - top.min.x, 5);
    }
    // the bar's: its back is towards the wall (-x)
    const barTables = copies("bar-table");
    const top = partBounds(part("bar-tarp-top"));
    const back = partBounds(part("bar-tarp-back"));
    expect(back.max.x).toBeLessThanOrEqual(Math.min(...barTables.map((t) => t.min.x)));
    expect(top.max.y - back.min.y).toBeGreaterThan(8);
    expect(top.max.y - back.min.y).toBeLessThan(12);
  });

  it("lays wooden boards along the food side and at the bar, gravel everywhere else", () => {
    const tent = partBounds(part("tent-floor"));
    // the tent's floor is gravel, the boards on it (things on the gravel sink in a little)
    expect(part("tent-floor").material).toBe("gravel");
    expect(tent.max.y).toBeLessThan(FESTIVAL_FLOOR);
    expect(FESTIVAL_FLOOR - tent.max.y).toBeLessThan(1);
    // the floor as in the photo: elements 5 m long, of single slats about 15 cm apart with a few cm of air
    // between two, lying on bearers across (7 to an element); cut out round the posts' feet; its top a little
    // higher than the tent's floor level
    const boards = (name: string, along: "x" | "z", full = true): Bounds => {
      const across = along === "x" ? "z" : "x";
      const laid = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`${name}-`));
      const slats = laid.filter((p) => new RegExp(`^${name}-\\d+$`).test(p.name));
      const bearers = laid.filter((p) => new RegExp(`^${name}-bearer-\\d+$`).test(p.name));
      expect(slats.length + bearers.length).toBe(laid.length);
      // (the small stretch where the dishes come back has fewer)
      expect(slats.length).toBeGreaterThan(full ? 40 : 10);
      for (const p of laid) expect(p.material).toBe("floorBoards");
      // the slats: thin, their top over the floor's level, none longer than an element, none wider than a slat
      for (const p of slats) {
        const b = partBounds(p);
        expect(p.grain).toBe(along);
        expect(b.max.y - FESTIVAL_FLOOR).toBeGreaterThan(1);
        expect(b.max.y - FESTIVAL_FLOOR).toBeLessThan(4);
        expect(b.max.y - b.min.y).toBeGreaterThan(1.5);
        expect(b.max.y - b.min.y).toBeLessThan(4);
        expect(b.max[along] - b.min[along]).toBeLessThanOrEqual(500 + 1e-6);
        expect(b.max[across] - b.min[across]).toBeLessThanOrEqual(12 + 1e-6);
      }
      // no element is cut: every slat as long as an element (but for the joint to the next) and of its whole width
      for (const p of slats) {
        const b = partBounds(p);
        expect(b.max[along] - b.min[along], p.name).toBeGreaterThanOrEqual(499 - 1e-6);
        expect(b.max[across] - b.min[across], p.name).toBeCloseTo(12, 5);
      }
      for (const [i, p] of slats.entries()) {
        for (const other of slats.slice(i + 1)) expect(overlap(partBounds(p), partBounds(other))).toBe(false);
      }
      // row by row about 15 cm apart, air between two rows
      const rows = [...new Set(slats.map((p) => Math.round(partBounds(p).min[across] * 100) / 100))].sort(
        (a, b) => a - b,
      );
      expect(rows.length).toBeGreaterThan(full ? 10 : 5);
      for (let k = 1; k < rows.length; k++) {
        if (rows[k] - rows[k - 1] < 14) continue;
        expect(rows[k] - rows[k - 1]).toBeCloseTo(15, 5);
      }
      const whole = slats.map(partBounds).filter((b) => b.max[across] - b.min[across] > 11.99);
      expect(whole.length).toBeGreaterThan(slats.length / 2);
      // the bearers: across under the slats, lying on the gravel, as thick as the slats on them, seven under a
      // whole element
      const start = modelBounds(slats).min[along];
      const places = new Set<number>();
      for (const p of bearers) {
        const b = partBounds(p);
        expect(p.grain).toBe(across);
        expect(b.max.y).toBeLessThanOrEqual(Math.min(...slats.map((s) => partBounds(s).min.y)) + 1e-6);
        expect(b.min.y).toBeCloseTo(tent.max.y, 5);
        const slat = partBounds(slats[0]);
        expect(b.max.y - b.min.y).toBeCloseTo(slat.max.y - slat.min.y, 5);
        expect(b.max[along] - b.min[along]).toBeLessThan(12);
        const from = Math.round(b.min[along] * 100) / 100;
        if (from > start && b.max[along] < start + 500) places.add(from);
      }
      if (full) expect(places.size).toBe(7);
      else expect(bearers.length).toBeGreaterThanOrEqual(2);
      return modelBounds(laid);
    };
    // the strips the posts' feet stand in, along the walls, are left free of elements: planks lie there, each
    // from one foot to the next, side by side all across the strip
    const plates = (pattern: RegExp): Bounds[] =>
      FESTIVAL_PARTS.filter((p) => pattern.test(p.name))
        .map(partBounds)
        .sort((a, b) => a.min.x - b.min.x || a.min.z - b.min.z);
    const planks = (where: string): Bounds[] => {
      const laid = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`floor-boards-plank-${where}-`));
      expect(laid.length).toBeGreaterThanOrEqual(1);
      for (const p of laid) {
        expect(p.material).toBe("floorBoards");
        expect(partBounds(p).min.y).toBeCloseTo(tent.max.y, 5);
        expect(partBounds(p).max.y - FESTIVAL_FLOOR).toBeGreaterThan(1);
      }
      return laid.map(partBounds);
    };
    // behind the food counter: across the tent, from the far side wall's strip three whole elements
    const food = boards("floor-boards-food", "x");
    // laid across the tent (along the counter), the bar's along it
    expect(part("floor-boards-food-1").grain).toBe("x");
    expect(part("floor-boards-bar-1").grain).toBe("z");
    const sideFeet = plates(/^post-foot-binder-[01]-right-plate$/);
    const endFeet = plates(/^post-foot-gable-front-\d-plate$/);
    // (a small gap between the elements and the planks, so they are seen as laid on their own)
    const apart = 2;
    expect(food.max.x).toBeCloseTo(sideFeet[0].min.x - 2 - apart, 5);
    // from the chicken grill's side two elements end to end, then room for just one plank across (as wide as
    // the side wall's), which lies there, then the third element
    // (in three boards end to end, a small gap between two: a short one just under the counter's table, the
    // rest in two halves)
    const cross = planks("cross").sort((a, b) => a.min.z - b.min.z);
    expect(cross.length).toBe(3);
    const counterTable = modelBounds(FESTIVAL_PARTS.filter((p) => /^counter-\d+-top-/.test(p.name)));
    expect(cross[0].max.z).toBeCloseTo(counterTable.max.z, 5);
    expect(cross[0].min.z).toBeLessThanOrEqual(counterTable.min.z);
    expect(cross[1].min.z - cross[0].max.z).toBeCloseTo(1, 5);
    expect(cross[2].min.z - cross[1].max.z).toBeCloseTo(1, 5);
    expect(cross[1].max.z - cross[1].min.z).toBeCloseTo(cross[2].max.z - cross[2].min.z, 5);
    expect(cross[0].max.z - cross[0].min.z).toBeLessThan((cross[1].max.z - cross[1].min.z) / 2);
    for (const board of cross) {
      expect(board.min.x).toBeCloseTo(cross[0].min.x, 5);
      expect(board.max.x).toBeCloseTo(cross[0].max.x, 5);
    }
    const foodSlats = FESTIVAL_PARTS.filter((p) => /^floor-boards-food-\d+$/.test(p.name)).map(partBounds);
    const unique = (values: number[]): number[] =>
      [...new Set(values.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
    const begins = unique(foodSlats.map((b) => b.min.x));
    const ends = unique(foodSlats.map((b) => b.max.x));
    expect(begins.length).toBe(3);
    expect(begins[2] - ends[1]).toBeCloseTo(1, 5);
    const crossWide = cross[0].max.x - cross[0].min.x;
    expect(cross[0].min.x).toBeCloseTo(ends[0] + apart, 5);
    expect(cross[0].max.x).toBeCloseTo(begins[1] - apart, 5);
    expect(crossWide).toBeGreaterThan(25);
    expect(crossWide).toBeLessThan(50);
    expect(cross[0].min.z).toBeCloseTo(food.min.z, 5);
    expect(cross[2].max.z).toBeCloseTo(food.max.z, 5);
    expect(food.max.x - food.min.x).toBeCloseTo(1500 + crossWide + 2 * apart, 5);
    expect(food.max.z).toBeCloseTo(endFeet[0].min.z - 2 - apart, 5);
    // where the dishes come back the floor is turned a quarter (along the tent): one whole element from the
    // end wall's strip, its slats from the food's floor towards the dish trailer's open side; none under the
    // trailer and on to the side wall - gravel there
    const returned = boards("floor-boards-return", "z", false);
    const trailerBody = group("dish-trailer-body-");
    expect(returned.min.x).toBeGreaterThanOrEqual(trailerBody.max.x - 1e-6);
    // (only whole slats: less than a slat's room left before the trailer)
    expect(returned.min.x - trailerBody.max.x).toBeLessThan(15);
    // (and a small gap where the floor turns)
    expect(returned.max.x).toBeCloseTo(food.min.x - apart, 5);
    expect(returned.max.z - returned.min.z).toBeCloseTo(500, 5);
    // its front edge in line with the food's floor; no plank behind it at the end wall
    expect(returned.min.z).toBeCloseTo(food.min.z, 5);
    expect(returned.max.z).toBeLessThan(tent.max.z);
    for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith("floor-boards-"))) {
      const b = partBounds(p);
      expect(
        b.max.x <= trailerBody.min.x || b.min.x >= trailerBody.max.x - 1e-6 || b.max.z <= trailerBody.min.z,
        p.name,
      ).toBe(true);
    }
    const front = partBounds(part("counter-tarp-front")).min.z;
    expect(food.min.z).toBeLessThanOrEqual(front);
    expect(front - food.min.z).toBeLessThan(20);
    // along the end wall: planks from foot to foot (and on to the far side wall's strip), as wide as the strip
    const endPlanks = planks("end");
    for (const [k, foot] of endFeet.entries()) {
      // (after the last foot on to the far side wall's strip)
      const until = k + 1 < endFeet.length ? endFeet[k + 1].min.x - 2 : food.max.x + apart;
      const between = endPlanks.filter((b) => b.min.x > foot.min.x && b.max.x < until + 1);
      // (a single board, as wide as the strip)
      expect(between.length).toBe(1);
      for (const b of between) {
        expect(b.min.x).toBeCloseTo(foot.max.x + 2, 5);
        expect(b.max.x).toBeCloseTo(until, 5);
      }
      expect(Math.min(...between.map((b) => b.min.z))).toBeCloseTo(food.max.z + apart, 5);
      expect(Math.max(...between.map((b) => b.max.z))).toBeCloseTo(tent.max.z, 5);
    }
    expect(Math.min(...endPlanks.map((b) => b.min.x))).toBeCloseTo(food.min.x, 5);
    // along the far side wall: one plank between its two feet, from the food's floor to the wall
    const sidePlanks = planks("side");
    expect(sidePlanks.length).toBe(1);
    for (const b of sidePlanks) {
      expect(b.min.z).toBeCloseTo(sideFeet[0].max.z + 2, 5);
      expect(b.max.z).toBeCloseTo(sideFeet[1].min.z - 2, 5);
    }
    expect(Math.min(...sidePlanks.map((b) => b.min.x))).toBeCloseTo(food.max.x + apart, 5);
    expect(Math.max(...sidePlanks.map((b) => b.max.x))).toBeCloseTo(tent.max.x, 5);
    // no plank or element under or over a foot's plate
    const allPlates = plates(/^post-foot-.*-plate$/);
    for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith("floor-boards-"))) {
      for (const plate of allPlates) expect(overlap(partBounds(p), plate), p.name).toBe(false);
    }
    // at the bar: beside the side wall's strip over the bar's depth, from the end of the wooden bar in whole
    // elements to the waiters' registers; planks between the feet along the side wall
    const bar = boards("floor-boards-bar", "z");
    const barPlanks = planks("bar");
    expect(Math.min(...barPlanks.map((b) => b.min.x))).toBeCloseTo(tent.min.x, 5);
    expect(Math.max(...barPlanks.map((b) => b.max.x))).toBeCloseTo(bar.min.x - apart, 5);
    const barTables = copies("bar-table");
    expect(bar.max.x).toBeGreaterThanOrEqual(Math.max(...barTables.map((t) => t.max.x)));
    expect(bar.max.x).toBeLessThan(tent.min.x + 500);
    const waiters = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("bar-end-")));
    expect(bar.max.z).toBeGreaterThanOrEqual(waiters.max.z - 1e-6);
    expect(bar.max.z - waiters.max.z).toBeLessThan(10);
    expect(bar.min.z).toBeCloseTo(group("bar-lounge-").min.z, 5);
    expect((bar.max.z - bar.min.z) % 500).toBeCloseTo(0, 5);
    // not reaching the food side's boards: gravel between them
    expect(bar.max.z).toBeLessThan(food.min.z - 100);
  });

  it("stands one table with a green tarp in a row with the dish trailer, beside it, under its sign", () => {
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("return-table-2"))).toBe(false);
    const top = modelBounds(FESTIVAL_PARTS.filter((p) => /^return-table-\d-top-/.test(p.name)));
    // right beside the trailer's open side (its folded board), at its end towards the hall, clear of the trailer
    const flap = partBounds(part("dish-trailer-flap"));
    expect(top.min.x).toBeGreaterThan(flap.max.x);
    expect(top.min.x - flap.max.x).toBeLessThan(10);
    const returns = group("return-");
    for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith("dish-trailer-"))) {
      expect(overlap(returns, partBounds(p)), p.name).toBe(false);
    }
    expect(top.min.z).toBeLessThan(group("dish-trailer-body-").min.z + 60);
    expect(Math.abs((top.min.z + top.max.z) / 2)).toBeLessThan(40);
    const sign = partBounds(part("sign-dishes"));
    expect((sign.min.x + sign.max.x) / 2).toBeGreaterThan(top.min.x);
    expect((sign.min.x + sign.max.x) / 2).toBeLessThan(top.max.x);
    expect(part("return-tarp-top").material).toBe("tarpGreen");
    expect(partBounds(part("return-tarp-front")).max.z).toBeLessThanOrEqual(top.min.z);
    // before the trailer's end towards the hall two big black 240 l bins, right beside each other
    const body = group("dish-trailer-body-");
    const bins = [1, 2].map((k) => group(`waste-bin-${k}-`));
    expect(bins[1].min.x).toBeGreaterThanOrEqual(bins[0].max.x);
    expect(bins[1].min.x - bins[0].max.x).toBeLessThan(10);
    for (const [k, one] of bins.entries()) {
      expect(part(`waste-bin-${k + 1}-body-front`).material).toBe("black");
      // its lid open: flipped over, hanging down behind its back, towards the trailer
      const open = partBounds(part(`waste-bin-${k + 1}-lid`));
      const tub = group(`waste-bin-${k + 1}-body-`);
      expect(open.max.y - open.min.y).toBeGreaterThan(60);
      expect(open.max.z - open.min.z).toBeLessThan(6);
      expect(open.min.z).toBeGreaterThanOrEqual(tub.max.z);
      expect(one.max.z).toBeLessThan(body.min.z);
      expect(body.min.z - one.max.z).toBeLessThan(20);
      expect(one.min.x).toBeGreaterThanOrEqual(body.min.x);
      expect(one.max.x).toBeLessThanOrEqual(body.max.x);
      expect(one.max.y - one.min.y).toBeGreaterThan(100);
      expect(one.max.y - one.min.y).toBeLessThan(112);
      expect(one.max.x - one.min.x).toBeGreaterThan(55);
      expect(one.max.z - one.min.z).toBeGreaterThan(70);
      expect(one.min.y).toBeCloseTo(FESTIVAL_FLOOR, 5);
      expect(overlap(one, returns)).toBe(false);
    }
    const bin = group("waste-bin-");
    // clear of the trailer's drawbar (along its slanted bars) and its jockey wheel and coupling
    for (const p of FESTIVAL_PARTS.filter((q) => /^dish-trailer-(jockey|coupling)/.test(q.name))) {
      expect(overlap(bin, partBounds(p)), p.name).toBe(false);
    }
    for (const bar of FESTIVAL_PARTS.filter((q) => q.name.startsWith("dish-trailer-drawbar-"))) {
      if (bar.kind !== "tube") throw new Error(`${bar.name} is no tube`);
      for (const q of curveThrough(bar.points)) {
        const inside =
          q.x > bin.min.x - bar.radius &&
          q.x < bin.max.x + bar.radius &&
          q.z > bin.min.z - bar.radius &&
          q.z < bin.max.z + bar.radius;
        expect(inside, `${bar.name} at ${q.x.toFixed(1)},${q.z.toFixed(1)}`).toBe(false);
      }
    }
    const tarp = partBounds(part("return-tarp-top"));
    expect(tarp.min.x).toBeLessThanOrEqual(top.min.x);
    expect(tarp.max.x).toBeGreaterThanOrEqual(top.max.x);
  });

  it("serves the other drinks in bottles: cola in 0.33 l, spezi and apple spritzer in 0.5 l, capped and labelled", () => {
    const looks = { cola: "cola", spezi: "spezi", apple: "appleSpritzer" } as const;
    const sizes: Record<string, { height: number; width: number }> = {};
    for (const [kind, look] of Object.entries(looks)) {
      const parts = drink(`d-${kind}`, kind as keyof typeof looks, { x: 0, y: 0, z: 0 });
      const named = (end: string): BoxPart => {
        const found = parts.find((p) => p.name === `d-${kind}-${end}`);
        if (!found) throw new Error(`no ${end} for ${kind}`);
        return found;
      };
      expect(parts.some((p) => p.name === `d-${kind}-glass`)).toBe(false);
      expect(named("bottle").material).toBe("mugGlass");
      expect(named("drink").material).toBe(look);
      const bottle = partBounds(named("bottle"));
      const inside = partBounds(named("drink"));
      const cap = partBounds(named("cap"));
      expect(bottle.min.y).toBeCloseTo(0, 5);
      expect(inside.min.y).toBeGreaterThan(bottle.min.y);
      expect(inside.max.x).toBeLessThan(bottle.max.x);
      // the cap on the neck, narrower than the bottle
      expect(cap.min.y).toBeCloseTo(bottle.max.y, 5);
      expect(cap.max.x - cap.min.x).toBeLessThan((bottle.max.x - bottle.min.x) / 2);
      expect(partBounds(named("label")).min.y).toBeGreaterThan(bottle.min.y);
      sizes[kind] = { height: cap.max.y, width: bottle.max.x - bottle.min.x };
    }
    // the cola's bottle smaller than the half-litre ones
    expect(sizes.cola.height).toBeGreaterThan(20);
    expect(sizes.cola.height).toBeLessThan(24);
    for (const kind of ["spezi", "apple"]) {
      expect(sizes[kind].height).toBeGreaterThan(sizes.cola.height + 2);
      expect(sizes[kind].height).toBeLessThan(29);
      expect(sizes[kind].width).toBeGreaterThan(sizes.cola.width);
    }
    // a beer is a Maß
    expect(
      drink("d-beer", "beer", { x: 0, y: 0, z: 0 }).some((p) => p.name === "d-beer-glass" && p.material === "mugGlass"),
    ).toBe(true);
  });

  it("fills the hall with 9 close rows of beer table sets turned along the tent, in four pairs with aisles across", () => {
    const placed = repeat("beer-set").at;
    expect(placed.length).toBe(9 * 4 * 2);
    for (const at of placed) expect(at.turn).toBeCloseTo(Math.PI / 2, 5);
    // no drinks on the sets themselves: they stand where guests sit (see the people)
    expect(repeat("beer-set").parts.some((p) => p.name.startsWith("mug-"))).toBe(false);
    expect(FESTIVAL_REPEATS.some((r) => r.name === "beer-set-mugs")).toBe(false);
    // a Maß: a glass of thick dimpled glass with its handle, the beer in it up to below the rim, a crown
    // of foam on it
    const mugParts = mug("mug-0", { x: 0, y: 0, z: 0 });
    const mugPart = (end: string): BoxPart => {
      const found = mugParts.find((p) => p.name === `mug-0-${end}`);
      if (!found) throw new Error(`no mug-0-${end}`);
      return found;
    };
    const glass = partBounds(mugPart("glass"));
    expect(mugPart("glass").material).toBe("mugGlass");
    expect(mugPart("handle").material).toBe("mugGlass");
    expect(glass.max.y - glass.min.y).toBeGreaterThan(19);
    expect(glass.max.y - glass.min.y).toBeLessThan(23);
    expect(glass.max.x - glass.min.x).toBeGreaterThan(10);
    const beer = partBounds(mugPart("beer"));
    const foam = partBounds(mugPart("foam"));
    // the beer inside the glass, above its thick bottom
    expect(beer.min.y - glass.min.y).toBeGreaterThan(1);
    expect(beer.max.x).toBeLessThan(glass.max.x);
    expect(foam.min.y).toBeLessThanOrEqual(beer.max.y);
    expect(foam.max.y).toBeGreaterThan(glass.max.y - 2);
    expect(mugParts.filter((p) => p.name.startsWith("mug-0-dimple-")).length).toBeGreaterThanOrEqual(24);
    const sets = copies("beer-set");
    const tent = partBounds(part("tent-floor"));
    const keepClear = [group("counter-"), group("bar-"), group("stage-"), group("dish-trailer-"), box];
    // 5 m between the food counter and the first sets: they begin at the next binder's posts
    const counterFront = partBounds(part("counter-tarp-front")).min.z;
    const nearest = Math.max(...sets.map((set) => set.max.z));
    expect(counterFront - nearest).toBeGreaterThan(480);
    expect(counterFront - nearest).toBeLessThan(520);
    // the sets nearest the stage up to the posts of the last binder before it, half a field left before the stage
    const stageEdge = partBounds(part("stage-deck")).max.z;
    const farthest = Math.min(...sets.map((set) => set.min.z));
    const binderPosts = FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-post-left$/.test(p.name)).map(partBounds);
    const lastPost = binderPosts.filter((p) => p.min.z > stageEdge).reduce((a, b) => (b.max.z < a.max.z ? b : a));
    expect(farthest).toBeCloseTo(lastPost.max.z, 0);
    expect(farthest - stageEdge).toBeGreaterThan(200);
    expect(farthest - stageEdge).toBeLessThan(300);
    for (const set of sets) {
      expect(set.min.x).toBeGreaterThan(tent.min.x);
      expect(set.max.x).toBeLessThan(tent.max.x);
      expect(set.min.z).toBeGreaterThan(tent.min.z);
      for (const area of keepClear.concat(copies("bar-table"))) expect(overlap(set, area)).toBe(false);
    }
    for (let i = 0; i < sets.length; i++) {
      for (let j = i + 1; j < sets.length; j++) expect(overlap(sets[i], sets[j])).toBe(false);
    }
    // the rows: the sets with the same middle across
    const rows = new Map<number, Bounds[]>();
    for (const set of sets) {
      const key = Math.round((set.min.x + set.max.x) / 2);
      rows.set(key, [...(rows.get(key) ?? []), set]);
    }
    expect(rows.size).toBe(9);
    // each row: eight sets, two by two joined end to end, aisles between the pairs, all alike
    for (const row of rows.values()) {
      row.sort((a, b) => b.max.z - a.max.z);
      const gaps = row.slice(1).map((set, k) => row[k].min.z - set.max.z);
      expect(gaps.map((g) => g > 1)).toEqual([false, true, false, true, false, true, false]);
      expect(gaps[1]).toBeGreaterThanOrEqual(90);
      expect(gaps[3]).toBeCloseTo(gaps[1], 5);
      expect(gaps[5]).toBeCloseTo(gaps[1], 5);
    }
    // the rows close together; a wider aisle without sets between the drinks bar and the first row
    const middles = [...rows.keys()].sort((a, b) => a - b);
    const width = sets[0].max.x - sets[0].min.x;
    for (let k = 1; k < middles.length; k++) expect(middles[k] - middles[k - 1] - width).toBeLessThan(60);
    const firstRow = Math.min(...sets.map((set) => set.min.x));
    const barEdge = Math.max(...copies("bar-table").map((t) => t.max.x));
    expect(firstRow - barEdge).toBeGreaterThan(200);
    expect(firstRow - barEdge).toBeGreaterThan(middles[1] - middles[0] - width);
  });

  it("stands beer benches alone in the corner beside the stage on the bar's side: two side by side and two in a row, both along the side wall and along the end wall", () => {
    const benches = copies("corner-bench");
    expect(benches.length).toBe(8);
    // benches only, no tables with them
    expect(repeat("corner-bench").parts.some((p) => p.name.includes("table"))).toBe(false);
    expect(Math.max(...benches.map((b) => b.max.y)) - FESTIVAL_FLOOR).toBeLessThan(50);
    const tent = partBounds(part("tent-floor"));
    const deck = partBounds(part("stage-deck"));
    const stage = FESTIVAL_PARTS.filter((p) => p.name.startsWith("stage-")).map(partBounds);
    const posts = FESTIVAL_PARTS.filter((p) => /^tent-(binder|gable)-.*post/.test(p.name)).map(partBounds);
    for (const [i, bench] of benches.entries()) {
      // beside the stage on the bar's side, behind its front edge
      expect(bench.max.x).toBeLessThan(deck.min.x);
      expect(bench.max.z).toBeLessThan(deck.max.z);
      expect(bench.min.x).toBeGreaterThan(tent.min.x);
      expect(bench.min.z).toBeGreaterThan(tent.min.z);
      for (const other of [...stage, ...posts]) expect(overlap(bench, other)).toBe(false);
      for (const other of benches.slice(i + 1)) {
        const inX = Math.min(bench.max.x, other.max.x) - Math.max(bench.min.x, other.min.x);
        const inZ = Math.min(bench.max.z, other.max.z) - Math.max(bench.min.z, other.min.z);
        expect(inX > 1 && inZ > 1).toBe(false);
      }
    }
    const lengthwise = (b: Bounds): boolean => b.max.z - b.min.z > b.max.x - b.min.x;
    const sideWall = benches.filter(lengthwise);
    const endWall = benches.filter((b) => !lengthwise(b));
    expect(sideWall.length).toBe(4);
    expect(endWall.length).toBe(4);
    const span = (list: Bounds[]): Bounds => ({
      min: {
        x: Math.min(...list.map((b) => b.min.x)),
        y: Math.min(...list.map((b) => b.min.y)),
        z: Math.min(...list.map((b) => b.min.z)),
      },
      max: {
        x: Math.max(...list.map((b) => b.max.x)),
        y: Math.max(...list.map((b) => b.max.y)),
        z: Math.max(...list.map((b) => b.max.z)),
      },
    });
    const one = sideWall[0].max.x - sideWall[0].min.x;
    const long = sideWall[0].max.z - sideWall[0].min.z;
    // along the side wall from the corner on: two benches wide, two long
    const first = span(sideWall);
    // (a little room between the two side by side, a joint between the two end to end: seen as single benches)
    expect(first.max.x - first.min.x - 2 * one).toBeGreaterThan(1);
    expect(first.max.x - first.min.x - 2 * one).toBeLessThan(4);
    expectJoint(first.max.z - first.min.z - 2 * long);
    expect(first.min.x - tent.min.x).toBeLessThan(50);
    // along the end wall towards the stage: two benches wide, two long
    const second = span(endWall);
    expect(second.min.z - tent.min.z).toBeLessThan(40);
    expect(second.max.z - second.min.z - 2 * one).toBeGreaterThan(1);
    expect(second.max.z - second.min.z - 2 * one).toBeLessThan(4);
    expectJoint(second.max.x - second.min.x - 2 * long);
    // that one in the corner, the one along the side wall before it: shorter towards the stage, longer along the
    // tent's long side (measured from the corner)
    expect(second.min.x).toBeCloseTo(first.min.x, 0);
    expect(first.min.z - second.max.z).toBeGreaterThanOrEqual(0);
    expect(first.min.z - second.max.z).toBeLessThan(15);
    expect(first.max.z - second.min.z).toBeGreaterThan(second.max.x - first.min.x + 50);
    // clear of the entrance in the side wall before the stage
    const gathered = FESTIVAL_PARTS.filter((p) => p.name.startsWith("tent-gathered-left-")).map(partBounds);
    const entrance = Math.min(...gathered.map((b) => b.min.z));
    expect(first.max.z).toBeLessThan(entrance);
  });

  it("stands a big grey plastic box with a lid between the corner's benches and the stage", () => {
    const box = group("tarp-box");
    const body = partBounds(part("tarp-box"));
    const lid = partBounds(part("tarp-box-lid"));
    for (const p of FESTIVAL_PARTS.filter((q) => q.name.startsWith("tarp-box"))) expect(p.material).toBe("crateGrey");
    // big: about a meter wide, longer still along the tent, hip high, on the floor
    expect(box.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
    expect(box.max.x - box.min.x).toBeGreaterThan(90);
    expect(box.max.z - box.min.z).toBeGreaterThan(box.max.x - box.min.x + 30);
    expect(box.max.y - box.min.y).toBeGreaterThan(80);
    expect(box.max.y - box.min.y).toBeLessThan(110);
    // the lid on it, reaching a little over it all round, flat (things can be laid on it)
    expect(lid.min.y).toBeCloseTo(body.max.y, 5);
    expect(lid.max.y).toBeCloseTo(box.max.y, 5);
    expect(lid.min.x).toBeLessThan(body.min.x);
    expect(lid.max.x).toBeGreaterThan(body.max.x);
    expect(lid.min.z).toBeLessThan(body.min.z);
    expect(lid.max.z).toBeGreaterThan(body.max.z);
    // between the benches along the end wall and the stage, at the end wall
    const benches = copies("corner-bench");
    // (the branches of the stage's linden reach out over it, well above its lid)
    const stage = FESTIVAL_PARTS.filter((p) => p.name.startsWith("stage-"))
      .map(partBounds)
      .filter((b) => b.min.y < box.max.y);
    expect(box.min.x).toBeGreaterThan(Math.max(...benches.map((b) => b.max.x)));
    expect(box.max.x).toBeLessThan(partBounds(part("stage-deck")).min.x);
    expect(box.min.z - partBounds(part("tent-floor")).min.z).toBeLessThan(40);
    for (const other of [...benches, ...stage]) expect(overlap(box, other)).toBe(false);
  });

  it("stands the same box on the stage's other side, a big mixing desk with screens on it", () => {
    const first = group("tarp-box");
    const second = group("mixer-box");
    const tent = partBounds(part("tent-floor"));
    const middle = (tent.min.x + tent.max.x) / 2;
    // alike, mirrored about the tent's middle
    expect(second.max.x - second.min.x).toBeCloseTo(first.max.x - first.min.x, 5);
    expect(second.max.y).toBeCloseTo(first.max.y, 5);
    expect(second.min.z).toBeCloseTo(first.min.z, 5);
    expect(second.max.z).toBeCloseTo(first.max.z, 5);
    expect(second.min.x - middle).toBeCloseTo(middle - first.max.x, 5);
    expect(second.min.x).toBeGreaterThan(partBounds(part("stage-deck")).max.x);
    const stage = FESTIVAL_PARTS.filter((p) => p.name.startsWith("stage-"))
      .map(partBounds)
      .filter((b) => b.min.y < second.max.y);
    const posts = FESTIVAL_PARTS.filter((p) => /^tent-(binder|gable)-.*post/.test(p.name)).map(partBounds);
    for (const other of [...stage, ...posts]) expect(overlap(second, other)).toBe(false);
    // the mixing desk on its lid (as in the photo): big, flat, black
    const desk = partBounds(part("mixing-desk"));
    expect(part("mixing-desk").material).toBe("black");
    expect(desk.min.y).toBeCloseTo(second.max.y, 5);
    expect(desk.max.z - desk.min.z).toBeGreaterThan(100);
    expect(desk.max.y - desk.min.y).toBeLessThan(20);
    for (const axis of ["x", "z"] as const) {
      expect(desk.min[axis]).toBeGreaterThan(second.min[axis]);
      expect(desk.max[axis]).toBeLessThan(second.max[axis]);
    }
    const on = (pattern: RegExp): Bounds[] => FESTIVAL_PARTS.filter((p) => pattern.test(p.name)).map(partBounds);
    // no turntables: a normal mixing desk
    expect(FESTIVAL_PARTS.some((p) => p.name.includes("platter"))).toBe(false);
    // many channels along its user's edge (away from the stage): a fader each, knobs behind it
    const faders = on(/^mixing-desk-fader-\d+$/);
    const knobs = on(/^mixing-desk-knob-\d+-\d+$/);
    expect(faders.length).toBeGreaterThanOrEqual(12);
    expect(knobs.length).toBeGreaterThanOrEqual(2 * faders.length);
    for (const b of [...faders, ...knobs]) {
      expect(b.min.y).toBeCloseTo(desk.max.y, 5);
      expect(b.max.y - desk.max.y).toBeLessThan(5);
      for (const axis of ["x", "z"] as const) {
        expect(b.min[axis]).toBeGreaterThan(desk.min[axis]);
        expect(b.max[axis]).toBeLessThan(desk.max[axis]);
      }
    }
    const fadersFrom = Math.min(...faders.map((b) => b.min.x));
    for (const b of knobs) expect(b.max.x).toBeLessThan(fadersFrom);
    expect(desk.max.x - Math.max(...faders.map((b) => b.max.x))).toBeLessThan(15);
    // at its back two screens side by side, standing on it, leaning back, a lit face on each
    const panels = on(/^mixing-desk-screen-\d+$/).sort((a, b) => a.min.z - b.min.z);
    expect(panels.length).toBe(2);
    expect(panels[0].max.z).toBeLessThan(panels[1].min.z);
    for (const [k, b] of panels.entries()) {
      expect(b.min.y).toBeLessThan(desk.max.y + 2);
      expect(b.max.y - desk.max.y).toBeGreaterThan(25);
      expect(b.max.x).toBeLessThan(Math.min(...knobs.map((q) => q.min.x)));
      expect(b.min.x).toBeGreaterThan(second.min.x);
      expect(b.min.z).toBeGreaterThan(desk.min.z);
      expect(b.max.z).toBeLessThan(desk.max.z);
      const screen = part(`mixing-desk-screen-${k + 1}`);
      if (screen.kind !== "section") throw new Error("the screen is no section");
      // leaning back: its top further from its user than its foot
      const highest = screen.outline.reduce((a, q) => (q.y > a.y ? q : a));
      const lowest = screen.outline.reduce((a, q) => (q.y < a.y ? q : a));
      expect(highest.x).toBeLessThan(lowest.x - 5);
      const face = part(`mixing-desk-screen-${k + 1}-face`);
      expect(face.material).toBe("sumupScreen");
      const lit = partBounds(face);
      expect(lit.min.z).toBeGreaterThan(b.min.z);
      expect(lit.max.z).toBeLessThan(b.max.z);
      expect(lit.min.x).toBeGreaterThan(b.min.x);
    }
    // a gooseneck lamp from its back edge up and over it
    const lamp = part("mixing-desk-lamp");
    if (lamp.kind !== "tube") throw new Error("the lamp is no tube");
    expect(lamp.points[0].y).toBeCloseTo(desk.max.y, 5);
    expect(part("mixing-desk-lamp-head").material).toBe("ledPanel");
    const head = partBounds(part("mixing-desk-lamp-head"));
    expect(head.min.y - desk.max.y).toBeGreaterThan(25);
    expect(head.min.x).toBeGreaterThan(desk.min.x);
    expect(head.max.x).toBeLessThan(desk.max.x);
  });

  it("threads green cloth along the rafters of every binder but the end ones instead of bunting, no string lights", () => {
    const binders = new Set(
      FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-rafter-/.test(p.name)).map((p) => p.name.split("-")[2]),
    );
    const drapes = FESTIVAL_PARTS.filter((p) => p.name.startsWith("drape-"));
    // none at the very front and the very back of the tent
    expect(drapes.length).toBe(2 * (binders.size - 2));
    const floor = partBounds(part("tent-floor"));
    for (const d of drapes) {
      const b = partBounds(d);
      expect(b.max.z).toBeLessThan(floor.max.z - 100);
      expect(b.min.z).toBeGreaterThan(floor.min.z + 100);
    }
    for (const d of drapes) expect(d.material).toBe("drapeGreen");
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("bunting-"))).toBe(false);
    expect(FESTIVAL_REPEATS.some((r) => r.name.startsWith("pennant-"))).toBe(false);
    expect(FESTIVAL_REPEATS.some((r) => r.name === "bulb")).toBe(false);
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("lights-"))).toBe(false);
    // everything stands on the tent floor or above it, inside the tent
    const tent = partBounds(part("tent-floor"));
    // (the gravel under the boards half a centimeter lower)
    for (const p of FESTIVAL_PARTS) expect(partBounds(p).min.y).toBeGreaterThanOrEqual(FESTIVAL_FLOOR - 2.5);
    for (const r of FESTIVAL_REPEATS) {
      for (const b of copies(r.name)) {
        expect(b.min.y).toBeGreaterThanOrEqual(FESTIVAL_FLOOR - 0.01);
        // (the side tarps and their rings hang just outside the posts)
        const out = r.name.startsWith("tent-wall-") ? 10 : 0;
        expect(b.min.x).toBeGreaterThanOrEqual(tent.min.x - out);
        expect(b.max.x).toBeLessThanOrEqual(tent.max.x + out);
      }
    }
  });
});
