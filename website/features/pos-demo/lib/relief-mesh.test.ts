/**
 * Tests for the solid with a flat underside and a top following a side line.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { meshRelief } from "./relief-mesh";

/** A triangle of the mesh. */
type Triangle = { x: number; y: number; z: number }[];

/**
 * The triangles of a mesh.
 *
 * @param mesh - three numbers per corner
 * @returns the triangles
 */
function triangles(mesh: Float32Array): Triangle[] {
  const list: Triangle[] = [];
  for (let i = 0; i < mesh.length; i += 9) {
    list.push([0, 3, 6].map((k) => ({ x: mesh[i + k], y: mesh[i + k + 1], z: mesh[i + k + 2] })));
  }
  return list;
}

/**
 * Volume enclosed by the triangles (positive when they all face outwards).
 *
 * @param list - the triangles
 * @returns the volume
 */
function volume(list: Triangle[]): number {
  return list.reduce(
    (sum, [a, b, c]) =>
      sum + (a.x * (b.y * c.z - b.z * c.y) - a.y * (b.x * c.z - b.z * c.x) + a.z * (b.x * c.y - b.y * c.x)) / 6,
    0,
  );
}

describe("meshRelief", () => {
  const square = [
    { x: -2, z: -3 },
    { x: 2, z: -3 },
    { x: 2, z: 3 },
    { x: -2, z: 3 },
  ];

  it("stands a box on its flat underside", () => {
    const list = triangles(
      meshRelief(
        square,
        [
          { z: -3, y: 5 },
          { z: 3, y: 5 },
        ],
        1,
      ),
    );
    expect(list).toHaveLength(24);
    expect(volume(list)).toBeCloseTo(4 * 6 * 4, 4);
    const ys = list.flat().map((p) => p.y);
    expect(Math.min(...ys)).toBe(1);
    expect(Math.max(...ys)).toBe(5);
  });

  it("lets the top follow its line, bending where the line bends, whichever way round the outline runs", () => {
    const top = [
      { z: 3, y: 2 },
      { z: 0, y: 2 },
      { z: -3, y: 5 },
    ];
    for (const outline of [square, [...square].reverse()]) {
      const list = triangles(meshRelief(outline, top, 0));
      // a box 2 high all along and a wedge on its back half
      expect(volume(list)).toBeCloseTo(4 * 6 * 2 + (4 * 3 * 3) / 2, 4);
      // closed: every edge is shared by two triangles, running the other way in the second
      const edges = new Map<string, number>();
      const key = (p: { x: number; y: number; z: number }): string => [p.x, p.y, p.z].map((n) => n.toFixed(4)).join();
      for (const t of list) {
        t.forEach((p, i) => {
          const [a, b] = [key(p), key(t[(i + 1) % 3])];
          edges.set(`${a}|${b}`, (edges.get(`${a}|${b}`) ?? 0) + 1);
        });
      }
      for (const [edge, count] of edges) {
        expect(count).toBe(1);
        expect(edges.get(edge.split("|").reverse().join("|"))).toBe(1);
      }
      // the underside flat: every corner at the bottom lies on it
      expect(Math.min(...list.flat().map((p) => p.y))).toBe(0);
    }
  });
});
