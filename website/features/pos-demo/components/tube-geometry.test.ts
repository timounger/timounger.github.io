/**
 * Unit tests for the tubes' shapes: plain, widening into a bell, hollow.
 *
 * @module
 */
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { createTubeGeometry, roundSegments } from "./tube-geometry";

const STRAIGHT = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 10 },
  { x: 0, y: 0, z: 20 },
];

/**
 * How far a shape's corners are from the z axis, ring by ring along it.
 *
 * @param geometry - the shape
 * @returns the smallest and the largest distance at each height along z (rounded to 0.1)
 */
function ringsAlongZ(geometry: THREE.BufferGeometry): Map<number, { min: number; max: number }> {
  const position = geometry.getAttribute("position");
  const rings = new Map<number, { min: number; max: number }>();
  for (let k = 0; k < position.count; k++) {
    const z = Math.round(position.getZ(k) * 10) / 10;
    const r = Math.hypot(position.getX(k), position.getY(k));
    const ring = rings.get(z) ?? { min: Infinity, max: -Infinity };
    rings.set(z, { min: Math.min(ring.min, r), max: Math.max(ring.max, r) });
  }
  return rings;
}

describe("tube geometry", () => {
  it("draws a plain tube as before: one radius all along", () => {
    const geometry = createTubeGeometry({ radius: 2, points: STRAIGHT });
    for (const { min, max } of ringsAlongZ(geometry).values()) {
      expect(min).toBeCloseTo(2, 3);
      expect(max).toBeCloseTo(2, 3);
    }
  });

  it("widens through its points' radii, its surface leaning back where it widens", () => {
    const geometry = createTubeGeometry({ radius: 1, radii: [1, 1, 6], points: STRAIGHT });
    const rings = ringsAlongZ(geometry);
    expect(rings.get(0)?.max).toBeCloseTo(1, 3);
    expect(rings.get(20)?.max).toBeCloseTo(6, 3);
    // the narrow half stays narrow
    expect(rings.get(5)?.max).toBeLessThan(1.2);
    // round the widening end the normals point outwards and back (against the way along the tube)
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    for (let k = 0; k < position.count; k++) {
      if (position.getZ(k) < 19.9) continue;
      expect(normal.getZ(k)).toBeLessThan(-0.2);
      expect(normal.getX(k) * position.getX(k) + normal.getY(k) * position.getY(k)).toBeGreaterThan(0);
    }
  });

  it("is drawn hollow with a wall: an inner surface facing inwards, seen into from the open end", () => {
    const solid = createTubeGeometry({ radius: 1, radii: [1, 1, 6], points: STRAIGHT });
    const hollow = createTubeGeometry({ radius: 1, radii: [1, 1, 6], wall: 0.3, points: STRAIGHT });
    expect(hollow.getAttribute("position").count).toBe(2 * solid.getAttribute("position").count);
    expect(ringsAlongZ(hollow).get(20)?.min).toBeCloseTo(5.7, 3);
    // the inner surface's normals point to the axis
    const position = hollow.getAttribute("position");
    const normal = hollow.getAttribute("normal");
    let inwards = 0;
    for (let k = 0; k < position.count; k++) {
      if (normal.getX(k) * position.getX(k) + normal.getY(k) * position.getY(k) < 0) inwards++;
    }
    expect(inwards).toBe(solid.getAttribute("position").count);
    // and its triangles turned to face them: drawn from inside
    const index = hollow.getIndex();
    if (!index) throw new Error("the tube is indexed");
    const half = index.count / 2;
    const [a, b, c] = [index.getX(half), index.getX(half + 1), index.getX(half + 2)];
    const at = (k: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(position, k);
    const facing = new THREE.Vector3().crossVectors(at(b).sub(at(a)), at(c).sub(at(a)));
    expect(facing.dot(new THREE.Vector3().fromBufferAttribute(normal, a))).toBeGreaterThan(0);
  });

  it("takes at most as many segments as asked for, along and round, and no more than its shape needs", () => {
    const corners = (geometry: THREE.BufferGeometry): number => geometry.getAttribute("position").count;
    const ring = Array.from({ length: 13 }, (_, k) => ({
      x: 3 * Math.cos((k / 12) * 2 * Math.PI),
      y: 3 * Math.sin((k / 12) * 2 * Math.PI),
      z: 0,
    }));
    // a bent one that would get more: as asked
    expect(corners(createTubeGeometry({ radius: 1, points: ring, segments: { along: 6, round: 10 } }))).toBe(
      (6 + 1) * (10 + 1),
    );
    // a straight one needs only one stretch along, however many are asked for
    expect(corners(createTubeGeometry({ radius: 1, points: STRAIGHT, segments: { along: 6, round: 10 } }))).toBe(
      2 * (10 + 1),
    );
  });

  it("is drawn with fewer faces the further it may be off its true shape", () => {
    const corners = (geometry: THREE.BufferGeometry): number => geometry.getAttribute("position").count;
    const bend = [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 30, z: 30 },
      { x: 0, y: 0, z: 60 },
    ];
    const fine = corners(createTubeGeometry({ radius: 4, points: bend }));
    const coarse = corners(createTubeGeometry({ radius: 4, points: bend, off: 0.3 }));
    expect(coarse).toBeLessThan(fine / 4);
    expect(roundSegments(4, 0.3)).toBeLessThan(roundSegments(4) / 2);
    // still within what it was allowed
    expect(4 * (1 - Math.cos(Math.PI / roundSegments(4, 0.3)))).toBeLessThanOrEqual(0.3);
  });

  it("gives a tube only the segments it needs: one along a straight one, more the tighter it bends, none past the true shape by more than a hair", () => {
    const corners = (geometry: THREE.BufferGeometry): number => geometry.getAttribute("position").count;
    // a straight thin wire: one stretch, eight sides (two rings of nine corners)
    const wire = createTubeGeometry({ radius: 0.2, points: STRAIGHT });
    expect(corners(wire)).toBe(2 * 9);
    // a ring of wire, 3 cm round: its middle line within 0.02 cm of the circle, with far fewer corners than before
    const ring = Array.from({ length: 13 }, (_, k) => ({
      x: 3 * Math.cos((k / 12) * 2 * Math.PI),
      y: 3 * Math.sin((k / 12) * 2 * Math.PI),
      z: 0,
    }));
    const bent = createTubeGeometry({ radius: 0.3, points: ring });
    expect(corners(bent)).toBeLessThan(((96 + 1) * (32 + 1)) / 4);
    const position = bent.getAttribute("position");
    for (let k = 0; k < position.count; k++) {
      const fromAxis = Math.hypot(position.getX(k), position.getY(k));
      // (every corner on the wire's skin round the circle: between 2.7 and 3.3 from the middle, give or take)
      expect(fromAxis).toBeGreaterThan(3 - 0.3 - 0.12);
      expect(fromAxis).toBeLessThan(3 + 0.3 + 0.12);
    }
    // asked for fewer sides than it would get, it has those
    expect(corners(createTubeGeometry({ radius: 0.2, points: STRAIGHT, segments: { along: 10, round: 6 } }))).toBe(
      2 * 7,
    );
  });

  it("draws round things with as many sides as their size needs: few for a wire, the most for a thick pipe", () => {
    expect(roundSegments(0.1)).toBe(8);
    expect(roundSegments(0.3)).toBeLessThanOrEqual(10);
    expect(roundSegments(1)).toBeGreaterThanOrEqual(14);
    expect(roundSegments(1)).toBeLessThan(20);
    expect(roundSegments(5)).toBe(32);
    expect(roundSegments(100)).toBe(32);
    // never further off the circle than 0.02 cm (unless already at the most sides)
    for (const radius of [0.2, 0.5, 1, 2, 3]) {
      expect(radius * (1 - Math.cos(Math.PI / roundSegments(radius)))).toBeLessThanOrEqual(0.02 + 1e-9);
    }
  });
});
