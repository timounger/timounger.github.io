/**
 * The mouse pointer over the 3D view while a button is held: a round arrow
 * while it turns the view, a grabbing hand while it moves it. With no button
 * held it is the usual one.
 *
 * @module
 */
import { CLICK } from "./toggle-picker";

/** The round arrow's lines (in a square of 24, turning round its middle). */
const ARROW = "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5";

/** The round arrow: dark with a white edge, to be seen on light and dark ground; the point it aims with in its middle. */
const ARROW_PICTURE = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="-2 -2 28 28" fill="none" stroke-linecap="round" stroke-linejoin="round">',
  `<path d="${ARROW}" stroke="#fff" stroke-width="5"/>`,
  '<circle cx="12" cy="12" r="2.6" fill="#fff"/>',
  `<path d="${ARROW}" stroke="#0f172a" stroke-width="2.2"/>`,
  '<circle cx="12" cy="12" r="1.4" fill="#0f172a"/>',
  "</svg>",
].join("");

/** The pointer while a drag turns the view (the open hand where a browser shows no pictures). */
export const TURN_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(ARROW_PICTURE)}") 14 14, grab`;

/** The pointer while a drag moves the view. */
const MOVE_CURSOR = "grabbing";

/** The pointer over what can be clicked (set by the toggle picker). */
const CLICK_CURSOR = "pointer";

/**
 * Whether a drag moves the view, rather than turning it: with the right or the
 * middle button, or the left one and Ctrl or the command key (which swap the two).
 *
 * @param press - the press it begins with
 * @param press.button - the button's number
 * @param press.ctrlKey - whether Ctrl is held
 * @param press.metaKey - whether the command key is held
 * @returns true if it moves the view
 */
export function dragMoves({ button, ctrlKey, metaKey }: Pick<PointerEvent, "button" | "ctrlKey" | "metaKey">): boolean {
  return (button === 0) === (ctrlKey || metaKey);
}

/**
 * Shows with the mouse pointer what a drag on the picture does, for as long as it lasts.
 *
 * @param canvas - the picture
 * @param page - where the page's events pass (the window)
 * @param steers - whether dragging steers the view now (not while walking)
 * @returns stops it
 */
export function createDragCursor(canvas: HTMLElement, page: EventTarget, steers: () => boolean): () => void {
  // the held press, and the pointer there was before the drag changed it
  let press: { x: number; y: number } | null = null;
  let before: string | null = null;
  const show = (cursor: string): void => {
    before ??= canvas.style.cursor;
    canvas.style.cursor = cursor;
  };
  const onDown = (event: PointerEvent): void => {
    if (event.pointerType === "mouse" && steers()) {
      if (dragMoves(event)) show(MOVE_CURSOR);
      else if (canvas.style.cursor !== CLICK_CURSOR) show(TURN_CURSOR);
      else press = { x: event.clientX, y: event.clientY };
    }
  };
  const onMove = (event: PointerEvent): void => {
    // (on what can be clicked, a press may still be a click until it has moved)
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > CLICK.maxMovePx) {
      press = null;
      show(TURN_CURSOR);
    }
  };
  const onEnd = (): void => {
    press = null;
    if (before !== null) canvas.style.cursor = before;
    before = null;
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  const ends = ["pointerup", "pointercancel", "blur"];
  ends.forEach((type) => page.addEventListener(type, onEnd));
  return () => {
    onEnd();
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    ends.forEach((type) => page.removeEventListener(type, onEnd));
  };
}
