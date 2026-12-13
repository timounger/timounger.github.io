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
  FESTIVAL_CASHIER,
  FESTIVAL_FIGURE_REPEATS,
  FESTIVAL_MUSICIANS,
  FESTIVAL_PEOPLE_REPEATS,
  FESTIVAL_WALKERS,
  WAITER_MODEL,
  WAITER_MAN_MODEL,
  WAITER_ROUTES,
  WALK,
  WORKER_MODEL,
  WORKER_ROUTES,
  basketLift,
  nearBand,
  sausageTurn,
  waiterAt,
  waiterReach,
  type BandPlayer,
  type FigureRepeat,
  type Round,
} from "./festival-people";
import {
  BEER_SET,
  FESTIVAL_FLOOR,
  FESTIVAL_FRYER_BASKET,
  FESTIVAL_GRILL_SAUSAGE,
  FESTIVAL_PARTS,
  floorRise,
  TABLE_HEIGHT,
} from "./festival-scene";
import { copies, group, overlap, part, repeat } from "./festival-test-helpers";
import { armPose, type PersonFigure } from "./person-model";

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
 * The band's players of an instrument (each drawn from their own file): what
 * they are drawn as until their file is there (alike for all of them: the
 * first's) and where they sit.
 *
 * @param kind - the instrument
 * @returns their parts and seats
 */
function band(kind: string): { parts: readonly BoxPart[]; at: { x: number; y: number; z: number; turn?: number }[] } {
  const own = FESTIVAL_MUSICIANS.filter((m) => m.kind === kind);
  return { parts: own.length > 0 ? [...own[0].parts, ...own[0].held] : [], at: own.map((m) => m.at) };
}

/**
 * The one player of the band doing something (the drummer, the conductor …).
 *
 * @param kind - what they play or do
 * @returns them
 */
function player(kind: string): BandPlayer {
  const found = FESTIVAL_MUSICIANS.filter((m) => m.kind === kind);
  expect(found.length, kind).toBe(1);
  return found[0];
}

/**
 * Where a player of the band is drawn (their simple shapes and what they hold) in the scene.
 *
 * @param m - the player
 * @returns the bounds
 */
function placedBounds(m: BandPlayer): Bounds {
  return copies("player", [{ name: "player", parts: [...m.parts, ...m.held], at: [m.at] }])[0];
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
  it("has the whole band played by its own players, each drawn from their own file", () => {
    const players = (kind: string): string[] =>
      FESTIVAL_MUSICIANS.filter((m) => m.kind === kind)
        .map((m) => m.figure.file)
        .sort();
    const expected: Record<string, string[]> = {
      flute: ["julia", "maren", "monja"],
      clarinet: ["annalena", "christiane", "ina", "kathrin", "luisa", "stefan", "tanja", "uteClarinet"],
      saxophone: ["alicia", "carolin", "elke", "eva", "kim", "pia", "steffenSax"],
      baritoneSax: ["steffi"],
      flugelhorn: ["achim", "andreas", "daniel", "eckhard", "steffenFlugel", "timo"],
      trumpet: ["dennis", "maex", "matthiasG", "matthiasW", "sofie"],
      horn: ["markusHorn", "robin"],
      trombone: ["marcel", "martin"],
      tenorHorn: ["florian", "markusB", "markusS", "steffenTenor"],
      tuba: ["guenter", "hans", "markus"],
      drums: ["felix"],
      xylophone: ["matthias"],
      timpani: ["christoph"],
      cymbals: ["alexander"],
      bassDrum: ["maxi"],
      conductor: ["dirigentin"],
    };
    for (const [kind, files] of Object.entries(expected)) expect(players(kind), kind).toEqual([...files].sort());
    expect(FESTIVAL_MUSICIANS.length).toBe(Object.values(expected).flat().length);
    // each once, and none of the band drawn a second time from simple shapes
    expect(new Set(FESTIVAL_MUSICIANS.map((m) => m.figure.file)).size).toBe(FESTIVAL_MUSICIANS.length);
    expect(FESTIVAL_PEOPLE_REPEATS.filter((r) => /^(musician-|drummer|timpanist|conductor)/.test(r.name))).toEqual([]);
    // all in the band's uniform, the conductor too
    for (const m of FESTIVAL_MUSICIANS) {
      expect(m.figure.dress.Jacket, m.figure.file).toBe("uniform");
      expect(m.figure.dress.Vest, m.figure.file).toBe("vestRed");
    }
    // the clarinet held with the left hand above the right, both on it, slanting down to over the knees
    for (const m of FESTIVAL_MUSICIANS.filter((p) => p.kind === "clarinet")) {
      const body = m.held.find((p) => p.name.endsWith("-instrument-body"));
      if (body?.kind !== "tube") throw new Error("the clarinet's body is a tube");
      const [top, end] = body.points;
      expect(top.y - end.y).toBeGreaterThan(38);
      expect(end.z - top.z).toBeGreaterThan(20);
      const [right, left] = armPose(m.parts);
      expect(left.hand.y).toBeGreaterThan(right.hand.y + 8);
      for (const { hand } of [right, left]) {
        // how far the hand is off the clarinet's axis
        const along = { x: end.x - top.x, y: end.y - top.y, z: end.z - top.z };
        const to = { x: hand.x - top.x, y: hand.y - top.y, z: hand.z - top.z };
        const t = (to.x * along.x + to.y * along.y + to.z * along.z) / (along.x ** 2 + along.y ** 2 + along.z ** 2);
        expect(t).toBeGreaterThan(0.15);
        expect(t).toBeLessThan(0.85);
        const off = Math.hypot(to.x - t * along.x, to.y - t * along.y, to.z - t * along.z);
        expect(off).toBeLessThan(4);
      }
    }
    // the oval tenor horn: the right hand on the levers' pads from behind (the player's side), the left holding
    // the oval
    for (const m of FESTIVAL_MUSICIANS.filter((p) => p.kind === "tenorHorn")) {
      const pads = modelBounds(m.held.filter((p) => /-instrument-lever-\d+-pad$/.test(p.name)));
      const oval = m.held.find((p) => p.name.endsWith("-instrument-oval"));
      if (oval?.kind !== "tube") throw new Error("the tenor horn's oval is a tube");
      const [right, left] = armPose(m.parts);
      const middle = {
        x: (pads.min.x + pads.max.x) / 2,
        y: (pads.min.y + pads.max.y) / 2,
        z: (pads.min.z + pads.max.z) / 2,
      };
      expect(
        Math.hypot(right.hand.x - middle.x, right.hand.y - middle.y, right.hand.z - middle.z),
        m.figure.file,
      ).toBeLessThan(6);
      expect(right.hand.z, m.figure.file).toBeLessThan(pads.min.z);
      const nearest = Math.min(
        ...oval.points.map((q) => Math.hypot(left.hand.x - q.x, left.hand.y - q.y, left.hand.z - q.z)),
      );
      expect(nearest, m.figure.file).toBeLessThan(6);
    }
    // the wind players on the chairs' seats, the mouthpiece at their mouth (in front of the face); the others
    // blow nothing
    const chair = repeat("stage-chair");
    const seat = partBounds(part("stage-chair-seat", chair.parts)).max.y;
    const back = partBounds(part("stage-chair-back", chair.parts)).max.z;
    const percussion = ["drums", "xylophone", "timpani", "cymbals", "bassDrum", "conductor"];
    for (const m of FESTIVAL_MUSICIANS) {
      if (percussion.includes(m.kind)) {
        expect(m.mouth, m.figure.file).toBeUndefined();
        continue;
      }
      expect(m.sits?.seat, m.figure.file).toBeCloseTo(seat, 5);
      expect(m.sits?.back, m.figure.file).toBeCloseTo(back, 5);
      const { mouth } = m;
      if (!mouth) throw new Error(`${m.figure.file} blows no instrument`);
      const instrument = modelBounds(m.held);
      expect(mouth.y, m.figure.file).toBeGreaterThan(seat + 50);
      expect(mouth.z, m.figure.file).toBeGreaterThan(0);
      for (const axis of ["x", "y", "z"] as const) {
        expect(mouth[axis], `${m.figure.file} ${axis}`).toBeGreaterThan(instrument.min[axis] - 3);
        expect(mouth[axis], `${m.figure.file} ${axis}`).toBeLessThan(instrument.max[axis] + 3);
      }
    }
  });

  it("puts the timpani beside the xylophone, lying, Christoph standing behind it with a mallet in each hand", () => {
    const deck = partBounds(part("stage-deck"));
    const kit = group("stage-drums-");
    const xylophone = group("stage-xylophone-");
    const timpani = group("stage-timpani-");
    // beyond the xylophone from the kit (on the hall's right), in line with it, clear of it and of the linden tree
    expect(timpani.min.x).toBeGreaterThan(xylophone.max.x);
    expect(timpani.min.x - xylophone.max.x).toBeLessThan(150);
    expect(Math.abs((timpani.min.z + timpani.max.z) / 2 - (kit.min.z + kit.max.z) / 2)).toBeLessThan(20);
    expect(timpani.min.y).toBeCloseTo(deck.max.y, 0);
    for (const tree of FESTIVAL_PARTS.filter((p) => p.name.startsWith("stage-linden-")).map(partBounds)) {
      expect(overlap(timpani, tree)).toBe(false);
    }
    // a copper kettle lying (its head on top, white), on three legs, the head about 84 cm high
    expect(part("stage-timpani-kettle").material).toBe("brass");
    const head = partBounds(part("stage-timpani-head"));
    expect(part("stage-timpani-head").material).toBe("sumupWhite");
    expect(head.max.y - deck.max.y).toBeGreaterThan(75);
    expect(head.max.y - deck.max.y).toBeLessThan(95);
    expect(head.max.x - head.min.x).toBeGreaterThan(60);
    expect(FESTIVAL_PARTS.filter((p) => /^stage-timpani-leg-\d$/.test(p.name)).length).toBe(3);
    // Christoph behind it, facing the hall, standing on the stage, clear of it and of the xylophone's player
    const timpanist = player("timpani");
    expect(timpanist.figure.file).toBe("christoph");
    expect(timpanist.sits).toBeUndefined();
    expect(Math.cos(timpanist.at.turn ?? 0)).toBeCloseTo(1, 5);
    // his body only: the mallets rest on the drum
    const standing = copies("timpanist", [{ name: "timpanist", parts: timpanist.parts, at: [timpanist.at] }])[0];
    expect(standing.min.y).toBeCloseTo(deck.max.y, 0);
    expect(overlap(standing, timpani)).toBe(false);
    expect(overlap(standing, placedBounds(player("xylophone")))).toBe(false);
    expect((standing.min.z + standing.max.z) / 2).toBeLessThan(timpani.min.z);
    expect(timpanist.at.x).toBeGreaterThan(timpani.min.x);
    expect(timpanist.at.x).toBeLessThan(timpani.max.x);
    expect(standing.max.x).toBeLessThan(deck.max.x - 40);
    // each mallet from a hand to its felt head, the heads resting on the drum's head
    const hands = armPose(timpanist.parts).map((arm) => arm.hand);
    for (const k of [1, 2]) {
      const stick = timpanist.held.find((p) => p.name === `timpanist-mallet-${k}`);
      const felt = timpanist.held.find((p) => p.name === `timpanist-mallet-head-${k}`);
      if (stick?.kind !== "tube" || !felt) throw new Error(`mallet ${k} has a stick and a head`);
      const grip = stick.points[0];
      expect(Math.min(...hands.map((h) => Math.hypot(h.x - grip.x, h.y - grip.y, h.z - grip.z)))).toBeLessThan(4);
      expect(Math.hypot(...(["x", "y", "z"] as const).map((a) => stick.points[1][a] - grip[a]))).toBeGreaterThan(25);
      const placed = copies("felt", [{ name: "felt", parts: [felt], at: [timpanist.at] }])[0];
      const middle = { x: (placed.min.x + placed.max.x) / 2, z: (placed.min.z + placed.max.z) / 2 };
      const r = (head.max.x - head.min.x) / 2;
      const off = Math.hypot(middle.x - (head.min.x + head.max.x) / 2, middle.z - (head.min.z + head.max.z) / 2);
      expect(off).toBeLessThan(r - 3);
      expect(placed.min.y - head.max.y).toBeGreaterThan(-0.5);
      expect(placed.min.y - head.max.y).toBeLessThan(2);
    }
  });

  it("seats a band on the stage: every chair taken, all facing the conductor on her podium", () => {
    const chairs = repeat("stage-chair").at;
    const musicians = FESTIVAL_MUSICIANS.filter((m) => m.sits?.back !== undefined);
    expect(musicians.length).toBeGreaterThan(chairs.length / 2);
    // no empty chairs: only those taken stand; in the last row the tubas on the hall's left, the tenor horns and
    // the trombones at its right end, a gap between them (before the drum kit)
    expect(musicians.length).toBe(chairs.length);
    const rostrum = partBounds(part("stage-podium"));
    const middle = { x: (rostrum.min.x + rostrum.max.x) / 2, z: (rostrum.min.z + rostrum.max.z) / 2 };
    const far = (at: { x: number; z: number }): number => Math.hypot(at.x - middle.x, at.z - middle.z);
    const lastRow = chairs.filter((c) => far(c) > Math.max(...chairs.map(far)) - 20).sort((a, b) => a.x - b.x);
    expect(lastRow.length).toBe(9);
    const gaps = lastRow.slice(1).map((c, i) => Math.hypot(c.x - lastRow[i].x, c.z - lastRow[i].z));
    expect(gaps.filter((gap) => gap > 100).length).toBe(1);
    expect(gaps[2]).toBeGreaterThan(300);
    const kindAt = (c: { x: number; z: number }): string | undefined =>
      FESTIVAL_MUSICIANS.find((m) => Math.abs(m.at.x - c.x) < 0.01 && Math.abs(m.at.z - c.z) < 0.01)?.kind;
    expect(lastRow.map(kindAt)).toEqual([
      "tuba",
      "tuba",
      "tuba",
      "tenorHorn",
      "tenorHorn",
      "tenorHorn",
      "tenorHorn",
      "trombone",
      "trombone",
    ]);
    // the right end of the row as far right of the middle as its last place: three places further than the left
    expect(lastRow[8].x - middle.x).toBeGreaterThan(middle.x - lastRow[0].x + 100);
    // each on a chair, turned like it (towards the podium)
    for (const { at } of musicians) {
      const chair = chairs.find((c) => Math.abs(c.x - at.x) < 0.01 && Math.abs(c.z - at.z) < 0.01);
      expect(chair).toBeDefined();
      expect(at.turn).toBeCloseTo(chair?.turn ?? NaN, 5);
      expect(at.y).toBeCloseTo(chair?.y ?? NaN, 5);
    }
    // playing woodwind and brass: flutes, clarinets, saxophones, flugelhorns, trumpets, a horn, trombones,
    // tenor horns, tubas
    const kinds = [
      "flute",
      "clarinet",
      "saxophone",
      "baritoneSax",
      "flugelhorn",
      "trumpet",
      "horn",
      "trombone",
      "tenorHorn",
      "tuba",
    ];
    for (const kind of kinds) {
      const r = band(kind);
      expect(r.at.length, kind).toBeGreaterThan(0);
      expect(r.parts.some((p) => p.name.startsWith(`musician-${kind}-instrument`))).toBe(true);
    }
    const instrumentOf = (kind: string): Bounds =>
      modelBounds(band(kind).parts.filter((p) => p.name.includes("-instrument")));
    const height = (b: Bounds): number => b.max.y - b.min.y;
    // drawn (until their files are there) in grey jackets, a red vest under them, a cord round the collar with two
    // thicker cords down the chest
    const drawn: [string, string][] = [
      ["flute", "musician-flute"],
      ["tuba", "musician-tuba"],
      ["drums", "drummer"],
      ["xylophone", "xylophonist"],
      ["timpani", "timpanist"],
      ["cymbals", "cymbalist"],
      ["bassDrum", "bass-drummer"],
      ["conductor", "conductor"],
    ];
    for (const [kind, name] of drawn) {
      const parts = band(kind).parts;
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
    // seated by rows: 4 clarinets and 3 flutes in front, then 4 clarinets and 7 saxophones, then a baritone
    // saxophone, 5 trumpets, 6 flugelhorns and 2 horns, at the back 3 tubas, 4 tenor horns and 2 trombones;
    // alike next to each other
    const podiumBox = partBounds(part("stage-podium"));
    const centre = { x: (podiumBox.min.x + podiumBox.max.x) / 2, z: (podiumBox.min.z + podiumBox.max.z) / 2 };
    const radiusOf = (q: { x: number; z: number }): number => Math.round(Math.hypot(q.x - centre.x, q.z - centre.z));
    const radii = [...new Set(chairs.map(radiusOf))].sort((a, b) => a - b);
    const angleOf = (q: { x: number; z: number }): number => Math.atan2(q.x - centre.x, centre.z - q.z);
    const seatsOf = (kind: string, row: number): number[] => {
      const inRow = chairs.filter((c) => radiusOf(c) === radii[row]).sort((a, b) => angleOf(a) - angleOf(b));
      return band(kind)
        .at.filter((q) => radiusOf(q) === radii[row])
        .map((q) => inRow.findIndex((c) => Math.abs(c.x - q.x) < 0.01 && Math.abs(c.z - q.z) < 0.01))
        .sort((a, b) => a - b);
    };
    const expected: [string, number, number][] = [
      ["flute", 0, 3],
      ["clarinet", 0, 4],
      ["clarinet", 1, 4],
      ["saxophone", 1, 7],
      ["baritoneSax", 2, 1],
      ["trumpet", 2, 5],
      ["flugelhorn", 2, 6],
      ["horn", 2, 2],
      ["trombone", 3, 2],
      ["tenorHorn", 3, 4],
      ["tuba", 3, 3],
    ];
    for (const [kind, row, count] of expected) {
      const seats = seatsOf(kind, row);
      expect(seats.length, `${kind} in row ${row + 1}`).toBe(count);
      // next to each other
      expect(seats[seats.length - 1] - seats[0], `${kind} in row ${row + 1}`).toBe(count - 1);
    }
    for (const kind of kinds) {
      const total = band(kind).at.length;
      expect(total, kind).toBe(expected.filter(([k]) => k === kind).reduce((sum, [, , n]) => sum + n, 0));
    }
    // in front the flutes beyond the clarinets, Monja on the outer chair; at the back the tubas, the tenor horns, the
    // trombones one after the other
    const after = (first: string, then: string, row: number): void => {
      expect(Math.max(...seatsOf(first, row)), `${first} before ${then}`).toBeLessThan(Math.min(...seatsOf(then, row)));
    };
    after("clarinet", "flute", 0);
    const monja = FESTIVAL_MUSICIANS.find((m) => m.figure.file === "monja");
    if (!monja) throw new Error("no Monja");
    const flutes = seatsOf("flute", 0);
    const front = chairs.filter((c) => radiusOf(c) === radii[0]).sort((a, b) => angleOf(a) - angleOf(b));
    expect(front.findIndex((c) => Math.abs(c.x - monja.at.x) < 0.01 && Math.abs(c.z - monja.at.z) < 0.01)).toBe(
      flutes[flutes.length - 1],
    );
    after("clarinet", "saxophone", 1);
    after("tuba", "tenorHorn", 3);
    after("tenorHorn", "trombone", 3);
    // the clarinets of the second row behind those of the first
    const mean = (list: number[]): number => list.reduce((sum, v) => sum + v, 0) / list.length;
    const clarinetAngles = (row: number): number[] =>
      band("clarinet")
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
    const sax = band("saxophone").parts;
    expect(sax.filter((p) => p.name.startsWith("musician-saxophone-instrument-key-")).length).toBeGreaterThanOrEqual(5);
    expect(sax.some((p) => p.name === "musician-saxophone-instrument-bell")).toBe(true);
    // the trombone's slide reaching far forward and down, held by the right hand; the horn's round body with its
    // bell turned back, the right hand in it
    const trombone = band("trombone");
    const slide = trombone.parts.find((p) => p.name === "musician-trombone-instrument-slide");
    if (slide?.kind !== "tube") throw new Error("the trombone's slide is a tube");
    const [slideFrom, slideEnd] = [slide.points[0], slide.points[slide.points.length - 1]];
    expect(slideEnd.z - instrumentOf("trombone").min.z).toBeGreaterThan(45);
    expect(slideEnd.y).toBeLessThan(slideFrom.y);
    const [tromboneRight] = armPose(trombone.parts);
    const along = { x: slideEnd.x - slideFrom.x, y: slideEnd.y - slideFrom.y, z: slideEnd.z - slideFrom.z };
    const to = {
      x: tromboneRight.hand.x - slideFrom.x,
      y: tromboneRight.hand.y - slideFrom.y,
      z: tromboneRight.hand.z - slideFrom.z,
    };
    const t = (to.x * along.x + to.y * along.y + to.z * along.z) / (along.x ** 2 + along.y ** 2 + along.z ** 2);
    expect(t).toBeGreaterThan(0.2);
    expect(t).toBeLessThan(1);
    expect(Math.hypot(to.x - t * along.x, to.y - t * along.y, to.z - t * along.z)).toBeLessThan(5);
    expect(trombone.parts.some((p) => p.name === "musician-trombone-instrument-bell")).toBe(true);
    const horn = band("horn");
    const hornBell = horn.parts.find((p) => p.name === "musician-horn-instrument-bell");
    expect(hornBell).toBeDefined();
    const [hornRight] = armPose(horn.parts);
    const bellBox = partBounds(hornBell as BoxPart);
    expect(hornRight.hand.x).toBeGreaterThan(bellBox.min.x - 3);
    expect(hornRight.hand.x).toBeLessThan(bellBox.max.x + 3);
    expect(hornRight.hand.z).toBeLessThan(bellBox.max.z + 3);
    expect(horn.parts.some((p) => p.name === "musician-horn-instrument-coil")).toBe(true);
    // the tubas at the back, the flutes in front
    const podiumMiddle = partBounds(part("stage-podium"));
    const distance = (kind: string): number => {
      const at = band(kind).at;
      const c = { x: (podiumMiddle.min.x + podiumMiddle.max.x) / 2, z: (podiumMiddle.min.z + podiumMiddle.max.z) / 2 };
      return Math.min(...at.map((q) => Math.hypot(q.x - c.x, q.z - c.z)));
    };
    expect(distance("tuba")).toBeGreaterThan(distance("flute"));
    // the drummer on his stool at the drum kit (no back to it), sticks in his hands
    const drummer = player("drums");
    const stool = partBounds(part("stage-drums-throne-seat"));
    const kit = group("stage-drums-");
    expect(drummer.at.x).toBeCloseTo((stool.min.x + stool.max.x) / 2, 5);
    expect(drummer.at.z).toBeCloseTo((stool.min.z + stool.max.z) / 2, 5);
    expect(drummer.sits?.seat).toBeCloseTo(stool.max.y - drummer.at.y, 5);
    expect(drummer.sits?.back).toBeUndefined();
    expect(Math.abs(placedBounds(drummer).min.y - kit.min.y)).toBeLessThan(2);
    expect(drummer.held.filter((p) => p.name.startsWith("drummer-stick-")).length).toBe(2);
    // beside the drum kit a xylophone, Matthias standing behind it, facing the hall, playing it with a mallet in
    // each hand
    const deck = partBounds(part("stage-deck"));
    const xylophone = group("stage-xylophone-");
    expect(
      Math.hypot(
        (xylophone.min.x + xylophone.max.x) / 2 - (kit.min.x + kit.max.x) / 2,
        (xylophone.min.z + xylophone.max.z) / 2 - (kit.min.z + kit.max.z) / 2,
      ),
    ).toBeLessThan(220);
    expect(overlap(xylophone, kit)).toBe(false);
    expect(xylophone.min.y).toBeCloseTo(deck.max.y, 0);
    // its wooden bars in two rows, the raised sharps behind the naturals, shorter towards the high end
    const naturals = FESTIVAL_PARTS.filter((p) => p.name.startsWith("stage-xylophone-bar-")).map(partBounds);
    const sharps = FESTIVAL_PARTS.filter((p) => p.name.startsWith("stage-xylophone-sharp-")).map(partBounds);
    expect(naturals.length).toBeGreaterThanOrEqual(15);
    expect(sharps.length).toBeGreaterThanOrEqual(10);
    const length = (b: Bounds): number => b.max.z - b.min.z;
    for (const row of [naturals, sharps]) {
      for (const [k, b] of row.entries()) {
        if (k > 0) expect(length(b)).toBeLessThan(length(row[k - 1]));
        expect(b.max.x - b.min.x).toBeLessThan(length(b) / 3);
      }
    }
    const barTop = Math.max(...naturals.map((b) => b.max.y));
    expect(barTop - deck.max.y).toBeGreaterThan(75);
    expect(barTop - deck.max.y).toBeLessThan(100);
    expect(Math.min(...sharps.map((b) => b.max.y))).toBeGreaterThan(barTop);
    expect(Math.min(...sharps.map((b) => b.min.z))).toBeGreaterThan(Math.min(...naturals.map((b) => b.min.z)));
    const xylophonist = player("xylophone");
    expect(xylophonist.figure.file).toBe("matthias");
    expect(xylophonist.sits).toBeUndefined();
    expect(Math.cos(xylophonist.at.turn ?? 0)).toBeCloseTo(1, 5);
    const standing = copies("xylophonist", [
      { name: "xylophonist", parts: xylophonist.parts, at: [xylophonist.at] },
    ])[0];
    expect(overlap(standing, xylophone)).toBe(false);
    expect(overlap(standing, kit)).toBe(false);
    expect((standing.min.z + standing.max.z) / 2).toBeLessThan(xylophone.min.z);
    expect(xylophonist.at.x).toBeGreaterThan(xylophone.min.x);
    expect(xylophonist.at.x).toBeLessThan(xylophone.max.x);
    expect(placedBounds(xylophonist).max.x).toBeLessThan(deck.max.x - 40);
    expect(standing.min.y).toBeCloseTo(deck.max.y, 0);
    // each mallet's stick from a hand to its head, the heads resting on bars
    const malletHands = armPose(xylophonist.parts).map((arm) => arm.hand);
    for (const k of [1, 2]) {
      const stick = xylophonist.held.find((p) => p.name === `xylophonist-mallet-${k}`);
      const head = xylophonist.held.find((p) => p.name === `xylophonist-mallet-head-${k}`);
      if (stick?.kind !== "tube" || !head) throw new Error(`mallet ${k} has a stick and a head`);
      const grip = stick.points[0];
      expect(
        Math.min(...malletHands.map((hand) => Math.hypot(hand.x - grip.x, hand.y - grip.y, hand.z - grip.z))),
      ).toBeLessThan(4);
      expect(Math.hypot(...(["x", "y", "z"] as const).map((a) => stick.points[1][a] - grip[a]))).toBeGreaterThan(25);
      const placed = copies("head", [{ name: "head", parts: [head], at: [xylophonist.at] }])[0];
      const middle = { x: (placed.min.x + placed.max.x) / 2, z: (placed.min.z + placed.max.z) / 2 };
      const under = [...naturals, ...sharps].find(
        (b) => b.min.x <= middle.x && middle.x <= b.max.x && b.min.z <= middle.z && middle.z <= b.max.z,
      );
      if (!under) throw new Error(`mallet ${k}'s head is over no bar`);
      expect(placed.min.y - under.max.y).toBeGreaterThan(-0.5);
      expect(placed.min.y - under.max.y).toBeLessThan(2);
    }
    // on the kit's other side, standing on the stage facing the hall (from the hall's left: Alexander, Maxi, the
    // kit, Matthias): the cymbals in front of the chest, a hand at each; the big drum on its legs before Maxi,
    // beaten with a mallet
    const cymbalist = player("cymbals");
    const bassDrummer = player("bassDrum");
    const bigDrum = group("stage-big-drum");
    for (const m of [cymbalist, bassDrummer]) {
      expect(m.sits, m.figure.file).toBeUndefined();
      expect(Math.cos(m.at.turn ?? 0), m.figure.file).toBeCloseTo(1, 5);
      const b = placedBounds(m);
      expect(b.min.y, m.figure.file).toBeCloseTo(deck.max.y, 0);
      expect(b.max.x, m.figure.file).toBeLessThan(kit.min.x);
      expect(kit.min.x - b.max.x, m.figure.file).toBeLessThan(200);
      expect(overlap(b, kit), m.figure.file).toBe(false);
      expect(b.min.x, m.figure.file).toBeGreaterThan(deck.min.x + 40);
    }
    expect(cymbalist.at.x).toBeLessThan(bassDrummer.at.x);
    expect(bassDrummer.at.x).toBeLessThan(kit.min.x);
    expect(xylophonist.at.x).toBeGreaterThan(kit.max.x);
    expect(overlap(placedBounds(cymbalist), placedBounds(bassDrummer))).toBe(false);
    expect(overlap(placedBounds(cymbalist), bigDrum)).toBe(false);
    const plates = cymbalist.held.filter((p) => /^cymbalist-cymbal-\d$/.test(p.name));
    expect(plates.length).toBe(2);
    const hands = armPose(cymbalist.parts);
    plates.forEach((plate, k) => {
      expect(plate.material).toBe("brass");
      const b = partBounds(plate);
      // upright, a good size, facing the other
      expect(b.max.y - b.min.y).toBeGreaterThan(30);
      expect(b.max.x - b.min.x).toBeLessThan(3);
      const middle = { x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2 };
      expect(
        Math.hypot(hands[k].hand.x - middle.x, hands[k].hand.y - middle.y, hands[k].hand.z - middle.z),
      ).toBeLessThan(6);
    });
    // Maxi does not carry the drum: it stands before him (as he faces the hall), his mallet at its right head
    expect(bassDrummer.held.some((p) => p.name.startsWith("bass-drummer-drum"))).toBe(false);
    const drumMiddle = {
      x: (bigDrum.min.x + bigDrum.max.x) / 2 - bassDrummer.at.x,
      z: (bigDrum.min.z + bigDrum.max.z) / 2 - bassDrummer.at.z,
    };
    expect(Math.abs(drumMiddle.x)).toBeLessThan(5);
    expect(drumMiddle.z).toBeGreaterThan(30);
    expect(drumMiddle.z).toBeLessThan(60);
    expect(overlap(placedBounds(bassDrummer), bigDrum)).toBe(true);
    const felt = bassDrummer.held.find((p) => p.name === "bass-drummer-felt");
    if (!felt) throw new Error("no mallet");
    const feltBox = partBounds(felt);
    const rightHead = partBounds(part("stage-big-drum-head-1"));
    expect(Math.abs(feltBox.max.x + bassDrummer.at.x - rightHead.min.x)).toBeLessThan(1.5);
    // the conductor standing on the podium, facing the band (away from the hall, -z), her baton raised
    const conductor = player("conductor");
    expect(conductor.sits).toBeUndefined();
    const podium = partBounds(part("stage-podium"));
    const { at } = conductor;
    expect(placedBounds(conductor).min.y).toBeCloseTo(podium.max.y, 1);
    expect(at.x).toBeGreaterThan(podium.min.x);
    expect(at.x).toBeLessThan(podium.max.x);
    expect(Math.cos(at.turn ?? 0)).toBeCloseTo(-1, 5);
    const baton = conductor.held.find((p) => p.name === "conductor-baton");
    if (baton?.kind !== "tube") throw new Error("no baton");
    expect(partBounds(baton).max.y - FESTIVAL_FLOOR).toBeGreaterThan(170);
    // in her right hand: facing +z (as built) a person's right is -x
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
    } // room between neighbors on a bench: their arms clear of each other
    for (const g of guests) {
      for (const o of guests) {
        if (o === g || Math.abs(o.at.x - g.at.x) > 0.01 || Math.abs(o.at.z - g.at.z) > 100) continue;
        const clear = o.bounds.min.z >= g.bounds.max.z || g.bounds.min.z >= o.bounds.max.z;
        expect(clear, `${g.at.z} ${o.at.z}`).toBe(true);
      }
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
    expect(serving.at.length).toBe(6);
    const hands = modelBounds(serving.parts.filter((p) => p.name.startsWith("helper-serving-hand-")));
    expect(hands.max.y - FESTIVAL_FLOOR).toBeLessThan(95);
    const stations: { name: string; b: Bounds; count: number }[] = [
      { name: "food counter", b: group("counter-"), count: 3 },
      { name: "bar", b: around(copies("bar-table")), count: 3 },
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
      ...copies("white-side-table"),
      group("bar-tap-"),
      group("bar-fridge-"),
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

  it("draws the guests and the customers from a few fixed templates of many looks, neighbors never alike", () => {
    const replacing = (pattern: RegExp): FigureRepeat[] =>
      FESTIVAL_FIGURE_REPEATS.filter((r) => r.replaces.some((name) => pattern.test(name)));
    const guests = replacing(/^guest-\d+$/);
    // every guest drawn once, at their seat on the bench, the hands on the table
    const seats = people("guest-").map((g) => g.at);
    const placed = guests.flatMap((r) => r.at.map((at) => ({ at, figure: r.figure })));
    expect(placed.length).toBe(seats.length);
    for (const seat of seats) {
      const here = placed.filter((p) => Math.hypot(p.at.x - seat.x, p.at.z - seat.z) < 1);
      expect(here.length).toBe(1);
      expect(Math.cos((here[0].at.turn ?? 0) - (seat.turn ?? 0))).toBeCloseTo(1, 5);
    }
    const tableTop = FESTIVAL_FLOOR + TABLE_HEIGHT;
    for (const r of guests) {
      expect(r.sits?.seat ?? 0).toBeGreaterThan(FESTIVAL_FLOOR + 30);
      expect(r.sits?.seat ?? Infinity).toBeLessThan(tableTop);
      for (const arm of r.arms) {
        expect(Math.abs(arm.hand.y - tableTop)).toBeLessThan(10);
        expect(arm.hand.z).toBeGreaterThan(20);
      }
    }
    // a few templates, each repeated: women and men, with glasses and without, bearded and not, faces and
    // hair of all kinds; their clothes in many colors, none in the staff's white shirt
    const looks = guests.map((r) => r.figure);
    expect(looks.length).toBeLessThanOrEqual(16);
    const files = new Set(looks.map((f) => f.file));
    expect(files.size).toBeGreaterThanOrEqual(8);
    expect([...files].filter((f) => f.startsWith("guestWoman")).length).toBeGreaterThanOrEqual(4);
    expect([...files].filter((f) => f.startsWith("guestMan")).length).toBeGreaterThanOrEqual(4);
    const has = (f: PersonFigure, material: string): boolean => material in f.dress;
    expect(looks.some((f) => has(f, "Frame"))).toBe(true);
    expect(looks.some((f) => !has(f, "Frame"))).toBe(true);
    expect(looks.some((f) => has(f, "Beard"))).toBe(true);
    const kinds = (material: string): number => new Set(looks.map((f) => f.dress[material])).size;
    expect(kinds("Shirt")).toBeGreaterThanOrEqual(6);
    expect(kinds("Pants")).toBeGreaterThanOrEqual(3);
    expect(kinds("Hair")).toBeGreaterThanOrEqual(6);
    for (const f of looks) expect(f.dress.Shirt, f.file).not.toBe("sumupWhite");
    // each look many times, but never two alike side by side or across the table
    for (const r of guests) expect(r.at.length).toBeGreaterThanOrEqual(5);
    for (const [i, a] of placed.entries()) {
      for (const b of placed.slice(i + 1)) {
        if (Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) < 90) expect(a.figure).not.toBe(b.figure);
      }
    }
    // the customers queueing at my register: guests too, standing, their arms down
    const customers = replacing(/^customer$/);
    expect(customers.flatMap((r) => r.at).length).toBe(people("customer").length);
    for (const r of customers) {
      expect(r.sits).toBeUndefined();
      expect(looks).toContain(r.figure);
    }
  });

  it("dresses the staff and me in a white shirt, the waiters in a black T-shirt, all in black trousers, every one drawn from a file", () => {
    const helpers = FESTIVAL_FIGURE_REPEATS.filter((r) => r.replaces.some((name) => name.startsWith("helper")));
    // every helper drawn, standing, the serving ones with their hands down, the others at work
    for (const name of ["helper", "helper-serving"]) {
      const drawn = helpers.filter((r) => r.replaces.includes(name)).flatMap((r) => r.at);
      expect(drawn.length, name).toBe(repeat(name, FESTIVAL_PEOPLE_REPEATS).at.length);
      for (const r of helpers.filter((h) => h.replaces.includes(name))) {
        expect(r.sits).toBeUndefined();
        expect(r.arms).toEqual(armPose(repeat(name, FESTIVAL_PEOPLE_REPEATS).parts));
      }
    }
    // the helpers not all one person
    expect(new Set(helpers.map((r) => r.figure.file)).size).toBeGreaterThanOrEqual(3);
    // the cooks too drawn from files, as the waiters
    expect(FESTIVAL_WALKERS.every((w) => w.figure)).toBe(true);
    const staff = [
      ...helpers.map((r) => r.figure),
      ...FESTIVAL_WALKERS.flatMap((w) => (w.figure ? [w.figure] : [])),
      FESTIVAL_CASHIER.figure,
    ];
    for (const f of staff) {
      // the waiters (with their badges) in black on top, the others in white
      const top = f.badge ? "black" : "sumupWhite";
      expect(f.dress.Shirt, f.file).toBe(top);
      expect(f.dress.Pants, f.file).toBe("black");
      for (const layer of ["Shirt2", "Jacket", "LightJacket"]) {
        if (layer in f.dress) expect(f.dress[layer], `${f.file} ${layer}`).toBe(top);
      }
    }
    // both there: the waiters in black, the cooks, the helpers and I in white
    expect(staff.filter((f) => f.badge).length).toBe(4);
    expect(staff.filter((f) => !f.badge).length).toBeGreaterThan(4);
  });

  it("stands Matthias G. of the trumpets before the chicken grill, in the staff's clothes", () => {
    const grill = group("kitchen-chicken-grill-");
    const working = FESTIVAL_FIGURE_REPEATS.filter((r) => r.replaces.includes("helper"));
    const atGrill = working.filter((r) =>
      r.at.some((at) => at.z > grill.min.z && at.z < grill.max.z && at.x < grill.min.x && at.x > grill.min.x - 80),
    );
    expect(atGrill.length).toBe(1);
    const [{ figure, at }] = atGrill;
    expect(at.length).toBe(1);
    // one of the staff like the others (a template's body in their clothes), his own head on it
    expect(figure.file).toMatch(/^guestMan/);
    expect(figure.head?.file).toBe("matthiasG");
    const onStage = FESTIVAL_MUSICIANS.find((m) => m.figure.file === "matthiasG")?.figure;
    expect(figure.head?.dress.Hair).toBe(onStage?.dress.Hair);
    expect(figure.head?.dress.Frame).toBe(onStage?.dress.Frame);
    expect(figure.dress.Skin).toBe(onStage?.dress.Skin);
    expect(figure.dress.Shirt).toBe("sumupWhite");
    expect(figure.dress.Pants).toBe("black");
    // nobody else of the helpers with his head
    expect(FESTIVAL_FIGURE_REPEATS.filter((r) => r.figure.head?.file === "matthiasG").length).toBe(1);
  });

  it("stands Steffen of the saxophones at the dish trailer, in the staff's clothes, some room before it", () => {
    const steffen = FESTIVAL_FIGURE_REPEATS.filter((r) => r.figure.head?.file === "steffenSax");
    expect(steffen.length).toBe(1);
    const [{ figure, at }] = steffen;
    expect(at.length).toBe(1);
    // one of the staff like the others (a template's body in their clothes), his own head on it
    expect(figure.file).toMatch(/^guestMan/);
    const onStage = FESTIVAL_MUSICIANS.find((m) => m.figure.file === "steffenSax")?.figure;
    expect(figure.head?.dress.Hair).toBe(onStage?.dress.Hair);
    expect(figure.head?.dress.Frame).toBe(onStage?.dress.Frame);
    expect(figure.dress.Shirt).toBe("sumupWhite");
    expect(figure.dress.Pants).toBe("black");
    // before the trailer's open side, by the closed dishwasher, facing it, a good step away
    const trailer = group("dish-trailer-body-");
    const washer = group("dish-trailer-dishwasher-2");
    expect(at[0].z).toBeGreaterThan(washer.min.z);
    expect(at[0].z).toBeLessThan(washer.max.z);
    expect(at[0].x - trailer.max.x).toBeGreaterThan(40);
    expect(at[0].x - trailer.max.x).toBeLessThan(70);
    expect(Math.sin(at[0].turn ?? 0)).toBeCloseTo(-1, 5);
  });

  it("puts a man behind each beer tap, facing the guests", () => {
    const posts = FESTIVAL_PARTS.filter((p) => /^bar-tap-\d+-post$/.test(p.name)).map((p) => partBounds(p));
    expect(posts.length).toBe(2);
    const counter = partBounds(part("bar-tap-counter"));
    const working = FESTIVAL_FIGURE_REPEATS.filter((r) => r.replaces.includes("helper")).flatMap((r) =>
      r.at.map((at) => ({ at, file: r.figure.file })),
    );
    const atTaps = posts.map((post) => {
      const z = (post.min.z + post.max.z) / 2;
      const found = working.filter(
        ({ at }) => Math.abs(at.z - z) < 10 && at.x < counter.min.x && at.x > counter.min.x - 40,
      );
      expect(found.length).toBe(1);
      // facing the counter (+x)
      expect(Math.sin(found[0].at.turn ?? 0)).toBeCloseTo(1, 5);
      return found[0].file;
    });
    expect(atTaps.every((file) => file.startsWith("guestMan"))).toBe(true);
  });

  it("lets two women serve the food and two the drinks, men the beer and the chicken, men cook at the grill and the fryer", () => {
    const serving = FESTIVAL_FIGURE_REPEATS.filter((r) => r.replaces.includes("helper-serving")).flatMap((r) =>
      r.at.map((at) => ({ at, figure: r.figure })),
    );
    const counterBack = partBounds(part("counter-tarp-back")).max.z;
    const chicken = partBounds(part("counter-tarp-chicken-top"));
    const taps = partBounds(part("bar-tap-counter"));
    const atCounter = serving.filter(({ at }) => at.z > counterBack);
    const food = atCounter.filter(({ at }) => at.x < chicken.min.x);
    const atBar = serving.filter(({ at }) => at.z < counterBack);
    const drinks = atBar.filter(({ at }) => at.z > taps.max.z);
    const beer = atBar.filter(({ at }) => at.z <= taps.max.z);
    expect(food.length).toBe(2);
    expect(drinks.length).toBe(2);
    expect(beer.length).toBe(1);
    for (const { figure } of [...food, ...drinks]) expect(figure.file).toMatch(/^guestWoman/);
    for (const { figure } of [...beer, ...atCounter.filter(({ at }) => at.x > chicken.min.x)]) {
      expect(figure.file).toMatch(/^guestMan/);
    }
    // the two at a place not the same person
    expect(food[0].figure).not.toBe(food[1].figure);
    expect(drinks[0].figure).not.toBe(drinks[1].figure);
    // the two with the drinks each behind a table of bottles, side by side
    const bottles = copies("bar-table")
      .sort((a, b) => b.max.z - a.max.z)
      .slice(0, 2);
    for (const table of bottles) {
      expect(drinks.filter(({ at }) => at.z > table.min.z && at.z < table.max.z).length).toBe(1);
    }
    // the cooks both men
    for (const route of [WORKER_ROUTES.grill, WORKER_ROUTES.fryer]) {
      expect(FESTIVAL_WALKERS.find((w) => w.route === route)?.figure?.file).toMatch(/^guestMan/);
    }
  });

  it("seats Ute of the clarinets at my register in the staff's clothes, facing the box, her hands where the drawn ones are", () => {
    const { figure, at, sits, arms, parts } = FESTIVAL_CASHIER;
    // her head as on the stage (her hair), on one of the staff's women in their white shirt and black trousers
    expect(figure.file).toMatch(/^guestWoman/);
    expect(figure.head?.file).toBe("uteClarinet");
    const onStage = FESTIVAL_MUSICIANS.find((m) => m.figure.file === "uteClarinet")?.figure;
    expect(figure.head?.dress.Hair).toBe(onStage?.dress.Hair);
    expect(figure.dress.Shirt).toBe("sumupWhite");
    expect(figure.dress.Pants).toBe("black");
    expect(figure.dress.Jacket).toBeUndefined();
    // the drawn me: what the file's figure stands in for once it is there
    const drawn = FESTIVAL_PARTS.filter((p) => p.name.startsWith("person-"));
    expect(parts.length).toBe(drawn.length);
    for (const p of parts) expect(drawn).toContain(p);
    // facing the box (-z), on the chair
    const turn = at.turn ?? 0;
    expect(Math.cos(turn)).toBeCloseTo(-1, 5);
    const world = (q: Vec3): Vec3 => ({
      x: at.x + q.x * Math.cos(turn) + q.z * Math.sin(turn),
      y: at.y + q.y,
      z: at.z - q.x * Math.sin(turn) + q.z * Math.cos(turn),
    });
    const seat = partBounds(part("chair-seat"));
    // (as seen from her place, which is on the wooden floor with the chair)
    expect(world({ x: 0, y: sits.seat, z: 0 }).y).toBeCloseTo(seat.max.y, 5);
    expect(at.x).toBeCloseTo((seat.min.x + seat.max.x) / 2, 5);
    // the chair's back behind me
    const back = Math.min(...FESTIVAL_PARTS.filter((p) => /^chair-slat-/.test(p.name)).map((p) => partBounds(p).min.z));
    expect(world({ x: 0, y: 0, z: sits.back ?? 0 }).z).toBeCloseTo(back, 5);
    const centre = (b: Bounds): Vec3 => ({
      x: (b.min.x + b.max.x) / 2,
      y: (b.min.y + b.max.y) / 2,
      z: (b.min.z + b.max.z) / 2,
    });
    const near = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    // the right hand at the screen, the left on the table beside the box
    expect(near(world(arms[0].hand), centre(partBounds(part("person-hand-right"))))).toBeLessThan(5);
    expect(near(world(arms[1].hand), centre(partBounds(part("person-hand-left"))))).toBeLessThan(8);
    // the elbows out at the sides, below the shoulders
    expect(world(arms[0].elbow).x).toBeGreaterThan(world(arms[0].hand).x - 30);
    for (const arm of arms) expect(world(arm.elbow).y).toBeLessThan(world(arm.hand).y + 40);
  });

  it("stands the people on the wooden floor on its top: the helpers, I at the register, the cooks' reach from there", () => {
    const rise = floorRise(0, 0);
    expect(rise).toBeGreaterThan(0);
    // the figures from the templates where the drawn ones are
    for (const { at, replaces } of FESTIVAL_FIGURE_REPEATS) {
      for (const p of at) expect(p.y, replaces[0]).toBeCloseTo(replaces[0].startsWith("helper") ? rise : 0, 5);
    }
    expect(FESTIVAL_CASHIER.at.y).toBeCloseTo(rise, 5);
    // the cooks stand on it; the tongs' target as seen from the cook standing there
    const { grill } = WORKER_ROUTES;
    const stop = grill.moves.find((m) => m.kind === "wait");
    if (stop?.kind !== "wait") throw new Error("the cook never stands");
    expect(floorRise(stop.at.x, stop.at.z)).toBeCloseTo(rise, 5);
    const { tongs } = grill;
    if (!tongs) throw new Error("the cook's tongs reach nowhere");
    const { axis } = FESTIVAL_GRILL_SAUSAGE;
    expect(tongs.y + rise).toBeGreaterThan(axis.y);
    expect(tongs.y + rise - axis.y).toBeLessThan(5);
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
    const { tongs } = WORKER_MODEL.tongs(grill);
    expect(tongs.length).toBe(2);
    // held apart from the arms: they stay when the cook is drawn from a file
    const cook = FESTIVAL_WALKERS.find((w) => w.route === grill);
    expect(cook?.tools?.tongs).toEqual(tongs);
    expect(cook?.arms.tongs?.some((p) => p.name.startsWith("worker-tongs-"))).toBe(false);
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
    // walking clear of the white tables (the side ones too), the grill, the fryer and the fridges
    const keepClear = [
      ...copies("white-table"),
      ...copies("white-side-table"),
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

  it("keeps the waiters out of each other: each its own spot at the bar and the food counter, never long in one another", () => {
    const total = Math.max(...WAITER_ROUTES.map((r) => r.seconds));
    const step = 0.1;
    const close = 45;
    // how long two may be that close: only while passing or crossing each other
    const passing = 1;
    for (let a = 0; a < WAITER_ROUTES.length; a++) {
      for (let b = a + 1; b < WAITER_ROUTES.length; b++) {
        let together = 0;
        for (let t = 0; t < total; t += step) {
          const first = waiterAt(WAITER_ROUTES[a], t + WAITER_ROUTES[a].offset);
          const second = waiterAt(WAITER_ROUTES[b], t + WAITER_ROUTES[b].offset);
          const apart = Math.hypot(first.x - second.x, first.z - second.z);
          together = apart < close ? together + step : 0;
          expect(together, `waiters ${a + 1} and ${b + 1} at ${t.toFixed(1)}`).toBeLessThan(passing);
          // never two standing in each other where they fetch
          const fetching = (stop?: string): boolean => stop === "drinks" || stop === "food";
          if (fetching(first.stop) && fetching(second.stop)) expect(apart).toBeGreaterThan(close);
        }
      }
    }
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
    expect(queued * step).toBeGreaterThan(1);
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
      ...copies("white-side-table"),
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
        // the hand on the reader only half a second (logging in), typing on the screen all the rest of the time
        expect(waiterAt(route, arrive + 0.25).pose).toBe(`nfc-${c + 1}`);
        expect(waiterAt(route, arrive + 0.45).pose).toBe(`nfc-${c + 1}`);
        expect(waiterAt(route, arrive + 0.55).pose).toBe(`type-${c + 1}`);
        expect(waiterAt(route, arrive + stop.seconds * 0.25).pose).toBe(`type-${c + 1}`);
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

describe("the band, drawn from its files only when looked at from near", () => {
  it("is near at every player's place and some 10 m before the band, not at the box nor 15 m away", () => {
    for (const m of FESTIVAL_MUSICIANS) expect(nearBand(m.at), m.figure.file).toBe(true);
    // where the view looks when the tent is shown
    const middle = { x: (box.min.x + box.max.x) / 2, y: box.max.y, z: (box.min.z + box.max.z) / 2 };
    expect(nearBand(middle)).toBe(false);
    // from the player nearest to the box towards it
    const nearest = FESTIVAL_MUSICIANS.map((m) => m.at).reduce((a, b) =>
      Math.hypot(b.x - middle.x, b.z - middle.z) < Math.hypot(a.x - middle.x, a.z - middle.z) ? b : a,
    );
    const towards = (cm: number): Vec3 => {
      const d = Math.hypot(middle.x - nearest.x, middle.z - nearest.z);
      return {
        x: nearest.x + ((middle.x - nearest.x) * cm) / d,
        y: nearest.y + 150,
        z: nearest.z + ((middle.z - nearest.z) * cm) / d,
      };
    };
    expect(nearBand(towards(1000))).toBe(true);
    expect(nearBand(towards(1500))).toBe(false);
  });
});
