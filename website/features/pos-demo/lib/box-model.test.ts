/**
 * Unit tests for the 3D part list of the BonPrinter Box.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import {
  BOX_PARTS,
  BOX_SHELL_PARTS,
  COVER_HINGE,
  COVER_OPEN_ANGLE,
  DRAWER_TRAVEL,
  LID_HINGE,
  LID_OPEN_ANGLE,
  HOLDER_STOW,
  holderPose,
  sleevePathAt,
  stowedHolderPoint,
  lidChainPoses,
  FRONT_VIEW,
  modelBounds,
  MONITOR_BORDER,
  partBounds,
  partsFor,
  powerCableAt,
  SCREEN_ASPECT,
  DEBUG_DISPLAY_PARTS,
  DEBUG_PC_PARTS,
  DEBUG_ROUTER_PARTS,
  KITCHEN_COVER_HINGE,
  KITCHEN_PRINTER_PARTS,
  kitchenLidPose,
  kitchenCornerPose,
  kitchenCableAt,
  TERMINAL_MIDDLE,
  terminalPose,
  type Bounds,
  type Vec3,
  type BoxPart,
  type CuboidPart,
  type ProfilePart,
  type RoundedPlatePart,
} from "./box-model";

/**
 * Looks up a part by name and fails the test if it is missing.
 *
 * @param name - the part name
 * @returns the part
 */
function part(name: string): BoxPart {
  const found = BOX_PARTS.find((p) => p.name === name);
  if (!found) throw new Error(`part "${name}" missing`);
  return found;
}

/**
 * Looks up a cuboid part by name and fails the test if it is missing or a profile.
 *
 * @param name - the part name
 * @returns the cuboid part
 */
function cuboid(name: string): CuboidPart {
  const found = part(name);
  if (found.kind !== undefined && found.kind !== "cuboid") throw new Error(`part "${name}" is not a cuboid`);
  return found;
}

/**
 * Looks up a profile part by name and fails the test if it is missing or a cuboid.
 *
 * @param name - the part name
 * @returns the profile part
 */
function profile(name: string): ProfilePart {
  const found = part(name);
  if (found.kind !== "profile") throw new Error(`part "${name}" is not a profile`);
  return found;
}

/** The housing parts of the printer (traced outlines). */
/** The housing parts of the printer: the outer skin strips and the cover-open lever. */
const PRINTER_HOUSING = BOX_PARTS.filter((p) => p.name.startsWith("printer-skin-") || p.name === "printer-lever").map(
  (p) => p.name,
);

/** Parts of the holder the printer is mounted on (not part of the printer itself). */
const PRINTER_HOLDER = ["printer-side-board", "printer-board", "printer-sign", "printer-laminate"];

/**
 * Bounds of the whole printer: housing, feet and controls, without its holder.
 *
 * @returns the smallest box around all printer parts
 */
function printerBounds(): Bounds {
  return modelBounds(
    partsFor("closed").filter((p) => p.name.startsWith("printer-") && !PRINTER_HOLDER.includes(p.name)),
  );
}

/**
 * Bounds of the printer housing alone (case, covers, lever).
 *
 * @returns the smallest box around the housing parts
 */
function housingBounds(): Bounds {
  return modelBounds(PRINTER_HOUSING.map(part));
}

/**
 * Size of a part's bounds along each axis.
 *
 * @param name - the part name
 * @returns width (x), height (y) and depth (z)
 */
function extent(name: string): { w: number; h: number; d: number } {
  const b = partBounds(part(name));
  return { w: b.max.x - b.min.x, h: b.max.y - b.min.y, d: b.max.z - b.min.z };
}

describe("partBounds", () => {
  it("spans a cylinder lying across (along x)", () => {
    const bounds = partBounds({
      kind: "cylinder",
      name: "roll",
      material: "paper",
      axis: "x",
      radius: 2,
      length: 6,
      position: { x: 1, y: 2, z: 3 },
    });
    expect(bounds.min).toEqual({ x: -2, y: 0, z: 1 });
    expect(bounds.max).toEqual({ x: 4, y: 4, z: 5 });
  });

  it("spans a turned part (lathe) around its axis along z", () => {
    const bounds = partBounds({
      kind: "lathe",
      name: "turned",
      material: "black",
      profile: [
        { r: 0, along: 0 },
        { r: 2, along: 0.5 },
        { r: 1, along: 3 },
        { r: 0, along: 3 },
      ],
      position: { x: 1, y: 2, z: 3 },
    });
    expect(bounds.min).toEqual({ x: -1, y: 0, z: 3 });
    expect(bounds.max).toEqual({ x: 3, y: 4, z: 6 });
  });

  it("spans a turned part lying across (axis along x)", () => {
    const bounds = partBounds({
      kind: "lathe",
      name: "turned",
      material: "black",
      axis: "x",
      profile: [
        { r: 0, along: 0 },
        { r: 2, along: 0.5 },
        { r: 0, along: 3 },
      ],
      position: { x: 1, y: 2, z: 3 },
    });
    expect(bounds.min).toEqual({ x: 1, y: 0, z: 1 });
    expect(bounds.max).toEqual({ x: 4, y: 4, z: 5 });
  });

  it("spans a cross-section (x/y outline) drawn out along z", () => {
    const bounds = partBounds({
      kind: "section",
      name: "section",
      material: "black",
      thickness: 4,
      outline: [
        { x: 0, y: 0 },
        { x: 2, y: 0 },
        { x: 2, y: 1 },
        { x: 0, y: 1.5 },
      ],
      position: { x: 1, y: 2, z: 3 },
    });
    expect(bounds.min).toEqual({ x: 1, y: 2, z: 1 });
    expect(bounds.max).toEqual({ x: 3, y: 3.5, z: 5 });
  });

  it("spans a flat-lying outline (top view, standing up along y)", () => {
    const bounds = partBounds({
      kind: "flat",
      name: "flat",
      material: "black",
      thickness: 2,
      outline: [
        { x: 0, z: 0 },
        { x: 4, z: 0 },
        { x: 4, z: 3 },
      ],
      position: { x: 1, y: 5, z: -1 },
    });
    expect(bounds.min).toEqual({ x: 1, y: 4, z: -1 });
    expect(bounds.max).toEqual({ x: 5, y: 6, z: 2 });
  });

  it("spans the size of a rounded plate", () => {
    const bounds = partBounds({
      kind: "roundedPlate",
      name: "plate",
      material: "black",
      size: { w: 4, h: 2, d: 0.5 },
      radius: 0.5,
      position: { x: 0, y: 1, z: 0.25 },
    });
    expect(bounds.min).toEqual({ x: -2, y: 0, z: 0 });
    expect(bounds.max).toEqual({ x: 2, y: 2, z: 0.5 });
  });

  it("spans the radius and the height of an upright cylinder", () => {
    const bounds = partBounds({
      kind: "cylinder",
      axis: "y",
      name: "pad",
      material: "felt",
      radius: 2,
      length: 0.4,
      position: { x: 0, y: 0.2, z: 1 },
    });
    expect(bounds.min).toEqual({ x: -2, y: 0, z: -1 });
    expect(bounds.max).toEqual({ x: 2, y: 0.4, z: 3 });
  });

  it("spans the radius and the length of a cylinder lying along z", () => {
    const bounds = partBounds({
      kind: "cylinder",
      name: "knob",
      material: "metal",
      radius: 1,
      length: 0.4,
      position: { x: 5, y: 2, z: 3 },
    });
    expect(bounds.min).toEqual({ x: 4, y: 1, z: 2.8 });
    expect(bounds.max).toEqual({ x: 6, y: 3, z: 3.2 });
  });

  it("returns half the size around the centre for a cuboid without tilt", () => {
    const bounds = partBounds({
      name: "cube",
      material: "black",
      size: { w: 2, h: 4, d: 6 },
      position: { x: 1, y: 2, z: 3 },
    });
    expect(bounds.min).toEqual({ x: 0, y: 0, z: 0 });
    expect(bounds.max).toEqual({ x: 2, y: 4, z: 6 });
  });

  it("widens the depth and narrows the height of a tilted cuboid", () => {
    const flat = partBounds({
      name: "a",
      material: "black",
      size: { w: 1, h: 10, d: 1 },
      position: { x: 0, y: 5, z: 0 },
    });
    const tilted = partBounds({
      name: "b",
      material: "black",
      size: { w: 1, h: 10, d: 1 },
      position: { x: 0, y: 5, z: 0 },
      tilt: 0.5,
    });
    expect(tilted.max.z - tilted.min.z).toBeGreaterThan(flat.max.z - flat.min.z);
    expect(tilted.max.y - tilted.min.y).toBeLessThan(flat.max.y - flat.min.y);
  });

  it("spans the outline and the thickness of a profile", () => {
    const bounds = partBounds({
      kind: "profile",
      name: "triangle",
      material: "wood",
      thickness: 2,
      position: { x: 10, y: 0, z: 0 },
      outline: [
        { z: -3, y: 1 },
        { z: 5, y: 1 },
        { z: 5, y: 7 },
      ],
    });
    expect(bounds.min).toEqual({ x: 9, y: 1, z: -3 });
    expect(bounds.max).toEqual({ x: 11, y: 7, z: 5 });
  });
});

/**
 * Tells whether a part is made of wood: the painted boards of the box (the lid also varnished), or the plain spruce ones inside.
 *
 * @param p - the part
 * @returns true for wood
 */
function isWood(p: BoxPart): boolean {
  return p.material === "wood" || p.material === "varnished" || p.material === "spruce";
}

/**
 * The mini PC's housing in the box: its layers one on the other and its lid.
 *
 * @returns its bounds
 */
function pcHousing(): ReturnType<typeof partBounds> {
  return modelBounds(
    BOX_PARTS.filter((p) =>
      /^mini-pc(-floor|-wall-front|-wall-back|-grille-left|-grille-right|-corner-\d|-seam|-lid)$/.test(p.name),
    ),
  );
}

/**
 * The shelf board inside as a whole: its main part and its rounded edge over the divider.
 *
 * @returns the bounds of both
 */
function shelfBounds(): ReturnType<typeof partBounds> {
  return modelBounds([part("inner-shelf"), part("inner-shelf-edge")]);
}

/** A point in the box (cm). */
type Point = { x: number; y: number; z: number };

/**
 * Tells whether a point lies inside the tilted monitor's frame.
 *
 * @param q - the point
 * @returns true if it is inside
 */
function inMonitor(q: Point): boolean {
  const monitor = cuboid("monitor");
  const t = monitor.tilt ?? 0;
  const dy = q.y - monitor.position.y;
  const dz = q.z - monitor.position.z;
  const ly = dy * Math.cos(t) + dz * Math.sin(t);
  const lz = -dy * Math.sin(t) + dz * Math.cos(t);
  return (
    Math.abs(q.x - monitor.position.x) < monitor.size.w / 2 &&
    Math.abs(ly) < monitor.size.h / 2 &&
    Math.abs(lz) < monitor.size.d / 2
  );
}

/**
 * The inner front board (one board, notches in its top edge).
 *
 * @returns its bounds
 */
function innerFront(): ReturnType<typeof partBounds> {
  return partBounds(part("inner-front"));
}

/**
 * The notches in the inner front board's top edge, from left to right.
 *
 * @returns each notch: from where to where across, and its floor
 */
function innerFrontNotches(): { from: number; to: number; floor: number }[] {
  const board = part("inner-front");
  if (board.kind !== "section") throw new Error("the inner front board is a section");
  const top = Math.max(...board.outline.map((p) => p.y));
  // (the corners just below the top edge are the notches' floors' ends)
  const floors = board.outline.filter((p) => p.y < top - 1e-9 && p.y > top - 1).sort((a, b) => a.x - b.x);
  return Array.from({ length: floors.length / 2 }, (_, i) => ({
    from: floors[2 * i].x + board.position.x,
    to: floors[2 * i + 1].x + board.position.x,
    floor: floors[2 * i].y + board.position.y,
  }));
}

/**
 * Checks that a sign lies on a clear laminate (named `name`) like the Box ID
 * card's: a narrow margin all round, the sign right on its face.
 *
 * @param sign - the sign's bounds
 * @param name - the laminate's part
 */
function expectLaminated(sign: Bounds, name: string): void {
  const laminate = part(name);
  expect(laminate.material, name).toBe("laminate");
  const l = partBounds(laminate);
  const card = partBounds(part("box-id-laminate"));
  expect(l.max.z - l.min.z, name).toBeCloseTo(card.max.y - card.min.y, 5);
  expect(sign.max.z, name).toBeCloseTo(l.min.z, 5);
  const margin = partBounds(part("box-id-laminate")).max.x - partBounds(part("box-id-sign")).max.x;
  for (const m of [sign.min.x - l.min.x, l.max.x - sign.max.x, sign.min.y - l.min.y, l.max.y - sign.max.y]) {
    expect(m, name).toBeCloseTo(margin, 5);
  }
}

describe("BOX_PARTS", () => {
  it("has unique part names", () => {
    const names = BOX_PARTS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("keeps every part on or above the floor", () => {
    for (const p of BOX_PARTS) {
      expect(partBounds(p).min.y, p.name).toBeGreaterThanOrEqual(0);
    }
  });

  it("builds the wooden parts to the measured board sizes", () => {
    // Side wall 45 deep x 33 high, lid 27 deep and as wide as the box, back wall 41 wide, wooden strip on the drawer 41 x 4
    expect(extent("side-left")).toMatchObject({ h: 33, d: 45 });
    expect(extent("side-right")).toMatchObject({ h: 33, d: 45 });
    expect(extent("lid").w).toBeCloseTo(41 + 2 * 1.8, 9);
    expect(extent("lid").d).toBeCloseTo(27, 9);
    expect(extent("back-wall")).toMatchObject({ w: 41 });
    expect(extent("middle-board")).toMatchObject({ w: 41, d: 4 });
  });

  it("uses 18 mm boards for every wooden part", () => {
    expect(profile("side-left").thickness).toBeCloseTo(1.8);
    expect(profile("side-right").thickness).toBeCloseTo(1.8);
    expect(cuboid("lid").size.h).toBeCloseTo(1.8);
    expect(cuboid("back-wall").size.d).toBeCloseTo(1.8);
    expect(extent("middle-board").h).toBeCloseTo(1.8);
    expect(extent("foot-front").h).toBeCloseTo(1.8);
    expect(cuboid("printer-board").size.d).toBeCloseTo(1.8);
    expect(profile("printer-side-board").thickness).toBeCloseTo(1.8);
  });

  it("ends the lid flush with the side walls' outsides, left and right", () => {
    const lid = partBounds(part("lid"));
    expect(lid.min.x).toBeCloseTo(partBounds(part("side-left")).min.x, 9);
    expect(lid.max.x).toBeCloseTo(partBounds(part("side-right")).max.x, 9);
  });

  it("cuts the side wall with a 27 cm flat top and a 45 degree slope down to 15 cm at the front", () => {
    const wall = profile("side-left");
    const bounds = partBounds(wall);
    const front = wall.outline.filter((p) => p.z === bounds.max.z);
    const top = wall.outline.filter((p) => p.y === bounds.max.y);
    expect(Math.max(...front.map((p) => p.y)) - bounds.min.y).toBeCloseTo(15);
    expect(Math.max(...top.map((p) => p.z)) - bounds.min.z).toBeCloseTo(27);
    expect(wall.holes).toHaveLength(3);
  });

  it("rests each foot batten on four white felt gliders standing on the floor", () => {
    const gliders = BOX_PARTS.filter((p) => p.name.startsWith("glider-"));
    expect(gliders).toHaveLength(8);
    for (const glider of gliders) {
      expect(glider.material, glider.name).toBe("felt");
      expect(partBounds(glider).min.y, glider.name).toBeCloseTo(0);
    }
    for (const name of ["foot-front", "foot-back"]) {
      const foot = partBounds(part(name));
      const under = gliders.map(partBounds).filter((g) => g.min.z >= foot.min.z - 1e-9 && g.max.z <= foot.max.z + 1e-9);
      expect(under, name).toHaveLength(4);
      for (const g of under) expect(foot.min.y, name).toBeCloseTo(g.max.y);
      // as measured: 5 cm wide
      expect(foot.max.z - foot.min.z, name).toBeCloseTo(5, 5);
    }
    // each set in 4 cm from the box's front and back edge
    const wall = partBounds(part("side-right"));
    expect(wall.max.z - partBounds(part("foot-front")).max.z).toBeCloseTo(4, 5);
    expect(partBounds(part("foot-back")).min.z - wall.min.z).toBeCloseTo(4, 5);
  });

  it("names the wooden cash box alone - its walls, lid and foot battens - for the 3D view to turn about its middle", () => {
    expect(BOX_SHELL_PARTS.map((p) => p.name).sort()).toEqual(
      ["back-wall", "foot-back", "foot-front", "lid", "side-left", "side-right"].sort(),
    );
    const shell = modelBounds(BOX_SHELL_PARTS);
    const all = modelBounds([...BOX_PARTS, ...KITCHEN_PRINTER_PARTS]);
    // in the middle of the box across, not shifted towards the printer and the kitchen printer on its right
    expect((shell.min.x + shell.max.x) / 2).toBeCloseTo(0, 5);
    expect((all.min.x + all.max.x) / 2).toBeGreaterThan(10);
    // from the battens' underside to the lid's top
    expect(shell.min.y).toBeCloseTo(partBounds(part("foot-front")).min.y, 5);
    expect(shell.max.y).toBeCloseTo(partBounds(part("lid")).max.y, 5);
  });

  it("screws each foot batten to the side walls from below: two silver Torx screws at each end, sunk a little, beside the gliders", () => {
    const screws = BOX_PARTS.filter((p) => /^foot-screw-\d+$/.test(p.name));
    expect(screws.length).toBe(8);
    const gliders = BOX_PARTS.filter((p) => p.name.startsWith("glider-")).map(partBounds);
    for (const foot of ["foot-front", "foot-back"]) {
      const batten = partBounds(part(foot));
      const under = screws.filter((s) => s.position.z > batten.min.z && s.position.z < batten.max.z);
      expect(under.length, foot).toBe(4);
      for (const side of ["side-left", "side-right"]) {
        const wall = partBounds(part(side));
        const here = under.filter((s) => s.position.x > wall.min.x && s.position.x < wall.max.x);
        expect(here.length, `${foot} ${side}`).toBe(2);
        // side by side across the batten
        expect(Math.abs(here[0].position.z - here[1].position.z)).toBeGreaterThan(1.5);
        for (const s of here) {
          if (s.kind !== "cylinder") throw new Error("a screw head is round");
          expect(s.axis).toBe("y");
          expect(s.material).toBe("stainless");
          const b = partBounds(s);
          // its head under the wall, sunk a little into the batten's underside
          expect(b.min.x).toBeGreaterThanOrEqual(wall.min.x);
          expect(b.max.x).toBeLessThanOrEqual(wall.max.x);
          expect(b.min.z).toBeGreaterThan(batten.min.z);
          expect(b.max.z).toBeLessThan(batten.max.z);
          expect(b.min.y - batten.min.y).toBeGreaterThan(0.05);
          expect(b.min.y - batten.min.y).toBeLessThan(0.3);
          // in a round hole in the batten, just as wide as the head; wood above the head
          const feet = part(foot);
          if (feet.kind !== "flat") throw new Error("the batten is a flat outline with the holes");
          const hole = (feet.holes ?? []).find((h) => {
            const cx = h.reduce((sum, p) => sum + p.x, 0) / h.length + feet.position.x;
            const cz = h.reduce((sum, p) => sum + p.z, 0) / h.length + feet.position.z;
            return Math.hypot(cx - s.position.x, cz - s.position.z) < 0.01;
          });
          expect(hole, `${s.name} hole`).toBeDefined();
          for (const p of hole ?? []) {
            const d = Math.hypot(p.x + feet.position.x - s.position.x, p.z + feet.position.z - s.position.z);
            expect(d).toBeGreaterThan(s.radius - 1e-9);
            expect(d).toBeLessThan(s.radius + 0.05);
          }
          const above = partBounds(part(`${s.name}-wood`));
          expect(above.min.y).toBeCloseTo(b.max.y, 5);
          expect(above.max.y).toBeCloseTo(batten.max.y, 5);
          expect(above.max.x - above.min.x).toBeGreaterThan(2 * s.radius - 1e-9);
          for (const g of gliders) {
            const apart = b.max.x < g.min.x || b.min.x > g.max.x || b.max.z < g.min.z || b.min.z > g.max.z;
            expect(apart, `${s.name} / glider`).toBe(true);
          }
          // a six-lobed Torx recess in the middle of the head, seen from below
          const torx = part(`${s.name}-torx`);
          if (torx.kind !== "flat") throw new Error("the Torx recess is a flat outline");
          expect(torx.material).toBe("black");
          const t = partBounds(torx);
          expect(t.min.y).toBeLessThan(b.min.y);
          expect(t.max.x - t.min.x).toBeLessThan(2 * s.radius);
          expect((t.min.x + t.max.x) / 2).toBeCloseTo(s.position.x, 5);
          expect((t.min.z + t.max.z) / 2).toBeCloseTo(s.position.z, 1);
          const r = torx.outline.map((p) => Math.hypot(p.x, p.z));
          const lobes = r.filter((v, i) => v > r[(i + r.length - 1) % r.length] && v >= r[(i + 1) % r.length]);
          expect(lobes.length).toBe(6);
        }
      }
    }
  });

  it.each([
    { board: "back wall", screw: "back-screw", count: 4, parts: ["back-wall"] },
    {
      board: "board towards the monitor",
      screw: "inner-front-screw",
      count: 2,
      parts: ["inner-front"],
    },
  ])(
    "screws the side walls to the $board: $count silver Torx screws in each, 5 cm from its top and bottom, evenly between",
    ({ screw, count, parts }) => {
      const screws = BOX_PARTS.filter((p) => new RegExp(`^${screw}-\\d+$`).test(p.name));
      expect(screws.length).toBe(2 * count);
      const back = modelBounds(parts.map(part));
      for (const [side, outward] of [
        ["side-left", -1],
        ["side-right", 1],
      ] as const) {
        const wall = partBounds(part(side));
        const outer = outward > 0 ? wall.max.x : wall.min.x;
        const here = screws.filter((s) => Math.abs(s.position.x - outer) < 0.1);
        expect(here.length, side).toBe(count);
        const ys = here.map((s) => s.position.y).sort((a, b) => a - b);
        expect(ys[0] - back.min.y).toBeCloseTo(5, 5);
        expect(back.max.y - ys[count - 1]).toBeCloseTo(5, 5);
        for (let k = 2; k < count; k++) expect(ys[k] - ys[k - 1]).toBeCloseTo(ys[1] - ys[0], 5);
        for (const s of here) {
          if (s.kind !== "cylinder") throw new Error("a screw head is round");
          expect(s.axis).toBe("x");
          expect(s.material).toBe("stainless");
          const b = partBounds(s);
          // into the back wall's edge, its head on the wall's outside: not sunk, just on it
          expect(b.min.z).toBeGreaterThan(back.min.z);
          expect(b.max.z).toBeLessThan(back.max.z);
          const proud = outward > 0 ? b.max.x - wall.max.x : wall.min.x - b.min.x;
          expect(proud).toBeGreaterThanOrEqual(0);
          expect(proud).toBeLessThan(0.02);
          // a six-lobed Torx recess in the middle of the head, on its outside
          const torx = part(`${s.name}-torx`);
          if (torx.kind !== "profile") throw new Error("the Torx recess is an outline drawn out across");
          expect(torx.material).toBe("black");
          const t = partBounds(torx);
          expect(outward > 0 ? t.max.x > b.max.x : t.min.x < b.min.x).toBe(true);
          expect(t.max.z - t.min.z).toBeLessThan(2 * s.radius);
          expect((t.min.y + t.max.y) / 2).toBeCloseTo(s.position.y, 1);
          expect((t.min.z + t.max.z) / 2).toBeCloseTo(s.position.z, 5);
          const r = torx.outline.map((p) => Math.hypot(p.z - s.position.z, p.y - s.position.y));
          const lobes = r.filter((v, i) => v > r[(i + r.length - 1) % r.length] && v >= r[(i + 1) % r.length]);
          expect(lobes.length).toBe(6);
        }
      }
    },
  );

  it("screws the side walls to the middle board on the drawer: one silver Torx screw in each, in the middle of its edge", () => {
    const screws = BOX_PARTS.filter((p) => /^middle-screw-\d+$/.test(p.name));
    expect(screws.length).toBe(2);
    const board = partBounds(part("middle-board"));
    for (const side of ["side-left", "side-right"]) {
      const wall = partBounds(part(side));
      const here = screws.filter((s) => s.position.x > wall.min.x - 0.1 && s.position.x < wall.max.x + 0.1);
      expect(here.length, side).toBe(1);
      const [s] = here;
      if (s.kind !== "cylinder") throw new Error("a screw head is round");
      expect(s.axis).toBe("x");
      expect(s.material).toBe("stainless");
      expect(s.position.y).toBeCloseTo((board.min.y + board.max.y) / 2, 5);
      expect(s.position.z).toBeCloseTo((board.min.z + board.max.z) / 2, 5);
      // on the wall's outside, not sunk
      const b = partBounds(s);
      const proud = side === "side-right" ? b.max.x - wall.max.x : wall.min.x - b.min.x;
      expect(proud).toBeGreaterThanOrEqual(0);
      expect(proud).toBeLessThan(0.02);
      expect(part(`${s.name}-torx`).material).toBe("black");
    }
  });

  it("shows the drawer's metal bottom with only a narrow black edge", () => {
    const bottom = part("drawer-bottom");
    const b = partBounds(bottom);
    const drawer = partBounds(part("drawer"));
    expect(bottom.material).toBe("sheet");
    expect(b.max.y).toBeCloseTo(drawer.min.y);
    expect(b.min.x).toBeGreaterThan(drawer.min.x);
    expect(b.max.x).toBeLessThan(drawer.max.x);
    expect(b.min.z).toBeGreaterThan(drawer.min.z);
    expect(b.max.z).toBeLessThan(drawer.max.z);
  });

  it("stands the side walls and the drawer on the foot battens", () => {
    const feet = partBounds(part("foot-front"));
    for (const name of ["side-left", "side-right", "drawer"]) {
      expect(partBounds(part(name)).min.y, name).toBeCloseTo(feet.max.y);
    }
  });

  it("fits the back wall, middle board and drawer between the side walls", () => {
    const inner = { min: partBounds(part("side-left")).max.x, max: partBounds(part("side-right")).min.x };
    for (const name of ["back-wall", "middle-board", "drawer"]) {
      const b = partBounds(part(name));
      expect(b.min.x, name).toBeGreaterThanOrEqual(inner.min - 1e-9);
      expect(b.max.x, name).toBeLessThanOrEqual(inner.max + 1e-9);
    }
  });

  it("runs the back wall from the top of the side walls down to their lower edge", () => {
    const back = partBounds(part("back-wall"));
    const side = partBounds(part("side-left"));
    expect(back.min.y).toBeCloseTo(side.min.y);
    expect(back.max.y).toBeCloseTo(side.max.y);
  });

  it("stands the drawer's back against the back wall, its front 17 mm and the middle board 20 mm behind the side walls' front", () => {
    const wallFront = partBounds(part("side-left")).max.z;
    const drawerFront = partBounds(part("drawer-front")).max.z;
    expect(partBounds(part("drawer")).min.z).toBeCloseTo(partBounds(part("back-wall")).max.z, 9);
    expect(wallFront - drawerFront).toBeCloseTo(1.7);
    expect(wallFront - partBounds(part("middle-board")).max.z).toBeCloseTo(2);
  });

  it("builds the drawer to the Safescan LD-4141: 41 x 41.5 cm, 10.3 cm high as measured in the box", () => {
    const drawer = modelBounds([part("drawer"), part("drawer-front")]);
    expect(drawer.max.x - drawer.min.x).toBeCloseTo(41);
    expect(drawer.max.y - drawer.min.y).toBeCloseTo(10.3);
    expect(drawer.max.z - drawer.min.z).toBeCloseTo(41.5);
  });

  it("sets an inner panel with rounded corners flush into the drawer front frame (the part that slides out)", () => {
    const framePart = part("drawer-front");
    const frame = partBounds(framePart);
    const face = part("drawer-face");
    const b = partBounds(face);
    expect(face.kind).toBe("roundedPlate");
    if (face.kind === "roundedPlate") expect(face.radius).toBeGreaterThan(0);
    expect(b.min.x).toBeGreaterThan(frame.min.x);
    expect(b.max.x).toBeLessThan(frame.max.x);
    expect(b.min.y).toBeGreaterThan(frame.min.y);
    expect(b.max.y).toBeLessThan(frame.max.y);
    // one flush front: the panel's face level with the frame's
    expect(b.max.z).toBeCloseTo(frame.max.z, 5);
    // the frame has an opening the panel sits in, as wide and high as the panel
    if (framePart.kind !== "section") throw new Error("the frame is an outline with an opening");
    const [hole] = framePart.holes ?? [];
    expect(hole).toBeDefined();
    const xs = hole.map((p) => p.x + framePart.position.x);
    const ys = hole.map((p) => p.y + framePart.position.y);
    expect(Math.min(...xs)).toBeCloseTo(b.min.x, 5);
    expect(Math.max(...xs)).toBeCloseTo(b.max.x, 5);
    expect(Math.min(...ys)).toBeCloseTo(b.min.y, 5);
    expect(Math.max(...ys)).toBeCloseTo(b.max.y, 5);
  });

  it("lays out the drawer front like the Safescan: long slot left of centre, round lock and label on the right", () => {
    const front = partBounds(part("drawer-face"));
    const slot = partBounds(part("drawer-slot"));
    const lock = part("drawer-lock");
    const label = partBounds(part("drawer-label"));
    expect(lock.kind).toBe("cylinder");
    // a silver lock: its ring and its core
    expect(lock.material).toBe("chrome");
    expect(part("drawer-lock-core").material).toBe("chrome");
    expect(slot.max.x - slot.min.x).toBeGreaterThan(15);
    expect((slot.min.x + slot.max.x) / 2).toBeLessThan(0);
    expect(lock.position.x).toBeGreaterThan(0);
    expect((label.min.x + label.max.x) / 2).toBeGreaterThan(lock.position.x);
    expect((label.min.y + label.max.y) / 2).toBeGreaterThan(lock.position.y);
    for (const name of ["drawer-slot", "drawer-lock", "drawer-label"]) {
      expect(partBounds(part(name)).min.z, name).toBeGreaterThanOrEqual(front.max.z - 0.1);
    }
  });

  it("lays the lid onto the side walls", () => {
    expect(partBounds(part("lid")).min.y).toBeCloseTo(partBounds(part("side-left")).max.y);
  });

  it("finishes the lid with boat varnish over the white glaze (the 3D view leaves its underside out)", () => {
    expect(part("lid").material).toBe("varnished");
    // nothing else: the walls and boards are only glazed
    expect(BOX_PARTS.filter((p) => p.material === "varnished").map((p) => p.name)).toEqual(["lid"]);
  });

  it("puts the monitor on two 12 mm blocks lying on the middle board", () => {
    for (const name of ["monitor-block-left", "monitor-block-right"]) {
      const block = partBounds(part(name));
      expect(block.max.y - block.min.y, name).toBeCloseTo(1.2);
      expect(block.min.y, name).toBeCloseTo(partBounds(part("middle-board")).max.y);
    }
  });

  it("lays the two blocks half over the notch, reaching back over it, so the monitor stand's foot cannot lift out", () => {
    const board = part("middle-board");
    if (board.kind !== "flat") throw new Error("the narrow board is no flat part");
    const foot = partBounds(part("monitor-stand-base"));
    const b = partBounds(board);
    // the notch across, where it meets the board's back face
    const back = board.outline.filter((q) => Math.abs(q.z + board.position.z - b.min.z) < 0.01 && Math.abs(q.x) < 15);
    const notch = Math.max(...back.map((q) => Math.abs(q.x)));
    for (const name of ["monitor-block-left", "monitor-block-right"]) {
      const block = partBounds(part(name));
      const w = block.max.x - block.min.x;
      // half of it over the notch
      const over = Math.min(block.max.x, notch) - Math.max(block.min.x, -notch);
      expect(over, name).toBeCloseTo(w / 2, 1);
      // reaching back over the notch and a little past the board's back face, above the foot
      expect(block.min.z, name).toBeLessThan(b.min.z);
      expect(b.min.z - block.min.z, name).toBeLessThan(1.5);
      expect(block.max.z, name).toBeGreaterThan(foot.max.z);
      expect(block.min.y, name).toBeGreaterThan(foot.max.y);
    }
  });

  it("keeps the monitor behind the front edge of the side walls", () => {
    expect(partBounds(part("monitor")).max.z).toBeLessThanOrEqual(partBounds(part("side-left")).max.z);
  });

  it("leans the monitor at 45 degrees and rests it on the blocks", () => {
    const monitor = cuboid("monitor");
    expect(monitor.tilt).toBeCloseTo(-Math.PI / 4);
    expect(partBounds(monitor).min.y).toBeCloseTo(partBounds(part("monitor-block-left")).max.y);
  });

  it("shows no black strip above the drawer front: it reaches up to the wood lying on the drawer", () => {
    expect(partBounds(part("drawer-front")).max.y).toBeCloseTo(partBounds(part("middle-board")).min.y);
  });

  it("puts the screen in front of the monitor with the same tilt", () => {
    const screen = cuboid("screen");
    const monitor = cuboid("monitor");
    expect(screen.tilt).toBe(monitor.tilt);
    expect(screen.position.z).toBeGreaterThan(monitor.position.z);
  });

  it("sets the app screen flush into the monitor front, not standing out", () => {
    const monitor = cuboid("monitor");
    const screen = cuboid("screen");
    const tilt = monitor.tilt ?? 0;
    // distance of the screen's front face from the monitor's front face, along the monitor normal
    const out =
      -Math.sin(tilt) * (screen.position.y - monitor.position.y) +
      Math.cos(tilt) * (screen.position.z - monitor.position.z) +
      screen.size.d / 2 -
      monitor.size.d / 2;
    expect(out).toBeGreaterThan(0);
    expect(out).toBeLessThan(0.02);
    expect(BOX_PARTS.some((p) => p.name === "screen-glass")).toBe(false);
  });

  it("builds the monitor to the iiyama drawing: front 381 x 230.5 mm, 46 mm deep with the rear housing", () => {
    const front = cuboid("monitor").size;
    const back = cuboid("monitor-back").size;
    expect(front.w).toBeCloseTo(38.1);
    expect(front.h).toBeCloseTo(23.05);
    expect(back.w).toBeCloseTo(22.25);
    expect(front.d + back.d).toBeCloseTo(4.6);
  });

  it("fills the 15.6 inch panel (344 x 194 mm visible) with the app screen", () => {
    const screen = cuboid("screen").size;
    expect(screen.w).toBeCloseTo(34.4, 1);
    expect(screen.h).toBeCloseTo(19.35, 1);
  });

  it("tells the framed app view the sizes of the box seen from the front, as the parts have them", () => {
    expect(FRONT_VIEW.board).toBeCloseTo(extent("foot-front").h, 5);
    expect(FRONT_VIEW.board).toBeCloseTo(cuboid("lid").size.h, 5);
    expect(FRONT_VIEW.board).toBeCloseTo(extent("middle-board").h, 5);
    expect(FRONT_VIEW.board).toBeCloseTo(profile("side-left").thickness, 5);
    const left = partBounds(part("side-left"));
    const right = partBounds(part("side-right"));
    expect(FRONT_VIEW.innerWidth).toBeCloseTo(right.min.x - left.max.x, 5);
    expect(FRONT_VIEW.monitorWidth).toBeCloseTo(cuboid("monitor").size.w, 5);
    expect(FRONT_VIEW.panelWidth).toBeCloseTo(cuboid("screen").size.w, 5);
    expect(FRONT_VIEW.drawerHeight).toBeCloseTo(extent("drawer-front").h, 1);
    // the side wall's front edge stands upright from its foot up to where it bends back
    const wall = profile("side-left");
    const front = Math.max(...wall.outline.map((p) => p.z));
    const upright = wall.outline.filter((p) => p.z === front).map((p) => p.y);
    expect(Math.max(...upright) - Math.min(...upright)).toBeCloseTo(FRONT_VIEW.wallFront, 5);
    const gliders = BOX_PARTS.filter((p) => p.name.startsWith("glider-")).map(partBounds);
    for (const g of gliders) {
      expect(g.max.y - g.min.y).toBeCloseTo(FRONT_VIEW.glider.h, 5);
      expect((g.max.x - g.min.x) / 2).toBeCloseTo(FRONT_VIEW.glider.radius, 5);
      expect(FRONT_VIEW.glider.x.some((x) => Math.abs(x - (g.min.x + g.max.x) / 2) < 1e-6)).toBe(true);
    }
  });

  it("tells the framed app view how wide the monitor's border is, as shares of the screen", () => {
    const front = cuboid("monitor").size;
    const screen = cuboid("screen").size;
    expect(MONITOR_BORDER.x * screen.w).toBeCloseTo((front.w - screen.w) / 2, 5);
    expect(MONITOR_BORDER.y * screen.h).toBeCloseTo((front.h - screen.h) / 2, 5);
    expect(SCREEN_ASPECT).toBeCloseTo(screen.w / screen.h, 5);
  });

  it("sets the monitor 1 cm back from the sloped wall edges, parallel to them", () => {
    const monitor = cuboid("monitor");
    const tilt = monitor.tilt ?? 0;
    const faceY = monitor.position.y - (Math.sin(tilt) * monitor.size.d) / 2;
    const faceZ = monitor.position.z + (Math.cos(tilt) * monitor.size.d) / 2;
    const wall = profile("side-left");
    const front = Math.max(...wall.outline.map((p) => p.z));
    const slopeFoot = Math.max(...wall.outline.filter((p) => p.z === front).map((p) => p.y));
    // signed distance of the monitor's front face to the plane of the sloped wall edges (outwards positive)
    const distance = (faceZ - front + (faceY - slopeFoot)) * Math.SQRT1_2;
    expect(distance).toBeCloseTo(-1);
  });

  it("stands a SumUp Solo card terminal in its white cradle on the floor left of the box, its screen to the front", () => {
    const cradle = partBounds(part("sumup-cradle"));
    const device = part("sumup-device");
    if (device.kind !== "roundedPlate") throw new Error("the device is no rounded plate");
    const screen = part("sumup-screen");
    const box = partBounds(part("side-left"));
    expect(part("sumup-cradle").material).toBe("sumupWhite");
    expect(device.material).toBe("sumupWhite");
    expect(screen.material).toBe("sumupScreen");
    // on the floor, left of the box, beside it
    // (on its two black rubber strips, one at the front and one at the back)
    const feet = [1, 2].map((k) => partBounds(part(`sumup-cradle-foot-${k}`)));
    for (const foot of feet) {
      expect(foot.min.y).toBeCloseTo(0, 5);
      expect(foot.max.y).toBeCloseTo(cradle.min.y, 5);
      expect(foot.min.x).toBeGreaterThan(cradle.min.x);
      expect(foot.max.x).toBeLessThan(cradle.max.x);
      expect(foot.max.x - foot.min.x).toBeGreaterThan(5 * (foot.max.z - foot.min.z));
    }
    expect(part("sumup-cradle-foot-1").material).toBe("rubber");
    expect(feet[0].min.z).toBeGreaterThan(feet[1].max.z + 5);
    expect(feet[0].max.z).toBeLessThan(cradle.max.z);
    expect(feet[1].min.z).toBeGreaterThan(cradle.min.z);
    // (one plate with rounded corners under all of it, the strips on it)
    const base = part("sumup-cradle-base");
    if (base.kind !== "flat") throw new Error("the plate underneath is no outline");
    const plate = partBounds(base);
    expect(plate.max.y).toBeCloseTo(cradle.min.y, 5);
    expect(plate.min.y).toBeGreaterThan(0);
    expect(plate.max.x - plate.min.x).toBeGreaterThan(cradle.max.x - cradle.min.x - 1);
    expect(plate.max.z - plate.min.z).toBeGreaterThan(cradle.max.z - cradle.min.z - 1);
    expect(base.outline.length).toBeGreaterThan(8);
    for (const foot of feet) {
      expect(foot.min.z).toBeGreaterThan(plate.min.z);
      expect(foot.max.z).toBeLessThan(plate.max.z);
    }
    expect(cradle.min.y).toBeLessThan(0.2);
    const all = modelBounds(BOX_PARTS.filter((p) => p.name.startsWith("sumup-")));
    expect(all.max.x).toBeLessThan(box.min.x);
    expect(box.min.x - all.max.x).toBeLessThan(10);
    // about the Solo's size, leaning back a little in the cradle, its screen on its front
    const d = partBounds(device);
    expect(d.max.x - d.min.x).toBeCloseTo(8.2, 1);
    expect("tilt" in device ? (device.tilt ?? 0) : 0).toBeLessThan(0);
    expect(d.min.y).toBeLessThan(cradle.max.y);
    expect(d.min.y).toBeGreaterThan(cradle.min.y);
    expect(screen.position.z).toBeGreaterThan(device.position.z);
    expect(screen.position.y).toBeGreaterThan(device.position.y - 0.5);
    // the cradle low at the front, rising towards the back behind the device
    const body = part("sumup-cradle");
    if (body.kind !== "relief") throw new Error("the cradle's body is no solid under a top line");
    const outline = body.top;
    const front = Math.max(...outline.map((p) => p.z));
    const back = Math.min(...outline.map((p) => p.z));
    const heightAt = (z: number) => Math.max(...outline.filter((p) => Math.abs(p.z - z) < 1).map((p) => p.y));
    expect(heightAt(back)).toBeGreaterThan(heightAt(front) + 1.2);
    // the device lies flat on the cradle's slope, parallel to it: its longest rising edge has the device's angle
    const edges = outline
      .map((p, i) => ({ from: p, to: outline[(i + 1) % outline.length] }))
      .filter((e) => e.to.y > e.from.y && e.to.z < e.from.z);
    const slope = edges.reduce((a, b) =>
      Math.hypot(b.to.z - b.from.z, b.to.y - b.from.y) > Math.hypot(a.to.z - a.from.z, a.to.y - a.from.y) ? b : a,
    );
    const lean = "tilt" in device ? -(device.tilt ?? 0) : 0;
    expect(Math.atan2(slope.to.y - slope.from.y, slope.from.z - slope.to.z)).toBeCloseTo(Math.PI / 2 - lean, 5);
    expect(lean).toBeGreaterThan(Math.PI / 4);
    // the SumUp logo lying on the cradle's front lip, before the device
    const logo = part("sumup-logo");
    expect(logo.material).toBe("sumupLogo");
    const mark = partBounds(logo);
    expect(mark.max.z).toBeLessThan(cradle.max.z);
    expect(mark.min.z).toBeGreaterThan(cradle.max.z - 1.5);
    // (on the lip's top, which rises at the device's angle too)
    expect("tilt" in logo ? logo.tilt : 0).toBeCloseTo(-lean, 5);
    const noseTop = Math.max(...outline.filter((p) => p.z > front - 0.3 - 1e-6).map((p) => p.y));
    expect(mark.min.y).toBeGreaterThan(noseTop - 0.05);
    expect(mark.max.y).toBeLessThan(noseTop + 0.6);
    expect(mark.max.z).toBeLessThan(d.max.z + 1.5);
    // the cradle and the device are things of their own: a wall either side of the bed, as wide together as the
    // cradle; the device between the walls, its face level with their tops at the front, its sides free behind
    const walls = [1, 2].map((k) => partBounds(part(`sumup-cradle-wall-${k}`)));
    expect(walls[1].max.x - walls[0].min.x).toBeCloseTo(9.1, 5);
    // as measured on the real one: 91 x 95 mm, the back 42 high; the walls' peak 34 from the front, their notch 60
    // from the front; the device 82 x 82 x 17 mm, its screen 65 x 65. The front's height follows from the bed and
    // the lip's top lying only 1 mm over the device's face: about 2 cm at the front's rounded nose
    expect(cradle.max.z - cradle.min.z).toBeCloseTo(9.5, 5);
    expect(noseTop).toBeGreaterThan(1.7);
    expect(noseTop).toBeLessThan(2.2);
    expect(cradle.max.y).toBeCloseTo(4.2, 9);
    // the back's upper edge is not rounded: the bed's line runs straight into it, at the back's full height (only
    // seen from above the back's corners are round, with the outline)
    const backEnd = outline.filter((p) => p.z < back + 1);
    expect(backEnd).toHaveLength(1);
    expect(backEnd[0]).toEqual({ z: back, y: 4.2 });

    const wall = part("sumup-cradle-wall-1");
    if (wall.kind !== "profile") throw new Error("the wall is no profile");
    const peak = wall.outline.find((p) => Math.abs(front - p.z - 3.4) < 1e-6);
    const notch = wall.outline.find((p) => Math.abs(front - p.z - 6) < 1e-6);
    expect(peak).toBeDefined();
    expect(notch).toBeDefined();
    // (the peak then about as high as measured, 31 mm)
    expect(peak?.y ?? 0).toBeGreaterThan(3);
    expect(peak?.y ?? 0).toBeLessThan(3.6);
    expect(peak?.y ?? 0).toBeGreaterThan((notch?.y ?? 0) + 0.5);
    // everything of the walls that rises towards the back does so at the device's angle (25 degrees): from the
    // lip up to the peak, and from the notch up to the back with the bed; between the two they come down
    const rising = wall.outline
      .map((p, i) => ({ from: p, to: wall.outline[(i + 1) % wall.outline.length] }))
      .filter((e) => e.to.z < e.from.z && e.to.y > e.from.y && Math.hypot(e.to.z - e.from.z, e.to.y - e.from.y) > 1);
    expect(rising).toHaveLength(1);
    expect(rising[0].to).toEqual(peak);
    // (from the notch on the wall is the bed's line: the body's own long rising edge runs through the notch)
    const bed = outline
      .map((p, i) => ({ from: p, to: outline[(i + 1) % outline.length] }))
      .filter((e) => e.to.z < e.from.z && e.to.y > e.from.y && Math.hypot(e.to.z - e.from.z, e.to.y - e.from.y) > 3);
    expect(bed).toHaveLength(1);
    for (const e of [...rising, ...bed]) {
      expect((Math.atan2(e.to.y - e.from.y, e.from.z - e.to.z) * 180) / Math.PI).toBeCloseTo(25, 1);
    }
    const onBed =
      bed[0].from.y +
      ((bed[0].from.z - (notch?.z ?? 0)) * Math.sin((25 * Math.PI) / 180)) / Math.cos((25 * Math.PI) / 180);
    expect(notch?.y ?? 0).toBeCloseTo(onBed, 2);
    expect(device.size).toEqual({ w: 8.2, h: 8.2, d: 1.7 });
    expect("size" in screen ? [screen.size.w, screen.size.h] : []).toEqual([6.5, 6.5]);
    // the cradle's bed and the device rise at 25 degrees alike, the device's face about level with the walls' peak
    const out = { y: Math.sin(lean), z: Math.cos(lean) };
    const face = {
      y: device.position.y + (out.y * device.size.d) / 2,
      z: device.position.z + (out.z * device.size.d) / 2,
    };
    const peakZ = wall.position.z + front - 3.4;
    const faceAtPeak = face.y + ((face.z - peakZ) * Math.cos(lean)) / Math.sin(lean);
    expect(Math.abs(faceAtPeak - (peak?.y ?? 0))).toBeLessThan(0.8);
    expect(((Math.PI / 2 - lean) * 180) / Math.PI).toBeCloseTo(25, 1);
    // (the body as wide as all of it; the walls stand on it at its sides)
    expect(walls[0].min.x).toBeCloseTo(cradle.min.x, 5);
    expect(walls[1].max.x).toBeCloseTo(cradle.max.x, 5);
    // its underside completely flat (it lies flat on the table, on next to nothing of rubber), nothing rounded
    // there; only its upright edges are rounded, as much as the device's corners
    expect(body.from).toBeLessThan(0.05);
    expect(cradle.min.y).toBeCloseTo(body.from, 9);
    const inner = { x: 9.1 / 2 - device.radius, z: 9.5 / 2 - device.radius };
    const round = body.outline.filter((p) => Math.abs(p.x) > inner.x + 1e-6 && Math.abs(p.z) > inner.z + 1e-6);
    expect(round.length).toBeGreaterThan(4 * 5);
    for (const p of round) {
      expect(Math.hypot(Math.abs(p.x) - inner.x, Math.abs(p.z) - inner.z)).toBeCloseTo(device.radius, 5);
    }
    // along their rising front part the walls are 5 mm wide at the top instead of 3: they reach over the device's
    // face there (just clear of it), so it only slides out up its slope
    const rails = [1, 2].map((k) => part(`sumup-cradle-rail-${k}`));
    rails.forEach((rail, k) => {
      if (rail.kind !== "profile") throw new Error("the rail is no profile");
      const r = partBounds(rail);
      const inside = k === 0 ? r.max.x : r.min.x;
      const outside = k === 0 ? r.min.x : r.max.x;
      expect(Math.abs(outside - (k === 0 ? walls[0].max.x : walls[1].min.x))).toBeLessThan(1e-9);
      expect(Math.abs(inside - (k === 0 ? cradle.min.x : cradle.max.x))).toBeCloseTo(0.5, 5);
      expect(Math.abs(inside - device.position.x)).toBeLessThan(device.size.w / 2);
      // every point of it between the device's face and the wall's top line, from the lip to the peak
      for (const p of rail.outline) {
        const above =
          (p.y + rail.position.y - device.position.y) * out.y + (p.z + rail.position.z - device.position.z) * out.z;
        expect(above).toBeGreaterThan(device.size.d / 2 + 0.005);
        expect(above).toBeLessThan(device.size.d / 2 + 0.6);
        expect(p.z).toBeGreaterThan((peak?.z ?? 0) - 0.6);
        expect(p.z).toBeLessThan(front - 1 + 0.2);
        expect(p.y).toBeLessThan((peak?.y ?? 0) + 1e-6);
      }
      expect(rail.material).toBe("sumupWhite");
    });
    expect(d.min.x).toBeGreaterThan(walls[0].max.x);
    expect(d.max.x).toBeLessThan(walls[1].min.x);
    expect(walls[0].max.y).toBeLessThan(d.max.y);
    expect(walls[0].max.y).toBeGreaterThan(cradle.max.y - 1.5);
    const mine = BOX_PARTS.filter((p) => p.name.startsWith("sumup-"));
    const taken = mine.filter((p) => /^sumup-(device|screen)/.test(p.name)).map((p) => p.name);
    expect(taken.sort()).toEqual([
      "sumup-device",
      "sumup-device-button",
      "sumup-device-port",
      "sumup-device-slot",
      "sumup-screen",
    ]);
    expect(mine.length - taken.length).toBe(16);
    // as in the photo from behind: where the cable comes out at the foot of the cradle's back, in its middle, it is
    // half-round and white (no dark square); the white cable is 1 m long: coiled up lying on the floor behind the
    // cradle, a USB-C plug at its end (white housing, metal tip)
    const outlet = part("sumup-cradle-outlet");
    if (outlet.kind !== "section") throw new Error("the outlet is no cross-section");
    expect(outlet.material).toBe("sumupWhite");
    const hole = partBounds(outlet);
    expect((hole.min.x + hole.max.x) / 2).toBeCloseTo((cradle.min.x + cradle.max.x) / 2, 5);
    expect(hole.min.z).toBeLessThan(cradle.min.z);
    expect(hole.max.z).toBeCloseTo(cradle.min.z, 5);
    expect(hole.min.y).toBeCloseTo(0, 9);
    expect(hole.max.y).toBeCloseTo((hole.max.x - hole.min.x) / 2, 5);
    for (const p of outlet.outline) expect(Math.hypot(p.x, p.y)).toBeCloseTo(hole.max.y, 5);
    expect(outlet.outline.length).toBeGreaterThan(8);
    const cable = part("sumup-cable");
    if (cable.kind !== "tube") throw new Error("the cable is no tube");
    expect(cable.material).toBe("sumupWhite");
    const run = cable.points.map((p) => ({
      x: p.x + cable.position.x,
      y: p.y + cable.position.y,
      z: p.z + cable.position.z,
    }));
    expect(run[0].z).toBeCloseTo(cradle.min.z, 5);
    expect(run[0].x).toBeCloseTo((cradle.min.x + cradle.max.x) / 2, 5);
    expect(run[0].y + cable.radius).toBeLessThan(hole.max.y);
    for (const p of run) expect(p.y - cable.radius).toBeGreaterThan(0);
    const housing = partBounds(part("sumup-cable-plug"));
    const tip = partBounds(part("sumup-cable-plug-tip"));
    const length = run
      .slice(1)
      .reduce((sum, p, i) => sum + Math.hypot(p.x - run[i].x, p.y - run[i].y, p.z - run[i].z), 0);
    expect(length + (housing.max.x - tip.min.x)).toBeGreaterThan(97);
    expect(length + (housing.max.x - tip.min.x)).toBeLessThan(103);
    // the coil: behind the cradle, clear of it, in turns of one size lying on top of each other
    const coilMiddle = { x: run[0].x - 2.7, z: cradle.min.z - 0.8 - 2.7 };
    const turning = run.filter((p) => Math.abs(Math.hypot(p.x - coilMiddle.x, p.z - coilMiddle.z) - 2.7) < 0.05);
    expect(turning.length).toBeGreaterThan(run.length - 5);
    expect(cradle.min.z - Math.max(...turning.map((p) => p.z))).toBeCloseTo(0.8, 1);
    expect(Math.min(...turning.map((p) => p.x))).toBeGreaterThan(cradle.min.x - 1.5);
    expect(Math.max(...turning.map((p) => p.x))).toBeLessThan(cradle.max.x);
    expect(Math.max(...turning.map((p) => p.y))).toBeLessThan(2);
    // (each turn the cable's thickness higher than the one below)
    const perTurn = Math.round(360 / 20);
    for (let i = perTurn; i < turning.length; i++) {
      expect(turning[i].y - turning[i - perTurn].y).toBeCloseTo(2 * cable.radius, 2);
    }
    // the plug at the cable's end, lying on the floor beside the coil, behind the cradle
    expect(part("sumup-cable-plug").material).toBe("sumupWhite");
    expect(part("sumup-cable-plug-tip").material).toBe("metal");
    const last = run[run.length - 1];
    expect(housing.max.x).toBeCloseTo(last.x, 5);
    expect(last.z).toBeGreaterThan(housing.min.z);
    expect(last.z).toBeLessThan(housing.max.z);
    expect(housing.min.y).toBeCloseTo(0, 9);
    expect(tip.max.x).toBeCloseTo(housing.min.x, 5);
    // (the tip the USB-C's size, 8.3 x 2.5 mm, in the middle of the housing's end)
    expect(tip.max.z - tip.min.z).toBeCloseTo(0.83, 5);
    expect(tip.max.y - tip.min.y).toBeCloseTo(0.25, 5);
    expect((tip.min.y + tip.max.y) / 2).toBeCloseTo((housing.min.y + housing.max.y) / 2, 5);
    expect(housing.max.z).toBeLessThan(cradle.min.z);
    // seen square onto the device, the opening is rounded where the rails meet the lip, like the device's lower
    // corners: a fillet either side, lying over the device's corner there, in the device's plane
    [1, 2].forEach((k) => {
      const fillet = part(`sumup-cradle-corner-${k}`);
      if (fillet.kind !== "flat") throw new Error("the fillet is no outline");
      expect(fillet.material).toBe("sumupWhite");
      expect(fillet.tilt).toBeCloseTo(Math.PI / 2 - lean, 9);
      const side = k === 1 ? -1 : 1;
      // (its place measured from the device's middle: across, up its face, out of it)
      const by = { y: fillet.position.y - device.position.y, z: fillet.position.z - device.position.z };
      const above = by.y * out.y + by.z * out.z;
      expect(above - fillet.thickness / 2).toBeGreaterThan(device.size.d / 2);
      expect(above - fillet.thickness / 2).toBeLessThan(device.size.d / 2 + 0.1);
      const up = by.y * Math.cos(lean) - by.z * Math.sin(lean);
      // the middle of the device's rounded corner
      const round = { x: side * (device.size.w / 2 - device.radius), up: -device.size.h / 2 + device.radius };
      const points = fillet.outline.map((p) => ({ x: fillet.position.x - device.position.x + p.x, up: up - p.z }));
      for (const p of points) {
        expect(Math.hypot(p.x - round.x, p.up - round.up)).toBeGreaterThan(device.radius - 0.3);
        expect(Math.abs(p.x)).toBeLessThan(device.size.w / 2);
        expect(p.up).toBeGreaterThan(-device.size.h / 2 - 1e-6);
        expect(p.up).toBeLessThan(round.up + 0.2 + 1e-6);
      }
      expect(points.length).toBeGreaterThan(6);
      expect(Math.max(...points.map((p) => Math.abs(p.x)))).toBeCloseTo(9.1 / 2 - 0.5, 5);
    });
    expect(mine.some((p) => p.name === "sumup-cradle-base")).toBe(true);
    // cast in one piece: the walls' edges are not rounded, their faces run on from the bed's
    for (const k of [1, 2]) expect("rounding" in part(`sumup-cradle-wall-${k}`)).toBe(false);
    // the card's slot in the device's upper end, dark, along it
    const slot = partBounds(part("sumup-device-slot"));
    expect(part("sumup-device-slot").material).toBe("black");
    expect(slot.max.x - slot.min.x).toBeGreaterThan(5);
    expect(slot.max.x - slot.min.x).toBeLessThan(d.max.x - d.min.x - 2);
    expect(slot.min.z).toBeLessThan(device.position.z - 3);
    expect(slot.max.y).toBeGreaterThan(device.position.y + 1);
    // the screen in the middle of the device's face, the button on its right side, the plug under its port
    expect(screen.position.x).toBeCloseTo(device.position.x, 5);
    expect(partBounds(part("sumup-device-button")).min.x).toBeCloseTo(d.max.x, 5);
    const plug = partBounds(part("sumup-cradle-plug"));
    const port = partBounds(part("sumup-device-port"));
    expect(part("sumup-cradle-plug").material).toBe("metal");
    expect(Math.abs((plug.min.z + plug.max.z) / 2 - (port.min.z + port.max.z) / 2)).toBeLessThan(0.5);
    expect(plug.min.y).toBeGreaterThan(0);
  });

  it("rounds the edges and the corners of every wooden board of the cash box and of the kitchen printer, like the kitchen printer's lid", () => {
    const rounding = (p: BoxPart): number | undefined => ("rounding" in p ? p.rounding : undefined);
    const cornerOf = (p: BoxPart): number | undefined => ("corner" in p ? p.corner : undefined);
    // (the corners as much as the edges; nothing but the boards has rounded corners)
    for (const p of [...BOX_PARTS, ...KITCHEN_PRINTER_PARTS]) {
      const wooden = ["wood", "spruce", "varnished"].includes(p.material);
      expect(cornerOf(p), p.name).toBe(wooden && rounding(p) !== undefined ? 0.3 : undefined);
    }
    const lid = KITCHEN_PRINTER_PARTS.find((p) => p.name === "kitchen-lid");
    if (!lid) throw new Error("no kitchen-lid");
    // sealed with boat varnish, the same tone as the cash box's lid
    for (const p of KITCHEN_PRINTER_PARTS.filter((q) => /^kitchen-lid(-corner)?$/.test(q.name)))
      expect(p.material, p.name).toBe(BOX_PARTS.find((q) => q.name === "lid")?.material);
    expect(rounding(lid)).toBeCloseTo(0.3, 9);
    const boards = [
      "foot-front",
      "foot-back",
      "side-left",
      "side-right",
      "back-wall",
      "lid",
      "inner-front",
      "inner-shelf",
      "inner-divider",
      "middle-board",
      "printer-side-board",
      "printer-board",
    ];
    for (const name of boards) expect(rounding(part(name)), name).toBe(rounding(lid));
    // (all its boards; the lid's round pegs are no boards)
    for (const p of KITCHEN_PRINTER_PARTS.filter((k) => k.material === "wood" && k.kind !== "lathe")) {
      expect(rounding(p), p.name).toBe(rounding(lid));
    }
    // only wood, and only boards: nothing else, no thin strip, no plug over a screw
    for (const p of [...BOX_PARTS, ...KITCHEN_PRINTER_PARTS]) {
      const wooden = ["wood", "spruce", "varnished"].includes(p.material);
      if (!wooden) expect(rounding(p) === undefined || !boards.includes(p.name), p.name).toBe(true);
      if (wooden && rounding(p) !== undefined) {
        const b = partBounds(p);
        expect(Math.min(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), p.name).toBeGreaterThan(1);
      }
    }
    expect(rounding(part("foot-screw-1-wood"))).toBeUndefined();
  });

  it("holds the kitchen printer's lid with five wooden pegs, a hole in the lid over each", () => {
    const named = (pattern: RegExp): BoxPart[] => KITCHEN_PRINTER_PARTS.filter((p) => pattern.test(p.name));
    const box = modelBounds(named(/^kitchen-(side-left|side-right|back)$/));
    const pegs = named(/^kitchen-peg-\d$/);
    const holes = named(/^kitchen-lid-hole-\d$/);
    expect(pegs).toHaveLength(5);
    expect(holes).toHaveLength(5);
    // three corners 3 cm from the front or back; at the cut-off corner two, each 5.5 cm from it
    const spots = pegs.map((p) => ({ x: p.position.x - box.min.x, z: p.position.z - box.min.z }));
    const expected = [
      { x: 0.9, z: 23 },
      { x: 27.1, z: 23 },
      { x: 0.9, z: 3 },
      { x: 27.1, z: 5.5 },
      { x: 22.5, z: 0.9 },
    ];
    expected.forEach((spot, i) => {
      expect(spots[i].x).toBeCloseTo(spot.x, 5);
      expect(spots[i].z).toBeCloseTo(spot.z, 5);
    });
    // the cut-off corner's two under the lid's corner piece, the others under the lid
    const corner = partBounds(named(/^kitchen-lid-corner$/)[0]);
    const under = pegs.filter((p) => p.position.x > corner.min.x && p.position.z < corner.max.z);
    expect(under.map((p) => p.name)).toEqual(["kitchen-peg-4", "kitchen-peg-5"]);
    pegs.forEach((peg, i) => {
      const b = partBounds(peg);
      // 5 mm thick, glazed white like the box, the top edge bevelled at 45 degrees
      expect(b.max.x - b.min.x).toBeCloseTo(0.5, 5);
      expect(peg.material).toBe("wood");
      if (peg.kind !== "lathe") throw new Error("peg not turned");
      const [rim, tip] = peg.profile.slice(-3);
      expect(rim.r - tip.r).toBeCloseTo(tip.along - rim.along, 9);
      expect(tip.along - rim.along).toBeGreaterThan(0);
      // 1 cm proud of the walls, staying when the lid comes off; the hole right over it, moving with the lid
      expect(b.max.y - box.max.y).toBeCloseTo(1, 5);
      expect(b.min.y).toBeLessThan(box.max.y);
      expect(peg.movesWithKitchenLid).toBeUndefined();
      expect(holes[i].position.x).toBeCloseTo(peg.position.x, 9);
      expect(holes[i].position.z).toBeCloseTo(peg.position.z, 9);
      expect(partBounds(holes[i]).max.y).toBeCloseTo(box.max.y, 9);
      expect(holes[i].movesWithKitchenLid ?? holes[i].movesWithKitchenCorner).toBe(true);
    });
  });

  it("stands the kitchen printer in a wooden box of its own right of the cash box, the same printer in it", () => {
    const kitchen = (name: string): BoxPart => {
      const found = KITCHEN_PRINTER_PARTS.find((p) => p.name === `kitchen-${name}`);
      if (!found) throw new Error(`no kitchen-${name}`);
      return found;
    };
    // a thing of its own: none of its parts belongs to the cash box; its lid comes off by a click on it, and its
    // printer's paper cover opens like the cash box's (lever and opened cover clickable), on its own
    for (const p of KITCHEN_PRINTER_PARTS) {
      expect(p.name.startsWith("kitchen-")).toBe(true);
      expect(BOX_PARTS.some((b) => b.name === p.name)).toBe(false);
      const original = BOX_PARTS.find((b) => `kitchen-${b.name}` === p.name);
      // (a click on the mains cable or its plug takes the cable out; on the router's antenna it unfolds that)
      const mainsCable = /^kitchen-mains-(cable|plug)/.test(p.name);
      const own = p.name === "kitchen-router-antenna" ? "kitchenAntenna" : undefined;
      const clicked = mainsCable ? "kitchenCable" : original?.toggles ? "kitchenPrinter" : own;
      // (the lid's corner piece with its two holes moves on its own way, but a click on it takes the whole lid)
      const onCorner = /^kitchen-lid-(corner|hole-[45])$/.test(p.name);
      const onLid = /^kitchen-lid/.test(p.name) && !onCorner;
      expect(p.toggles?.device).toBe(onLid || onCorner ? "kitchenLid" : clicked);
      expect(p.toggles?.blockedBy).toBeUndefined();
      expect(p.movesWithKitchenLid).toBe(onLid ? true : undefined);
      expect(p.movesWithKitchenCorner).toBe(onCorner ? true : undefined);
      expect(p.printer).toBe(original?.printer);
      expect(p.swingsWithCover).toBe(original?.swingsWithCover);
      expect(p.movesWithHolder).toBeUndefined();
      expect(partBounds(p).min.y).toBeGreaterThanOrEqual(-1e-9);
    }
    expect(new Set(KITCHEN_PRINTER_PARTS.map((p) => p.name)).size).toBe(KITCHEN_PRINTER_PARTS.length);
    // on the floor right of the cash box and everything of it (the power cable's coil too), clear of it
    const all = modelBounds(KITCHEN_PRINTER_PARTS.filter((p) => p.printer !== "open"));
    const cash = modelBounds(BOX_PARTS);
    expect(all.min.y).toBeCloseTo(0, 9);
    expect(all.min.x).toBeGreaterThan(cash.max.x + 12);
    expect(all.min.x).toBeLessThan(cash.max.x + 20);
    // the box: same white glazed wood, 18 mm boards; as measured 28 x 26 cm and 24 high, a lid on top
    const boards = ["side-left", "side-right", "back", "floor", "cross", "divider", "front", "lid"].map(kitchen);
    for (const b of boards) expect(b.material).toBe(b.name === "kitchen-lid" ? "varnished" : "wood");
    const [left, right, back, floor, cross, divider, front, lid] = boards.map(partBounds);
    expect(left.max.x - left.min.x).toBeCloseTo(1.8, 5);
    expect(right.max.x - left.min.x).toBeCloseTo(28, 5);
    expect(left.max.z - left.min.z).toBeCloseTo(26, 5);
    expect(left.max.y - left.min.y).toBeCloseTo(24, 5);
    // (as measured: the front panel 8 cm wide between the divider and the right wall, the rear bay 7.5 cm deep
    // between the back wall and the cross wall, each of those 18 mm)
    expect(front.max.x - front.min.x).toBeCloseTo(8, 5);
    expect(divider.max.x - divider.min.x).toBeCloseTo(1.8, 5);
    expect(cross.min.z - back.max.z).toBeCloseTo(7.5, 5);
    expect(cross.max.z - cross.min.z).toBeCloseTo(1.8, 5);
    expect(back.max.z - back.min.z).toBeCloseTo(1.8, 5);
    // (the side walls run from back to front, the back wall, the floor and the cross wall stand between them)
    for (const b of [back, floor, cross]) {
      expect(b.min.x).toBeCloseTo(left.max.x, 5);
      expect(b.max.x).toBeCloseTo(right.min.x, 5);
    }
    expect(back.min.z).toBeCloseTo(left.min.z, 5);
    expect(floor.min.y).toBeCloseTo(left.min.y, 5);
    expect(floor.max.z).toBeCloseTo(left.max.z, 5);
    // (the lid lies on the walls, exactly as large as the box's outside)
    expect(lid.min.y).toBeCloseTo(left.max.y, 5);
    expect(lid.max.y - lid.min.y).toBeCloseTo(1.8, 5);
    expect(lid.min.x).toBeCloseTo(left.min.x, 5);
    expect(lid.max.x).toBeCloseTo(right.max.x, 5);
    expect(lid.min.z).toBeCloseTo(left.min.z, 5);
    expect(lid.max.z).toBeCloseTo(left.max.z, 5);
    // the lid is in two pieces (photo from above): its back right corner is cut off slantwise, 11 cm along the back
    // edge and 9.5 along the right one; a click on either piece takes both off together
    const lidMain = kitchen("lid");
    const lidCorner = kitchen("lid-corner");
    if (lidMain.kind !== "flat" || lidCorner.kind !== "flat") throw new Error("the lid's pieces are no outlines");
    expect(lidCorner.material).toBe("varnished");
    expect(lidCorner.grain).toBe("z");
    expect(lidMain.outline).toHaveLength(5);
    expect(lidCorner.outline).toHaveLength(3);
    const cornerBounds = partBounds(lidCorner);
    expect(cornerBounds.max.x).toBeCloseTo(right.max.x, 5);
    expect(cornerBounds.min.z).toBeCloseTo(left.min.z, 5);
    expect(cornerBounds.min.y).toBeCloseTo(lid.min.y, 5);
    expect(cornerBounds.max.y).toBeCloseTo(lid.max.y, 5);
    expect(cornerBounds.max.x - cornerBounds.min.x).toBeCloseTo(11, 9);
    expect(cornerBounds.max.z - cornerBounds.min.z).toBeCloseTo(9.5, 9);
    // (the main piece's slanted edge runs between the same two places: the pieces lie against each other, no gap)
    const cutEnds = lidMain.outline.filter(
      (p) => Math.abs(p.x - left.min.x) > 1e-6 && Math.abs(p.z - left.max.z) > 1e-6,
    );
    expect(cutEnds).toHaveLength(2);
    expect(cutEnds.some((p) => Math.abs(p.x - (right.max.x - 11)) < 1e-6 && Math.abs(p.z - left.min.z) < 1e-6)).toBe(
      true,
    );
    expect(cutEnds.some((p) => Math.abs(p.x - right.max.x) < 1e-6 && Math.abs(p.z - (left.min.z + 9.5)) < 1e-6)).toBe(
      true,
    );
    // a click takes the lid off (no hinges): first straight up, then to the right, then down onto the floor
    // beside the box, lying flat there, clear of the box; each way gently
    expect(kitchenLidPose(0)).toEqual({ x: 0, y: 0, z: 0 });
    const off = kitchenLidPose(1);
    expect(lid.min.y + off.y).toBeCloseTo(0, 9);
    expect(lid.min.x + off.x).toBeGreaterThan(right.max.x + 1);
    expect(lid.min.x + off.x).toBeLessThan(right.max.x + 5);
    expect(off.z).toBe(0);
    const way = Array.from({ length: 101 }, (_, i) => kitchenLidPose(i / 100));
    const aside = way.findIndex((o) => o.x > 1e-9);
    expect(aside).toBeGreaterThan(10);
    for (let i = 1; i < aside; i++) expect(way[i].y).toBeGreaterThanOrEqual(way[i - 1].y);
    expect(way[aside - 1].y).toBeGreaterThan(3);
    way.forEach((o, i) => {
      // (over the box it never comes lower than it lies; it only comes down once it is clear of the box)
      if (lid.min.x + o.x < right.max.x) expect(o.y).toBeGreaterThanOrEqual(0);
      expect(lid.min.y + o.y).toBeGreaterThan(-1e-9);
      if (i > 0) expect(Math.hypot(o.x - way[i - 1].x, o.y - way[i - 1].y)).toBeLessThan(1.5);
    });
    // the corner piece goes with the lid; while the antenna stands up or the cable is out it is laid on the
    // printer instead, flat on its top and under the lid, and on its way it stays under the large piece
    const cornerPiece0 = partBounds(lidCorner);
    for (const t of [0, 0.3, 0.7, 1]) expect(kitchenCornerPose(t, 0)).toEqual(kitchenLidPose(t));
    expect(kitchenCornerPose(1, 1)).toEqual(kitchenLidPose(1));
    const laid = kitchenCornerPose(0, 1);
    const printerBody = modelBounds(
      KITCHEN_PRINTER_PARTS.filter(
        (p) => BOX_PARTS.some((b) => b.movesWithHolder && `kitchen-${b.name}` === p.name) && p.printer !== "open",
      ),
    );
    expect(cornerPiece0.min.y + laid.y).toBeCloseTo(printerBody.max.y, 5);
    expect(cornerPiece0.max.y + laid.y).toBeLessThan(lid.min.y);
    // (at the printer's back right, their right and back edges flush)
    expect(cornerPiece0.min.x + laid.x).toBeGreaterThan(printerBody.min.x);
    expect(cornerPiece0.max.x + laid.x).toBeCloseTo(printerBody.max.x, 5);
    expect(cornerPiece0.min.z + laid.z).toBeCloseTo(printerBody.min.z, 5);
    expect(cornerPiece0.max.z + laid.z).toBeLessThan(printerBody.max.z);
    for (let i = 0; i < 100; i++) {
      const [piece, large] = [kitchenCornerPose(i / 100, 1), kitchenLidPose(i / 100)];
      // (under the large piece until that lies on the floor; over the walls while it is moved across)
      expect(piece.y).toBeLessThanOrEqual(large.y - (i < 65 ? 1.8 : 0) + 1e-9);
      if (i >= 25 && i <= 65) expect(piece.y).toBeGreaterThan(1);
      const next = kitchenCornerPose((i + 1) / 100, 1);
      expect(Math.hypot(next.x - piece.x, next.y - piece.y, next.z - piece.z)).toBeLessThan(2.5);
    }
    // under the lid, as in the photo with the lid off: in the bay behind the front panel a power strip on the floor,
    // two power supplies on it, over them a shelf of plain wood filling the bay, on it the spare roll (its top
    // 4.5 cm below the walls' upper edge) and the blue data lead; in the rear bay the router,
    // nearly as high as the bay, its antenna on it - all of it inside the box, under the lid
    const within = (b: Bounds, x: [number, number], z: [number, number]): void => {
      expect(b.min.x).toBeGreaterThanOrEqual(x[0] - 1e-9);
      expect(b.max.x).toBeLessThanOrEqual(x[1] + 1e-9);
      expect(b.min.z).toBeGreaterThanOrEqual(z[0] - 1e-9);
      expect(b.max.z).toBeLessThanOrEqual(z[1] + 1e-9);
      expect(b.min.y).toBeGreaterThanOrEqual(floor.max.y - 1e-9);
      expect(b.max.y).toBeLessThan(lid.min.y);
    };
    const bay = {
      x: [divider.max.x, right.min.x] as [number, number],
      z: [cross.max.z, front.min.z] as [number, number],
    };
    const strip = partBounds(kitchen("power-strip"));
    expect(kitchen("power-strip").material).toBe("sumupWhite");
    expect(strip.min.y).toBeCloseTo(floor.max.y, 5);
    within(strip, bay.x, bay.z);
    const supplies = [1, 2].map((k) => partBounds(kitchen(`power-supply-${k}`)));
    for (const supply of supplies) {
      expect(supply.min.y).toBeCloseTo(strip.max.y, 5);
      within(supply, [strip.min.x, strip.max.x], [strip.min.z, strip.max.z]);
    }
    expect(kitchen("power-supply-1").material).toBe("black");
    expect(supplies[1].min.z).toBeGreaterThan(supplies[0].max.z);
    const roll = partBounds(kitchen("spare-roll"));
    expect(kitchen("spare-roll").material).toBe("paper");
    expect(roll.max.y).toBeCloseTo(right.max.y - 4.5, 5);
    within(roll, bay.x, bay.z);
    const shelf = partBounds(kitchen("shelf"));
    expect(kitchen("shelf").material).toBe("spruce");
    expect(shelf.max.y).toBeCloseTo(roll.min.y, 5);
    expect(shelf.max.y - shelf.min.y).toBeCloseTo(1.8, 5);
    expect(shelf.min.y).toBeGreaterThanOrEqual(supplies[0].max.y);
    expect([shelf.min.x, shelf.max.x]).toEqual([expect.closeTo(bay.x[0], 5), expect.closeTo(bay.x[1], 5)]);
    expect([shelf.min.z, shelf.max.z]).toEqual([expect.closeTo(bay.z[0], 5), expect.closeTo(bay.z[1], 5)]);
    expect(kitchen("data-lead").material).toBe("usbBlue");
    const lead = partBounds(kitchen("data-lead"));
    within(lead, bay.x, bay.z);
    expect(lead.min.y).toBeCloseTo(shelf.max.y, 5);
    // in the rear bay the Speedport router, turned half round: its silver face at the back wall, its feet and
    // sockets towards the cross wall, raised: its upper edge 2 cm below the walls'
    const routerParts = KITCHEN_PRINTER_PARTS.filter((p) => p.name.startsWith("kitchen-router-"));
    const router = modelBounds(routerParts.filter((p) => !/-antenna/.test(p.name)));
    within(modelBounds(routerParts), [left.max.x, right.min.x], [back.max.z, cross.min.z]);
    expect(lid.min.y - router.max.y).toBeCloseTo(2, 5);
    expect(router.max.x - router.min.x).toBeCloseTo(23, 5);
    expect(router.max.y - router.min.y).toBeCloseTo(15.2, 5);
    const routerFace = partBounds(kitchen("router-face"));
    expect(kitchen("router-face").material).toBe("routerSilver");
    expect(routerFace.min.z - back.max.z).toBeLessThan(0.2);
    expect(partBounds(kitchen("router-hood")).max.z).toBeGreaterThan(routerFace.max.z + 5);
    // its antenna lies folded down along its upper edge, from its joint at the right towards the middle, under
    // the lid; a click swings it upright, only while the lid is off; its joint is under the lid's corner piece
    const antenna = partBounds(kitchen("router-antenna"));
    expect(antenna.min.y).toBeGreaterThan(router.max.y - 0.2);
    expect(antenna.max.y).toBeLessThan(lid.min.y);
    expect(antenna.max.x - antenna.min.x).toBeCloseTo(8.5, 5);
    expect(kitchen("router-antenna").position.x).toBeCloseTo(antenna.max.x, 5);
    expect(antenna.max.x).toBeGreaterThan((router.min.x + router.max.x) / 2 + 8);
    expect(kitchen("router-antenna").toggles).toEqual({ device: "kitchenAntenna", needs: "kitchenLid" });
    const cornerPiece = partBounds(kitchen("lid-corner"));
    const joint = kitchen("router-antenna").position;
    expect((cornerPiece.max.x - joint.x) / 11 + (joint.z - cornerPiece.min.z) / 9.5).toBeLessThan(1);
    expect(kitchen("router-antenna").swingsWithAntenna).toEqual({ device: "kitchenAntenna", turn: -Math.PI / 2 });
    // the cross wall has a notch at its foot; the black mains cable runs from the power strip through it into the
    // rear bay; there it goes up along the cross wall and is wound to and fro over the bay's whole width, between
    // the router and the cross wall where there is room, under the lid
    const wall = kitchen("cross");
    if (wall.kind !== "section") throw new Error("the cross wall is no cross-section");
    const notch = wall.outline.filter((p) => p.y > floor.max.y + 0.1 && p.y < floor.max.y + 3);
    expect(notch).toHaveLength(2);
    const [notchFrom, notchTo] = notch.map((p) => p.x).sort((a, b) => a - b);
    expect(notchFrom).toBeGreaterThan(divider.max.x);
    expect(notchTo).toBeLessThan(right.min.x);
    const mains = kitchen("mains-cable");
    if (mains.kind !== "tube") throw new Error("the mains cable is no tube");
    expect(mains.material).toBe("black");
    const first = mains.points[0];
    expect(first.z).toBeGreaterThan(cross.max.z);
    expect(first.x).toBeCloseTo(strip.max.x, 5);
    const through = mains.points.filter(
      (p) => p.z > cross.min.z - 1.5 && p.z < cross.max.z + 1.5 && p.y < floor.max.y + 1,
    );
    expect(through.length).toBeGreaterThan(1);
    for (const p of through.slice(1)) {
      expect(p.x - mains.radius).toBeGreaterThan(notchFrom);
      expect(p.x + mains.radius).toBeLessThan(notchTo);
      expect(p.y + mains.radius).toBeLessThan(notch[0].y);
      expect(p.y - mains.radius).toBeGreaterThanOrEqual(floor.max.y - 1e-9);
    }
    expect(mains.kitchenCable).toBe("stowed");
    const routerStep = partBounds(kitchen("router-raised"));
    const wound = mains.points.filter((p) => p.z < cross.min.z && p.y - mains.radius >= routerStep.max.y - 1e-6);
    expect(wound.length).toBeGreaterThan(25);
    for (const p of wound) {
      expect(p.z - mains.radius).toBeGreaterThan(back.max.z);
      expect(p.z + mains.radius).toBeLessThan(cross.min.z);
      expect(p.y + mains.radius).toBeLessThan(lid.min.y);
    }
    // (from the plug at the left wall to the right wall, six times round; towards the cross wall: its front side
    // along that wall, its back side on the step of the router's back, none of it over the router)
    expect(Math.min(...wound.map((p) => p.x)) - mains.radius - left.max.x).toBeCloseTo(0.2 + 3.7 + 0.3, 5);
    expect(right.min.x - Math.max(...wound.map((p) => p.x)) - mains.radius).toBeCloseTo(0.2, 5);
    expect(cross.min.z - Math.max(...wound.map((p) => p.z)) - mains.radius).toBeLessThan(0.1);
    expect(Math.min(...wound.map((p) => p.y)) - mains.radius).toBeCloseTo(routerStep.max.y, 5);
    const leftTurns = wound.filter((p) => p.x < left.max.x + 0.2 + 3.7 + 0.3 + mains.radius + 1e-6);
    expect(leftTurns).toHaveLength(6);
    expect(leftTurns[1].y - leftTurns[0].y).toBeCloseTo(2 * mains.radius, 5);
    // nowhere through the router: behind the cross wall every point is beside its foot, behind its back, over
    // the step of its back, or over it
    const routerBack = partBounds(kitchen("router-back"));
    const routerBody = partBounds(kitchen("router-body"));
    const routerHood = partBounds(kitchen("router-hood"));
    for (const p of mains.points.filter((q) => q.z < cross.min.z && q.y + mains.radius > router.min.y)) {
      const low = { y: p.y - mains.radius, z: p.z - mains.radius };
      const overIt = low.y >= router.max.y - 1e-6;
      const overStep = low.y >= routerBack.max.y && low.z >= routerBody.max.z;
      const behind = low.z >= routerBack.max.z && (low.y >= routerHood.max.y || p.x - mains.radius >= routerHood.max.x);
      expect(overIt || overStep || behind).toBe(true);
    }
    // its end in the mains plug (the same as the cash box's): it stands on its pins at the left wall beside the
    // hank, resting just over the step of the router's back, its top under the lid
    const plugParts = KITCHEN_PRINTER_PARTS.filter((p) => p.name.startsWith("kitchen-mains-plug"));
    const cashPlug = BOX_PARTS.filter((p) => p.name.startsWith("power-plug") && p.cable !== "stowed");
    expect(plugParts.length).toBe(cashPlug.length);
    expect(plugParts.length).toBeGreaterThan(3);
    for (const p of plugParts) expect(p.movesWithKitchenPlug).toBe(true);
    const stowedPlug = kitchenCableAt(0).plug;
    expect(stowedPlug.tilt).toBeCloseTo(-Math.PI / 2, 9);
    const head = 1.85;
    const pins = 1.9;
    const hoodEnd = 4.4;
    expect(stowedPlug.at.z - head).toBeGreaterThan(routerBack.max.z);
    expect(stowedPlug.at.z + head).toBeLessThan(cross.min.z);
    expect(stowedPlug.at.x - head - left.max.x).toBeCloseTo(0.2, 5);
    expect(stowedPlug.at.y - pins).toBeGreaterThan(routerStep.max.y);
    expect(stowedPlug.at.y - pins).toBeLessThan(routerStep.max.y + 0.2);
    expect(stowedPlug.at.y + hoodEnd).toBeLessThan(lid.min.y);
    const last = mains.points[mains.points.length - 1];
    expect(last.x - stowedPlug.at.x).toBeCloseTo(5.15, 5);
    expect(last.y - stowedPlug.at.y).toBeCloseTo(3.45, 5);
    expect(last.z).toBeCloseTo(stowedPlug.at.z, 5);
    // as thick and as long as the cash box's power cable, stowed and out
    const cashCable = BOX_PARTS.find((p) => p.name === "power-cable");
    if (cashCable?.kind !== "tube") throw new Error("the power cable is no tube");
    const run = (points: { x: number; y: number; z: number }[]): number =>
      points
        .slice(1)
        .reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y, p.z - points[i].z), 0);
    expect(mains.radius).toBe(cashCable.radius);
    expect(Math.abs(run(mains.points) / run(cashCable.points) - 1)).toBeLessThan(0.05);
    // a click on the cable (with the lid off) takes it out through the corner piece's opening: up before
    // the back wall, over it, down outside and coiled on the ground behind the box, the plug lying beside
    const outCable = kitchen("mains-cable-out");
    if (outCable.kind !== "tube") throw new Error("the mains cable is no tube");
    expect(outCable.kitchenCable).toBe("out");
    expect(Math.abs(run(outCable.points) / run(cashCable.points) - 1)).toBeLessThan(0.05);
    for (const p of [mains, outCable, ...plugParts]) {
      expect(p.toggles).toEqual({ device: "kitchenCable", needs: "kitchenLid" });
    }
    expect(outCable.points.slice(0, 3)).toEqual(mains.points.slice(0, 3));
    const corner = partBounds(kitchen("lid-corner"));
    const inOpening = (p: { x: number; z: number }): boolean =>
      p.x < right.min.x &&
      p.z > back.max.z &&
      (corner.max.x - p.x) / (corner.max.x - corner.min.x) + (p.z - corner.min.z) / (corner.max.z - corner.min.z) < 1;
    const rising = outCable.points.filter((p) => p.y > router.max.y && p.z > back.max.z);
    expect(rising.length).toBeGreaterThan(0);
    for (const p of rising) expect(inOpening(p)).toBe(true);
    const over = outCable.points.filter((p) => p.z > back.min.z && p.z < back.max.z);
    expect(over).toHaveLength(1);
    expect(over[0].y - outCable.radius).toBeGreaterThanOrEqual(right.max.y);
    expect(corner.max.x - over[0].x).toBeLessThan(corner.max.x - corner.min.x - 2);
    const outside = outCable.points.filter((p) => p.z < back.min.z);
    expect(outside.length).toBeGreaterThan(40);
    for (const p of outside) expect(p.z + outCable.radius).toBeLessThan(back.min.z);
    expect(Math.min(...outside.map((p) => p.y - outCable.radius))).toBeCloseTo(0, 5);
    // (the plug is drawn where it lies then: on the ground behind the box, the cable's end in its strain relief)
    const plug = modelBounds(plugParts);
    expect(plug.min.y).toBeCloseTo(0, 5);
    expect(plug.max.z).toBeLessThan(back.min.z);
    const outPlug = kitchenCableAt(1).plug;
    expect(outPlug.tilt).toBeCloseTo(0, 9);
    const lying = kitchen("mains-plug").position;
    expect(Math.hypot(outPlug.at.x - lying.x, outPlug.at.y - lying.y, outPlug.at.z - lying.z)).toBeCloseTo(0, 9);
    const outLast = outCable.points[outCable.points.length - 1];
    expect(outLast.x).toBeCloseTo(plug.max.x, 1);
    expect(outLast.z).toBeGreaterThan(plug.min.z);
    expect(outLast.z).toBeLessThan(plug.max.z);
    // on its way it is gathered under the opening and lifted out through it: whatever passes the lid then is in
    // the opening, and the plug's pins are clear of the lid before it swings out
    const ends = [kitchenCableAt(0), kitchenCableAt(1)];
    expect(ends[0].points[ends[0].points.length - 1].x).toBeCloseTo(last.x, 5);
    expect(ends[1].points[ends[1].points.length - 1].z).toBeCloseTo(outLast.z, 5);
    for (const progress of [0.5, 0.6, 2 / 3]) {
      const { points } = kitchenCableAt(progress);
      const passing = points.filter((p) => p.y > right.max.y && p.y < lid.max.y);
      expect(passing.length).toBeGreaterThan(0);
      for (const p of passing) expect(inOpening(p)).toBe(true);
    }
    const lifted = kitchenCableAt(2 / 3);
    expect(lifted.plug.at.y - pins).toBeGreaterThan(lid.max.y);
    let before = ends[0].points;
    for (let i = 1; i <= 100; i++) {
      const now = kitchenCableAt(i / 100).points;
      expect(now).toHaveLength(before.length);
      const far = Math.max(...now.map((p, k) => Math.hypot(p.x - before[k].x, p.y - before[k].y, p.z - before[k].z)));
      expect(far).toBeLessThan(6);
      before = now;
    }
    // the floor's and the lid's grain runs from back to front
    expect(kitchen("floor").grain).toBe("z");
    expect(lidMain.grain).toBe("z");
    // on four feet under the floor (photo from below): a brown plastic cap screwed on, grey felt glued onto it
    for (const k of [1, 2, 3, 4]) {
      const g = kitchen(`glider-${k}`);
      expect(g.material).toBe("capBrown");
      expect(partBounds(g).max.y).toBeCloseTo(floor.min.y, 5);
      const felts = [1, 2].map((n) => kitchen(`glider-${k}-felt-${n}`));
      for (const f of felts) expect(f.material).toBe("feltGrey");
      const felt = modelBounds(felts);
      expect(felt.min.y).toBeCloseTo(0, 9);
      expect(felt.max.y).toBeCloseTo(partBounds(g).min.y, 9);
      expect(felt.max.y).toBeGreaterThan(0.2);
      // (the felt a little smaller than its cap, round its middle)
      const cap = partBounds(g);
      expect(felt.max.x - felt.min.x).toBeLessThan(cap.max.x - cap.min.x);
      expect(felt.max.x - felt.min.x).toBeGreaterThan(2);
      expect((felt.min.x + felt.max.x) / 2).toBeCloseTo((cap.min.x + cap.max.x) / 2, 9);
      expect((felt.min.z + felt.max.z) / 2).toBeCloseTo((cap.min.z + cap.max.z) / 2, 9);
      // a hole in the felt's middle (none of its outline nearer than 2 mm), in it the cross-head screw holding
      // the cap to the wood: its silver head deep in the hole, the two slots of its cross seen from below
      const middleOf = { x: (cap.min.x + cap.max.x) / 2, z: (cap.min.z + cap.max.z) / 2 };
      for (const f of felts) {
        if (f.kind !== "flat") throw new Error("felt is no flat part");
        for (const p of f.outline) expect(Math.hypot(p.x - middleOf.x, p.z - middleOf.z)).toBeGreaterThan(0.2 - 1e-9);
      }
      const screw = kitchen(`glider-${k}-screw`);
      expect(screw.material).toBe("stainless");
      const head = partBounds(screw);
      expect(head.max.y).toBeCloseTo(felt.max.y, 9);
      expect(head.min.y).toBeGreaterThan(0.1);
      expect((head.min.x + head.max.x) / 2).toBeCloseTo(middleOf.x, 9);
      expect(head.max.x - head.min.x).toBeCloseTo(0.4, 9);
      const slots = [1, 2].map((n) => kitchen(`glider-${k}-screw-slot-${n}`));
      for (const s of slots) {
        expect(s.material).toBe("black");
        expect(partBounds(s).max.y).toBeCloseTo(head.min.y, 9);
        expect(partBounds(s).max.x - partBounds(s).min.x).toBeLessThan(0.4);
        expect(partBounds(s).max.z - partBounds(s).min.z).toBeLessThan(0.4);
      }
      const [across, along] = slots.map(partBounds);
      expect(across.max.x - across.min.x).toBeGreaterThan(across.max.z - across.min.z);
      expect(along.max.z - along.min.z).toBeGreaterThan(along.max.x - along.min.x);
      // (the cap 25 mm across, the feet's middles 4 cm in from the box's edges both ways)
      const b = partBounds(g);
      expect(b.max.x - b.min.x).toBeCloseTo(2.5, 5);
      const middle = { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 };
      expect(Math.min(middle.x - left.min.x, right.max.x - middle.x)).toBeCloseTo(4, 5);
      expect(Math.min(middle.z - left.min.z, left.max.z - middle.z)).toBeCloseTo(4, 5);
    }
    // the printer: every part of the cash box's printer (closed, and with its cover open) and its wall bracket,
    // moved as one, unchanged; the cover's hinge with it
    const source = BOX_PARTS.filter(
      (p) => /^printer-/.test(p.name) && !/^printer-(side-board|board|sign|laminate)$/.test(p.name),
    );
    expect(source.some((p) => p.printer === "open" && p.swingsWithCover)).toBe(true);
    expect(source.filter((p) => p.toggles).length).toBeGreaterThan(2);
    expect(source.length).toBeGreaterThan(20);
    const shift = {
      x: kitchen(source[0].name).position.x - source[0].position.x,
      y: kitchen(source[0].name).position.y - source[0].position.y,
      z: kitchen(source[0].name).position.z - source[0].position.z,
    };
    for (const p of source) {
      const copy = kitchen(p.name);
      expect(copy.material).toBe(p.material);
      expect(copy.kind).toBe(p.kind);
      expect(copy.position.x - p.position.x).toBeCloseTo(shift.x, 9);
      expect(copy.position.y - p.position.y).toBeCloseTo(shift.y, 9);
      expect(copy.position.z - p.position.z).toBeCloseTo(shift.z, 9);
    }
    expect(KITCHEN_COVER_HINGE.y - COVER_HINGE.y).toBeCloseTo(shift.y, 9);
    expect(KITCHEN_COVER_HINGE.z - COVER_HINGE.z).toBeCloseTo(shift.z, 9);
    expect(KITCHEN_PRINTER_PARTS.some((p) => /sign|laminate|nfc/.test(p.name))).toBe(false);
    // it stands upright in the front left bay, open to the front: on the floor, between the left wall and the
    // divider, its bracket on the cross wall, its paper cover just behind the box's front
    const printer = modelBounds(
      KITCHEN_PRINTER_PARTS.filter((p) => p.name.startsWith("kitchen-printer-") && p.printer !== "open"),
    );
    expect(printer.min.y).toBeCloseTo(floor.max.y, 5);
    expect(printer.min.x).toBeGreaterThan(left.max.x);
    expect(printer.max.x).toBeLessThan(divider.min.x);
    // (in the middle between the two boards)
    expect(printer.min.x - left.max.x).toBeCloseTo(divider.min.x - printer.max.x, 5);
    expect(printer.min.z).toBeCloseTo(cross.max.z, 5);
    expect(printer.max.z).toBeLessThan(left.max.z);
    expect(left.max.z - printer.max.z).toBeLessThan(1);
    expect(printer.max.y).toBeLessThan(lid.min.y);
    // right of it the divider and a front panel closing the bay for the spare rolls, flush with the walls' front edges
    expect(divider.max.z).toBeCloseTo(left.max.z, 5);
    expect(divider.min.z).toBeCloseTo(cross.max.z, 5);
    expect(front.min.x).toBeCloseTo(divider.max.x, 5);
    expect(front.max.x).toBeCloseTo(right.min.x, 5);
    expect(front.max.z).toBeCloseTo(left.max.z, 9);
    expect(front.max.y).toBeCloseTo(lid.min.y, 5);
    // screws as in the photos of its left, right and back: silver Torx heads on the walls' outsides
    const heads = KITCHEN_PRINTER_PARTS.filter((p) => p.name.startsWith("kitchen-screw-") && !p.name.endsWith("-torx"));
    const middles = (which: (b: Bounds) => boolean): Vec3[] =>
      heads
        .map(partBounds)
        .filter(which)
        .map((b) => ({ x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2 }));
    for (const head of heads) {
      expect(head.material).toBe("stainless");
      expect(KITCHEN_PRINTER_PARTS.some((p) => p.name === `${head.name}-torx`)).toBe(true);
    }
    const onLeft = middles((b) => Math.abs(b.min.x - left.min.x) < 0.1);
    const onRight = middles((b) => Math.abs(b.max.x - right.max.x) < 0.1);
    const onBack = middles((b) => Math.abs(b.min.z - back.min.z) < 0.1);
    // (and on the divider's face towards the printer, into the front panel's left end)
    const onDivider = middles((b) => Math.abs(b.min.x - divider.min.x) < 0.1);
    expect(onLeft.length + onRight.length + onBack.length + onDivider.length).toBe(heads.length);
    const inBoard = (at: number, b: { min: number; max: number }): boolean => at > b.min && at < b.max;
    const along = (b: Bounds): { min: number; max: number } => ({ min: b.min.z, max: b.max.z });
    const up = (b: Bounds): { min: number; max: number } => ({ min: b.min.y, max: b.max.y });
    const walls = (s: Vec3[]): Vec3[] => s.filter((p) => p.y > floor.max.y);
    // the left wall (photo from the left): two each into the back wall and the cross wall, two into the floor
    // (the real box has a third between them only because the board split there: not drawn)
    expect(onLeft).toHaveLength(6);
    expect(walls(onLeft).filter((p) => inBoard(p.z, along(back)))).toHaveLength(2);
    expect(walls(onLeft).filter((p) => inBoard(p.z, along(cross)))).toHaveLength(2);
    expect(onLeft.filter((p) => inBoard(p.y, up(floor)))).toHaveLength(2);
    // the right wall (photo from the right): two each into the back wall and the front panel, one into the
    // cross wall (the upper row), two into the floor
    expect(onRight).toHaveLength(7);
    expect(walls(onRight).filter((p) => inBoard(p.z, along(back)))).toHaveLength(2);
    expect(walls(onRight).filter((p) => inBoard(p.z, along(front)))).toHaveLength(2);
    const intoCross = walls(onRight).filter((p) => inBoard(p.z, along(cross)));
    expect(intoCross).toHaveLength(1);
    expect(intoCross[0].y).toBeGreaterThan((left.min.y + left.max.y) / 2);
    const rightFloor = onRight.filter((p) => inBoard(p.y, up(floor)));
    expect(rightFloor).toHaveLength(2);
    for (const p of rightFloor) expect(inBoard(p.z, { min: floor.min.z + 4, max: floor.max.z - 4 })).toBe(true);
    // the front panel is held from both its ends: two through the right wall, two through the divider - these
    // beside the printer, at the same heights as the right wall's
    expect(onDivider).toHaveLength(2);
    const panelRight = walls(onRight).filter((p) => inBoard(p.z, along(front)));
    for (const p of onDivider) {
      expect(inBoard(p.z, along(front))).toBe(true);
      expect(panelRight.some((q) => Math.abs(q.y - p.y) < 1e-6)).toBe(true);
    }
    // the back wall (photo from behind): only two, at its foot into the floor, about a quarter in from either side
    expect(onBack).toHaveLength(2);
    for (const p of onBack) expect(inBoard(p.y, up(floor))).toBe(true);
    const fromLeft = onBack.map((p) => (p.x - left.min.x) / (right.max.x - left.min.x)).sort((a, b) => a - b);
    expect(fromLeft[0]).toBeCloseTo(0.27, 5);
    expect(fromLeft[1]).toBeCloseTo(0.73, 5);
  });

  it("takes the SumUp device out of its cradle with a click and lays it flat before it", () => {
    const mine = BOX_PARTS.filter((p) => p.name.startsWith("sumup-"));
    const taken = mine.filter((p) => p.movesWithTerminal);
    // the device's parts move and are clickable, the cradle's are neither
    expect(taken.map((p) => p.name).sort()).toEqual(
      mine
        .filter((p) => /^sumup-(device|screen)/.test(p.name))
        .map((p) => p.name)
        .sort(),
    );
    for (const p of mine) expect(p.toggles?.device).toBe(p.movesWithTerminal ? "terminal" : undefined);
    const device = part("sumup-device");
    if (device.kind !== "roundedPlate") throw new Error("the device is no rounded plate");
    const cradle = modelBounds(mine.filter((p) => !p.movesWithTerminal));
    // in the cradle: where it was drawn, not tilted on
    expect(terminalPose(0).tilt).toBeCloseTo(0, 9);
    expect(terminalPose(0).middle).toEqual(TERMINAL_MIDDLE);
    expect(TERMINAL_MIDDLE).toEqual(device.position);
    // taken out: flat on the floor (its screen up), before the cradle, beside the box
    const out = terminalPose(1);
    expect((device.tilt ?? 0) + out.tilt).toBeCloseTo(-Math.PI / 2, 5);
    expect(out.middle.y).toBeCloseTo(device.size.d / 2, 5);
    expect(out.middle.x).toBeCloseTo(TERMINAL_MIDDLE.x, 5);
    expect(out.middle.z - device.size.h / 2).toBeGreaterThan(cradle.max.z + 0.5);
    expect(out.middle.z - device.size.h / 2).toBeLessThan(cradle.max.z + 3);
    // on its way: the cradle guides it, so it is first only pushed up its own slope (25 degrees), neither lifted
    // off the bed nor tilted, until its lower end is past the walls' rails; only then it is taken away
    const lean = -(device.tilt ?? 0);
    const up = { y: Math.cos(lean), z: -Math.sin(lean) };
    const off = { y: Math.sin(lean), z: Math.cos(lean) };
    const moved = Array.from({ length: 101 }, (_, i) => {
      const pose = terminalPose(i / 100);
      const by = { y: pose.middle.y - TERMINAL_MIDDLE.y, z: pose.middle.z - TERMINAL_MIDDLE.z };
      return { tilt: pose.tilt, up: by.y * up.y + by.z * up.z, off: by.y * off.y + by.z * off.z };
    });
    const freed = moved.findIndex((m) => Math.abs(m.off) > 1e-9 || Math.abs(m.tilt) > 1e-9);
    expect(freed).toBeGreaterThan(10);
    const rail = part("sumup-cradle-rail-1");
    if (rail.kind !== "profile") throw new Error("the rail is no profile");
    const railEnd = Math.max(
      ...rail.outline.map((p) => (p.y + rail.position.y) * up.y + (p.z + rail.position.z) * up.z),
    );
    const lowerEnd = device.position.y * up.y + device.position.z * up.z - device.size.h / 2;
    expect(moved[freed - 1].up).toBeGreaterThan(railEnd - lowerEnd);
    expect(moved[freed - 1].up).toBeLessThan(railEnd - lowerEnd + 1.5);
    for (let i = 1; i < freed; i++) expect(moved[i].up).toBeGreaterThan(moved[i - 1].up - 1e-9);
    // then lifted off the bed before it is turned flat; never under the floor, each way gently
    const turned = moved.findIndex((m) => Math.abs(m.tilt) > 1e-9);
    expect(turned).toBeGreaterThan(freed);
    expect(moved[turned - 1].off).toBeGreaterThan(2);
    for (let i = 0; i <= 100; i++) {
      const pose = terminalPose(i / 100);
      const reach = (device.size.h / 2) * Math.abs(Math.cos((device.tilt ?? 0) + pose.tilt)) + device.size.d / 2;
      expect(pose.middle.y - reach).toBeGreaterThan(-1e-9);
      const before = terminalPose(Math.max(0, i - 1) / 100);
      expect(Math.hypot(pose.middle.y - before.middle.y, pose.middle.z - before.middle.z)).toBeLessThan(0.6);
    }
  });

  it("gives the monitor stand a trapezoid foot reaching into notches in the narrow board in front and the board behind", () => {
    const foot = part("monitor-stand-base");
    if (foot.kind !== "flat") throw new Error("the foot is no flat part");
    const b = partBounds(foot);
    // 1.5 cm high, 20.5 cm deep, 16.5 cm wide in front, 21.5 cm behind
    expect(b.max.y - b.min.y).toBeCloseTo(1.5, 5);
    expect(b.max.z - b.min.z).toBeCloseTo(20.5, 5);
    const widthAt = (z: number): number => {
      const xs = foot.outline.filter((p) => Math.abs(p.z + foot.position.z - z) < 0.01).map((p) => p.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(widthAt(b.max.z)).toBeCloseTo(16.5, 5);
    expect(widthAt(b.min.z)).toBeCloseTo(21.5, 5);
    // about as far into the board behind as into the narrow board in front
    const behind = partBounds(part("inner-front"));
    const front = partBounds(part("middle-board"));
    const intoBehind = behind.max.z - b.min.z;
    const intoFront = b.max.z - front.min.z;
    expect(intoBehind).toBeGreaterThan(0.3);
    expect(intoFront).toBeGreaterThan(0.3);
    expect(Math.abs(intoBehind - intoFront)).toBeLessThan(0.2);
    // the stand's lower hinge stands on the foot
    const hinge = partBounds(part("monitor-stand-hinge-lower"));
    expect(hinge.min.z).toBeGreaterThan(b.min.z);
    expect(hinge.max.z).toBeLessThan(b.max.z);
    expect(hinge.min.y).toBeCloseTo(b.max.y, 5);
    // the narrow board in front: a notch from top to bottom, only as deep as the foot reaches in, its
    // sides slanting with the foot's (seen from above a long, flat trapezoid)
    const board = part("middle-board");
    if (board.kind !== "flat") throw new Error("the narrow board is no flat part");
    expect(front.max.y - front.min.y).toBeCloseTo(1.8, 5);
    const inPlan = (x: number, z: number): boolean => {
      const px = x - board.position.x;
      const pz = z - board.position.z;
      let hit = false;
      const o = board.outline;
      for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
        const crosses = o[i].z > pz !== o[j].z > pz;
        if (crosses && px < ((o[j].x - o[i].x) * (pz - o[i].z)) / (o[j].z - o[i].z) + o[i].x) hit = !hit;
      }
      return hit;
    };
    // no wood where the foot reaches in, wood right in front of its tip and beside it
    const tip = b.max.z;
    const mid = (front.min.z + tip) / 2;
    const halfAt = (z: number): number =>
      widthAt(b.min.z) / 2 + ((widthAt(b.max.z) - widthAt(b.min.z)) / 2) * ((z - b.min.z) / (b.max.z - b.min.z));
    for (const x of [-halfAt(mid) + 0.05, 0, halfAt(mid) - 0.05]) expect(inPlan(x, mid)).toBe(false);
    expect(inPlan(0, tip + 0.2)).toBe(true);
    expect(inPlan(-halfAt(mid) - 0.5, mid)).toBe(true);
    expect(inPlan(halfAt(mid) + 0.5, mid)).toBe(true);
    // the notch's depth is just the foot's reach
    const deepest = Math.max(...board.outline.filter((q) => Math.abs(q.x) < 9).map((q) => q.z + board.position.z));
    expect(deepest).toBeCloseTo(tip, 1);
  });

  it("notches the board between monitor and room for the monitor stand's foot, a half circle for the power cable, the rolls on the foot", () => {
    const board = part("inner-front");
    if (board.kind !== "section") throw new Error("the board towards the monitor is no section");
    const base = partBounds(part("monitor-stand-base"));
    const b = partBounds(board);
    // the foot reaches back under the rolls into the board, not through it
    expect(base.min.z).toBeLessThan(b.max.z - 0.5);
    expect(base.min.z).toBeGreaterThan(b.min.z);
    // whether a point across (x) and up (y) lies in the board's outline
    const inside = (x: number, y: number): boolean => {
      const px = x - board.position.x;
      const py = y - board.position.y;
      let hit = false;
      const o = board.outline;
      for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
        const crosses = o[i].y > py !== o[j].y > py;
        if (crosses && px < ((o[j].x - o[i].x) * (py - o[i].y)) / (o[j].y - o[i].y) + o[i].x) hit = !hit;
      }
      return hit;
    };
    // no wood where the foot is, wood beside the notch and above it
    for (const x of [base.min.x + 0.1, 0, base.max.x - 0.1]) {
      for (const y of [base.min.y + 0.05, base.max.y - 0.05]) expect(inside(x, y)).toBe(false);
    }
    expect(inside(base.min.x - 1, base.min.y + 0.1)).toBe(true);
    expect(inside(base.max.x + 1, base.min.y + 0.1)).toBe(true);
    expect(inside(0, base.max.y + 3)).toBe(true);
    // the half circle up from the notch's middle for the power cable
    // a good bit larger: about 3 cm across
    const above = base.max.y + 0.3;
    expect(inside(0, above)).toBe(false);
    expect(inside(0, base.max.y + 1.2)).toBe(false);
    expect(inside(-1.2, above)).toBe(false);
    expect(inside(-2.2, above)).toBe(true);
    expect(inside(2.2, above)).toBe(true);
    // the spare rolls lie on the foot, raised by the mains cable running under them
    const rolls = BOX_PARTS.filter((p) => /^paper-roll-\d+$/.test(p.name)).map(partBounds);
    const lowest = Math.min(...rolls.map((r) => r.min.y));
    const cable = part("mains-inside");
    if (cable.kind !== "tube") throw new Error("the mains cable inside is no tube");
    expect(lowest).toBeCloseTo(base.max.y + 2 * cable.radius, 5);
  });

  it("leads the mains cable from the side hole under the rolls through the half circle to a power strip with three sockets", () => {
    const cable = part("mains-inside");
    const outside = part("power-cable");
    if (cable.kind !== "tube" || outside.kind !== "tube") throw new Error("the cables are tubes");
    const r = cable.radius;
    expect(r).toBe(outside.radius);
    // it starts where the cable outside comes in through the side wall
    expect(cable.points[0]).toEqual(outside.points[0]);
    // under the spare rolls: wherever it runs below them, it stays below their bottom
    const rolls = BOX_PARTS.filter((p) => /^paper-roll-\d+$/.test(p.name)).map(partBounds);
    const rollsBottom = Math.min(...rolls.map((b) => b.min.y));
    const gap = { min: partBounds(part("inner-front")).max.z, max: Math.max(...rolls.map((b) => b.max.z)) };
    const underRolls = cable.points.filter((q) => q.z > gap.min && q.z < gap.max);
    expect(underRolls.length).toBeGreaterThan(2);
    for (const q of underRolls) expect(q.y + r).toBeLessThanOrEqual(rollsBottom + 0.01);
    // through the half circle: where it crosses the board, in the middle, above the foot
    const board = partBounds(part("inner-front"));
    const foot = partBounds(part("monitor-stand-base"));
    const crossing = cable.points.filter((q) => q.z < board.max.z && q.z > board.min.z);
    expect(crossing.length).toBeGreaterThan(0);
    for (const q of crossing) {
      expect(Math.abs(q.x) + r).toBeLessThan(1.5);
      expect(q.y - r).toBeGreaterThanOrEqual(foot.max.y - 0.01);
      expect(q.y + r).toBeLessThan(foot.max.y + 1.5);
    }
    // into the power strip lying in the left part of the room, between the mini PC and the divider
    const strip = partBounds(part("mains-strip"));
    const divider = partBounds(part("inner-divider"));
    const pc = partBounds(part("mini-pc-stand"));
    expect(strip.min.y).toBeCloseTo(partBounds(part("drawer")).max.y, 5);
    // lying right against the board towards the monitor, its left end against the mini PC's block
    expect(strip.max.z).toBeCloseTo(board.min.z, 5);
    expect(strip.min.x).toBeCloseTo(pc.max.x, 5);
    expect(strip.max.z).toBeGreaterThan(pc.max.z);
    expect(strip.min.z).toBeLessThan(pc.max.z);
    expect(strip.max.x).toBeLessThan(divider.min.x);
    const end = cable.points[cable.points.length - 1];
    // into its end through the strain relief
    const relief = partBounds(part("mains-strip-relief"));
    expect(relief.min.x).toBeCloseTo(strip.max.x, 5);
    expect(end.x).toBeCloseTo(relief.max.x, 5);
    expect(end.z).toBeGreaterThan(strip.min.z);
    expect(end.z).toBeLessThan(strip.max.z);
    // black, with three German (Schuko) sockets: each a round recess in its top with two pin holes
    // across the strip's length and two earthing clips on its walls
    const body = part("mains-strip");
    expect(body.material).toBe("black");
    if (body.kind !== "flat") throw new Error("the strip is no flat part");
    expect(body.holes?.length).toBe(3);
    const sockets = BOX_PARTS.filter((p) => /^mains-strip-socket-\d$/.test(p.name));
    expect(sockets.length).toBe(3);
    for (const [i, socket] of sockets.entries()) {
      const s = partBounds(socket);
      const name = `mains-strip-socket-${i + 1}`;
      // the recess: its floor below the strip's top, about 3.9 cm across
      expect(strip.max.y - s.max.y, name).toBeGreaterThan(1);
      expect(s.max.x - s.min.x, name).toBeCloseTo(3.9, 1);
      expect(s.min.x).toBeGreaterThanOrEqual(strip.min.x);
      expect(s.max.x).toBeLessThanOrEqual(strip.max.x);
      const pins = BOX_PARTS.filter((p) => p.name.startsWith(`${name}-pin-`)).map(partBounds);
      expect(pins.length, name).toBe(2);
      const apart = Math.abs((pins[0].min.x + pins[0].max.x) / 2 - (pins[1].min.x + pins[1].max.x) / 2);
      expect(apart, name).toBeCloseTo(1.9, 1);
      for (const pin of pins) expect(pin.max.y).toBeCloseTo(s.max.y, 1);
      const clips = BOX_PARTS.filter((p) => p.name.startsWith(`${name}-earth-`));
      expect(clips.length, name).toBe(2);
      for (const clip of clips) expect(clip.material).toBe("stainless");
    }
  });

  it("stands the stand's arm straight up from a lower hinge further back, right in front of the spare rolls", () => {
    const leg = part("monitor-stand-leg");
    if (leg.kind !== "profile") throw new Error("the arm is no profile");
    // straight: every point of the outline lies on one of its two straight edges
    const o = leg.outline;
    const half = o.length / 2;
    for (const edge of [o.slice(0, half), o.slice(half)]) {
      const a0 = edge[0];
      const a1 = edge[edge.length - 1];
      for (const q of edge) {
        const cross = (a1.z - a0.z) * (q.y - a0.y) - (a1.y - a0.y) * (q.z - a0.z);
        expect(Math.abs(cross) / Math.hypot(a1.z - a0.z, a1.y - a0.y)).toBeLessThan(0.001);
      }
    }
    // the lower hinge right in front of the rolls, not touching them
    const hinge = partBounds(part("monitor-stand-hinge-lower"));
    const rolls = BOX_PARTS.filter((p) => /^paper-roll-\d+$/.test(p.name)).map(partBounds);
    const rollsFront = Math.max(...rolls.map((b) => b.max.z));
    expect(hinge.min.z).toBeGreaterThan(rollsFront);
    expect(hinge.min.z - rollsFront).toBeLessThan(1);
  });

  it("carries the monitor on its own black folding stand: base plate, hinge, arm, hinge, bracket and VESA plate", () => {
    const names = [
      "monitor-stand-base",
      "monitor-stand-hinge-lower",
      "monitor-stand-hinge-lower-pin",
      "monitor-stand-leg",
      "monitor-stand-hinge-upper",
      "monitor-stand-bracket",
      "monitor-stand-plate",
    ];
    for (const name of names) expect(part(name).material, name).toMatch(/^(black|charcoal)$/);
    const base = partBounds(part("monitor-stand-base"));
    const lower = part("monitor-stand-hinge-lower-pin");
    const upper = part("monitor-stand-hinge-upper");
    if (lower.kind !== "cylinder" || upper.kind !== "cylinder") throw new Error("the hinges turn on pins");
    // the base lies on the drawer, the lower hinge stands on it
    expect(base.min.y).toBeCloseTo(partBounds(part("drawer")).max.y, 5);
    expect(partBounds(part("monitor-stand-hinge-lower")).min.y).toBeCloseTo(base.max.y, 5);
    for (const pin of [lower, upper]) expect(pin.axis, pin.name).toBe("x");
    expect(lower.position.z).toBeGreaterThan(base.min.z);
    expect(lower.position.z).toBeLessThan(base.max.z);
    // the arm runs from the lower hinge up to the upper one, which is lower than the plate, behind it
    const leg = partBounds(part("monitor-stand-leg"));
    expect(leg.min.y).toBeLessThan(lower.position.y);
    expect(leg.max.y).toBeGreaterThan(upper.position.y);
    expect(upper.position.y).toBeGreaterThan(lower.position.y);
    const plate = partBounds(part("monitor-stand-plate"));
    expect(upper.position.y).toBeLessThan(plate.min.y + 0.5);
    // the bracket reaches from the plate down to the upper hinge
    const bracket = partBounds(part("monitor-stand-bracket"));
    expect(bracket.max.y).toBeGreaterThan(plate.min.y);
    expect(bracket.min.y).toBeLessThan(upper.position.y + upper.radius);
    // nothing of it runs into the monitor or the wood of the box
    const solid = BOX_PARTS.filter(
      (p) => p.name === "monitor" || p.name === "monitor-back" || p.name === "middle-board" || p.name === "inner-front",
    ).map((p) => ({ name: p.name, b: partBounds(p) }));
    for (const name of ["monitor-stand-hinge-lower", "monitor-stand-leg"]) {
      const s = partBounds(part(name));
      for (const { name: other, b } of solid) {
        const overlap =
          s.min.x < b.max.x &&
          s.max.x > b.min.x &&
          s.min.y < b.max.y &&
          s.max.y > b.min.y &&
          s.min.z < b.max.z &&
          s.max.z > b.min.z;
        if (other === "monitor" || other === "monitor-back") continue;
        expect(overlap, `${name} / ${other}`).toBe(false);
      }
    }
  });

  it("builds the printer housing from strips across its width, so bumps only show where they really are", () => {
    const strips = BOX_PARTS.filter((p) => p.name.startsWith("printer-skin-")).map(partBounds);
    expect(strips.length).toBeGreaterThanOrEqual(5);
    const sorted = [...strips].sort((a, b) => a.min.x - b.min.x);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].min.x).toBeCloseTo(sorted[i - 1].max.x);
    expect(sorted[sorted.length - 1].max.x - sorted[0].min.x).toBeCloseTo(14);
    expect(part("printer-lever").kind).toBe("profile");
  });

  it("mounts the printer outside the right side wall", () => {
    expect(printerBounds().min.x).toBeGreaterThanOrEqual(partBounds(part("side-right")).max.x);
  });

  it("prints EPSON on the printer's top, beside the NFC reader away from the box, towards the front", () => {
    const label = part("printer-epson-label");
    expect(label.material).toBe("epsonLabel");
    expect(label.movesWithHolder).toBe(true);
    // on the printer whether its cover is open or not
    expect(label.printer).toBeUndefined();
    const housing = housingBounds();
    const reader = partBounds(part("nfc-reader"));
    const l = partBounds(label);
    // on top, standing just out of the housing's top (or it would not show)
    expect(l.max.y).toBeGreaterThan(housing.max.y);
    expect(l.max.y).toBeLessThan(housing.max.y + 0.1);
    // away from the box, clear of the reader
    expect(l.min.x).toBeGreaterThan(reader.max.x);
    expect(l.max.x).toBeLessThan(housing.max.x);
    // near the edge away from the box, towards the front, about 3.6 cm wide
    expect(housing.max.x - l.max.x).toBeLessThan(0.5);
    expect((l.min.z + l.max.z) / 2).toBeGreaterThan((housing.min.z + housing.max.z) / 2);
    expect(l.max.x - l.min.x).toBeCloseTo(3.6, 1);
  });

  it("keeps the Epson housing width of 140 mm", () => {
    const b = housingBounds();
    expect(b.max.x - b.min.x).toBeCloseTo(14);
  });

  it("leans the printer forward so the shelf on top with the NFC reader is level", () => {
    expect(cuboid("printer-power-switch").tilt).toBeCloseTo(0);
    // its feet (on its underside) lean with it
    expect(cuboid("printer-foot-1").tilt).toBeGreaterThan(0);
  });

  it("hangs the printer on its wall bracket: base on the printer, keyhole plate on the board, flanges between", () => {
    const bracket = ["printer-rail", "printer-rail-base", "printer-rail-flange-top", "printer-rail-flange-bottom"];
    for (const name of bracket) expect(part(name).material, name).toBe("metal");
    const plate = partBounds(part("printer-rail"));
    expect(plate.min.z).toBeCloseTo(partBounds(part("printer-board")).max.z);
    expect(plate.max.y).toBeGreaterThan(housingBounds().max.y - 4);
    const base = partBounds(part("printer-rail-base"));
    for (const name of ["printer-rail-flange-top", "printer-rail-flange-bottom"]) {
      const flange = partBounds(part(name));
      expect(flange.min.z, name).toBeCloseTo(plate.max.z);
      expect(flange.max.z, name).toBeCloseTo(base.min.z, 0);
    }
  });

  it("fastens the printer to the back board, with no shelf below it", () => {
    expect(BOX_PARTS.some((p) => p.name === "printer-shelf")).toBe(false);
    expect(printerBounds().min.z).toBeCloseTo(partBounds(part("printer-board")).max.z);
  });

  it("lets the holder boards end just above the printer's lowest point and reach up to the top of the NFC reader", () => {
    const printer = housingBounds();
    const reader = partBounds(part("nfc-reader"));
    for (const name of ["printer-board", "printer-side-board"]) {
      const board = partBounds(part(name));
      // the printer reaches a little lower than the wood
      expect(board.min.y - printer.min.y, name).toBeGreaterThan(0);
      expect(board.min.y - printer.min.y, name).toBeLessThan(0.2);
      expect(board.max.y, name).toBeCloseTo(reader.max.y);
    }
  });

  it("cuts off the side board's lower back corner along the printer's slanted rear edge, 5 mm outside it", () => {
    const board = profile("printer-side-board").outline;
    // five corners, and four points for each of the two brackets' seats in its top edge
    expect(board).toHaveLength(5 + 2 * 4);
    const bounds = partBounds(part("printer-side-board"));
    // The cut: the one edge that is neither horizontal nor vertical
    const cut = board
      .map((p, i) => [p, board[(i + 1) % board.length]])
      .filter(([a, b]) => Math.abs(a.z - b.z) > 0.01 && Math.abs(a.y - b.y) > 0.01);
    expect(cut).toHaveLength(1);
    const [a, b] = cut[0];
    expect(Math.min(a.z, b.z)).toBeCloseTo(bounds.min.z);
    expect(Math.min(a.y, b.y)).toBeCloseTo(bounds.min.y);
    // The printer's slanted rear edge: 4th and 3rd last point of the outer skin strip
    const skin = profile("printer-skin-1").outline;
    const slant = [skin[skin.length - 4], skin[skin.length - 3]];
    const cutDir = { z: b.z - a.z, y: b.y - a.y };
    const cutLength = Math.hypot(cutDir.z, cutDir.y);
    for (const p of slant) {
      // distance of the printer's edge point from the cut line
      const distance = Math.abs(cutDir.z * (p.y - a.y) - cutDir.y * (p.z - a.z)) / cutLength;
      expect(distance).toBeCloseTo(0.5);
    }
  });

  it("builds the NFC reader to the ACS ACR1252U: body 98 x 65 x 12.8 mm with rounded edges", () => {
    const reader = profile("nfc-reader");
    const b = partBounds(reader);
    // lengthwise on the printer: 98 mm front to back, 65 mm across
    expect(b.max.z - b.min.z).toBeCloseTo(9.8);
    expect(b.max.y - b.min.y).toBeCloseTo(1.28);
    expect(b.max.x - b.min.x).toBeCloseTo(6.5);
    expect(reader.rounding).toBeGreaterThan(0);
  });

  it("lays the top panel (87.7 x 56.3 mm) onto the reader, with the wider margin at the cable end like the data sheet", () => {
    const reader = partBounds(part("nfc-reader"));
    const panel = cuboid("nfc-panel");
    expect(panel.size.d).toBeCloseTo(8.77);
    expect(panel.size.w).toBeCloseTo(5.63);
    const p = partBounds(panel);
    expect(p.min.y).toBeCloseTo(reader.max.y);
    expect(p.min.x - reader.min.x).toBeCloseTo(reader.max.x - p.max.x, 5);
    // the cable leaves the back end (min z): there the margin is wider
    const cableEnd = p.min.z - reader.min.z;
    const farEnd = reader.max.z - p.max.z;
    expect(cableEnd + farEnd).toBeCloseTo(9.8 - 8.77, 5);
    expect(cableEnd).toBeGreaterThan(farEnd + 0.15);
  });

  it("prints the NFC mark like the data sheet's photo: a tall tile with the TM beside its top right corner", () => {
    const reader = partBounds(part("nfc-reader"));
    const panel = partBounds(part("nfc-panel"));
    const mark = cuboid("nfc-mark");
    expect(mark.material).toBe("nfcMark");
    const m = partBounds(mark);
    expect(m.min.y).toBeCloseTo(panel.max.y);
    // tile 24 x 29 mm and the TM: wider than tall only by the TM's room
    expect(mark.size.d).toBeCloseTo(2.9, 1);
    expect(mark.size.w).toBeGreaterThan(2.6);
    expect(mark.size.w).toBeLessThan(3.1);
    // in the middle of the panel, a little towards the cable end, within the panel
    for (const axis of ["x", "z"] as const) {
      expect(m.min[axis]).toBeGreaterThan(panel.min[axis]);
      expect(m.max[axis]).toBeLessThan(panel.max[axis]);
    }
    const middle = (reader.min.z + reader.max.z) / 2;
    expect((m.min.z + m.max.z) / 2).toBeLessThan(middle);
  });

  it("puts the acs logo near the reader's far right corner and its LED slot at the cable end, on the right", () => {
    const reader = partBounds(part("nfc-reader"));
    const panel = partBounds(part("nfc-panel"));
    const midX = (reader.min.x + reader.max.x) / 2;
    const midZ = (reader.min.z + reader.max.z) / 2;
    const logo = cuboid("nfc-logo");
    expect(logo.material).toBe("acsLogo");
    const l = partBounds(logo);
    expect(l.min.y).toBeCloseTo(panel.max.y);
    expect(l.min.x).toBeGreaterThan(midX + 1);
    expect(l.max.x).toBeLessThan(panel.max.x);
    expect(l.min.z).toBeGreaterThan(midZ + 2.5);
    expect(l.max.z).toBeLessThan(panel.max.z);
    // an oval, wider than deep
    expect(logo.size.w / logo.size.d).toBeGreaterThan(1.3);
    expect(part("nfc-led").material).toBe("ledGreen");
    const led = partBounds(part("nfc-led"));
    expect(led.min.y).toBeCloseTo(reader.max.y);
    expect(led.min.z).toBeGreaterThan(reader.min.z + 0.3);
    expect(led.max.z).toBeLessThan(panel.min.z);
    expect(led.min.x).toBeGreaterThan(midX + 1);
    expect(led.max.x).toBeLessThan(reader.max.x - 0.5);
    expect(led.max.x - led.min.x).toBeGreaterThan(2 * (led.max.z - led.min.z));
    // its outline runs round it in one direction, without crossing itself: no stretch jumps across it
    const slot = part("nfc-led");
    if (slot.kind !== "flat") throw new Error("the LED is a flat outline");
    const depth = led.max.z - led.min.z;
    slot.outline.forEach((p, i) => {
      const q = slot.outline[(i + 1) % slot.outline.length];
      expect(Math.abs(q.z - p.z), `stretch ${i}`).toBeLessThan(depth * 0.6);
    });
  });

  it("leads the reader's cable out of its back end (no plug), round the corner and down behind the printer to its connectors", () => {
    expect(BOX_PARTS.some((p) => p.name === "nfc-cable-boot")).toBe(false);
    const cable = part("nfc-cable");
    const sleeve = part("cable-sleeve");
    if (cable.kind !== "tube" || sleeve.kind !== "tube") throw new Error("cables must be tubes");
    const reader = partBounds(part("nfc-reader"));
    const first = cable.points[0];
    // out of the middle of the reader's back end
    expect(first.x).toBeCloseTo((reader.min.x + reader.max.x) / 2, 5);
    expect(Math.abs(first.z - reader.min.z)).toBeLessThan(0.5);
    expect(cable.radius).toBeLessThan(0.3);
    // never over the wood: no point above the back board, none outside the printer's width
    const backBoard = partBounds(part("printer-board"));
    const printer = housingBounds();
    for (const p of cable.points) {
      expect(p.y, "above the back board").toBeLessThan(backBoard.max.y);
      expect(p.x).toBeGreaterThan(printer.min.x);
      expect(p.x).toBeLessThan(printer.max.x);
    }
    // down in the narrow gap between back board and printer
    const inGap = cable.points.filter((p) => p.z - cable.radius >= backBoard.max.z && p.z < backBoard.max.z + 1);
    const ys = inGap.map((p) => p.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(8);
    // and into the printer at its connectors, where the thick cable sleeve leaves it
    const last = cable.points[cable.points.length - 1];
    const plug = sleeve.points[0];
    expect(Math.hypot(last.x - plug.x, last.y - plug.y, last.z - plug.z)).toBeLessThan(1.5);
  });

  it("keeps the reader on the printer, slightly towards the box", () => {
    const reader = partBounds(part("nfc-reader"));
    const housing = housingBounds();
    expect(reader.min.x).toBeGreaterThanOrEqual(housing.min.x);
    expect(reader.max.x).toBeLessThanOrEqual(housing.max.x);
    expect((reader.min.x + reader.max.x) / 2).toBeLessThan((housing.min.x + housing.max.x) / 2);
  });

  it("raises printer and holder so the holder ends exactly 18 mm below the top of the lid", () => {
    const lidTop = partBounds(part("lid")).max.y;
    for (const name of ["printer-board", "printer-side-board"]) {
      expect(partBounds(part(name)).max.y, name).toBeCloseTo(lidTop - 1.8);
    }
  });

  it("joins the back board to a side board between box and printer, so the holder can be taken off", () => {
    const sideBoard = partBounds(part("printer-side-board"));
    const backBoard = partBounds(part("printer-board"));
    expect(sideBoard.min.x).toBeCloseTo(partBounds(part("side-right")).max.x);
    expect(sideBoard.min.z).toBeCloseTo(backBoard.min.z);
    expect(backBoard.min.x).toBeCloseTo(sideBoard.max.x);
  });

  it("screws the holder's side board to its back board: three Torx screws from the side board's outside into the back board's edge", () => {
    const side = profile("printer-side-board");
    const s = partBounds(side);
    const back = partBounds(part("printer-board"));
    const screws = BOX_PARTS.filter((p) => /^holder-screw-\d+$/.test(p.name));
    expect(screws.length).toBe(3);
    const inSide = (z: number, y: number): boolean => {
      let inside = false;
      side.outline.forEach((a, i) => {
        const b = side.outline[(i + 1) % side.outline.length];
        if (a.y > y !== b.y > y && z < a.z + ((y - a.y) * (b.z - a.z)) / (b.y - a.y)) inside = !inside;
      });
      return inside;
    };
    for (const screw of screws) {
      if (screw.kind !== "cylinder") throw new Error("a screw head is round");
      // it moves with the holder; stainless, like the others
      expect(screw.movesWithHolder, screw.name).toBe(true);
      expect(screw.material).toBe("stainless");
      expect(screw.axis).toBe("x");
      const h = partBounds(screw);
      // its head in the side board's outside (against the box wall while it hangs there), flush
      expect(Math.abs(h.min.x - s.min.x)).toBeLessThan(0.02);
      expect(h.max.x).toBeLessThan(s.min.x + 0.1);
      // into the middle of the back board's edge, where the side board is (not in its cut-off corner)
      expect(screw.position.z).toBeCloseTo((back.min.z + back.max.z) / 2, 5);
      for (const [dz, dy] of [
        [0, screw.radius],
        [0, -screw.radius],
        [screw.radius, 0],
        [-screw.radius, 0],
      ]) {
        expect(inSide(screw.position.z + dz, screw.position.y + dy), `${screw.name} in the board`).toBe(true);
      }
      expect(screw.position.y).toBeGreaterThan(back.min.y);
      expect(screw.position.y).toBeLessThan(back.max.y);
      // its Torx recess on the outside
      const torx = part(`${screw.name}-torx`);
      expect(torx.material).toBe("black");
      expect(partBounds(torx).min.x).toBeLessThan(h.min.x);
    }
    // spread evenly over the board's height
    const ys = screws.map((p) => p.position.y).sort((a, b) => a - b);
    expect(ys[2] - ys[1]).toBeCloseTo(ys[1] - ys[0], 5);
    expect(ys[2] - ys[0]).toBeGreaterThan(10);
  });

  it("sets printer and holder 95 mm forward from the back of the box", () => {
    const backBoard = partBounds(part("printer-board"));
    expect(backBoard.min.z - partBounds(part("back-wall")).min.z).toBeCloseTo(9.5);
    expect(partBounds(part("printer-side-board")).min.z).toBeCloseTo(backBoard.min.z);
  });

  it("puts the printer directly against the side board", () => {
    expect(printerBounds().min.x).toBeCloseTo(partBounds(part("printer-side-board")).max.x);
  });

  it("makes the back board only as wide as the printer, right behind it", () => {
    const backBoard = partBounds(part("printer-board"));
    const housing = housingBounds();
    expect(backBoard.min.x).toBeCloseTo(housing.min.x);
    expect(backBoard.max.x).toBeCloseTo(housing.max.x);
  });

  it("cuts a half-round opening into the top of the right side wall, ending where the printer holder starts", () => {
    const openingZ = partBounds(part("printer-side-board")).min.z - 1.5;
    const right = profile("side-right");
    const wall = partBounds(right);
    // deeper than the brackets' flat seats (2 mm) in the same edge
    const opening = right.outline.filter((p) => p.y < wall.max.y - 0.3 && p.y > wall.max.y - 2);
    expect(opening.length).toBeGreaterThan(2);
    for (const p of opening) expect(Math.hypot(p.z - openingZ, p.y - wall.max.y)).toBeCloseTo(1.5);
    // The left wall keeps its straight top edge
    const left = profile("side-left");
    expect(left.outline.filter((p) => p.y > partBounds(left).max.y - 2)).toHaveLength(2);
  });

  it("has a round hole for the power cable in the right side wall, above the slots, at least half behind the holder", () => {
    const right = profile("side-right");
    const left = profile("side-left");
    const holes = right.holes ?? [];
    expect(holes.length).toBe((left.holes ?? []).length + 1);
    // the extra hole is round: all its points lie at the same distance from its centre
    const hole = holes[holes.length - 1];
    const centre = {
      y: hole.reduce((sum, p) => sum + p.y, 0) / hole.length,
      z: hole.reduce((sum, p) => sum + p.z, 0) / hole.length,
    };
    const radius = Math.hypot(hole[0].y - centre.y, hole[0].z - centre.z);
    for (const p of hole) expect(Math.hypot(p.y - centre.y, p.z - centre.z)).toBeCloseTo(radius, 5);
    expect(radius * 2).toBeCloseTo(3.5, 5);
    // above the slots near the bottom of the wall
    const slotTop = Math.max(...left.holes!.flat().map((p) => p.y));
    expect(centre.y - radius).toBeGreaterThan(slotTop);
    // 24 cm from the back; the printer holder's side board covers at least its upper half
    const board = partBounds(part("printer-side-board"));
    expect(centre.z - partBounds(right).min.z).toBeCloseTo(24, 5);
    expect(centre.z + radius).toBeLessThan(board.max.z);
    expect(centre.y).toBeGreaterThanOrEqual(board.min.y);
    expect(centre.y - radius).toBeLessThan(board.min.y);
  });

  it("leads a black power cable, 2.8 m long, out of the hole and coils it up on the floor beside the box", () => {
    const cable = part("power-cable");
    if (cable.kind !== "tube") throw new Error("power-cable is not a tube");
    expect(cable.material).toBe("black");
    const wall = partBounds(part("side-right"));
    const board = partBounds(part("printer-side-board"));
    // out of the part of the hole below the printer holder's board
    const right = profile("side-right");
    const hole = (right.holes ?? [])[(right.holes ?? []).length - 1];
    const holeCentre = {
      y: hole.reduce((s, p) => s + p.y, 0) / hole.length,
      z: hole.reduce((s, p) => s + p.z, 0) / hole.length,
    };
    const holeRadius = Math.hypot(hole[0].y - holeCentre.y, hole[0].z - holeCentre.z);
    const first = cable.points[0];
    expect(first.x).toBeLessThan(wall.min.x);
    expect(Math.hypot(first.y - holeCentre.y, first.z - holeCentre.z) + cable.radius).toBeLessThanOrEqual(holeRadius);
    const leaving = cable.points.find((p) => p.x > wall.max.x)!;
    expect(leaving.y + cable.radius).toBeLessThan(board.min.y);
    // 2.8 m long, following its points
    const length = cable.points.slice(1).reduce((sum, p, i) => {
      const q = cable.points[i];
      return sum + Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    }, 0);
    expect(length).toBeGreaterThan(270);
    expect(length).toBeLessThan(290);
    // coiled up beside the box: equal turns lying on top of each other, the lowest on the floor
    // (leaving out the way down from the hole and the stretch by the plug)
    const plugEnd = partBounds(part("power-plug-body")).max.z;
    const coil = cable.points
      .slice(4)
      .filter((p) => p.x - cable.radius > wall.max.x + 2 && p.y < board.min.y - 2 && p.z > plugEnd + 3);
    const centre = {
      x: (Math.min(...coil.map((p) => p.x)) + Math.max(...coil.map((p) => p.x))) / 2,
      z: (Math.min(...coil.map((p) => p.z)) + Math.max(...coil.map((p) => p.z))) / 2,
    };
    const turns = coil.filter((p) => Math.abs(Math.hypot(p.x - centre.x, p.z - centre.z) - 8) < 0.6);
    expect(turns.length).toBeGreaterThan(60);
    const heights = turns.map((p) => p.y);
    expect(Math.min(...heights)).toBeCloseTo(cable.radius, 5);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(4 * 2 * cable.radius - 0.01);
    // ending in a mains plug with two metal pins (its shape: see the angled plug test)
    for (const name of ["power-plug-pin-1", "power-plug-pin-2"]) expect(part(name).material, name).toBe("metal");
  });

  it("ends the power cable in an angled mains plug like the photo: round head, curved hood, ribbed exit at a right angle", () => {
    // round head, about 37 mm across, the pins in front of it, earthing clips on its sides
    const face = part("power-plug");
    if (face.kind !== "lathe") throw new Error("the plug head is not a turned part");
    expect(face.axis ?? "z").toBe("z");
    const faceBounds = partBounds(face);
    expect(faceBounds.max.y - faceBounds.min.y).toBeGreaterThan(3.5);
    expect(faceBounds.max.y - faceBounds.min.y).toBeLessThan(4);
    for (const name of ["power-plug-pin-1", "power-plug-pin-2"]) {
      expect(partBounds(part(name)).max.z, name).toBeLessThanOrEqual(faceBounds.min.z + 0.01);
    }
    for (const name of ["power-plug-earth-1", "power-plug-earth-2"]) expect(part(name).material, name).toBe("metal");
    // the pins stand one above the other; the earthing clips sit across from them, on the head's sides
    const [pin1, pin2] = ["power-plug-pin-1", "power-plug-pin-2"].map((name) => part(name).position);
    expect(pin1.x).toBeCloseTo(pin2.x, 5);
    expect(Math.abs(pin1.y - pin2.y)).toBeCloseTo(1.9, 5);
    const [earth1, earth2] = ["power-plug-earth-1", "power-plug-earth-2"].map((name) => part(name).position);
    expect(earth1.y).toBeCloseTo(earth2.y, 5);
    expect(Math.abs(earth1.x - earth2.x)).toBeGreaterThan(3);
    // the hood behind the head: lying flat, its traced outline with the large rounded back
    const hood = part("power-plug-body");
    if (hood.kind !== "flat") throw new Error("the plug hood is not a flat-lying outline");
    expect(hood.outline.length).toBeGreaterThanOrEqual(12);
    // slimmer than the head, with the seam of its two halves all round
    expect(hood.thickness).toBeLessThan(0.75 * (faceBounds.max.y - faceBounds.min.y));
    const seam = part("power-plug-seam");
    if (seam.kind !== "flat") throw new Error("the seam is not a flat-lying outline");
    expect(seam.thickness).toBeLessThan(0.1);
    // a long round head (almost as long as it is wide), with a step behind the rim of its face
    const headRadii = face.profile.map((p) => p.r);
    let dips = 0;
    for (let i = 2; i < headRadii.length; i++) {
      if (headRadii[i - 1] < headRadii[i - 2] && headRadii[i] >= headRadii[i - 1] && headRadii[i - 1] > 0) dips++;
    }
    expect(dips).toBeGreaterThanOrEqual(1);
    expect(faceBounds.max.z - faceBounds.min.z).toBeGreaterThan(2.5);
    // the hood only sits at the back of the head and does not rise above it (no hump)
    const hoodBounds = partBounds(hood);
    expect(hoodBounds.min.z - faceBounds.min.z).toBeGreaterThan(2);
    const headTop = Math.min(...hood.outline.map((p) => p.x));
    expect(headTop).toBeGreaterThanOrEqual(-face.profile.reduce((r, p) => Math.max(r, p.r), 0) - 0.01);
    // its back is a nearly straight edge, not a big curve
    const back = Math.max(...hood.outline.map((p) => p.z));
    expect(hood.outline.filter((p) => back - p.z < 0.05).length).toBeGreaterThanOrEqual(2);
    for (const name of ["power-plug-pocket-1", "power-plug-pocket-2"])
      expect(part(name).material, name).toBe("charcoal");
    const body = partBounds(hood);
    expect(body.min.z).toBeGreaterThanOrEqual(faceBounds.min.z);
    const faceMiddle = (faceBounds.min.x + faceBounds.max.x) / 2;
    expect(body.max.x - faceMiddle).toBeGreaterThan(2.5);
    // the ribbed strain relief leaves the hood's end at a right angle to the pins and holds the cable
    const relief = part("power-plug-relief");
    if (relief.kind !== "lathe") throw new Error("the strain relief is not a turned part");
    expect(relief.axis).toBe("x");
    expect(partBounds(relief).min.x).toBeCloseTo(body.max.x, 5);
    const radii = relief.profile.map((p) => p.r);
    let ribs = 0;
    for (let i = 2; i < radii.length; i++) if ((radii[i] - radii[i - 1]) * (radii[i - 1] - radii[i - 2]) < 0) ribs++;
    expect(ribs).toBeGreaterThan(6);
    const cable = part("power-cable");
    if (cable.kind !== "tube") throw new Error("power-cable is not a tube");
    const last = cable.points[cable.points.length - 1];
    expect(Math.abs(last.x - partBounds(relief).max.x)).toBeLessThan(0.5);
    // lying on the floor
    expect(faceBounds.min.y).toBeCloseTo(0, 5);
    expect(body.min.y).toBeGreaterThanOrEqual(-0.01);
  });

  it("leads the black cable sleeve from the printer's slant up into the box through the opening", () => {
    const sleeve = part("cable-sleeve");
    if (sleeve.kind !== "tube") throw new Error("cable-sleeve is not a tube");
    // a black braided sleeve (photo), the same whether the printer hangs on the box or is stowed
    expect(sleeve.material).toBe("braid");
    expect(part("stowed-cable-sleeve").material).toBe("braid");
    const first = sleeve.points[0];
    // Starts at the printer's connectors: at the far end (away from the box) of its hollow at the back,
    // close to the back board, and comes down out of it before running across towards the box
    const sideBoard = partBounds(part("printer-side-board"));
    const housing = housingBounds();
    expect(first.x).toBeGreaterThan(housing.max.x - 4);
    expect(first.x).toBeLessThan(housing.max.x - 2);
    expect(first.z - partBounds(part("printer-board")).max.z).toBeLessThan(2);
    expect(first.y).toBeGreaterThan(housing.min.y + 3);
    const below = sleeve.points[1];
    expect(below.x).toBeCloseTo(first.x);
    expect(below.y).toBeLessThan(first.y);
    // and passes the side board's cut corner on its way back
    expect(sleeve.points.some((p) => p.x > sideBoard.min.x && p.x < sideBoard.max.x && p.z > sideBoard.min.z)).toBe(
      true,
    );
    // Goes into the box lying in the opening of the right wall
    const wall = partBounds(part("side-right"));
    const inOpening = sleeve.points.find((p) => p.x < wall.min.x && Math.abs(p.z - (sideBoard.min.z - 1.5)) < 0.01);
    if (!inOpening) throw new Error("the sleeve does not pass through the opening");
    expect(inOpening.y + sleeve.radius).toBeLessThanOrEqual(wall.max.y);
    expect(inOpening.y - sleeve.radius).toBeGreaterThanOrEqual(wall.max.y - 1.5 - 0.01);
  });

  it("runs the cable sleeve on inside the box: from the opening straight down at a slant, not up first, into a notch in the shelf", () => {
    const sleeve = part("cable-sleeve");
    if (sleeve.kind !== "tube") throw new Error("cable-sleeve is not a tube");
    const back = partBounds(part("back-wall"));
    const hinge = partBounds(part("lid-hinge-wall-1"));
    const wall = partBounds(part("side-right"));
    // once in the box only ever going down, and below the hinges once out of the opening
    const from = sleeve.points.findIndex((p) => p.x < wall.min.x);
    const inBox = sleeve.points.slice(from);
    for (const p of inBox.slice(1)) expect(p.y + sleeve.radius).toBeLessThan(hinge.min.y);
    for (let i = 1; i < inBox.length; i++) expect(inBox[i].y, `${i}`).toBeLessThanOrEqual(inBox[i - 1].y + 1e-9);
    // a long slanted stretch across the box towards the notch
    const slanted = inBox.slice(1).some((p, i) => inBox[i].x - p.x > 10 && inBox[i].y - p.y > 3);
    expect(slanted).toBe(true);
    // down through a small round notch in the shelf's back edge, a little in from its start
    const shelfPart = part("inner-shelf");
    if (shelfPart.kind !== "flat") throw new Error("the shelf is not a flat-lying outline");
    const shelf = shelfBounds();
    const through = sleeve.points.find((p) => p.y > shelf.min.y && p.y < shelf.max.y);
    if (!through) throw new Error("the sleeve does not pass through the shelf");
    expect(shelf.max.x - through.x).toBeGreaterThan(1.5);
    expect(shelf.max.x - through.x).toBeLessThan(4);
    expect(through.z - sleeve.radius - back.max.z).toBeLessThan(0.5);
    // the notch: the outline's points off the shelf's back edge, as wide as the sleeve and the display's
    // thin cable beside it; the sleeve against its right side
    const thin = part("display-cable-in-box");
    if (thin.kind !== "tube") throw new Error("the display cable is a tube");
    const notch = shelfPart.outline
      .map((p) => ({ x: p.x + shelfPart.position.x, z: p.z + shelfPart.position.z }))
      .filter((p) => p.z > shelf.min.z + 0.01 && p.z < shelf.max.z - 0.01);
    expect(notch.length).toBeGreaterThanOrEqual(5);
    const notchXs = notch.map((p) => p.x);
    const width = Math.max(...notchXs) - Math.min(...notchXs);
    expect(width).toBeGreaterThan(2 * sleeve.radius + 2 * thin.radius - 0.01);
    expect(width).toBeLessThan(2 * sleeve.radius + 2 * thin.radius + 0.2);
    expect(Math.max(...notchXs) - through.x).toBeCloseTo(sleeve.radius, 5);
    expect(Math.max(...notch.map((p) => p.z)) - through.z).toBeCloseTo(width / 2, 1);
    // and on below it
    const last = sleeve.points[sleeve.points.length - 1];
    expect(last.y).toBeLessThan(shelf.min.y);
    expect(last.x).toBeCloseTo(through.x, 5);
  });

  it("leads a thin cable from the customer display over the lid into the same opening, beside the sleeve", () => {
    const cable = part("display-cable");
    const sleeve = part("cable-sleeve");
    if (cable.kind !== "tube" || sleeve.kind !== "tube") throw new Error("cables must be tubes");
    expect(cable.material).toBe("black");
    expect(cable.radius).toBeLessThan(sleeve.radius / 2);
    // Starts at the display's base
    const base = partBounds(part("display-base"));
    const first = cable.points[0];
    expect(first.x).toBeGreaterThan(base.min.x);
    expect(first.x).toBeLessThan(base.max.x);
    expect(first.z).toBeGreaterThan(base.min.z);
    expect(first.z).toBeLessThan(base.max.z);
    // Ends inside the box, lying in the opening (below the lid) next to the sleeve
    const wall = partBounds(part("side-right"));
    const last = cable.points[cable.points.length - 1];
    const openingZ = partBounds(part("printer-side-board")).min.z - 1.5;
    expect(last.x).toBeLessThan(wall.min.x);
    expect(Math.hypot(last.z - openingZ, last.y - wall.max.y) + cable.radius).toBeLessThanOrEqual(1.5);
    expect(last.y + cable.radius).toBeLessThanOrEqual(wall.max.y);
    // the sleeve's point in the opening
    const sleeveIn = sleeve.points.find((p) => p.x < wall.min.x && Math.abs(p.z - openingZ) < 0.01);
    if (!sleeveIn) throw new Error("the sleeve does not pass through the opening");
    expect(Math.abs(last.z - sleeveIn.z)).toBeGreaterThanOrEqual(cable.radius + sleeve.radius);
  });

  it("runs the cable sleeve straight up right along the back edge of the holder", () => {
    const sleeve = part("cable-sleeve");
    if (sleeve.kind !== "tube") throw new Error("cable-sleeve is not a tube");
    const back = partBounds(part("printer-side-board")).min.z;
    const along = sleeve.points.filter((p) => Math.abs(p.z - (back - sleeve.radius)) < 0.01);
    expect(along.length).toBeGreaterThanOrEqual(2);
    const ys = along.map((p) => p.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(10);
  });

  it("shows no paper at the printer", () => {
    expect(BOX_PARTS.some((p) => p.name === "receipt")).toBe(false);
  });

  it("hangs the A4 KASSE sign (landscape) high up on the back of the box, 2 cm below the top", () => {
    const sign = cuboid("back-sign");
    expect(sign.material).toBe("cashSign");
    expect(sign.size.w).toBeCloseTo(29.7);
    expect(sign.size.h).toBeCloseTo(21);
    const bounds = partBounds(sign);
    const wall = partBounds(part("back-wall"));
    // laminated like the Box ID card: on a clear laminate with a narrow margin all round, against the wall
    expectLaminated(bounds, "back-laminate");
    expect(partBounds(part("back-laminate")).max.z).toBeCloseTo(wall.min.z);
    expect(sign.position.x).toBeCloseTo((wall.min.x + wall.max.x) / 2);
    expect(wall.max.y - bounds.max.y).toBeCloseTo(2);
  });

  it("puts the rental advert high up on the back of the printer's back board, in the image's proportions", () => {
    const sign = cuboid("printer-sign");
    expect(sign.material).toBe("rentalSign");
    expect(sign.size.w / sign.size.h).toBeCloseTo(830 / 1147);
    const bounds = partBounds(sign);
    const board = partBounds(part("printer-board"));
    // laminated, the laminate against the board
    expectLaminated(bounds, "printer-laminate");
    const laminate = partBounds(part("printer-laminate"));
    expect(laminate.max.z).toBeCloseTo(board.min.z);
    expect(laminate.min.x).toBeGreaterThanOrEqual(board.min.x);
    expect(laminate.max.x).toBeLessThanOrEqual(board.max.x);
    expect(bounds.min.x).toBeGreaterThan(board.min.x);
    expect(bounds.max.x).toBeLessThan(board.max.x);
    expect(bounds.min.y).toBeGreaterThan(board.min.y);
    expect(board.max.y - bounds.max.y).toBeCloseTo(1);
  });

  it("builds the customer display to the Bixolon BCD-3000 as measured: base 10.5 x 8.8 x 2 cm, head 12 x 5.6 x 2.2 cm, tilted back 35 degrees", () => {
    const head = cuboid("display-head");
    const tilt = (35 * Math.PI) / 180;
    expect(head.tilt).toBeCloseTo(tilt);
    expect(head.size.w).toBe(12);
    expect(head.size.h).toBe(5.6);
    const base = cuboid("display-base");
    expect(base.size).toEqual({ w: 10.5, h: 2, d: 8.8 });
    // a spot seen along the tilted head: up along it, and out of it towards the customer, from the head's middle
    const middle = {
      y: head.position.y + (0.45 / 2) * Math.sin(tilt),
      z: head.position.z - (0.45 / 2) * Math.cos(tilt),
    };
    const local = (y: number, z: number): { up: number; out: number } => ({
      up: (y - middle.y) * Math.cos(tilt) + (z - middle.z) * Math.sin(tilt),
      out: (y - middle.y) * Math.sin(tilt) - (z - middle.z) * Math.cos(tilt),
    });
    const at = (p: { position: { y: number; z: number } }): { up: number; out: number } =>
      local(p.position.y, p.position.z);
    // the head's body and the rim on it are 2.2 cm thick together
    expect(at(head).out + head.size.d / 2).toBeCloseTo(1.1 - 0.45, 5);
    expect(at(head).out - head.size.d / 2).toBeCloseTo(-1.1, 5);
    const rims = ["top", "bottom", "bottom-left", "bottom-right"].map((name) => {
      const rim = part(`display-rim-${name}`);
      if (rim.kind !== "profile") throw new Error("a rim is cut out in the side view");
      return { rim, points: rim.outline.map((p) => local(p.y + rim.position.y, p.z + rim.position.z)) };
    });
    for (const { rim, points } of rims) {
      expect(Math.max(...points.map((p) => p.out)), rim.name).toBeCloseTo(1.1, 5);
      expect(Math.min(...points.map((p) => p.out)), rim.name).toBeCloseTo(1.1 - 0.45, 5);
    }
    // as deep and as high in all as the data sheet says (110.3 x 68.5 mm): the head hangs over the base's customer edge
    const all = modelBounds(
      BOX_PARTS.filter((p) => p.display === "lid" && /^display-(base|head|rim-[\w-]+)$/.test(p.name)),
    );
    expect(all.max.z - all.min.z).toBeCloseTo(11, 0);
    expect(all.max.y - all.min.y).toBeCloseTo(6.85, 0);
    expect(all.max.x - all.min.x).toBeCloseTo(12, 5);
    const whole = modelBounds(
      BOX_PARTS.filter((p) => p.display === "lid" && /^display-(head|rim-[\w-]+)$/.test(p.name)),
    );
    expect(whole.min.z).toBeLessThan(partBounds(base).min.z - 1.5);
    // the head hangs down in front of the base, not into it
    expect(whole.min.y).toBeGreaterThan(partBounds(base).min.y + 0.5);
    // on the base the neck: a flat plate that rises in a curve - not in a step - into a hump under the head
    const neck = part("display-neck");
    if (neck.kind !== "profile") throw new Error("the neck is cut out in the side view");
    const n = partBounds(neck);
    expect(n.min.y).toBeCloseTo(partBounds(base).max.y, 5);
    expect(n.max.y - n.min.y).toBeCloseTo(1.1, 5);
    expect(n.min.z).toBeGreaterThan(partBounds(base).min.z);
    expect(n.max.z).toBeLessThan(partBounds(base).max.z);
    expect(n.max.x - n.min.x).toBeLessThan(10.5);
    const climb = neck.outline.filter((p) => p.y > 0.35 + 1e-6 && p.y < 1.1 - 1e-6);
    expect(climb.length).toBeGreaterThan(8);
    // (towards the head it only rises, gently at both ends: no point of the climb straight above another)
    for (let i = 1; i < climb.length; i++) {
      expect(climb[i].z).toBeLessThan(climb[i - 1].z);
      expect(climb[i].y).toBeGreaterThan(climb[i - 1].y);
    }
    const steep = (i: number): number => (climb[i].y - climb[i - 1].y) / (climb[i - 1].z - climb[i].z);
    const middleOfClimb = Math.floor(climb.length / 2);
    expect(steep(1)).toBeLessThan(steep(middleOfClimb));
    expect(steep(climb.length - 1)).toBeLessThan(steep(middleOfClimb));
    expect(cuboid("display-hinge").position.z).toBeGreaterThan(head.position.z);
    // the wheel that tilts the head: in the base's side, on the customer's left
    const wheel = part("display-wheel");
    if (wheel.kind !== "cylinder") throw new Error("the wheel is round");
    expect(wheel.axis).toBe("x");
    expect(partBounds(wheel).max.x).toBeGreaterThan(partBounds(base).max.x);
    expect(partBounds(wheel).max.x - partBounds(base).max.x).toBeLessThan(0.2);
    // the window is sunk into the head: the opening's sides slant in from the rim's front to the blue area on its
    // floor, which lies deepest
    const face = cuboid("display-face");
    const f = at(face);
    expect(f.out).toBeLessThan(1.1 - 0.3);
    expect(f.out - face.size.d / 2).toBeGreaterThanOrEqual(1.1 - 0.45);
    const slant = (points: { up: number; out: number }[], towards: number): void => {
      // the edge at the front lies further from the window than the edge on the floor
      const outer = points.filter((p) => Math.abs(p.out - 1.1) < 1e-6).map((p) => p.up * towards);
      const inner = points.filter((p) => Math.abs(p.out - 0.65) < 1e-6).map((p) => p.up * towards);
      expect(Math.min(...outer) - Math.min(...inner)).toBeGreaterThan(0.3);
    };
    slant(rims[0].points, 1);
    slant(
      rims[2].points.map((p) => ({ ...p })),
      -1,
    );
    for (const [name, towards] of [
      ["left", -1],
      ["right", 1],
    ] as const) {
      const rim = part(`display-rim-${name}`);
      if (rim.kind !== "flat") throw new Error("a side rim is cut out as seen along the head");
      expect(rim.tilt).toBeCloseTo(tilt);
      expect(rim.thickness).toBe(5.6);
      const xs = (z: number): number[] => rim.outline.filter((p) => Math.abs(p.z - z) < 1e-6).map((p) => p.x * towards);
      const front = Math.min(...rim.outline.map((p) => p.z));
      const floor = Math.max(...rim.outline.map((p) => p.z));
      expect(floor - front).toBeCloseTo(0.45, 5);
      expect(Math.max(...xs(front))).toBeCloseTo(6, 5);
      expect(Math.min(...xs(front))).toBeCloseTo(5.5, 5);
      expect(Math.min(...xs(floor))).toBeCloseTo(9.9 / 2 + 0.05, 5);
    }
    // the badge lies in a pocket of its own in the rim below the window: sunk in too, less deep
    const label = cuboid("display-label");
    const pocket = rims[1].points.filter((p) => p.out < 1.1 - 1e-6 && p.out > 0.65 + 1e-6);
    expect(pocket).toHaveLength(2);
    expect(pocket[0].out).toBeCloseTo(1.1 - 0.15, 5);
    expect(at(label).out + label.size.d / 2).toBeLessThan(1.1);
    expect(at(label).out - label.size.d / 2).toBeGreaterThanOrEqual(1.1 - 0.15);
    const ups = pocket.map((p) => p.up).sort((a, b) => a - b);
    expect(ups[0]).toBeLessThan(at(label).up - label.size.h / 2);
    expect(ups[1]).toBeGreaterThan(at(label).up + label.size.h / 2);
    expect(rims[1].rim.kind === "profile" && rims[1].rim.thickness).toBeGreaterThan(label.size.w);
    // (the pocket only where the badge is: the rim beside it is whole)
    for (const { points } of rims.slice(2))
      expect(points.filter((p) => p.out < 1.1 - 1e-6 && p.out > 0.65 + 1e-6)).toHaveLength(0);
  });

  it("shows the 99 x 24 mm visible area and the BIXOLON lettering below it on the customer side", () => {
    const face = cuboid("display-face");
    expect(face.material).toBe("customerDisplay");
    expect(face.size.w).toBeCloseTo(9.9);
    expect(face.size.h).toBeCloseTo(2.4);
    const label = cuboid("display-label");
    expect(label.material).toBe("bixolonLabel");
    expect(label.position.y).toBeLessThan(face.position.y);
    expect(label.position.z).toBeLessThan(cuboid("display-head").position.z);
  });

  it("stands the display head on its base on the lid", () => {
    const base = partBounds(part("display-base"));
    expect(base.min.y).toBeCloseTo(partBounds(part("lid")).max.y);
    expect(partBounds(part("display-head")).min.y).toBeLessThan(base.max.y);
  });

  it("turns the customer display towards the back, where the customer stands", () => {
    expect(cuboid("display-face").position.z).toBeLessThan(cuboid("display-head").position.z);
  });
});

describe("printer open and closed", () => {
  const names = (state: "open" | "closed"): Set<string> => new Set(partsFor(state).map((p) => p.name));
  const bounds = (pattern: RegExp): Bounds => modelBounds(BOX_PARTS.filter((p) => pattern.test(p.name)));
  const COVER_CONTROLS = [
    "printer-led-power",
    "printer-led-error",
    "printer-led-paper",
    "printer-feed-button",
    "printer-icon-feed",
    "printer-icon-paper",
    "printer-icon-error",
    "printer-icon-power",
    "printer-lever-mark",
  ];

  it("shows the closed printer: the housing with its cover, lever and controls, no open parts", () => {
    const closed = names("closed");
    for (const name of ["printer-skin-1", "printer-lever", ...COVER_CONTROLS])
      expect(closed.has(name), name).toBe(true);
    for (const name of ["printer-body-1", "printer-cover-1", "printer-lever-open"]) {
      expect(closed.has(name), name).toBe(false);
    }
  });

  it("swaps only the housing, the cover and the parts on it when the printer opens", () => {
    const closed = names("closed");
    const open = names("open");
    const onlyClosed = [...closed].filter((n) => !open.has(n));
    const onlyOpen = [...open].filter((n) => !closed.has(n));
    for (const name of onlyClosed) {
      expect(/^printer-skin-\d+$/.test(name) || name === "printer-lever" || COVER_CONTROLS.includes(name), name).toBe(
        true,
      );
    }
    for (const name of onlyOpen) {
      expect(
        /^printer-(body|cover)-\d+$/.test(name) ||
          [...COVER_CONTROLS, "printer-lever"].includes(name.replace(/-open$/, "")),
        name,
      ).toBe(true);
    }
    for (const name of [
      "printer-body-1",
      "printer-cover-1",
      "printer-lever-open",
      ...COVER_CONTROLS.map((n) => `${n}-open`),
    ]) {
      expect(open.has(name), name).toBe(true);
    }
  });

  it("swings the paper cover open at its hinge on the printer's rear (pointing down), out towards the operator", () => {
    const housing = housingBounds();
    const cover = bounds(/^printer-cover-\d+$/);
    expect(cover.max.z - housing.max.z).toBeGreaterThan(10);
    // it stays at the bottom; its far end dips a little lower, as the printer leans forward
    expect(housing.min.y - cover.min.y).toBeLessThan(1.5);
    expect(cover.max.y - housing.min.y).toBeLessThan(6);
  });

  it("uncovers the paper compartment: in its middle, the open housing is far flatter than the closed one", () => {
    const housing = housingBounds();
    const middle = (housing.min.x + housing.max.x) / 2;
    const height = housing.max.y - housing.min.y;
    // Highest point towards the operator in the middle strip, halfway up the printer (where the paper roll lies)
    const reach = (pattern: RegExp): number => {
      const strip = BOX_PARTS.filter((p) => pattern.test(p.name))
        .map((p) => profile(p.name))
        .find((p) => p.position.x - p.thickness / 2 <= middle && p.position.x + p.thickness / 2 >= middle);
      if (!strip) throw new Error(`no strip across the middle for ${pattern}`);
      const band = strip.outline.filter(
        (p) => p.y > housing.min.y + 0.35 * height && p.y < housing.min.y + 0.65 * height,
      );
      return Math.max(...band.map((p) => p.z));
    };
    expect(reach(/^printer-skin-\d+$/) - reach(/^printer-body-\d+$/)).toBeGreaterThan(5);
    // the rest of the housing stays where it is
    const body = bounds(/^printer-body-\d+$/);
    expect(body.min.z).toBeCloseTo(housing.min.z, 1);
    expect(body.max.y).toBeCloseTo(housing.max.y, 1);
  });

  it("opens the printer by its lever, and closes it again by the lever or the opened cover", () => {
    const toggles = (state: "open" | "closed"): string[] =>
      partsFor(state)
        .filter((p) => p.toggles?.device === "printer")
        .map((p) => p.name)
        .sort();
    expect(toggles("closed")).toEqual(["printer-lever"]);
    const open = toggles("open");
    expect(open).toContain("printer-lever-open");
    expect(open.filter((n) => n !== "printer-lever-open").every((n) => /^printer-cover-\d+$/.test(n))).toBe(true);
    expect(open.length).toBe(1 + BOX_PARTS.filter((p) => /^printer-cover-\d+$/.test(p.name)).length);
  });

  it("swings the opened cover back onto the closed lever and controls about the hinge, for the animation", () => {
    // Turning back by the opening angle about the hinge (around the x axis, like the 3D view does)
    const back = (p: { y: number; z: number }): { y: number; z: number } => {
      const cos = Math.cos(-COVER_OPEN_ANGLE);
      const sin = Math.sin(-COVER_OPEN_ANGLE);
      const y = p.y - COVER_HINGE.y;
      const z = p.z - COVER_HINGE.z;
      return { y: COVER_HINGE.y + cos * y - sin * z, z: COVER_HINGE.z + sin * y + cos * z };
    };
    const openLever = profile("printer-lever-open").outline.map(back);
    const closedLever = profile("printer-lever").outline;
    openLever.forEach((p, i) => {
      expect(p.y).toBeCloseTo(closedLever[i].y, 6);
      expect(p.z).toBeCloseTo(closedLever[i].z, 6);
    });
    const tilt = (p: BoxPart): number => ("tilt" in p ? (p.tilt ?? 0) : 0);
    for (const name of COVER_CONTROLS) {
      const open = part(`${name}-open`);
      const closed = part(name);
      const turned = back(open.position);
      expect(turned.y, name).toBeCloseTo(closed.position.y, 6);
      expect(turned.z, name).toBeCloseTo(closed.position.z, 6);
      expect(tilt(open) - tilt(closed), name).toBeCloseTo(COVER_OPEN_ANGLE, 6);
    }
  });

  it("swings exactly the opened cover, its lever and its controls", () => {
    const swinging = BOX_PARTS.filter((p) => p.swingsWithCover).map((p) => p.name);
    const cover = BOX_PARTS.filter((p) => /^printer-cover-\d+$/.test(p.name)).map((p) => p.name);
    expect(swinging.sort()).toEqual([...cover, "printer-lever-open", ...COVER_CONTROLS.map((n) => `${n}-open`)].sort());
  });

  it("draws the controls below the lever like the photo: round feed button, an oblong and two round LEDs, each with its symbol", () => {
    const plate = (name: string): RoundedPlatePart => {
      const p = part(name);
      if (p.kind !== "roundedPlate") throw new Error(`${name} is not round`);
      return p;
    };
    const feed = plate("printer-feed-button");
    const paper = plate("printer-led-paper");
    const error = plate("printer-led-error");
    const power = plate("printer-led-power");
    // they lie flush in the slanted cover, like the symbols printed beside them: all turned alike
    const icon = part("printer-icon-power");
    for (const p of [feed, paper, error, power]) {
      expect(p.tilt, p.name).toBeCloseTo("tilt" in icon ? (icon.tilt ?? 0) : 0, 6);
    }
    // round: as wide as high, its corners half of it
    for (const p of [feed, error, power]) {
      expect(p.size.w, p.name).toBeCloseTo(p.size.h, 5);
      expect(p.radius, p.name).toBeCloseTo(p.size.w / 2, 5);
    }
    // the paper LED an oblong across, round at its ends
    expect(paper.size.w).toBeGreaterThan(2 * paper.size.h);
    expect(paper.radius).toBeCloseTo(paper.size.h / 2, 5);
    // one below the other in one column: feed button, paper, error, power
    const ys = [feed, paper, error, power].map((p) => p.position.y);
    for (let i = 1; i < ys.length; i++) expect(ys[i]).toBeLessThan(ys[i - 1]);
    for (const p of [paper, error, power]) expect(p.position.x).toBeCloseTo(feed.position.x, 5);
    // the LEDs: power blue; error and paper dark, the error one lit orange while the printer is open
    expect(power.material).toBe("led");
    expect(paper.material).toBe("charcoal");
    expect(part("printer-led-paper-open").material).toBe("charcoal");
    expect(error.material).toBe("charcoal");
    expect(part("printer-led-error-open").material).toBe("ledOrange");
    // each with its white symbol beside it, towards the printer's middle (away from the box)
    for (const [icon, control, material] of [
      ["printer-icon-feed", feed, "iconFeed"],
      ["printer-icon-paper", paper, "iconPaper"],
      ["printer-icon-error", error, "iconError"],
      ["printer-icon-power", power, "iconPower"],
    ] as const) {
      const i = part(icon);
      expect(i.material, icon).toBe(material);
      expect(i.position.x, icon).toBeGreaterThan(partBounds(control).max.x);
      expect(i.position.y, icon).toBeCloseTo(control.position.y, 1);
    }
    // the cover-open lever light grey, with its triangle on top
    expect(part("printer-lever").material).toBe("leverGrey");
    expect(part("printer-lever-open").material).toBe("leverGrey");
    const mark = partBounds(part("printer-lever-mark"));
    const lever = partBounds(part("printer-lever"));
    expect(part("printer-lever-mark").material).toBe("leverMark");
    expect(mark.min.x).toBeGreaterThan(lever.min.x);
    expect(mark.max.x).toBeLessThan(lever.max.x);
    expect(mark.min.y).toBeGreaterThan(lever.min.y);
    expect(mark.max.y).toBeLessThan(lever.max.y);
    expect(mark.max.z).toBeGreaterThan(lever.max.z - 0.1);
  });

  it("holds a 58 mm paper roll right-aligned in the 80 mm compartment, behind the paper width guide", () => {
    const housing = housingBounds();
    // the 80 mm compartment ends 27.5 mm inside the housing's side away from the box
    const rightWall = housing.max.x - 2.75;
    const roll = part("printer-paper-roll");
    if (roll.kind !== "cylinder") throw new Error("the paper roll is not a cylinder");
    expect(roll.axis).toBe("x");
    expect(roll.material).toBe("paper");
    const rollBounds = partBounds(roll);
    expect(rollBounds.max.x).toBeCloseTo(rightWall, 1);
    expect(rollBounds.max.x - rollBounds.min.x).toBeCloseTo(5.7, 5);
    // a full 80 m roll: 80 mm across
    expect(roll.radius).toBeCloseTo(4, 5);
    // the guide leaves 58 mm of the compartment for the paper
    const guide = partBounds(part("printer-paper-guide"));
    expect(rightWall - guide.max.x).toBeCloseTo(5.8, 5);
    expect(guide.max.x).toBeLessThanOrEqual(rollBounds.min.x);
    // the roll lies in the housing, at the compartment's low end (the printer stands on its rear)
    expect(rollBounds.min.y).toBeGreaterThan(housing.min.y);
    expect(rollBounds.max.z).toBeLessThan(housing.max.z);
    expect(part("printer-paper-core").kind).toBe("cylinder");
  });

  it("rests the paper roll on the compartment's low end, with no gap below it", () => {
    const roll = part("printer-paper-roll");
    if (roll.kind !== "cylinder") throw new Error("the paper roll is not a cylinder");
    const centre = roll.position;
    // the housing strip (open printer) the roll lies in
    const strip = BOX_PARTS.filter((p) => /^printer-body-\d+$/.test(p.name))
      .map((p) => profile(p.name))
      .find((p) => Math.abs(p.position.x - centre.x) <= p.thickness / 2);
    if (!strip) throw new Error("no housing strip around the roll");
    // nearest distance from the roll's centre to the housing faces straight below it
    const below = strip.outline
      .map((a, i) => [a, strip.outline[(i + 1) % strip.outline.length]])
      .filter(
        ([a, b]) => (a.y + b.y) / 2 < centre.y && Math.min(a.z, b.z) <= centre.z && Math.max(a.z, b.z) >= centre.z,
      );
    const distance = Math.min(
      ...below.map(([a, b]) => {
        const len2 = (b.z - a.z) ** 2 + (b.y - a.y) ** 2;
        const t = Math.max(0, Math.min(1, ((centre.z - a.z) * (b.z - a.z) + (centre.y - a.y) * (b.y - a.y)) / len2));
        return Math.hypot(centre.z - (a.z + t * (b.z - a.z)), centre.y - (a.y + t * (b.y - a.y)));
      }),
    );
    expect(distance).toBeCloseTo(roll.radius, 1);
  });

  it("draws the paper width guide in its real shape: a hook on top, its large curve around the roll", () => {
    const guide = profile("printer-paper-guide");
    expect(guide.outline.length).toBeGreaterThanOrEqual(20);
    // a sturdy moulded part, 6 mm thick, not a thin sheet
    expect(guide.thickness).toBeCloseTo(0.6, 5);
    const bounds = partBounds(guide);
    const roll = partBounds(part("printer-paper-roll"));
    for (const axis of ["y", "z"] as const) {
      expect(roll.min[axis]).toBeGreaterThan(bounds.min[axis] - 0.3);
      expect(roll.max[axis]).toBeLessThan(bounds.max[axis] + 0.3);
    }
    // set in mirrored: its long straight edge on the compartment's open side, the curve facing inwards
    const edges = guide.outline.map((a, i) => [a, guide.outline[(i + 1) % guide.outline.length]]);
    const [longA, longB] = edges.reduce((best, edge) =>
      Math.hypot(edge[1].y - edge[0].y, edge[1].z - edge[0].z) >
      Math.hypot(best[1].y - best[0].y, best[1].z - best[0].z)
        ? edge
        : best,
    );
    expect((longA.z + longB.z) / 2).toBeGreaterThan(bounds.max.z - 1);
    // the narrow pointed hook is its highest part: it stands up and latches at the compartment's upper end
    const sorted = [...guide.outline].sort((a, b) => b.y - a.y);
    const hook = sorted.slice(0, 4);
    const hookWidth = Math.max(...hook.map((p) => p.z)) - Math.min(...hook.map((p) => p.z));
    expect(hookWidth).toBeLessThan(1.5);
    expect(bounds.max.z - bounds.min.z).toBeGreaterThan(6);
    expect(sorted[0].y - roll.max.y).toBeGreaterThan(2);
    expect(bounds.max.y).toBeLessThan(housingBounds().max.y);
  });

  it("moves lever, LEDs and feed button with the opened cover", () => {
    const cover = bounds(/^printer-cover-\d+$|^printer-lever-open$/);
    for (const name of COVER_CONTROLS.map((n) => `${n}-open`)) {
      const control = partBounds(part(name));
      expect(control.min.z, name).toBeGreaterThan(cover.min.z - 1);
      expect(control.max.z, name).toBeLessThan(cover.max.z + 1);
      expect(control.max.y, name).toBeLessThan(cover.max.y + 1);
    }
    expect(partBounds(part("printer-lever-open")).max.z).toBeGreaterThan(housingBounds().max.z + 5);
  });
});

describe("cash drawer open and closed", () => {
  const sliding = (): BoxPart[] => BOX_PARTS.filter((p) => p.slidesWithDrawer);
  const LOCK = ["drawer-lock", "drawer-lock-core", "drawer-lock-keyway"];
  /** The drawer's front as seen while it is shut: the face with its slot and label, and the lock. */
  const FRONT = ["drawer-face", "drawer-slot", "drawer-label", ...LOCK];

  it("slides the inner front with slot, lock and label, and the till tray behind it", () => {
    const names = sliding().map((p) => p.name);
    for (const name of ["drawer-face", "drawer-slot", ...LOCK, "drawer-label", "drawer-tray-bottom"]) {
      expect(names, name).toContain(name);
    }
    // housing, frame and metal bottom stay in the box
    for (const name of ["drawer", "drawer-front", "drawer-bottom"]) expect(names, name).not.toContain(name);
  });

  it("opens by anywhere on its front (not only the lock) or the frame round it, and closes again by any part of the opened drawer", () => {
    for (const p of sliding()) {
      expect(p.toggles?.device, p.name).toBe("drawer");
      expect(p.toggles?.whenOpen ?? false, p.name).toBe(!FRONT.includes(p.name));
    }
    // the fixed frame round the front opens and closes it as well: it looks like part of the front
    const fixed = BOX_PARTS.filter((p) => p.toggles?.device === "drawer" && !p.slidesWithDrawer);
    expect(fixed.map((p) => p.name)).toEqual(["drawer-front"]);
    expect(fixed[0].toggles?.whenOpen ?? false).toBe(false);
  });

  it("keeps the till tray inside the drawer housing while closed, and pulls it 27 cm out when open", () => {
    expect(DRAWER_TRAVEL).toBe(27);
    const housing = partBounds(part("drawer"));
    const front = partBounds(part("drawer-front"));
    const tray = modelBounds(BOX_PARTS.filter((p) => p.name.startsWith("drawer-tray-")));
    expect(tray.min.x).toBeGreaterThan(housing.min.x);
    expect(tray.max.x).toBeLessThan(housing.max.x);
    expect(tray.min.y).toBeGreaterThanOrEqual(housing.min.y);
    expect(tray.max.y).toBeLessThanOrEqual(housing.max.y);
    expect(tray.min.z).toBeGreaterThan(housing.min.z);
    expect(tray.max.z).toBeLessThanOrEqual(front.max.z + 0.01);
    // opened, its back end still stays inside the housing
    expect(tray.min.z + DRAWER_TRAVEL).toBeLessThan(front.min.z);
  });

  it("divides the till tray into 4 note compartments at the back and 8 coin compartments in 2 rows of 4 at the front", () => {
    const noteWalls = BOX_PARTS.filter((p) => /^drawer-tray-note-divider-\d+$/.test(p.name));
    const coinWalls = BOX_PARTS.filter((p) => /^drawer-tray-coin-divider-\d+$/.test(p.name));
    expect(noteWalls).toHaveLength(3);
    expect(coinWalls).toHaveLength(3);
    const cross = partBounds(part("drawer-tray-cross"));
    for (const wall of noteWalls) expect(partBounds(wall).max.z).toBeLessThanOrEqual(cross.min.z + 0.01);
    for (const wall of coinWalls) expect(partBounds(wall).min.z).toBeGreaterThanOrEqual(cross.max.z - 0.01);
    // the coin insert lies in the drawer: its walls do not reach down to the tray bottom
    const floor = partBounds(part("drawer-tray-bottom")).max.y;
    for (const wall of [...coinWalls, part("drawer-tray-coin-row"), part("drawer-tray-cross")]) {
      expect(partBounds(wall).min.y, wall.name).toBeGreaterThan(floor + 1);
    }
    // the wall between the two coin rows lies in the middle of the coin section
    const row = partBounds(part("drawer-tray-coin-row"));
    const coinFront = partBounds(part("drawer-face")).min.z;
    expect((row.min.z + row.max.z) / 2).toBeCloseTo((cross.max.z + coinFront) / 2, 0);
  });

  it("makes the coin insert 35.5 x 13 cm as measured, filling the tray from side wall to side wall", () => {
    const cups = modelBounds(BOX_PARTS.filter((p) => /^drawer-tray-coin-cup-\d+$/.test(p.name)));
    const cross = partBounds(part("drawer-tray-cross"));
    const coinFront = partBounds(part("drawer-face")).min.z;
    const left = partBounds(part("drawer-tray-side-left"));
    const right = partBounds(part("drawer-tray-side-right"));
    // across: between the tray's side walls, 35.5 cm (its cups with the thin walls between them)
    expect(right.min.x - left.max.x).toBeCloseTo(35.5, 5);
    expect(cups.max.x - cups.min.x).toBeGreaterThan(35.5 - 0.5);
    expect(cups.max.x - cups.min.x).toBeLessThanOrEqual(35.5 + 1e-9);
    // from front to back: 13 cm from the inner front to the back of the cross wall
    expect(coinFront - cross.min.z).toBeCloseTo(13, 5);
  });

  it("shapes the 8 coin compartments as cups of the insert: straight down at the back, a quarter circle up to the front", () => {
    const cups = BOX_PARTS.filter((p) => /^drawer-tray-coin-cup-\d+$/.test(p.name)).map((p) => profile(p.name));
    expect(cups).toHaveLength(8);
    const floor = partBounds(part("drawer-tray-bottom")).max.y;
    const trayTop = partBounds(part("drawer-tray-side-left")).max.y;
    for (const cup of cups) {
      const bounds = partBounds(cup);
      // the insert lies on the tray: clear of its bottom, its rim flush with the tray's top
      expect(bounds.min.y, cup.name).toBeGreaterThan(floor + 1);
      expect(bounds.max.y, cup.name).toBeCloseTo(trayTop, 5);
      const surface = cup.outline.filter((p) => p.y > bounds.min.y + 0.01);
      const atBack = surface.filter((p) => Math.abs(p.z - bounds.min.z) < 0.01);
      const atFront = surface.filter((p) => Math.abs(p.z - bounds.max.z) < 0.01);
      // at the back the cup goes straight down: its surface starts at the cup floor
      expect(Math.max(...atBack.map((p) => p.y)), cup.name).toBeLessThan(trayTop - 3);
      // at the front it has risen back up to the rim
      expect(Math.max(...atFront.map((p) => p.y)), cup.name).toBeCloseTo(trayTop, 5);
      // the rise is a quarter circle: every point of it is the same distance from its centre
      const deepest = Math.min(...surface.map((p) => p.y));
      const radius = trayTop - deepest;
      const centre = { z: bounds.max.z - radius, y: trayTop };
      for (const p of surface.filter((q) => q.z > centre.z + 0.01)) {
        expect(Math.hypot(p.z - centre.z, p.y - centre.y), cup.name).toBeCloseTo(radius, 5);
      }
    }
    // the coin insert's walls are flush with the tray's top as well
    for (const name of ["drawer-tray-cross", "drawer-tray-coin-row", "drawer-tray-coin-divider-1"]) {
      expect(partBounds(part(name)).max.y, name).toBeCloseTo(trayTop, 5);
    }
  });

  it("keeps the dividers between the note compartments lower than the tray walls", () => {
    const trayTop = partBounds(part("drawer-tray-side-left")).max.y;
    for (const wall of BOX_PARTS.filter((p) => /^drawer-tray-note-divider-\d+$/.test(p.name))) {
      expect(partBounds(wall).max.y, wall.name).toBeLessThan(trayTop - 1.5);
    }
  });

  it("builds each clip like the real one: metal bracket with spring, wide upper arm, narrower lower arm, bent tip", () => {
    for (let i = 1; i <= 4; i++) {
      for (const name of [`drawer-tray-clip-cheek-left-${i}`, `drawer-tray-clip-cheek-right-${i}`]) {
        expect(part(name).material, name).toBe("metal");
      }
      expect(part(`drawer-tray-clip-spring-${i}`).kind).toBe("cylinder");
      const upper = cuboid(`drawer-tray-clip-arm-${i}`);
      const lower = cuboid(`drawer-tray-clip-arm-lower-${i}`);
      const tip = cuboid(`drawer-tray-clip-tip-${i}`);
      expect(lower.size.w).toBeLessThan(upper.size.w);
      expect(lower.tilt).toBeCloseTo(upper.tilt ?? 0);
      expect(tip.tilt ?? 0).toBeGreaterThan(upper.tilt ?? 0);
      expect(tip.position.y).toBeLessThan(lower.position.y);
      expect(part(`drawer-tray-clip-patch-${i}`)).toBeDefined();
    }
  });

  it("holds the notes down with a spring clip in each note compartment, hinged on a rail at the back", () => {
    const rail = partBounds(part("drawer-tray-clip-rail"));
    const back = partBounds(part("drawer-tray-back"));
    const cross = partBounds(part("drawer-tray-cross"));
    expect(rail.min.z).toBeGreaterThanOrEqual(back.min.z - 0.01);
    expect(rail.max.y).toBeCloseTo(back.max.y, 0);
    const noteWalls = BOX_PARTS.filter((p) => /^drawer-tray-note-divider-\d+$/.test(p.name)).map((p) => partBounds(p));
    const tray = modelBounds(BOX_PARTS.filter((p) => /^drawer-tray-side-/.test(p.name)));
    const edges = [tray.min.x, ...noteWalls.map((w) => (w.min.x + w.max.x) / 2), tray.max.x];
    for (let i = 0; i < 4; i++) {
      const arm = cuboid(`drawer-tray-clip-arm-${i + 1}`);
      const bounds = modelBounds(
        BOX_PARTS.filter((p) => p.name.startsWith("drawer-tray-clip-") && p.name.endsWith(`-${i + 1}`)),
      );
      // inside its own compartment, over the notes, pressing down towards the front
      expect(bounds.min.x).toBeGreaterThan(edges[i]);
      expect(bounds.max.x).toBeLessThan(edges[i + 1]);
      expect(bounds.min.z).toBeGreaterThan(back.max.z - 0.01);
      expect(bounds.min.y).toBeGreaterThan(partBounds(part("drawer-tray-bottom")).max.y);
      expect(bounds.max.z).toBeLessThan(cross.min.z);
      expect(arm.tilt ?? 0).toBeGreaterThan(0);
      expect(part(`drawer-tray-clip-head-${i + 1}`).material).toBe("metal");
    }
  });
});

describe("lid open and closed", () => {
  const inside = (): { min: { x: number; z: number }; max: { x: number; z: number }; floor: number } => {
    const left = partBounds(part("side-left"));
    const right = partBounds(part("side-right"));
    const back = partBounds(part("back-wall"));
    const front = innerFront();
    return {
      min: { x: left.max.x, z: back.max.z },
      max: { x: right.min.x, z: front.min.z },
      // there is no floor board: the drawer is the bottom
      floor: partBounds(part("drawer")).max.y,
    };
  };

  it("swings the lid open about its hinges at the outer back top edge, a little past upright like the photo", () => {
    const lid = part("lid");
    expect(lid.swingsWithLid).toBe(true);
    expect(lid.toggles?.device).toBe("lid");
    expect(LID_HINGE.z).toBeCloseTo(partBounds(part("back-wall")).min.z, 5);
    expect(LID_HINGE.y).toBeCloseTo(partBounds(lid).min.y, 5);
    expect((LID_OPEN_ANGLE * 180) / Math.PI).toBeGreaterThan(90);
    expect((LID_OPEN_ANGLE * 180) / Math.PI).toBeLessThan(100);
  });

  it("hangs the drawer's key and three NFC tags (red, blue, green) on a hook in the middle of the back wall, in front of the sleeve", () => {
    const back = partBounds(part("back-wall"));
    const lid = partBounds(part("lid"));
    const hinge = partBounds(part("lid-hinge-wall-1"));
    const shelf = shelfBounds();
    const sleeve = part("cable-sleeve");
    const hook = part("key-hook");
    const ring = part("key-ring");
    if (sleeve.kind !== "tube" || hook.kind !== "tube" || ring.kind !== "tube")
      throw new Error("wire and sleeve are tubes");
    // the hook: screwed into the back wall's inside, in the middle, under the hinges, over the sleeve
    expect(hook.points[0].z).toBeCloseTo(back.max.z, 5);
    expect(Math.abs(hook.points[0].x)).toBeLessThan(2);
    const h = partBounds(hook);
    expect(h.max.y).toBeLessThan(hinge.min.y);
    const sleeveTop = Math.max(...sleeve.points.filter((p) => p.z < back.max.z + 2).map((p) => p.y)) + sleeve.radius;
    expect(h.min.y).toBeGreaterThan(sleeveTop);
    // (a little under them, not right at them)
    // (screwed in 2 cm under the wall's top edge, the loop 1.5 cm across)
    expect(back.max.y - hook.points[0].y).toBeCloseTo(2, 5);
    expect(h.max.y - h.min.y).toBeCloseTo(1.5, 2);
    // a screw hook as in the drawing: a straight shank out of the wall, a bend down into the bottom of a round
    // loop about the shank's line - forwards, up and back over the top, open at the top towards the wall
    expect(hook.points[1].y).toBeCloseTo(hook.points[0].y, 5);
    expect(hook.points[1].z - hook.points[0].z).toBeGreaterThan(0.2);
    const round = 1.5 / 2 - hook.radius;
    const lowest = hook.points.reduce((a, b) => (b.y < a.y ? b : a));
    const middle = { y: hook.points[0].y, z: lowest.z };
    const far = (p: { y: number; z: number }): number => Math.hypot(p.y - middle.y, p.z - middle.z);
    const first = hook.points.findIndex((_, i) => hook.points.slice(i).every((p) => Math.abs(far(p) - round) < 0.005));
    const loop = hook.points.slice(first);
    expect(loop.length).toBeGreaterThan(12);
    expect(lowest.y).toBeCloseTo(middle.y - round, 2);
    expect(Math.max(...loop.map((p) => p.y))).toBeCloseTo(middle.y + round, 2);
    expect(Math.max(...loop.map((p) => p.z))).toBeCloseTo(middle.z + round, 2);
    // (the bend: from the shank down to the loop, on the wall's side of it, no kink)
    const bend = hook.points.slice(1, hook.points.indexOf(loop[0]) + 1);
    expect(bend.length).toBeGreaterThan(5);
    for (const p of bend) {
      expect(p.y).toBeLessThanOrEqual(middle.y + 1e-9);
      expect(p.z).toBeLessThan(middle.z);
    }
    for (let i = 2; i < hook.points.length; i++) {
      const [a, b, c] = [hook.points[i - 2], hook.points[i - 1], hook.points[i]];
      const turn = Math.abs(Math.atan2(c.y - b.y, c.z - b.z) - Math.atan2(b.y - a.y, b.z - a.z));
      expect(Math.min(turn, 2 * Math.PI - turn), `bend at point ${i - 1}`).toBeLessThan(0.5);
    }
    const tip = hook.points[hook.points.length - 1];
    expect(tip.z).toBeLessThan(middle.z);
    expect(tip.y).toBeGreaterThan(middle.y + 2 * hook.radius);
    expect(h.min.z).toBeGreaterThanOrEqual(back.max.z - hook.radius - 1e-9);
    expect(Math.min(...loop.map((p) => p.z)) - hook.radius).toBeGreaterThan(back.max.z);
    expect(h.max.z - back.max.z).toBeLessThan(2.2);
    // the ring hangs in it: its top on the wire of the loop's bottom
    const r = partBounds(ring);
    expect(r.max.y).toBeGreaterThan(lowest.y);
    expect(r.max.y).toBeLessThan(lowest.y + hook.radius + 2 * ring.radius + 0.01);
    expect(r.min.z).toBeGreaterThan(back.max.z);
    expect((r.min.z + r.max.z) / 2).toBeCloseTo(lowest.z, 1);
    // the tags and the key hang from the ring, against the wall, above the shelf, under the closed lid
    const colors = ["red", "blue", "green"] as const;
    const tags = colors.map((c) => part(`key-tag-${c}`));
    tags.forEach((t, i) => expect(t.material).toBe(`tag${colors[i][0].toUpperCase()}${colors[i].slice(1)}`));
    const key = BOX_PARTS.filter((p) => p.name.startsWith("drawer-key-"));
    expect(key.length).toBeGreaterThanOrEqual(2);
    for (const p of key) expect(p.material, p.name).toBe("metal");
    for (const p of [...tags, ...key]) {
      const b = partBounds(p);
      expect(b.min.z, p.name).toBeGreaterThan(back.max.z);
      expect(b.min.y, p.name).toBeGreaterThan(shelf.max.y);
      // below where the ring rests on the hook
      expect(b.max.y, p.name).toBeLessThan(r.max.y);
      expect(b.max.y, p.name).toBeLessThan(lid.min.y);
    }
    // each hanging from the ring through a hole near its top: reaching up past the ring's bottom
    for (const p of [...tags, part("drawer-key-head")]) expect(partBounds(p).max.y, p.name).toBeGreaterThan(r.min.y);
    // the key in detail: a flat head with the hole the ring runs through, a blade below it with
    // its cuts along one edge, as thin as a key
    const head = part("drawer-key-head");
    const blade = part("drawer-key-blade");
    if (head.kind !== "section" || blade.kind !== "section") throw new Error("the key is flat outlines");
    expect(head.holes ?? []).toHaveLength(1);
    const hole = (head.holes ?? [])[0];
    const holeTop = Math.max(...hole.map((p) => p.y)) + head.position.y;
    expect(holeTop).toBeGreaterThan(r.min.y);
    expect(partBounds(blade).max.y).toBeCloseTo(partBounds(head).min.y, 5);
    expect(blade.thickness).toBeLessThan(0.3);
    // the cuts: the blade's outline goes in and out along its edge several times
    const right = blade.outline.filter((p) => p.x > 0);
    let turns = 0;
    for (let i = 2; i < right.length; i++) {
      const a = right[i - 1].x - right[i - 2].x;
      const b = right[i].x - right[i - 1].x;
      if (a * b < 0) turns++;
    }
    expect(turns).toBeGreaterThanOrEqual(4);
    // teardrops: round and wide at the bottom, narrow at the top where the ring goes through
    for (const t of tags) {
      if (t.kind !== "section") throw new Error("a tag is a flat outline");
      const b = partBounds(t);
      const width = (y: number): number => {
        const xs = t.outline.filter((p) => Math.abs(p.y + t.position.y - y) < 0.3).map((p) => p.x);
        return Math.max(...xs) - Math.min(...xs);
      };
      expect(width(b.min.y + 1.2)).toBeGreaterThan(width(b.max.y - 0.3) + 1);
      expect(t.thickness).toBeLessThan(0.8);
    }
    // one behind the other, not through each other; the hindmost right against the wood
    const zs = tags.map((t) => partBounds(t)).sort((a, b) => a.min.z - b.min.z);
    expect(zs[0].min.z - back.max.z).toBeLessThan(0.05);
    for (let i = 1; i < zs.length; i++) expect(zs[i].min.z).toBeGreaterThanOrEqual(zs[i - 1].max.z - 1e-9);
    // the sleeve never runs through a tag, whether the printer hangs on the box or is stowed
    for (const name of ["cable-sleeve", "stowed-cable-sleeve"]) {
      const way = part(name);
      if (way.kind !== "tube") throw new Error("the sleeve is a tube");
      const along = way.points.slice(1).flatMap((q, i) => {
        const p = way.points[i];
        return Array.from({ length: 20 }, (_, k) => ({
          x: p.x + ((q.x - p.x) * k) / 20,
          y: p.y + ((q.y - p.y) * k) / 20,
          z: p.z + ((q.z - p.z) * k) / 20,
        }));
      });
      for (const t of tags) {
        if (t.kind !== "section") continue;
        const shape = t.outline.map((p) => ({ x: p.x + t.position.x, y: p.y + t.position.y }));
        for (const p of along.filter((q) => Math.abs(q.z - t.position.z) < t.thickness / 2 + way.radius)) {
          let inside = false;
          let near = Infinity;
          shape.forEach((a, i) => {
            const b = shape[(i + 1) % shape.length];
            if (a.y > p.y !== b.y > p.y && p.x < a.x + ((p.y - a.y) * (b.x - a.x)) / (b.y - a.y)) inside = !inside;
            const len = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
            const s = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len));
            near = Math.min(near, Math.hypot(p.x - a.x - s * (b.x - a.x), p.y - a.y - s * (b.y - a.y)));
          });
          // how far in front of or behind the tag, and so how far from it at all
          const dz = Math.max(0, Math.abs(p.z - t.position.z) - t.thickness / 2);
          const apart = inside ? dz : Math.hypot(near, dz);
          expect(apart, `${name} / ${t.name} at ${JSON.stringify(p)}`).toBeGreaterThan(way.radius);
        }
      }
    }
  });

  it("puts the laminated Box ID card under the lid, in its right front corner like the photo", () => {
    const lid = partBounds(part("lid"));
    const card = cuboid("box-id-sign");
    expect(card.material).toBe("boxIdSign");
    expect(part("box-id-sign").swingsWithLid).toBe(true);
    expect(card.size.w / card.size.d).toBeCloseTo(636 / 445, 2);
    expect(card.size.w).toBeGreaterThan(10);
    expect(card.size.w).toBeLessThan(12);
    const sign = partBounds(card);
    // right and front of the closed lid = right and top of the opened lid in the photo, about 2.5 cm in
    expect(lid.max.x - sign.max.x).toBeGreaterThan(2);
    expect(lid.max.x - sign.max.x).toBeLessThan(4);
    expect(lid.max.z - sign.max.z).toBeGreaterThan(2);
    expect(lid.max.z - sign.max.z).toBeLessThan(4);
    // the clear laminate: a narrow margin all round, flat against the lid's underside, the card on it
    const laminate = partBounds(part("box-id-laminate"));
    expect(part("box-id-laminate").swingsWithLid).toBe(true);
    expect(laminate.max.y).toBeCloseTo(lid.min.y, 5);
    expect(sign.max.y).toBeCloseTo(laminate.min.y, 5);
    for (const margin of [
      sign.min.x - laminate.min.x,
      laminate.max.x - sign.max.x,
      sign.min.z - laminate.min.z,
      laminate.max.z - sign.max.z,
    ]) {
      expect(margin).toBeGreaterThan(0.2);
      expect(margin).toBeLessThan(1);
    }
    // no drawing pins drawn
    expect(BOX_PARTS.filter((p) => p.name.startsWith("box-id-pin-"))).toHaveLength(0);
  });

  // (checks every one of the chain's 21 links against every part: slow while the other test files run too)
  it(
    "holds the opened lid with a taut chain from its underside to the inner front board, seen while the lid is open",
    { timeout: 20000 },
    () => {
      const lid = partBounds(part("lid"));
      const front = innerFront();
      // screwed on under the lid, about in the middle across, about 12 cm in from the hinge
      const top = part("lid-chain-screw-top");
      if (top.kind !== "cylinder") throw new Error("the top screw is not a cylinder");
      expect(top.swingsWithLid).toBe(true);
      expect(top.axis).toBe("y");
      // its head clamps the bent end link: the link's wire between it and the lid
      const wire = (part("lid-chain-link-1") as { radius: number }).radius;
      expect(partBounds(top).max.y).toBeCloseTo(lid.min.y - 2 * wire, 5);
      expect(Math.abs(top.position.x)).toBeLessThan(2);
      expect(top.position.z - LID_HINGE.z).toBeGreaterThan(10);
      expect(top.position.z - LID_HINGE.z).toBeLessThan(14);
      // and on the back face of the board towards the monitor, below its top, straight below across
      const bottom = part("lid-chain-screw-bottom");
      if (bottom.kind !== "cylinder") throw new Error("the bottom screw is not a cylinder");
      expect(bottom.axis).toBe("z");
      expect(bottom.swingsWithLid).toBeUndefined();
      expect(partBounds(bottom).max.z).toBeCloseTo(front.min.z - 2 * wire, 5);
      expect(bottom.position.x).toBeCloseTo(top.position.x, 5);
      // 2 cm below the board's top edge
      expect(front.max.y - bottom.position.y).toBeCloseTo(2, 5);
      // the loose links hang between the standing halves of the bent end links: from the top one's tip
      // (turned about the hinge like the lid's group, the lid open) to the bottom one's tip
      const a = LID_OPEN_ANGLE;
      const tip = (name: string, outward: (p: { x: number; y: number; z: number }) => number) => {
        const end = part(name);
        if (end.kind !== "tube") throw new Error(`${name} is a tube`);
        return end.points.reduce((best, p) => (outward(p) > outward(best) ? p : best));
      };
      const topTip = tip("lid-chain-end-top", (p) => -p.y);
      const dz = topTip.z - LID_HINGE.z;
      const dy = topTip.y - LID_HINGE.y;
      const from = {
        x: topTip.x,
        y: LID_HINGE.y + dy * Math.cos(a) + dz * Math.sin(a),
        z: LID_HINGE.z - dy * Math.sin(a) + dz * Math.cos(a),
      };
      const to = tip("lid-chain-end-bottom", (p) => -p.z);
      const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
      // links of wire, metal, shown while the lid is open, in a straight (taut) line between the end links
      const links = BOX_PARTS.filter((p) => p.name.startsWith("lid-chain-link-"));
      // (measured: 23 links with the two bent end links, each 1.5 cm long and 0.7 cm wide outside)
      expect(links.length).toBe(21);
      const centres = links.map((link) => {
        if (link.kind !== "tube") throw new Error(`${link.name} is not a tube`);
        expect(link.material, link.name).toBe("metal");
        expect(link.lid, link.name).toBe("open");
        const n = link.points.length;
        return link.points.reduce((c, p) => ({ x: c.x + p.x / n, y: c.y + p.y / n, z: c.z + p.z / n }), {
          x: 0,
          y: 0,
          z: 0,
        });
      });
      const along = (p: { x: number; y: number; z: number }): number =>
        ((p.x - from.x) * (to.x - from.x) + (p.y - from.y) * (to.y - from.y) + (p.z - from.z) * (to.z - from.z)) /
        length;
      for (const c of centres) {
        const s = along(c);
        const off = Math.hypot(
          c.x - (from.x + ((to.x - from.x) * s) / length),
          c.y - (from.y + ((to.y - from.y) * s) / length),
          c.z - (from.z + ((to.z - from.z) * s) / length),
        );
        // (the tip is a wire's eye beyond where the links hang, off to the side by up to that much)
        expect(off).toBeLessThan(0.3);
      }
      const first = links[0];
      const last = links[links.length - 1];
      if (first.kind !== "tube" || last.kind !== "tube") throw new Error("links are tubes");
      expect(Math.min(...first.points.map(along))).toBeLessThan(0.3);
      expect(Math.max(...last.points.map(along))).toBeGreaterThan(length - 0.3);
      // each link turned a quarter turn against the one before
      const spread = (link: (typeof links)[number]): number => {
        if (link.kind !== "tube") return 0;
        return Math.max(...link.points.map((p) => p.x)) - Math.min(...link.points.map((p) => p.x));
      };
      for (let i = 1; i < links.length; i++) {
        expect(Math.abs(spread(links[i]) - spread(links[i - 1])), links[i].name).toBeGreaterThan(0.2);
      }
      // nothing in its way inside the box
      const others = BOX_PARTS.filter(
        (p) =>
          !p.swingsWithLid &&
          p.kind !== "tube" &&
          p.display !== "lid" &&
          p.printer !== "open" &&
          !p.name.startsWith("lid-chain-"),
      );
      for (const link of links) {
        if (link.kind !== "tube") continue;
        for (const p of link.points) {
          for (const other of others) {
            const b = partBounds(other);
            const inside =
              p.x > b.min.x + 0.02 &&
              p.x < b.max.x - 0.02 &&
              p.y > b.min.y + 0.02 &&
              p.y < b.max.y - 0.02 &&
              p.z > b.min.z + 0.02 &&
              p.z < b.max.z - 0.02;
            expect(inside, `${link.name} / ${other.name}`).toBe(false);
          }
        }
      }
    },
  );

  it("bends the end links just so far that the taut chain runs on straight out of them, without a kink", () => {
    const a = LID_OPEN_ANGLE;
    const turn = (p: { x: number; y: number; z: number }) => {
      const dy = p.y - LID_HINGE.y;
      const dz = p.z - LID_HINGE.z;
      return {
        x: p.x,
        y: LID_HINGE.y + dy * Math.cos(a) + dz * Math.sin(a),
        z: LID_HINGE.z - dy * Math.sin(a) + dz * Math.cos(a),
      };
    };
    const links = BOX_PARTS.filter((p) => /^lid-chain-link-\d+$/.test(p.name));
    const centre = (p: BoxPart) => {
      if (p.kind !== "tube") throw new Error("a link is a tube");
      const loop = p.points.slice(0, -1);
      return loop.reduce(
        (s, q) => ({ x: s.x + q.x / loop.length, y: s.y + q.y / loop.length, z: s.z + q.z / loop.length }),
        {
          x: 0,
          y: 0,
          z: 0,
        },
      );
    };
    const first = centre(links[0]);
    const last = centre(links[links.length - 1]);
    const d = { x: last.x - first.x, y: last.y - first.y, z: last.z - first.z };
    const len = Math.hypot(d.x, d.y, d.z);
    // how far a point lies off the line of the taut loose links
    const off = (p: { x: number; y: number; z: number }): number => {
      const s = ((p.x - first.x) * d.x + (p.y - first.y) * d.y + (p.z - first.z) * d.z) / len;
      return Math.hypot(
        p.x - first.x - (d.x * s) / len,
        p.y - first.y - (d.y * s) / len,
        p.z - first.z - (d.z * s) / len,
      );
    };
    // the standing half of each end link lies on that line: its points no further off than the link is wide
    for (const [name, open] of [
      ["lid-chain-end-top", true],
      ["lid-chain-end-bottom", false],
    ] as const) {
      const end = part(name);
      if (end.kind !== "tube") throw new Error("a tube");
      const screw = part(name.replace("end", "screw"));
      const far = end.points
        .map((p) => (open ? turn(p) : p))
        .filter(
          (p) =>
            Math.hypot(
              p.x - (open ? turn(screw.position) : screw.position).x,
              p.y - (open ? turn(screw.position) : screw.position).y,
              p.z - (open ? turn(screw.position) : screw.position).z,
            ) > 0.6,
        );
      expect(far.length, name).toBeGreaterThan(3);
      for (const p of far) expect(off(p), name).toBeLessThan(0.36);
    }
  });

  it("screws each end of the chain on through its last link, bent in the middle", () => {
    for (const [name, screwName, axis, sign] of [
      ["lid-chain-end-top", "lid-chain-screw-top", "y", -1],
      ["lid-chain-end-bottom", "lid-chain-screw-bottom", "z", -1],
    ] as const) {
      const end = part(name);
      const screw = part(screwName);
      if (end.kind !== "tube" || screw.kind !== "cylinder") throw new Error("a tube and a round head");
      expect(end.material).toBe("metal");
      expect(end.lid).toBe("open");
      expect(end.swingsWithLid).toBe(screw.swingsWithLid);
      // the surface it is screwed onto: where the head's wire meets it
      const surface = screw.position[axis] - sign * (2 * end.radius + screw.length / 2);
      const out = (p: { x: number; y: number; z: number }): number => sign * (p[axis] - surface);
      // one half lies flat on the surface, the other rises off it (as steeply as the taut chain runs)
      const flat = end.points.filter((p) => Math.abs(out(p) - end.radius) < 1e-6);
      const standing = end.points.filter((p) => out(p) > end.radius + 0.1);
      expect(flat.length).toBeGreaterThan(5);
      expect(standing.length).toBeGreaterThan(5);
      expect(Math.max(...end.points.map(out))).toBeGreaterThan(0.4);
      // the screw goes through the flat half's eye: the head's middle inside the loop, its rim over the wire
      const plane = (["x", "y", "z"] as const).filter((a) => a !== axis);
      const nearest = Math.min(...flat.map((p) => Math.hypot(...plane.map((a) => p[a] - screw.position[a]))));
      expect(nearest).toBeGreaterThan(0.1);
      expect(nearest).toBeLessThan(screw.radius);
    }
  });

  it("lets the chain hang slack while the lid opens and pulls it taut at the end, link by link like the model", () => {
    const top = part("lid-chain-screw-top");
    const bottom = part("lid-chain-screw-bottom").position;
    const shelf = shelfBounds();
    const displayRight = modelBounds(BOX_PARTS.filter((p) => p.display === "inside")).max.x;
    const links = BOX_PARTS.filter((p) => p.name.startsWith("lid-chain-link-"));
    const topAt = (a: number) => {
      const dz = top.position.z - LID_HINGE.z;
      const dy = top.position.y - LID_HINGE.y;
      return {
        x: top.position.x,
        y: LID_HINGE.y + dy * Math.cos(a) + dz * Math.sin(a),
        z: LID_HINGE.z - dy * Math.sin(a) + dz * Math.cos(a),
      };
    };
    const dist = (p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }): number =>
      Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    // fully open: the poses are those of the model's links, which the view moves from there
    const open = lidChainPoses(LID_OPEN_ANGLE);
    expect(open).toHaveLength(links.length);
    links.forEach((link, i) => {
      expect(link.chainLink, link.name).toBe(i);
      if (link.kind !== "tube") throw new Error(`${link.name} is not a tube`);
      // the loop's last point closes it onto the first: leave it out of the middle
      const loop = link.points.slice(0, -1);
      const n = loop.length;
      const c = loop.reduce((s, p) => ({ x: s.x + p.x / n, y: s.y + p.y / n, z: s.z + p.z / n }), {
        x: 0,
        y: 0,
        z: 0,
      });
      expect(dist(c, open[i].center), link.name).toBeLessThan(0.02);
    });
    const span = (poses: ReturnType<typeof lidChainPoses>): number =>
      poses.slice(1).reduce((sum, p, i) => sum + dist(p.center, poses[i].center), 0);
    const taut = span(open);
    // with the lid only just open, the links still lie neatly, every one in its own place
    for (let degrees = 0; degrees <= 95; degrees += 0.5) {
      const poses = lidChainPoses((degrees * Math.PI) / 180);
      for (const p of poses) {
        const values = [p.center, p.along, p.across].flatMap((v) => [v.x, v.y, v.z]);
        expect(values.every(Number.isFinite), `${degrees}`).toBe(true);
      }
      for (let i = 1; i < poses.length; i++) {
        expect(dist(poses[i].center, poses[i - 1].center), `${degrees}`).toBeGreaterThan(0.5);
      }
    }
    for (const degrees of [20, 45, 70, 90]) {
      const a = (degrees * Math.PI) / 180;
      const poses = lidChainPoses(a);
      expect(poses).toHaveLength(links.length);
      const from = topAt(a);
      // it hangs from the moving lid down to the board, every link in the chain's upright plane
      // (from the bent end links' eyes, under two links' length from the screws)
      expect(dist(poses[0].center, from), `${degrees}`).toBeLessThan(2.2);
      expect(dist(poses[poses.length - 1].center, bottom), `${degrees}`).toBeLessThan(2.2);
      for (const p of poses) {
        // in the upright plane of its screws, or bent aside on the shelf: not past its end, not into the display
        expect(p.center.x).toBeLessThan(shelf.max.x);
        expect(p.center.x).toBeGreaterThan(displayRight);
        expect(Math.hypot(p.along.x, p.along.y, p.along.z)).toBeCloseTo(1, 5);
        expect(Math.hypot(p.across.x, p.across.y, p.across.z)).toBeCloseTo(1, 5);
        expect(p.along.x * p.across.x + p.along.y * p.across.y + p.along.z * p.across.z).toBeCloseTo(0, 5);
        // a chain lying slack rests on the shelf, it does not sink into it
        expect(p.center.y, `${degrees}`).toBeGreaterThan(shelf.max.y);
      }
      // slack: the middle hangs below the straight line between the screws
      const mid = poses[Math.floor(poses.length / 2)].center;
      const t = (mid.z - from.z) / (bottom.z - from.z);
      expect(mid.y, `${degrees}`).toBeLessThan(from.y + (bottom.y - from.y) * t - 0.5);
      // the links keep their spacing: the chain neither stretches nor shrinks
      expect(span(poses), `${degrees}`).toBeGreaterThan(taut * 0.93);
      expect(span(poses), `${degrees}`).toBeLessThan(taut * 1.02);
    }
  });

  it("opens the lid without running into the wood of the box", () => {
    const lid = partBounds(part("lid"));
    const wood = BOX_PARTS.filter((p) => isWood(p) && !p.swingsWithLid).map((p) => ({
      name: p.name,
      b: partBounds(p),
    }));
    const steps = 20;
    const grid = 6;
    const tolerance = 0.01;
    for (let s = 1; s <= steps; s++) {
      // as in the view: the lid's group turns by minus the angle about the x axis through the hinge
      const a = (LID_OPEN_ANGLE * s) / steps;
      for (let i = 0; i <= grid; i++)
        for (let j = 0; j <= grid; j++)
          for (let k = 0; k <= grid; k++) {
            const x = lid.min.x + ((lid.max.x - lid.min.x) * i) / grid;
            const dy = lid.min.y - LID_HINGE.y + ((lid.max.y - lid.min.y) * j) / grid;
            const dz = lid.min.z - LID_HINGE.z + ((lid.max.z - lid.min.z) * k) / grid;
            const y = LID_HINGE.y + dy * Math.cos(a) + dz * Math.sin(a);
            const z = LID_HINGE.z - dy * Math.sin(a) + dz * Math.cos(a);
            for (const { name, b } of wood) {
              const inside =
                x > b.min.x + tolerance &&
                x < b.max.x - tolerance &&
                y > b.min.y + tolerance &&
                y < b.max.y - tolerance &&
                z > b.min.z + tolerance &&
                z < b.max.z - tolerance;
              expect(inside, `${name} at ${Math.round((a * 180) / Math.PI)} degrees`).toBe(false);
            }
          }
    }
  });

  it("draws the two hinges like the photo: leaves set flat between the wall's top and the lid, a jointed knuckle outside at the back, two screws in each leaf", () => {
    const back = partBounds(part("back-wall"));
    for (const n of [1, 2]) {
      const wallLeaf = partBounds(part(`lid-hinge-wall-${n}`));
      const lidLeaf = partBounds(part(`lid-hinge-lid-${n}`));
      expect(part(`lid-hinge-wall-${n}`).material).toBe("metal");
      expect(part(`lid-hinge-lid-${n}`).swingsWithLid).toBe(true);
      // the wall's leaf lies in the wall's top, the lid's leaf in the lid's underside, both from the back edge forwards
      for (const leaf of [wallLeaf, lidLeaf]) {
        expect(leaf.min.z).toBeCloseTo(LID_HINGE.z, 5);
        expect(leaf.max.z).toBeLessThan(back.max.z);
        expect(leaf.max.y - leaf.min.y).toBeLessThan(0.2);
      }
      expect(wallLeaf.max.y).toBeGreaterThan(LID_HINGE.y);
      expect(wallLeaf.max.y - LID_HINGE.y).toBeLessThan(0.05);
      expect(lidLeaf.min.y).toBeLessThan(LID_HINGE.y);
      expect(LID_HINGE.y - lidLeaf.min.y).toBeLessThan(0.05);
      // the knuckle: three short pieces along the hinge line, the middle one on the lid, sticking out at the back
      const knuckles = BOX_PARTS.filter((p) => p.name.startsWith(`lid-hinge-knuckle-${n}-`));
      expect(knuckles).toHaveLength(3);
      for (const k of knuckles) {
        if (k.kind !== "cylinder") throw new Error(`${k.name} is not a cylinder`);
        expect(k.axis, k.name).toBe("x");
        expect(k.position.y, k.name).toBeCloseTo(LID_HINGE.y, 5);
        expect(k.position.z, k.name).toBeCloseTo(LID_HINGE.z, 5);
        expect(partBounds(k).min.z, k.name).toBeLessThan(back.min.z);
      }
      expect(knuckles.filter((k) => k.swingsWithLid)).toHaveLength(1);
      const screws = BOX_PARTS.filter(
        (p) => /^lid-hinge-screw-\d+-\d+$/.test(p.name) && p.name.startsWith(`lid-hinge-screw-${n}-`),
      );
      expect(screws).toHaveLength(4);
      expect(screws.filter((s) => s.swingsWithLid)).toHaveLength(2);
    }
  });

  it("fastens the hinges and the chain with stainless Torx screws, their heads smaller than the box's", () => {
    const heads = BOX_PARTS.filter((p) => /^(lid-hinge-screw-\d+-\d+|lid-chain-screw-(top|bottom))$/.test(p.name));
    expect(heads.length).toBe(10);
    const boxScrew = part("back-screw-1");
    if (boxScrew.kind !== "cylinder") throw new Error("a screw head is round");
    for (const head of heads) {
      if (head.kind !== "cylinder") throw new Error("a screw head is round");
      expect(head.material, head.name).toBe("stainless");
      expect(head.radius, head.name).toBeLessThan(boxScrew.radius);
      // its Torx recess on the head's outer face, smaller than the head, moving with it
      const torx = part(`${head.name}-torx`);
      expect(torx.material, torx.name).toBe("black");
      expect(torx.swingsWithLid, torx.name).toBe(head.swingsWithLid);
      const t = partBounds(torx);
      const b = partBounds(head);
      const axis = head.axis ?? "z";
      const across = (["x", "y", "z"] as const).filter((a) => a !== axis);
      for (const a of across) {
        expect(t.max[a] - t.min[a], `${torx.name} ${a}`).toBeLessThan(2 * head.radius);
        expect((t.min[a] + t.max[a]) / 2, `${torx.name} ${a}`).toBeCloseTo(head.position[a], 2);
      }
      // outside the head, on the face that shows
      expect(t.max[axis] <= b.min[axis] + 1e-9 || t.min[axis] >= b.max[axis] - 1e-9, torx.name).toBe(true);
    }
  });

  it("has the customer display on the lid, or inside on the left (the 3D view picks one by the lid and the printer)", () => {
    for (const name of ["display-base", "display-head", "display-face", "display-label", "display-cable"]) {
      expect(part(name).display, name).toBe("lid");
      expect(part(name).lid, name).toBeUndefined();
    }
    const room = inside();
    const inner = BOX_PARTS.filter((p) => /^display-.*-inside$/.test(p.name));
    expect(inner.length).toBe(BOX_PARTS.filter((p) => p.display === "lid" && p.kind !== "tube").length);
    expect(inner.length).toBeGreaterThanOrEqual(10);
    // (turned round: the wheel is on the other side there)
    expect(part("display-wheel-inside").position.x).toBeLessThan(part("display-base-inside").position.x);
    for (const p of inner) {
      expect(p.display, p.name).toBe("inside");
      expect(p.lid, p.name).toBeUndefined();
      const b = partBounds(p);
      expect(b.min.x, p.name).toBeGreaterThan(room.min.x);
      expect(b.max.x, p.name).toBeLessThan(0);
      expect(b.min.z, p.name).toBeGreaterThan(room.min.z);
      expect(b.max.z, p.name).toBeLessThan(room.max.z);
      // it stands on the shelf board in the left part
      expect(b.min.y, p.name).toBeGreaterThanOrEqual(shelfBounds().max.y - 0.01);
    }
    expect(partBounds(part("display-base-inside")).min.y).toBeCloseTo(shelfBounds().max.y, 5);
    // it stands turned round, its screen towards the front
    expect(cuboid("display-face-inside").tilt).toBeCloseTo(-(cuboid("display-face").tilt ?? 0), 5);
    expect(cuboid("display-face-inside").position.z).toBeGreaterThan(cuboid("display-head-inside").position.z);
  });

  it("leads the display's cable, with the display inside, out of it, coiled up behind it, down through the notch beside the sleeve", () => {
    const cable = part("display-cable-in-box");
    const sleeve = part("cable-sleeve");
    if (cable.kind !== "tube" || sleeve.kind !== "tube") throw new Error("the cables are tubes");
    expect(cable.display).toBe("inside");
    expect(cable.material).toBe("black");
    expect(cable.radius).toBe((part("display-cable") as typeof cable).radius);
    const base = partBounds(part("display-base-inside"));
    const shelf = shelfBounds();
    const r = cable.radius;
    // out of the display's base
    const first = cable.points[0];
    expect(first.x).toBeGreaterThan(base.min.x);
    expect(first.x).toBeLessThan(base.max.x);
    expect(first.z).toBeGreaterThan(base.min.z);
    expect(first.z).toBeLessThan(base.max.z);
    // coiled up on the shelf behind it (towards the back wall): round and round
    const back = partBounds(part("back-wall"));
    const behind = cable.points.filter((p) => p.z + r < base.min.z && p.y > shelf.max.y);
    expect(behind.length).toBeGreaterThan(20);
    for (const p of behind) {
      expect(p.z - r, "clear of the back wall").toBeGreaterThan(back.max.z - 0.01);
      expect(p.y - r, "lying on the shelf").toBeGreaterThan(shelf.max.y - 0.01);
    }
    const centre = {
      x: (Math.min(...behind.map((p) => p.x)) + Math.max(...behind.map((p) => p.x))) / 2,
      z: (Math.min(...behind.map((p) => p.z)) + Math.max(...behind.map((p) => p.z))) / 2,
    };
    let turned = 0;
    for (let i = 1; i < behind.length; i++) {
      const a = Math.atan2(behind[i - 1].z - centre.z, behind[i - 1].x - centre.x);
      const b = Math.atan2(behind[i].z - centre.z, behind[i].x - centre.x);
      turned += Math.abs(((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
    }
    expect(turned / (2 * Math.PI)).toBeGreaterThan(1.5);
    // and into the box where the sleeve goes: down through the shelf's notch, beside it, as far down
    const last = cable.points[cable.points.length - 1];
    const sleeveEnd = sleeve.points[sleeve.points.length - 1];
    expect(last.y).toBeCloseTo(sleeveEnd.y, 5);
    expect(last.z).toBeCloseTo(sleeveEnd.z, 5);
    expect(sleeveEnd.x - last.x).toBeCloseTo(sleeve.radius + r, 1);
  });

  it("holds a mini PC on the far left inside, and leaves room for the printer on the right behind a divider", () => {
    const room = inside();
    const pc = pcHousing();
    expect(part("mini-pc-wall-front").material).toBe("charcoal");
    expect(pc.min.x - room.min.x).toBeLessThan(1);
    // raised on a wooden block standing on the floor
    const stand = partBounds(part("mini-pc-stand"));
    expect(part("mini-pc-stand").material).toBe("wood");
    expect(stand.min.y).toBeCloseTo(room.floor, 5);
    expect(pc.min.y).toBeCloseTo(stand.max.y, 5);
    const divider = partBounds(part("inner-divider"));
    // the printer's holder (its side board, turned a quarter turn) fits between the divider and the right wall
    const holderBoard = partBounds(part("printer-side-board"));
    expect(room.max.x - divider.max.x).toBeGreaterThan(holderBoard.max.z - holderBoard.min.z + 0.1);
    expect(divider.min.y).toBeCloseTo(room.floor, 5);
  });

  it("is as measured: the drawer's top 22.7 cm below the top of the walls, the room on the right 18.5 cm long and 16.5 cm deep", () => {
    const wall = partBounds(part("side-right"));
    expect(wall.max.y - partBounds(part("drawer")).max.y).toBeCloseTo(22.7, 5);
    const back = partBounds(part("back-wall"));
    expect(innerFront().min.z - back.max.z).toBeCloseTo(16.5, 5);
    expect(wall.min.x - partBounds(part("inner-divider")).max.x).toBeCloseTo(18.5, 5);
  });

  it("has no floor board inside: the drawer is the bottom", () => {
    expect(BOX_PARTS.filter((p) => p.name.startsWith("inner-floor"))).toHaveLength(0);
    const drawerTop = partBounds(part("drawer")).max.y;
    // the power cable comes in through its hole above the drawer, not into it
    const cable = part("power-cable");
    if (cable.kind !== "tube") throw new Error("the power cable is a tube");
    expect(cable.points[0].y - cable.radius).toBeGreaterThan(drawerTop);
    expect(innerFront().min.y).toBeCloseTo(drawerTop, 5);
    expect(partBounds(part("inner-divider")).min.y).toBeCloseTo(drawerTop, 5);
  });

  it("lets the mini PC's USB ports go into it: a hole with a metal rim and lining, the blue tongue inside", () => {
    // the housing's front wall (which faces up) has the two sockets' openings cut through it
    const frontWall = part("mini-pc-wall-front");
    if (frontWall.kind !== "flat") throw new Error("the front wall is cut out as seen from above");
    expect(frontWall.holes ?? []).toHaveLength(2);
    const body = pcHousing();
    expect(partBounds(frontWall).max.y).toBeCloseTo(body.max.y, 5);
    for (const n of [1, 2]) {
      const rim = partBounds(part(`mini-pc-usb-${n}`));
      const floor = partBounds(part(`mini-pc-usb-floor-${n}`));
      const tongue = partBounds(part(`mini-pc-usb-tongue-${n}`));
      expect(part(`mini-pc-usb-${n}`).material).toBe("stainless");
      expect(part(`mini-pc-usb-shell-${n}`).material).toBe("stainless");
      // the thin metal starts a little down in the hole, not on the PC's top; the socket goes
      // several millimeters down into it
      expect(body.max.y - rim.max.y).toBeGreaterThan(0.03);
      expect(body.max.y - rim.max.y).toBeLessThan(0.1);
      // (the opening in the wall is exactly as large as the metal in it)
      const opening = (frontWall.holes ?? [])[n - 1].map((q) => ({
        x: q.x + frontWall.position.x,
        z: q.z + frontWall.position.z,
      }));
      const holeW = Math.max(...opening.map((q) => q.x)) - Math.min(...opening.map((q) => q.x));
      expect(rim.min.x).toBeCloseTo(Math.min(...opening.map((q) => q.x)), 5);
      expect(rim.max.x - rim.min.x).toBeCloseTo(holeW, 5);
      expect(rim.min.z).toBeCloseTo(Math.min(...opening.map((q) => q.z)), 5);
      expect(rim.max.z).toBeCloseTo(Math.max(...opening.map((q) => q.z)), 5);
      const shell = part(`mini-pc-usb-shell-${n}`);
      if (shell.kind !== "flat") throw new Error("the shell is an outline with a hole");
      const inner = shell.holes?.[0] ?? [];
      const wall = (holeW - (Math.max(...inner.map((p) => p.x)) - Math.min(...inner.map((p) => p.x)))) / 2;
      expect(wall).toBeLessThan(0.02);
      expect(body.max.y - floor.max.y).toBeGreaterThan(0.6);
      // the blue tongue stands on the socket's floor, inside it, below the top, along one side
      expect(tongue.min.y).toBeCloseTo(floor.max.y, 5);
      expect(tongue.max.y).toBeLessThan(body.max.y);
      expect(tongue.max.y).toBeGreaterThan(body.max.y - 0.3);
      const shellBounds = partBounds(shell);
      expect(tongue.min.x).toBeGreaterThan(shellBounds.min.x);
      expect(tongue.max.x).toBeLessThan(shellBounds.max.x);
      expect(tongue.min.z).toBeGreaterThan(shellBounds.min.z);
      expect(tongue.max.z).toBeLessThan(shellBounds.max.z);
      expect(tongue.min.x - shellBounds.min.x).toBeGreaterThan(shellBounds.max.x - tongue.max.x);
    }
  });

  it("locks the mini PC with a silver cylinder docked in the middle of its end, seen from above through the gap", () => {
    const pc = pcHousing();
    const front = innerFront();
    const lock = part("mini-pc-lock");
    if (lock.kind !== "cylinder") throw new Error("the lock is round");
    expect(lock.material).toBe("chrome");
    expect(lock.axis).toBe("z");
    // only the cylinder: no cable, no key
    expect(BOX_PARTS.filter((p) => p.name.startsWith("mini-pc-lock")).map((p) => p.name)).toEqual(["mini-pc-lock"]);
    const b = partBounds(lock);
    // on the PC's end towards the monitor, in the gap before the board there
    expect(b.min.z).toBeCloseTo(pc.max.z, 5);
    expect(b.max.z).toBeLessThan(front.min.z);
    // exactly where the lock's slot is in that end of the PC: below its middle, about in the middle across
    const slot = partBounds(part("mini-pc-security-slot"));
    expect(lock.position.x).toBeCloseTo((slot.min.x + slot.max.x) / 2, 5);
    expect(lock.position.y).toBeCloseTo((slot.min.y + slot.max.y) / 2, 5);
    expect(lock.position.y).toBeLessThan((pc.min.y + pc.max.y) / 2);
    expect(Math.abs(lock.position.x - (pc.min.x + pc.max.x) / 2)).toBeLessThan(0.5);
    // nothing above it: the gap is open
    const above = BOX_PARTS.filter(
      (p) => !p.swingsWithLid && p.lid !== "open" && p.display !== "lid" && p.name !== "lid",
    )
      .map((p) => ({ name: p.name, b: partBounds(p) }))
      .filter(({ b: o }) => o.min.y > b.max.y && o.min.x < lock.position.x && o.max.x > lock.position.x)
      .filter(({ b: o }) => o.min.z < lock.position.z && o.max.z > lock.position.z);
    expect(above.map((a) => a.name)).toEqual([]);
  });

  it("stands the Epson DM-D70 customer display left of the SumUp cradle, for the debug tools only", () => {
    const names = DEBUG_DISPLAY_PARTS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name.startsWith("debug-display-"), name).toBe(true);
    const others = new Set([...BOX_PARTS, ...KITCHEN_PRINTER_PARTS, ...DEBUG_PC_PARTS].map((p) => p.name));
    for (const name of names) expect(others.has(name), name).toBe(false);
    const find = (name: string): BoxPart => {
      const found = DEBUG_DISPLAY_PARTS.find((p) => p.name === `debug-display-${name}`);
      if (!found) throw new Error(`no debug-display-${name}`);
      return found;
    };
    // as in the manual, in portrait: 116 x 109 x 197.2 mm, the display itself 116 x 180 x 24.8 mm
    const stand = modelBounds(DEBUG_DISPLAY_PARTS.filter((p) => !/-(cable.*|logo)$/.test(p.name)));
    expect(stand.min.y).toBeCloseTo(0, 9);
    expect(stand.max.y).toBeCloseTo(19.72, 5);
    expect(stand.max.x - stand.min.x).toBeCloseTo(11.6, 5);
    expect(stand.max.z - stand.min.z).toBeCloseTo(10.9, 5);
    const panel = partBounds(find("panel"));
    expect(panel.max.y - panel.min.y).toBeCloseTo(18, 5);
    // as measured on the real one: the panel 1.3 cm thick; the neck 10.8 cm wide, from 3.6 cm below the panel's
    // upper edge 10.8 cm down, 1.9 cm deep at its top and 5.4 cm at its foot
    expect(panel.max.z - panel.min.z).toBeCloseTo(1.3, 5);
    const slope = partBounds(find("neck"));
    expect(slope.max.x - slope.min.x).toBeCloseTo(10.8, 5);
    expect(panel.max.y - slope.max.y).toBeCloseTo(3.6, 5);
    expect(slope.max.y - slope.min.y).toBeCloseTo(10.8, 5);
    expect(slope.max.z - slope.min.z).toBeCloseTo(5.4, 5);
    const column = partBounds(find("column"));
    expect([column.max.x - column.min.x, column.max.z - column.min.z, column.max.y - column.min.y]).toEqual([
      expect.closeTo(6.5, 5),
      expect.closeTo(6.5, 5),
      expect.closeTo(3.7, 5),
    ]);
    // nothing lies flat on its back: the stand's neck is one sloping part right on it, thin at its top
    expect(names).not.toContain("debug-display-cover");
    const neck = find("neck");
    if (neck.kind !== "profile") throw new Error("neck is no profile");
    expect(Math.max(...neck.outline.map((point) => point.z))).toBeCloseTo(panel.min.z, 9);
    const [upper, , lower] = neck.outline;
    expect(panel.min.z - neck.outline[1].z).toBeLessThan(panel.min.z - lower.z);
    expect(upper.y).toBeGreaterThan(lower.y);
    // white with a black glass front, the unlit screen the manual's viewing area in its middle
    expect(find("panel").material).toBe("sumupWhite");
    expect(find("glass").material).toBe("black");
    const screen = partBounds(find("screen"));
    expect(screen.max.x - screen.min.x).toBeCloseTo(8.59, 5);
    expect(screen.max.y - screen.min.y).toBeCloseTo(15.41, 5);
    expect((screen.min.x + screen.max.x) / 2).toBeCloseTo((panel.min.x + panel.max.x) / 2, 9);
    expect(screen.min.z).toBeGreaterThanOrEqual(partBounds(find("glass")).max.z - 1e-9);
    // "EPSON" on the base's front; two stickers without text on the back; no felt gliders on the corners
    expect(find("logo").material).toBe("epsonLabelLight");
    expect(partBounds(find("logo")).min.z).toBeCloseTo(partBounds(find("base")).max.z, 9);
    expect(partBounds(find("sticker-grey")).max.z).toBeCloseTo(panel.min.z, 9);
    expect(partBounds(find("sticker-white")).max.z).toBeCloseTo(panel.min.z, 9);
    // (the smaller white one lower down: its lower edge in line with the grey one's)
    expect(partBounds(find("sticker-white")).min.y).toBeCloseTo(partBounds(find("sticker-grey")).min.y, 9);
    expect(partBounds(find("sticker-white")).max.y).toBeLessThan(partBounds(find("sticker-grey")).max.y);
    expect(names.filter((name) => /felt|glider/.test(name))).toHaveLength(0);
    // its white cable, half a metre of it, coiled on the floor behind it, a USB-A plug with a metal tip at its end
    const cable = find("cable");
    if (cable.kind !== "tube") throw new Error("cable is no tube");
    const along = cable.points
      .slice(1)
      .reduce(
        (sum, p, i) => sum + Math.hypot(p.x - cable.points[i].x, p.y - cable.points[i].y, p.z - cable.points[i].z),
        0,
      );
    expect(along).toBeGreaterThan(48);
    expect(along).toBeLessThan(52);
    expect(find("cable-plug").material).toBe("sumupWhite");
    expect(find("cable-plug-tip").material).toBe("metal");
    expect(partBounds(find("cable-plug-tip")).max.x).toBeCloseTo(partBounds(find("cable-plug")).min.x, 9);
    expect(partBounds(find("cable-plug")).min.y).toBeCloseTo(0, 9);
    // on four rubber feet, left of the SumUp cradle and clear of it, its front in line with the cradle's
    expect(DEBUG_DISPLAY_PARTS.filter((p) => /-foot-\d$/.test(p.name))).toHaveLength(4);
    const cradle = modelBounds(BOX_PARTS.filter((p) => /^sumup-cradle/.test(p.name)));
    expect(cradle.min.x - stand.max.x).toBeCloseTo(4, 5);
    expect(stand.max.z).toBeCloseTo(cradle.max.z, 5);
  });

  it("stands the Speedport router right of the lying mini PC, for the debug tools only", () => {
    const names = DEBUG_ROUTER_PARTS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name.startsWith("debug-router-"), name).toBe(true);
    const others = new Set(
      [...BOX_PARTS, ...KITCHEN_PRINTER_PARTS, ...DEBUG_PC_PARTS, ...DEBUG_DISPLAY_PARTS].map((p) => p.name),
    );
    for (const name of names) expect(others.has(name), name).toBe(false);
    const find = (name: string): BoxPart => {
      const found = DEBUG_ROUTER_PARTS.find((p) => p.name === `debug-router-${name}`);
      if (!found) throw new Error(`no debug-router-${name}`);
      return found;
    };
    // as measured 23 x 15.2 cm, 7 cm deep as in its data sheet (without the antenna and the window's print), standing on the floor
    const housing = modelBounds(
      DEBUG_ROUTER_PARTS.filter((p) => !/-(antenna|antenna-joint|window.*|leds-\d)$/.test(p.name)),
    );
    expect(housing.min.y).toBeCloseTo(0, 9);
    expect(housing.max.x - housing.min.x).toBeCloseTo(23, 5);
    expect(housing.max.y - housing.min.y).toBeCloseTo(15.2, 5);
    expect(housing.max.z - housing.min.z).toBeCloseTo(7, 5);
    // a silver face with the silver window in its middle, the lamps' names over and under it, a white housing behind it
    const face = partBounds(find("face"));
    const pane = partBounds(find("window"));
    expect(find("face").material).toBe("routerSilver");
    expect(find("window").material).toBe("routerWindow");
    const frame = partBounds(find("window-frame"));
    expect(frame.max.x - frame.min.x).toBeCloseTo(5.5, 5);
    expect(find("leds-1").material).toBe("routerLedsTop");
    expect(find("leds-2").material).toBe("routerLedsBottom");
    expect(partBounds(find("leds-1")).min.y).toBeGreaterThan(frame.max.y);
    expect(partBounds(find("leds-2")).max.y).toBeLessThan(frame.min.y);
    // as measured: the face 0.7 cm thick, the narrow foot 17 cm wide from 5 cm below the top down to the floor,
    // the wide foot 18.5 cm wide, the label 7 x 3.5 cm
    expect(face.max.z - face.min.z).toBeCloseTo(0.7, 5);
    const raised = partBounds(find("raised"));
    expect(raised.max.x - raised.min.x).toBeCloseTo(17, 5);
    expect(face.max.y - raised.max.y).toBeCloseTo(5, 5);
    expect(raised.min.y).toBeCloseTo(0, 9);
    // behind its straight wall the housing slopes in at the top and at both sides; the air slots lie on the slopes
    const slopes = ["slope-top", "slope-side-1", "slope-side-2"].map((name) => partBounds(find(name)));
    // steep: 0.7 cm deep on 1.8 cm of the back
    for (const slope of slopes) expect(slope.max.z - slope.min.z).toBeCloseTo(0.7, 5);
    expect(slopes[0].max.y - slopes[0].min.y).toBeCloseTo(1.8, 5);
    expect(slopes[1].max.x - slopes[1].min.x).toBeCloseTo(1.8, 5);
    const vents = DEBUG_ROUTER_PARTS.filter((p) => /-vent-(top|side)-/.test(p.name));
    expect(vents).toHaveLength(28 + 2 * 16);
    for (const vent of vents) {
      expect(vent.kind, vent.name).toBe("quad");
      const b = partBounds(vent);
      expect(b.max.z, vent.name).toBeLessThan(slopes[0].max.z);
      expect(b.min.z, vent.name).toBeGreaterThan(slopes[0].min.z);
    }
    const foot = partBounds(find("hood"));
    expect(foot.max.x - foot.min.x).toBeCloseTo(18.5, 5);
    const label = partBounds(find("label"));
    expect([label.max.x - label.min.x, label.max.y - label.min.y]).toEqual([
      expect.closeTo(7, 5),
      expect.closeTo(3.5, 5),
    ]);
    expect((pane.min.x + pane.max.x) / 2).toBeCloseTo((face.min.x + face.max.x) / 2, 9);
    expect(pane.min.z).toBeGreaterThanOrEqual(face.max.z - 1e-9);
    expect(find("body").material).toBe("sumupWhite");
    // under the hood two grey phone line sockets, four yellow network sockets and the power socket, in a row
    const row = ["line-1", "line-2", "lan-3", "lan-4", "lan-5", "lan-6"].map((name) => find(`socket-${name}`));
    expect(row.map((p) => p.material)).toEqual([
      "routerSilver",
      "routerSilver",
      ...Array<string>(4).fill("portYellow"),
    ]);
    // seen from behind the row runs from the left, away from the antenna at the right
    expect(partBounds(row[0]).min.x).toBeGreaterThan(partBounds(find("socket-power")).max.x);
    expect(find("antenna").position.x).toBeLessThan(partBounds(find("socket-power")).min.x);
    const hood = partBounds(find("hood"));
    for (const socket of [...row, find("socket-power")]) {
      const b = partBounds(socket);
      expect(b.min.z, socket.name).toBeGreaterThan(hood.min.z);
      expect(b.max.y, socket.name).toBeLessThan(1.7);
    }
    // the antenna on top, folded down from its joint at one side towards the middle, behind the face (a click
    // swings it upright about the joint, 9 cm over the housing then); the type label on the back stays without its text
    const antenna = partBounds(find("antenna"));
    expect(antenna.min.y).toBeGreaterThan(14.9);
    expect(antenna.max.x - antenna.min.x).toBeCloseTo(8.5, 5);
    expect(find("antenna").position.y - 15).toBeCloseTo(0.5, 5);
    expect(find("antenna").toggles).toEqual({ device: "antenna" });
    expect(find("antenna").swingsWithAntenna).toEqual({ device: "antenna", turn: Math.PI / 2 });
    expect(antenna.max.z).toBeLessThan(face.min.z);
    expect(find("antenna").position.x).toBeLessThan((face.min.x + face.max.x) / 2 - 8);
    expect(find("label").material).toBe("routerSilver");
    // right of the lying mini PC, clear of it
    const pc = modelBounds(DEBUG_PC_PARTS);
    expect(housing.min.x - pc.max.x).toBeCloseTo(8, 5);
  });

  it("lays the mini PC out once more right of the kitchen printer, with all its sides, for the debug tools only", () => {
    const names = DEBUG_PC_PARTS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name.startsWith("debug-mini-pc"), name).toBe(true);
    const others = new Set([...BOX_PARTS, ...KITCHEN_PRINTER_PARTS].map((p) => p.name));
    for (const name of names) expect(others.has(name), name).toBe(false);
    const find = (name: string): BoxPart => {
      const found = DEBUG_PC_PARTS.find((p) => p.name === `debug-mini-pc${name}`);
      if (!found) throw new Error(`no debug-mini-pc${name}`);
      return found;
    };
    // lying as measured: 13.5 cm wide, 3.5 cm high, 11.5 cm deep, on its rubber feet on the ground
    const body = modelBounds(
      DEBUG_PC_PARTS.filter((p) =>
        /^debug-mini-pc(-floor|-wall-front|-wall-back|-grille-left|-grille-right|-corner-\d|-seam|-lid)$/.test(p.name),
      ),
    );
    expect(body.max.x - body.min.x).toBeCloseTo(13.5, 5);
    expect(body.max.y - body.min.y).toBeCloseTo(3.5, 5);
    expect(body.max.z - body.min.z).toBeCloseTo(11.5, 5);
    const kitchen = modelBounds(KITCHEN_PRINTER_PARTS.filter((p) => p.printer !== "open"));
    expect(body.min.x).toBeGreaterThan(kitchen.max.x + 5);
    expect(body.min.x).toBeLessThan(kitchen.max.x + 15);
    const feet = DEBUG_PC_PARTS.filter((p) => /-foot-/.test(p.name));
    expect(feet).toHaveLength(4);
    for (const foot of feet) {
      expect(partBounds(foot).min.y, foot.name).toBeCloseTo(kitchen.min.y, 5);
      expect(partBounds(foot).max.y, foot.name).toBeCloseTo(body.min.y, 5);
    }
    expect(partBounds(find("-lid")).max.y).toBeCloseTo(body.max.y, 5);
    // the front towards the viewer, as on the photo from left to right: power button, two USB, IR cap, two jacks
    const front = ["-power", "-usb-1", "-usb-2", "-ir", "-jack-1", "-jack-2"].map((name) => partBounds(find(name)));
    for (const b of front) expect(b.max.z).toBeGreaterThan(body.max.z - 0.1);
    for (let i = 1; i < front.length; i++) expect(front[i].min.x).toBeGreaterThan(front[i - 1].max.x);
    // (all in one row in the lower half)
    for (const b of front) expect((b.min.y + b.max.y) / 2).toBeCloseTo(body.max.y - 2.45, 5);
    // the back (photo from behind, so from right to left here): DisplayPort, network, two USB 2, two blue
    // USB 3, HDMI, power - all going into the housing, none standing on it; no sticker
    const back = [
      "-back-display-port",
      "-back-network",
      "-back-usb2-1",
      "-back-usb3-1",
      "-back-hdmi",
      "-back-power",
    ].map((name) => partBounds(find(name)));
    for (const b of back) {
      expect(b.min.z).toBeGreaterThan(body.min.z);
      expect(b.max.z).toBeLessThan(body.min.z + 1.5);
    }
    for (let i = 1; i < back.length; i++) expect(back[i].max.x).toBeLessThan(back[i - 1].min.x);
    expect(DEBUG_PC_PARTS.filter((p) => /sticker/.test(p.name))).toHaveLength(0);
    // each socket: a thin metal lining going several millimeters in to a dark floor
    for (const name of [
      "-back-display-port",
      "-back-network",
      "-back-usb2-1",
      "-back-usb2-2",
      "-back-usb3-1",
      "-back-usb3-2",
      "-back-hdmi",
    ]) {
      const [base, n] = /-\d$/.test(name) ? [name.slice(0, -2), name.slice(-2)] : [name, ""];
      const shell = find(`${base}-shell${n}`);
      const floor = find(`${base}-floor${n}`);
      expect(shell.material, name).toBe("stainless");
      expect(floor.material, name).toBe("black");
      expect(partBounds(floor).min.z - body.min.z, name).toBeGreaterThan(0.6);
      expect(partBounds(shell).min.z, name).toBeGreaterThan(body.min.z);
    }
    // the blue USB sockets are the front's, lying: as large, as deep, the blue tongue along their upper side
    const frontUsb = partBounds(find("-usb-1"));
    for (const n of [1, 2]) {
      expect(find(`-back-usb3-tongue-${n}`).material).toBe("usbBlue");
      expect(find(`-back-usb2-tongue-${n}`).material).not.toBe("usbBlue");
      const rim = partBounds(find(`-back-usb3-${n}`));
      expect(rim.max.x - rim.min.x).toBeCloseTo(frontUsb.max.x - frontUsb.min.x, 5);
      expect(rim.max.y - rim.min.y).toBeCloseTo(frontUsb.max.y - frontUsb.min.y, 5);
      const tongue = partBounds(find(`-back-usb3-tongue-${n}`));
      expect((tongue.min.y + tongue.max.y) / 2).toBeGreaterThan((rim.min.y + rim.max.y) / 2);
      expect(tongue.min.z).toBeGreaterThan(body.min.z);
    }
    expect(partBounds(find("-back-usb2-1")).min.y).toBeGreaterThan(partBounds(find("-back-usb2-2")).max.y);
    // the back wall is cut through: 14 upright vents above the sockets, an opening for each socket, the
    // round one of the power jack; behind the vents the cooler's metal, back in the hollow housing
    const backWall = find("-wall-back");
    if (backWall.kind !== "section") throw new Error("the back wall is cut out as seen from behind");
    const openings = (backWall.holes ?? []).map((hole) => ({
      w: Math.max(...hole.map((q) => q.x)) - Math.min(...hole.map((q) => q.x)),
      h: Math.max(...hole.map((q) => q.y)) - Math.min(...hole.map((q) => q.y)),
      y: backWall.position.y + Math.min(...hole.map((q) => q.y)),
    }));
    const vents = openings.filter((o) => o.h > 1.5 * o.w);
    expect(vents).toHaveLength(14);
    for (const vent of vents) expect(vent.y).toBeGreaterThan(partBounds(find("-back-usb2-1")).max.y);
    expect(openings).toHaveLength(14 + 7 + 1);
    const cooler = partBounds(find("-cooler"));
    expect(cooler.min.z - body.min.z).toBeGreaterThan(0.5);
    expect(body.min.z - partBounds(find("-lock-tab")).min.z).toBeGreaterThan(0.3);
    // the sides: walls with the grilles cut through them; the right one solid round the lock's slot
    for (const side of ["left", "right"]) {
      const grille = find(`-grille-${side}`);
      if (grille.kind !== "profile") throw new Error("a grille is cut out as seen from the side");
      expect((grille.holes ?? []).length).toBeGreaterThan(50);
    }
    const left = find("-grille-left");
    const right = find("-grille-right");
    expect(partBounds(left).min.x).toBeCloseTo(body.min.x, 5);
    expect(partBounds(right).max.x).toBeCloseTo(body.max.x, 5);
    if (left.kind !== "profile" || right.kind !== "profile") throw new Error("the side walls are cut out");
    expect((right.holes ?? []).length).toBeLessThan((left.holes ?? []).length);
    // (the slot itself: the one opening that is no diamond)
    expect(
      (right.holes ?? []).filter((hole) => hole.every((q, i) => q.y === hole[(i + (i % 2 ? -1 : 1) + 4) % 4].y)),
    ).toHaveLength(1);
    const slot = partBounds(find("-security-slot"));
    // (black like the housing, not bare metal)
    expect(find("-security-slot").material).toBe("black");
    expect(slot.max.x).toBeLessThan(body.max.x);
    expect(slot.min.x).toBeGreaterThan(body.max.x - 0.5);
    // hollow: between the floor and the lid only the board lies, low in the housing
    const board = partBounds(find("-board"));
    expect(board.min.y).toBeGreaterThan(partBounds(find("-floor")).max.y);
    expect(board.max.y).toBeLessThan(body.min.y + 0.5);
    // the underside (photo): a cross-head screw in each corner, beside each a rubber nub, four openings for
    // cable ties with a bridge across, and three stickers - black, white, grey - without print
    const floor = find("-floor");
    if (floor.kind !== "flat") throw new Error("the floor is cut out as seen from below");
    expect(floor.holes ?? []).toHaveLength(4);
    expect(DEBUG_PC_PARTS.filter((p) => /-tie-\d$/.test(p.name))).toHaveLength(4);
    const screws = DEBUG_PC_PARTS.filter((p) => /-screw-(left|right)-\d$/.test(p.name));
    expect(screws).toHaveLength(4);
    for (const screw of screws) {
      const b = partBounds(screw);
      expect(b.max.y, screw.name).toBeCloseTo(body.min.y, 5);
      // (its cross: two slots square to each other, within the head)
      const [along, square] = [1, 2].map((k) =>
        partBounds(find(`${screw.name.replace("debug-mini-pc", "")}-slot-${k}`)),
      );
      expect(along.max.y, screw.name).toBeCloseTo(b.min.y, 5);
      expect(square.max.y, screw.name).toBeCloseTo(b.min.y, 5);
      expect(along.max.x - along.min.x, screw.name).toBeGreaterThan(3 * (along.max.z - along.min.z));
      expect(square.max.z - square.min.z, screw.name).toBeCloseTo(along.max.x - along.min.x, 5);
      expect(along.max.x - along.min.x, screw.name).toBeLessThan(b.max.x - b.min.x);
      // (nearer the corner than its nub)
      const nub = partBounds(find(screw.name.replace("debug-mini-pc", "").replace("screw", "foot")));
      expect(Math.abs(screw.position.z - find("-lid").position.z)).toBeGreaterThan(
        Math.abs((nub.min.z + nub.max.z) / 2 - find("-lid").position.z),
      );
    }
    expect(find("-label").material).toBe("black");
    expect(find("-serial").material).toBe("sumupWhite");
    expect(find("-approval").material).toBe("leverGrey");
    for (const name of ["-label", "-serial", "-approval"]) {
      expect(partBounds(find(name)).max.y, name).toBeCloseTo(body.min.y, 5);
    }
  });

  it("covers the mini PC's IR window with a black rubber cap standing a few millimeters proud", () => {
    const ir = part("mini-pc-ir");
    expect(ir.material).toBe("rubber");
    const top = pcHousing().max.y;
    const b = partBounds(ir);
    expect(b.min.y).toBeCloseTo(top, 5);
    expect(b.max.y - top).toBeGreaterThan(0.2);
    expect(b.max.y - top).toBeLessThan(0.5);
  });

  it("draws the mini PC as an Intel NUC 11 Essential standing on edge, its front with all ports facing up", () => {
    // as measured 13.5 x 11.5 x 3.5 cm, standing on its back: 3.5 cm across, 11.5 cm high, 13.5 cm long
    const body = pcHousing();
    expect(body.max.x - body.min.x).toBeCloseTo(3.5, 5);
    expect(body.max.y - body.min.y).toBeCloseTo(11.5, 5);
    expect(body.max.z - body.min.z).toBeCloseTo(13.5, 5);
    // its lid over a narrow seam, on the side away from the wall; its feet and stickers towards the wall
    const lid = partBounds(part("mini-pc-lid"));
    const seam = partBounds(part("mini-pc-seam"));
    expect(lid.max.x).toBeCloseTo(body.max.x, 5);
    expect(seam.max.x).toBeCloseTo(lid.min.x, 5);
    expect(seam.max.z - seam.min.z).toBeLessThan(lid.max.z - lid.min.z);
    const feet = BOX_PARTS.filter((p) => /^mini-pc-foot-/.test(p.name));
    expect(feet).toHaveLength(4);
    for (const foot of feet) expect(partBounds(foot).max.x, foot.name).toBeCloseTo(body.min.x, 5);
    expect(partBounds(part("mini-pc-label")).max.x).toBeCloseTo(body.min.x, 5);
    // on both its ends (the NUC's sides) a grille of diamond-shaped holes over the dark inside
    for (const side of ["left", "right"]) {
      const grille = part(`mini-pc-grille-${side}`);
      if (grille.kind !== "section") throw new Error("a grille is cut out as seen from its end");
      expect(grille.material).toBe("charcoal");
      expect((grille.holes ?? []).length).toBeGreaterThan(50);
      for (const hole of grille.holes ?? []) expect(hole).toHaveLength(4);
    }
    expect(partBounds(part("mini-pc-grille-left")).min.z).toBeCloseTo(body.min.z, 5);
    expect(partBounds(part("mini-pc-grille-right")).max.z).toBeCloseTo(body.max.z, 5);
    // it stands on its back: the sockets there are not drawn in the box
    expect(BOX_PARTS.filter((p) => /^mini-pc-(back-|cooler|lock-tab)/.test(p.name))).toHaveLength(0);
    const front = [
      "mini-pc-power",
      "mini-pc-usb-1",
      "mini-pc-usb-2",
      "mini-pc-ir",
      "mini-pc-jack-1",
      "mini-pc-jack-2",
    ].map((name) => ({ name, bounds: partBounds(part(name)) }));
    for (const { name, bounds } of front) {
      expect(bounds.min.y, name).toBeGreaterThanOrEqual(body.max.y - 0.3);
      expect(bounds.min.x, name).toBeGreaterThanOrEqual(body.min.x);
      expect(bounds.max.x, name).toBeLessThanOrEqual(body.max.x);
      expect(bounds.min.z, name).toBeGreaterThanOrEqual(body.min.z);
      expect(bounds.max.z, name).toBeLessThanOrEqual(body.max.z);
    }
    // in the order of the front panel: power button, two USB, IR window, headphone and microphone jacks
    const zs = front.map(({ bounds }) => (bounds.min.z + bounds.max.z) / 2);
    for (let i = 1; i < zs.length; i++) expect(zs[i], front[i].name).toBeGreaterThan(zs[i - 1]);
    for (const n of [1, 2]) expect(part(`mini-pc-usb-tongue-${n}`).material).toBe("usbBlue");
    expect(part("mini-pc-jack-ring-1").material).toBe("audioPink");
    expect(part("mini-pc-jack-ring-2").material).toBe("audioGreen");
    // its power button is dark, only the standby symbol on it lights up blue (like the printer's power LED)
    expect(part("mini-pc-power").material).toBe("charcoal");
    const symbol = cuboid("mini-pc-power-symbol");
    expect(symbol.material).toBe("powerSymbol");
    // its bar points to the PC's lid (photo): here, standing on its back, the picture is turned a quarter
    // turn for that; on the PC lying beside the kitchen printer it stands as drawn - the same on both
    expect(symbol.pictureTurns).toBe(-1);
    const lying = DEBUG_PC_PARTS.find((p) => p.name === "debug-mini-pc-power-symbol");
    if (!lying || (lying.kind !== undefined && lying.kind !== "cuboid")) throw new Error("the lying PC has the symbol");
    expect(lying.pictureTurns ?? 0).toBe(0);
    const button = partBounds(part("mini-pc-power"));
    const s = partBounds(symbol);
    expect(s.min.y).toBeCloseTo(button.max.y, 5);
    expect(s.min.x).toBeGreaterThanOrEqual(button.min.x);
    expect(s.max.x).toBeLessThanOrEqual(button.max.x);
    expect(s.min.z).toBeGreaterThanOrEqual(button.min.z);
    expect(s.max.z).toBeLessThanOrEqual(button.max.z);
    expect(part("printer-led-power").material).toBe("led");
    // the NFC reader's LED lights up green
    expect(part("nfc-led").material).toBe("ledGreen");
  });

  it("screws the shelf onto the divider from above: a Torx screw through its rounded edge, sunk below the rounding", () => {
    const screw = part("shelf-screw");
    const edge = part("inner-shelf-edge");
    if (screw.kind !== "cylinder" || edge.kind !== "section") throw new Error("a round head in the rounded edge");
    expect(screw.axis).toBe("y");
    expect(screw.material).toBe("stainless");
    const divider = partBounds(part("inner-divider"));
    const e = partBounds(edge);
    const s = partBounds(screw);
    // over the middle of the divider, in the middle of the shelf from back to front
    expect(screw.position.x).toBeCloseTo((divider.min.x + divider.max.x) / 2, 5);
    expect(screw.position.z).toBeCloseTo((e.min.z + e.max.z) / 2, 5);
    // in the edge, above the divider
    expect(s.min.y).toBeGreaterThan(divider.max.y);
    // sunk: its whole head below the rounded top
    const top = (x: number): number => {
      const o = edge.outline.filter((p) => p.y > 0.01);
      for (let i = 1; i < o.length; i++) {
        const [a, b] = [o[i - 1], o[i]].map((p) => ({ x: p.x + edge.position.x, y: p.y + edge.position.y }));
        if ((x - a.x) * (x - b.x) <= 0 && a.x !== b.x) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
      }
      throw new Error(`no top at ${x}`);
    };
    for (let k = -1; k <= 1; k += 0.25) {
      const x = screw.position.x + k * screw.radius;
      expect(s.max.y, `at ${x}`).toBeLessThan(top(x));
    }
    // in a round hole as wide as the head, down to it
    const bore = (edge.bores ?? []).find(
      (b) =>
        Math.abs(b.x + edge.position.x - screw.position.x) < 1e-6 &&
        Math.abs(b.z + edge.position.z - screw.position.z) < 1e-6,
    );
    expect(bore).toBeDefined();
    expect(bore!.radius).toBeGreaterThanOrEqual(screw.radius);
    expect(bore!.radius).toBeLessThan(screw.radius + 0.05);
    expect(bore!.floor + edge.position.y).toBeCloseTo(s.max.y, 5);
    // its Torx recess on top
    const torx = part("shelf-screw-torx");
    expect(torx.kind).toBe("flat");
    expect(torx.material).toBe("black");
    expect(partBounds(torx).min.y).toBeGreaterThanOrEqual(s.max.y - 1e-9);
  });

  it("has a shelf board in the left part, between the mini PC and the divider, for the display", () => {
    const shelf = shelfBounds();
    const room = inside();
    // the shelf and the divider it lies on are plain spruce, not painted like the box
    expect(part("inner-shelf").material).toBe("spruce");
    expect(part("inner-divider").material).toBe("spruce");
    // the divider's grain runs upright, the shelf's along it
    expect(part("inner-divider").grain).toBe("y");
    expect(part("inner-shelf").grain).toBe("x");
    // its edge over the divider strongly rounded at the top, square below where it lies on the divider
    const edge = part("inner-shelf-edge");
    if (edge.kind !== "section") throw new Error("the shelf's edge is a cross-section");
    expect(edge.material).toBe("spruce");
    const e = partBounds(edge);
    const main = partBounds(part("inner-shelf"));
    // (one board with the shelf: the shelf's shape runs on into the edge's strip, by its own rounding, so its
    // rounded end is hidden in the strip and no joint shows; the strip's flat top is just as wide)
    expect(main.max.x - e.min.x).toBeCloseTo(0.3, 5);
    expect(main.max.x).toBeLessThan(e.max.x - 1);
    // (and the grain runs on from the one into the other)
    expect(part("inner-shelf").sharesGrain).toBe(true);
    expect(edge.sharesGrain).toBe(true);
    expect(e.max.x).toBeCloseTo(partBounds(part("inner-divider")).max.x, 5);
    for (const axis of ["y", "z"] as const) {
      expect(e.min[axis]).toBeCloseTo(main.min[axis], 5);
      expect(e.max[axis]).toBeCloseTo(main.max[axis], 5);
    }
    const pts = edge.outline.map((p) => ({ x: p.x + edge.position.x, y: p.y + edge.position.y }));
    const thick = e.max.y - e.min.y;
    // no corner at the top outside; the round reaches down most of the board's thickness
    expect(pts.some((p) => Math.abs(p.x - e.max.x) < 1e-6 && Math.abs(p.y - e.max.y) < 1e-6)).toBe(false);
    const onSide = pts.filter((p) => Math.abs(p.x - e.max.x) < 1e-6);
    expect(Math.max(...onSide.map((p) => p.y)) - e.min.y).toBeLessThan(thick / 4 + 1e-6);
    expect(
      pts.filter((p) => p.x > e.min.x + 0.01 && p.x < e.max.x - 0.01 && p.y > e.min.y + 0.01).length,
    ).toBeGreaterThan(4);
    // square below
    expect(pts.some((p) => Math.abs(p.x - e.max.x) < 1e-6 && Math.abs(p.y - e.min.y) < 1e-6)).toBe(true);
    expect(shelf.min.x).toBeGreaterThanOrEqual(pcHousing().max.x - 0.01);
    expect(shelf.min.y - room.floor).toBeGreaterThan(3);
    // it lies on the divider and ends flush with its outer face
    const divider = partBounds(part("inner-divider"));
    expect(divider.max.y).toBeCloseTo(shelf.min.y, 5);
    expect(shelf.max.x).toBeCloseTo(divider.max.x, 5);
    // high up: the mini PC reaches a little above it, and the display on it stays below the lid
    const pcTop = pcHousing().max.y;
    expect(pcTop - shelf.max.y).toBeGreaterThan(1.5);
    // (as measured: the PC's top 4 cm below the top edge of the walls)
    expect(partBounds(part("side-left")).max.y - pcTop).toBeCloseTo(4, 5);
    const display = modelBounds(BOX_PARTS.filter((p) => /^display-.*-inside$/.test(p.name)));
    expect(display.max.y).toBeLessThan(partBounds(part("lid")).min.y);
  });

  it("closes the room off with a large board across the box, leaving room before the slanted monitor for paper rolls", () => {
    const front = innerFront();
    const left = partBounds(part("side-left"));
    const right = partBounds(part("side-right"));
    expect(front.min.x).toBeCloseTo(left.max.x, 5);
    expect(front.max.x).toBeCloseTo(right.min.x, 5);
    expect(front.max.y).toBeCloseTo(partBounds(part("lid")).min.y, 5);
    // standing on the drawer, like the rolls before it
    expect(front.min.y).toBeCloseTo(partBounds(part("drawer")).max.y, 5);
  });
});

describe("printer holder brackets", () => {
  const brackets = () =>
    [1, 2].map((n) => ({
      leg: cuboid(`holder-bracket-${n}`),
      hook: cuboid(`holder-bracket-hook-${n}`),
      screw: part(`holder-bracket-screw-${n}`),
    }));

  it("hooks the printer holder over the box's right wall with two flat stainless steel brackets, 2 cm wide, from 2.5 and 12.5 cm", () => {
    const wall = partBounds(part("side-right"));
    const board = partBounds(part("printer-side-board"));
    const lid = partBounds(part("lid"));
    for (const { leg, hook, screw } of brackets()) {
      const l = partBounds(leg);
      // stainless sheet, a little darker than the screws' heads
      expect(leg.material, leg.name).toBe("steelSheet");
      // set into the tops of the wall and the holder's side board, flush, so the lid still closes on them
      expect(l.max.y, leg.name).toBeCloseTo(lid.min.y, 5);
      expect(l.max.y - l.min.y, leg.name).toBeLessThan(0.3);
      // across the wall from its inside face onto the holder's board, within the board's length
      expect(l.min.x, leg.name).toBeCloseTo(wall.min.x, 5);
      expect(l.max.x, leg.name).toBeGreaterThan(board.min.x + 1);
      // flush with the board's outer face
      expect(l.max.x, leg.name).toBeCloseTo(board.max.x, 5);
      expect(l.max.z - l.min.z, leg.name).toBeCloseTo(2, 5);
      // bent down inside against the wall: that is what it hooks in with
      const h = partBounds(hook);
      expect(hook.material, hook.name).toBe("steelSheet");
      expect(h.max.x, hook.name).toBeCloseTo(wall.min.x, 5);
      expect(h.max.y, hook.name).toBeCloseTo(l.max.y, 5);
      // both legs of the bracket are as long
      expect(l.max.y - h.min.y, hook.name).toBeCloseTo(l.max.x - l.min.x, 5);
      expect(hook.position.z, hook.name).toBeCloseTo(leg.position.z, 5);
      // screwed onto the holder's board
      expect(screw.material, screw.name).toBe("stainless");
      expect(screw.position.x, screw.name).toBeGreaterThan(board.min.x);
      expect(screw.position.x, screw.name).toBeLessThan(board.max.x);
      expect(screw.position.z, screw.name).toBeCloseTo(leg.position.z, 5);
      // its Torx recess on top, so it shows on the bracket of the same steel; still under the closed lid
      if (screw.kind !== "cylinder") throw new Error("a screw head is round");
      const torx = part(`${screw.name}-torx`);
      if (torx.kind !== "flat") throw new Error("the Torx recess is a flat outline");
      expect(torx.material).toBe("black");
      const t = partBounds(torx);
      const s = partBounds(screw);
      expect(t.max.y).toBeGreaterThan(s.max.y);
      expect(t.max.y).toBeLessThan(lid.min.y + 0.03);
      expect(t.max.x - t.min.x).toBeLessThan(2 * screw.radius);
      expect((t.min.x + t.max.x) / 2).toBeCloseTo(screw.position.x, 5);
    }
    // measured along the holder's side board from its back end
    const starts = brackets().map(({ leg }) => partBounds(leg).min.z - board.min.z);
    expect(starts[0]).toBeCloseTo(2.5, 5);
    expect(starts[1]).toBeCloseTo(12.5, 5);
    // the first sits just in front of the half-round cable opening in the wall's top
    const openingFront = Math.max(
      ...profile("side-right")
        .outline.filter((p) => p.y < lid.min.y - 0.5 && p.y > lid.min.y - 2)
        .map((p) => p.z),
    );
    const back = partBounds(brackets()[0].leg).min.z;
    expect(back).toBeGreaterThan(openingFront);
    expect(back - openingFront).toBeLessThan(3);
  });

  it("cuts the brackets' seats into the top edges of the right wall and the holder's side board", () => {
    for (const name of ["side-right", "printer-side-board"]) {
      const outline = profile(name).outline;
      for (const { leg } of brackets()) {
        const l = partBounds(leg);
        // a step down by the bracket's thickness, exactly as wide as the bracket
        const seat = outline.filter(
          (p) => Math.abs(p.y - l.min.y) < 1e-6 && p.z > l.min.z - 1e-6 && p.z < l.max.z + 1e-6,
        );
        expect(seat.length, `${name} ${leg.name}`).toBe(2);
        const zs = seat.map((p) => p.z).sort((a, b) => a - b);
        expect(zs[0], `${name} ${leg.name}`).toBeCloseTo(l.min.z, 5);
        expect(zs[1], `${name} ${leg.name}`).toBeCloseTo(l.max.z, 5);
      }
    }
  });

  it("notches the inner front board in the right part for the brackets, 2 cm wide from 2.5 and 12.5 cm, as deep as they are thick", () => {
    const front = innerFront();
    // (one board: the notches are cut into its top edge, nothing is set on top of it)
    expect(BOX_PARTS.filter((p) => p.name.startsWith("inner-front") && p.material === "wood")).toHaveLength(1);
    const gaps = innerFrontNotches();
    expect(gaps.length).toBe(2);
    const divider = partBounds(part("inner-divider"));
    const leg = brackets()[0].leg;
    // in the room on the right, 2.5 and 12.5 cm along from the stowed holder's back end (as on the holder), as wide as a bracket
    const holderEnd = stowedHolderPoint({ x: 0, y: 0, z: partBounds(part("printer-side-board")).min.z }).x;
    expect(gaps[0].from - holderEnd).toBeCloseTo(2.5, 5);
    expect(gaps[1].from - holderEnd).toBeCloseTo(12.5, 5);
    // beside the divider room enough for the cable sleeve to pass the stowed holder
    const sleeve = part("cable-sleeve");
    if (sleeve.kind !== "tube") throw new Error("the sleeve is a tube");
    const sign = partBounds(part("printer-sign"));
    expect(holderEnd - (sign.max.z - sign.min.z) - divider.max.x).toBeGreaterThan(2 * sleeve.radius);
    for (const g of gaps) expect(g.to - g.from).toBeCloseTo(leg.size.d, 5);
    // only as deep as the brackets are thick: the holder's board then lies flush on it
    for (const g of gaps) expect(front.max.y - g.floor).toBeCloseTo(leg.size.h, 5);
  });
});

describe("power cable out and stowed", () => {
  const outParts = (): BoxPart[] =>
    BOX_PARTS.filter((p) => p.name === "power-cable" || p.name.startsWith("power-plug"));
  const stowedParts = (): BoxPart[] => BOX_PARTS.filter((p) => p.name.startsWith("stowed-power-"));
  const length = (points: { x: number; y: number; z: number }[]): number =>
    points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y, p.z - points[i].z), 0);

  it("lets the power cable be clicked, out or stowed, but only while the lid is open", () => {
    expect(outParts().length).toBeGreaterThan(8);
    for (const p of outParts()) {
      expect(p.cable, p.name).toBe("out");
      expect(p.toggles, p.name).toEqual({ device: "cable", needs: "lid" });
    }
    // the stowed cable has its plug too: the same parts, once more
    expect(stowedParts().length).toBe(outParts().length);
    for (const p of stowedParts()) {
      expect(p.cable, p.name).toBe("stowed");
      expect(p.toggles, p.name).toEqual({ device: "cable", needs: "lid" });
      expect(part(p.name.replace(/^stowed-/, "")).material, p.name).toBe(p.material);
    }
    // nothing else changes with it
    expect(BOX_PARTS.filter((p) => p.cable).length).toBe(2 * outParts().length);
  });

  it("stows it where the two paper rolls are missing: wound in wide loops from the board to the monitor, the plug on top", () => {
    const cable = part("stowed-power-cable");
    const out = part("power-cable");
    if (cable.kind !== "tube" || out.kind !== "tube") throw new Error("the cables are tubes");
    expect(cable.radius).toBe(out.radius);
    // the same cable: as long as when it is out, coming from the same hole
    expect(length(cable.points)).toBeGreaterThan(0.9 * length(out.points));
    expect(length(cable.points)).toBeLessThan(1.1 * length(out.points));
    expect(cable.points[0]).toEqual(out.points[0]);
    const rolls = BOX_PARTS.filter((p) => /^paper-roll-\d+$/.test(p.name)).map(partBounds);
    const lowerTop = Math.min(...rolls.map((b) => b.max.y));
    const upper = rolls.filter((b) => b.min.y > lowerTop - 0.01);
    const lastUpper = upper.sort((a, b) => b.max.x - a.max.x)[0];
    const upperTop = Math.max(...upper.map((b) => b.max.y));
    const front = innerFront();
    const wall = partBounds(part("side-right"));
    const monitor = cuboid("monitor");
    const lid = partBounds(part("lid"));
    const r = cable.radius;
    // the folded part: in the gap behind the monitor, right of the last upper roll
    const inRoom = (p: { x: number; z: number }): boolean => p.x < wall.min.x && p.z < monitor.position.z - 5;
    const folded = cable.points.filter((p) => inRoom(p) && p.y > lowerTop);
    for (const p of folded) {
      expect(p.x - r, "right of the last upper roll").toBeGreaterThan(lastUpper.max.x - 0.01);
      expect(p.x + r, "inside the right wall").toBeLessThan(wall.min.x + 0.01);
      expect(p.z - r, "in front of the board").toBeGreaterThan(front.max.z - 0.01);
      expect(p.y - r, "on top of the lower rolls").toBeGreaterThan(lowerTop - 0.01);
      expect(p.y + r, "below the lid").toBeLessThan(lid.min.y);
    }
    // the loops (the way in beside the monitor and the end into the plug left aside)
    const intoPlug = cable.points.slice(-3);
    const pile = folded.filter((p) => p.z < partBounds(monitor).min.z - r && !intoPlug.includes(p));
    // wound in wide loops across the whole gap: against the board on one side, nearly to the monitor on the other
    expect(Math.min(...pile.map((p) => p.z - r))).toBeCloseTo(front.max.z, 1);
    expect(Math.max(...pile.map((p) => p.z + r))).toBeGreaterThan(partBounds(monitor).min.z - 0.5);
    // its bends are wide: half circles from one side of the gap to the other, not tight folds
    const pileX = { min: Math.min(...pile.map((p) => p.x)), max: Math.max(...pile.map((p) => p.x)) };
    const middleZ = (Math.min(...pile.map((p) => p.z)) + Math.max(...pile.map((p) => p.z))) / 2;
    const bendDepth = Math.max(...pile.map((p) => p.z)) - Math.min(...pile.map((p) => p.z));
    const apex = pile.filter((p) => Math.abs(p.z - middleZ) < 0.3 && p.x > pileX.max - 0.3);
    expect(apex.length, "round end of the loops").toBeGreaterThan(3);
    const straight = pile.filter((p) => p.x < pileX.max - bendDepth / 2 - 0.1 && p.x > pileX.min + bendDepth / 2 + 0.1);
    expect(straight.length, "straight runs between the bends").toBeGreaterThan(10);
    // many turns of it, one on the other
    const pileTop = Math.max(...pile.map((p) => p.y + r));
    // (as many as let the plug on top keep clear of the slanted monitor)
    expect(pileTop - lowerTop).toBeGreaterThan(6 * 2 * r);
    // going to and fro: many runs across
    let turns = 0;
    for (let i = 2; i < folded.length; i++) {
      const a = folded[i - 1].x - folded[i - 2].x;
      const b = folded[i].x - folded[i - 1].x;
      if (a * b < 0) turns++;
    }
    expect(turns).toBeGreaterThanOrEqual(12);
    // not sinking into any roll (rolls lie along z)
    for (const p of cable.points) {
      for (const roll of BOX_PARTS.filter((q) => /^paper-roll-\d+$/.test(q.name))) {
        if (roll.kind !== "cylinder") continue;
        const b = partBounds(roll);
        if (p.z < b.min.z || p.z > b.max.z) continue;
        expect(Math.hypot(p.x - roll.position.x, p.y - roll.position.y), roll.name).toBeGreaterThan(
          roll.radius + r - 0.05,
        );
      }
    }
    // the lead: out of the box between the monitor and the right wall, outside along the wall to the hole
    const inGap = cable.points.filter(
      (p) => p.x > monitor.position.x + monitor.size.w / 2 && p.x < wall.min.x && p.z > monitor.position.z - 5,
    );
    expect(inGap.length, "through the gap beside the monitor").toBeGreaterThan(0);
    for (const p of inGap)
      expect(p.x - r, "beside the monitor").toBeGreaterThan(monitor.position.x + monitor.size.w / 2 - 0.01);
    const outside = cable.points.filter((p) => p.x - r > wall.max.x - 0.01);
    expect(outside.length, "outside along the wall").toBeGreaterThan(2);
    for (const p of outside) expect(p.x - r, "against the wall, not away from it").toBeLessThan(wall.max.x + 0.5);
    const board = partBounds(part("printer-side-board"));
    for (const p of outside.filter((q) => q.z + r > board.min.z && q.z - r < board.max.z)) {
      expect(p.y + r, "below the printer holder's board").toBeLessThan(board.min.y);
    }
    // where it crosses the wall's thickness, it goes round the slanted front edge, outside the wood
    const right = profile("side-right");
    const foot = right.outline[2];
    const topFront = right.outline[3];
    const slope = { z: topFront.z - foot.z, y: topFront.y - foot.y };
    const len = Math.hypot(slope.z, slope.y);
    const hole = (right.holes ?? [])[(right.holes ?? []).length - 1];
    const holeZ = hole.reduce((s, p) => s + p.z, 0) / hole.length;
    for (const p of cable.points.filter((q) => q.x + r > wall.min.x + 0.01 && q.x - r < wall.max.x - 0.01)) {
      if (Math.abs(p.z - holeZ) < 1) continue;
      // distance in front of the slanted edge (positive: outside the wood)
      const d = (slope.y * (p.z - foot.z) - slope.z * (p.y - foot.y)) / len;
      expect(d, "round the slanted edge").toBeGreaterThan(r - 0.05);
    }
    // nothing of it (cable or plug) runs into the tilted monitor
    const inMonitor = (q: { x: number; y: number; z: number }): boolean => {
      const t = monitor.tilt ?? 0;
      const dy = q.y - monitor.position.y;
      const dz = q.z - monitor.position.z;
      const ly = dy * Math.cos(t) + dz * Math.sin(t);
      const lz = -dy * Math.sin(t) + dz * Math.cos(t);
      return (
        Math.abs(q.x - monitor.position.x) < monitor.size.w / 2 &&
        Math.abs(ly) < monitor.size.h / 2 &&
        Math.abs(lz) < monitor.size.d / 2
      );
    };
    for (const p of cable.points) expect(inMonitor({ ...p, z: p.z + r }), "cable / monitor").toBe(false);
    // the plug lies on the lower rolls beside the pile, its cable end where the cable ends
    const plug = stowedParts().filter((p) => p.name !== "stowed-power-cable");
    for (const p of plug) {
      const b = partBounds(p);
      for (const x of [b.min.x, b.max.x])
        for (const y of [b.min.y, b.max.y])
          for (const z of [b.min.z, b.max.z]) expect(inMonitor({ x, y, z }), `${p.name} / monitor`).toBe(false);
      expect(b.min.z, `${p.name} / board`).toBeGreaterThan(front.max.z);
      expect(b.min.x, `${p.name} / upper roll`).toBeGreaterThan(lastUpper.max.x);
      // not lying in the cable (but for where the cable goes into it)
      for (const q of cable.points.slice(0, -3)) {
        const inside =
          q.x > b.min.x - r + 0.05 &&
          q.x < b.max.x + r - 0.05 &&
          q.y > b.min.y - r + 0.05 &&
          q.y < b.max.y + r - 0.05 &&
          q.z > b.min.z - r + 0.05 &&
          q.z < b.max.z + r - 0.05;
        expect(inside, `${p.name} / cable`).toBe(false);
      }
    }
    // the plug lies on top of the pile: resting on it with at least one of its parts, nearly as high as the wood
    const rests = plug.map((p) => {
      const b = partBounds(p);
      const under = pile.filter(
        (q) => q.x > b.min.x - r && q.x < b.max.x + r && q.z > b.min.z - r && q.z < b.max.z + r,
      );
      return under.length ? b.min.y - Math.max(...under.map((q) => q.y + r)) : Infinity;
    });
    expect(Math.min(...rests)).toBeCloseTo(0, 5);
    const plugTop = Math.max(...plug.map((p) => partBounds(p).max.y));
    // above the upper rolls, as high as lets its hood keep clear of the back of the slanted monitor
    expect(plugTop).toBeGreaterThan(upperTop);
    const higher = plug.map((p) => {
      const b = partBounds(p);
      return { ...b, min: { ...b.min, y: b.min.y + 2 * r }, max: { ...b.max, y: b.max.y + 2 * r } };
    });
    const corners = higher.flatMap((b) =>
      [b.min.x, b.max.x].flatMap((x) =>
        [b.min.y, b.max.y].flatMap((y) => [b.min.z, b.max.z].map((z) => ({ x, y, z }))),
      ),
    );
    expect(corners.some(inMonitor), "one more turn and it would run into the monitor").toBe(true);
    const last = cable.points[cable.points.length - 1];
    expect(Math.abs(last.x - partBounds(part("stowed-power-plug-relief")).max.x)).toBeLessThan(0.5);
  });

  it("moves it in and out: from where it lies out to where it lies stowed, the cable staying in its hole and its plug", () => {
    const out = part("power-cable");
    const stowedCable = part("stowed-power-cable");
    if (out.kind !== "tube" || stowedCable.kind !== "tube") throw new Error("the cables are tubes");
    const plugShift = {
      x: part("stowed-power-plug").position.x - part("power-plug").position.x,
      y: part("stowed-power-plug").position.y - part("power-plug").position.y,
      z: part("stowed-power-plug").position.z - part("power-plug").position.z,
    };
    const near = (
      a: { x: number; y: number; z: number },
      b: { x: number; y: number; z: number },
      label: string,
    ): void => {
      for (const axis of ["x", "y", "z"] as const) expect(a[axis], `${label} ${axis}`).toBeCloseTo(b[axis], 5);
    };
    const start = powerCableAt(0);
    const end = powerCableAt(1);
    near(start.plug, { x: 0, y: 0, z: 0 }, "plug at the start");
    near(end.plug, plugShift, "plug at the end");
    near(start.points[start.points.length - 1], out.points[out.points.length - 1], "out: into the plug");
    near(end.points[end.points.length - 1], stowedCable.points[stowedCable.points.length - 1], "stowed: into the plug");
    const count = start.points.length;
    expect(count).toBeGreaterThan(100);
    const holder = BOX_PARTS.filter((p) => p.movesWithHolder && p.printer !== "open").map((p) => ({
      name: p.name,
      b: partBounds(p),
    }));
    const wall = partBounds(part("side-right"));
    const right = profile("side-right");
    const foot = right.outline[2];
    const topFront = right.outline[3];
    const slope = { z: topFront.z - foot.z, y: topFront.y - foot.y };
    const len = Math.hypot(slope.z, slope.y);
    const hole = (right.holes ?? [])[(right.holes ?? []).length - 1];
    const holeZ = hole.reduce((s, p) => s + p.z, 0) / hole.length;
    const plugParts = outParts().filter((p) => p.name !== "power-cable");
    const r = out.radius;
    // what runs into something, collected (one check per case would take too long for all the points)
    const hits: string[] = [];
    for (let p = 0; p <= 1.0001; p += 0.02) {
      const { points, plug } = powerCableAt(p);
      expect(points.length, `${p}`).toBe(count);
      // out of the same hole, and into the plug wherever it is
      near(points[0], out.points[0], `${p} hole`);
      const into = out.points[out.points.length - 1];
      near(points[points.length - 1], { x: into.x + plug.x, y: into.y + plug.y, z: into.z + plug.z }, `${p} plug`);
      points.forEach((q, i) => {
        // in one piece
        if (i > 0) {
          const d = Math.hypot(q.x - points[i - 1].x, q.y - points[i - 1].y, q.z - points[i - 1].z);
          if (d >= 30) hits.push(`${p} gap at ${i}`);
        }
        // not through the printer's holder (hanging on the box)
        for (const { name, b } of holder) {
          const inHolder =
            q.x + r > b.min.x + 0.01 &&
            q.x - r < b.max.x - 0.01 &&
            q.y + r > b.min.y + 0.01 &&
            q.y - r < b.max.y - 0.01 &&
            q.z + r > b.min.z + 0.01 &&
            q.z - r < b.max.z - 0.01;
          if (inHolder) hits.push(`${p} ${name} at ${i}`);
        }
        // through the right wall only in its hole: else over its top or round its slanted front edge
        // (lying against its outside, rounded through its points, it may touch it by a hair)
        if (q.x + r > wall.min.x + 0.05 && q.x - r < wall.max.x - 0.05 && Math.abs(q.z - holeZ) >= 1) {
          const d = (slope.y * (q.z - foot.z) - slope.z * (q.y - foot.y)) / len;
          if (!(q.y - r > wall.max.y - 0.05 || d > r - 0.05)) hits.push(`${p} wall at ${i}`);
        }
      });
      // the plug neither through the holder nor through the wall
      for (const part of plugParts) {
        const b = partBounds(part);
        const at = {
          min: { x: b.min.x + plug.x, y: b.min.y + plug.y, z: b.min.z + plug.z },
          max: { x: b.max.x + plug.x, y: b.max.y + plug.y, z: b.max.z + plug.z },
        };
        const overlaps = (o: typeof at): boolean =>
          at.min.x < o.max.x - 0.01 &&
          at.max.x > o.min.x + 0.01 &&
          at.min.y < o.max.y - 0.01 &&
          at.max.y > o.min.y + 0.01 &&
          at.min.z < o.max.z - 0.01 &&
          at.max.z > o.min.z + 0.01;
        for (const { name, b: h } of holder) if (overlaps(h)) hits.push(`${p} ${part.name} / ${name}`);
        if (overlaps(wall)) hits.push(`${p} ${part.name} / wall`);
      }
    }
    expect(hits).toEqual([]);
    // half way it is up over the walls
    const half = powerCableAt(0.5);
    expect(half.plug.y + partBounds(part("power-plug")).min.y).toBeGreaterThan(wall.max.y);
  });
});

describe("printer holder stowed", () => {
  const holderParts = (): BoxPart[] => BOX_PARTS.filter((p) => p.movesWithHolder);
  /**
   * Bounds of a part once the holder is stowed (its corners turned and moved).
   *
   * @param p - the part
   * @returns the bounds
   */
  const stowed = (p: BoxPart): ReturnType<typeof partBounds> => {
    const b = partBounds(p);
    const corners = [b.min.x, b.max.x].flatMap((x) =>
      [b.min.y, b.max.y].flatMap((y) => [b.min.z, b.max.z].map((z) => stowedHolderPoint({ x, y, z }))),
    );
    return {
      min: {
        x: Math.min(...corners.map((c) => c.x)),
        y: Math.min(...corners.map((c) => c.y)),
        z: Math.min(...corners.map((c) => c.z)),
      },
      max: {
        x: Math.max(...corners.map((c) => c.x)),
        y: Math.max(...corners.map((c) => c.y)),
        z: Math.max(...corners.map((c) => c.z)),
      },
    };
  };
  const overlaps = (a: ReturnType<typeof partBounds>, b: ReturnType<typeof partBounds>): boolean =>
    a.min.x < b.max.x - 0.01 &&
    a.max.x > b.min.x + 0.01 &&
    a.min.y < b.max.y - 0.01 &&
    a.max.y > b.min.y + 0.01 &&
    a.min.z < b.max.z - 0.01 &&
    a.max.z > b.min.z + 0.01;

  it("moves the printer, its holder's boards and brackets and the NFC reader together; the boards stow it, with the lid open", () => {
    for (const name of [
      "printer-side-board",
      "printer-board",
      "printer-sign",
      "nfc-reader",
      "nfc-cable",
      "holder-bracket-1",
    ]) {
      expect(part(name).movesWithHolder, name).toBe(true);
    }
    for (const name of ["printer-side-board", "printer-board", "printer-sign"]) {
      expect(part(name).toggles, name).toEqual({ device: "holder", needs: "lid" });
    }
    // the printer does not open while it is stowed
    const printerToggles = BOX_PARTS.filter((p) => p.toggles?.device === "printer");
    expect(printerToggles.length).toBeGreaterThan(0);
    for (const p of printerToggles) expect(p.toggles?.blockedBy, p.name).toBe("holder");
    // nothing else moves with it (the screws joining its boards do)
    for (const p of BOX_PARTS.filter((q) => q.movesWithHolder)) {
      expect(p.name, p.name).toMatch(/^(printer-|nfc-|holder-bracket|holder-screw)/);
    }
    // the sleeve has its own way when it is stowed
    expect(part("cable-sleeve").holder).toBe("mounted");
    expect(part("stowed-cable-sleeve").holder).toBe("stowed");
    expect(HOLDER_STOW.turn).toBeCloseTo(Math.PI / 2, 5);
  });

  it("stows it in the room on the right turned a quarter turn, its brackets hooked flush into the board's notches", () => {
    const divider = partBounds(part("inner-divider"));
    const wall = partBounds(part("side-right"));
    const back = partBounds(part("back-wall"));
    const front = innerFront();
    const lid = partBounds(part("lid"));
    const drawerTop = partBounds(part("drawer")).max.y;
    const sheet = cuboid("holder-bracket-1").size.h;
    // the printer goes in closed
    for (const p of holderParts().filter((q) => q.printer !== "open")) {
      const b = stowed(p);
      expect(b.min.x, p.name).toBeGreaterThan(divider.max.x - 0.01);
      expect(b.max.x, p.name).toBeLessThan(wall.min.x + 0.01);
      expect(b.min.z, p.name).toBeGreaterThan(back.max.z - 0.01);
      expect(b.max.z, p.name).toBeLessThan(front.max.z + sheet + 0.01);
      expect(b.min.y, p.name).toBeGreaterThan(drawerTop - 0.01);
      // (the NFC reader's raised panel and print stand a fraction of a millimeter above the boards; the lid rests on them)
      expect(b.max.y, p.name).toBeLessThan(lid.min.y + 0.1);
    }
    // its side board against the back of the board towards the monitor, its back end against the divider
    const side = stowed(part("printer-side-board"));
    expect(side.max.z).toBeCloseTo(front.min.z, 5);
    // its back end a sleeve's width from the divider, its front end just short of the right wall
    const sleeve = part("cable-sleeve");
    if (sleeve.kind !== "tube") throw new Error("the sleeve is a tube");
    expect(stowed(part("printer-sign")).min.x - divider.max.x).toBeGreaterThan(2 * sleeve.radius);
    expect(wall.min.x - side.max.x).toBeLessThan(0.3);
    // the brackets lie flush in the notches, their hooks down in front of the board
    const notches = innerFrontNotches();
    [1, 2].forEach((n, i) => {
      const leg = stowed(part(`holder-bracket-${n}`));
      expect(leg.min.x, `bracket ${n}`).toBeCloseTo(notches[i].from, 5);
      expect(leg.max.x, `bracket ${n}`).toBeCloseTo(notches[i].to, 5);
      expect(leg.max.y, `bracket ${n}`).toBeCloseTo(lid.min.y, 5);
      expect(leg.max.z, `bracket ${n}`).toBeCloseTo(front.max.z, 5);
      const hook = stowed(part(`holder-bracket-hook-${n}`));
      expect(hook.min.z, `hook ${n}`).toBeCloseTo(front.max.z, 5);
    });
    // it runs into nothing in the box: its wood, the rolls, the stowed power cable's plug
    const fixed = BOX_PARTS.filter(
      (p) =>
        !p.movesWithHolder &&
        !p.swingsWithLid &&
        p.kind !== "tube" &&
        p.display !== "lid" &&
        p.cable !== "out" &&
        p.holder === undefined &&
        (isWood(p) || p.material === "paper" || p.name.startsWith("stowed-power-plug")),
    );
    for (const p of holderParts().filter((q) => q.printer !== "open" && q.kind !== "tube")) {
      const b = stowed(p);
      for (const other of fixed) {
        // (a bracket's leg lies in its notch of the board towards the monitor: there the board ends at the notch's floor)
        const inNotch = other.name === "inner-front" && /^holder-bracket-\d+$/.test(p.name);
        const whole = partBounds(other);
        const room = inNotch ? { ...whole, max: { ...whole.max, y: notches[0].floor } } : whole;
        expect(overlaps(b, room), `${p.name} / ${other.name}`).toBe(false);
      }
    }
  });

  it("leads the cable sleeve, with the holder stowed, up between the divider and the holder and over the divider into the shelf's notch", () => {
    const mounted = part("cable-sleeve");
    const sleeve = part("stowed-cable-sleeve");
    if (mounted.kind !== "tube" || sleeve.kind !== "tube") throw new Error("the sleeves are tubes");
    expect(sleeve.radius).toBe(mounted.radius);
    // from the printer's connectors, where they are once it is stowed, to the same end in the shelf
    const first = stowedHolderPoint(mounted.points[0]);
    expect(sleeve.points[0].x).toBeCloseTo(first.x, 5);
    expect(sleeve.points[0].y).toBeCloseTo(first.y, 5);
    expect(sleeve.points[0].z).toBeCloseTo(first.z, 5);
    expect(sleeve.points[sleeve.points.length - 1]).toEqual(mounted.points[mounted.points.length - 1]);
    // up the gap between the divider and the stowed holder's back end (its rental sign)
    const sign = stowed(part("printer-sign"));
    const divider = partBounds(part("inner-divider"));
    const r = sleeve.radius;
    const inGap = sleeve.points.filter((p) => p.x > divider.max.x && p.x < sign.min.x);
    expect(inGap.length).toBeGreaterThan(2);
    expect(Math.max(...inGap.map((p) => p.y)) - Math.min(...inGap.map((p) => p.y))).toBeGreaterThan(9);
    for (const p of inGap) {
      expect(p.x - r, "clear of the divider").toBeGreaterThan(divider.max.x - 0.01);
      expect(p.x + r, "clear of the holder").toBeLessThan(sign.min.x + 0.01);
    }
    // through no wood but the shelf's notch it goes down through
    const wood = BOX_PARTS.filter(
      (p) => isWood(p) && !p.swingsWithLid && !p.movesWithHolder && p.name !== "inner-shelf",
    ).map((p) => ({ name: p.name, b: partBounds(p) }));
    for (const p of sleeve.points) {
      for (const { name, b } of wood) {
        const inside =
          p.x > b.min.x + 0.01 &&
          p.x < b.max.x - 0.01 &&
          p.y > b.min.y + 0.01 &&
          p.y < b.max.y - 0.01 &&
          p.z > b.min.z + 0.01 &&
          p.z < b.max.z - 0.01;
        expect(inside, name).toBe(false);
      }
    }
  });
});

describe("printer holder moving in and out", () => {
  /**
   * Bounds of the holder's parts (closed printer) in a pose: turned about the upright axis, then moved.
   *
   * @param pose - the pose
   * @returns the bounds
   */
  const holderIn = (pose: ReturnType<typeof holderPose>): ReturnType<typeof partBounds> => {
    const corners = BOX_PARTS.filter((p) => p.movesWithHolder && p.printer !== "open").flatMap((p) => {
      const b = partBounds(p);
      return [b.min.x, b.max.x].flatMap((x) =>
        [b.min.y, b.max.y].flatMap((y) =>
          [b.min.z, b.max.z].map((z) => ({
            x: x * Math.cos(pose.turn) + z * Math.sin(pose.turn) + pose.offset.x,
            y: y + pose.offset.y,
            z: -x * Math.sin(pose.turn) + z * Math.cos(pose.turn) + pose.offset.z,
          })),
        ),
      );
    });
    return {
      min: {
        x: Math.min(...corners.map((c) => c.x)),
        y: Math.min(...corners.map((c) => c.y)),
        z: Math.min(...corners.map((c) => c.z)),
      },
      max: {
        x: Math.max(...corners.map((c) => c.x)),
        y: Math.max(...corners.map((c) => c.y)),
        z: Math.max(...corners.map((c) => c.z)),
      },
    };
  };

  it("starts hanging on the box and ends stowed", () => {
    const start = holderPose(0);
    expect(start.turn).toBe(0);
    expect(start.offset).toEqual({ x: 0, y: 0, z: 0 });
    const end = holderPose(1);
    expect(end.turn).toBeCloseTo(HOLDER_STOW.turn, 10);
    for (const axis of ["x", "y", "z"] as const) expect(end.offset[axis]).toBeCloseTo(HOLDER_STOW.offset[axis], 10);
  });

  it("lifts it up first, then moves it over the room, turns it there, then lowers it", () => {
    const top = partBounds(part("side-right")).max.y;
    const end = holderIn(holderPose(1));
    const middle = (b: ReturnType<typeof partBounds>): { x: number; z: number } => ({
      x: (b.min.x + b.max.x) / 2,
      z: (b.min.z + b.max.z) / 2,
    });
    // lifted: not yet turned, its bottom above the walls
    const lifted = holderPose(0.25);
    expect(lifted.turn).toBeCloseTo(0, 5);
    expect(holderIn(lifted).min.y).toBeGreaterThan(top);
    // over the room, not yet turned, still up there
    const over = holderPose(0.5);
    expect(over.turn).toBeCloseTo(0, 5);
    const o = holderIn(over);
    expect(o.min.y).toBeGreaterThan(top);
    expect(middle(o).x).toBeCloseTo(middle(end).x, 5);
    expect(middle(o).z).toBeCloseTo(middle(end).z, 5);
    // turned there, over the box, still up there
    const turned = holderPose(0.75);
    expect(turned.turn).toBeCloseTo(HOLDER_STOW.turn, 5);
    const tu = holderIn(turned);
    expect(tu.min.y).toBeGreaterThan(top);
    expect(tu.min.x).toBeCloseTo(end.min.x, 5);
    expect(tu.min.z).toBeCloseTo(end.min.z, 5);
    // all the way between, above the walls
    for (let p = 0.25; p <= 0.75; p += 0.05) expect(holderIn(holderPose(p)).min.y, `${p}`).toBeGreaterThan(top);
    // and down step by step
    expect(holderIn(holderPose(0.9)).min.y).toBeGreaterThan(end.min.y);
    expect(holderIn(holderPose(0.9)).min.y).toBeLessThan(tu.min.y);
  });

  it("moves the cable sleeve with it: from the printer's connectors to its end in the shelf, the same at either end", () => {
    const mounted = part("cable-sleeve");
    const stowedSleeve = part("stowed-cable-sleeve");
    if (mounted.kind !== "tube" || stowedSleeve.kind !== "tube") throw new Error("the sleeves are tubes");
    // at either end the sleeve shown standing still
    for (const [p, still] of [
      [0, mounted.points],
      [1, stowedSleeve.points],
    ] as const) {
      const points = sleevePathAt(p);
      expect(points.length).toBe(still.length);
      points.forEach((q, i) => {
        for (const axis of ["x", "y", "z"] as const)
          expect(q[axis], `${p} at ${i} ${axis}`).toBeCloseTo(still[i][axis], 5);
      });
    }
    const connector = mounted.points[0];
    const end = mounted.points[mounted.points.length - 1];
    for (let p = 0; p <= 1.0001; p += 0.05) {
      const points = sleevePathAt(p);
      expect(points.length, `${p}`).toBe(mounted.points.length);
      // its first point stays at the moving printer's connectors
      const pose = holderPose(p);
      const at = {
        x: connector.x * Math.cos(pose.turn) + connector.z * Math.sin(pose.turn) + pose.offset.x,
        y: connector.y + pose.offset.y,
        z: -connector.x * Math.sin(pose.turn) + connector.z * Math.cos(pose.turn) + pose.offset.z,
      };
      for (const axis of ["x", "y", "z"] as const) expect(points[0][axis], `${p} ${axis}`).toBeCloseTo(at[axis], 5);
      // its end stays in the shelf
      expect(points[points.length - 1], `${p}`).toEqual(end);
      // in one piece: no stretch between two points longer than the box is wide
      for (let i = 1; i < points.length; i++) {
        const d = Math.hypot(
          points[i].x - points[i - 1].x,
          points[i].y - points[i - 1].y,
          points[i].z - points[i - 1].z,
        );
        expect(d, `${p} at ${i}`).toBeLessThan(45);
      }
    }
  });
});

describe("spare paper rolls", () => {
  it("keeps 58 mm paper rolls behind the monitor: five side by side, three more on top from the left", () => {
    const rolls = BOX_PARTS.filter((p) => /^paper-roll-\d+$/.test(p.name));
    expect(rolls).toHaveLength(8);
    const front = innerFront();
    // the lower row lies on the monitor stand's foot, which reaches back under the rolls, raised by
    // the mains cable running under them
    const mains = part("mains-inside");
    if (mains.kind !== "tube") throw new Error("the mains cable inside is no tube");
    const floor = partBounds(part("monitor-stand-base")).max.y + 2 * mains.radius;
    const left = partBounds(part("side-left")).max.x;
    const right = partBounds(part("side-right")).min.x;
    for (const roll of rolls) {
      if (roll.kind !== "cylinder") throw new Error(`${roll.name} is not a cylinder`);
      expect(roll.material, roll.name).toBe("paper");
      expect(roll.axis ?? "z", roll.name).toBe("z");
      // 58 mm wide, 80 mm across
      expect(roll.length, roll.name).toBeGreaterThan(5.6);
      expect(roll.length, roll.name).toBeLessThanOrEqual(5.8);
      expect(roll.radius * 2, roll.name).toBeCloseTo(8, 0);
      // always there, whether the lid is open or not
      expect(roll.lid, roll.name).toBeUndefined();
      const b = partBounds(roll);
      expect(b.min.z, roll.name).toBeGreaterThanOrEqual(front.max.z - 0.01);
      // its front end stays behind the slanted monitor, at the roll's own height
      for (const y of [b.min.y, b.max.y])
        expect(inMonitor({ x: roll.position.x, y, z: b.max.z }), roll.name).toBe(false);
      expect(b.min.x, roll.name).toBeGreaterThanOrEqual(left);
      expect(b.max.x, roll.name).toBeLessThanOrEqual(right);
    }
    const lower = rolls.filter((r) => Math.abs(partBounds(r).min.y - floor) < 0.01);
    const upper = rolls.filter((r) => !lower.includes(r));
    expect(lower).toHaveLength(5);
    expect(upper).toHaveLength(3);
    const lowerTop = Math.max(...lower.map((r) => partBounds(r).max.y));
    for (const roll of upper) expect(partBounds(roll).min.y, roll.name).toBeCloseTo(lowerTop, 5);
    // on top, the three places from the left; the two on the right stay free for the power cable
    const lowerX = lower.map((r) => r.position.x).sort((a, b) => a - b);
    const upperX = upper.map((r) => r.position.x).sort((a, b) => a - b);
    upperX.forEach((x, i) => expect(x).toBeCloseTo(lowerX[i], 5));
  });
});

describe("modelBounds", () => {
  it("encloses every part and starts at the floor", () => {
    const bounds = modelBounds(BOX_PARTS);
    expect(bounds.min.y).toBeCloseTo(0);
    for (const p of BOX_PARTS) {
      const b = partBounds(p);
      expect(b.max.x, p.name).toBeLessThanOrEqual(bounds.max.x);
      expect(b.min.x, p.name).toBeGreaterThanOrEqual(bounds.min.x);
      expect(b.max.y, p.name).toBeLessThanOrEqual(bounds.max.y);
    }
  });
});
