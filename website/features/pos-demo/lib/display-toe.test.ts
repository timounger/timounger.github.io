/**
 * Tests for the wedge at the foot of the customer display's base.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { BOX_PARTS, partBounds, type BoxPart } from "./box-model";

describe("the customer display's toe", () => {
  const find = (name: string): BoxPart => {
    const found = BOX_PARTS.find((part) => part.name === name);
    if (!found) throw new Error(`no ${name}`);
    return found;
  };

  it("is a small black wedge at the foot of the base's customer side, as wide as the badge", () => {
    const toe = find("display-toe");
    expect(toe.material).toBe("black");
    const [wedge, base, label] = ["display-toe", "display-base", "display-label"].map((name) => partBounds(find(name)));
    // 1 cm out of the base towards the customer (the back), 1.3 cm high at the base, standing on the lid
    expect(wedge.max.z).toBeCloseTo(base.min.z, 5);
    expect(base.min.z - wedge.min.z).toBeCloseTo(1, 5);
    expect(wedge.min.y).toBeCloseTo(base.min.y, 5);
    expect(wedge.max.y - wedge.min.y).toBeCloseTo(1.3, 5);
    expect(wedge.max.x - wedge.min.x).toBeCloseTo(label.max.x - label.min.x, 5);
    expect((wedge.min.x + wedge.max.x) / 2).toBeCloseTo((label.min.x + label.max.x) / 2, 5);
    // sloping down to its front: lower there than at the base
    if (toe.kind !== "profile") throw new Error("the toe is no outline");
    const front = Math.min(...toe.outline.map((p) => p.z));
    expect(Math.max(...toe.outline.filter((p) => p.z === front).map((p) => p.y))).toBeLessThan(0.5);
  });

  it("goes into the box with the display, turned round with it", () => {
    const [wedge, base] = ["display-toe-inside", "display-base-inside"].map((name) => partBounds(find(name)));
    expect(wedge.min.z).toBeCloseTo(base.max.z, 5);
    expect(wedge.max.z - base.max.z).toBeCloseTo(1, 5);
    expect(wedge.min.y).toBeCloseTo(base.min.y, 5);
  });
});
