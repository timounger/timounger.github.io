/**
 * Unit tests for the small things added round the festival tent: the drinking
 * fountain, the stairs' handrails, the yard before the kitchen end, the
 * benches and drains, the bushes and stakes, the goals' nets.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds, type BoxPart } from "./box-model";
import { FESTIVAL_SPARE_BARRIER } from "./festival-barriers";
import { carBounds, FESTIVAL_CARS } from "./festival-cars";
import { FESTIVAL_DETAIL_PARTS, STREET_DRAIN } from "./festival-details";
import { FESTIVAL_FAIR_PARTS } from "./festival-fair";
import { FESTIVAL_FENCE_PARTS } from "./festival-fences";
import { FESTIVAL_GROUNDS_PARTS } from "./festival-grounds";
import { FESTIVAL_GROUNDS_SPOTS, FESTIVAL_OUTSIDE_PARTS, FESTIVAL_PARTS, FESTIVAL_PITCH } from "./festival-scene";
import { STREET_WIDTH, streetAt } from "./festival-survey";
import { FESTIVAL_TURNED_SOLIDS, turnedBounds } from "./festival-turned";
import { festivalWalkWorld } from "./festival-walk";

const { ground, paved, bank, street, stream } = FESTIVAL_GROUNDS_SPOTS;

/**
 * The parts whose names match.
 *
 * @param name - what their names look like
 * @param among - where to look for them
 * @returns the parts
 */
const parts = (name: RegExp, among: readonly BoxPart[] = FESTIVAL_DETAIL_PARTS): BoxPart[] =>
  among.filter((p) => name.test(p.name));

/**
 * Whether two boxes share room.
 *
 * @param a - one box
 * @param b - the other
 * @returns whether they overlap
 */
const overlap = (a: Bounds, b: Bounds): boolean =>
  a.min.x < b.max.x &&
  b.min.x < a.max.x &&
  a.min.y < b.max.y &&
  b.min.y < a.max.y &&
  a.min.z < b.max.z &&
  b.min.z < a.max.z;

/** The bushes and stakes added beside the trees and beds (the stakes' rails run round the trunks). */
const GREEN = /^outside-(corner-bush|bed-plant)-|-stake-/;

/** What the small things may touch: what they stand on or hang on, the ground and its paving. */
const GROUNDS =
  /^outside-(embankment|home-(walk|yard)|forecourt-\D*\d+$|grass|stairs|driveway|yard-gravel|car-park|bays-\d+$|park-end-bed$|end-|gravel|entry-transformer|street|pavement|kerb|verge-kerb|petrol-(path$|entrance-(verge|apron)$))/;

describe("the small things found in the photos", () => {
  const standing = [
    ...FESTIVAL_PARTS,
    ...FESTIVAL_OUTSIDE_PARTS,
    ...FESTIVAL_FENCE_PARTS,
    ...FESTIVAL_FAIR_PARTS,
    ...FESTIVAL_GROUNDS_PARTS.filter((p) => !FESTIVAL_DETAIL_PARTS.includes(p) && !GREEN.test(p.name)),
  ]
    .filter((p) => !GROUNDS.test(p.name))
    .map((p) => ({ name: p.name, box: partBounds(p) }));
  const turned = [
    ...FESTIVAL_TURNED_SOLIDS.flatMap((group) =>
      turnedBounds(group).map((box) => ({ name: group.parts[0].name, box })),
    ),
    ...FESTIVAL_CARS.map((car, i) => ({ name: `car ${i}`, box: carBounds(car) })),
  ];

  it("stand clear of everything else", () => {
    const green = parts(GREEN, FESTIVAL_GROUNDS_PARTS).filter((p) => !p.name.includes("-stake-rail-"));
    const own = [...FESTIVAL_DETAIL_PARTS, ...green];
    const hits = own.flatMap((p) => {
      const box = partBounds(p);
      // (a car stands on the yard, the fence's feet too)
      const flat = /^outside-(kitchen-(gravel|slab|tarmac|front)|stair-slab)$/.test(p.name);
      return flat
        ? []
        : [...standing, ...turned].filter((other) => overlap(box, other.box)).map((other) => `${p.name} ${other.name}`);
    });
    expect(hits).toEqual([]);
  });

  it("puts the drinking fountain on the forecourt beside the stairs, its spout over the drain", () => {
    const stone = modelBounds(parts(/^outside-fountain-stone$/));
    const drain = modelBounds(parts(/^outside-fountain-drain/));
    const spout = modelBounds(parts(/^outside-fountain-spout$/));
    const stairs = modelBounds(parts(/^outside-stairs-/, FESTIVAL_GROUNDS_PARTS));
    expect(stone.min.y).toBeCloseTo(ground + bank.h, 0);
    expect(stone.max.y - stone.min.y).toBeGreaterThan(130);
    expect(stone.max.z).toBeLessThan(stairs.min.z);
    expect(stairs.min.z - stone.max.z).toBeLessThan(100);
    expect(spout.max.x).toBeGreaterThan(drain.min.x);
    expect(spout.max.x).toBeLessThan(drain.max.x);
    expect(spout.min.y - drain.max.y).toBeGreaterThan(70);
  });

  it("lays the street drains right at their kerbs, their bars across them", () => {
    const faces = parts(/^outside-drain-\d+-face$/);
    expect(faces).toHaveLength(8);
    for (const face of faces) {
      const [left, right, farRight] = face.kind === "quad" ? face.points : [];
      expect(Math.hypot(right.x - left.x, right.z - left.z)).toBeCloseTo(STREET_DRAIN.l, 5);
      expect(Math.hypot(farRight.x - right.x, farRight.z - right.z)).toBeCloseTo(STREET_DRAIN.w, 5);
    }
    // those in the street's gutter: their far edge along its kerb
    for (const face of faces.slice(0, STREET_DRAIN.street.length)) {
      const [, , ...kerb] = face.kind === "quad" ? face.points : [];
      for (const p of kerb) expect(Math.abs(p.z - streetAt(p.x) - STREET_WIDTH)).toBeLessThan(1);
    }
  });

  it("leaves the stairs free between their handrails", () => {
    const world = festivalWalkWorld();
    const stairs = modelBounds(parts(/^outside-stairs-/, FESTIVAL_GROUNDS_PARTS));
    for (const z of [stairs.min.z + 60, stairs.max.z - 60]) {
      const up = world.move({ x: stairs.min.x - 40, y: paved, z }, { x: stairs.max.x - stairs.min.x + 120, z: 0 });
      expect(up.x).toBeCloseTo(stairs.max.x + 80, 0);
      expect(up.y - ground).toBeGreaterThan(bank.h - 1);
    }
  });

  it("paves the kitchen's yard from the tent's gravel up to the pavement, not over it", () => {
    for (const yard of parts(/^outside-kitchen-(gravel|slab|tarmac|front)$/)) {
      const outline = yard.kind === "flat" ? yard.outline : [];
      expect(outline.length).toBeGreaterThan(3);
      for (const p of outline) expect(p.z).toBeLessThan(street.inner(p.x) + 0.1);
      expect(Math.max(...outline.map((p) => street.inner(p.x) - p.z).map((gap) => -gap))).toBeGreaterThan(-0.1);
    }
  });

  it("keeps the bushes at the tent's corner off the stream", () => {
    const [a, b] = [stream.world(stream.half, 0), stream.world(stream.half, 1000)];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    const bushes = parts(/^outside-corner-bush-/, FESTIVAL_GROUNDS_PARTS);
    expect(bushes.length).toBeGreaterThan(3);
    for (const { position } of bushes) {
      const off = ((position.x - a.x) * (b.z - a.z) - (position.z - a.z) * (b.x - a.x)) / l;
      // (positive on the tent's side)
      expect(off, JSON.stringify(position)).toBeGreaterThan(60);
    }
  });

  it("hangs a net in both goals and puts a barrier aside", () => {
    expect(parts(/-net-/, FESTIVAL_PITCH.parts)).toHaveLength(2 * 4);
    const barrier = turnedBounds(FESTIVAL_SPARE_BARRIER);
    expect(Math.min(...barrier.map((b) => b.min.y))).toBeCloseTo(ground, 5);
    expect(FESTIVAL_CARS.filter((car) => barrier.some((b) => overlap(b, carBounds(car))))).toEqual([]);
  });
});
