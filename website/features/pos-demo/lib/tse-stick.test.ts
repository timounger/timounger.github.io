/**
 * Tests for the TSE stick in the mini PC's USB port.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { BOX_PARTS, modelBounds, partBounds, TSE_STICK_PIVOT, tseStickPose, type BoxPart } from "./box-model";

describe("the TSE stick", () => {
  const find = (name: string): BoxPart => {
    const found = BOX_PARTS.find((part) => part.name === name);
    if (!found) throw new Error(`no ${name}`);
    return found;
  };

  it("is a small metal USB stick with a lanyard slot and its label, plugged into the mini PC's first USB port", () => {
    const stick = find("mini-pc-tse");
    expect(stick.material).toBe("stainless");
    if (stick.kind !== "profile") throw new Error("the stick is no outline");
    expect(stick.holes).toHaveLength(1);
    const [body, plug, label] = [stick, find("mini-pc-tse-plug"), find("mini-pc-tse-label")].map(partBounds);
    // 12.2 mm wide, 4.5 mm thick, as measured 2.4 cm long in all, of which 1.5 cm stand out of the socket
    expect(body.max.z - body.min.z).toBeCloseTo(1.22, 5);
    expect(body.max.x - body.min.x).toBeCloseTo(0.45, 5);
    expect(body.max.y - plug.min.y).toBeCloseTo(2.4, 5);
    expect(body.max.y - body.min.y).toBeCloseTo(1.5, 5);
    expect(plug.max.y).toBeCloseTo(body.min.y, 5);
    // its plug end is as wide and as thick as the rest, a hollow metal shell with its tongue in one half
    const shell = find("mini-pc-tse-plug");
    if (shell.kind !== "flat") throw new Error("the plug's shell is no outline");
    expect(shell.holes).toHaveLength(1);
    expect(plug.max.z - plug.min.z).toBeCloseTo(1.22, 5);
    expect(plug.max.x - plug.min.x).toBeCloseTo(0.45, 5);
    const own = partBounds(find("mini-pc-tse-tongue"));
    expect(find("mini-pc-tse-tongue").material).toBe("black");
    expect(own.min.x - plug.min.x).toBeCloseTo(0.03, 5);
    // in the socket: within its opening, the socket's tongue in its hollow half, not deeper than the socket
    const socket = modelBounds(BOX_PARTS.filter((part) => /^mini-pc-usb(-shell)?-1$/.test(part.name)));
    const tongue = partBounds(find("mini-pc-usb-tongue-1"));
    expect(plug.min.z).toBeGreaterThan(socket.min.z);
    expect(plug.max.z).toBeLessThan(socket.max.z);
    expect(plug.min.x).toBeGreaterThan(socket.min.x);
    expect(plug.max.x).toBeLessThan(socket.max.x);
    expect(own.max.x).toBeLessThan(tongue.min.x);
    expect(tongue.max.x).toBeLessThan(plug.max.x - 0.03);
    expect(plug.min.y).toBeGreaterThanOrEqual(socket.min.y - 1e-9);
    // a long narrow green light in the slot, on its edge towards the plug, looking out of the stick's end
    const led = partBounds(find("mini-pc-tse-led"));
    expect(find("mini-pc-tse-led").material).toBe("tseLed");
    expect(led.max.z - led.min.z).toBeCloseTo(0.5, 5);
    expect(led.max.x - led.min.x).toBeCloseTo(0.2, 5);
    expect(led.min.y).toBeCloseTo(body.max.y - 0.15 - 0.28, 5);
    expect(led.max.y - led.min.y).toBeLessThan(0.05);
    expect(led.min.x).toBeGreaterThan(body.min.x);
    expect(led.max.x).toBeLessThan(body.max.x);
    // it stands up out of the PC's front, which faces up, and stays below the walls' upper edge
    const pc = partBounds(find("mini-pc-stand"));
    expect(body.min.y).toBeGreaterThan(pc.max.y);
    expect(body.max.y).toBeLessThan(partBounds(find("side-left")).max.y);
    // the label on its face, within the face and below the slot
    expect(find("mini-pc-tse-label").material).toBe("tseLabel");
    expect(label.min.x).toBeCloseTo(body.max.x, 5);
    expect(label.min.z).toBeGreaterThan(body.min.z);
    expect(label.max.z).toBeLessThan(body.max.z);
    expect(label.min.y).toBeGreaterThan(body.min.y);
    expect(label.max.y).toBeLessThan(body.max.y - 0.15 - 0.28);
  });

  it("is pulled out by a click (with the lid open) and laid on the plain shelf beside the PC, in the corner", () => {
    const parts = BOX_PARTS.filter((part) => part.movesWithTse);
    expect(parts.map((part) => part.name)).toEqual([
      "mini-pc-tse",
      "mini-pc-tse-plug",
      "mini-pc-tse-tongue",
      "mini-pc-tse-led",
      "mini-pc-tse-label",
    ]);
    for (const part of parts) expect(part.toggles).toEqual({ device: "tse", needs: "lid" });
    const all = modelBounds(parts);
    expect(TSE_STICK_PIVOT.y).toBeCloseTo((all.min.y + all.max.y) / 2, 9);
    const plugged = tseStickPose(0);
    expect(plugged).toEqual({ at: TSE_STICK_PIVOT, turn: 0 });
    // first straight up until the plug is clear of the socket, not turned yet
    const lifted = tseStickPose(1 / 3);
    expect([lifted.at.x, lifted.at.z, lifted.turn]).toEqual([plugged.at.x, plugged.at.z, 0]);
    expect(lifted.at.y - plugged.at.y).toBeCloseTo(0.9 + 1, 9);
    // then lying flat (label up) on the unpainted shelf: beside the PC, in the corner at the back wall
    const shelf = partBounds(find("inner-shelf"));
    expect(find("inner-shelf").material).toBe("spruce");
    const laid = tseStickPose(1);
    expect(laid.turn).toBeCloseTo(Math.PI / 2, 9);
    expect(laid.at.y - 0.45 / 2).toBeCloseTo(shelf.max.y, 9);
    expect(laid.at.x - 2.4 / 2 - shelf.min.x).toBeCloseTo(0.3, 9);
    expect(laid.at.z - 1.22 / 2 - shelf.min.z).toBeCloseTo(0.4, 9);
    // (clear of the customer display where that stands on the shelf)
    const display = modelBounds(BOX_PARTS.filter((part) => /^display-(?!cable)/.test(part.name)));
    expect(laid.at.x + 2.4 / 2 < display.min.x || laid.at.z + 1.22 / 2 < display.min.z).toBe(true);
    // on its way over it stays above the PC's front
    const pcTop = partBounds(find("mini-pc-stand")).max.y;
    for (let i = 34; i <= 66; i++) expect(tseStickPose(i / 100).at.y - 2.4 / 2).toBeGreaterThan(pcTop + 11.8);
  });
});
