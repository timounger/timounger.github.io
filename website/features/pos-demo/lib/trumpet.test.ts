/**
 * Unit tests for the band's trumpet drawn from simple shapes: as long and as
 * wide as a real one, its mouthpiece, valves, slides and bell where a real
 * one has them, held as its players hold it.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { type SeatedPoint } from "./band-instruments";
import { partBounds, type BoxPart, type Vec3 } from "./box-model";
import { drawnTrumpet, TRUMPET } from "./trumpet";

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

const PARTS = drawnTrumpet("t", flat, MOUTH);

/** The way the trumpet points from the mouth (of length 1). */
const WAY = (() => {
  const d = { x: TRUMPET.toward.x - MOUTH.x, y: TRUMPET.toward.up - MOUTH.up, z: TRUMPET.toward.z - MOUTH.z };
  const l = Math.hypot(d.x, d.y, d.z);
  return { x: d.x / l, y: d.y / l, z: d.z / l };
})();

/**
 * How far a point lies along the trumpet's way from the mouth.
 *
 * @param p - the point
 * @returns the distance along
 */
function alongWay(p: Vec3): number {
  return (p.x - MOUTH.x) * WAY.x + (p.y - MOUTH.up) * WAY.y + (p.z - MOUTH.z) * WAY.z;
}

/**
 * The trumpet's parts whose names start so.
 *
 * @param start - the start after the trumpet's name
 * @returns the parts
 */
function parts(start: string): BoxPart[] {
  return PARTS.filter((p) => p.name.startsWith(`t-${start}`));
}

/**
 * The trumpet's part of that name.
 *
 * @param name - its name after the trumpet's
 * @returns the part
 */
function part(name: string): BoxPart {
  const found = PARTS.find((p) => p.name === `t-${name}`);
  if (!found) throw new Error(`the trumpet has no ${name}`);
  return found;
}

/**
 * A part's points (a tube's, in the scene).
 *
 * @param part - the part
 * @returns its points
 */
function pointsOf(part: BoxPart): Vec3[] {
  if (part.kind !== "tube") throw new Error(`${part.name} is a tube`);
  return part.points.map((p) => ({ x: p.x + part.position.x, y: p.y + part.position.y, z: p.z + part.position.z }));
}

describe("the drawn trumpet", () => {
  it("is as long as a real one: from the mouthpiece's tip at the mouth to the bell's rim, pointing as held", () => {
    const along = PARTS.flatMap(pointsOf).map(alongWay);
    expect(Math.min(...along)).toBeGreaterThan(-0.2);
    expect(Math.max(...along)).toBeGreaterThan(48);
    expect(Math.max(...along)).toBeLessThan(49);
    // forward, nearly level
    expect(WAY.z).toBeGreaterThan(0.99);
    // all tubes, so it can be turned as it is held
    expect(PARTS.every((p) => p.kind === "tube")).toBe(true);
  });

  it("has a silver mouthpiece, 7 cm long, its cup 2.8 cm wide, then a brass mouth pipe", () => {
    const mouthpiece = part("mouthpiece");
    expect(mouthpiece.material).toBe("chrome");
    if (mouthpiece.kind !== "tube" || !mouthpiece.radii) throw new Error("the mouthpiece is turned");
    expect(Math.max(...mouthpiece.radii)).toBeCloseTo(1.4, 1);
    const along = pointsOf(mouthpiece).map(alongWay);
    expect(Math.max(...along) - Math.min(...along)).toBeCloseTo(7.1, 0);
    const pipe = part("mouth-pipe");
    expect(pipe.material).toBe("brass");
    expect(Math.min(...pointsOf(pipe).map(alongWay))).toBeCloseTo(Math.max(...along), 0);
  });

  it("has three valves upright side by side about halfway, each with its stem and finger button on top", () => {
    const casings = parts("valve-").filter((p) => /^t-valve-\d$/.test(p.name));
    expect(casings.length).toBe(3);
    const middles = casings.map((c) => {
      // along its axis (its bounds also reach its radius out at the ends)
      const ys = pointsOf(c).map((p) => p.y);
      const b = partBounds(c);
      return {
        x: (b.min.x + b.max.x) / 2,
        z: (b.min.z + b.max.z) / 2,
        h: Math.max(...ys) - Math.min(...ys),
        top: Math.max(...ys),
      };
    });
    for (const [k, m] of middles.entries()) {
      // about 11.5 cm high, 2 cm apart, from 19 to 24 cm along it
      expect(m.h).toBeGreaterThan(11);
      expect(m.h).toBeLessThan(12.5);
      if (k > 0) expect(m.z - middles[k - 1].z).toBeCloseTo(1.97, 1);
      const button = part(`valve-${k + 1}-button`);
      const stem = pointsOf(part(`valve-${k + 1}-stem`)).map((p) => p.y);
      expect(Math.min(...stem)).toBeGreaterThan(m.top - 0.3);
      expect(Math.min(...pointsOf(button).map((p) => p.y))).toBeGreaterThan(Math.max(...stem) - 0.1);
      if (button.kind !== "tube" || !button.radii) throw new Error("the button is turned");
      expect(2 * Math.max(...button.radii)).toBeCloseTo(1.4, 1);
      expect(part(`valve-${k + 1}-top`).material).toBe("sumupWhite");
    }
    expect(alongWay({ x: 0, y: MOUTH.up, z: middles[0].z })).toBeGreaterThan(19);
    expect(alongWay({ x: 0, y: MOUTH.up, z: middles[2].z })).toBeLessThan(24);
    // to the player's left of the mouth pipe, the bell further left
    expect(middles.every((m) => m.x > 1.5 && m.x < 2.5)).toBe(true);
  });

  it("opens its bell 11.6 cm wide at the far end, hollow, beside the mouth pipe, its bow back near the mouth", () => {
    const bell = part("bell");
    if (bell.kind !== "tube" || !bell.radii) throw new Error("the bell widens");
    expect(bell.radii[bell.radii.length - 1]).toBeCloseTo(5.8, 1);
    expect(bell.wall ?? 0).toBeGreaterThan(0);
    const points = pointsOf(bell);
    const rim = points[points.length - 1];
    expect(rim.x).toBeCloseTo(4.17, 1);
    // narrow along most of its length, flaring only at the end
    const halfway = bell.radii[Math.floor(bell.radii.length / 2)];
    expect(halfway).toBeLessThan(1.5);
    // the bow from the first valve back towards the mouth and round into the bell
    const bow = part("bell-bow");
    expect(Math.min(...pointsOf(bow).map(alongWay))).toBeLessThan(6.5);
  });

  it("has its slides: the main one at the far end, the first and third valves', with black rings and water keys", () => {
    for (const name of ["main-slide", "slide-1", "slide-3", "hook", "ring", "brace"]) {
      expect(parts(name).length, name).toBeGreaterThan(0);
    }
    // the main slide's bow beyond the valves, towards the bell
    expect(Math.max(...parts("main-slide").flatMap(pointsOf).map(alongWay))).toBeGreaterThan(39);
    // the first valve's slide towards the mouth, the third's towards the bell
    expect(Math.min(...parts("slide-1").flatMap(pointsOf).map(alongWay))).toBeLessThan(13);
    expect(Math.max(...parts("slide-3").flatMap(pointsOf).map(alongWay))).toBeGreaterThan(35.5);
    const black = PARTS.filter((p) => p.material === "black");
    expect(black.filter((p) => p.name.includes("-band-")).length).toBe(4);
    expect(black.filter((p) => p.name.includes("-cork")).length).toBe(2);
    expect(parts("water-key-").filter((p) => p.material === "brass").length).toBe(2);
  });

  it("draws its tubes as thick as a real one's: thinner than 1 cm round", () => {
    for (const p of PARTS) {
      if (p.kind !== "tube" || p.name === "t-bell" || p.name === "t-mouthpiece") continue;
      expect(p.radius, p.name).toBeLessThan(0.95);
    }
    // its height from the valves' bottoms to the top of the bell's rim (tilted a little as held)
    const ys = PARTS.flatMap(pointsOf).map((p) => p.y);
    const rim = part("bell");
    if (rim.kind !== "tube" || !rim.radii) throw new Error("the bell widens");
    const top = pointsOf(rim)[rim.points.length - 1].y + rim.radii[rim.radii.length - 1];
    expect(top - Math.min(...ys)).toBeGreaterThan(14);
    expect(top - Math.min(...ys)).toBeLessThan(16);
  });
});
