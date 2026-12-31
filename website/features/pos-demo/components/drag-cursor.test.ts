/**
 * Unit tests for the mouse pointer over the 3D view.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { createDragCursor, dragMoves, TURN_CURSOR } from "./drag-cursor";

/** A press of the left button without keys. */
const LEFT = { button: 0, ctrlKey: false, metaKey: false, pointerType: "mouse", clientX: 0, clientY: 0 };

/** A press of the right button. */
const RIGHT = { ...LEFT, button: 2 };

/**
 * A picture whose pointer can be read, on a page.
 *
 * @param steers - whether dragging steers the view
 * @param rest - its pointer with no button held
 * @returns sends the picture an event (and lets go on the page), and tells its pointer
 */
function picture(
  steers = true,
  rest = "pointer",
): { send: (type: string, event: object) => void; cursor: () => string } {
  const canvas = Object.assign(new EventTarget(), { style: { cursor: rest } });
  const page = new EventTarget();
  createDragCursor(canvas as unknown as HTMLElement, page, () => steers);
  return {
    send: (type, event) => {
      (type === "pointerup" ? page : canvas).dispatchEvent(Object.assign(new Event(type), event));
    },
    cursor: () => canvas.style.cursor,
  };
}

describe("the mouse pointer over the 3D view", () => {
  it("tells moving from turning as the view does", () => {
    expect([0, 1, 2].map((button) => dragMoves({ ...LEFT, button }))).toEqual([false, true, true]);
    expect([0, 1, 2].map((button) => dragMoves({ ...LEFT, button, ctrlKey: true }))).toEqual([true, false, false]);
  });

  it("is a grabbing hand while the right button is held, then what it was before", () => {
    const { send, cursor } = picture();
    send("pointerdown", RIGHT);
    expect(cursor()).toBe("grabbing");
    send("pointerup", RIGHT);
    expect(cursor()).toBe("pointer");
  });

  it("is the round arrow while the left button is held, then the usual one again", () => {
    const { send, cursor } = picture(true, "auto");
    send("pointerdown", LEFT);
    expect(cursor()).toBe(TURN_CURSOR);
    send("pointerup", LEFT);
    expect(cursor()).toBe("auto");
  });

  it("becomes the round arrow on what can be clicked only once the left button drags, not with a click", () => {
    const { send, cursor } = picture();
    send("pointerdown", LEFT);
    send("pointermove", { ...LEFT, clientX: 1 });
    expect(cursor()).toBe("pointer");
    send("pointermove", { ...LEFT, clientX: 60 });
    expect(cursor()).toBe(TURN_CURSOR);
    send("pointerup", LEFT);
    expect(cursor()).toBe("pointer");
  });

  it("stays as it is for a finger and while walking", () => {
    const touched = picture();
    touched.send("pointerdown", { ...RIGHT, pointerType: "touch" });
    expect(touched.cursor()).toBe("pointer");
    const walking = picture(false);
    walking.send("pointerdown", RIGHT);
    expect(walking.cursor()).toBe("pointer");
  });
});
