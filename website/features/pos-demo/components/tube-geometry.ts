/**
 * The tubes' shapes: a round tube along a smooth path through its points,
 * plain (a cable) or widening through its points' radii (an instrument's
 * tubes and bells), solid or hollow with a thin wall (an open bell seen into).
 *
 * @module
 */
import * as THREE from "three";
import { type Vec3 } from "../lib/box-model";

/** How a tube is drawn (see the box model's tube part). */
export interface TubeShape {
  /** Its radius (all along, unless `radii` are given). */
  radius: number;
  /** The points its path runs through. */
  points: readonly Vec3[];
  /** Its radius at each of the points, in between widening or narrowing evenly along the path. */
  radii?: readonly number[];
  /** Drawn hollow with this wall: an inner surface too, facing inwards. */
  wall?: number;
  /** Segments along its path and round it. */
  segments?: { along: number; round: number };
}

/**
 * Segments of a tube unless it asks for others: at least `along` along its
 * path, more for a long winding one (`alongPerPoint` for each point), `round`
 * round it.
 */
const TUBE_DETAIL = { along: 96, alongPerPoint: 4, round: 32 };

/** The corners of a triangle. */
const TRIANGLE = 3;

/**
 * The smooth path a tube runs along.
 *
 * @param points - the points it runs through
 * @returns the path
 */
export function tubePath(points: readonly Vec3[]): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, p.y, p.z)));
}

/**
 * Builds a tube's shape.
 *
 * @param tube - the tube
 * @returns its geometry
 */
export function createTubeGeometry(tube: TubeShape): THREE.BufferGeometry {
  const path = tubePath(tube.points);
  const along = tube.segments?.along ?? Math.max(TUBE_DETAIL.along, tube.points.length * TUBE_DETAIL.alongPerPoint);
  const round = tube.segments?.round ?? TUBE_DETAIL.round;
  const plain = new THREE.TubeGeometry(path, along, tube.radius, round, false);
  const { radii, wall } = tube;
  let geometry: THREE.BufferGeometry = plain;
  if (radii || wall) {
    const outer = radiusAlong(tube.points, radii ?? tube.points.map(() => tube.radius));
    // the inside from the plain tube too, before that is shaped
    const inside = wall ? plain.clone() : null;
    const outside = shaped(plain, path, outer);
    geometry =
      inside && wall ? joined(outside, inward(shaped(inside, path, (u) => Math.max(outer(u) - wall, 0)))) : outside;
  }
  return geometry;
}

/**
 * A tube's radius along its path, from its points' radii: each point's at its
 * share of the path's length (measured along the straight lines between them).
 *
 * @param points - the points
 * @param radii - the radius at each
 * @returns the radius at a share of the length (0 at the start, 1 at the end)
 */
function radiusAlong(points: readonly Vec3[], radii: readonly number[]): (u: number) => number {
  const lengths = points.map((p, k) =>
    k === 0 ? 0 : Math.hypot(p.x - points[k - 1].x, p.y - points[k - 1].y, p.z - points[k - 1].z),
  );
  const total = lengths.reduce((sum, l) => sum + l, 0);
  let walked = 0;
  const shares = lengths.map((l) => (walked += l) / total);
  return (u) => {
    const k = Math.max(
      1,
      shares.findIndex((s) => s >= u),
    );
    const t = (u - shares[k - 1]) / (shares[k] - shares[k - 1] || 1);
    return radii[k - 1] + (radii[k] - radii[k - 1]) * Math.min(Math.max(t, 0), 1);
  };
}

/**
 * Gives a plain tube's rings their radii along the path, its surface leaning
 * where it widens or narrows.
 *
 * @param tube - the plain tube (changed)
 * @param path - its path
 * @param radiusAt - the radius at a share of the path's length
 * @returns it
 */
function shaped(
  tube: THREE.TubeGeometry,
  path: THREE.CatmullRomCurve3,
  radiusAt: (u: number) => number,
): THREE.TubeGeometry {
  const { tubularSegments: along, radialSegments: round, radius } = tube.parameters;
  const position = tube.getAttribute("position");
  const normal = tube.getAttribute("normal");
  const step = path.getLength() / along;
  const centre = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i <= along; i++) {
    path.getPointAt(i / along, centre);
    path.getTangentAt(i / along, tangent);
    const r = radiusAt(i / along);
    // how fast it widens here: the surface leans back by as much
    const slope = (radiusAt(Math.min(i + 1, along) / along) - radiusAt(Math.max(i - 1, 0) / along)) / (2 * step);
    for (let j = 0; j <= round; j++) {
      const k = i * (round + 1) + j;
      v.fromBufferAttribute(position, k)
        .sub(centre)
        .multiplyScalar(r / radius)
        .add(centre);
      position.setXYZ(k, v.x, v.y, v.z);
      n.fromBufferAttribute(normal, k).addScaledVector(tangent, -slope).normalize();
      normal.setXYZ(k, n.x, n.y, n.z);
    }
  }
  return tube;
}

/**
 * Turns a surface to face the other way: its normals reversed, its triangles
 * wound the other way round.
 *
 * @param geometry - the surface (changed)
 * @returns it
 */
function inward(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const normal = geometry.getAttribute("normal");
  for (let k = 0; k < normal.count; k++) normal.setXYZ(k, -normal.getX(k), -normal.getY(k), -normal.getZ(k));
  const index = geometry.getIndex();
  if (index) {
    for (let k = 0; k < index.count; k += TRIANGLE) {
      const b = index.getX(k + 1);
      index.setX(k + 1, index.getX(k + 2));
      index.setX(k + 2, b);
    }
  }
  return geometry;
}

/**
 * Two indexed surfaces with the same attributes as one.
 *
 * @param first - the one
 * @param second - the other (its corners after the first's)
 * @returns both
 */
function joined(first: THREE.BufferGeometry, second: THREE.BufferGeometry): THREE.BufferGeometry {
  const both = new THREE.BufferGeometry();
  for (const name of Object.keys(first.attributes)) {
    const a = first.getAttribute(name);
    const b = second.getAttribute(name);
    const array = new Float32Array(a.array.length + b.array.length);
    array.set(a.array);
    array.set(b.array, a.array.length);
    both.setAttribute(name, new THREE.BufferAttribute(array, a.itemSize));
  }
  const offset = first.getAttribute("position").count;
  const indices = [...(first.getIndex()?.array ?? []), ...[...(second.getIndex()?.array ?? [])].map((i) => i + offset)];
  both.setIndex(indices);
  first.dispose();
  second.dispose();
  return both;
}
