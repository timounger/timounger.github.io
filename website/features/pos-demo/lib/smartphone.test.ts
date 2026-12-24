/**
 * Tests for the smartphone lying beside the cash box (debug tools only).
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import {
  BOX_OUTLINE,
  BOX_PARTS,
  KITCHEN_PRINTER_PARTS,
  modelBounds,
  partBounds,
  SMARTPHONE_PARTS,
  type BoxPart,
} from "./box-model";

describe("the smartphone", () => {
  const find = (name: string): BoxPart => {
    const found = SMARTPHONE_PARTS.find((part) => part.name === `smartphone-${name}`);
    if (!found) throw new Error(`no ${name}`);
    return found;
  };
  const all = modelBounds(SMARTPHONE_PARTS);

  it("is kept apart from the box's parts, so only the debug tools draw it", () => {
    const names = new Set([...BOX_PARTS, ...KITCHEN_PRINTER_PARTS].map((part) => part.name));
    for (const part of SMARTPHONE_PARTS) expect(names.has(part.name)).toBe(false);
  });

  it("lies flat on the ground right of the cash box, near it, between it and the kitchen printer", () => {
    const kitchen = modelBounds(KITCHEN_PRINTER_PARTS);
    expect(all.min.y).toBeCloseTo(0, 5);
    expect(all.max.y).toBeCloseTo(1.15, 5);
    expect(all.max.x - all.min.x).toBeCloseTo(7.7, 0);
    expect(all.max.z - all.min.z).toBeCloseTo(15.7, 1);
    // as far from the box as the card terminal on the other side
    const sumup = modelBounds(BOX_PARTS.filter((part) => part.name.startsWith("sumup-cradle")));
    expect(partBounds(find("case")).min.x - BOX_OUTLINE.halfWidth).toBeCloseTo(-BOX_OUTLINE.halfWidth - sumup.max.x, 1);
    expect(all.max.x).toBeLessThan(kitchen.min.x - 15);
    // clear of everything else on the ground there (the power cable's coil, the plug)
    const near = BOX_PARTS.filter((part) => {
      const b = partBounds(part);
      return (
        b.max.x > all.min.x && b.min.x < all.max.x && b.max.z > all.min.z && b.min.z < all.max.z && b.min.y < all.max.y
      );
    });
    expect(near.map((part) => part.name)).toEqual([]);
  });

  it("has a dark glass in a rubber case with a raised edge, keys in its right side, and its sockets in the lower end", () => {
    const [phone, glass, rim] = ["case", "glass", "rim"].map((name) => partBounds(find(name)));
    expect(find("case").material).toBe("rubber");
    expect(find("glass").material).toBe("phoneGlass");
    expect(glass.min.x - phone.min.x).toBeCloseTo(0.3, 5);
    expect(rim.max.y).toBeGreaterThan(glass.max.y);
    expect(partBounds(find("front-camera")).min.z).toBeLessThan(glass.min.z + 1);
    for (const n of [1, 2]) expect(partBounds(find(`key-${n}`)).min.x).toBeCloseTo(phone.max.x, 5);
    expect(partBounds(find("key-1")).max.z).toBeLessThan(partBounds(find("key-2")).min.z);
    for (const name of ["usb", "slot-1", "slot-2"]) expect(partBounds(find(name)).min.z).toBeCloseTo(phone.max.z, 5);
    // underneath, near its top: the camera's bar with two lenses, and the flash
    const camera = partBounds(find("camera"));
    expect(camera.max.y).toBeLessThanOrEqual(phone.min.y + 1e-9);
    expect(camera.max.z).toBeLessThan(phone.min.z + 4);
    for (const n of [1, 2]) expect(partBounds(find(`lens-${n}`)).min.x).toBeGreaterThan(camera.min.x);
  });
});
