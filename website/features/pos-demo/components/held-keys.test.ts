/**
 * Unit tests for the keys held to move and how Shift makes them faster.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { createHeldKeys } from "./held-keys";

describe("the keys held to move", () => {
  it("stay fast after a tap on Shift, until all of them are let go", () => {
    const keys = createHeldKeys(["KeyW", "KeyD"]);
    keys.press("KeyW");
    expect(keys.fast()).toBe(false);
    keys.press("ShiftLeft");
    keys.release("ShiftLeft");
    expect(keys.fast()).toBe(true);
    // (from one way to the other without standing still)
    keys.press("KeyD");
    keys.release("KeyW");
    expect(keys.fast()).toBe(true);
    keys.release("KeyD");
    expect(keys.fast()).toBe(false);
    keys.press("KeyW");
    expect(keys.fast()).toBe(false);
  });

  it("are fast while Shift is held, also if it was pressed first", () => {
    const keys = createHeldKeys(["KeyW"]);
    keys.press("ShiftRight");
    keys.press("KeyW");
    expect(keys.moving()).toEqual(["KeyW"]);
    expect(keys.fast()).toBe(true);
    keys.release("ShiftRight");
    expect(keys.fast()).toBe(true);
  });

  it("are not fast from a tap on Shift while standing, and forgotten when cleared", () => {
    const keys = createHeldKeys(["KeyW"]);
    keys.press("ShiftLeft");
    keys.release("ShiftLeft");
    keys.press("KeyW");
    expect(keys.fast()).toBe(false);
    keys.press("ShiftLeft");
    keys.clear();
    expect(keys.fast()).toBe(false);
    expect(keys.moving()).toEqual([]);
  });

  it("know their own codes only", () => {
    const keys = createHeldKeys(["KeyW"]);
    expect(["KeyW", "ShiftLeft", "KeyQ"].map(keys.knows)).toEqual([true, true, false]);
  });
});
