/**
 * Unit tests for the festival tent scene around the box.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { BOX_PARTS, modelBounds, partBounds, type BoxPart, type Bounds, type Vec3 } from "./box-model";
import {
  FESTIVAL_CAMERA_REACH,
  FESTIVAL_PAN,
  FESTIVAL_POWER_PARTS,
  FESTIVAL_FLOOR,
  FESTIVAL_FRAME_PARTS,
  FESTIVAL_PARTS,
  FESTIVAL_REPEATS,
  holdCameraInTent,
} from "./festival-scene";

/**
 * A part of the scene by name.
 *
 * @param name - the part's name
 * @returns the part
 */
function part(name: string): BoxPart {
  const found = FESTIVAL_PARTS.find((p) => p.name === name);
  if (!found) throw new Error(`missing part ${name}`);
  return found;
}

const box = modelBounds(BOX_PARTS);
/** Length of a beer table (the drawing). */
const BEER_TABLE_LENGTH = 180;

/**
 * Parts set up many times by name (their parts and where each copy stands).
 *
 * @param name - the repeat's name
 * @returns the repeat
 */
function repeat(name: string): (typeof FESTIVAL_REPEATS)[number] {
  const found = FESTIVAL_REPEATS.find((r) => r.name === name);
  if (!found) throw new Error(`missing repeat ${name}`);
  return found;
}

/**
 * Bounds of every copy of a repeat, each moved to where it stands.
 *
 * @param name - the repeat's name
 * @returns the bounds of each copy
 */
function copies(name: string): Bounds[] {
  const r = repeat(name);
  const b = modelBounds(r.parts);
  return r.at.map((at) => {
    // turned round the upright axis: x' = x cos + z sin, z' = -x sin + z cos
    const turn = at.turn ?? 0;
    const corners = [b.min.x, b.max.x].flatMap((x) =>
      [b.min.z, b.max.z].map((z) => ({
        x: x * Math.cos(turn) + z * Math.sin(turn),
        z: -x * Math.sin(turn) + z * Math.cos(turn),
      })),
    );
    const xs = corners.map((c) => c.x + at.x);
    const zs = corners.map((c) => c.z + at.z);
    return {
      min: { x: Math.min(...xs), y: b.min.y + at.y, z: Math.min(...zs) },
      max: { x: Math.max(...xs), y: b.max.y + at.y, z: Math.max(...zs) },
    };
  });
}

/**
 * Whether two boxes overlap (seen from above).
 *
 * @param a - one box
 * @param b - the other
 * @returns true if they overlap
 */
function overlap(a: Bounds, b: Bounds): boolean {
  // things that only touch (tables joined end to end) do not overlap
  const touch = 0.01;
  return (
    a.min.x < b.max.x - touch && b.min.x < a.max.x - touch && a.min.z < b.max.z - touch && b.min.z < a.max.z - touch
  );
}

/**
 * Bounds of the parts whose names start with a prefix.
 *
 * @param prefix - the start of their names
 * @returns their bounds
 */
function group(prefix: string): Bounds {
  const parts = FESTIVAL_PARTS.filter((p) => p.name.startsWith(prefix));
  if (parts.length === 0) throw new Error(`no parts ${prefix}`);
  return modelBounds(parts);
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

describe("festival scene", () => {
  it("has unique part names", () => {
    const names = FESTIVAL_PARTS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("stands the box on a beer table, its top at the box's floor, its legs on the tent floor", () => {
    const top = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-top-")));
    expect(top.max.y).toBeCloseTo(0, 5);
    expect(top.min.x).toBeLessThan(box.min.x);
    expect(top.max.x).toBeGreaterThan(box.max.x);
    expect(top.min.z).toBeLessThan(-20);
    expect(top.max.z).toBeGreaterThan(20);
    expect(FESTIVAL_FLOOR).toBeCloseTo(-76, 5);
    const feet = FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-leg") && p.name.endsWith("-foot"));
    expect(feet.length).toBe(2);
    for (const foot of feet) expect(partBounds(foot).min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
  });

  it("builds the beer table sets like the drawing: table 180 × 60 cm, 76 cm high, its top in two halves; benches 180 × 25 cm, 46 cm high; on folding U frames with braces", () => {
    const set = repeat("beer-set").parts;
    const inSet = (name: string): BoxPart => {
      const found = set.find((p) => p.name === name);
      if (!found) throw new Error(`missing ${name}`);
      return found;
    };
    const tops = set.filter((p) => p.name.startsWith("beer-set-table-top-"));
    expect(tops.length).toBe(2);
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
      for (const f of feet) expect(partBounds(f).min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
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
    const offScreen = (p: { y: number; z: number }): number =>
      (p.y - screen.position.y) * normal.y + (p.z - screen.position.z) * normal.z;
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
    expect(left.min.y).toBeGreaterThan(-0.5);
    expect(left.min.y).toBeLessThan(1);
    expect(left.max.x).toBeLessThan(box.min.x + 25);
    const fingers = FESTIVAL_PARTS.filter((p) => p.name.startsWith("person-finger-left-"));
    expect(fingers.length).toBe(5);
    for (const f of fingers) expect(partBounds(f).min.y).toBeGreaterThanOrEqual(0);
    // clear of the SumUp beside the box
    const sumup = modelBounds(BOX_PARTS.filter((p) => p.name.startsWith("sumup-")));
    for (const p of [part("person-hand-left"), ...fingers]) {
      const b = partBounds(p);
      expect(b.max.x < sumup.min.x || b.min.x > sumup.max.x || b.min.z > sumup.max.z).toBe(true);
    }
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

  it("frames the box, the table's middle, the chair and the person, and keeps the camera inside the tent", () => {
    const frame = modelBounds(FESTIVAL_FRAME_PARTS);
    expect(frame.max.z).toBeGreaterThanOrEqual(partBounds(part("chair-seat")).max.z);
    expect(frame.min.y).toBeCloseTo(FESTIVAL_FLOOR, 0);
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

  it("builds the tent like the data sheet: 20 m wide, 45 m long, 3 m sides, the ridge at 6.40 m", () => {
    const floor = partBounds(part("tent-floor"));
    expect(floor.max.x - floor.min.x).toBeCloseTo(2000, 0);
    expect(floor.max.z - floor.min.z).toBeCloseTo(4500, 0);
    const roof = group("tent-roof-");
    expect(roof.max.y - FESTIVAL_FLOOR).toBeGreaterThanOrEqual(640);
    expect(roof.max.y - FESTIVAL_FLOOR).toBeLessThan(650);
    expect(partBounds(part("tent-wall-left-0")).max.y - FESTIVAL_FLOOR).toBeCloseTo(300, 0);
    // a binder every 5 m: 10 for 45 m, each two posts of the 202 × 122 mm profile and two rafters
    const posts = FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-post-/.test(p.name));
    expect(posts.length).toBe(20);
    const post = partBounds(posts[0]);
    expect(post.max.x - post.min.x).toBeCloseTo(20.2, 1);
    expect(post.max.z - post.min.z).toBeCloseTo(12.2, 1);
    expect(FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-rafter-/.test(p.name)).length).toBe(20);
    const zs = [...new Set(posts.map((p) => Math.round(p.position.z)))].sort((a, b) => a - b);
    for (let i = 1; i < zs.length; i++) expect(zs[i] - zs[i - 1]).toBeCloseTo(500, 0);
    // three gable posts at each end, wind bracing in the end fields, arched windows in the side walls
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("tent-gable-post-")).length).toBe(6);
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("tent-bracing-")).length).toBeGreaterThanOrEqual(4);
    expect(FESTIVAL_PARTS.filter((p) => /^tent-window-\d+-(left|right)$/.test(p.name)).length).toBeGreaterThanOrEqual(
      10,
    );
  });

  it("lays the tent out like the sketch: food counter with the registers, dish trailer, drinks bar, stage", () => {
    const tent = partBounds(part("tent-floor"));
    // the food counter: tables joined without gaps from the box's table to the side wall
    const counter = FESTIVAL_PARTS.filter((p) => /^counter-\d+-top-left$/.test(p.name));
    expect(counter.length).toBeGreaterThanOrEqual(4);
    const tables = [modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-top-")))].concat(
      counter.map((_, k) => modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith(`counter-${k + 1}-top-`)))),
    );
    for (let k = 1; k < tables.length; k++) expect(tables[k].min.x).toBeCloseTo(tables[k - 1].max.x, 5);
    expect(tent.max.x - tables[tables.length - 1].max.x).toBeLessThan(BEER_TABLE_LENGTH);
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
    expect(tarp.max.x).toBeGreaterThanOrEqual(tables[tables.length - 1].max.x);
    // a second register (without a person) on the table right of the box, food on the others
    const registers = copies("register");
    const second = registers.find((b) => b.min.x > box.max.x && b.max.x < tables[1].max.x);
    expect(second).toBeDefined();
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("food-")).length).toBeGreaterThan(4);
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("food-1-"))).toBe(false);
    expect(repeat("register").parts.some((p) => p.name.startsWith("sumup-"))).toBe(false);
    // the kitchen behind the counter, against the end wall
    expect(group("kitchen-").min.z).toBeGreaterThan(partBounds(part("chair-seat")).max.z);
    // the dish trailer in the corner of the end wall and the bar's side wall, along the side wall
    const trailer = group("dish-trailer-");
    const box3 = group("dish-trailer-body-");
    expect(box3.max.z - box3.min.z).toBeGreaterThan(box3.max.x - box3.min.x);
    expect(box3.min.x - tent.min.x).toBeLessThan(40);
    expect(tent.max.z - box3.max.z).toBeLessThan(40);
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
    for (let k = 1; k < barTables.length; k++) expect(barTables[k].max.z).toBeCloseTo(barTables[k - 1].min.z, 5);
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
    const waiterBoxes = registers.filter((b) => b.max.x < tables[0].min.x);
    expect(waiterBoxes.length).toBe(2);
    const closing = modelBounds(
      FESTIVAL_PARTS.filter((p) => p.name.startsWith("bar-end-1-top-") || p.name.startsWith("bar-end-2-top-")),
    );
    for (const b of waiterBoxes) {
      // on the closing tables, close together towards the tent's wall (the hall's side stays free)
      expect(b.min.x).toBeGreaterThanOrEqual(closing.min.x - 0.01);
      expect(b.max.x).toBeLessThan((closing.min.x + closing.max.x) / 2);
      expect(b.min.y).toBeGreaterThanOrEqual(FESTIVAL_FLOOR + 76 - 0.01);
    }
    waiterBoxes.sort((a, b) => a.min.x - b.min.x);
    expect(overlap(waiterBoxes[0], waiterBoxes[1])).toBe(false);
    expect(waiterBoxes[1].min.x - waiterBoxes[0].max.x).toBeLessThan(20);
    // the beer taps on their own tap counter behind the bar's tables, towards the stage
    const tapCounter = partBounds(part("bar-tap-counter"));
    expect(tapCounter.max.x).toBeLessThan(Math.min(...barTables.map((t) => t.min.x)));
    const taps = group("bar-tap-");
    // the taps close to the fridges
    const fridges = group("bar-fridge-");
    expect(fridges.min.z - taps.max.z).toBeLessThan(150);
    expect(taps.max.z).toBeLessThan(fridges.min.z + 0.01);
    // beyond the bar's tables a bar built in with wooden boards, its entrance at the front (+x)
    const lounge = group("bar-lounge-");
    expect(lounge.max.z).toBeLessThanOrEqual(Math.min(...barTables.map((t) => t.min.z)) + 0.01);
    expect(lounge.min.x - tent.min.x).toBeLessThan(5);
    const fronts = FESTIVAL_PARTS.filter((p) => /^bar-lounge-front-\d$/.test(p.name))
      .map(partBounds)
      .sort((a, b) => b.max.z - a.max.z);
    expect(fronts.length).toBe(2);
    expect(fronts[0].min.z - fronts[1].max.z).toBeGreaterThanOrEqual(90);
    expect(fronts[0].min.x).toBeGreaterThan(lounge.min.x + 100);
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
    // "Geschirrrückgabe" over the dish trailer
    expect(middle(sign("chicken"))).toBeGreaterThan(middle(sign("food")));
    expect(middle(sign("food"))).toBeGreaterThan(middle(sign("register")));
    expect(sign("chicken").max.x).toBeLessThanOrEqual(counter.max.x);
    expect(Math.abs(middle(sign("register")))).toBeLessThan(BEER_TABLE_LENGTH / 2);
    const trailer = group("dish-trailer-body-");
    expect(middle(sign("dishes"))).toBeGreaterThan(trailer.min.x);
    expect(middle(sign("dishes"))).toBeLessThan(trailer.max.x);
    // over the drinks bar: along its tables, signs for drinks and (towards the taps) beer
    const barCable = partBounds(part("bar-cable"));
    const barTables = copies("bar-table");
    const barZ = { min: Math.min(...barTables.map((t) => t.min.z)), max: Math.max(...barTables.map((t) => t.max.z)) };
    expect(barCable.min.z).toBeLessThanOrEqual(barZ.min);
    expect(barCable.max.z).toBeGreaterThanOrEqual(barZ.max);
    expect(barCable.min.x).toBeGreaterThan(Math.min(...barTables.map((t) => t.min.x)) - 30);
    expect(barCable.max.x).toBeLessThan(Math.max(...barTables.map((t) => t.max.x)) + 30);
    for (const name of ["drinks", "beer"]) {
      const b = sign(name);
      expect(b.max.y).toBeLessThan(barCable.min.y);
      expect(b.max.z - b.min.z).toBeGreaterThan(b.max.x - b.min.x);
      // lettered only on the guests' side (towards the hall, +x)
      expect(part(`sign-${name}`).material).toBe("signWood");
      expect(partBounds(part(`sign-${name}-face`)).min.x).toBeGreaterThanOrEqual(b.max.x - 0.01);
    }
    expect(sign("beer").max.z).toBeLessThan(sign("drinks").min.z);
    expect(Math.abs(sign("beer").max.z - group("bar-tap-").max.z)).toBeLessThan(300);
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
    const window = partBounds(part("tent-window-0-right"));
    expect(Math.abs((chicken.min.z + chicken.max.z) / 2 - (window.min.z + window.max.z) / 2)).toBeLessThan(60);
    for (const spit of FESTIVAL_PARTS.filter((p) => p.name.startsWith("kitchen-chicken-grill-spit-"))) {
      if (spit.kind !== "cylinder") throw new Error("a spit is no cylinder");
      expect(spit.axis).toBe("z");
    }
    expect(sign("chicken")).toBeLessThan(chicken.min.x);
    expect(Math.abs((grill.min.x + grill.max.x) / 2 - sign("food"))).toBeLessThan(250);
    expect(Math.abs((fryer.min.x + fryer.max.x) / 2 - sign("food"))).toBeLessThan(250);
    // chickens turning on spits in the grill, sausages on the grate, fries in the fryer's baskets
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("kitchen-chicken-grill-chicken-")).length).toBeGreaterThan(5);
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("kitchen-grill-sausage-")).length).toBeGreaterThan(3);
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("kitchen-fryer-basket-")).length).toBe(2);
  });

  it("serves the dishes on the counter on plates and in fries trays, not in chafing dishes", () => {
    expect(FESTIVAL_PARTS.some((p) => /^food-\d+-(dish|lid)-/.test(p.name))).toBe(false);
    const sign = (name: string): Bounds => partBounds(part(`sign-${name}`));
    const plates = FESTIVAL_PARTS.filter((p) => /^food-\d+-plate-\d+$/.test(p.name)).map(partBounds);
    expect(plates.length).toBeGreaterThan(5);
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
    for (const w of washers) {
      expect(group("dish-trailer-dishwasher-").max.y - FESTIVAL_FLOOR).toBeLessThan(165);
      expect(w.min.x).toBeGreaterThanOrEqual(body.min.x);
      expect(w.max.x).toBeLessThanOrEqual(body.max.x);
      expect(w.min.z).toBeGreaterThanOrEqual(body.min.z);
      expect(w.max.z).toBeLessThanOrEqual(body.max.z);
    }
    // the drawbar ends in a coupling in front (towards the hall), the jockey wheel under it
    const coupling = partBounds(part("dish-trailer-coupling"));
    expect(coupling.max.z).toBeLessThan(body.min.z);
    const jockey = partBounds(part("dish-trailer-jockey-wheel"));
    expect(jockey.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
    expect(jockey.max.z).toBeLessThan(body.min.z);
    expect(jockey.min.z).toBeGreaterThan(coupling.min.z);
  });

  it("covers the bar's tables with green tarps too (not the closing ones) and has a glass washer by the taps", () => {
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
    // the glass washer beside the tap counter
    const washer = partBounds(part("bar-glass-washer"));
    const taps = partBounds(part("bar-tap-counter"));
    expect(Math.min(Math.abs(washer.min.z - taps.max.z), Math.abs(taps.min.z - washer.max.z))).toBeLessThan(30);
    expect(washer.max.x).toBeLessThan(Math.min(...tables.map((t) => t.min.x)));
  });

  it("lights the tent with two folding LED lamps along the ridge", () => {
    const ridge = group("tent-roof-").max.y;
    const fields = FESTIVAL_PARTS.filter((p) => /^tent-window-\d+-right$/.test(p.name)).length;
    const lamps = FESTIVAL_PARTS.filter((p) => /^lamp-\d+-body$/.test(p.name)).map(partBounds);
    expect(lamps.length).toBe(2);
    // spread along the tent: one in each half
    const floor = partBounds(part("tent-floor"));
    const half = (floor.min.z + floor.max.z) / 2;
    expect(lamps.filter((l) => l.min.z > half).length).toBe(1);
    expect(fields).toBeLessThanOrEqual(9);
    for (const [i, lamp] of lamps.entries()) {
      expect(lamp.max.y).toBeLessThan(ridge);
      expect(lamp.min.y - FESTIVAL_FLOOR).toBeGreaterThan(400);
      // four panels folded out round it, slanting down
      const panels = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`lamp-${i + 1}-panel-`));
      expect(panels.length).toBe(4);
      for (const panel of panels) {
        expect(panel.material).toBe("ledPanel");
        expect(partBounds(panel).min.y).toBeLessThan(lamp.min.y);
      }
    }
  });

  it("opens the second and the last but one side panel at both ends as entrances, their canvas drawn aside", () => {
    for (const side of ["left", "right"]) {
      const panels = FESTIVAL_PARTS.filter((p) => new RegExp(`^tent-wall-${side}-\\d+$`).test(p.name));
      expect(panels.length).toBe(9 - 2);
      // no window in an open field, its canvas drawn aside and gathered at both its edges
      for (const k of [1, 7]) {
        expect(FESTIVAL_PARTS.some((p) => p.name === `tent-window-${k}-${side}`)).toBe(false);
        const gathered = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`tent-gathered-${side}-${k}-`)).map(partBounds);
        expect(gathered.length).toBe(2);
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
    const lower = partBounds(part("tent-wall-front"));
    expect(lower.max.y - FESTIVAL_FLOOR).toBeCloseTo(300, 0);
    const upper = part("tent-gable-front");
    expect(upper.material).toBe("gableClear");
    const b = partBounds(upper);
    expect(b.min.y - FESTIVAL_FLOOR).toBeCloseTo(300, 0);
    expect(b.max.y - FESTIVAL_FLOOR).toBeCloseTo(640, 0);
    // the other end stays closed canvas up to the ridge
    expect(part("tent-wall-back").material).toBe("tentCanvas");
    expect(partBounds(part("tent-wall-back")).max.y - FESTIVAL_FLOOR).toBeCloseTo(640, 0);
  });

  it("sets a second row of white tables behind the food counter, one of them askew behind the chicken", () => {
    const sign = (name: string): Bounds => partBounds(part(`sign-${name}`));
    const tables = copies("white-table");
    const placed = repeat("white-table").at;
    expect(
      repeat("white-table")
        .parts.filter((p) => p.name.includes("-top-"))
        .every((p) => p.material === "tableWhite"),
    ).toBe(true);
    const counterBack = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-top-"))).max.z;
    const kitchen = group("kitchen-");
    const straight = tables.filter((_, i) => (placed[i].turn ?? 0) === 0);
    const askew = tables.filter((_, i) => (placed[i].turn ?? 0) !== 0);
    expect(straight.length).toBeGreaterThanOrEqual(2);
    expect(askew.length).toBe(1);
    for (const t of straight) {
      // behind the food, a walk away from the counter
      expect(t.min.z - counterBack).toBeGreaterThan(70);
      expect(t.max.x).toBeLessThanOrEqual(sign("food").max.x + BEER_TABLE_LENGTH);
      expect(t.min.x).toBeGreaterThan(box.max.x + BEER_TABLE_LENGTH / 2);
    }
    expect(askew[0].min.x).toBeGreaterThan(sign("food").max.x);
    expect(askew[0].min.z).toBeGreaterThan(counterBack + 50);
    for (const t of tables) expect(t.max.z).toBeLessThan(kitchen.max.z);
    for (let i = 0; i < tables.length; i++) {
      for (let j = i + 1; j < tables.length; j++) expect(overlap(tables[i], tables[j])).toBe(false);
    }
  });

  it("puts a bench under each counter table, the register plugged into a power strip on the one below it", () => {
    for (let k = 0; k <= 6; k++) {
      const bench = partBounds(part(`under-bench-${k}-top`));
      expect(bench.max.y).toBeLessThan(0);
      expect(Math.abs((bench.min.x + bench.max.x) / 2 - k * BEER_TABLE_LENGTH)).toBeLessThan(1);
      expect(Math.abs((bench.min.z + bench.max.z) / 2)).toBeLessThan(20);
    }
    // in the festival tent the register's cable runs over the table's back edge down to a power strip
    const named = (name: string): BoxPart => {
      const found = FESTIVAL_POWER_PARTS.find((p) => p.name === name);
      if (!found) throw new Error(`missing ${name}`);
      return found;
    };
    const strip = partBounds(named("power-strip"));
    const bench = partBounds(part("under-bench-0-top"));
    expect(strip.min.y).toBeCloseTo(bench.max.y, 1);
    expect(strip.min.x).toBeGreaterThanOrEqual(bench.min.x);
    expect(strip.max.x).toBeLessThanOrEqual(bench.max.x);
    const cable = named("power-festival-cable");
    const boxCable = BOX_PARTS.find((p) => p.name === "power-cable");
    if (cable.kind !== "tube" || boxCable?.kind !== "tube") throw new Error("no cables");
    expect(cable.points[0]).toEqual(boxCable.points[0]);
    const plug = partBounds(named("power-strip-plug"));
    const end = cable.points[cable.points.length - 1];
    expect(end.y).toBeCloseTo(plug.max.y, 0);
    expect(plug.min.y).toBeCloseTo(strip.max.y, 1);
    // over the table's back edge, not through the top
    expect(Math.max(...cable.points.map((q) => q.z))).toBeGreaterThan(30);
  });

  it("stands a table with a green tarp in front of the dish trailer, under its sign", () => {
    const top = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("return-table-top-")));
    const trailer = group("dish-trailer-body-");
    expect(top.max.z).toBeLessThan(trailer.min.z);
    expect(Math.abs((top.min.z + top.max.z) / 2)).toBeLessThan(40);
    const sign = partBounds(part("sign-dishes"));
    expect((sign.min.x + sign.max.x) / 2).toBeGreaterThan(top.min.x);
    expect((sign.min.x + sign.max.x) / 2).toBeLessThan(top.max.x);
    expect(part("return-tarp-top").material).toBe("tarpGreen");
    expect(partBounds(part("return-tarp-front")).max.z).toBeLessThanOrEqual(top.min.z);
  });

  it("fills the hall with beer table sets turned along the tent, joined into rows with a wide aisle across", () => {
    const placed = repeat("beer-set").at.concat(repeat("beer-set-mugs").at);
    expect(placed.length).toBeGreaterThan(50);
    for (const at of placed) expect(at.turn).toBeCloseTo(Math.PI / 2, 5);
    expect(repeat("beer-set-mugs").parts.filter((p) => p.name.startsWith("mug-")).length).toBeGreaterThan(3);
    const sets = copies("beer-set").concat(copies("beer-set-mugs"));
    const tent = partBounds(part("tent-floor"));
    const keepClear = [group("counter-"), group("bar-"), group("stage-"), group("dish-trailer-"), box];
    for (const set of sets) {
      expect(set.min.x).toBeGreaterThan(tent.min.x);
      expect(set.max.x).toBeLessThan(tent.max.x);
      expect(set.min.z).toBeGreaterThan(tent.min.z);
      // room to queue in front of the counter
      expect(set.max.z).toBeLessThan(-150);
      for (const area of keepClear.concat(copies("bar-table"))) expect(overlap(set, area)).toBe(false);
    }
    for (let i = 0; i < sets.length; i++) {
      for (let j = i + 1; j < sets.length; j++) expect(overlap(sets[i], sets[j])).toBe(false);
    }
    // each row's sets joined end to end, except for one wide aisle a little past the row's middle
    const rows = new Map<number, Bounds[]>();
    for (const set of sets) {
      const key = Math.round((set.min.x + set.max.x) / 2);
      rows.set(key, [...(rows.get(key) ?? []), set]);
    }
    expect(rows.size).toBeGreaterThanOrEqual(5);
    for (const row of rows.values()) {
      row.sort((a, b) => b.max.z - a.max.z);
      const gaps = row.slice(1).map((set, k) => row[k].min.z - set.max.z);
      const wide = gaps.filter((g) => g > 1);
      expect(wide.length).toBe(1);
      expect(wide[0]).toBeGreaterThanOrEqual(200);
      const aisle = gaps.findIndex((g) => g > 1) + 1;
      expect(aisle).toBeGreaterThanOrEqual(row.length / 2);
      expect(aisle).toBeLessThan(row.length);
    }
  });

  it("threads green cloth along the rafters of every binder instead of bunting, no string lights", () => {
    const binders = new Set(
      FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-rafter-/.test(p.name)).map((p) => p.name.split("-")[2]),
    );
    const drapes = FESTIVAL_PARTS.filter((p) => p.name.startsWith("drape-"));
    expect(drapes.length).toBe(2 * binders.size);
    for (const d of drapes) expect(d.material).toBe("drapeGreen");
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("bunting-"))).toBe(false);
    expect(FESTIVAL_REPEATS.some((r) => r.name.startsWith("pennant-"))).toBe(false);
    expect(FESTIVAL_REPEATS.some((r) => r.name === "bulb")).toBe(false);
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("lights-"))).toBe(false);
    // everything stands on the tent floor or above it, inside the tent
    const tent = partBounds(part("tent-floor"));
    for (const p of FESTIVAL_PARTS) expect(partBounds(p).min.y).toBeGreaterThanOrEqual(FESTIVAL_FLOOR - 2);
    for (const r of FESTIVAL_REPEATS) {
      for (const b of copies(r.name)) {
        expect(b.min.y).toBeGreaterThanOrEqual(FESTIVAL_FLOOR - 0.01);
        expect(b.min.x).toBeGreaterThanOrEqual(tent.min.x);
        expect(b.max.x).toBeLessThanOrEqual(tent.max.x);
      }
    }
  });
});
