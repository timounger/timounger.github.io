/**
 * Unit tests for the cash box's dust cover.
 *
 * @module
 */
import { CatmullRomCurve3, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import {
  BOX_OUTLINE,
  BOX_PARTS,
  LID_HINGE,
  LID_OPEN_ANGLE,
  modelBounds,
  partBounds,
  type BoxPart,
  type Bounds,
  type Vec3,
} from "./box-model";
import { DUST_COVER_ANCHOR, DUST_COVER_PARTS, foldedCoverOffset, wrappedCoverPose } from "./dust-cover";

const folded = DUST_COVER_PARTS.filter((part) => part.dustCover === "folded");
const wrapped = DUST_COVER_PARTS.filter((part) => part.dustCover === "on");

/**
 * Moves bounds.
 *
 * @param b - the bounds
 * @param by - how far
 * @returns the moved bounds
 */
function moved(b: Bounds, by: Vec3): Bounds {
  return {
    min: { x: b.min.x + by.x, y: b.min.y + by.y, z: b.min.z + by.z },
    max: { x: b.max.x + by.x, y: b.max.y + by.y, z: b.max.z + by.z },
  };
}

describe("dust cover", () => {
  it("lies folded in the room where the printer's holder is stowed, clear of what is there", () => {
    const pile = modelBounds(folded);
    const { room } = BOX_OUTLINE;
    expect(pile.min.x).toBeGreaterThan(room.min.x);
    expect(pile.max.x).toBeLessThan(room.max.x);
    expect(pile.min.z).toBeGreaterThan(room.min.z);
    expect(pile.max.z).toBeLessThan(room.max.z);
    expect(pile.min.y).toBeCloseTo(room.min.y, 5);
    expect(pile.max.y).toBeLessThan(room.max.y);
    // one band of grey cloth folded to and fro into six layers, the black hem on its free end on top
    const [cloth] = folded.filter((part) => part.material === "coverFabric");
    expect(folded.filter((part) => part.material === "coverFabric")).toHaveLength(1);
    if (cloth.kind !== "profile") throw new Error("the folded cloth is a profile");
    const frontmost = Math.max(...cloth.outline.map((p) => p.z));
    const folds = cloth.outline.filter((p, i, all) => {
      const [before, after] = [all[(i + all.length - 1) % all.length], all[(i + 1) % all.length]];
      return p.z > frontmost - 0.6 && p.z >= before.z && p.z > after.z;
    });
    // (three folds at the front - and two at the back - make six layers)
    expect(folds).toHaveLength(3);
    expect(partBounds(cloth).max.y - pile.min.y).toBeCloseTo(6 * 1 + 5 * 0.25, 5);
    const [hem] = folded.filter((part) => part.material === "black");
    expect(folded.filter((part) => part.material === "black")).toHaveLength(1);
    expect(partBounds(hem).max.y).toBeCloseTo(pile.max.y, 5);
    expect(partBounds(hem).max.x - partBounds(hem).min.x).toBeGreaterThan(16);
    // nothing that stays in the box with the holder out reaches into it
    const inside = (part: BoxPart): boolean => {
      const b = partBounds(part);
      return (
        b.max.x > pile.min.x &&
        b.min.x < pile.max.x &&
        b.max.y > pile.min.y &&
        b.min.y < pile.max.y &&
        b.max.z > pile.min.z &&
        b.min.z < pile.max.z
      );
    };
    const there = BOX_PARTS.filter((part) => !part.movesWithHolder && part.holder !== "stowed");
    // (the cable sleeve runs slanting down the back wall high over it: only its bounds reach in)
    expect(there.filter(inside).map((part) => part.name)).toEqual(["cable-sleeve"]);
  });

  it("is carried out over the open lid and laid on the ground behind the box while the holder goes in", () => {
    const pile = modelBounds(folded);
    expect(foldedCoverOffset(0, 0)).toEqual({ x: 0, y: 0, z: 0 });
    const behind = moved(pile, foldedCoverOffset(1, 0));
    expect(behind.min.y).toBeCloseTo(0, 5);
    expect((behind.min.x + behind.max.x) / 2).toBeCloseTo(0, 5);
    // behind the open lid, which leans back over the box's back
    const lidBack = LID_HINGE.z - (BOX_OUTLINE.top - LID_HINGE.y) * Math.sin(LID_OPEN_ANGLE);
    const lean = (BOX_OUTLINE.slope.from.z - LID_HINGE.z) * Math.cos(LID_OPEN_ANGLE);
    expect(behind.max.z).toBeLessThan(lidBack + lean - 2);
    // on its way it never dips into the back wall or the open lid: over them it is above the lid's top
    const lidTop = LID_HINGE.y + (BOX_OUTLINE.slope.from.z - LID_HINGE.z) * Math.sin(LID_OPEN_ANGLE);
    const steps = 200;
    let last = { x: 0, y: 0, z: 0 };
    for (let i = 0; i <= steps; i++) {
      const offset = foldedCoverOffset(i / steps, 0);
      const at = moved(pile, offset);
      if (at.min.z < BOX_OUTLINE.room.min.z && at.max.z > lidBack + lean) expect(at.min.y).toBeGreaterThan(lidTop);
      expect(Math.hypot(offset.x - last.x, offset.y - last.y, offset.z - last.z)).toBeLessThan(2);
      last = offset;
    }
  });

  it("covers the whole box with everything stowed: 1 cm of room at the sides, back and front, lying on the lid", () => {
    const cover = wrapped.find((part) => part.name === "dust-cover");
    if (cover?.kind !== "profile") throw new Error("the cover is a profile");
    const cloth = partBounds(cover);
    const all = modelBounds(wrapped);
    // what is there with the lid shut, the printer's holder and the power cable stowed (the card terminal's
    // cradle stands apart, left of the box)
    const tidy = BOX_PARTS.filter(
      (part) =>
        !part.movesWithHolder &&
        part.holder !== "mounted" &&
        part.cable !== "out" &&
        part.display !== "lid" &&
        !part.lid &&
        part.printer !== "open" &&
        !part.name.startsWith("sumup-"),
    );
    const box = modelBounds(tidy);
    expect(cloth.min.x).toBeLessThan(box.min.x);
    expect(cloth.max.x).toBeGreaterThan(box.max.x);
    expect(cloth.min.z).toBeLessThan(box.min.z);
    expect(cloth.max.z).toBeGreaterThan(box.max.z);
    expect(cloth.max.y).toBeGreaterThan(box.max.y);
    // the stowed power cable runs up the outside of the right wall: as it is drawn (bent smoothly through its
    // points, its thickness on top) it stays inside the cover
    const cable = BOX_PARTS.find((part) => part.name === "stowed-power-cable");
    if (cable?.kind !== "tube") throw new Error("the power cable is a tube");
    const drawn = new CatmullRomCurve3(cable.points.map((p) => new Vector3(p.x, p.y, p.z))).getPoints(2000);
    expect(Math.max(...drawn.map((p) => p.x)) + cable.radius).toBeLessThan(cloth.max.x);
    // 1 cm larger than the box's outside on the left, right, back and front; on top it lies on the lid
    expect(cloth.max.x - BOX_OUTLINE.halfWidth).toBeCloseTo(1, 5);
    expect(-BOX_OUTLINE.halfWidth - cloth.min.x).toBeCloseTo(1, 5);
    expect(BOX_OUTLINE.back - cloth.min.z).toBeCloseTo(1, 5);
    expect(cloth.max.z - BOX_OUTLINE.front).toBeCloseTo(1, 5);
    expect(cloth.max.y - BOX_OUTLINE.top).toBeCloseTo(0.3, 5);
    // a skin of cloth without thickness, open below, its edges and corners rounded
    expect(cover.open).toBe("below");
    expect([cover.rounding, cover.corner]).toEqual([0.35, 1]);
    expect(cover.outline).toHaveLength(5);
    // it ends 1 cm above the ground; its black hem is one band all round the lower edge, 3 mm thick: over the
    // 1 mm cloth outside and inside, so it shows from both sides
    const hem = wrapped.find((part) => part.name === "dust-cover-hem");
    if (hem?.kind !== "flat") throw new Error("the hem is a flat outline with a hole");
    expect(hem.material).toBe("black");
    expect(wrapped.filter((part) => part.material === "black")).toEqual([hem]);
    const band = partBounds(hem);
    expect(band.min.y).toBeCloseTo(1, 5);
    expect(band.max.y - band.min.y).toBeCloseTo(0.8, 5);
    expect(band.max.x - cloth.max.x).toBeCloseTo(0.15, 5);
    expect(band.max.z - cloth.max.z).toBeCloseTo(0.15, 5);
    expect(cloth.min.z - band.min.z).toBeCloseTo(0.15, 5);
    const [hole] = hem.holes ?? [];
    expect(hem.holes).toHaveLength(1);
    expect(cloth.max.x - Math.max(...hole.map((p) => p.x))).toBeCloseTo(0.15, 5);
    expect(cloth.max.z - Math.max(...hole.map((p) => p.z + hem.position.z))).toBeCloseTo(0.15, 5);
    // (round the cover's rounded upright edges it runs on, rounded like them)
    const corner = hem.outline.filter((p) => p.x > cloth.max.x - 0.35 && p.z + hem.position.z > cloth.max.z - 0.35);
    expect(corner.length).toBeGreaterThan(5);
    for (const p of corner) {
      expect(Math.hypot(p.x - (cloth.max.x - 0.35), p.z + hem.position.z - (cloth.max.z - 0.35))).toBeCloseTo(0.5, 5);
    }
    expect(all.min.y).toBeCloseTo(1, 5);
    // nothing else reaches across under it: the seams' ribs are narrow strips on the cloth
    for (const part of wrapped.filter((p) => p !== cover && p !== hem)) {
      const b = partBounds(part);
      if (part.kind === "profile") {
        expect(b.max.x - b.min.x).toBeCloseTo(0.35, 5);
        expect(part.outline).toHaveLength(10);
      } else {
        expect(Math.min(b.max.y - b.min.y, b.max.z - b.min.z)).toBeLessThan(0.3);
        expect(b.min.y).toBeGreaterThan(BOX_OUTLINE.slope.to.y - 2);
      }
    }
    // slanted at the front like the box: its upright front ends lower than its top
    const [, , slopeTop, slopeFoot] = cover.outline;
    expect(slopeTop.y).toBeCloseTo(cloth.max.y, 5);
    expect(slopeFoot.z).toBeCloseTo(cloth.max.z, 5);
    expect(slopeFoot.y).toBeLessThan(slopeTop.y - 15);
    expect(slopeTop.z).toBeLessThan(slopeFoot.z - 15);
  });

  it("is clicked behind the box with printer and cable stowed and the lid shut, and over the box to take it off", () => {
    for (const part of folded) {
      expect(part.toggles).toEqual({ device: "dustCover", needs: ["holder", "cable"], blockedBy: "lid" });
    }
    for (const part of wrapped) expect(part.toggles).toEqual({ device: "dustCover" });
  });

  it("is lifted onto the lid - no higher -, spread out there and pulled down over the box", () => {
    // (the folded cloth; its hem stands a hair proud of it)
    const pile = modelBounds(folded.filter((part) => part.material === "coverFabric"));
    const size = { w: pile.max.x - pile.min.x, h: pile.max.y - pile.min.y, d: pile.max.z - pile.min.z };
    const cloth = modelBounds(wrapped.filter((part) => part.name === "dust-cover"));
    // first the folded cover is shown, from behind the box up onto the lid: never more than 2 cm over it
    expect(wrappedCoverPose(0).shown).toBe(false);
    expect(wrappedCoverPose(0.29).shown).toBe(false);
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const at = moved(pile, foldedCoverOffset(1, (0.3 * i) / steps));
      expect(at.min.y).toBeLessThanOrEqual(BOX_OUTLINE.top + 0.3 + 2 + 1e-9);
    }
    const onLid = moved(pile, foldedCoverOffset(1, 0.3));
    expect(onLid.min.y).toBeCloseTo(BOX_OUTLINE.top + 0.3, 5);
    expect(onLid.max.z).toBeLessThan(BOX_OUTLINE.slope.from.z);
    expect(onLid.min.z).toBeGreaterThan(BOX_OUTLINE.back);
    // then the cover itself, at first as small as the pile and at its place
    const start = wrappedCoverPose(0.3);
    expect(start.shown).toBe(true);
    expect(start.scale.x * (cloth.max.x - cloth.min.x)).toBeCloseTo(size.w, 1);
    expect(start.scale.z * (cloth.max.z - cloth.min.z)).toBeCloseTo(size.d, 1);
    expect(start.scale.y * (cloth.max.y - cloth.min.y)).toBeCloseTo(size.h, 5);
    expect(start.position.y).toBeCloseTo(onLid.max.y, 5);
    expect(start.position.z).toBeCloseTo((onLid.min.z + onLid.max.z) / 2, 1);
    // spread out it is as wide and deep as the box, a thin sheet over the lid
    const spread = wrappedCoverPose(0.65);
    expect([spread.scale.x, spread.scale.z]).toEqual([1, 1]);
    expect(spread.scale.y * (cloth.max.y - cloth.min.y)).toBeCloseTo(2, 5);
    expect(spread.position.y - spread.scale.y * (cloth.max.y - cloth.min.y)).toBeCloseTo(BOX_OUTLINE.top + 0.3, 5);
    // pulled down it is where it was built
    const done = wrappedCoverPose(1);
    expect(done.scale).toEqual({ x: 1, y: 1, z: 1 });
    expect(done.position).toEqual(DUST_COVER_ANCHOR);
    expect(DUST_COVER_ANCHOR.y).toBeCloseTo(cloth.max.y, 5);
  });
});
