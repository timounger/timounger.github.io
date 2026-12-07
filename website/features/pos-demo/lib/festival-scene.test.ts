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
  FESTIVAL_START_VIEW,
  FESTIVAL_POWER_PARTS,
  FESTIVAL_FLOOR,
  FESTIVAL_FRAME_PARTS,
  FESTIVAL_PARTS,
  FESTIVAL_REPEATS,
  FESTIVAL_SPIN,
  FESTIVAL_SPITS,
  FESTIVAL_CAROUSEL,
  FESTIVAL_CAROUSEL_SPIN,
  FESTIVAL_OUTSIDE_PARTS,
  drink,
  holdCameraInTent,
  mug,
} from "./festival-scene";
import { copies, group, overlap, part, repeat } from "./festival-test-helpers";
import { FESTIVAL_PEOPLE_REPEATS } from "./festival-people";

const box = modelBounds(BOX_PARTS);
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

  it("shows what is outside through the open entrances: a site trailer on the left, a road, a car park and a carousel on the right", () => {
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
    // before the left entrance, outside, a site trailer on wheels, with its door, windows and stovepipe
    const trailer = outside("outside-site-trailer-");
    expect(trailer.max.x).toBeLessThan(tent.min.x - 100);
    expect(tent.min.x - trailer.max.x).toBeLessThan(500);
    expect(overField(trailer)).toBe(true);
    expect(FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-site-trailer-wheel-")).length).toBe(4);
    for (const name of ["door", "window-1", "window-2", "stovepipe"]) {
      expect(
        FESTIVAL_OUTSIDE_PARTS.some((p) => p.name.startsWith(`outside-site-trailer-${name}`)),
        name,
      ).toBe(true);
    }
    expect(trailer.min.y).toBeCloseTo(grass.max.y, 1);
    // dark brown, its door at the end towards the dish trailer
    expect(part("outside-site-trailer-body", FESTIVAL_OUTSIDE_PARTS).material).toBe("wagonBrown");
    const door = partBounds(part("outside-site-trailer-door", FESTIVAL_OUTSIDE_PARTS));
    const dishTrailer = group("dish-trailer-");
    expect((door.min.z + door.max.z) / 2).toBeGreaterThan((trailer.min.z + trailer.max.z) / 2);
    expect(dishTrailer.min.z).toBeGreaterThan((trailer.min.z + trailer.max.z) / 2);
    // on the right, a road along the tent, a dashed line down its middle
    const road = partBounds(part("outside-road", FESTIVAL_OUTSIDE_PARTS));
    expect(part("outside-road", FESTIVAL_OUTSIDE_PARTS).material).toBe("asphalt");
    expect(road.min.x).toBeGreaterThan(tent.max.x);
    expect(road.max.z - road.min.z).toBeGreaterThan(tent.max.z - tent.min.z);
    expect(road.max.x - road.min.x).toBeGreaterThan(500);
    expect(FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-road-dash-")).length).toBeGreaterThanOrEqual(
      8,
    );
    // behind it the car park, with its lines, and a carousel on it, in line with the right entrance
    const park = partBounds(part("outside-car-park", FESTIVAL_OUTSIDE_PARTS));
    expect(park.min.x).toBeGreaterThanOrEqual(road.max.x);
    expect(
      FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-car-park-line-")).length,
    ).toBeGreaterThanOrEqual(6);
    const carousel = modelBounds(FESTIVAL_CAROUSEL.parts);
    expect(carousel.min.x).toBeGreaterThan(park.min.x);
    expect(carousel.max.x).toBeLessThan(park.max.x);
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
    expect(partBounds(part("tent-wall-left-0")).max.y - FESTIVAL_FLOOR).toBeCloseTo(300, 0);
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
    // the end fields' bracing in the side walls too: crossed steel cables from the floor up to the eaves
    const wallBraces = FESTIVAL_PARTS.filter((p) => p.name.startsWith("tent-bracing-wall-")).map(partBounds);
    expect(wallBraces.length).toBe(8);
    for (const b of wallBraces) {
      const inWall = Math.min(Math.abs(b.min.x - floor.min.x), Math.abs(b.max.x - floor.max.x));
      expect(inWall).toBeLessThan(5);
      expect(b.min.y - FESTIVAL_FLOOR).toBeLessThan(30);
      expect(b.max.y - FESTIVAL_FLOOR).toBeGreaterThan(300 - 40);
      expect(b.max.z - b.min.z).toBeCloseTo(500, -1);
      const endField = b.max.z > floor.max.z - 600 || b.min.z < floor.min.z + 600;
      expect(endField).toBe(true);
    }
    // on each roof slope three purlins between the eaves' and the ridge's, evenly, just under the canvas
    const ridgePurlin = partBounds(part("tent-purlin-ridge"));
    for (const side of ["left", "right"]) {
      const eave = partBounds(part(`tent-purlin-${side}`));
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
      // thinner than the eaves' and the ridge's
      for (const k of [1, 2, 3]) {
        const b = partBounds(part(`tent-purlin-${side}-${k}`));
        expect(b.max.y - b.min.y).toBeLessThan(eave.max.y - eave.min.y);
      }
      const middleOf = (b: Bounds): number => (b.min.x + b.max.x) / 2;
      const all = [middleOf(eave), ...xs, middleOf(ridgePurlin)];
      for (let k = 1; k < all.length; k++) expect(all[k] - all[k - 1]).toBeCloseTo(all[1] - all[0], 5);
    }
    // windows only on the road's side (right): the side wall towards the site trailer (left) plain canvas
    expect(FESTIVAL_PARTS.filter((p) => /^tent-window-\d+-right$/.test(p.name)).length).toBeGreaterThanOrEqual(4);
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("tent-window-") && p.name.includes("-left"))).toBe(false);
    const trailerSide = outside("outside-site-trailer-");
    expect((trailerSide.min.x + trailerSide.max.x) / 2).toBeLessThan(partBounds(part("tent-floor")).min.x);
    // no windows where the side walls are braced: in the first and the last field
    const fieldCount = zs.length - 1;
    for (const side of ["left", "right"]) {
      for (const k of [0, fieldCount - 1]) {
        expect(
          FESTIVAL_PARTS.some((p) => p.name === `tent-window-${k}-${side}`),
          `${k} ${side}`,
        ).toBe(false);
      }
    }
  });

  it("lays the tent out like the sketch: food counter with the registers, dish trailer, drinks bar, stage", () => {
    const tent = partBounds(part("tent-floor"));
    // the food counter: tables joined from the box's table on, a joint where two meet; by the chicken
    // grill only the last two, an aisle before them, up to the side wall
    const counter = FESTIVAL_PARTS.filter((p) => /^counter-\d+-top-board$/.test(p.name));
    expect(counter.length).toBeGreaterThanOrEqual(4);
    const tables = [modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-top-")))].concat(
      counter.map((_, k) => modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith(`counter-${k + 1}-top-`)))),
    );
    const aisleAt = tables.length - 2;
    for (let k = 1; k < tables.length; k++) {
      const gap = tables[k].min.x - tables[k - 1].max.x;
      if (k === aisleAt) {
        expect(gap).toBeGreaterThan(80);
        expect(gap).toBeLessThan(BEER_TABLE_LENGTH);
      } else expectJoint(gap);
    }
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
    expect(tarp.max.x).toBeGreaterThanOrEqual(tables[aisleAt - 1].max.x);
    expect(tarp.max.x).toBeLessThan(tables[aisleAt].min.x);
    // the two by the chicken grill under a tarp of their own
    const chickenTarp = partBounds(part("counter-tarp-chicken-front"));
    expect(chickenTarp.min.x).toBeLessThanOrEqual(tables[aisleAt].min.x);
    expect(chickenTarp.min.x).toBeGreaterThan(tarp.max.x);
    expect(chickenTarp.max.x).toBeGreaterThanOrEqual(tables[tables.length - 1].max.x);
    // a second register (without a person) right beside the box on the same table, food on the others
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
    expect(second.min.x - mine.max.x).toBeLessThan(15);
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
    expect(Math.abs(servingEnd - fourth.min.z)).toBeLessThan(BEER_TABLE_LENGTH);
    const woodenBar = group("bar-lounge-");
    expect(woodenBar.max.z - woodenBar.min.z).toBeCloseTo(1000, 0);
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
    // "BAR" in big letters on the boards beside its entrance, facing the hall
    const sign = partBounds(part("bar-lounge-sign"));
    expect(part("bar-lounge-sign").material).toBe("signBar");
    const nearFront = partBounds(part("bar-lounge-front-1"));
    expect(sign.min.x).toBeGreaterThanOrEqual(nearFront.max.x - 0.01);
    expect(sign.max.x - nearFront.max.x).toBeLessThan(1);
    expect(sign.min.z).toBeGreaterThanOrEqual(nearFront.min.z);
    expect(sign.max.z).toBeLessThanOrEqual(nearFront.max.z);
    expect(sign.max.z - sign.min.z).toBeGreaterThan(120);
    expect(sign.max.y - sign.min.y).toBeGreaterThan(40);
    expect((sign.min.y + sign.max.y) / 2 - FESTIVAL_FLOOR).toBeGreaterThan(120);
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
    // its front edge flush with the hall's side of the binder's posts there, its back just before the end
    // binder's posts (a little gap left)
    const deck = partBounds(part("stage-deck"));
    const binderPosts = FESTIVAL_PARTS.filter((p) => /^tent-binder-\d+-post-left$/.test(p.name)).map(partBounds);
    const atFront = binderPosts.find((p) => p.min.z < deck.max.z && p.max.z >= deck.max.z - 0.01);
    expect(atFront?.max.z ?? Infinity).toBeCloseTo(deck.max.z, 1);
    const endPost = binderPosts.reduce((a, b) => (b.min.z < a.min.z ? b : a));
    expect(deck.min.z - endPost.max.z).toBeGreaterThan(0);
    expect(deck.min.z - endPost.max.z).toBeLessThan(20);
    expect(deck.max.z - deck.min.z).toBeGreaterThan(950);
    // up to it a wide stair at each of its sides, towards the back where the tent's side is open
    expect(FESTIVAL_PARTS.some((p) => /^stage-step-\d+$/.test(p.name))).toBe(false);
    const open = { near: 476.1 - 6 * 500, far: 476.1 - 7 * 500 };
    for (const side of ["left", "right"]) {
      const stair = group(`stage-stair-${side}-`);
      expect(stair.max.z - stair.min.z).toBeGreaterThanOrEqual(180);
      expect(stair.max.y).toBeCloseTo(deck.max.y, 1);
      if (side === "left") expect(stair.max.x).toBeLessThanOrEqual(deck.min.x + 0.01);
      else expect(stair.min.x).toBeGreaterThanOrEqual(deck.max.x - 0.01);
      const middle = (stair.min.z + stair.max.z) / 2;
      expect(middle).toBeLessThan(open.near);
      expect(middle).toBeGreaterThan(open.far);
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
    for (let k = 1; k < rows.length; k++) expect((rows[k] - rows[k - 1]) * 10).toBeGreaterThanOrEqual(120); // wooden chairs
    for (const p of repeat("stage-chair").parts) expect(p.material, p.name).toBe("beechWood");
    // at the front edge a flower bed on the left and one on the right: a wooden box, soil, leaves, flowers
    const stageMiddle = (deck.min.x + deck.max.x) / 2;
    const keepFree = [
      group("stage-speaker-left-"),
      group("stage-speaker-right-"),
      podium,
      ...[1, 2, 3, 4].map((k) => partBounds(part(`stage-linden-${k}-trunk`))),
    ];
    for (const side of ["left", "right"]) {
      const bed = group(`stage-flowers-${side}-`);
      const box = partBounds(part(`stage-flowers-${side}-box`));
      expect(part(`stage-flowers-${side}-box`).material).toBe("tableWood");
      expect(box.min.y).toBeCloseTo(deck.max.y, 1);
      expect(deck.max.z - box.max.z).toBeLessThan(10);
      expect(box.max.z).toBeLessThanOrEqual(deck.max.z);
      if (side === "left") expect(box.max.x).toBeLessThan(stageMiddle);
      else expect(box.min.x).toBeGreaterThan(stageMiddle);
      const flowers = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`stage-flowers-${side}-flower-`));
      expect(flowers.length).toBeGreaterThanOrEqual(6);
      expect(new Set(flowers.map((f) => f.material)).size).toBeGreaterThanOrEqual(2);
      expect(FESTIVAL_PARTS.some((p) => p.name.startsWith(`stage-flowers-${side}-leaves-`))).toBe(true);
      for (const f of flowers) expect(partBounds(f).min.y).toBeGreaterThanOrEqual(box.max.y - 5);
      for (const other of keepFree) expect(overlap(bed, other)).toBe(false);
    }
    // at the back a drum kit: snare, toms on their stand, floor tom, hi-hat, cymbals and the drummer's stool
    const drums = group("stage-drums-");
    expect(drums.min.y).toBeCloseTo(deck.max.y, 1);
    expect(drums.min.z - deck.min.z).toBeLessThan(150);
    expect(Math.abs((drums.min.x + drums.max.x) / 2 - stageMiddle)).toBeLessThan(150);
    for (const name of ["snare", "floor-tom", "hi-hat", "throne", "tom-stand"]) {
      expect(
        FESTIVAL_PARTS.some((p) => p.name.startsWith(`stage-drums-${name}`)),
        name,
      ).toBe(true);
    }
    expect(FESTIVAL_PARTS.filter((p) => /^stage-drums-tom-\d+$/.test(p.name)).length).toBeGreaterThanOrEqual(2);
    expect(FESTIVAL_PARTS.filter((p) => /^stage-drums-cymbal-\d+$/.test(p.name)).length).toBeGreaterThanOrEqual(2);
    expect(part("stage-drums-cymbal-1").material).toBe("brass");
    // no bass drum lying in the kit: the toms on a stand of their own, down to the stage
    expect(FESTIVAL_PARTS.some((p) => p.name.startsWith("stage-drums-bass"))).toBe(false);
    const tomStand = partBounds(part("stage-drums-tom-stand"));
    expect(tomStand.min.y).toBeCloseTo(deck.max.y, 1);
    expect(tomStand.max.y).toBeCloseTo(partBounds(part("stage-drums-tom-1")).min.y, 0);
    // instead, beside the kit (on the hall's left), the big drum upright on its legs, its heads to the sides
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
      expect(stack.max.y - deck.max.y).toBeGreaterThan(160);
      expect(stack.max.y - deck.max.y).toBeLessThan(230);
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
    // in the first field (by the end wall)
    expect(Math.abs((chicken.min.z + chicken.max.z) / 2 - (tent.max.z - 250))).toBeLessThan(60);
    expect(sign("chicken")).toBeLessThan(chicken.min.x);
    // the grill and the fryer behind the counter, between the registers and the chicken grill (their places in
    // the white tables' E: see there)
    for (const b of [grill, fryer]) {
      expect((b.min.x + b.max.x) / 2).toBeGreaterThan(sign("register"));
      expect(b.max.x).toBeLessThan(chicken.min.x);
    }
    // the chicken grill in detail: a cabinet with doors and gas knobs on castors, glass at its ends, a drip
    // tray under the spits and the motor turning them at one end
    for (const name of ["door-", "knob-", "castor-", "glass-", "drip-tray", "motor", "hood"]) {
      expect(
        FESTIVAL_PARTS.some((p) => p.name.startsWith(`kitchen-chicken-grill-${name}`)),
        name,
      ).toBe(true);
    }
    // chickens on spits along it that turn slowly (drawn apart from the rest, so they can turn)
    expect(FESTIVAL_SPITS.length).toBeGreaterThanOrEqual(3);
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
    for (const b of bottles) {
      expect(b.max.y - b.min.y).toBeGreaterThan(110);
      expect(b.max.y - b.min.y).toBeLessThan(150);
      expect(b.max.x - b.min.x).toBeGreaterThan(28);
      expect(b.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
      expect(overlap(b, chicken)).toBe(false);
      expect(Math.min(Math.abs(b.min.z - chicken.max.z), Math.abs(chicken.min.z - b.max.z))).toBeLessThan(80);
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
      expect(fridge.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
      expect(fridge.max.y - fridge.min.y).toBeGreaterThan(170);
      expect(FESTIVAL_PARTS.some((q) => q.name === `kitchen-fridge-${k}-door`)).toBe(true);
    }
    // sausages on the grate, fries in the fryer's baskets
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("kitchen-grill-sausage-")).length).toBeGreaterThan(3);
    // (one basket apart: it is shaken now and then)
    expect(FESTIVAL_PARTS.filter((p) => p.name.startsWith("kitchen-fryer-basket-")).length).toBe(1);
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
    // front loaders facing the open side: a control panel with buttons on top, a door folding down (the
    // first one open, its rack with plates inside, the second closed)
    for (const k of [1, 2]) {
      const shell = group(`dish-trailer-dishwasher-${k}-`);
      const panel = partBounds(part(`dish-trailer-dishwasher-${k}-panel`));
      const buttons = FESTIVAL_PARTS.filter((p) => p.name.startsWith(`dish-trailer-dishwasher-${k}-button-`));
      expect(buttons.length).toBeGreaterThanOrEqual(3);
      for (const button of buttons) expect(partBounds(button).min.y).toBeCloseTo(panel.max.y, 5);
      expect(FESTIVAL_PARTS.some((p) => p.name === `dish-trailer-dishwasher-${k}-display`)).toBe(true);
      const door = partBounds(part(`dish-trailer-dishwasher-${k}-door`));
      const front = partBounds(part(`dish-trailer-dishwasher-${k}-side-1`)).max.x;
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
    // the drawbar ends in a coupling in front (towards the hall), the jockey wheel under it
    const coupling = partBounds(part("dish-trailer-coupling"));
    expect(coupling.max.z).toBeLessThan(body.min.z);
    const jockey = partBounds(part("dish-trailer-jockey-wheel"));
    expect(jockey.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
    expect(jockey.max.z).toBeLessThan(body.min.z);
    expect(jockey.min.z).toBeGreaterThan(coupling.min.z);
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
    expect(drinks.length).toBeGreaterThanOrEqual(20);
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
      expect(panels.length).toBe(8 - 2);
      // no window in an open field, its canvas drawn aside and gathered at both its edges
      for (const k of [1, 6]) {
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
    expect(cabinet.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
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
    for (const name of ["soap", "towels"]) {
      const b = partBounds(part(`wash-basin-${name}`));
      expect(b.min.x).toBeCloseTo(wall.max.x, 5);
      expect(b.min.y).toBeGreaterThan(cabinet.max.y);
    }
    const posts = FESTIVAL_PARTS.filter((p) => /^tent-gable-post-front-\d$/.test(p.name)).map(partBounds);
    const middle = (b: Bounds): number => (b.min.x + b.max.x) / 2;
    const nearest = posts.sort((a, b) => Math.abs(middle(a) - middle(box)) - Math.abs(middle(b) - middle(box)))[0];
    expect(wall.min.x - nearest.max.x).toBeGreaterThanOrEqual(0);
    expect(wall.min.x - nearest.max.x).toBeLessThan(5);
    expect(basin.max.z).toBeLessThan(partBounds(part("tent-floor")).max.z);
    expect(cabinet.max.z).toBeGreaterThan(nearest.min.z);
    // behind the register, clear of everything else there
    expect(cabinet.min.z).toBeGreaterThan(partBounds(part("chair-seat")).max.z);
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
    // reaching the tent's end, the second following on towards the counter
    const atSink = tables.filter((t) => t.max.x <= wall.min.x).sort((a, b) => b.max.z - a.max.z);
    expect(atSink.length).toBe(2);
    for (const t of atSink) {
      expect(along(t)).toBeGreaterThan(across(t));
      expect(wall.min.x - t.max.x).toBeGreaterThanOrEqual(0);
      expect(wall.min.x - t.max.x).toBeLessThan(20);
      expect(t.min.x - trailer.max.x).toBeGreaterThan(150);
    }
    expect(wall.max.z - atSink[0].max.z).toBeLessThan(20);
    expect(atSink[0].min.z - atSink[1].max.z).toBeGreaterThanOrEqual(0);
    expect(atSink[0].min.z - atSink[1].max.z).toBeLessThan(5);
    expect(Math.abs(atSink[0].min.x - atSink[1].min.x)).toBeLessThan(0.01);
    // by the chicken's counter: alone behind it, turned across it (as the E's arms), between the white E and the
    // chicken grill
    const chickenCounter = modelBounds(FESTIVAL_PARTS.filter((p) => /^counter-[45]-/.test(p.name)));
    const byChicken = tables.filter((t) => t.min.x > chickenCounter.min.x - 1);
    expect(byChicken.length).toBe(1);
    const [alone] = byChicken;
    expect(along(alone)).toBeGreaterThan(across(alone));
    expect(alone.min.z - chickenCounter.max.z).toBeGreaterThan(60);
    expect(alone.max.x).toBeLessThan(chickenCounter.max.x + 1);
    expect(alone.min.x).toBeGreaterThan(Math.max(...copies("white-table").map((t) => t.max.x)) + 60);
    expect(group("kitchen-chicken-grill-").min.x - alone.max.x).toBeGreaterThan(60);
    // clear of everything there (the kitchen's things each on its own: together they span the whole kitchen)
    const kitchen = FESTIVAL_PARTS.filter((p) => p.name.startsWith("kitchen-")).map(partBounds);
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
      const from = i === 0 ? start : { x: start.x + second.x, y: start.y + second.y, z: start.z + second.z };
      expect(cable.points[0].x).toBeCloseTo(from.x, 5);
      expect(cable.points[0].y).toBeCloseTo(from.y, 5);
      expect(cable.points[0].z).toBeCloseTo(from.z, 5);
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
    // my register's cable runs under the second register, between its foot battens
    const mine = named("power-festival-cable");
    if (mine.kind !== "tube") throw new Error("no tube");
    const myBox = modelBounds(BOX_PARTS.filter((p) => p.cable === undefined && !p.name.startsWith("sumup-")));
    const secondBox = copies("register").find((b) => b.min.x > myBox.max.x);
    if (!secondBox) throw new Error("no second register");
    const under = mine.points.filter((q) => q.x > secondBox.min.x && q.x < secondBox.max.x);
    expect(under.length).toBeGreaterThan(0);
    const feet = BOX_PARTS.filter((p) => p.name === "foot-front" || p.name === "foot-back").map(partBounds);
    const feetTop = Math.max(...feet.map((f) => f.max.y));
    for (const q of under) {
      expect(q.y + mine.radius).toBeLessThan(second.y + feetTop);
      for (const f of feet) expect(q.z + mine.radius < f.min.z || q.z - mine.radius > f.max.z).toBe(true);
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
    const boards = (name: string): Bounds => {
      expect(part(name).material).toBe("floorBoards");
      const b = partBounds(part(name));
      expect(b.max.y).toBeCloseTo(FESTIVAL_FLOOR, 5);
      return b;
    };
    // along the food counter and the dish trailer: from wall to wall, from the counter's front to the end wall
    const food = boards("floor-boards-food");
    // laid across the tent (along the counter), the bar's along it
    expect(part("floor-boards-food").grain).toBe("x");
    expect(part("floor-boards-bar").grain).toBe("z");
    expect(food.min.x).toBeCloseTo(tent.min.x, 5);
    expect(food.max.x).toBeCloseTo(tent.max.x, 5);
    expect(food.max.z).toBeCloseTo(tent.max.z, 5);
    const front = partBounds(part("counter-tarp-front")).min.z;
    expect(food.min.z).toBeLessThanOrEqual(front);
    expect(front - food.min.z).toBeLessThan(5);
    expect(food.min.z).toBeLessThanOrEqual(group("dish-trailer-").min.z);
    // at the bar: from the side wall over its depth, from the waiters' registers to the end of the wooden bar
    const bar = boards("floor-boards-bar");
    expect(bar.min.x).toBeCloseTo(tent.min.x, 5);
    const barTables = copies("bar-table");
    expect(bar.max.x).toBeGreaterThanOrEqual(Math.max(...barTables.map((t) => t.max.x)));
    expect(bar.max.x).toBeLessThan(tent.min.x + 500);
    const waiters = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("bar-end-")));
    expect(bar.max.z).toBeCloseTo(waiters.max.z, 5);
    expect(bar.min.z).toBeCloseTo(group("bar-lounge-").min.z, 5);
    // not reaching the food side's boards: gravel between them
    expect(bar.max.z).toBeLessThan(food.min.z - 100);
  });

  it("stands two tables side by side with a green tarp in front of the dish trailer, under its sign", () => {
    const tops = [1, 2].map((k) => partBounds(part(`return-table-${k}-top-board`)));
    expectJoint(tops[1].min.x - tops[0].max.x);
    expect(tops[1].min.z).toBeCloseTo(tops[0].min.z, 5);
    const top = modelBounds(FESTIVAL_PARTS.filter((p) => /^return-table-\d-top-/.test(p.name)));
    const trailer = group("dish-trailer-body-");
    expect(top.max.z).toBeLessThan(trailer.min.z);
    expect(Math.abs((top.min.z + top.max.z) / 2)).toBeLessThan(40);
    const sign = partBounds(part("sign-dishes"));
    expect((sign.min.x + sign.max.x) / 2).toBeGreaterThan(top.min.x);
    expect((sign.min.x + sign.max.x) / 2).toBeLessThan(top.max.x);
    expect(part("return-tarp-top").material).toBe("tarpGreen");
    expect(partBounds(part("return-tarp-front")).max.z).toBeLessThanOrEqual(top.min.z);
    // moved a little towards the tent's middle; where they stood, by the wall, a big black 240 l bin
    const tent = partBounds(part("tent-floor"));
    expect(top.min.x - tent.min.x).toBeGreaterThan(80);
    const bin = group("waste-bin-");
    expect(part("waste-bin-body").material).toBe("black");
    expect(bin.min.x).toBeGreaterThan(tent.min.x);
    expect(bin.max.x).toBeLessThan(top.min.x);
    expect(bin.max.y - bin.min.y).toBeGreaterThan(100);
    expect(bin.max.y - bin.min.y).toBeLessThan(112);
    expect(bin.max.x - bin.min.x).toBeGreaterThan(55);
    expect(bin.max.z - bin.min.z).toBeGreaterThan(70);
    expect(bin.min.y).toBeCloseTo(FESTIVAL_FLOOR, 5);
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

  it("fills the hall with 8 close rows of beer table sets turned along the tent, in four pairs with aisles across", () => {
    const placed = repeat("beer-set").at;
    expect(placed.length).toBe(8 * 4 * 2);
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
    // the sets nearest the stage close before it, a little room left to walk past
    const stageEdge = partBounds(part("stage-deck")).max.z;
    expect(Math.min(...sets.map((set) => set.min.z)) - stageEdge).toBeGreaterThan(60);
    expect(Math.min(...sets.map((set) => set.min.z)) - stageEdge).toBeLessThan(200);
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
    expect(rows.size).toBe(8);
    // each row: eight sets, two by two joined end to end, aisles between the pairs: a bigger one in the middle,
    // a smaller one each side of it
    for (const row of rows.values()) {
      row.sort((a, b) => b.max.z - a.max.z);
      const gaps = row.slice(1).map((set, k) => row[k].min.z - set.max.z);
      expect(gaps.map((g) => g > 1)).toEqual([false, true, false, true, false, true, false]);
      expect(gaps[1]).toBeGreaterThanOrEqual(90);
      expect(gaps[5]).toBeCloseTo(gaps[1], 5);
      expect(gaps[3]).toBeGreaterThan(gaps[1] + 50);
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
        expect(b.min.x).toBeGreaterThanOrEqual(tent.min.x);
        expect(b.max.x).toBeLessThanOrEqual(tent.max.x);
      }
    }
  });
});
