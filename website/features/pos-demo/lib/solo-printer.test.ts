/**
 * Tests for the second SumUp Solo in its printer station.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import {
  BOX_PARTS,
  modelBounds,
  partBounds,
  PRINTER_TERMINAL_MIDDLE,
  printerTerminalPose,
  SOLO_PRINTER_HINGE,
  SOLO_PRINTER_PARTS,
  soloPrinterFold,
  TERMINAL_MIDDLE,
  type BoxPart,
} from "./box-model";
import { ALL_CLOSED, nextOpen } from "./open-state";
import { infoDeviceOf } from "./part-info";

describe("the SumUp Solo in its printer station", () => {
  const station = SOLO_PRINTER_PARTS.filter((part) => !part.movesWithPrinterTerminal);
  const device = SOLO_PRINTER_PARTS.filter((part) => part.movesWithPrinterTerminal);
  const housing = station.filter((part) => /^solo-printer-(side|base|top)-\d+$/.test(part.name));
  const find = (name: string): BoxPart => {
    const found = SOLO_PRINTER_PARTS.find((part) => part.name === name);
    if (!found) throw new Error(`no ${name}`);
    return found;
  };

  it("is kept apart from the box's parts, so only the debug tools draw it", () => {
    const names = new Set(BOX_PARTS.map((part) => part.name));
    expect(SOLO_PRINTER_PARTS.length).toBeGreaterThan(0);
    for (const part of SOLO_PRINTER_PARTS) {
      expect(part.name.startsWith("solo-printer-")).toBe(true);
      expect(names.has(part.name)).toBe(false);
    }
  });

  it("stands on the floor behind the first SumUp's cradle and cable, in line with it, high at the back", () => {
    const body = modelBounds(housing);
    const first = modelBounds(BOX_PARTS.filter((part) => part.name.startsWith("sumup-")));
    // on white rubber pads: a wide one under the front, two small ones under the back
    const pads = ["front", "back-1", "back-2"].map((name) => find(`solo-printer-pad-${name}`));
    for (const pad of pads) {
      expect(pad.material).toBe("sumupWhite");
      expect(partBounds(pad).min.y).toBeCloseTo(0, 5);
      expect(partBounds(pad).max.y).toBeCloseTo(body.min.y, 5);
    }
    const [front, left, right] = pads.map(partBounds);
    expect(front.max.x - front.min.x).toBeGreaterThan(3 * (left.max.x - left.min.x));
    expect((front.min.z + front.max.z) / 2).toBeCloseTo(body.max.z - 1.6, 1);
    expect((left.min.z + left.max.z) / 2).toBeCloseTo(body.max.z - 11, 1);
    expect(left.max.x).toBeLessThan(right.min.x - 3);
    expect(body.min.y).toBeCloseTo(0.04, 5);
    // underneath also the cable's plug in the hollow, and a standby symbol on the power button
    const socket = partBounds(find("solo-printer-socket"));
    expect(socket.min.y).toBeGreaterThan(0.5);
    expect(socket.max.y).toBeLessThan(1.4);
    expect(find("solo-printer-button-mark").material).toBe("standbyMark");
    expect(partBounds(find("solo-printer-button-mark")).min.x).toBeGreaterThan(body.max.x);
    expect(body.max.z).toBeLessThan(first.min.z - 1);
    expect((body.min.x + body.max.x) / 2).toBeCloseTo(TERMINAL_MIDDLE.x, 1);
    // 9.3 cm wide, 13.2 cm deep, about 6 cm high (as measured)
    expect(body.max.x - body.min.x).toBeCloseTo(9.3, 1);
    expect(body.max.z - body.min.z).toBeCloseTo(13.2, 1);
    expect(body.max.y).toBeGreaterThan(5.5);
    expect(body.max.y).toBeLessThan(6.5);
    // the paper's slot and the logo on its back, the power button on its right side
    const [slot, logo, button] = ["slot", "logo", "button"].map((name) => partBounds(find(`solo-printer-${name}`)));
    expect(slot.max.z).toBeLessThan((body.min.z + body.max.z) / 2);
    expect(logo.max.y).toBeLessThan(slot.min.y);
    expect(button.max.x).toBeGreaterThan(body.max.x - 0.06);
  });

  it("holds the same device as the cradle, lying as steeply in a pocket in its top, a little proud of it", () => {
    const names = (parts: readonly { name: string }[], prefix: string): string[] =>
      parts.map((part) => part.name.replace(prefix, ""));
    expect(names(device, "solo-printer")).toEqual(
      names(
        BOX_PARTS.filter((part) => part.movesWithTerminal),
        "sumup",
      ),
    );
    const [plate, firstPlate] = [device, BOX_PARTS.filter((part) => part.movesWithTerminal)].map((parts) =>
      partBounds(parts.find((part) => part.name.endsWith("-device"))!),
    );
    expect(plate.max.y - plate.min.y).toBeCloseTo(firstPlate.max.y - firstPlate.min.y, 5);
    expect(plate.max.z - plate.min.z).toBeCloseTo(firstPlate.max.z - firstPlate.min.z, 5);
    const body = modelBounds(housing);
    expect(plate.min.x).toBeGreaterThan(body.min.x);
    expect(plate.max.x).toBeLessThan(body.max.x);
    expect(plate.max.z).toBeLessThan(body.max.z);
    expect(plate.min.z).toBeGreaterThan(body.min.z);
    expect(plate.min.y).toBeGreaterThan(0);
    // its lower end on the plug in the pocket
    const plug = partBounds(find("solo-printer-plug"));
    expect(find("solo-printer-plug").material).toBe("metal");
    expect(plug.min.z).toBeGreaterThan(plate.max.z - 1.5);
    expect(plug.min.x).toBeGreaterThan(plate.min.x);
    expect(plug.max.x).toBeLessThan(plate.max.x);
  });

  it("leaves the device's card slot free: the printer holding its upper end has a notch in the middle", () => {
    const slot = partBounds(find("solo-printer-device-slot"));
    // (of the printer's strips across the widest is the middle one, with the notch; the next ones are its shoulders)
    const [centre, shoulder] = housing
      .filter((part) => part.name.startsWith("solo-printer-top-"))
      .flatMap((part) => (part.kind === "profile" ? [part] : []))
      .sort((a, b) => b.thickness - a.thickness);
    expect(centre.position.x).toBeCloseTo(PRINTER_TERMINAL_MIDDLE.x, 9);
    // (wider than the slot; beside it the printer stands over the device's end)
    expect(centre.thickness).toBeGreaterThan(slot.max.x - slot.min.x);
    const over = (part: typeof centre, z: number): number =>
      Math.max(...part.outline.filter((p) => Math.abs(p.z + part.position.z - z) < 0.6).map((p) => p.y));
    const behind = slot.min.z - 0.5;
    expect(over(centre, behind)).toBeLessThan(over(shoulder, behind) - 0.3);
    // (the notch's floor begins under the slot, right at the device's end)
    expect(centre.outline[1].y + centre.position.y).toBeLessThan(slot.min.y);
    expect(over(shoulder, behind)).toBeGreaterThan(slot.max.y + 0.3);
    // the flat before the slot is short: further back the notch's floor is the back's rounding, nothing stands out
    const top = (part: typeof centre): number => Math.max(...part.outline.map((p) => p.y));
    expect(top(centre)).toBeLessThan(top(shoulder) - 0.2);
    const highest = centre.outline.find((p) => p.y === top(centre));
    expect((highest?.z ?? 0) + centre.position.z).toBeGreaterThan(slot.min.z - 2.5);
  });

  it("has a cable as long as the cradle's, out from under it to the left and coiled behind it", () => {
    const length = (part: BoxPart): number => {
      if (part.kind !== "tube") throw new Error("no cable");
      return part.points.slice(1).reduce((sum, p, i) => {
        const q = part.points[i];
        return sum + Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
      }, 0);
    };
    const first = BOX_PARTS.find((part) => part.name === "sumup-cable");
    if (!first) throw new Error("no cradle cable");
    expect(length(find("solo-printer-cable")) / length(first)).toBeGreaterThan(1);
    expect(length(find("solo-printer-cable")) / length(first)).toBeLessThan(1.2);
    const body = modelBounds(housing);
    const cable = partBounds(find("solo-printer-cable"));
    expect(cable.min.z).toBeLessThan(body.min.z - 5);
    expect(SOLO_PRINTER_PARTS.some((part) => part.name === "solo-printer-cradle-outlet")).toBe(false);
    expect(partBounds(find("solo-printer-cable-plug")).max.z).toBeLessThan(body.min.z);
  });

  it("is taken out by a click and laid flat on the floor left of the station, and put back by another", () => {
    for (const part of device) expect(part.toggles).toEqual({ device: "printerTerminal" });
    const taken = nextOpen(ALL_CLOSED, "printerTerminal");
    expect(taken.printerTerminal).toBe(true);
    expect(taken.terminal).toBe(false);
    expect(nextOpen(taken, "printerTerminal").printerTerminal).toBe(false);
    expect(printerTerminalPose(0)).toEqual({ tilt: -0, middle: PRINTER_TERMINAL_MIDDLE });
    // first the printer folds back round its back's foot (the device waits), and it is up again at the end
    // (only the printer between the station's two sides: those stay, with the base and the pads)
    const folding = SOLO_PRINTER_PARTS.filter((part) => part.foldsWithSoloPrinter).map((part) => part.name);
    expect(folding.filter((name) => !/-top-\d+$/.test(name))).toEqual([
      "solo-printer-top-corner-1",
      "solo-printer-top-corner-2",
      "solo-printer-slot",
      "solo-printer-logo",
      "solo-printer-rib-1",
      "solo-printer-rib-2",
      "solo-printer-rib-3",
    ]);
    expect(folding.filter((name) => /-top-\d+$/.test(name)).length).toBeGreaterThan(2);
    const folded = SOLO_PRINTER_PARTS.filter((part) => part.foldsWithSoloPrinter && /-top-\d+$/.test(part.name));
    const sides = housing.filter((part) => /-side-\d+$/.test(part.name));
    expect(sides.length).toBeGreaterThan(2);
    expect(modelBounds(folded).min.x).toBeCloseTo(PRINTER_TERMINAL_MIDDLE.x - 8.2 / 2, 5);
    expect(modelBounds(folded).max.x).toBeCloseTo(PRINTER_TERMINAL_MIDDLE.x + 8.2 / 2, 5);
    // (each side is one piece from the front to the back, as high as the station)
    const all = modelBounds(housing);
    const inmost = sides.map(partBounds).sort((a, b) => a.max.x - b.max.x)[sides.length / 2 - 1];
    expect(all.max.z - inmost.max.z).toBeLessThan(0.6);
    expect(inmost.min.z - all.min.z).toBeLessThan(0.15);
    expect(inmost.max.y).toBeCloseTo(all.max.y, 5);
    // (seen from above its corners are round, the front ones more than the back ones: the outmost slices end well
    // before the front and the back, and flat faces run aslant from each slice's end to the next)
    const outmost = sides.map(partBounds).sort((a, b) => a.min.x - b.min.x)[0];
    expect(outmost.max.z).toBeLessThan(all.max.z - 1);
    expect(outmost.min.z).toBeGreaterThan(all.min.z + 0.3);
    const rounds = SOLO_PRINTER_PARTS.filter((part) => /^solo-printer-round-\d+$/.test(part.name));
    expect(rounds.length).toBeGreaterThan(40);
    for (const round of rounds) expect(round.kind).toBe("quad");
    expect(modelBounds(rounds).min.x).toBeCloseTo(all.min.x, 5);
    expect(modelBounds(rounds).max.x).toBeCloseTo(all.max.x, 5);
    expect(modelBounds(rounds).max.z).toBeLessThanOrEqual(all.max.z + 1e-6);
    expect(modelBounds(rounds).min.z).toBeGreaterThanOrEqual(all.min.z - 1e-6);
    // (and the pocket's corners are rounded like the device's and closed, the lower ones by the base, the upper
    // ones by the printer; the rim stands a millimetre over the device)
    for (const name of ["corner-1", "corner-2", "top-corner-1", "top-corner-2"]) {
      expect(find(`solo-printer-${name}`).kind).toBe("flat");
    }
    const face = partBounds(find("solo-printer-screen"));
    expect(partBounds(find("solo-printer-top-corner-1")).max.y).toBeGreaterThan(face.max.y + 0.05);
    expect(soloPrinterFold(0)).toBeCloseTo(0, 9);
    expect(soloPrinterFold(0.2)).toBeCloseTo(-1, 9);
    expect(soloPrinterFold(0.6)).toBeCloseTo(-1, 9);
    expect(soloPrinterFold(1)).toBeCloseTo(0, 9);
    expect(printerTerminalPose(0.2).middle).toEqual(PRINTER_TERMINAL_MIDDLE);
    expect(SOLO_PRINTER_HINGE.y).toBeLessThan(1);
    expect(SOLO_PRINTER_HINGE.z).toBeCloseTo(modelBounds(housing).max.z - 11.5, 1);
    // then it is pushed up its slope: back and up
    const slid = printerTerminalPose(0.45);
    expect(slid.middle.z).toBeLessThan(PRINTER_TERMINAL_MIDDLE.z - 2.5);
    expect(slid.middle.y).toBeGreaterThan(PRINTER_TERMINAL_MIDDLE.y + 1);
    expect(slid.middle.x).toBeCloseTo(PRINTER_TERMINAL_MIDDLE.x, 9);
    const laid = printerTerminalPose(1);
    const body = modelBounds(housing);
    expect(laid.middle.y).toBeCloseTo(1.7 / 2, 5);
    expect(laid.middle.x + 8.2 / 2).toBeCloseTo(body.min.x - 1.5, 1);
    // (beside the station, before the cable's coil, which lies behind it)
    expect(laid.middle.z - 8.2 / 2).toBeGreaterThan(body.min.z);
    expect(laid.middle.z + 8.2 / 2).toBeLessThan(body.max.z);
  });

  it("has an info card of its own", () => {
    expect(infoDeviceOf("solo-printer-body")).toBe("printerTerminal");
    expect(infoDeviceOf("solo-printer-screen")).toBe("printerTerminal");
    expect(infoDeviceOf("solo-printer-cable")).toBeNull();
    expect(infoDeviceOf("sumup-device")).toBe("cardTerminal");
  });
});
