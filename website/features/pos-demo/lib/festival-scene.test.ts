/**
 * Unit tests for the festival tent scene around the box.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { BOX_PARTS, modelBounds, partBounds, type BoxPart, type Bounds, type Vec3 } from "./box-model";
import { FESTIVAL_CAMERA_REACH, FESTIVAL_FLOOR, FESTIVAL_FRAME_PARTS, FESTIVAL_PARTS } from "./festival-scene";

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
    const top = partBounds(part("table-top"));
    expect(top.max.y).toBeCloseTo(0, 5);
    expect(top.min.x).toBeLessThan(box.min.x);
    expect(top.max.x).toBeGreaterThan(box.max.x);
    expect(top.min.z).toBeLessThan(-20);
    expect(top.max.z).toBeGreaterThan(20);
    expect(FESTIVAL_FLOOR).toBeCloseTo(-75, 0);
    const legs = FESTIVAL_PARTS.filter((p) => p.name.startsWith("table-leg"));
    expect(legs.length).toBeGreaterThanOrEqual(2);
    for (const leg of legs) expect(partBounds(leg).min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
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
    const tent = modelBounds(FESTIVAL_PARTS.filter((p) => p.name.startsWith("tent-")));
    const centre = { x: (frame.min.x + frame.max.x) / 2, z: (frame.min.z + frame.max.z) / 2 };
    expect(centre.x - FESTIVAL_CAMERA_REACH).toBeGreaterThan(tent.min.x);
    expect(centre.x + FESTIVAL_CAMERA_REACH).toBeLessThan(tent.max.x);
    expect(centre.z - FESTIVAL_CAMERA_REACH).toBeGreaterThan(tent.min.z);
    expect(centre.z + FESTIVAL_CAMERA_REACH).toBeLessThan(tent.max.z);
    expect(FESTIVAL_FLOOR + FESTIVAL_CAMERA_REACH).toBeLessThan(tent.max.y);
  });

  it("fills the tent with beer table sets, beer mugs, bunting and string lights", () => {
    const count = (prefix: string): number => FESTIVAL_PARTS.filter((p) => p.name.startsWith(prefix)).length;
    expect(count("beer-set-")).toBeGreaterThan(10);
    expect(count("mug-")).toBeGreaterThan(3);
    expect(count("pennant-")).toBeGreaterThan(20);
    expect(count("bulb-")).toBeGreaterThan(10);
    // everything stands on the tent floor or above it
    for (const p of FESTIVAL_PARTS) expect(partBounds(p).min.y).toBeGreaterThanOrEqual(FESTIVAL_FLOOR - 2);
  });
});
