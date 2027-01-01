/**
 * Clicking devices in the 3D view: a click or tap on the printer's lever (or
 * its opened cover) opens or closes the printer, one on the drawer's lock (or
 * the opened drawer) the drawer, one on the power cable (with the lid open)
 * stows it in the box or takes it out. With a mouse, the clickable parts light up
 * when the pointer is over them. Dragging still only turns the view.
 *
 * @module
 */
import * as THREE from "three";
import { type Openable } from "../lib/box-model";

/** A press counts as a click (not a drag) up to this far and this long. */
export const CLICK = { maxMovePx: 6, maxMs: 600 };
/** Glow of the clickable parts under the mouse pointer. */
const HIGHLIGHT = { color: 0x3b82f6, intensity: 0.45 };

/** A clickable part and the device it opens or closes. */
export interface ToggleMesh {
  /** The mesh; it has a material of its own, so only it lights up (one that can glow: a lit picture does not). */
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  /** The device it opens or closes. */
  device: Openable;
  /** True if it only reacts while its device is open (it closes it). */
  whenOpen: boolean;
  /** The other devices that must all be open (or opening) for it to react. */
  needs: readonly Openable[];
  /** The other devices none of which may be open for it to react. */
  blockedBy: readonly Openable[];
}

/** Where the pointer is over a clickable part, and of which device. */
export interface ToggleHover {
  /** Canvas pixels from the left. */
  x: number;
  /** Canvas pixels from the top. */
  y: number;
  /** The device the part belongs to. */
  device: Openable;
}

/** What the picker needs from the 3D view. */
interface TogglePickerOptions {
  /** The canvas the pointer events arrive on. */
  canvas: HTMLCanvasElement;
  /** The camera the view is drawn with. */
  camera: THREE.Camera;
  /** All meshes that can hide a part behind them. */
  meshes: THREE.Object3D[];
  /** The clickable parts. */
  toggles: ToggleMesh[];
  /** Tells whether a device can be opened and closed at all right now. */
  isUsable: (device: Openable) => boolean;
  /** Tells whether a device is open (or opening). */
  isOpen: (device: Openable) => boolean;
  /** Opens or closes a device. */
  onToggle: (device: Openable) => void;
  /** Reports where the pointer is over a clickable part, or null. */
  onHover: (hover: ToggleHover | null) => void;
}

/**
 * Listens for clicks and mouse moves on the canvas and finds the clickable
 * part under the pointer.
 *
 * @param options - canvas, camera, meshes and callbacks
 * @returns a function that stops listening
 */
export function createTogglePicker(options: TogglePickerOptions): { dispose: () => void } {
  const { canvas, camera, meshes, toggles, isUsable, isOpen, onToggle, onHover } = options;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let press: { x: number; y: number; time: number } | null = null;
  let lit: Openable | null = null;

  /**
   * Tells whether a part reacts to clicks right now.
   *
   * @param toggle - the clickable part
   * @returns true if it is shown, its device can be used and is in the state it reacts in, the devices it needs are open and none of those that block it
   */
  const active = (toggle: ToggleMesh): boolean =>
    toggle.mesh.visible &&
    isUsable(toggle.device) &&
    (!toggle.whenOpen || isOpen(toggle.device)) &&
    toggle.needs.every(isOpen) &&
    !toggle.blockedBy.some(isOpen);

  /**
   * Finds the device whose clickable part is the first visible part under the pointer.
   *
   * @param event - the pointer event
   * @returns the device, or null over anything else
   */
  const deviceAt = (event: PointerEvent): Openable | null => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(
      meshes.filter((mesh) => mesh.visible),
      false,
    )[0];
    const toggle = hit && toggles.find((t) => t.mesh === hit.object && active(t));
    return toggle ? toggle.device : null;
  };

  /**
   * Lights up the clickable parts of a device (or none) and shows the hand pointer.
   *
   * @param device - the device under the mouse, or null
   */
  const highlight = (device: Openable | null): void => {
    lit = device;
    for (const toggle of toggles) {
      const on = device !== null && toggle.device === device && active(toggle);
      const { material } = toggle.mesh;
      if (material instanceof THREE.MeshStandardMaterial) {
        material.emissive.setHex(on ? HIGHLIGHT.color : 0);
        material.emissiveIntensity = on ? HIGHLIGHT.intensity : 0;
      }
    }
    canvas.style.cursor = device ? "pointer" : "";
  };

  const clearHover = (): void => {
    if (lit) highlight(null);
    onHover(null);
  };

  const handleDown = (event: PointerEvent): void => {
    // Only the main button (or a finger or pen) clicks: the right and the middle one move the view
    press = event.button === 0 ? { x: event.clientX, y: event.clientY, time: performance.now() } : null;
  };
  const handleUp = (event: PointerEvent): void => {
    const start = press;
    press = null;
    if (!start) return;
    const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    if (moved > CLICK.maxMovePx || performance.now() - start.time > CLICK.maxMs) return;
    const device = deviceAt(event);
    if (device) {
      clearHover();
      onToggle(device);
    }
  };
  const handleMove = (event: PointerEvent): void => {
    // Only a mouse hovers; while a button is held the view is being turned
    if (event.pointerType !== "mouse" || event.buttons !== 0) return;
    const device = deviceAt(event);
    if (device !== lit) highlight(device);
    const rect = canvas.getBoundingClientRect();
    onHover(device ? { x: event.clientX - rect.left, y: event.clientY - rect.top, device } : null);
  };

  canvas.addEventListener("pointerdown", handleDown);
  canvas.addEventListener("pointerup", handleUp);
  canvas.addEventListener("pointermove", handleMove);
  canvas.addEventListener("pointerleave", clearHover);
  return {
    dispose: () => {
      canvas.removeEventListener("pointerdown", handleDown);
      canvas.removeEventListener("pointerup", handleUp);
      canvas.removeEventListener("pointermove", handleMove);
      canvas.removeEventListener("pointerleave", clearHover);
    },
  };
}
