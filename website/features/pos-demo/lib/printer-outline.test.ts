/**
 * Unit tests for the traced outline data of the receipt printer.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { PRINTER_LEVER, PRINTER_SKIN, parseOutline } from "./printer-outline";

describe("parseOutline", () => {
  it("reads 'fromRear fromBottom' pairs separated by semicolons", () => {
    expect(parseOutline("0 127.1; 19.5 146.9")).toEqual([
      { fromRear: 0, fromBottom: 127.1 },
      { fromRear: 19.5, fromBottom: 146.9 },
    ]);
  });
});

describe("PRINTER_SKIN", () => {
  it("covers the 140 mm housing width in strips that join without gaps", () => {
    expect(PRINTER_SKIN[0].x.from).toBeCloseTo(-70);
    expect(PRINTER_SKIN[PRINTER_SKIN.length - 1].x.to).toBeCloseTo(70);
    for (let i = 1; i < PRINTER_SKIN.length; i++) expect(PRINTER_SKIN[i].x.from).toBeCloseTo(PRINTER_SKIN[i - 1].x.to);
  });

  it("keeps every strip within the 199 x 147 mm side view of the housing", () => {
    for (const strip of PRINTER_SKIN) {
      for (const p of strip.outline) {
        expect(p.fromRear).toBeGreaterThanOrEqual(0);
        expect(p.fromRear).toBeLessThanOrEqual(198.6);
        expect(p.fromBottom).toBeGreaterThanOrEqual(0);
        expect(p.fromBottom).toBeLessThanOrEqual(147);
      }
    }
  });

  it("has the lever at the edge facing the box", () => {
    expect(PRINTER_LEVER.x.from).toBeGreaterThan(0);
    expect(PRINTER_LEVER.outline.length).toBeGreaterThan(3);
  });
});
