/**
 * Tests for the FRITZ!Box lying behind the router that stands alone (debug tools only).
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import {
  BOX_PARTS,
  DEBUG_FRITZBOX_PARTS,
  DEBUG_ROUTER_PARTS,
  FRITZBOX_NAMES,
  KITCHEN_PRINTER_PARTS,
  modelBounds,
  partBounds,
  type BoxPart,
} from "./box-model";

describe("the FRITZ!Box 7430", () => {
  const find = (name: string): BoxPart => {
    const found = DEBUG_FRITZBOX_PARTS.find((part) => part.name === `debug-fritzbox-${name}`);
    if (!found) throw new Error(`no ${name}`);
    return found;
  };
  const all = modelBounds(DEBUG_FRITZBOX_PARTS);

  it("is kept apart from the box's parts, so only the debug tools draw it", () => {
    const names = new Set([...BOX_PARTS, ...KITCHEN_PRINTER_PARTS].map((part) => part.name));
    for (const part of DEBUG_FRITZBOX_PARTS) expect(names.has(part.name)).toBe(false);
  });

  it("lies flat on the floor behind the Speedport that stands alone, 22.6 x 16 cm and 5 cm high with its fins", () => {
    const router = modelBounds(DEBUG_ROUTER_PARTS);
    expect(all.min.y).toBeCloseTo(0, 5);
    expect(all.max.x - all.min.x).toBeCloseTo(22.6, 1);
    expect(all.max.z - all.min.z).toBeCloseTo(16, 1);
    expect(all.max.y).toBeCloseTo(5, 1);
    expect(all.max.z).toBeLessThan(router.min.z - 5);
    expect((all.min.x + all.max.x) / 2).toBeCloseTo((router.min.x + router.max.x) / 2, 5);
  });

  it("has a silver shell rising to the back with a red panel in it, two fins, five lamps, two keys and its name", () => {
    const [top, red] = ["top", "red"].map((name) => partBounds(find(name)));
    expect(find("top").material).toBe("routerSilver");
    expect(find("red").material).toBe("fritzRed");
    // (the panel from the front edge back, not as far as the shell, a little proud of it)
    const [nose, redNose] = ["nose", "red-nose"].map((name) => partBounds(find(name)));
    expect(find("nose").material).toBe("routerSilver");
    expect(find("red-nose").material).toBe("fritzRed");
    expect(redNose.max.z).toBeGreaterThanOrEqual(nose.max.z - 0.01);
    expect(red.min.z).toBeGreaterThan(top.min.z + 3);
    expect(red.min.y).toBeLessThan(top.min.y);
    // (the shell behind its crown thickens to the back; before it the nose bulges down to a thin edge)
    const line = (find("top") as Extract<BoxPart, { kind: "relief" }>).top;
    expect(line[0].y - top.min.y).toBeCloseTo(0.5, 5);
    line.slice(1).forEach((point, k) => expect(point.y).toBeLessThan(line[k].y));
    expect(top.max.z).toBeCloseTo(nose.min.z, 5);
    const bulge = (find("nose") as Extract<BoxPart, { kind: "relief" }>).top;
    expect(bulge[0].y).toBeCloseTo(line[line.length - 1].y, 5);
    expect(bulge[bulge.length - 1].y - nose.min.y).toBeLessThan(0.1);
    bulge.slice(1).forEach((point, k) => expect(point.y).toBeLessThan(bulge[k].y));
    // (one solid piece at the front: the nose reaches below the shell's underside, the housing's underside rises
    // to its lower edge, and the flat rim ends behind that rise - nothing open between them)
    expect(nose.min.y).toBeLessThan(top.min.y - 0.5);
    const body = partBounds(find("body"));
    const housing = (find("body") as Extract<BoxPart, { kind: "profile" }>).outline;
    expect(housing[0].y).toBeCloseTo(nose.min.y, 5);
    expect(body.max.z).toBeGreaterThan(nose.min.z);
    expect(body.max.z).toBeLessThan(nose.max.z);
    expect(partBounds(find("flange")).max.z).toBeLessThan(nose.min.z);
    expect(red.max.x - red.min.x).toBeLessThan(top.max.x - top.min.x - 3);
    const fins = [1, 2].map((n) => partBounds(find(`fin-${n}`)));
    for (const fin of fins) {
      expect(fin.max.y).toBeCloseTo(5, 5);
      expect(fin.max.z).toBeLessThan((all.min.z + all.max.z) / 2);
      expect(fin.min.z).toBeGreaterThanOrEqual(all.min.z);
    }
    expect(fins[0].max.x).toBeLessThan(red.min.x + 2.5);
    expect(fins[1].min.x).toBeGreaterThan(red.max.x);
    const leds = [1, 2, 3, 4, 5].map((n) => partBounds(find(`led-${n}`)));
    for (const [k, led] of leds.entries()) {
      // (each slit 2 cm long, down over the bulge to the front edge)
      const last = partBounds(find(`led-${k + 1}-piece-8`));
      expect(last.max.z).toBeGreaterThan(all.max.z - 0.3);
      expect(last.max.z - led.min.z).toBeCloseTo(2, 1);
      expect(last.min.y).toBeLessThan(led.min.y - 0.2);
      expect(led.min.x).toBeGreaterThan(red.min.x);
      expect(led.max.x).toBeLessThan(red.max.x);
    }
    expect(find("button-1").kind).toBe("cylinder");
    expect(find("button-2").kind).toBe("cylinder");
    expect(find("logo").material).toBe("fritzLogo");
    expect(partBounds(find("logo")).min.x).toBeGreaterThan(leds[4].max.x);
  });

  it("has the dark housing under the shell, standing on four pads, with the sockets in its back", () => {
    const [top, body] = ["top", "body"].map((name) => partBounds(find(name)));
    expect(find("body").material).toBe("charcoal");
    expect(body.max.y).toBeLessThanOrEqual(top.max.y);
    expect(body.min.x).toBeGreaterThan(top.min.x);
    expect(body.min.z).toBeGreaterThan(top.min.z);
    for (const n of [1, 2, 3, 4]) expect(partBounds(find(`pad-${n}`)).min.y).toBeCloseTo(0, 5);
    const sockets = [1, 2, 3, 4, 5, 6].map((n) => find(`socket-${n}`));
    expect(sockets.map((socket) => socket.material)).toEqual([
      "leverGrey",
      "black",
      "portYellow",
      "portYellow",
      "portYellow",
      "portYellow",
    ]);
    for (const socket of sockets) {
      expect(partBounds(socket).max.z).toBeCloseTo(body.min.z, 5);
      expect(partBounds(socket).max.y).toBeLessThan(body.max.y);
    }
    expect(partBounds(find("power")).max.z).toBeCloseTo(body.min.z, 5);
  });

  it("is lettered: the lamps' names beside them, the keys' on them, the sockets' under them", () => {
    expect(FRITZBOX_NAMES.leds.names.map((name) => name.lines.join(" "))).toEqual([
      "Power / DSL",
      "Fon",
      "DECT",
      "WLAN",
      "Info",
    ]);
    expect(FRITZBOX_NAMES.keys.names.map((name) => name.lines)).toEqual([["DECT"], ["WLAN", "WPS"]]);
    expect(FRITZBOX_NAMES.sockets.names.map((name) => name.lines[0])).toEqual([
      "DSL",
      "FON 1",
      "LAN 1",
      "LAN 2",
      "LAN 3",
      "LAN 4",
      "Power",
    ]);
    // each lamp's name in line with its slit, behind it
    const plate = partBounds(find("led-names"));
    [1, 2, 3, 4, 5].forEach((n, k) => {
      const led = partBounds(find(`led-${n}`));
      expect(plate.min.x + FRITZBOX_NAMES.leds.names[k].x).toBeCloseTo((led.min.x + led.max.x) / 2, 5);
      expect(plate.max.z).toBeLessThanOrEqual(led.min.z + 0.01);
    });
    // each socket's name under it (the strip is read from behind)
    const strip = partBounds(find("socket-names"));
    [1, 2, 3, 4, 5, 6].forEach((n, k) => {
      const socket = partBounds(find(`socket-${n}`));
      expect(strip.max.x - FRITZBOX_NAMES.sockets.names[k].x).toBeCloseTo((socket.min.x + socket.max.x) / 2, 5);
      expect(strip.max.y).toBeLessThan(socket.min.y);
    });
    expect(find("key-names").material).toBe("fritzKeyNames");
  });

  it("has vents on the red panel, in both sides and underneath, a USB and a phone socket in its sides, and its type label", () => {
    const body = partBounds(find("body"));
    const vents = (where: string): BoxPart[] =>
      DEBUG_FRITZBOX_PARTS.filter((part) => part.name.startsWith(`debug-fritzbox-vent-${where}-`));
    expect(vents("top")).toHaveLength(20);
    expect(vents("left")).toHaveLength(16);
    expect(vents("right")).toHaveLength(8);
    expect(vents("bottom")).toHaveLength(84);
    const red = partBounds(find("red"));
    for (const vent of vents("top").map(partBounds)) {
      expect(vent.min.x).toBeGreaterThan(red.min.x);
      expect(vent.max.x).toBeLessThan(red.max.x);
      expect(vent.min.z).toBeGreaterThan(red.min.z);
    }
    for (const vent of [...vents("left"), ...vents("right")].map(partBounds)) {
      expect(vent.min.y).toBeGreaterThan(body.min.y);
      expect(vent.min.z).toBeGreaterThan(body.min.z);
      expect(vent.max.z).toBeLessThan(body.max.z);
    }
    for (const vent of vents("left").map(partBounds)) expect(vent.max.x).toBeCloseTo(body.min.x, 5);
    for (const vent of vents("right").map(partBounds)) expect(vent.min.x).toBeCloseTo(body.max.x, 5);
    const foot = partBounds(find("foot"));
    for (const vent of vents("bottom").map(partBounds)) {
      expect(vent.max.y).toBeCloseTo(foot.min.y, 5);
      expect(vent.min.x).toBeGreaterThan(foot.min.x);
      expect(vent.max.x).toBeLessThan(foot.max.x);
      expect(vent.min.z).toBeGreaterThan(foot.min.z);
      expect(vent.max.z).toBeLessThan(foot.max.z);
    }
    expect(partBounds(find("usb")).max.x).toBeCloseTo(body.min.x, 5);
    expect(partBounds(find("phone")).min.x).toBeCloseTo(body.max.x, 5);
    const label = partBounds(find("label"));
    expect(find("label").material).toBe("fritzLabel");
    expect(label.max.y).toBeCloseTo(foot.min.y, 5);
    expect(label.max.x - label.min.x).toBeCloseTo(5.6, 5);
    expect(label.max.z - label.min.z).toBeCloseTo(4.3, 5);
    // (the pads 18 cm apart across and 10 cm from back to front)
    const pads = [1, 2, 3, 4].map((n) => partBounds(find(`pad-${n}`)));
    const middles = (axis: "x" | "z"): number[] => pads.map((pad) => (pad.min[axis] + pad.max[axis]) / 2);
    expect(Math.max(...middles("x")) - Math.min(...middles("x"))).toBeCloseTo(18, 5);
    expect(Math.max(...middles("z")) - Math.min(...middles("z"))).toBeCloseTo(10, 5);
    // (the label lies between the two fields of vents)
    for (const vent of vents("bottom").map(partBounds)) {
      expect(vent.max.z < label.min.z || vent.min.z > label.max.z).toBe(true);
    }
  });
});
