/**
 * Unit tests for the direction of the wood's grain and where it shows.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { BOX_PARTS, type BoxPart } from "./box-model";
import { cutAcrossGrain, grainAxis, varnished } from "./wood-grain";

/**
 * Finds a part by name.
 *
 * @param name - the part's name
 * @returns the part
 */
function part(name: string): BoxPart {
  const found = BOX_PARTS.find((p) => p.name === name);
  if (!found) throw new Error(`part "${name}" missing`);
  return found;
}

describe("grainAxis", () => {
  it("runs the grain up the standing boards of the box and the holder", () => {
    for (const name of ["side-left", "side-right", "back-wall", "inner-front", "printer-board", "printer-side-board"]) {
      expect(grainAxis(part(name)), name).toBe("y");
    }
  });

  it("runs the grain from front to back on the lying boards", () => {
    for (const name of ["lid", "middle-board"]) expect(grainAxis(part(name)), name).toBe("z");
  });

  it("runs the grain along the foot battens, along the shelf and up the divider, as given", () => {
    for (const name of ["foot-front", "foot-back", "inner-shelf", "inner-shelf-edge"]) {
      expect(grainAxis(part(name)), name).toBe("x");
    }
    expect(grainAxis(part("inner-divider"))).toBe("y");
    // the strip on top of the board towards the monitor is the same upright board
    expect(grainAxis(part("inner-front-top-1"))).toBe("y");
  });
});

describe("varnished", () => {
  it("has the varnish on top and on the four edges, not underneath", () => {
    expect(varnished({ x: 0, y: 1, z: 0 })).toBe(true);
    for (const side of [
      { x: 1, y: 0, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0, y: 0, z: -1 },
    ]) {
      expect(varnished(side), JSON.stringify(side)).toBe(true);
    }
    expect(varnished({ x: 0, y: -1, z: 0 })).toBe(false);
  });
});

describe("cutAcrossGrain", () => {
  const half = Math.SQRT1_2;

  it("shows no grain where the wood is cut across it, square or at 45 degrees", () => {
    expect(cutAcrossGrain({ x: 0, y: 1, z: 0 }, "y")).toBe(true);
    expect(cutAcrossGrain({ x: 0, y: -1, z: 0 }, "y")).toBe(true);
    expect(cutAcrossGrain({ x: 0, y: half, z: half }, "y")).toBe(true);
    expect(cutAcrossGrain({ x: 0, y: 0, z: 1 }, "z")).toBe(true);
  });

  it("shows the grain on faces that run along it", () => {
    expect(cutAcrossGrain({ x: 1, y: 0, z: 0 }, "y")).toBe(false);
    expect(cutAcrossGrain({ x: 0, y: 0, z: 1 }, "y")).toBe(false);
    expect(cutAcrossGrain({ x: 0, y: 1, z: 0 }, "z")).toBe(false);
  });
});
