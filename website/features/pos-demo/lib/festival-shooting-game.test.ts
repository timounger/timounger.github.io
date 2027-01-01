/**
 * Unit tests for the game at the shooting booth.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Vec3 } from "./box-model";
import { SHOOTING_ROOM, shootingBooth } from "./festival-shooting-booth";
import {
  atBooth,
  beginRound,
  CURTAIN,
  overSince,
  prizeFor,
  ROUND,
  secondsLeft,
  shoot,
  TARGET_ROWS,
  targetsAt,
  type ShootingRound,
} from "./festival-shooting-game";
import { festivalWalkWorld, WALKER } from "./festival-walk";

const { front, z, ground } = SHOOTING_ROOM;

/** The eyes of someone standing before the counter. */
const EYE: Vec3 = { x: front - 90, y: ground + WALKER.eye, z };

/**
 * The way from one point to another, 1 long.
 *
 * @param a - from here
 * @param b - to there
 * @returns the way
 */
const towards = (a: Vec3, b: Vec3): Vec3 => {
  const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  return { x: (b.x - a.x) / l, y: (b.y - a.y) / l, z: (b.z - a.z) / l };
};

/**
 * Shoots at the middle of a standing target.
 *
 * @param round - the round before
 * @param now - the time
 * @param kind - what to shoot at
 * @returns what the shot did
 */
const shootOne = (round: ShootingRound, now: number, kind: string): ReturnType<typeof shoot> => {
  const target = targetsAt(round, now).find((t) => t.row.kind === kind && t.hit === null);
  if (!target) throw new Error(`no ${kind} stands`);
  return shoot(round, EYE, towards(EYE, target.at), now);
};

describe("the shooting booth's game", () => {
  it("can be played from before the counter, looking at the booth", () => {
    const into = { x: 1, y: 0, z: 0 };
    expect(atBooth(EYE, into)).toBe(true);
    expect(atBooth(EYE, { x: -1, y: 0, z: 0 })).toBe(false);
    expect(atBooth({ ...EYE, x: front - 400 }, into)).toBe(false);
    expect(atBooth({ ...EYE, z: z + 600 }, into)).toBe(false);
  });

  it("lets people on foot walk up to the counter", () => {
    const from = { x: front - 240, y: ground, z };
    const there = festivalWalkWorld().move(from, { x: 130, z: 0 });
    expect(there.x - from.x).toBeGreaterThan(100);
    expect(atBooth({ ...there, y: ground + WALKER.eye }, { x: 1, y: 0, z: 0 })).toBe(true);
  });

  it("runs all targets within the booth's opening, in the room between the counter and the prizes", () => {
    const parts = shootingBooth();
    const bounds = (start: string): ReturnType<typeof modelBounds> =>
      modelBounds(parts.filter((p) => p.name.startsWith(`outside-fair-saloon-${start}`)));
    const [counter, above] = [bounds("counter"), bounds("body-above")];
    for (const now of [0, 7, 19.5, 44]) {
      for (const { at, row } of targetsAt(beginRound(0), now)) {
        expect(at.y - row.r).toBeGreaterThan(counter.max.y);
        expect(at.y + row.r).toBeLessThan(above.min.y);
        expect(Math.abs(at.z - z)).toBeLessThanOrEqual(CURTAIN.half);
      }
    }
    // (the curtain hangs free before the baskets, the cans and the piles at both ends)
    const inside = parts.filter((p) => /-(basket|cans?|toy|pile)-/.test(p.name)).map(partBounds);
    for (const b of inside) {
      expect(b.min.x > front + CURTAIN.x || b.min.z > z + CURTAIN.half || b.max.z < z - CURTAIN.half).toBe(true);
    }
  });

  it("gives more points for the harder targets, and lays down what is hit until it stands up again", () => {
    for (const { kind, points } of TARGET_ROWS) {
      const { round, fired, hit } = shootOne(beginRound(0), 1, kind);
      expect(fired).toBe(true);
      expect(hit?.row.kind).toBe(kind);
      expect(round.points).toBe(points);
      const lies = (now: number): boolean => targetsAt(round, now)[hit?.id ?? 0].hit !== null;
      expect(lies(1.1)).toBe(true);
      expect(lies(1 + ROUND.down + 0.1)).toBe(false);
    }
    expect(TARGET_ROWS.map((r) => r.points)).toEqual([...TARGET_ROWS.map((r) => r.points)].sort((a, b) => a - b));
  });

  it("counts a shot past everything, and none while the rifle is being loaded", () => {
    const first = shoot(beginRound(0), EYE, { x: 0, y: 1, z: 0 }, 1);
    expect(first.hit).toBeNull();
    expect(first.round.fired).toBe(1);
    const tooSoon = shoot(first.round, EYE, { x: 1, y: 0, z: 0 }, 1 + ROUND.reload / 2);
    expect(tooSoon.fired).toBe(false);
    expect(tooSoon.round).toBe(first.round);
  });

  it("ends with the time or with the last shot", () => {
    const idle = beginRound(10);
    expect(secondsLeft(idle, 12)).toBeCloseTo(ROUND.seconds - 2, 5);
    expect(overSince(idle, 12)).toBeNull();
    expect(overSince(idle, 11 + ROUND.seconds)).toBeCloseTo(10 + ROUND.seconds, 5);
    let round = beginRound(0);
    Array.from({ length: ROUND.shots }, (_, i) => {
      round = shootOne(round, 1 + i * ROUND.reload * 1.01, "can").round;
    });
    expect(round.fired).toBe(ROUND.shots);
    expect(overSince(round, round.last)).toBe(round.last);
    expect(shoot(round, EYE, { x: 1, y: 0, z: 0 }, round.last + 1).fired).toBe(false);
  });

  it("has a prize for every result, a better one for more points", () => {
    const prizes = [0, 10, 60, 130, 230, 400].map(prizeFor);
    expect(new Set(prizes).size).toBe(prizes.length);
  });
});
