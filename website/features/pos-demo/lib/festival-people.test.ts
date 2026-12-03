/**
 * Unit tests for the people in the festival tent: the band on the stage, the
 * guests on the benches and the waiters walking their rounds.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { BOX_PARTS, modelBounds, partBounds, type BoxPart, type Bounds, type Vec3 } from "./box-model";

const box = modelBounds(BOX_PARTS);
import {
  FESTIVAL_PEOPLE_REPEATS,
  FESTIVAL_WALKERS,
  WAITER_MODEL,
  WAITER_MAN_MODEL,
  WAITER_ROUTES,
  WALK,
  WORKER_MODEL,
  WORKER_ROUTES,
  basketLift,
  sausageTurn,
  waiterAt,
  waiterReach,
  type Round,
} from "./festival-people";
import {
  BEER_SET,
  FESTIVAL_FLOOR,
  FESTIVAL_FRYER_BASKET,
  FESTIVAL_GRILL_SAUSAGE,
  TABLE_HEIGHT,
} from "./festival-scene";
import { copies, group, overlap, part, repeat } from "./festival-test-helpers";

/**
 * Every copy of the people's repeats whose names start with a prefix, with where it stands ("guest-": the
 * guests themselves, not their drinks).
 *
 * @param prefix - the start of the repeats' names
 * @returns the copies: their bounds and places
 */
function people(prefix: string): { bounds: Bounds; at: { x: number; y: number; z: number; turn?: number } }[] {
  const guests = (name: string): boolean => /^guest-\d+$/.test(name);
  return FESTIVAL_PEOPLE_REPEATS.filter((r) =>
    prefix === "guest-" ? guests(r.name) : r.name.startsWith(prefix),
  ).flatMap((r) => {
    const bounds = copies(r.name, FESTIVAL_PEOPLE_REPEATS);
    return r.at.map((at, i) => ({ bounds: bounds[i], at }));
  });
}

/**
 * The way a waiter walks: points along all the route's walks.
 *
 * @param route - the waiter's route
 * @returns points every few centimeters
 */
function walkedPoints(route: Round): { x: number; z: number }[] {
  return route.moves.flatMap((move) => {
    if (move.kind !== "walk") return [];
    return move.points.slice(1).flatMap((to, i) => {
      const from = move.points[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 5));
      return Array.from({ length: steps + 1 }, (_, k) => ({
        x: from.x + ((to.x - from.x) * k) / steps,
        z: from.z + ((to.z - from.z) * k) / steps,
      }));
    });
  });
}

/**
 * The bounds round several bounds.
 *
 * @param list - the bounds
 * @returns the bounds round them all
 */
function around(list: readonly Bounds[]): Bounds {
  const corner = (pick: (values: number[]) => number, end: "min" | "max"): Vec3 => ({
    x: pick(list.map((b) => b[end].x)),
    y: pick(list.map((b) => b[end].y)),
    z: pick(list.map((b) => b[end].z)),
  });
  return { min: corner((v) => Math.min(...v), "min"), max: corner((v) => Math.max(...v), "max") };
}

/**
 * When a move of a route begins (seconds into the route).
 *
 * @param route - the route
 * @param index - which move
 * @returns its start
 */
function startOf(route: Round, index: number): number {
  return route.moves.slice(0, index).reduce((sum, m) => {
    if (m.kind === "wait") return sum + m.seconds;
    const length = m.points.slice(1).reduce((d, q, i) => d + Math.hypot(q.x - m.points[i].x, q.z - m.points[i].z), 0);
    return sum + length / WALK.speed;
  }, 0);
}

describe("festival people", () => {
  it("seats a band on the stage: not every chair taken, all facing the conductor on his podium", () => {
    const chairs = repeat("stage-chair").at;
    const musicians = people("musician-");
    expect(musicians.length).toBeGreaterThan(chairs.length / 2);
    expect(musicians.length).toBeLessThan(chairs.length);
    // each on a chair, turned like it (towards the podium)
    for (const { at } of musicians) {
      const chair = chairs.find((c) => Math.abs(c.x - at.x) < 0.01 && Math.abs(c.z - at.z) < 0.01);
      expect(chair).toBeDefined();
      expect(at.turn).toBeCloseTo(chair?.turn ?? NaN, 5);
      expect(at.y).toBeCloseTo(chair?.y ?? NaN, 5);
    }
    // playing woodwind and brass: flutes, clarinets, saxophones, flugelhorns, trumpets, tenor horns, tubas
    const kinds = ["flute", "clarinet", "saxophone", "baritoneSax", "flugelhorn", "trumpet", "tenorHorn", "tuba"];
    for (const kind of kinds) {
      const r = repeat(`musician-${kind}`, FESTIVAL_PEOPLE_REPEATS);
      expect(r.at.length, kind).toBeGreaterThan(0);
      expect(r.parts.some((p) => p.name.startsWith(`musician-${kind}-instrument`))).toBe(true);
    }
    const instrumentOf = (kind: string): Bounds =>
      modelBounds(
        repeat(`musician-${kind}`, FESTIVAL_PEOPLE_REPEATS).parts.filter((p) => p.name.includes("-instrument")),
      );
    const height = (b: Bounds): number => b.max.y - b.min.y;
    // in grey jackets, a red vest under them, a cord round the collar with two thicker cords down the chest
    for (const name of ["musician-flute", "drummer", "timpanist"]) {
      const parts = repeat(name, FESTIVAL_PEOPLE_REPEATS).parts;
      const named = (end: string): BoxPart => {
        const found = parts.find((p) => p.name === `${name}-${end}`);
        if (!found) throw new Error(`no ${name}-${end}`);
        return found;
      };
      expect(named("torso").material).toBe("uniform");
      expect(named("vest").material).toBe("vestRed");
      const torso = partBounds(named("torso"));
      const vest = partBounds(named("vest"));
      // in front, on the chest
      expect(vest.max.z).toBeGreaterThan(torso.max.z);
      expect(vest.max.x - vest.min.x).toBeLessThan(torso.max.x - torso.min.x);
      const collar = named("collar-cord");
      const cords = parts.filter((p) => /-cord-\d$/.test(p.name));
      expect(cords.length).toBe(2);
      if (collar.kind !== "tube") throw new Error("the collar's cord is a tube");
      // black, short, from the collar straight down the middle of the chest, close together
      expect(collar.material).toBe("black");
      const middles: number[] = [];
      for (const cord of cords) {
        if (cord.kind !== "tube") throw new Error("a cord is a tube");
        expect(cord.material).toBe("black");
        expect(cord.radius).toBeGreaterThan(collar.radius);
        const b = partBounds(cord);
        expect(b.max.y).toBeGreaterThan(partBounds(collar).min.y);
        expect(b.max.y - b.min.y).toBeGreaterThan(8);
        expect(b.max.y - b.min.y).toBeLessThan(18);
        expect(b.max.z).toBeGreaterThan(torso.max.z - 2);
        // straight down: hardly any sideways
        expect(b.max.x - b.min.x).toBeLessThan(2 * cord.radius + 0.5);
        middles.push((b.min.x + b.max.x) / 2);
      }
      expect(Math.abs(middles[0] - middles[1])).toBeLessThan(6);
    }
    // seated by rows: 3 flutes and 3 clarinets in front, then 4 clarinets and 4 saxophones, then trumpets,
    // flugelhorns and 2 baritone saxophones, at the back 3 tubas and 3 tenor horns; alike next to each other
    const podiumBox = partBounds(part("stage-podium"));
    const centre = { x: (podiumBox.min.x + podiumBox.max.x) / 2, z: (podiumBox.min.z + podiumBox.max.z) / 2 };
    const radiusOf = (q: { x: number; z: number }): number => Math.round(Math.hypot(q.x - centre.x, q.z - centre.z));
    const radii = [...new Set(chairs.map(radiusOf))].sort((a, b) => a - b);
    const angleOf = (q: { x: number; z: number }): number => Math.atan2(q.x - centre.x, centre.z - q.z);
    const seatsOf = (kind: string, row: number): number[] => {
      const inRow = chairs.filter((c) => radiusOf(c) === radii[row]).sort((a, b) => angleOf(a) - angleOf(b));
      return repeat(`musician-${kind}`, FESTIVAL_PEOPLE_REPEATS)
        .at.filter((q) => radiusOf(q) === radii[row])
        .map((q) => inRow.findIndex((c) => Math.abs(c.x - q.x) < 0.01 && Math.abs(c.z - q.z) < 0.01))
        .sort((a, b) => a - b);
    };
    const expected: [string, number, number][] = [
      ["flute", 0, 3],
      ["clarinet", 0, 3],
      ["clarinet", 1, 4],
      ["saxophone", 1, 4],
      ["baritoneSax", 2, 2],
      ["tuba", 3, 3],
      ["tenorHorn", 3, 3],
    ];
    for (const [kind, row, count] of expected) {
      const seats = seatsOf(kind, row);
      expect(seats.length, `${kind} in row ${row + 1}`).toBe(count);
      // next to each other
      expect(seats[seats.length - 1] - seats[0], `${kind} in row ${row + 1}`).toBe(count - 1);
    }
    for (const kind of ["trumpet", "flugelhorn"]) {
      const seats = seatsOf(kind, 2);
      expect(seats.length, kind).toBeGreaterThanOrEqual(2);
      expect(seats[seats.length - 1] - seats[0], kind).toBe(seats.length - 1);
    }
    for (const kind of ["flute", "saxophone", "tuba", "tenorHorn", "baritoneSax"]) {
      const total = repeat(`musician-${kind}`, FESTIVAL_PEOPLE_REPEATS).at.length;
      expect(total, kind).toBe(expected.filter(([k]) => k === kind).reduce((sum, [, , n]) => sum + n, 0));
    }
    // the clarinets of the second row behind those of the first
    const mean = (list: number[]): number => list.reduce((sum, v) => sum + v, 0) / list.length;
    const clarinetAngles = (row: number): number[] =>
      repeat("musician-clarinet", FESTIVAL_PEOPLE_REPEATS)
        .at.filter((q) => radiusOf(q) === radii[row])
        .map(angleOf);
    expect(Math.abs(mean(clarinetAngles(0)) - mean(clarinetAngles(1)))).toBeLessThan(0.3);
    // the baritone saxophones big, bigger than the others
    expect(height(instrumentOf("baritoneSax"))).toBeGreaterThan(height(instrumentOf("saxophone")) * 1.3);
    // the tubas the biggest, bigger than the tenor horns
    expect(height(instrumentOf("tuba"))).toBeGreaterThan(height(instrumentOf("tenorHorn")) + 20);
    expect(instrumentOf("tuba").max.x - instrumentOf("tuba").min.x).toBeGreaterThan(45);
    // the flute held out to the right (-x as built), across
    const flute = instrumentOf("flute");
    expect(flute.min.x).toBeLessThan(-40);
    // the saxophone with its keys, its bell turned up
    const sax = repeat("musician-saxophone", FESTIVAL_PEOPLE_REPEATS).parts;
    expect(sax.filter((p) => p.name.startsWith("musician-saxophone-instrument-key-")).length).toBeGreaterThanOrEqual(5);
    expect(sax.some((p) => p.name === "musician-saxophone-instrument-bell")).toBe(true);
    // the tubas at the back, the flutes in front
    const podiumMiddle = partBounds(part("stage-podium"));
    const distance = (kind: string): number => {
      const at = repeat(`musician-${kind}`, FESTIVAL_PEOPLE_REPEATS).at;
      const c = { x: (podiumMiddle.min.x + podiumMiddle.max.x) / 2, z: (podiumMiddle.min.z + podiumMiddle.max.z) / 2 };
      return Math.min(...at.map((q) => Math.hypot(q.x - c.x, q.z - c.z)));
    };
    expect(distance("tuba")).toBeGreaterThan(distance("flute"));
    // the drummer on his stool at the drum kit, sticks in his hands
    const drummer = people("drummer");
    expect(drummer.length).toBe(1);
    const stool = partBounds(part("stage-drums-throne-seat"));
    const kit = group("stage-drums-");
    expect(drummer[0].at.x).toBeCloseTo((stool.min.x + stool.max.x) / 2, 5);
    expect(drummer[0].at.z).toBeCloseTo((stool.min.z + stool.max.z) / 2, 5);
    expect(Math.abs(drummer[0].bounds.min.y - kit.min.y)).toBeLessThan(2);
    expect(
      repeat("drummer", FESTIVAL_PEOPLE_REPEATS).parts.filter((p) => p.name.startsWith("drummer-stick-")).length,
    ).toBe(2);
    // beside the drum kit a timpani, its player standing behind it with two mallets
    const timpani = group("stage-timpani-");
    expect(
      Math.hypot(
        (timpani.min.x + timpani.max.x) / 2 - (kit.min.x + kit.max.x) / 2,
        (timpani.min.z + timpani.max.z) / 2 - (kit.min.z + kit.max.z) / 2,
      ),
    ).toBeLessThan(220);
    expect(overlap(timpani, kit)).toBe(false);
    const player = people("timpanist");
    expect(player.length).toBe(1);
    expect(player[0].at.z).toBeLessThan(timpani.min.z);
    expect(player[0].at.x).toBeGreaterThan(timpani.min.x);
    expect(player[0].at.x).toBeLessThan(timpani.max.x);
    expect(Math.cos(player[0].at.turn ?? 0)).toBeCloseTo(1, 5);
    expect(
      repeat("timpanist", FESTIVAL_PEOPLE_REPEATS).parts.filter((p) => p.name.startsWith("timpanist-mallet-")).length,
    ).toBe(2);
    // the conductor standing on the podium, facing the band (away from the hall, -z), his baton raised
    const conductor = people("conductor");
    expect(conductor.length).toBe(1);
    // dressed like the band
    const dress = repeat("conductor", FESTIVAL_PEOPLE_REPEATS).parts;
    expect(dress.find((p) => p.name === "conductor-torso")?.material).toBe("uniform");
    expect(dress.find((p) => p.name === "conductor-vest")?.material).toBe("vestRed");
    const podium = partBounds(part("stage-podium"));
    const { bounds, at } = conductor[0];
    expect(bounds.min.y).toBeCloseTo(podium.max.y, 1);
    expect(at.x).toBeGreaterThan(podium.min.x);
    expect(at.x).toBeLessThan(podium.max.x);
    expect(Math.cos(at.turn ?? 0)).toBeCloseTo(-1, 5);
    const baton = repeat("conductor", FESTIVAL_PEOPLE_REPEATS).parts.find((p) => p.name === "conductor-baton");
    if (baton?.kind !== "tube") throw new Error("no baton");
    expect(partBounds(baton).max.y - FESTIVAL_FLOOR).toBeGreaterThan(170);
    // in his right hand: facing +z (as built) a person's right is -x
    expect(baton.points[0].x).toBeLessThan(0);
  });

  it("seats a few guests here and there on the benches, facing the tables", () => {
    const sets = repeat("beer-set").at;
    const guests = people("guest-");
    // a good many, but far from every seat taken
    expect(guests.length).toBeGreaterThan(80);
    expect(guests.length).toBeLessThan(sets.length * 6 * 0.7);
    // in groups: hardly anyone alone (a neighbor on the same bench or across the table)
    const alone = guests.filter(
      (g) =>
        !guests.some((o) => o !== g && Math.hypot(o.at.x - g.at.x, o.at.z - g.at.z) < 2 * BEER_SET.bench.apart + 1),
    );
    expect(alone.length).toBeLessThanOrEqual(guests.length * 0.05);
    // in different clothes
    expect(FESTIVAL_PEOPLE_REPEATS.filter((r) => /^guest-\d+$/.test(r.name) && r.at.length > 0).length).toBeGreaterThan(
      1,
    );
    const seats = new Set<string>();
    for (const { at, bounds } of guests) {
      // on a bench of a set: beside its table (turned along the tent), facing it
      const set = sets.find(
        (s) =>
          Math.abs(Math.abs(at.x - s.x) - BEER_SET.bench.apart) < 0.01 && Math.abs(at.z - s.z) < BEER_SET.table.w / 2,
      );
      expect(set).toBeDefined();
      if (!set) continue;
      const facing = { x: Math.sin(at.turn ?? 0), z: Math.cos(at.turn ?? 0) };
      expect(facing.x * Math.sign(set.x - at.x)).toBeCloseTo(1, 5);
      // sitting: the head well below a standing person's, above the table
      expect(bounds.max.y - FESTIVAL_FLOOR).toBeGreaterThan(TABLE_HEIGHT + 30);
      expect(bounds.max.y - FESTIVAL_FLOOR).toBeLessThan(150);
      const key = `${Math.round(at.x)},${Math.round(at.z)}`;
      expect(seats.has(key)).toBe(false);
      seats.add(key);
    }
  });

  it("puts a drink in front of each guest (and only there): beer, cola, spezi and apple spritzer evenly", () => {
    const guests = people("guest-");
    const drinks = people("guest-drink-");
    expect(drinks.length).toBe(guests.length);
    const count = (kind: string): number => repeat(`guest-drink-${kind}`, FESTIVAL_PEOPLE_REPEATS).at.length;
    for (const kind of ["beer", "cola", "spezi", "apple"]) {
      expect(count(kind) / guests.length, kind).toBeGreaterThan(0.2);
      expect(count(kind) / guests.length, kind).toBeLessThan(0.3);
    }
    const sets = repeat("beer-set").at;
    for (const { at } of drinks) {
      // on a table (the table's top: y 0), in front of a guest
      expect(at.y).toBeCloseTo(0, 5);
      const set = sets.find(
        (s) => Math.abs(at.x - s.x) < BEER_SET.table.d / 2 && Math.abs(at.z - s.z) < BEER_SET.table.w / 2,
      );
      expect(set).toBeDefined();
      expect(guests.some((g) => Math.hypot(g.at.x - at.x, g.at.z - at.z) < 60)).toBe(true);
    }
  });

  it("puts food in front of some of the guests too: sausage with fries, half a chicken, a tray of fries", () => {
    const guests = people("guest-");
    const dishes = people("guest-dish-");
    expect(dishes.length / guests.length).toBeGreaterThan(0.25);
    expect(dishes.length / guests.length).toBeLessThan(0.6);
    for (const kind of ["sausage", "chicken", "fries"]) {
      expect(repeat(`guest-dish-${kind}`, FESTIVAL_PEOPLE_REPEATS).at.length, kind).toBeGreaterThan(0);
    }
    const sets = repeat("beer-set").at;
    const drinks = people("guest-drink-").map((d) => d.at);
    for (const { at } of dishes) {
      // on a table, in front of a guest, beside the guest's drink
      expect(at.y).toBeCloseTo(0, 5);
      expect(
        sets.some((s) => Math.abs(at.x - s.x) < BEER_SET.table.d / 2 && Math.abs(at.z - s.z) < BEER_SET.table.w / 2),
      ).toBe(true);
      expect(guests.some((g) => Math.hypot(g.at.x - at.x, g.at.z - at.z) < 50)).toBe(true);
      for (const d of drinks) expect(Math.hypot(d.x - at.x, d.z - at.z)).toBeGreaterThan(18);
    }
  });

  it("puts helpers behind the food counter and the bar, at the taps, before the chicken grill and by the dishwashers", () => {
    const serving = repeat("helper-serving", FESTIVAL_PEOPLE_REPEATS);
    const helpers = [...repeat("helper", FESTIVAL_PEOPLE_REPEATS).at, ...serving.at];
    expect(helpers.length).toBeGreaterThanOrEqual(8);
    // those serving at the counter and the bar with their hands down
    expect(serving.at.length).toBe(5);
    const hands = modelBounds(serving.parts.filter((p) => p.name.startsWith("helper-serving-hand-")));
    expect(hands.max.y - FESTIVAL_FLOOR).toBeLessThan(95);
    const stations: { name: string; b: Bounds; count: number }[] = [
      { name: "food counter", b: group("counter-"), count: 3 },
      { name: "bar", b: around(copies("bar-table")), count: 2 },
      { name: "taps", b: partBounds(part("bar-tap-counter")), count: 1 },
      { name: "chicken grill", b: group("kitchen-chicken-grill-"), count: 1 },
      { name: "dishwashers", b: group("dish-trailer-dishwasher-2"), count: 1 },
    ];
    for (const station of stations) {
      const near = helpers.filter((h) => {
        const dx = Math.max(station.b.min.x - h.x, 0, h.x - station.b.max.x);
        const dz = Math.max(station.b.min.z - h.z, 0, h.z - station.b.max.z);
        if (Math.hypot(dx, dz) > (station.name === "dishwashers" ? 120 : 50)) return false;
        // facing it: its front (+z as built) towards the station
        const facing = { x: Math.sin(h.turn ?? 0), z: Math.cos(h.turn ?? 0) };
        const middle = { x: (station.b.min.x + station.b.max.x) / 2, z: (station.b.min.z + station.b.max.z) / 2 };
        const to =
          dx + dz > 0 ? { x: Math.sign(middle.x - h.x) * dx, z: Math.sign(middle.z - h.z) * dz } : { x: 0, z: 0 };
        return facing.x * to.x + facing.z * to.z > 0;
      });
      expect(near.length, station.name).toBeGreaterThanOrEqual(station.count);
    }
    // standing clear of the counters, tables, taps, fridges and kitchen things (their arms may reach over)
    const keepClear = [
      group("counter-"),
      ...copies("bar-table"),
      ...copies("white-table"),
      group("bar-tap-"),
      group("bar-fridge-"),
      group("bar-crate-"),
      group("bar-keg-"),
      group("bar-glass-washer"),
      group("kitchen-grill-"),
      group("kitchen-fryer-"),
      group("kitchen-fridge-"),
      group("kitchen-chicken-grill-"),
      group("kitchen-gas-"),
      group("chair-"),
    ];
    const room = 18;
    for (const h of helpers) {
      const foot = { min: { x: h.x - room, y: 0, z: h.z - room }, max: { x: h.x + room, y: 0, z: h.z + room } };
      for (const b of keepClear) expect(overlap(foot, b)).toBe(false);
    }
  });

  it("queues two customers before my register, one behind the other, facing it", () => {
    const queue = people("customer");
    expect(queue.length).toBe(2);
    const counterFront = partBounds(part("counter-tarp-front")).min.z;
    const mine = (box.min.x + box.max.x) / 2;
    const [first, second] = [...queue].sort((a, b) => b.at.z - a.at.z);
    for (const { at, bounds } of queue) {
      expect(Math.abs(at.x - mine)).toBeLessThan(30);
      expect(bounds.max.z).toBeLessThan(counterFront);
      expect(Math.cos(at.turn ?? 0)).toBeCloseTo(1, 5);
      // standing
      expect(bounds.max.y - FESTIVAL_FLOOR).toBeGreaterThan(150);
    }
    expect(counterFront - first.bounds.max.z).toBeLessThan(25);
    expect(first.at.z - second.at.z).toBeGreaterThan(50);
    expect(first.bounds.min.z).toBeGreaterThan(second.bounds.max.z - 5);
  });

  it("lets the grill's cook turn a sausage with his tongs now and then, behind the grill", () => {
    const { grill } = WORKER_ROUTES;
    const body = group("kitchen-grill-body");
    const stops = grill.moves.filter((m) => m.kind === "wait");
    expect(grill.moves.every((m) => m.kind === "wait")).toBe(true);
    for (const stop of stops) {
      if (stop.kind !== "wait") continue;
      // behind the grill, facing it
      expect(stop.at.z - body.max.z).toBeGreaterThan(10);
      expect(stop.at.z - body.max.z).toBeLessThan(40);
      expect(stop.at.x).toBeGreaterThan(body.min.x);
      expect(stop.at.x).toBeLessThan(body.max.x);
      expect(Math.cos(stop.face)).toBeCloseTo(-1, 5);
    }
    // working, then reaching with the tongs for the sausage, which turns over by half a turn each time
    const turn = stops.find((m) => m.kind === "wait" && m.what === "turn");
    if (turn?.kind !== "wait") throw new Error("no turning");
    expect(turn.pose).toBe("tongs");
    const start = grill.moves
      .slice(0, grill.moves.indexOf(turn))
      .reduce((t, m) => t + (m.kind === "wait" ? m.seconds : 0), 0);
    expect(sausageTurn(grill, start)).toBeCloseTo(0, 5);
    expect(sausageTurn(grill, start + turn.seconds / 2)).toBeCloseTo(Math.PI / 2, 5);
    expect(sausageTurn(grill, start + turn.seconds + 0.01)).toBeCloseTo(Math.PI, 5);
    expect(sausageTurn(grill, start + grill.seconds + turn.seconds + 0.01)).toBeCloseTo(2 * Math.PI, 5);
    // the turned sausage has grill marks on one side, so its turning shows
    expect(FESTIVAL_GRILL_SAUSAGE.parts.filter((p) => p.material === "charcoal").length).toBeGreaterThanOrEqual(2);
    expect(FESTIVAL_GRILL_SAUSAGE.axis.x).toBeGreaterThan(body.min.x);
    expect(FESTIVAL_GRILL_SAUSAGE.axis.x).toBeLessThan(body.max.x);
    // the tongs reach it: their tips by the sausage
    const tongs = WORKER_MODEL.tongs(grill).filter((p) => p.name.startsWith("worker-tongs-"));
    expect(tongs.length).toBe(2);
    const world = (q: Vec3): Vec3 => ({
      x: turn.at.x + q.x * Math.cos(turn.face) + q.z * Math.sin(turn.face),
      y: q.y,
      z: turn.at.z - q.x * Math.sin(turn.face) + q.z * Math.cos(turn.face),
    });
    for (const t of tongs) {
      if (t.kind !== "tube") throw new Error("tongs are tubes");
      const tip = world(t.points[t.points.length - 1]);
      const { axis } = FESTIVAL_GRILL_SAUSAGE;
      expect(Math.hypot(tip.x - axis.x, tip.y - axis.y)).toBeLessThan(6);
      expect(Math.abs(tip.z - axis.z)).toBeLessThan(10);
    }
  });

  it("lets the fryer's cook shake the basket now and then, and fetch new fries from the fridge", () => {
    const { fryer } = WORKER_ROUTES;
    const body = group("kitchen-fryer-body");
    const fridge = partBounds(part("kitchen-fridge-1-door"));
    const stops = fryer.moves.filter((m) => m.kind === "wait");
    const at = (what: string): (typeof stops)[number] => {
      const found = stops.find((m) => m.kind === "wait" && m.what === what);
      if (!found) throw new Error(`no ${what}`);
      return found;
    };
    const fry = at("fry");
    const shake = at("shake");
    const fetch = at("fridge");
    if (fry.kind !== "wait" || shake.kind !== "wait" || fetch.kind !== "wait") throw new Error("no stops");
    // at the fryer, behind it, facing it
    expect(fry.at.z - body.max.z).toBeGreaterThan(10);
    expect(fry.at.z - body.max.z).toBeLessThan(40);
    expect(Math.cos(fry.face)).toBeCloseTo(-1, 5);
    // at the fridge, before its door, facing it; coming back with the fries
    expect(fridge.min.z - fetch.at.z).toBeGreaterThan(15);
    expect(fridge.min.z - fetch.at.z).toBeLessThan(45);
    expect(Math.cos(fetch.face)).toBeCloseTo(1, 5);
    expect(fetch.carry).toEqual(["fries"]);
    expect(fryer.moves.some((m) => m.kind === "walk" && m.carry.includes("fries"))).toBe(true);
    // the basket lifted and shaken only while shaking
    let shook = false;
    for (let t = 0; t < fryer.seconds; t += 0.05) {
      const state = waiterAt(fryer, t);
      const lift = basketLift(fryer, t);
      if (state.stop !== "shake") expect(lift).toBe(0);
      else if (lift > 0) shook = true;
      expect(lift).toBeLessThan(15);
    }
    expect(shook).toBe(true);
    expect(FESTIVAL_FRYER_BASKET.some((p) => p.name.startsWith("kitchen-fryer-basket-"))).toBe(true);
    // walking clear of the white tables, the grill, the fryer and the fridges
    const keepClear = [
      ...copies("white-table"),
      group("kitchen-grill-"),
      group("kitchen-fryer-body"),
      group("kitchen-fridge-"),
    ];
    for (const q of walkedPoints(fryer)) {
      for (const b of keepClear) {
        const inside = q.x > b.min.x - 18 && q.x < b.max.x + 18 && q.z > b.min.z - 18 && q.z < b.max.z + 18;
        expect(inside, `fryer cook at ${q.x.toFixed(0)},${q.z.toFixed(0)}`).toBe(false);
      }
    }
  });

  it("sends waiters round: to a guest for the order, to a register, to the bar and the counter, back to the guest", () => {
    expect(WAITER_ROUTES.length).toBeGreaterThanOrEqual(3);
    const registers = repeat("waiter-register").at;
    const barFront = partBounds(part("bar-tarp-front")).max.x;
    const counterFront = partBounds(part("counter-tarp-front")).min.z;
    const guests = people("guest-");
    const pickups = new Set<string>();
    for (const route of WAITER_ROUTES) {
      // round after round, each starting with an order
      const stops = route.moves.filter((m) => m.kind === "wait" && m.what !== "queue");
      const starts = stops.flatMap((m, i) => (m.kind === "wait" && m.what === "order" ? [i] : []));
      expect(starts.length).toBeGreaterThanOrEqual(2);
      expect(starts[0]).toBe(0);
      for (const [n, from] of starts.entries()) {
        const round = stops.slice(from, starts[n + 1] ?? stops.length);
        // first at the guest's table (a guest sits there), then at one of the waiters' registers
        const [order, register] = round;
        if (order.kind !== "wait" || register.kind !== "wait") throw new Error("no stops");
        expect(guests.some(({ at }) => Math.hypot(at.x - order.at.x, at.z - order.at.z) < 150)).toBe(true);
        expect(register.what).toBe("register");
        expect(registers.some((r) => Math.hypot(r.x - register.at.x, r.z - register.at.z) < 80)).toBe(true);
        // then to fetch the drinks at the bar and/or the food at the counter, then back to the same guest
        const fetches = round.slice(2, -1);
        expect(fetches.length).toBeGreaterThanOrEqual(1);
        for (const fetch of fetches) {
          if (fetch.kind !== "wait") continue;
          pickups.add(fetch.what);
          if (fetch.what === "drinks") expect(fetch.at.x - barFront).toBeLessThan(60);
          else {
            expect(fetch.what).toBe("food");
            expect(counterFront - fetch.at.z).toBeLessThan(60);
          }
        }
        const serve = round[round.length - 1];
        if (serve.kind !== "wait") throw new Error("no serving");
        expect(serve.what).toBe("serve");
        expect(serve.at).toEqual(order.at);
        expect(serve.carry.length).toBeGreaterThan(0);
        // carrying nothing before fetching
        expect(order.carry).toEqual([]);
        expect(register.carry).toEqual([]);
      }
    }
    // between them they fetch both drinks and food
    expect(pickups).toEqual(new Set(["drinks", "food"]));
  });

  it("shares the two registers: never two at one, the other one if it is busy, waiting behind them if both are", () => {
    const registers = repeat("waiter-register").at.length;
    expect(registers).toBe(2);
    const total = Math.max(...WAITER_ROUTES.map((r) => r.seconds));
    for (const route of WAITER_ROUTES) expect(route.seconds).toBeCloseTo(total, 5);
    // on the shared clock, each waiter `offset` seconds into its route
    const step = 0.1;
    let queued = 0;
    for (let t = 0; t < total; t += step) {
      const states = WAITER_ROUTES.map((route) => waiterAt(route, t + route.offset));
      const at = states.filter((st) => st.stop === "register").map((st) => st.register);
      expect(new Set(at).size, `at ${t.toFixed(1)}`).toBe(at.length);
      // waiting only while both are busy
      if (states.some((st) => st.stop === "queue")) {
        queued += 1;
        expect(at.length, `waiting at ${t.toFixed(1)}`).toBeGreaterThanOrEqual(1);
      }
    }
    // sometimes both are busy: then one waits a while behind them
    expect(queued * step).toBeGreaterThan(2);
    // not always the same register: most waiters use both over their rounds (one busy, they take the other)
    const both = WAITER_ROUTES.filter(
      (route) =>
        new Set(route.moves.flatMap((m) => (m.kind === "wait" && m.what === "register" ? [m.register] : []))).size ===
        2,
    );
    expect(both.length).toBeGreaterThanOrEqual(WAITER_ROUTES.length / 2);
  });

  it("walks the waiters along the aisles, through no table, bench, bar or counter", () => {
    const keepClear = [
      ...copies("beer-set"),
      ...copies("bar-table"),
      ...copies("white-table"),
      group("bar-end-"),
      group("counter-"),
      group("table-"),
      group("return-table-"),
      group("dish-trailer-"),
    ];
    // a person takes up about this much room round the middle
    const room = 20;
    // every point inside one (collected, then checked at once: many points, many tables)
    const inside: string[] = [];
    for (const route of WAITER_ROUTES) {
      for (const q of walkedPoints(route)) {
        for (const b of keepClear) {
          if (q.x > b.min.x - room && q.x < b.max.x + room && q.z > b.min.z - room && q.z < b.max.z + room) {
            inside.push(`${route.name} at ${q.x.toFixed(0)},${q.z.toFixed(0)}`);
          }
        }
      }
    }
    expect(inside).toEqual([]);
  });

  it("moves a waiter along the route at walking speed, round and round, legs swinging only while walking", () => {
    for (const route of WAITER_ROUTES) {
      expect(route.seconds).toBeGreaterThan(0);
      const first = route.moves[0];
      if (first.kind !== "wait") throw new Error("a route starts at a stop");
      expect(waiterAt(route, 0)).toMatchObject({ x: first.at.x, z: first.at.z, walking: false });
      // round and round
      for (const t of [0, 3.3, 17.8, 41]) {
        const a = waiterAt(route, t);
        const b = waiterAt(route, t + route.seconds);
        expect(b.x).toBeCloseTo(a.x, 5);
        expect(b.z).toBeCloseTo(a.z, 5);
      }
      // never faster than walking, and walking the whole way in the time
      const step = 0.1;
      for (let t = 0; t < route.seconds; t += step) {
        const a = waiterAt(route, t);
        const b = waiterAt(route, t + step);
        expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThanOrEqual(WALK.speed * step + 0.01);
        // facing where it walks
        if (a.walking && b.walking && Math.hypot(b.x - a.x, b.z - a.z) > 1) {
          expect(Math.sin(a.heading) * (b.x - a.x) + Math.cos(a.heading) * (b.z - a.z)).toBeGreaterThan(0);
        }
      }
    }
  });

  it("logs the waiter in at the register: her right hand on its NFC reader first, then on its screen", () => {
    const registers = repeat("waiter-register").at;
    const nfc = partBounds(BOX_PARTS.find((p) => p.name === "nfc-mark") ?? BOX_PARTS[0]);
    const screen = partBounds(BOX_PARTS.find((p) => p.name === "screen") ?? BOX_PARTS[0]);
    for (const route of WAITER_ROUTES) {
      for (const [i, stop] of route.moves.entries()) {
        if (stop.kind !== "wait" || stop.what !== "register") continue;
        const c = stop.register ?? -1;
        const register = registers[c];
        expect(Math.abs(register.x - stop.at.x)).toBeLessThan(40);
        expect(register.z).toBeLessThan(stop.at.z);
        // the targets, seen from the waiter (facing its heading), are the reader's top and the screen's face
        const world = (q: Vec3): Vec3 => ({
          x: stop.at.x + q.x * Math.cos(stop.face) + q.z * Math.sin(stop.face),
          y: q.y,
          z: stop.at.z - q.x * Math.sin(stop.face) + q.z * Math.cos(stop.face),
        });
        const { nfc: reach, screen: tap } = route.reach[c];
        const reader = world(reach);
        expect(reader.x).toBeGreaterThan(register.x + nfc.min.x - 1);
        expect(reader.x).toBeLessThan(register.x + nfc.max.x + 1);
        expect(reader.y).toBeGreaterThan(register.y + nfc.max.y - 1);
        const touch = world(tap);
        expect(touch.x).toBeGreaterThan(register.x + screen.min.x);
        expect(touch.x).toBeLessThan(register.x + screen.max.x);
        // the right hand (at -x as built) on them; the reader on her right
        expect(reach.x).toBeLessThan(0);
        for (const target of [reach, tap]) {
          const hand = modelBounds(waiterReach(target).filter((p) => p.name === "waiter-hand-1"));
          const middle = {
            x: (hand.min.x + hand.max.x) / 2,
            y: (hand.min.y + hand.max.y) / 2,
            z: (hand.min.z + hand.max.z) / 2,
          };
          expect(Math.hypot(middle.x - target.x, middle.y - target.y, middle.z - target.z)).toBeLessThan(6);
        }
        // first the reader, then the screen
        const arrive = startOf(route, i);
        expect(waiterAt(route, arrive + stop.seconds * 0.25).pose).toBe(`nfc-${c + 1}`);
        expect(waiterAt(route, arrive + stop.seconds * 0.75).pose).toBe(`type-${c + 1}`);
      }
    }
  });

  it("lets the waiters' arms hang down unless they carry something, a black band on the right wrist", () => {
    const hands = (parts: readonly BoxPart[]): Bounds =>
      modelBounds(parts.filter((p) => p.name.startsWith("waiter-hand-")));
    expect(hands(WAITER_MODEL.arms.down).max.y - FESTIVAL_FLOOR).toBeLessThan(95);
    expect(hands(WAITER_MODEL.arms.carry).min.z).toBeGreaterThan(20);
    for (const route of WAITER_ROUTES) {
      for (let t = 0; t < route.seconds; t += 0.5) {
        const state = waiterAt(route, t);
        if (state.pose.startsWith("nfc-") || state.pose.startsWith("type-")) continue;
        expect(state.pose).toBe(state.carry.length > 0 ? "carry" : "down");
      }
    }
    // the band on every arm pose's right arm, by the hand
    const reach = WAITER_ROUTES[0].reach[0];
    for (const arms of [
      WAITER_MODEL.arms.down,
      WAITER_MODEL.arms.carry,
      waiterReach(reach.nfc),
      waiterReach(reach.screen),
    ]) {
      const band = arms.find((p) => p.name === "waiter-band");
      if (!band) throw new Error("no wrist band");
      expect(band.material).toBe("black");
      const b = partBounds(band);
      const hand = modelBounds(arms.filter((p) => p.name === "waiter-hand-1"));
      const other = modelBounds(arms.filter((p) => p.name === "waiter-hand-2"));
      // by the right hand, not the left
      const bandX = (b.min.x + b.max.x) / 2;
      expect(Math.abs(bandX - (hand.min.x + hand.max.x) / 2)).toBeLessThan(
        Math.abs(bandX - (other.min.x + other.max.x) / 2),
      );
      expect(
        Math.hypot(
          (b.min.x + b.max.x) / 2 - (hand.min.x + hand.max.x) / 2,
          (b.min.y + b.max.y) / 2 - (hand.min.y + hand.max.y) / 2,
          (b.min.z + b.max.z) / 2 - (hand.min.z + hand.max.z) / 2,
        ),
      ).toBeLessThan(10);
    }
  });

  it("dresses the waiters all in black with a black apron, women in skirts and men in trousers, legs swinging at the hips", () => {
    const dress = (parts: readonly BoxPart[]): Set<string> =>
      new Set(parts.filter((p) => !["skin", "hair", "hairBlond"].includes(p.material)).map((p) => p.material));
    for (const model of [WAITER_MODEL, WAITER_MAN_MODEL]) {
      expect(dress([...model.body, ...model.arms.down, ...model.legs.flatMap((l) => l.parts)])).toEqual(
        new Set(["black"]),
      );
      expect(model.body.some((p) => p.name.endsWith("-apron"))).toBe(true);
      expect(model.legs.length).toBe(2);
      for (const leg of model.legs) {
        const b = modelBounds(leg.parts);
        // hanging from the hip down to the floor
        expect(b.max.y).toBeCloseTo(leg.hip.y, 0);
        expect(b.min.y).toBeCloseTo(FESTIVAL_FLOOR, 1);
      }
    }
    // the women in skirts, the men in trousers (their legs in them)
    expect(WAITER_MODEL.body.some((p) => p.name.endsWith("-skirt"))).toBe(true);
    expect(WAITER_MAN_MODEL.body.some((p) => p.name.endsWith("-skirt"))).toBe(false);
    expect(WAITER_MAN_MODEL.legs.every((l) => l.parts.some((p) => p.material === "black" && p.kind === "tube"))).toBe(
      true,
    );
    // both among the waiters walking their rounds
    const waiters = FESTIVAL_WALKERS.filter((w) => WAITER_ROUTES.includes(w.route as (typeof WAITER_ROUTES)[number]));
    expect(waiters.some((w) => w.body === WAITER_MODEL.body)).toBe(true);
    expect(waiters.some((w) => w.body === WAITER_MAN_MODEL.body)).toBe(true);
    const hands = modelBounds(WAITER_MODEL.arms.carry.filter((p) => p.name.startsWith("waiter-hand-")));
    for (const carried of [WAITER_MODEL.carry.drinks, WAITER_MODEL.carry.food]) {
      const b = modelBounds(carried);
      expect(carried.length).toBeGreaterThan(0);
      // held in front, at the hands' height
      expect(b.min.z).toBeGreaterThan(0);
      expect(Math.abs(b.min.y - hands.min.y)).toBeLessThan(15);
    }
    expect(WAITER_MODEL.carry.drinks.some((p) => p.name.includes("-glass"))).toBe(true);
  });
});
