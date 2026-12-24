/**
 * Tests for the NFC wristband standing beside the smartphone (debug tools only).
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import {
  BOX_PARTS,
  KITCHEN_PRINTER_PARTS,
  modelBounds,
  partBounds,
  SMARTPHONE_PARTS,
  WRISTBAND_PARTS,
  type BoxPart,
} from "./box-model";
import { infoDeviceOf } from "./part-info";

describe("the NFC wristband", () => {
  const find = (name: string): BoxPart => {
    const found = WRISTBAND_PARTS.find((part) => part.name === `wristband-${name}`);
    if (!found) throw new Error(`no ${name}`);
    return found;
  };
  const all = modelBounds(WRISTBAND_PARTS);

  it("is kept apart from the box's parts, so only the debug tools draw it, and has an info card", () => {
    const names = new Set([...BOX_PARTS, ...KITCHEN_PRINTER_PARTS, ...SMARTPHONE_PARTS].map((part) => part.name));
    for (const part of WRISTBAND_PARTS) {
      expect(names.has(part.name)).toBe(false);
      expect(infoDeviceOf(part.name)).toBe("wristband");
    }
  });

  it("stands on the ground right beside the smartphone, clear of everything else there", () => {
    const phone = modelBounds(SMARTPHONE_PARTS);
    const kitchen = modelBounds(KITCHEN_PRINTER_PARTS);
    expect(all.min.y).toBeCloseTo(0, 5);
    expect(all.min.x - phone.max.x).toBeGreaterThan(2.4);
    expect(all.min.x - phone.max.x).toBeLessThan(3);
    expect(all.max.x).toBeLessThan(kitchen.min.x);
    expect((all.min.z + all.max.z) / 2).toBeCloseTo((phone.min.z + phone.max.z) / 2, 0);
    const near = BOX_PARTS.filter((part) => {
      const b = partBounds(part);
      return (
        b.max.x > all.min.x && b.min.x < all.max.x && b.max.z > all.min.z && b.min.z < all.max.z && b.min.y < all.max.y
      );
    });
    expect(near.map((part) => part.name)).toEqual([]);
  });

  it("is a round closed band of black silicone, thicker and wider at the pad with the green mark, thinning out from there", () => {
    const band = WRISTBAND_PARTS.filter((part) => /^wristband-band-\d+$/.test(part.name));
    expect(band).toHaveLength(96);
    // 23.5 cm long, closed in its fourth hole: 0.8 cm from the stud to its one end, 1 + 3 * 0.8 cm from the hole
    // to the other, so 19.3 cm round in the band's middle
    const radius = (23.5 - 0.8 - 3.4) / (2 * Math.PI) + 0.15;
    const sizes = band.map((part) => {
      if (part.kind !== "flat") throw new Error("the band is made of flat pieces");
      expect(part.material).toBe("rubber");
      const [outer, , , inner] = part.outline;
      // round: its inside everywhere as far from its middle
      expect(Math.hypot(inner.x, inner.z)).toBeCloseTo(radius - 0.3, 5);
      return { thick: Math.hypot(outer.x, outer.z) - Math.hypot(inner.x, inner.z), wide: part.thickness, z: outer.z };
    });
    const front = sizes.reduce((best, size) => (size.z > best.z ? size : best));
    const rear = sizes.reduce((best, size) => (size.z < best.z ? size : best));
    expect(front.thick).toBeCloseTo(0.7, 5);
    expect(front.wide).toBeCloseTo(1.9, 5);
    expect(rear.thick).toBeCloseTo(0.3, 5);
    expect(rear.wide).toBeCloseTo(1.4, 5);
    // (in between it is in between: a gentle change, no step)
    expect(sizes.some((size) => size.thick > 0.4 && size.thick < 0.65 && size.wide > 1.5 && size.wide < 1.8)).toBe(
      true,
    );
    for (const size of sizes) {
      expect(size.thick).toBeGreaterThanOrEqual(0.3 - 1e-9);
      expect(size.thick).toBeLessThanOrEqual(0.7 + 1e-9);
    }
    // the pad at its full size for 4 cm
    const full = sizes.filter((size) => size.wide > 1.89);
    expect((full.length * 2 * Math.PI * radius) / 96).toBeGreaterThan(3.2);
    expect((full.length * 2 * Math.PI * radius) / 96).toBeLessThan(4.6);
    // the green lines lie on the pad's outside, round the ring's front
    const lines = WRISTBAND_PARTS.filter((part) => part.material === "wristbandMark");
    expect(lines.map((part) => part.name)).toEqual([
      "wristband-frame",
      "wristband-bow-left-1",
      "wristband-bow-left-2",
      "wristband-bow-right-1",
      "wristband-bow-right-2",
    ]);
    for (const line of lines) {
      if (line.kind !== "tube") throw new Error("a green line is a cord");
      for (const p of line.points) {
        expect(Math.hypot(p.x, p.z)).toBeGreaterThan(radius + 0.15);
        expect(p.z).toBeGreaterThan(1.5);
        expect(Math.abs(p.y)).toBeLessThan(0.95);
      }
    }
  });

  it("is closed at the back: the stud in the fourth of eight holes, the end with the loop lying over the other", () => {
    const ring = modelBounds(WRISTBAND_PARTS.filter((part) => /^wristband-band-\d+$/.test(part.name)));
    const stud = partBounds(find("stud"));
    expect(find("stud").material).toBe("chrome");
    expect(stud.max.x - stud.min.x).toBeCloseTo(0.9, 5);
    expect(stud.max.z).toBeLessThan(ring.min.z + 0.01);
    expect((stud.min.x + stud.max.x) / 2).toBeCloseTo((ring.min.x + ring.max.x) / 2, 5);
    // seven holes show (the stud is in the eighth): three towards the band's end, four on the other side
    const holes = WRISTBAND_PARTS.filter((part) => part.name.startsWith("wristband-hole-")).map(partBounds);
    expect(holes).toHaveLength(7);
    const middle = (stud.min.x + stud.max.x) / 2;
    const sides = holes.map((hole) => Math.sign((hole.min.x + hole.max.x) / 2 - middle));
    expect([sides.filter((side) => side < 0).length, sides.filter((side) => side > 0).length].sort()).toEqual([3, 4]);
    expect(WRISTBAND_PARTS.filter((part) => part.name.startsWith("wristband-strap-")).length).toBeGreaterThan(4);
    // the loop: higher than the band there, and round it
    const loop = find("loop");
    if (loop.kind !== "flat") throw new Error("the loop is a flat piece");
    expect(loop.thickness).toBeCloseTo(1.9, 5);
    expect(all.min.y).toBeCloseTo(0, 5);
    expect(all.max.y).toBeCloseTo(1.9, 5);
  });
});
