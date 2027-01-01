/**
 * Unit tests for the petrol station's pumps and its pay machine: four fuels on
 * each side, each with label, nozzle and hose, the same from both sides.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { modelBounds, partBounds, type Bounds, type BoxPart } from "./box-model";
import { fuelPump, payMachine, PUMP_FUELS, PUMP_SHEET, type PumpCell } from "./festival-fuel-pumps";
import { part } from "./festival-test-helpers";

const MIDDLE = { x: 100, z: 50 };
const BASE = 15;
const pump = fuelPump("pump", MIDDLE, BASE);
const pay = payMachine("pay", MIDDLE, BASE);
const box = (name: string, parts: BoxPart[] = pump): Bounds => partBounds(part(name, parts));
const middleX = (b: Bounds): number => (b.min.x + b.max.x) / 2;

describe("a pump", () => {
  it("has the four fuels of the price sign, Super Plus among them, on both sides in the same order", () => {
    expect(PUMP_FUELS).toEqual(["Diesel", "Super E10", "Super", "Super Plus"]);
    for (const [side, way] of [
      [1, -1],
      [2, 1],
    ]) {
      const labels = PUMP_FUELS.map((_, k) => part(`pump-label-${side}-${k + 1}`, pump));
      // (from the left as seen from before that side)
      const across = labels.map((p) => way * middleX(partBounds(p)));
      expect(across).toEqual([...across].sort((a, b) => a - b));
      const shown = labels.map((p) => (p.kind === "quad" ? (p.clip?.left ?? -1) : -1));
      expect(shown).toEqual([...shown].sort((a, b) => a - b));
      expect(new Set(shown).size).toBe(PUMP_FUELS.length);
    }
  });

  it("hangs each nozzle under its label, its hose down over the island and back up in the slot", () => {
    const tower = box("pump-tower");
    for (const id of [1, 2].flatMap((side) => PUMP_FUELS.map((_, k) => `${side}-${k + 1}`))) {
      const [label, shield, hose] = ["label", "shield", "hose"].map((name) => box(`pump-${name}-${id}`));
      expect(shield.max.y).toBeLessThan(label.min.y);
      expect(middleX(shield)).toBeCloseTo(middleX(label), 5);
      expect(hose.min.y).toBeGreaterThan(BASE + 10);
      expect(hose.max.y).toBeGreaterThan(label.min.y);
      // (never through the tower's core nor past its sides)
      expect(hose.min.z >= tower.max.z || hose.max.z <= tower.min.z).toBe(true);
      expect(hose.min.x).toBeGreaterThan(tower.min.x);
      expect(hose.max.x).toBeLessThan(tower.max.x);
    }
  });

  it("gives every part a name of its own and stands on its island", () => {
    expect(new Set(pump.map((p) => p.name)).size).toBe(pump.length);
    expect(modelBounds(pump).min.y).toBeCloseTo(BASE, 5);
  });
});

describe("the pay machine", () => {
  const body = box("pay-body", pay);

  it("has one operating panel only, on its front towards the car wash, a light over whoever pays there", () => {
    expect(new Set(pay.map((p) => p.name)).size).toBe(pay.length);
    expect(pay.filter((p) => p.name.includes("panel"))).toHaveLength(1);
    const [panel, alarm, arm, light] = ["panel", "alarm", "arm", "light-1"].map((name) => box(`pay-${name}`, pay));
    for (const b of [panel, alarm]) {
      expect(b.min.x).toBeGreaterThanOrEqual(body.max.x);
      expect(b.min.z).toBeGreaterThan(body.min.z);
      expect(b.max.z).toBeLessThan(body.max.z);
    }
    expect(alarm.min.y).toBeGreaterThan(panel.max.y);
    // (high enough to stand under)
    expect(light.min.y - BASE).toBeGreaterThan(195);
    expect(light.min.x).toBeGreaterThan(body.max.x);
    expect(light.max.x).toBeLessThan(arm.max.x);
  });

  it("has its name on both sides, clear of the white columns", () => {
    for (const side of [1, 2]) {
      const [letters, column] = ["letters", "column"].map((name) => box(`pay-${name}-${side}`, pay));
      expect(side === 1 ? letters.max.z < body.min.z : letters.min.z > body.max.z).toBe(true);
      expect(letters.min.x).toBeGreaterThan(body.min.x);
      expect(letters.max.x).toBeLessThan(column.min.x);
    }
  });
});

describe("the picture with the prints", () => {
  it("holds all its pieces side by side, none over another", () => {
    const { width, height, label, shield, display, panel, letters } = PUMP_SHEET;
    const rows = [label, shield].map((cell): PumpCell => ({ ...cell, w: cell.w * PUMP_FUELS.length }));
    const cells = [...rows, display, panel, letters];
    for (const [k, a] of cells.entries()) {
      expect(a.x + a.w).toBeLessThanOrEqual(width);
      expect(a.y + a.h).toBeLessThanOrEqual(height);
      for (const b of cells.slice(k + 1)) {
        expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
      }
    }
  });
});
