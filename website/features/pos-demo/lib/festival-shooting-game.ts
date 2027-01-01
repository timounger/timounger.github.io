/**
 * The game at the shooting booth, as someone on foot can play it: tin cans,
 * ducks and stars run along in three rows before a curtain; with a handful of
 * shots and little time as many points as possible, for a prize at the end.
 * Only the rules and where everything is; `shooting-game` draws it. In the
 * scene's centimeters and in seconds.
 *
 * @module
 */
import type { Vec3 } from "./box-model";
import { SHOOTING_ROOM } from "./festival-shooting-booth";

/** What one can shoot at. */
export type TargetKind = "can" | "duck" | "star";

/** A row of targets, all alike. */
export interface TargetRow {
  /** What they are. */
  kind: TargetKind;
  /** How high their middles are over the ground. */
  up: number;
  /** How far from its middle one is still hit. */
  r: number;
  /** How many there are. */
  count: number;
  /** How far they run in a second (against the other way when negative). */
  speed: number;
  /** What one is worth. */
  points: number;
}

/** The rows, the nearer to the counter's height the easier. */
export const TARGET_ROWS: readonly TargetRow[] = [
  { kind: "can", up: 119, r: 8, count: 8, speed: 32, points: 10 },
  { kind: "duck", up: 141, r: 8, count: 6, speed: -52, points: 20 },
  { kind: "star", up: 163, r: 6, count: 4, speed: 84, points: 50 },
];

/**
 * A round: how long it takes and how many shots one has; how long until the
 * rifle is loaded again; how long a hit target lies down; how long after the
 * end the next round can begin (so that the last shots do not start it).
 */
export const ROUND = { seconds: 45, shots: 15, reload: 0.45, down: 2.5, pause: 1.5 };

/** The curtain behind the targets: how far behind the booth's front the targets run and it hangs, how wide and high. */
export const CURTAIN = { targets: 108, x: 118, half: 290, from: 100, to: 186 };

/** From where one can play: so far before the counter, and how far towards it one must look. */
const REACH = { far: 260, looking: 0.5 };

/** The prizes, the best first: from how many points on. */
const PRIZES = [
  { from: 350, text: "ein Riesen-Teddy" },
  { from: 220, text: "ein großes Kuscheltier" },
  { from: 120, text: "ein kleiner Plüschbär" },
  { from: 50, text: "eine Rose" },
  { from: 10, text: "ein Schlüsselanhänger" },
  { from: 0, text: "leider nur ein Bonbon als Trost" },
];

/** A target in its row. */
export interface Target {
  /** Its number, the same all through the round. */
  id: number;
  /** Its row. */
  row: TargetRow;
  /** Its middle. */
  at: Vec3;
  /** Since when it lies down, or null while it stands. */
  hit: number | null;
}

/** A round as it stands. */
export interface ShootingRound {
  /** When it began. */
  began: number;
  /** How many shots are fired. */
  fired: number;
  /** When the last one was fired. */
  last: number;
  /** The points so far. */
  points: number;
  /** The targets that were hit, each with when. */
  hits: readonly { id: number; at: number }[];
}

/** What a shot did. */
export interface Shot {
  /** The round after it. */
  round: ShootingRound;
  /** Whether a shot was fired at all (not while loading, nor after the end). */
  fired: boolean;
  /** The target that was hit, or null. */
  hit: Target | null;
}

/**
 * Whether someone can play from where they are: before the counter, looking
 * at the booth.
 *
 * @param eye - where their eyes are
 * @param way - which way they look (1 long)
 * @returns true if they can
 */
export function atBooth(eye: Vec3, way: Vec3): boolean {
  const { front, z, half } = SHOOTING_ROOM;
  const before = front - eye.x;
  return before > 0 && before < REACH.far && Math.abs(eye.z - z) < half && way.x > REACH.looking;
}

/**
 * Begins a round.
 *
 * @param now - the time
 * @returns the round
 */
export function beginRound(now: number): ShootingRound {
  return { began: now, fired: 0, last: now - ROUND.reload, points: 0, hits: [] };
}

/**
 * How much time is left.
 *
 * @param round - the round
 * @param now - the time
 * @returns the seconds, 0 after the end
 */
export function secondsLeft(round: ShootingRound, now: number): number {
  return Math.max(0, ROUND.seconds - (now - round.began));
}

/**
 * When a round was over: its time was up or its last shot fired.
 *
 * @param round - the round
 * @param now - the time
 * @returns when that was, or null while it goes on
 */
export function overSince(round: ShootingRound, now: number): number | null {
  const timeUp = round.began + ROUND.seconds;
  const empty = round.fired >= ROUND.shots ? round.last : Infinity;
  const end = Math.min(timeUp, empty);
  return now >= end ? end : null;
}

/**
 * Where all targets are.
 *
 * @param round - the round
 * @param now - the time
 * @returns the targets, row by row
 */
export function targetsAt(round: ShootingRound, now: number): Target[] {
  const { front, z, ground } = SHOOTING_ROOM;
  const span = 2 * CURTAIN.half;
  let id = 0;
  return TARGET_ROWS.flatMap((row) =>
    Array.from({ length: row.count }, (_, i): Target => {
      const gone = (i * span) / row.count + row.speed * (now - round.began);
      const along = ((gone % span) + span) % span;
      const own = id++;
      const hit = round.hits.find((h) => h.id === own && now - h.at < ROUND.down);
      return {
        id: own,
        row,
        at: { x: front + CURTAIN.targets, y: ground + row.up, z: z - CURTAIN.half + along },
        hit: hit ? hit.at : null,
      };
    }),
  );
}

/**
 * Where a shot crosses the plane the targets run in.
 *
 * @param eye - from where it is fired
 * @param way - which way (1 long)
 * @returns the place, or null if it goes another way
 */
export function aimedAt(eye: Vec3, way: Vec3): Vec3 | null {
  const x = SHOOTING_ROOM.front + CURTAIN.targets;
  const far = (x - eye.x) / way.x;
  return way.x > 0 && far > 0 ? { x, y: eye.y + way.y * far, z: eye.z + way.z * far } : null;
}

/**
 * Fires a shot.
 *
 * @param round - the round before it
 * @param eye - from where it is fired
 * @param way - which way (1 long)
 * @param now - the time
 * @returns what it did
 */
export function shoot(round: ShootingRound, eye: Vec3, way: Vec3, now: number): Shot {
  const fired = overSince(round, now) === null && now - round.last >= ROUND.reload;
  const place = fired ? aimedAt(eye, way) : null;
  const hit = place
    ? (targetsAt(round, now).find(
        (target) => target.hit === null && Math.hypot(target.at.y - place.y, target.at.z - place.z) < target.row.r,
      ) ?? null)
    : null;
  const after: ShootingRound = {
    ...round,
    fired: round.fired + 1,
    last: now,
    points: round.points + (hit?.row.points ?? 0),
    hits: hit ? [...round.hits, { id: hit.id, at: now }] : round.hits,
  };
  return { round: fired ? after : round, fired, hit };
}

/**
 * The prize for a round's points.
 *
 * @param points - the points
 * @returns what one gets
 */
export function prizeFor(points: number): string {
  return PRIZES.find(({ from }) => points >= from)?.text ?? PRIZES[PRIZES.length - 1].text;
}
