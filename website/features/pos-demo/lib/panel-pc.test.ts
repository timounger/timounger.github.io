/**
 * Tests for the monitor with the PC built in, which the box can have instead of the plain monitor and the mini PC.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { BOX_PARTS, PANEL_PC_PARTS } from "./box-model";
import { ALL_CLOSED, nextOpen } from "./open-state";

describe("PANEL_PC_PARTS", () => {
  it("belongs to the monitor with the PC built in, part by part", () => {
    expect(PANEL_PC_PARTS.length).toBeGreaterThan(10);
    for (const part of PANEL_PC_PARTS) expect(part.monitorKind).toBe("panelPc");
  });

  it("is a little larger and thicker than the plain monitor", () => {
    const frame = PANEL_PC_PARTS.find((part) => part.name === "panel-pc-frame");
    const plain = BOX_PARTS.find((part) => part.name === "monitor");
    const size = (part: (typeof BOX_PARTS)[number] | undefined): { w: number; h: number } =>
      part && "size" in part && part.size ? part.size : { w: 0, h: 0 };
    expect(size(frame).w).toBeGreaterThan(size(plain).w);
    expect(size(frame).h).toBeGreaterThan(size(plain).h);
    expect(size(frame).w - size(plain).w).toBeLessThan(3);
  });

  it("swaps on a click on either monitor", () => {
    const clickable = (name: string): boolean =>
      [...BOX_PARTS, ...PANEL_PC_PARTS].find((part) => part.name === name)?.toggles?.device === "panelPc";
    expect(clickable("monitor")).toBe(true);
    expect(clickable("screen")).toBe(true);
    expect(clickable("panel-pc-frame")).toBe(true);
    expect(clickable("panel-pc-screen")).toBe(true);
    expect(clickable("panel-pc-shelf")).toBe(false);
    expect(ALL_CLOSED.panelPc).toBe(false);
    expect(nextOpen(ALL_CLOSED, "panelPc").panelPc).toBe(true);
  });

  it("takes the plain monitor, the mini PC and the short shelf away, and has a shelf to the side wall", () => {
    const plain = BOX_PARTS.filter((part) => part.monitorKind === "plain").map((part) => part.name);
    expect(plain).toContain("monitor");
    expect(plain).toContain("monitor-back");
    expect(plain).toContain("screen");
    expect(plain).toContain("inner-shelf");
    expect(plain).toContain("mini-pc-stand");
    expect(plain).toContain("monitor-stand-plate");
    expect(plain).not.toContain("monitor-stand-base");
    expect(BOX_PARTS.filter((part) => part.name.startsWith("mini-pc")).every((part) => part.monitorKind)).toBe(true);
    const outlineWidth = (name: string): number => {
      const part = [...BOX_PARTS, ...PANEL_PC_PARTS].find((candidate) => candidate.name === name);
      const xs = part && part.kind === "flat" ? part.outline.map((point) => point.x + part.position.x) : [0];
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(outlineWidth("panel-pc-shelf")).toBeGreaterThan(outlineWidth("inner-shelf") + 3);
    expect(PANEL_PC_PARTS.find((part) => part.name === "panel-pc-shelf")?.material).toBe("spruce");
  });
});
