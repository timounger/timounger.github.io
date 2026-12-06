/**
 * Unit tests for the band's drawn instruments: their bells, valves, sizes,
 * looks and the ways their bells open, after real ones.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { drawnInstrument, type DrawnInstrument, type SeatedPoint } from "./band-instruments";
import { modelBounds, type BoxPart, type Vec3 } from "./box-model";

const MOUTH = { x: 0, up: 64, z: 9 };

/**
 * A seated point as a point (up as y), as it is for a player on the floor.
 *
 * @param q - the point
 * @returns it
 */
function flat(q: SeatedPoint): Vec3 {
  return { x: q.x, y: q.up, z: q.z };
}

/**
 * An instrument's parts.
 *
 * @param kind - which
 * @returns its parts
 */
function draw(kind: DrawnInstrument): BoxPart[] {
  return drawnInstrument(kind, "i", flat, MOUTH);
}

/**
 * An instrument's part by its name.
 *
 * @param kind - which instrument
 * @param part - the part's name after the instrument's
 * @returns the part
 */
function partOf(kind: DrawnInstrument, part: string): BoxPart {
  const found = draw(kind).find((p) => p.name === `i-${part}`);
  if (!found) throw new Error(`${kind} has no ${part}`);
  return found;
}

/**
 * An instrument's bell: its rim's radius, the way it opens, whether it is hollow.
 *
 * @param kind - which
 * @returns the bell
 */
function bell(kind: DrawnInstrument): { r: number; way: Vec3; hollow: boolean } {
  const part = partOf(kind, "bell");
  if (part.kind !== "tube" || !part.radii) throw new Error(`${kind}'s bell widens as a tube`);
  const [before, last] = part.points.slice(-2);
  const length = Math.hypot(last.x - before.x, last.y - before.y, last.z - before.z);
  return {
    r: part.radii[part.radii.length - 1],
    way: { x: (last.x - before.x) / length, y: (last.y - before.y) / length, z: (last.z - before.z) / length },
    hollow: (part.wall ?? 0) > 0,
  };
}

describe("the band's drawn instruments", () => {
  it.each([
    ["clarinet", 3, 3.6],
    ["saxophone", 5.5, 6.5],
    ["baritoneSax", 9, 11],
    ["flugelhorn", 7.5, 8.5],
    ["trombone", 10, 11.5],
    ["tenorHorn", 11.5, 13.5],
    ["tuba", 24, 26],
  ] as const)("opens the %s's bell as wide as a real one's, hollow", (kind, min, max) => {
    const { r, hollow } = bell(kind);
    expect(r).toBeGreaterThanOrEqual(min);
    expect(r).toBeLessThanOrEqual(max);
    expect(hollow).toBe(true);
  });

  it.each([
    ["flugelhorn", 3],
    ["trombone", 1],
    ["tenorHorn", 4],
    ["tuba", 4],
  ] as const)("gives the %s its rotary valves", (kind, count) => {
    const valves = draw(kind).filter((p) => /^i-valve-\d+$/.test(p.name) || p.name === "i-valve");
    expect(valves.length).toBe(count);
    expect(valves.every((p) => p.kind === "cylinder")).toBe(true);
  });

  it("turns the bells the ways real ones open", () => {
    // the tenor horn up and to the player's right (-x), the tuba straight up
    const tenor = bell("tenorHorn").way;
    expect(tenor.y).toBeGreaterThan(0.5);
    expect(tenor.x).toBeLessThan(0);
    expect(bell("tuba").way.y).toBeGreaterThan(0.99);
    // the flugelhorn and the trombone forward
    for (const kind of ["flugelhorn", "trombone"] as const) expect(bell(kind).way.z, kind).toBeGreaterThan(0.9);
    // the saxophones forward (a little up)
    for (const kind of ["saxophone", "baritoneSax"] as const) {
      const { way } = bell(kind);
      expect(way.z, kind).toBeGreaterThan(0.8);
      expect(Math.abs(way.x), kind).toBeLessThan(0.1);
    }
  });

  it("draws them as big as real ones", () => {
    const size = (kind: DrawnInstrument): Vec3 => {
      const { min, max } = modelBounds(draw(kind).filter((p) => p.kind !== "tube"));
      for (const tube of draw(kind)) {
        if (tube.kind !== "tube") continue;
        for (const [k, q] of tube.points.entries()) {
          // the ring round the tube there: as wide as its radius across the tube's way
          const [a, b] = [tube.points[Math.max(k - 1, 0)], tube.points[Math.min(k + 1, tube.points.length - 1)]];
          const way = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
          const length = Math.hypot(way.x, way.y, way.z);
          const r = tube.radii?.[k] ?? tube.radius;
          for (const axis of ["x", "y", "z"] as const) {
            const reach = r * Math.sqrt(Math.max(1 - (way[axis] / length) ** 2, 0));
            min[axis] = Math.min(min[axis], q[axis] - reach);
            max[axis] = Math.max(max[axis], q[axis] + reach);
          }
        }
      }
      return { x: max.x - min.x, y: max.y - min.y, z: max.z - min.z };
    };
    expect(size("tuba").y).toBeGreaterThan(90);
    expect(size("tuba").y).toBeLessThan(110);
    expect(size("tenorHorn").y).toBeGreaterThan(50);
    expect(size("tenorHorn").y).toBeLessThan(80);
    expect(size("flute").x).toBeGreaterThan(60);
    expect(size("flute").x).toBeLessThan(70);
    const clarinet = size("clarinet");
    expect(Math.hypot(clarinet.y, clarinet.z)).toBeGreaterThan(62);
    expect(Math.hypot(clarinet.y, clarinet.z)).toBeLessThan(72);
  });

  it("draws their tubes as thick as the trumpet's: thin before the bell, widening to it", () => {
    for (const [kind, part] of [
      ["flugelhorn", "mouth-pipe"],
      ["trombone", "slide"],
      ["tenorHorn", "mouth-pipe"],
    ] as const) {
      const tube = partOf(kind, part);
      if (tube.kind !== "tube") throw new Error(`${kind}'s ${part} is a tube`);
      expect(tube.radius, kind).toBeGreaterThan(0.5);
      expect(tube.radius, kind).toBeLessThan(0.9);
    }
    const body = partOf("tuba", "bow");
    if (body.kind !== "tube" || !body.radii) throw new Error("the tuba's bow widens");
    expect(body.radii[body.radii.length - 1]).toBeGreaterThan(body.radii[0]);
  });

  it("gives them their looks: a silver flute, a black clarinet with silver keys, a gold saxophone", () => {
    expect(draw("flute").every((p) => p.material === "chrome")).toBe(true);
    const clarinet = draw("clarinet");
    expect(partOf("clarinet", "body").material).toBe("black");
    expect(clarinet.filter((p) => p.name.startsWith("i-key-")).length).toBeGreaterThanOrEqual(10);
    expect(clarinet.filter((p) => p.name.startsWith("i-key-")).every((p) => p.material === "chrome")).toBe(true);
    expect(partOf("saxophone", "body").material).toBe("brass");
    expect(partOf("saxophone", "mouthpiece").material).toBe("black");
    expect(partOf("saxophone", "key-1").material).toBe("sumupWhite");
    expect(draw("flute").filter((p) => p.name.startsWith("i-key-")).length).toBeGreaterThanOrEqual(10);
  });

  it("starts each at the mouth", () => {
    for (const kind of ["clarinet", "saxophone", "flugelhorn", "trombone", "tenorHorn", "tuba"] as const) {
      const piece = partOf(kind, "mouthpiece");
      if (piece.kind !== "tube") throw new Error(`${kind}'s mouthpiece is a tube`);
      expect(piece.points[0], kind).toEqual(flat(MOUTH));
    }
  });
});
