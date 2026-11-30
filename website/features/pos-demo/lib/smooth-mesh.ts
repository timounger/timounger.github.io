/**
 * Smooth surfaces blended from simple shapes (the person's body in the
 * festival tent): each shape gives the distance of a point to its surface,
 * the shapes are blended into each other with a rounded fillet, and the
 * surface where the distance is zero is meshed on a grid (surface nets).
 * The normals come from the distance's slope, so the surface looks smooth.
 *
 * Kept free of three.js so it can be unit-tested.
 *
 * @module
 */

/** A point or direction (centimeters). */
interface Point {
  /** Across, to the right. */
  x: number;
  /** Up. */
  y: number;
  /** Towards the viewer. */
  z: number;
}

/** An axis-aligned box: its smallest and largest corner. */
interface Box {
  /** Smallest corner. */
  min: Point;
  /** Largest corner. */
  max: Point;
}

/** A simple shape a smooth surface is blended from. */
export type SmoothShape =
  /** A round cone: from one ball (`r`) to another (`rTo`, `r` when missing), a limb. */
  | { type: "cone"; from: Point; to: Point; r: number; rTo?: number }
  /** An ellipsoid with its axes along x, y and z. */
  | { type: "ellipsoid"; centre: Point; radii: Point }
  /** A box (`half` its half sizes) with its edges rounded by `round`. */
  | { type: "box"; centre: Point; half: Point; round: number }
  /** A ring lying flat round an upright axis (`major` its radius, `minor` its thickness). */
  | { type: "ring"; centre: Point; major: number; minor: number };

/** A meshed surface: x, y, z of each corner and its normal, three corners per triangle. */
export interface SmoothMesh {
  /** Corner positions. */
  positions: Float32Array;
  /** Corner normals, of length 1. */
  normals: Float32Array;
  /** Corners of each triangle, wound counter-clockwise seen from outside. */
  indices: Uint32Array;
}

/**
 * Length of a vector.
 *
 * @param x - its x
 * @param y - its y
 * @param z - its z
 * @returns its length
 */
function length(x: number, y: number, z: number): number {
  return Math.hypot(x, y, z);
}

/**
 * Distance from a point to a round cone (negative inside).
 *
 * @param p - the point
 * @param a - the middle of one end
 * @param b - the middle of the other end
 * @param r1 - the radius at `a`
 * @param r2 - the radius at `b`
 * @returns the distance
 */
function coneDistance(p: Point, a: Point, b: Point, r1: number, r2: number): number {
  const ba = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const pa = { x: p.x - a.x, y: p.y - a.y, z: p.z - a.z };
  const l2 = ba.x * ba.x + ba.y * ba.y + ba.z * ba.z;
  if (l2 === 0) return length(pa.x, pa.y, pa.z) - Math.max(r1, r2);
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const y = pa.x * ba.x + pa.y * ba.y + pa.z * ba.z;
  const z = y - l2;
  const xv = { x: pa.x * l2 - ba.x * y, y: pa.y * l2 - ba.y * y, z: pa.z * l2 - ba.z * y };
  const x2 = xv.x * xv.x + xv.y * xv.y + xv.z * xv.z;
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

/**
 * Distance from a point to a shape (negative inside; close to the surface
 * exact, further away a good estimate for the ellipsoid).
 *
 * @param shape - the shape
 * @param p - the point
 * @returns the distance
 */
function shapeDistance(shape: SmoothShape, p: Point): number {
  switch (shape.type) {
    case "cone":
      return coneDistance(p, shape.from, shape.to, shape.r, shape.rTo ?? shape.r);
    case "ellipsoid": {
      const { centre: c, radii: r } = shape;
      const q = { x: p.x - c.x, y: p.y - c.y, z: p.z - c.z };
      const k0 = length(q.x / r.x, q.y / r.y, q.z / r.z);
      const k1 = length(q.x / (r.x * r.x), q.y / (r.y * r.y), q.z / (r.z * r.z));
      return k1 === 0 ? -Math.min(r.x, r.y, r.z) : (k0 * (k0 - 1)) / k1;
    }
    case "box": {
      const { centre: c, half: h, round } = shape;
      const q = {
        x: Math.abs(p.x - c.x) - h.x + round,
        y: Math.abs(p.y - c.y) - h.y + round,
        z: Math.abs(p.z - c.z) - h.z + round,
      };
      const outside = length(Math.max(q.x, 0), Math.max(q.y, 0), Math.max(q.z, 0));
      return outside + Math.min(Math.max(q.x, q.y, q.z), 0) - round;
    }
    case "ring": {
      const { centre: c, major, minor } = shape;
      const across = Math.hypot(p.x - c.x, p.z - c.z) - major;
      return Math.hypot(across, p.y - c.y) - minor;
    }
  }
}

/** How deep the fillet of the smooth blend is, as a share of its width (a polynomial smooth minimum). */
const FILLET = 0.25;

/**
 * Distance from a point to the shapes blended into each other: where two
 * come within `blend` of each other, the join is filled with a round fillet.
 *
 * @param shapes - the shapes
 * @param blend - how wide the fillets are (0: a plain union)
 * @param p - the point
 * @returns the distance (negative inside)
 */
export function smoothDistance(shapes: readonly SmoothShape[], blend: number, p: Point): number {
  let d = Infinity;
  for (const shape of shapes) d = blended(d, shapeDistance(shape, p), blend);
  return d;
}

/**
 * Blends one more shape's distance into the distance so far.
 *
 * @param d - the distance so far (Infinity before the first shape)
 * @param s - the shape's distance
 * @param blend - how wide the fillets are (0: a plain union)
 * @returns the blended distance
 */
function blended(d: number, s: number, blend: number): number {
  if (blend <= 0 || !Number.isFinite(d)) return Math.min(d, s);
  const h = Math.max(blend - Math.abs(d - s), 0) / blend;
  return Math.min(d, s) - h * h * blend * FILLET;
}

/**
 * Distance from a point to a box (0 inside it): no shape inside the box is
 * nearer than that.
 *
 * @param b - the box
 * @param p - the point
 * @returns the distance
 */
function boxGap(b: Box, p: Point): number {
  return length(
    Math.max(b.min.x - p.x, 0, p.x - b.max.x),
    Math.max(b.min.y - p.y, 0, p.y - b.max.y),
    Math.max(b.min.z - p.z, 0, p.z - b.max.z),
  );
}

/**
 * Like {@link smoothDistance}, but faster for many points: shapes too far
 * away to change the result (judged by their bounding boxes) are skipped.
 * Far from all shapes it only gives a positive estimate, which is all the
 * meshing needs there.
 *
 * @param shapes - the shapes
 * @param blend - how wide the fillets are
 * @returns the distance function
 */
function fastDistance(shapes: readonly SmoothShape[], blend: number): (p: Point) => number {
  const boxes = shapes.map(shapeBounds);
  return (p) => {
    let d = Infinity;
    let nearest = Infinity;
    shapes.forEach((shape, i) => {
      const gap = boxGap(boxes[i], p);
      nearest = Math.min(nearest, gap);
      if (gap >= d + blend) return;
      d = blended(d, shapeDistance(shape, p), blend);
    });
    return Number.isFinite(d) ? d : nearest;
  };
}

/**
 * The smallest box round a shape.
 *
 * @param shape - the shape
 * @returns its corners
 */
function shapeBounds(shape: SmoothShape): Box {
  switch (shape.type) {
    case "cone": {
      const { from: a, to: b, r } = shape;
      const r2 = shape.rTo ?? r;
      return {
        min: { x: Math.min(a.x - r, b.x - r2), y: Math.min(a.y - r, b.y - r2), z: Math.min(a.z - r, b.z - r2) },
        max: { x: Math.max(a.x + r, b.x + r2), y: Math.max(a.y + r, b.y + r2), z: Math.max(a.z + r, b.z + r2) },
      };
    }
    case "ellipsoid":
      return grow(shape.centre, shape.radii);
    case "box":
      return grow(shape.centre, shape.half);
    case "ring":
      return grow(shape.centre, { x: shape.major + shape.minor, y: shape.minor, z: shape.major + shape.minor });
  }
}

/**
 * A box round a middle.
 *
 * @param c - its middle
 * @param half - its half sizes
 * @returns its corners
 */
function grow(c: Point, half: Point): Box {
  return {
    min: { x: c.x - half.x, y: c.y - half.y, z: c.z - half.z },
    max: { x: c.x + half.x, y: c.y + half.y, z: c.z + half.z },
  };
}

/**
 * The smallest box round all shapes (their fillets stay inside it).
 *
 * @param shapes - the shapes
 * @returns its corners
 */
export function shapesBounds(shapes: readonly SmoothShape[]): Box {
  const all = shapes.map(shapeBounds);
  return {
    min: {
      x: Math.min(...all.map((b) => b.min.x)),
      y: Math.min(...all.map((b) => b.min.y)),
      z: Math.min(...all.map((b) => b.min.z)),
    },
    max: {
      x: Math.max(...all.map((b) => b.max.x)),
      y: Math.max(...all.map((b) => b.max.y)),
      z: Math.max(...all.map((b) => b.max.z)),
    },
  };
}

/** Numbers per point in a flat list: x, y and z. */
export const POINT_SIZE = 3;
/** Corners of a cube. */
const CUBE_CORNERS = 8;
/** The corners of a grid cell, as offsets along x, y and z (the bits of their number). */
const CORNERS = Array.from({ length: CUBE_CORNERS }, (_, i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]);
/** The 12 edges of a grid cell: the pairs of its corners that differ along one axis only. */
const EDGES = CORNERS.flatMap((_, a) => Array.from({ length: CUBE_CORNERS }, (_unused, b) => [a, b])).filter(
  ([a, b]) => a < b && Number.isInteger(Math.log2(a ^ b)),
);
/** Empty cells left round the shapes, so the surface never touches the grid's edge. */
const PADDING = 2;
/** Step for the distance's slope, as a share of the cell size. */
const SLOPE_STEP = 0.1;

/** Grid cells per side of the blocks the field is first sampled in. */
const BLOCK = 4;

/**
 * The distance at every grid point. Sampled block by block: a block whose
 * middle is further from the surface than its own size cannot hold any of
 * it, so its points only get that distance (with the right sign); only the
 * blocks near the surface are sampled point by point.
 *
 * @param distance - the distance function
 * @param origin - the grid's first point
 * @param n - the number of points along x, y and z
 * @param cell - the distance between points
 * @returns the distances, x fastest, then y, then z
 */
function sampleField(distance: (p: Point) => number, origin: Point, n: Point, cell: number): Float32Array {
  const field = new Float32Array(n.x * n.y * n.z);
  // which points are sampled themselves, and which only got their block's distance
  const exact = new Uint8Array(field.length);
  const estimated = new Uint8Array(field.length);
  const index = (i: number, j: number, k: number): number => i + n.x * (j + n.y * k);
  // the farthest a block's point (or a cube just outside it) lies from its middle
  const reach = (BLOCK / 2 + 1) * cell * Math.sqrt(POINT_SIZE);
  for (let bk = 0; bk < n.z; bk += BLOCK) {
    for (let bj = 0; bj < n.y; bj += BLOCK) {
      for (let bi = 0; bi < n.x; bi += BLOCK) {
        const half = (BLOCK / 2) * cell;
        const middle = distance({
          x: origin.x + bi * cell + half,
          y: origin.y + bj * cell + half,
          z: origin.z + bk * cell + half,
        });
        const far = Math.abs(middle) > reach;
        for (let k = bk; k <= Math.min(bk + BLOCK, n.z - 1); k++) {
          for (let j = bj; j <= Math.min(bj + BLOCK, n.y - 1); j++) {
            for (let i = bi; i <= Math.min(bi + BLOCK, n.x - 1); i++) {
              const at = index(i, j, k);
              if (exact[at]) continue;
              if (far) {
                if (estimated[at]) continue;
                field[at] = middle;
                estimated[at] = 1;
              } else {
                field[at] = distance({ x: origin.x + i * cell, y: origin.y + j * cell, z: origin.z + k * cell });
                exact[at] = 1;
              }
            }
          }
        }
      }
    }
  }
  return field;
}

/**
 * Meshes the surface of the blended shapes on a grid of cubes `cell` wide
 * (surface nets): a corner in each cube the surface passes through, at the
 * mean of where it crosses the cube's edges, and a quad of the four cubes
 * round each grid edge it crosses.
 *
 * @param shapes - the shapes
 * @param blend - how wide the fillets between them are
 * @param cell - the grid's cube size: smaller is finer and slower
 * @returns the mesh
 */
export function meshSmooth(shapes: readonly SmoothShape[], blend: number, cell: number): SmoothMesh {
  const bounds = shapesBounds(shapes);
  // the fillets bulge up to a quarter of their width past the shapes, and the surface must
  // stay off the grid's edge, or it is cut open there
  const margin = Math.ceil((blend * FILLET) / cell) + PADDING;
  const origin = {
    x: bounds.min.x - margin * cell,
    y: bounds.min.y - margin * cell,
    z: bounds.min.z - margin * cell,
  };
  const n = {
    x: Math.ceil((bounds.max.x - bounds.min.x) / cell) + 2 * margin + 1,
    y: Math.ceil((bounds.max.y - bounds.min.y) / cell) + 2 * margin + 1,
    z: Math.ceil((bounds.max.z - bounds.min.z) / cell) + 2 * margin + 1,
  };
  const index = (i: number, j: number, k: number): number => i + n.x * (j + n.y * k);
  const distance = fastDistance(shapes, blend);

  const field = sampleField(distance, origin, n, cell);

  // a corner in each cube the surface passes through
  const positions: number[] = [];
  const corner = new Int32Array(n.x * n.y * n.z).fill(-1);
  // where each corner of a cube lies in the field, from its first corner
  const offsets = CORNERS.map(([a, b, c]) => index(a, b, c));
  const values = new Float64Array(CUBE_CORNERS);
  for (let k = 0; k < n.z - 1; k++) {
    for (let j = 0; j < n.y - 1; j++) {
      for (let i = 0; i < n.x - 1; i++) {
        const first = index(i, j, k);
        let inside = 0;
        for (let c = 0; c < CUBE_CORNERS; c++) {
          values[c] = field[first + offsets[c]];
          if (values[c] < 0) inside++;
        }
        // the surface passes through the cube only if some corners are inside and some not
        if (inside === 0 || inside === CUBE_CORNERS) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let crossings = 0;
        for (const [e0, e1] of EDGES) {
          const v0 = values[e0];
          const v1 = values[e1];
          if (v0 < 0 === v1 < 0) continue;
          const t = v0 / (v0 - v1);
          const c0 = CORNERS[e0];
          const c1 = CORNERS[e1];
          sx += c0[0] + (c1[0] - c0[0]) * t;
          sy += c0[1] + (c1[1] - c0[1]) * t;
          sz += c0[2] + (c1[2] - c0[2]) * t;
          crossings++;
        }
        corner[first] = positions.length / POINT_SIZE;
        positions.push(
          origin.x + (i + sx / crossings) * cell,
          origin.y + (j + sy / crossings) * cell,
          origin.z + (k + sz / crossings) * cell,
        );
      }
    }
  }

  // normals from the distance's slope
  const h = cell * SLOPE_STEP;
  const normals = new Float32Array(positions.length);
  for (let v = 0; v < positions.length; v += POINT_SIZE) {
    const p = { x: positions[v], y: positions[v + 1], z: positions[v + 2] };
    const g = {
      x: distance({ ...p, x: p.x + h }) - distance({ ...p, x: p.x - h }),
      y: distance({ ...p, y: p.y + h }) - distance({ ...p, y: p.y - h }),
      z: distance({ ...p, z: p.z + h }) - distance({ ...p, z: p.z - h }),
    };
    const l = length(g.x, g.y, g.z) || 1;
    normals[v] = g.x / l;
    normals[v + 1] = g.y / l;
    normals[v + 2] = g.z / l;
  }

  // a quad of the four cubes round each grid edge the surface crosses, wound to face out
  const indices: number[] = [];
  const triangle = (a: number, b: number, c: number): void => {
    const p = (i: number): Point => ({
      x: positions[POINT_SIZE * i],
      y: positions[POINT_SIZE * i + 1],
      z: positions[POINT_SIZE * i + 2],
    });
    const [pa, pb, pc] = [p(a), p(b), p(c)];
    const u = { x: pb.x - pa.x, y: pb.y - pa.y, z: pb.z - pa.z };
    const w = { x: pc.x - pa.x, y: pc.y - pa.y, z: pc.z - pa.z };
    const face = { x: u.y * w.z - u.z * w.y, y: u.z * w.x - u.x * w.z, z: u.x * w.y - u.y * w.x };
    const out = {
      x: normals[POINT_SIZE * a] + normals[POINT_SIZE * b] + normals[POINT_SIZE * c],
      y: normals[POINT_SIZE * a + 1] + normals[POINT_SIZE * b + 1] + normals[POINT_SIZE * c + 1],
      z: normals[POINT_SIZE * a + 2] + normals[POINT_SIZE * b + 2] + normals[POINT_SIZE * c + 2],
    };
    if (face.x * out.x + face.y * out.y + face.z * out.z >= 0) indices.push(a, b, c);
    else indices.push(a, c, b);
  };
  // for each axis: the step along it, and the two others' steps to the neighboring cubes
  const axes = [
    { along: [1, 0, 0], side: [0, 1, 0], up: [0, 0, 1] },
    { along: [0, 1, 0], side: [1, 0, 0], up: [0, 0, 1] },
    { along: [0, 0, 1], side: [1, 0, 0], up: [0, 1, 0] },
  ];
  for (let k = 1; k < n.z - 1; k++) {
    for (let j = 1; j < n.y - 1; j++) {
      for (let i = 1; i < n.x - 1; i++) {
        const here = field[index(i, j, k)];
        for (const { along, side, up } of axes) {
          const next = field[index(i + along[0], j + along[1], k + along[2])];
          if (here < 0 === next < 0) continue;
          const cube = (s: number, u: number): number =>
            corner[index(i - s * side[0] - u * up[0], j - s * side[1] - u * up[1], k - s * side[2] - u * up[2])];
          const [c00, c10, c11, c01] = [cube(0, 0), cube(1, 0), cube(1, 1), cube(0, 1)];
          if (c00 < 0 || c10 < 0 || c11 < 0 || c01 < 0) continue;
          triangle(c00, c10, c11);
          triangle(c00, c11, c01);
        }
      }
    }
  }
  return { positions: new Float32Array(positions), normals, indices: new Uint32Array(indices) };
}
