/**
 * Unit tests for the fences, barriers and containers round the festival tent.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds, type BoxPart } from "./box-model";
import { FESTIVAL_FAIR_PARTS } from "./festival-fair";
import {
  FENCE_PRINTS,
  FENCE_SHEET,
  fenceClip,
  FESTIVAL_FENCE_PARTS,
  FESTIVAL_TENNIS,
  PRINT_SIZE,
} from "./festival-fences";
import {
  FESTIVAL_COOL_TRAILER,
  FESTIVAL_FENCE_SPOTS,
  FESTIVAL_FLOOR,
  FESTIVAL_GROUNDS_SPOTS,
  FESTIVAL_OUTSIDE_PARTS,
  FESTIVAL_PARTS,
  FESTIVAL_RIVER,
} from "./festival-scene";
import { streetAt } from "./festival-survey";
import { placed } from "./festival-turned";
import { festivalWalkWorld } from "./festival-walk";

/**
 * The parts whose names begin alike.
 *
 * @param start - the beginning, after `outside-`
 * @returns the parts
 */
const parts = (start: string): BoxPart[] => FESTIVAL_FENCE_PARTS.filter((p) => p.name.startsWith(`outside-${start}`));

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

describe("the fences round the festival tent", () => {
  const { ground, wall, way } = FESTIVAL_FENCE_SPOTS;
  const tent = modelBounds(FESTIVAL_PARTS.filter((p) => p.name === "tent-floor"));

  it("stands on the ground, every part with a name of its own", () => {
    expect(modelBounds(FESTIVAL_FENCE_PARTS).min.y).toBeCloseTo(ground, 5);
    const names = [...FESTIVAL_FENCE_PARTS, ...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_FAIR_PARTS].map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("runs into nothing else outside: no trailer, tree, hedge or ride", () => {
    // (what lies flat on the ground may be stood on)
    const others = [...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_FAIR_PARTS]
      .map((p) => ({ name: p.name, box: partBounds(p) }))
      .filter(({ name, box }) => box.max.y > FESTIVAL_FLOOR + 5 && !/round-(hedge|bench)/.test(name));
    expect(others.length).toBeGreaterThan(0);
    const hits = FESTIVAL_FENCE_PARTS.flatMap((own) => {
      const box = partBounds(own);
      return others.filter((other) => overlap(box, other.box)).map((other) => `${own.name} ${other.name}`);
    });
    // (the box round the street fence's last panel, aslant, reaches over the charger beside it)
    const beside = /^outside-fence-street-panel-8-\S+ outside-entry-charger/;
    expect(hits.filter((hit) => !beside.test(hit))).toEqual([]);
    // that panel's line runs well clear of the charger
    const [a, b] = [1, 2].map((k) => parts(`fence-street-panel-8-upright-${k}`)[0].position);
    const charger = modelBounds(FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-entry-charger")));
    for (const z of [charger.min.z, charger.max.z])
      expect(a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z) - charger.max.x).toBeGreaterThan(10);
  });

  it("hangs the sponsors' banners along the street in their order", () => {
    const banners = parts("fence-street-").filter((p) => p.name.endsWith("-banner"));
    const shown = banners.map((p) => (p.kind === "quad" ? p.clip : undefined));
    const order = [
      "musikverein",
      "maultaschenfest",
      "kuebert",
      "adamczyk",
      "musikverein",
      "lutz",
      "events",
      "amrein",
    ] as const;
    expect(shown).toEqual(order.map(fenceClip));
    const lefts = banners.map((p) => partBounds(p).min.x);
    expect([...lefts].sort((a, b) => a - b)).toEqual(lefts);
    // along the pavement in its bend: room to walk past it; no banner is as far as the way in
    for (const p of banners) {
      const b = partBounds(p);
      expect(streetAt((b.min.x + b.max.x) / 2) - b.max.z).toBeGreaterThan(180);
    }
    expect(modelBounds(banners).max.x).toBeLessThan(way.from);
    expect(modelBounds(banners).min.x).toBeGreaterThan(-973);
  });

  it("runs right along the pavement's edge, nowhere reaching over it", () => {
    const { inner } = FESTIVAL_GROUNDS_SPOTS.street;
    // (the last panel turns in beside the way in)
    const feet = parts("fence-street-foot-").slice(0, -1);
    expect(feet).toHaveLength(8);
    for (const foot of feet) {
      const corners = foot.kind === "flat" ? foot.outline : [];
      const gaps = corners.map((p) => inner(p.x) - p.z);
      expect(Math.min(...gaps), foot.name).toBeGreaterThan(0);
      expect(Math.min(...gaps), foot.name).toBeLessThan(30);
    }
    // between the feet it stays as far from it: no panel cuts the bend
    for (const panel of parts("fence-street-")
      .filter((p) => p.name.endsWith("-banner"))
      .slice(0, -1)) {
      const [left, right] = panel.kind === "quad" ? panel.points : [];
      for (const share of [0, 1 / 4, 1 / 2, 3 / 4, 1]) {
        const at = { x: left.x + (right.x - left.x) * share, z: left.z + (right.z - left.z) * share };
        expect(inner(at.x) - at.z, panel.name).toBeGreaterThan(20);
      }
    }
    expect(modelBounds(parts("fence-street-")).max.x).toBeLessThan(way.from);
    // the small trailer's drawbar ends before it
    for (const part of FESTIVAL_COOL_TRAILER.parts)
      for (const own of parts("fence-street-"))
        expect(overlap(placed(partBounds(part), FESTIVAL_COOL_TRAILER.at), partBounds(own)), part.name).toBe(false);
  });

  it("stands on cast concrete blocks, the panels' uprights in the holes of the middle pair", () => {
    const tops = FESTIVAL_FENCE_PARTS.filter((p) => /^outside-fence-(street|yard|pitch)-foot-\d+$/.test(p.name));
    expect(tops.length).toBeGreaterThan(20);
    for (const top of tops) {
      const block = FESTIVAL_FENCE_PARTS.filter((p) => p.name.startsWith(top.name.replace("-foot-", "-base-") + "-"));
      expect(block).toHaveLength(2);
      // solid: its middle is filled from the ground up, the hollows at its ends reach only a little way in
      for (const layer of block) {
        const outline = layer.kind === "flat" ? layer.outline : [];
        const middle = modelBounds([top]);
        const [x, z] = [(middle.min.x + middle.max.x) / 2, (middle.min.z + middle.max.z) / 2];
        expect(Math.min(...outline.map((p) => Math.hypot(p.x - x, p.z - z)))).toBeGreaterThan(11);
      }
      const { min, max } = modelBounds([top, ...block]);
      expect(min.y).toBeCloseTo(ground, 5);
      expect(max.y - ground).toBeCloseTo(14, 5);
      expect(top.kind === "flat" ? top.holes : []).toHaveLength(7);
    }
  });

  it("has every upright of every panel standing in the middle of a hole, one in each, and no bar in the concrete", () => {
    for (const name of ["street", "yard", "pitch"]) {
      const feet = parts(`fence-${name}-foot-`);
      const holes = feet.flatMap((foot) =>
        (foot.kind === "flat" ? (foot.holes ?? []) : []).map((hole) => ({
          x: hole.reduce((sum, p) => sum + p.x, 0) / hole.length,
          z: hole.reduce((sum, p) => sum + p.z, 0) / hole.length,
          r: Math.min(...hole.map((p, k) => Math.hypot(p.x - hole[(k + 6) % 12].x, p.z - hole[(k + 6) % 12].z) / 2)),
        })),
      );
      const uprights = parts(`fence-${name}-panel-`).filter((p) => p.name.includes("-upright-"));
      expect(uprights.length).toBe(2 * (feet.length - 1));
      const taken = uprights.map((upright) => {
        const { min, max } = partBounds(upright);
        const at = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 };
        const hole = holes.findIndex((h) => Math.hypot(h.x - at.x, h.z - at.z) + (max.x - min.x) / 2 < h.r);
        expect(hole, upright.name).toBeGreaterThanOrEqual(0);
        return hole;
      });
      expect(new Set(taken).size).toBe(uprights.length);
      const top = Math.max(...feet.map((foot) => partBounds(foot).max.y));
      for (const lower of parts(`fence-${name}-panel-`).filter((p) => p.name.endsWith("-bar-1"))) {
        expect(partBounds(lower).min.y).toBeGreaterThan(top);
      }
    }
  });

  it("gives every print its own place on their picture", () => {
    expect(FENCE_PRINTS.length).toBeLessThanOrEqual(FENCE_SHEET.columns * FENCE_SHEET.rows);
    expect(fenceClip(FENCE_PRINTS[0])).toEqual({ left: 0, right: 1 / 4, bottom: 1 - 1 / 3, top: 1 });
    expect(new Set(FENCE_PRINTS.map((print) => JSON.stringify(fenceClip(print)))).size).toBe(FENCE_PRINTS.length);
  });

  it("puts the ball fence at the pitch and the containers beyond the stage's yard", () => {
    const posts = parts("ball-fence-post-");
    expect(posts).toHaveLength(10);
    expect(modelBounds(posts).max.y - ground).toBeCloseTo(535, 5);
    const yard = modelBounds(parts("fence-yard-"));
    const containers = modelBounds([...parts("container-clothes-"), ...parts("container-glass-")]);
    expect(yard.max.z).toBeLessThan(tent.min.z);
    expect(containers.max.z).toBeLessThan(yard.min.z - 150);
    expect(containers.min.x).toBeCloseTo(-714, -1);
    expect(containers.min.z).toBeGreaterThan(modelBounds(posts).min.z);
    expect(modelBounds(parts("container-grey-")).max.x).toBeLessThan(wall);
  });

  it("does not stretch what is printed on the containers", () => {
    const labels = parts("container-").filter((p) => p.name.endsWith("-label"));
    expect(labels).toHaveLength(9);
    for (const label of labels) {
      const { min, max } = partBounds(label);
      expect((max.x - min.x) / (max.y - min.y), label.name).toBeCloseTo(PRINT_SIZE.width / PRINT_SIZE.height, 5);
    }
  });

  it("hangs a banner on every panel behind the stage", () => {
    const shown = parts("fence-yard-")
      .filter((p) => p.name.endsWith("-banner"))
      .map((p) => (p.kind === "quad" ? p.clip : undefined));
    const order = ["musikverein", "musikverein", "amrein", "lutz", "kuebert", "musikverein", "musikverein"] as const;
    expect(shown).toEqual(order.map(fenceClip));
  });

  it("closes the yard behind the stage from the tent's corner to the toilet trailer, touching neither", () => {
    const feet = parts("fence-yard-foot-");
    const near = modelBounds(feet.filter((p) => p.name.startsWith("outside-fence-yard-foot-1")));
    const far = modelBounds(feet.filter((p) => p.name.startsWith("outside-fence-yard-foot-8")));
    const trailer = modelBounds(
      FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name.startsWith("outside-toilet-trailer-door-2")),
    );
    const body = modelBounds(FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name === "outside-toilet-trailer-body"));
    const post = modelBounds(FESTIVAL_PARTS.filter((p) => p.name === "tent-binder-8-post-right"));
    expect(near.max.z).toBeLessThan(post.min.z);
    expect(post.min.z - near.max.z).toBeLessThan(15);
    expect(near.max.x).toBeGreaterThan(post.max.x);
    expect(far.min.x).toBeGreaterThan(trailer.min.x);
    expect(far.min.x - body.max.x).toBeLessThan(10);
  });

  it("leads the bare fence past the table tennis table to the stream's bank and back right along its edge", () => {
    const { world, half } = FESTIVAL_GROUNDS_SPOTS.stream;
    // how far a place is from the edge of the stream's trench (its bank falls off there)
    const [a, b] = [world(half, 0), world(half, -1000)];
    const off = (p: { x: number; z: number }): number =>
      ((p.x - a.x) * (a.z - b.z) - (p.z - a.z) * (a.x - b.x)) / Math.hypot(a.x - b.x, a.z - b.z);
    const feet = (name: string): number[] =>
      parts(`fence-${name}-foot-`).map((p) => {
        const { min, max } = partBounds(p);
        return off({ x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 });
      });
    const on = feet("pitch");
    expect(on).toHaveLength(8);
    // (the sixth is the corner, the fence before it comes from far off; a foot reaches 35 cm to either side)
    expect(on[0]).toBeGreaterThan(1000);
    for (const at of on.slice(5)) {
      expect(at).toBeGreaterThan(36);
      expect(at).toBeLessThan(55);
    }
    expect(parts("fence-goal-")).toHaveLength(0);
    // no tree stands in a fence
    const { at: frame, parts: river } = FESTIVAL_RIVER;
    const turn = frame.turn ?? 0;
    const panels = parts("fence-pitch-foot-").map(partBounds);
    for (const trunk of river.filter((p) => p.name.endsWith("-trunk"))) {
      const { x, z } = trunk.position;
      const place = {
        x: frame.x + x * Math.cos(turn) + z * Math.sin(turn),
        z: frame.z - x * Math.sin(turn) + z * Math.cos(turn),
      };
      for (const { min, max } of panels)
        expect(Math.hypot(place.x - (min.x + max.x) / 2, place.z - (min.z + max.z) / 2)).toBeGreaterThan(60);
    }
  });

  it("stands the table tennis table on its paved spot, 76 cm high", () => {
    const { parts: table, at } = FESTIVAL_TENNIS;
    const top = placed(modelBounds(table.filter((p) => !p.name.includes("net"))), at);
    const spot = modelBounds(parts("tennis-spot"));
    expect(top.max.y - ground).toBeCloseTo(76, 5);
    expect(top.min.x).toBeGreaterThan(spot.min.x);
    expect(top.max.x).toBeLessThan(spot.max.x);
    expect(top.min.z).toBeGreaterThan(spot.min.z);
    expect(top.max.z).toBeLessThan(spot.max.z);
    // on three legs, the net 15 cm high right across its middle
    const own = (name: string): Bounds => modelBounds(table.filter((p) => p.name.startsWith(`outside-tennis-${name}`)));
    expect(table.filter((p) => p.name.includes("-leg-"))).toHaveLength(3);
    expect(own("leg-").min.y).toBeCloseTo(ground, 5);
    expect(own("leg-").max.y).toBeCloseTo(own("top").min.y, 0);
    expect(own("net").max.y - top.max.y).toBeGreaterThan(14);
    expect(own("net").max.z - own("net").min.z - (own("top").max.z - own("top").min.z)).toBeLessThan(2);
  });

  it("lets nobody through a fence, but to the toilets and out to the street", () => {
    const world = festivalWalkWorld();
    /**
     * Walks straight somewhere.
     *
     * @param from - where they start
     * @param from.x - across
     * @param from.z - along
     * @param to - where they want to go
     * @param to.x - across
     * @param to.z - along
     * @returns how far they are from there in the end
     */
    const left = (from: { x: number; z: number }, to: { x: number; z: number }): number => {
      const end = world.move({ ...from, y: ground }, { x: to.x - from.x, z: to.z - from.z });
      return Math.hypot(end.x - to.x, end.z - to.z);
    };
    // through the banners along the street, and through the ball fence: no
    expect(left({ x: 700, z: 1050 }, { x: 700, z: 800 })).toBeGreaterThan(50);
    const { world: placed, top } = FESTIVAL_FENCE_SPOTS.pitch;
    const middle = placed(100, top + 200);
    const beyond = placed(100, top + 5);
    expect(left(middle, beyond)).toBeGreaterThan(50);
    // through the barriers across the way in: no; round them over the car park and its verge: yes
    const across = (way.from + way.to) / 2;
    expect(left({ x: across, z: 560 }, { x: across, z: 840 })).toBeGreaterThan(50);
    const round = way.to + 230;
    expect(left({ x: round, z: 560 }, { x: round, z: 900 })).toBeLessThan(5);
    // behind the yard's fence to the toilet trailer: yes
    // (along the lane between the yard and the containers)
    const path = -4150;
    expect(left({ x: way.from + 200, z: path }, { x: wall + 100, z: path })).toBeLessThan(5);
  });
});
