/**
 * Unit tests for what dragging with each mouse button does to the view.
 *
 * @module
 */
import { MOUSE } from "three";
import { describe, expect, it } from "vitest";
import { dragButtons, keepMenuClosed, type DragButtons } from "./mouse-drag";

/** No key held. */
const NONE = { shiftKey: false, ctrlKey: false, metaKey: false };

/**
 * What a button does in the end: the orbit controls swap turning and moving while one of the keys is held.
 *
 * @param button - the button
 * @param keys - the keys held
 * @returns what it does
 */
function effect(button: keyof DragButtons, keys: typeof NONE): MOUSE {
  const given = dragButtons(keys)[button];
  const other = given === MOUSE.ROTATE ? MOUSE.PAN : MOUSE.ROTATE;
  return Object.values(keys).some(Boolean) ? other : given;
}

/**
 * Sends the page an event of the right button.
 *
 * @param page - the page
 * @param type - the event's type
 * @param target - what it happens on
 * @returns whether the page keeps the browser from doing its own thing
 */
function send(page: EventTarget, type: string, target: EventTarget): boolean {
  const event = new Event(type, { cancelable: true });
  Object.defineProperties(event, { target: { value: target }, button: { value: 2 } });
  return !page.dispatchEvent(event);
}

describe("the browser's menu", () => {
  it("stays closed on the picture and after a drag from it, but opens elsewhere", () => {
    const [page, canvas, other] = [new EventTarget(), new EventTarget(), new EventTarget()];
    const stop = keepMenuClosed(canvas, page);
    send(page, "pointerdown", canvas);
    expect(send(page, "contextmenu", canvas)).toBe(true);
    expect(send(page, "contextmenu", other)).toBe(true);
    send(page, "pointerdown", other);
    expect(send(page, "contextmenu", other)).toBe(false);
    stop();
    expect(send(page, "contextmenu", canvas)).toBe(false);
  });
});

describe("dragging with the mouse", () => {
  it("turns with the left button and moves with the others, with Shift held or not", () => {
    for (const keys of [NONE, { ...NONE, shiftKey: true }]) {
      expect(effect("LEFT", keys)).toBe(MOUSE.ROTATE);
      expect(effect("MIDDLE", keys)).toBe(MOUSE.PAN);
      expect(effect("RIGHT", keys)).toBe(MOUSE.PAN);
    }
  });

  it("moves with Ctrl and the left button, for a touch pad", () => {
    expect(effect("LEFT", { ...NONE, ctrlKey: true })).toBe(MOUSE.PAN);
    expect(effect("LEFT", { ...NONE, ctrlKey: true, shiftKey: true })).toBe(MOUSE.PAN);
  });
});
