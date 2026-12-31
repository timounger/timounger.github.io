/**
 * What dragging with each mouse button does to the view: the left one turns
 * it, the right and the middle one move it - also while Shift is held to move
 * faster with the keys. The browser's menu stays closed meanwhile.
 *
 * @module
 */
import { MOUSE } from "three";

/** What each button does (as the orbit controls take it). */
export interface DragButtons {
  /** The left button. */
  LEFT: MOUSE;
  /** The middle button. */
  MIDDLE: MOUSE;
  /** The right button. */
  RIGHT: MOUSE;
}

/** The left button turns, the others move. */
const PLAIN: DragButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.PAN };

/** The other way round. */
const SWAPPED: DragButtons = { LEFT: MOUSE.PAN, MIDDLE: MOUSE.ROTATE, RIGHT: MOUSE.ROTATE };

/**
 * The buttons to give the orbit controls for a press. With Shift, Ctrl or the
 * command key held they swap turning and moving by themselves; for Shift
 * alone, the key to move faster, the buttons given are swapped too, so that
 * each does the same as without it. Ctrl and the left button still move the
 * view (for a laptop's touch pad).
 *
 * @param keys - the keys held with the press
 * @param keys.shiftKey - whether Shift is held
 * @param keys.ctrlKey - whether Ctrl is held
 * @param keys.metaKey - whether the command key is held
 * @returns what each button does
 */
export function dragButtons({
  shiftKey,
  ctrlKey,
  metaKey,
}: Pick<PointerEvent, "shiftKey" | "ctrlKey" | "metaKey">): DragButtons {
  return shiftKey && !ctrlKey && !metaKey ? SWAPPED : PLAIN;
}

/** The right button's number in a mouse event. */
const RIGHT_BUTTON = 2;

/**
 * Keeps the browser's menu closed for right clicks on the picture and for
 * drags that begin on it, wherever they end (over a button, beside the
 * picture). Firefox opens it with Shift held all the same: it does not tell
 * the page of such a click.
 *
 * @param canvas - the picture
 * @param page - where the page's events pass (the window)
 * @returns stops it
 */
export function keepMenuClosed(canvas: EventTarget, page: EventTarget): () => void {
  let pressedOnCanvas = false;
  const onPointerDown = (event: Event): void => {
    pressedOnCanvas = event.target === canvas;
  };
  const onMenu = (event: Event): void => {
    // (the menu key of the keyboard still opens the menu of what it is pressed on)
    const dragged = pressedOnCanvas && (event as MouseEvent).button === RIGHT_BUTTON;
    if (event.target === canvas || dragged) event.preventDefault();
  };
  page.addEventListener("pointerdown", onPointerDown, { capture: true });
  page.addEventListener("contextmenu", onMenu, { capture: true });
  return () => {
    page.removeEventListener("pointerdown", onPointerDown, { capture: true });
    page.removeEventListener("contextmenu", onMenu, { capture: true });
  };
}
