/**
 * Walking through the festival tent as a person, seen through their eyes: the
 * keys move (W A S D or the arrows, Shift to run), the mouse looks around
 * (after a click it is caught; otherwise by dragging, as with a finger);
 * Escape ends the walk. Where one can go is decided by the tent's walk world: round tables
 * and walls, up the stairs onto the stage.
 *
 * @module
 */
import type * as THREE from "three";
import type { Vec3 } from "../lib/box-model";
import { FESTIVAL_WALK_START } from "../lib/festival-scene";
import { festivalWalkWorld, WALKER } from "../lib/festival-walk";

/**
 * How the view follows: `look` radians for each pixel the mouse moves, up and
 * down as far as `pitch`; the eyes follow a step up or down at `settle` (a
 * second); a frame counts as `frame` seconds at most (after a pause).
 */
const VIEW = { look: 0.0025, pitch: 1.45, settle: 12, frame: 0.1 };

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

/** The key that ends the walk (a caught mouse is let go by it: that ends the walk too). */
const END_KEY = "Escape";

/** The keys to run with. */
const RUN_KEYS = ["ShiftLeft", "ShiftRight"];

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
 * @returns the controls
 */
export function createWalkControls(
  camera: THREE.PerspectiveCamera,
  canvas: HTMLElement,
  onEnd: () => void,
): WalkControls {
  const held = new Set<string>();
  let feet: Vec3 = FESTIVAL_WALK_START;
  let eye = feet.y + WALKER.eye;
  // turned to the left of the way to the stage, looking up
  let yaw = 0;
  let pitch = 0;
  let dragging = false;
  let listening = false;

  const caught = (): boolean => document.pointerLockElement === canvas;
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.code === END_KEY) onEnd();
    const known = event.code in KEYS || RUN_KEYS.includes(event.code);
    if (known && !typing(event.target) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      held.add(event.code);
      // the arrows would scroll the page
      event.preventDefault();
    }
  };
  const onKeyUp = (event: KeyboardEvent): void => {
    held.delete(event.code);
  };
  const onBlur = (): void => held.clear();
  // the browser lets a caught mouse go with Escape (without telling the key): the walk ends with it
  let wasCaught = false;
  const onLockChange = (): void => {
    if (wasCaught && !caught()) onEnd();
    wasCaught = caught();
  };
  const onPointerDown = (event: PointerEvent): void => {
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
    // a mouse is caught with the click: it then looks around without a button held
    if (event.pointerType === "mouse" && !caught()) {
      void Promise.resolve(canvas.requestPointerLock()).catch(() => undefined);
    }
  };
  const onPointerUp = (event: PointerEvent): void => {
    dragging = false;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent): void => {
    if (caught() || dragging) {
      yaw -= event.movementX * VIEW.look;
      pitch = Math.min(Math.max(pitch - event.movementY * VIEW.look, -VIEW.pitch), VIEW.pitch);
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
    held.clear();
    dragging = false;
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
      show();
    },
    stop,
    update: (seconds) => {
      const passed = Math.min(seconds, VIEW.frame);
      let forward = 0;
      let right = 0;
      let turn = 0;
      for (const code of held) {
        forward += KEYS[code]?.forward ?? 0;
        right += KEYS[code]?.right ?? 0;
        turn += KEYS[code]?.turn ?? 0;
      }
      yaw += turn * WALKER.turn * passed;
      const length = Math.hypot(forward, right);
      if (length > 0) {
        const far = ((RUN_KEYS.some((code) => held.has(code)) ? WALKER.run : WALKER.speed) * passed) / length;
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
