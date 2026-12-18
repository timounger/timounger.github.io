/**
 * A solid standing on a flat underside (the card terminal's cradle): its
 * outline seen from above stands straight up, its top follows a line given in
 * the side view. So only its upright edges can be rounded (by the outline),
 * the underside stays flat and sharp.
 *
 * Kept free of three.js so it can be unit-tested.
 *
 * @module
 */

/** A point of the outline seen from above (centimeters). */
interface PlanPoint {
  /** Across, to the right. */
  x: number;
  /** Towards the viewer. */
  z: number;
}

/** A point of the top's line in the side view (centimeters). */
interface TopPoint {
  /** Towards the viewer. */
  z: number;
  /** Up. */
  y: number;
}

/** A corner of a triangle. */
interface Corner {
  /** Across, to the right. */
  x: number;
  /** Up. */
  y: number;
  /** Towards the viewer. */
  z: number;
}

/** Two places along z count as the same when they are this close (cm). */
const SAME = 1e-7;

/**
 * Height of the top's line at a place from back to front: between its points
 * straight, before the first and behind the last one level.
 *
 * @param top - the top's line, its points sorted from back to front
 * @param z - the place
 * @returns the height there
 */
function heightAt(top: readonly TopPoint[], z: number): number {
  const next = top.findIndex((p) => p.z >= z);
  let height = top[top.length - 1].y;
  if (next === 0) height = top[0].y;
  else if (next > 0) {
    const [a, b] = [top[next - 1], top[next]];
    const share = b.z - a.z > SAME ? (z - a.z) / (b.z - a.z) : 1;
    height = a.y + (b.y - a.y) * share;
  }
  return height;
}

/**
 * The outline with a point added wherever one of its edges crosses a place
 * the top's line bends at, so the walls and the top's strips share their
 * corners.
 *
 * @param outline - the outline seen from above
 * @param cuts - the places (z) the top's line bends at
 * @returns the outline with the added points, in the same order
 */
function withCuts(outline: readonly PlanPoint[], cuts: readonly number[]): PlanPoint[] {
  return outline.flatMap((a, i) => {
    const b = outline[(i + 1) % outline.length];
    const crossed = cuts
      .filter((z) => (z - a.z) * (z - b.z) < 0 && Math.abs(z - a.z) > SAME && Math.abs(z - b.z) > SAME)
      .map((z) => ({ x: a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z), z }))
      .sort((p, q) => Math.abs(p.z - a.z) - Math.abs(q.z - a.z));
    return [a, ...crossed];
  });
}

/**
 * Meshes a solid with a flat underside: its outline seen from above (convex,
 * e.g. a rectangle with rounded corners) standing straight up to a top that
 * follows a line in the side view.
 *
 * @param outline - the outline seen from above (convex)
 * @param top - the top's line in the side view: one height at each place from back to front
 * @param from - height of the flat underside
 * @returns the corners of its triangles, three numbers each (x, y, z), every triangle facing outwards
 */
export function meshRelief(outline: readonly PlanPoint[], top: readonly TopPoint[], from: number): Float32Array {
  const line = [...top].sort((a, b) => a.z - b.z);
  const zs = outline.map((p) => p.z);
  const [back, front] = [Math.min(...zs), Math.max(...zs)];
  const cuts = line.map((p) => p.z).filter((z) => z > back + SAME && z < front - SAME);
  const ring = withCuts(outline, cuts);
  const middle = {
    x: outline.reduce((sum, p) => sum + p.x, 0) / outline.length,
    z: outline.reduce((sum, p) => sum + p.z, 0) / outline.length,
  };
  const corners: number[] = [];
  // a triangle, turned so that it faces the given way
  const add = (a: Corner, b: Corner, c: Corner, facing: Corner): void => {
    const [u, v] = [
      { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z },
      { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z },
    ];
    const normal = { x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x };
    const ahead = normal.x * facing.x + normal.y * facing.y + normal.z * facing.z > 0;
    for (const p of ahead ? [a, b, c] : [a, c, b]) corners.push(p.x, p.y, p.z);
  };
  // a flat face with these corners (at least three), as a fan round its middle
  const fan = (points: readonly Corner[], facing: Corner): void => {
    const hub = {
      x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
      y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
      z: points.reduce((sum, p) => sum + p.z, 0) / points.length,
    };
    if (points.length > 2) points.forEach((p, i) => add(hub, p, points[(i + 1) % points.length], facing));
  };
  // the walls: each edge of the outline straight up from the underside to the top
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const facing = { x: (a.x + b.x) / 2 - middle.x, y: 0, z: (a.z + b.z) / 2 - middle.z };
    fan(
      [
        { x: a.x, y: from, z: a.z },
        { x: b.x, y: from, z: b.z },
        { x: b.x, y: heightAt(line, b.z), z: b.z },
        { x: a.x, y: heightAt(line, a.z), z: a.z },
      ],
      facing,
    );
  });
  // the top: one flat strip between each two places its line bends at
  const bends = [back, ...cuts, front];
  bends.slice(1).forEach((to, i) => {
    const strip = ring.filter((p) => p.z > bends[i] - SAME && p.z < to + SAME);
    fan(
      strip.map((p) => ({ x: p.x, y: heightAt(line, p.z), z: p.z })),
      { x: 0, y: 1, z: 0 },
    );
  });
  // the flat underside
  fan(
    ring.map((p) => ({ x: p.x, y: from, z: p.z })),
    { x: 0, y: -1, z: 0 },
  );
  return new Float32Array(corners);
}
