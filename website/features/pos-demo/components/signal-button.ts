/**
 * Pressing the traffic light's button while walking: near one of the poles a
 * label over its button says what a click does, and a ring in the middle of
 * the picture shows where a caught mouse points; a click (or a tap) on the
 * button asks for green.
 *
 * @module
 */
import * as THREE from "three";
import { aimsAt, buttonNear } from "../lib/festival-signal-button";

/** What the label says: before the button is pressed, and until the people have green. */
const LABEL = { mouse: "Ampelknopf: anklicken", touch: "Ampelknopf: antippen", waiting: "Signal kommt" };

/** How the label and the ring look (pixels): the label so far `above` the button; the ring `ring` wide. */
const LOOK = {
  above: 14,
  ring: 14,
  dark: "rgba(15, 23, 42, 0.85)",
  light: "#ffffff",
  aimed: "#facc15",
};

/** A screen that has no mouse. */
const TOUCH_ONLY = "(hover: none)";

/** The light's button as the walk uses it. */
export interface SignalButton {
  /**
   * Shows or hides the label and the ring, with every picture.
   *
   * @param waiting - whether the button is pressed already
   */
  update: (waiting: boolean) => void;
  /**
   * Presses the button if that is where the walker clicked.
   *
   * @param at - where on the picture, from -1 to 1 to the right and up
   * @param at.x - to the right
   * @param at.y - up
   */
  click: (at: { x: number; y: number }) => void;
  /** Takes the label and the ring away. */
  hide: () => void;
  /** Removes them for good. */
  dispose: () => void;
}

/**
 * Lets who walks press the traffic light's button.
 *
 * @param camera - the walker's eyes
 * @param canvas - the picture
 * @param onPress - called when the button is pressed
 * @returns the button
 */
export function createSignalButton(
  camera: THREE.PerspectiveCamera,
  canvas: HTMLElement,
  onPress: () => void,
): SignalButton {
  const raycaster = new THREE.Raycaster();
  const label = document.createElement("div");
  const ring = document.createElement("div");
  Object.assign(label.style, {
    position: "absolute",
    display: "none",
    transform: "translate(-50%, -100%)",
    padding: "4px 10px",
    borderRadius: "8px",
    background: LOOK.dark,
    color: LOOK.light,
    font: "600 13px system-ui, sans-serif",
    whiteSpace: "nowrap",
    pointerEvents: "none",
  });
  Object.assign(ring.style, {
    position: "absolute",
    display: "none",
    left: "50%",
    top: "50%",
    width: `${LOOK.ring}px`,
    height: `${LOOK.ring}px`,
    margin: `${-LOOK.ring / 2}px`,
    borderRadius: "50%",
    boxSizing: "border-box",
    border: `2px solid ${LOOK.light}`,
    boxShadow: `0 0 0 1px ${LOOK.dark}`,
    pointerEvents: "none",
  });
  canvas.parentElement?.append(label, ring);

  /**
   * Whether a place on the picture is on a button in reach.
   *
   * @param x - from -1 to 1 to the right
   * @param y - from -1 to 1 up
   * @returns true if it is
   */
  const onButton = (x: number, y: number): boolean => {
    const button = buttonNear(camera.position);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(new THREE.Vector2(x, y), camera);
    return button !== null && aimsAt(button, camera.position, raycaster.ray.direction);
  };
  const hide = (): void => {
    label.style.display = "none";
    ring.style.display = "none";
  };
  return {
    update: (waiting) => {
      const button = buttonNear(camera.position);
      camera.updateMatrixWorld();
      const seen = button ? new THREE.Vector3(button.at.x, button.top, button.at.z).project(camera) : null;
      // (what lies behind the camera is projected beyond its far end)
      if (seen && seen.z < 1 && Math.abs(seen.x) < 1 && Math.abs(seen.y) < 1) {
        const ask = window.matchMedia(TOUCH_ONLY).matches ? LABEL.touch : LABEL.mouse;
        label.textContent = waiting ? LABEL.waiting : ask;
        label.style.display = "block";
        label.style.left = `${((seen.x + 1) / 2) * canvas.clientWidth}px`;
        label.style.top = `${((1 - seen.y) / 2) * canvas.clientHeight - LOOK.above}px`;
        ring.style.display = document.pointerLockElement === canvas ? "block" : "none";
        ring.style.borderColor = onButton(0, 0) ? LOOK.aimed : LOOK.light;
      } else {
        hide();
      }
    },
    click: ({ x, y }) => {
      if (onButton(x, y)) onPress();
    },
    hide,
    dispose: () => {
      label.remove();
      ring.remove();
    },
  };
}
