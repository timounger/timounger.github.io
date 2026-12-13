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

  it("draws the tenor horn as an oval one, upright at the player's right, its oval facing the hall", () => {
    const parts = draw("tenorHorn");
    const points = (part: string): Vec3[] => {
      const tube = partOf("tenorHorn", part);
      if (tube.kind !== "tube") throw new Error(`the tenor horn's ${part} is a tube`);
      return tube.points;
    };
    const span = (list: readonly Vec3[], axis: "x" | "y" | "z"): number =>
      Math.max(...list.map((q) => q[axis])) - Math.min(...list.map((q) => q[axis]));
    // the oval: tall and narrow, upright, flat towards the hall (seen from the front)
    const oval = points("oval");
    expect(span(oval, "y")).toBeGreaterThan(30);
    expect(span(oval, "x")).toBeGreaterThan(14);
    expect(span(oval, "y")).toBeGreaterThan(1.6 * span(oval, "x"));
    expect(span(oval, "z")).toBeLessThan(8);
    const ovalBottom = Math.min(...oval.map((q) => q.y));
    const ovalTop = Math.max(...oval.map((q) => q.y));
    // the four rotors in it, one above the other, their axes towards the player
    const valves = parts.filter((p) => /^i-valve-\d+$/.test(p.name));
    expect(valves.length).toBe(4);
    for (const [k, valve] of valves.entries()) {
      if (valve.kind !== "cylinder") throw new Error(`${valve.name} is a cylinder`);
      expect(valve.axis, valve.name).toBe("z");
      expect(valve.position.y, valve.name).toBeGreaterThan(ovalBottom);
      expect(valve.position.y, valve.name).toBeLessThan(ovalTop);
      if (k > 0) expect(valve.position.y, valve.name).toBeLessThan(valves[k - 1].position.y - 1.5);
    }
    expect(
      span(
        valves.map((v) => v.position),
        "x",
      ),
    ).toBeLessThan(3);
    // their levers' pads on the player's side, towards the mouthpiece
    const pads = parts.filter((p) => /^i-lever-\d+-pad$/.test(p.name));
    expect(pads.length).toBe(4);
    for (const [k, pad] of pads.entries()) {
      const valve = valves[k];
      if (valve.kind !== "cylinder") throw new Error(`${valve.name} is a cylinder`);
      expect(pad.position.z, pad.name).toBeLessThan(valve.position.z - valve.length / 2);
      expect(pad.position.x, pad.name).toBeGreaterThan(valve.position.x + 4);
    }
    // a bow up from the top rotor, two down from the next
    expect(Math.max(...points("slide-1").map((q) => q.y))).toBeGreaterThan(valves[0].position.y + 5);
    for (const k of [2, 3])
      expect(Math.min(...points(`slide-${k}`).map((q) => q.y))).toBeLessThan(valves[3].position.y - 5);
    // the bell's pipe from the oval's bottom up beside it (nearer the mouth), the bell high above the oval
    const pipe = points("bell");
    expect(Math.min(...pipe.map((q) => q.y))).toBeLessThan(ovalBottom + 3);
    const ovalInner = Math.max(...oval.map((q) => q.x));
    const beside = pipe.filter((q) => q.y > ovalBottom + 10 && q.y < ovalTop - 5);
    expect(beside.length).toBeGreaterThan(1);
    for (const q of beside) expect(q.x).toBeGreaterThan(ovalInner - 2);
    const rim = pipe[pipe.length - 1];
    expect(rim.y).toBeGreaterThan(ovalTop + 15);
    // all of it on the player's right of the mouth, but the mouthpiece and its pipe
    expect(Math.max(...oval.map((q) => q.x))).toBeLessThan(MOUTH.x - 2);
    expect(rim.x).toBeLessThan(MOUTH.x - 5);
    // in front of the player, the oval no farther than the bell's pipe
    expect(Math.min(...oval.map((q) => q.z))).toBeGreaterThan(MOUTH.z + 5);
  });

  it("draws the flugelhorn as a rotary one, lying flat: a long oval beside the bell's pipe, a bow at each valve", () => {
    const parts = draw("flugelhorn");
    const points = (part: string): Vec3[] => {
      const tube = partOf("flugelhorn", part);
      if (tube.kind !== "tube") throw new Error(`the flugelhorn's ${part} is a tube`);
      return tube.points;
    };
    const valves = parts.filter((p) => /^i-valve-\d+$/.test(p.name));
    const valveY = Math.max(...valves.map((p) => p.position.y));
    // the rotors upright, across the flat instrument
    for (const valve of valves) expect(valve.kind === "cylinder" && valve.axis, valve.name).toBe("y");
    // the oval: long along the instrument, lying flat out to the player's right (-x) of the bell's pipe
    const loop = points("loop");
    const loopZ = loop.map((q) => q.z);
    expect(Math.max(...loopZ) - Math.min(...loopZ)).toBeGreaterThan(30);
    const bellPipe = points("bell");
    expect(Math.min(...loop.map((q) => q.x))).toBeLessThan(Math.min(...bellPipe.map((q) => q.x)) - 8);
    const loopY = loop.map((q) => q.y);
    expect(Math.max(...loopY) - Math.min(...loopY)).toBeLessThan(12);
    // a bow at each valve, coming from its rotor
    valves.forEach((valve, k) => {
      const bow = points(`slide-${k + 1}`);
      const [from, to] = [bow[0], bow[bow.length - 1]];
      for (const end of [from, to]) {
        expect(Math.hypot(end.x - valve.position.x, end.z - valve.position.z), valve.name).toBeLessThan(3);
      }
    });
    // the bell's pipe long and straight, the rim well below and before the mouth
    const [first, rim] = [bellPipe[0], bellPipe[bellPipe.length - 1]];
    expect(Math.hypot(rim.y - first.y, rim.z - first.z)).toBeGreaterThan(30);
    expect(MOUTH.up - rim.y).toBeGreaterThan(8);
    expect(MOUTH.up - rim.y).toBeLessThan(18);
    // the levers on top, reaching out to the right to their pads, for the right hand's fingers from above
    const pads = parts.filter((p) => /^i-lever-\d+-pad$/.test(p.name));
    expect(pads.length).toBe(3);
    for (const pad of pads) {
      expect(pad.position.y, pad.name).toBeGreaterThan(valveY);
      expect(pad.position.x, pad.name).toBeLessThan(Math.min(...valves.map((p) => p.position.x)) - 5);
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
    // (silver all over, but the holes: the one blown over and those of the open keys)
    for (const p of draw("flute")) expect(p.material, p.name).toBe(p.name.endsWith("hole") ? "black" : "chrome");
    const clarinet = draw("clarinet");
    expect(partOf("clarinet", "body").material).toBe("black");
    expect(clarinet.filter((p) => p.name.startsWith("i-key-")).length).toBeGreaterThanOrEqual(10);
    expect(clarinet.filter((p) => p.name.startsWith("i-key-")).every((p) => p.material === "chrome")).toBe(true);
    expect(partOf("saxophone", "body").material).toBe("brass");
    expect(partOf("saxophone", "mouthpiece").material).toBe("black");
    expect(partOf("saxophone", "key-1").material).toBe("sumupWhite");
    expect(draw("flute").filter((p) => p.name.startsWith("i-key-")).length).toBeGreaterThanOrEqual(10);
  });

  it("draws the flute after its photo: lip plate with the blow hole, the barrel's rings, cups with arms to their rod, open keys, the foot's keys", () => {
    const flute = draw("flute");
    const named = (start: string): BoxPart[] => flute.filter((p) => p.name.startsWith(`i-${start}`));
    const along = (p: BoxPart): number => modelBounds([p]).min.x;
    // from the crown: the lip plate with its hole, the barrel between two rings, the keys, the foot joint's ring
    const body = modelBounds([partOf("flute", "body")]);
    const plate = modelBounds([partOf("flute", "lip-plate")]);
    expect(partOf("flute", "blow-hole").material).toBe("black");
    expect(plate.max.x - plate.min.x).toBeGreaterThan(2.5);
    expect(body.max.x - plate.max.x).toBeLessThan(12);
    expect(named("joint-").length).toBe(3);
    // ten cups on top (five of them open: a hole in their middle), each on an arm to the rod; two trill keys
    const cups = flute.filter((p) => /^i-key-\d+$/.test(p.name));
    expect(cups.length).toBe(10);
    expect(flute.filter((p) => /^i-key-\d+-hole$/.test(p.name)).length).toBe(5);
    expect(flute.filter((p) => /^i-key-\d+-arm$/.test(p.name)).length).toBe(cups.length);
    expect(flute.filter((p) => /^i-trill-\d+$/.test(p.name)).length).toBe(2);
    const rod = modelBounds([partOf("flute", "rod")]);
    expect(rod.max.x - rod.min.x).toBeGreaterThan(20);
    expect(named("rod-post-").length).toBeGreaterThanOrEqual(4);
    for (const cup of cups) {
      expect(along(cup)).toBeLessThan(along(partOf("flute", "joint-2")));
      expect(along(cup)).toBeGreaterThan(along(partOf("flute", "joint-foot")));
    }
    // the foot: its keys beyond the joint's ring, with touches and a rod of their own
    const foot = flute.filter((p) => /^i-foot-key-\d+$/.test(p.name));
    expect(foot.length).toBe(4);
    for (const cup of foot) expect(along(cup)).toBeLessThan(along(partOf("flute", "joint-foot")) + 1);
    expect(named("touch-").length).toBe(4);
    expect(named("foot-rod").length).toBeGreaterThan(1);
  });

  it("draws the saxophone after its photo: ligature and cork, the octave key, pearls in cups, pad cups, rods, side and palm keys, guarded low keys, a rolled rim", () => {
    for (const kind of ["saxophone", "baritoneSax"] as const) {
      const sax = draw(kind);
      const count = (pattern: RegExp): number => sax.filter((p) => pattern.test(p.name)).length;
      expect(partOf(kind, "ligature").material).toBe("brass");
      expect(count(/^i-ligature-screw-\d$/)).toBe(2);
      expect(partOf(kind, "cork").material).not.toBe("brass");
      for (const name of [
        "octave-key",
        "octave-pad",
        "octave-ring",
        "receiver",
        "receiver-screw",
        "brace",
        "bell-rim",
      ]) {
        expect(partOf(kind, name).material, name).toBe("brass");
      }
      // eight pearls (five of the upper stack, three of the lower), each in a brass cup wider than it
      expect(count(/^i-key-\d$/)).toBe(8);
      for (let k = 1; k <= 8; k++) {
        const [pearl, cup] = [partOf(kind, `key-${k}`), partOf(kind, `cup-${k}`)];
        if (pearl.kind !== "tube" || cup.kind !== "tube") throw new Error("a key is a ring");
        expect(pearl.material).toBe("sumupWhite");
        expect(cup.material).toBe("brass");
        expect(cup.radius).toBeGreaterThan(pearl.radius);
      }
      expect(count(/^i-pad-\d$/)).toBe(4);
      expect(count(/^i-rod-\d$/)).toBe(3);
      expect(count(/^i-palm-\d$/)).toBe(3);
      expect(count(/^i-side-\d$/)).toBe(3);
      expect(partOf(kind, "thumb-rest").material).toBe("black");
      expect(count(/^i-(thumb-hook|strap-ring)$/)).toBe(2);
      // the low keys' big cups, a wire guard over each
      expect(count(/^i-low-\d$/)).toBe(3);
      expect(count(/^i-low-\d-guard$/)).toBe(3);
      // the rim round the bell's lip, a little wider than it
      const rim = partOf(kind, "bell-rim");
      if (rim.kind !== "tube") throw new Error("the rim is a ring");
      expect(rim.radius).toBeGreaterThan(bell(kind).r);
      expect(rim.radius - bell(kind).r).toBeLessThan(0.5);
    }
  });

  it("starts each at the mouth", () => {
    for (const kind of ["clarinet", "saxophone", "flugelhorn", "trombone", "tenorHorn", "tuba"] as const) {
      const piece = partOf(kind, "mouthpiece");
      if (piece.kind !== "tube") throw new Error(`${kind}'s mouthpiece is a tube`);
      expect(piece.points[0], kind).toEqual(flat(MOUTH));
    }
  });
});
