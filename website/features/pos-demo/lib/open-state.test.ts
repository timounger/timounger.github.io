/**
 * Unit tests for opening and closing the devices of the 3D view.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { ALL_CLOSED, AT_START, displayStandsInside, nextOpen } from "./open-state";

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
  it("opens the kitchen printer's paper cover on its own, the cash box's printer staying as it is", () => {
    const opened = nextOpen({ ...ALL_CLOSED, holder: true }, "kitchenPrinter");
    expect(opened.kitchenPrinter).toBe(true);
    expect(opened.printer).toBe(false);
    expect(nextOpen(opened, "kitchenPrinter").kitchenPrinter).toBe(false);
  });

  it("takes the kitchen printer's lid off and puts it back on, whatever else is open", () => {
    const off = nextOpen({ ...ALL_CLOSED, lid: true }, "kitchenLid");
    expect(off.kitchenLid).toBe(true);
    expect(off.lid).toBe(true);
    expect(nextOpen(off, "kitchenLid").kitchenLid).toBe(false);
  });

  it("unfolds a router's antenna and folds it down again; each on its own", () => {
    const up = nextOpen(ALL_CLOSED, "antenna");
    expect(up.antenna).toBe(true);
    expect(nextOpen(up, "antenna").antenna).toBe(false);
    const inBox = nextOpen(nextOpen(ALL_CLOSED, "kitchenLid"), "kitchenAntenna");
    expect(inBox.kitchenAntenna).toBe(true);
    expect(inBox.antenna).toBe(false);
  });

  it("takes the kitchen printer's mains cable out only while its lid is off; the corner piece stays off then", () => {
    // not under the lid
    expect(nextOpen(ALL_CLOSED, "kitchenCable")).toBe(ALL_CLOSED);
    const lidOff = nextOpen(ALL_CLOSED, "kitchenLid");
    const out = nextOpen(lidOff, "kitchenCable");
    expect([out.kitchenCable, out.kitchenCorner]).toEqual([true, true]);
    // the lid goes back on without its corner piece: the cable comes out through that piece's place
    const on = nextOpen(out, "kitchenLid");
    expect([on.kitchenLid, on.kitchenCorner, on.kitchenCable]).toEqual([false, true, true]);
    expect(nextOpen(on, "kitchenCable")).toBe(on);
    // stowed again (the lid off), the corner piece goes back on with the lid
    const stowed = nextOpen(out, "kitchenCable");
    expect([stowed.kitchenCable, stowed.kitchenCorner]).toEqual([false, false]);
    expect(nextOpen(stowed, "kitchenLid")).toEqual(ALL_CLOSED);
  });

  it("pulls the dust cover over the box only with printer and cable stowed and the lid shut", () => {
    // not with the printer or the cable still out, nor with the lid open
    expect(nextOpen(ALL_CLOSED, "dustCover")).toBe(ALL_CLOSED);
    const holderOnly = { ...ALL_CLOSED, holder: true };
    expect(nextOpen(holderOnly, "dustCover")).toBe(holderOnly);
    const lidOpen = { ...ALL_CLOSED, holder: true, cable: true, lid: true };
    expect(nextOpen(lidOpen, "dustCover")).toBe(lidOpen);
    // with both stowed and the lid shut it goes on, and the drawer is shut with it
    const tidy = { ...ALL_CLOSED, holder: true, cable: true, drawer: true };
    const covered = nextOpen(tidy, "dustCover");
    expect([covered.dustCover, covered.drawer]).toEqual([true, false]);
    // under it nothing opens or closes; the kitchen printer beside it still does
    for (const device of ["printer", "drawer", "lid", "cable", "holder"] as const) {
      expect(nextOpen(covered, device)).toBe(covered);
    }
    expect(nextOpen(covered, "kitchenLid").kitchenLid).toBe(true);
    // a click on it takes it off again
    expect(nextOpen(covered, "dustCover").dustCover).toBe(false);
  });

  it("takes the kitchen printer's lid off and puts it on only as a whole; the corner piece stays off over the antenna", () => {
    // a click takes the whole lid off and puts all of it back; the corner piece is not clicked on its own
    const whole = nextOpen(ALL_CLOSED, "kitchenLid");
    expect([whole.kitchenLid, whole.kitchenCorner]).toEqual([true, false]);
    expect(nextOpen(whole, "kitchenLid")).toEqual(ALL_CLOSED);
    expect(nextOpen(ALL_CLOSED, "kitchenCorner")).toBe(ALL_CLOSED);
    expect(nextOpen(whole, "kitchenCorner")).toBe(whole);
    // the antenna is unfolded only with the lid off; while it stands up, the corner piece does not go on
    expect(nextOpen(ALL_CLOSED, "kitchenAntenna")).toBe(ALL_CLOSED);
    const up = nextOpen(whole, "kitchenAntenna");
    expect([up.kitchenAntenna, up.kitchenCorner]).toEqual([true, true]);
    const over = nextOpen(up, "kitchenLid");
    expect([over.kitchenLid, over.kitchenCorner, over.kitchenAntenna]).toEqual([false, true, true]);
    expect(nextOpen(over, "kitchenAntenna")).toBe(over);
    // (with the cable out as well, folding the antenna alone does not bring it back)
    const both = nextOpen(up, "kitchenCable");
    expect(nextOpen(both, "kitchenAntenna").kitchenCorner).toBe(true);
    // folded down again, the whole lid goes on
    const down = nextOpen(up, "kitchenAntenna");
    expect([down.kitchenAntenna, down.kitchenCorner]).toEqual([false, false]);
  });

  it("starts with the kitchen printer in use: antenna up, cable out, the lid on without its corner piece", () => {
    expect(AT_START).toEqual({ ...ALL_CLOSED, kitchenAntenna: true, kitchenCable: true, kitchenCorner: true });
    // to put the whole lid on: lid off, antenna down, cable in, lid on
    const tidy = (["kitchenLid", "kitchenAntenna", "kitchenCable", "kitchenLid"] as const).reduce(nextOpen, AT_START);
    expect(tidy).toEqual(ALL_CLOSED);
  });

  it("pulls the TSE stick out of the mini PC only while the box's lid is open", () => {
    expect(nextOpen(ALL_CLOSED, "tse")).toBe(ALL_CLOSED);
    const lidOpen = nextOpen(ALL_CLOSED, "lid");
    const out = nextOpen(lidOpen, "tse");
    expect(out.tse).toBe(true);
    expect(nextOpen(out, "tse").tse).toBe(false);
    // it stays where it lies while the lid is shut
    const shut = nextOpen(out, "lid");
    expect([shut.lid, shut.tse]).toEqual([false, true]);
    expect(nextOpen(shut, "tse")).toBe(shut);
  });

  it("takes the card terminal out of its cradle and puts it back, whatever else is open", () => {
    const out = nextOpen({ ...ALL_CLOSED, drawer: true }, "terminal");
    expect(out.terminal).toBe(true);
    expect(out.drawer).toBe(true);
    expect(nextOpen(out, "terminal").terminal).toBe(false);
  });
});
