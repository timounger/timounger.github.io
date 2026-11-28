/**
 * Unit tests for opening and closing the devices of the 3D view.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { ALL_CLOSED, displayStandsInside, nextOpen } from "./open-state";

describe("nextOpen", () => {
  it("opens and closes a device", () => {
    const open = nextOpen(ALL_CLOSED, "drawer");
    expect(open.drawer).toBe(true);
    expect(nextOpen(open, "drawer").drawer).toBe(false);
  });

  it("stows the printer's holder with the printer closed", () => {
    const printerOpen = nextOpen({ ...ALL_CLOSED, lid: true }, "printer");
    const stowed = nextOpen(printerOpen, "holder");
    expect(stowed.holder).toBe(true);
    expect(stowed.printer).toBe(false);
    expect(stowed.lid).toBe(true);
  });

  it("does not open the printer while its holder is stowed, but takes the holder out again", () => {
    const stowed = nextOpen({ ...ALL_CLOSED, lid: true }, "holder");
    expect(nextOpen(stowed, "printer")).toEqual(stowed);
    const out = nextOpen(stowed, "holder");
    expect(out.holder).toBe(false);
    expect(nextOpen(out, "printer").printer).toBe(true);
  });
});

describe("displayStandsInside", () => {
  it("puts the customer display on the lid only while the lid is closed and the printer hangs on the box", () => {
    expect(displayStandsInside(false, false)).toBe(false);
    expect(displayStandsInside(true, false)).toBe(true);
    // with the printer stowed it stays inside, also when the lid is closed
    expect(displayStandsInside(false, true)).toBe(true);
    expect(displayStandsInside(true, true)).toBe(true);
  });
});
