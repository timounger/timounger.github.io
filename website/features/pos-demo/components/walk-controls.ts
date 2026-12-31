/**
 * Walking through the festival tent as a person, seen through their eyes: the
 * keys move (W A S D or the arrows, Shift to run: held, or tapped on the way), the mouse looks around
 * (after a click it is caught; otherwise by dragging, as with a finger); on a
 * touch screen a stick at the lower left moves (pushed by the thumb), a
 * finger anywhere else looks around; Escape ends the walk. Where one can go is decided by the tent's walk world: round tables
 * and walls, up the stairs onto the stage.
 *
 * @module
 */
import type * as THREE from "three";
import type { Vec3 } from "../lib/box-model";
import { FESTIVAL_WALK_START } from "../lib/festival-scene";
import { festivalWalkWorld, WALKER } from "../lib/festival-walk";
import { createHeldKeys } from "./held-keys";
import { CLICK } from "./toggle-picker";

/**
 * How the view follows: `look` radians for each pixel the mouse moves
 * (`touchLook` for each pixel a finger moves: a finger's way across a small
 * screen is short), up and down as far as `pitch`; the eyes follow a step up or down at `settle` (a
 * second); a frame counts as `frame` seconds at most (after a pause).
 */
const VIEW = { look: 0.0025, touchLook: 0.007, pitch: 1.45, settle: 12, frame: 0.1 };

/** The keys: which way each moves (forward, to the right) or turns (to the left). */
const KEYS: Record<string, { forward?: number; right?: number; turn?: number }> = {
  KeyW: { forward: 1 },
  ArrowUp: { forward: 1 },
  KeyS: { forward: -1 },
  ArrowDown: { forward: -1 },
  KeyA: { right: -1 },
  KeyD: { right: 1 },
  ArrowLeft: { turn: 1 },
  ArrowRight: { turn: -1 },
};

/**
 * The stick to walk with on a touch screen: a round base `size` wide, `left`
 * and `bottom` from the picture's corner (above the hint and the buttons), on it a knob `knob` wide that the
 * thumb pushes up to `reach` from the middle (all in pixels); pushed less
 * than `dead` of that, it does nothing. `base`, `edge` and `top` are its colors.
 */
const STICK = {
  size: 112,
  knob: 48,
  reach: 36,
  left: 20,
  bottom: 112,
  dead: 0.15,
  base: "rgba(15, 23, 42, 0.35)",
  edge: "rgba(255, 255, 255, 0.7)",
  top: "rgba(255, 255, 255, 0.85)",
};

/** A screen that is (also) touched with a finger. */
const TOUCH_SCREEN = "(any-pointer: coarse)";

/** The key that ends the walk (a caught mouse is let go by it: that ends the walk too). */
const END_KEY = "Escape";

/** Walking through the tent: started, stopped and moved on with every picture. */
export interface WalkControls {
  /** Puts the walker at the start, looking down the hall, and listens to keys and mouse. */
  start: () => void;
  /** Stops listening and lets the mouse go. */
  stop: () => void;
  /**
   * Moves the walker on and the camera to their eyes.
   *
   * @param seconds - how long ago the last picture was
   */
  update: (seconds: number) => void;
  /** Stops and removes everything it set up. */
  dispose: () => void;
}

/**
 * Which way the stick moves the walker, from how far its knob is pushed.
 *
 * @param dx - how far it is pushed to the right (pixels)
 * @param dy - how far it is pushed down (pixels)
 * @returns how much forward and to the right (together 1 at most), and where the knob is drawn
 */
export function stickPush(dx: number, dy: number): { forward: number; right: number; knob: { x: number; y: number } } {
  const pushed = Math.hypot(dx, dy);
  // (the knob stays on its base)
  const held = pushed > STICK.reach ? STICK.reach / pushed : 1;
  const strength = pushed * held > STICK.dead * STICK.reach ? held / STICK.reach : 0;
  return {
    forward: -dy * strength || 0,
    right: dx * strength || 0,
    knob: { x: dx * held, y: dy * held },
  };
}

/**
 * Whether a key press is meant for a field the visitor types in.
 *
 * @param target - where the key was pressed
 * @returns true if it is
 */
function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

/**
 * Lets the visitor walk through the tent with a camera at their eyes.
 *
 * @param camera - the camera
 * @param canvas - what is clicked and dragged on to look around
 * @param onEnd - called when the visitor ends the walk (with Escape)
 * @param onClick - called with where on the picture they click or tap: from -1 to 1 to the right and up
 * @returns the controls
 */
export function createWalkControls(
  camera: THREE.PerspectiveCamera,
  canvas: HTMLElement,
  onEnd: () => void,
  onClick: (at: { x: number; y: number }) => void,
): WalkControls {
  const held = createHeldKeys(Object.keys(KEYS));
  let feet: Vec3 = FESTIVAL_WALK_START;
  let eye = feet.y + WALKER.eye;
  // turned to the left of the way to the stage, looking up
  let yaw = 0;
  let pitch = 0;
  let listening = false;
  // the fingers (or the held mouse) looking around: where each was last
  const looking = new Map<number, { x: number; y: number }>();
  // a press that may become a click: how far it has moved and since when
  let press: { moved: number; since: number } | null = null;
  // the stick: how it is pushed, and what shows it (only while walking, on a touch screen)
  let push = { forward: 0, right: 0 };
  let stick: HTMLElement | null = null;

  const caught = (): boolean => document.pointerLockElement === canvas;
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.code === END_KEY) onEnd();
    const known = held.knows(event.code);
    if (known && !typing(event.target) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      held.press(event.code);
      // the arrows would scroll the page
      event.preventDefault();
    }
  };
  const onKeyUp = (event: KeyboardEvent): void => {
    held.release(event.code);
  };
  const onBlur = (): void => held.clear();
  // the browser lets a caught mouse go with Escape (without telling the key): the walk ends with it
  let wasCaught = false;
  const onLockChange = (): void => {
    if (wasCaught && !caught()) onEnd();
    wasCaught = caught();
  };
  const onPointerDown = (event: PointerEvent): void => {
    looking.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // (a caught mouse belongs to the picture already: the browser refuses to capture it once more)
    if (!caught()) canvas.setPointerCapture(event.pointerId);
    // a caught mouse clicks at once, on the picture's middle; else it (or a finger) may still be turning the view
    press = null;
    if (event.button === 0 && caught()) onClick({ x: 0, y: 0 });
    else if (event.button === 0) press = { moved: 0, since: performance.now() };
    // a mouse is caught with the click: it then looks around without a button held
    if (event.pointerType === "mouse" && !caught()) {
      void Promise.resolve(canvas.requestPointerLock()).catch(() => undefined);
    }
  };
  const onPointerUp = (event: PointerEvent): void => {
    if (
      event.type === "pointerup" &&
      press &&
      press.moved <= CLICK.maxMovePx &&
      performance.now() - press.since <= CLICK.maxMs
    ) {
      const rect = canvas.getBoundingClientRect();
      onClick({
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: 1 - ((event.clientY - rect.top) / rect.height) * 2,
      });
    }
    press = null;
    looking.delete(event.pointerId);
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent): void => {
    // a caught mouse tells only how far it moved; a finger's way is measured from where it was (not every
    // browser tells how far a finger moved)
    const last = looking.get(event.pointerId);
    let moved = { x: 0, y: 0 };
    if (caught()) moved = { x: event.movementX, y: event.movementY };
    else if (last) moved = { x: event.clientX - last.x, y: event.clientY - last.y };
    if (last) looking.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (press) press.moved += Math.hypot(moved.x, moved.y);
    const look = event.pointerType === "touch" ? VIEW.touchLook : VIEW.look;
    yaw -= moved.x * look;
    pitch = Math.min(Math.max(pitch - moved.y * look, -VIEW.pitch), VIEW.pitch);
  };
  /**
   * Shows the stick on a touch screen, or takes it away.
   *
   * @param on - whether it is shown
   */
  const showStick = (on: boolean): void => {
    stick?.remove();
    stick = null;
    push = { forward: 0, right: 0 };
    const parent = canvas.parentElement;
    if (on && parent && window.matchMedia(TOUCH_SCREEN).matches) {
      const base = document.createElement("div");
      const knob = document.createElement("div");
      Object.assign(base.style, {
        position: "absolute",
        left: `${STICK.left}px`,
        bottom: `${STICK.bottom}px`,
        width: `${STICK.size}px`,
        height: `${STICK.size}px`,
        borderRadius: "50%",
        background: STICK.base,
        border: `2px solid ${STICK.edge}`,
        boxSizing: "border-box",
        touchAction: "none",
        userSelect: "none",
      });
      Object.assign(knob.style, {
        position: "absolute",
        left: "50%",
        top: "50%",
        width: `${STICK.knob}px`,
        height: `${STICK.knob}px`,
        margin: `${-STICK.knob / 2}px`,
        borderRadius: "50%",
        background: STICK.top,
        pointerEvents: "none",
      });
      /**
       * Pushes the knob to where the thumb is (or lets it go back to the middle).
       *
       * @param event - where the thumb is (none: it was lifted)
       */
      const pushTo = (event: PointerEvent | null): void => {
        const box = base.getBoundingClientRect();
        const pushed = event
          ? stickPush(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height / 2))
          : stickPush(0, 0);
        push = pushed;
        knob.style.transform = `translate(${pushed.knob.x}px, ${pushed.knob.y}px)`;
      };
      base.addEventListener("pointerdown", (event) => {
        base.setPointerCapture(event.pointerId);
        pushTo(event);
        event.preventDefault();
      });
      base.addEventListener("pointermove", (event) => {
        if (base.hasPointerCapture(event.pointerId)) pushTo(event);
      });
      for (const lifted of ["pointerup", "pointercancel", "lostpointercapture"]) {
        base.addEventListener(lifted, () => pushTo(null));
      }
      base.append(knob);
      parent.append(base);
      stick = base;
    }
  };
  const listen = (on: boolean): void => {
    if (on !== listening) {
      listening = on;
      const change = on ? "addEventListener" : "removeEventListener";
      window[change]("keydown", onKeyDown as EventListener);
      window[change]("keyup", onKeyUp as EventListener);
      window[change]("blur", onBlur);
      document[change]("pointerlockchange", onLockChange);
      canvas[change]("pointerdown", onPointerDown as EventListener);
      canvas[change]("pointerup", onPointerUp as EventListener);
      canvas[change]("pointercancel", onPointerUp as EventListener);
      canvas[change]("pointermove", onPointerMove as EventListener);
    }
  };
  const show = (): void => {
    camera.position.set(feet.x, eye, feet.z);
    camera.rotation.set(pitch, yaw, 0, "YXZ");
  };
  const stop = (): void => {
    listen(false);
    showStick(false);
    held.clear();
    looking.clear();
    press = null;
    wasCaught = false;
    if (caught()) document.exitPointerLock();
  };
  return {
    start: () => {
      feet = FESTIVAL_WALK_START;
      eye = feet.y + WALKER.eye;
      yaw = 0;
      pitch = 0;
      // built with the first walk (it takes a moment), not with the first step
      festivalWalkWorld();
      listen(true);
      showStick(true);
      show();
    },
    stop,
    update: (seconds) => {
      const passed = Math.min(seconds, VIEW.frame);
      let { forward, right } = push;
      let turn = 0;
      for (const code of held.moving()) {
        forward += KEYS[code].forward ?? 0;
        right += KEYS[code].right ?? 0;
        turn += KEYS[code].turn ?? 0;
      }
      yaw += turn * WALKER.turn * passed;
      const length = Math.hypot(forward, right);
      if (length > 0) {
        // (the stick pushed only a little walks slowly)
        const pace = Math.min(length, 1) / length;
        const far = (held.fast() ? WALKER.run : WALKER.speed) * passed * pace;
        // forward is where the camera looks (down -z, turned by the yaw), right at right angles to it
        feet = festivalWalkWorld().move(feet, {
          x: (-forward * Math.sin(yaw) + right * Math.cos(yaw)) * far,
          z: (-forward * Math.cos(yaw) - right * Math.sin(yaw)) * far,
        });
      }
      // the eyes follow a step softly
      eye += (feet.y + WALKER.eye - eye) * Math.min(1, VIEW.settle * passed);
      show();
    },
    dispose: stop,
  };
}
