/**
 * Unit tests for the smooth, blended surfaces (the person's body).
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { meshSmooth, shapesBounds, smoothDistance, type SmoothShape } from "./smooth-mesh";

const SPHERE: SmoothShape = { type: "ellipsoid", centre: { x: 1, y: 2, z: 3 }, radii: { x: 5, y: 5, z: 5 } };

/**
 * Point `i` of a flat list of coordinates.
 *
 * @param list - x, y, z of each point in turn
 * @param i - which point
 * @returns the point
 */
function at(list: ArrayLike<number>, i: number): { x: number; y: number; z: number } {
  return { x: list[3 * i], y: list[3 * i + 1], z: list[3 * i + 2] };
}

describe("smooth mesh", () => {
  it("measures the distance to a sphere, a round cone, a rounded box and a ring", () => {
    expect(smoothDistance([SPHERE], 0, { x: 1, y: 2, z: 10 })).toBeCloseTo(2, 5);
    expect(smoothDistance([SPHERE], 0, { x: 1, y: 2, z: 3 })).toBeLessThan(0);
    const cone: SmoothShape = { type: "cone", from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 10, z: 0 }, r: 3, rTo: 1 };
    expect(smoothDistance([cone], 0, { x: 5, y: 0, z: 0 })).toBeCloseTo(2, 1);
    expect(smoothDistance([cone], 0, { x: 0, y: 13, z: 0 })).toBeCloseTo(2, 5);
    const box: SmoothShape = { type: "box", centre: { x: 0, y: 0, z: 0 }, half: { x: 4, y: 2, z: 3 }, round: 1 };
    expect(smoothDistance([box], 0, { x: 6, y: 0, z: 0 })).toBeCloseTo(2, 5);
    const ring: SmoothShape = { type: "ring", centre: { x: 0, y: 0, z: 0 }, major: 5, minor: 1 };
    expect(smoothDistance([ring], 0, { x: 5, y: 0, z: 0 })).toBeCloseTo(-1, 5);
    expect(smoothDistance([ring], 0, { x: 0, y: 0, z: 0 })).toBeCloseTo(4, 5);
  });

  it("blends shapes into each other: the join is filled, away from it nothing changes", () => {
    const a: SmoothShape = { type: "ellipsoid", centre: { x: -4, y: 0, z: 0 }, radii: { x: 3, y: 3, z: 3 } };
    const b: SmoothShape = { type: "ellipsoid", centre: { x: 4, y: 0, z: 0 }, radii: { x: 3, y: 3, z: 3 } };
    const waist = { x: 0, y: 1.5, z: 0 };
    expect(smoothDistance([a, b], 4, waist)).toBeLessThan(smoothDistance([a, b], 0, waist));
    const far = { x: -12, y: 0, z: 0 };
    expect(smoothDistance([a, b], 4, far)).toBeCloseTo(smoothDistance([a, b], 0, far), 5);
  });

  it("meshes a closed surface: on the shape, facing out, every edge shared by two triangles", () => {
    const cell = 0.5;
    const mesh = meshSmooth([SPHERE], 0, cell);
    const count = mesh.positions.length / 3;
    expect(count).toBeGreaterThan(100);
    for (let i = 0; i < count; i++) {
      const p = at(mesh.positions, i);
      const n = at(mesh.normals, i);
      const out = { x: p.x - 1, y: p.y - 2, z: p.z - 3 };
      const r = Math.hypot(out.x, out.y, out.z);
      expect(Math.abs(r - 5)).toBeLessThan(cell);
      expect(Math.hypot(n.x, n.y, n.z)).toBeCloseTo(1, 5);
      expect((n.x * out.x + n.y * out.y + n.z * out.z) / r).toBeGreaterThan(0.95);
    }
    const edges = new Map<string, number>();
    for (let t = 0; t < mesh.indices.length; t += 3) {
      const tri = [mesh.indices[t], mesh.indices[t + 1], mesh.indices[t + 2]];
      // the triangle faces out of the sphere
      const [p0, p1, p2] = tri.map((i) => at(mesh.positions, i));
      const u = { x: p1.x - p0.x, y: p1.y - p0.y, z: p1.z - p0.z };
      const v = { x: p2.x - p0.x, y: p2.y - p0.y, z: p2.z - p0.z };
      const face = { x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x };
      const mid = { x: (p0.x + p1.x + p2.x) / 3 - 1, y: (p0.y + p1.y + p2.y) / 3 - 2, z: (p0.z + p1.z + p2.z) / 3 - 3 };
      expect(face.x * mid.x + face.y * mid.y + face.z * mid.z).toBeGreaterThan(0);
      for (let e = 0; e < 3; e++) {
        const key = [tri[e], tri[(e + 1) % 3]].sort((x, y) => x - y).join("-");
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
    for (const uses of edges.values()) expect(uses).toBe(2);
  });

  it("keeps blended surfaces closed where their fillets bulge past the shapes' bounds", () => {
    // a box and a ball side by side, flush with the box's side: the fillet bulges out sideways
    const shapes: SmoothShape[] = [
      { type: "box", centre: { x: 0, y: 0, z: 0 }, half: { x: 17, y: 7, z: 11 }, round: 5 },
      { type: "cone", from: { x: -10, y: 1, z: 0 }, to: { x: -11, y: 1, z: -30 }, r: 7.6, rTo: 5.9 },
    ];
    for (const cell of [0.6, 0.7, 0.9]) {
      const mesh = meshSmooth(shapes, 5, cell);
      const edges = new Map<string, number>();
      for (let t = 0; t < mesh.indices.length; t += 3) {
        for (let e = 0; e < 3; e++) {
          const a = mesh.indices[t + e];
          const b = mesh.indices[t + ((e + 1) % 3)];
          const key = a < b ? `${a}-${b}` : `${b}-${a}`;
          edges.set(key, (edges.get(key) ?? 0) + 1);
        }
      }
      expect([...edges.values()].filter((uses) => uses !== 2)).toEqual([]);
    }
  });

  it("bounds the shapes", () => {
    const b = shapesBounds([
      SPHERE,
      { type: "cone", from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 20, z: 0 }, r: 2, rTo: 1 },
    ]);
    expect(b.min).toEqual({ x: -4, y: -3, z: -2 });
    expect(b.max).toEqual({ x: 6, y: 21, z: 8 });
  });
});
