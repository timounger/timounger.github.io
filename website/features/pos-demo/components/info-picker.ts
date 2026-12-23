/**
 * Info cards in the 3D view: with a mouse, resting the pointer on a device
 * reports it, so a card can name it and say what it is.
 *
 * @module
 */
import * as THREE from "three";
import { type InfoDevice } from "../lib/part-info";

/** How long the pointer rests on a device before its card is shown (so turning the view does not flicker). */
const HOVER_DELAY_MS = 300;

/** Where the pointer rests on a device. */
export interface InfoHover {
  /** Canvas pixels from the left. */
  x: number;
  /** Canvas pixels from the top. */
  y: number;
  /** The device under the pointer. */
  device: InfoDevice;
}

/** What the info picker needs from the 3D view. */
interface InfoPickerOptions {
  /** The canvas the pointer events arrive on. */
  canvas: HTMLCanvasElement;
  /** The camera the view is drawn with. */
  camera: THREE.Camera;
  /** All meshes that can hide a device behind them. */
  meshes: THREE.Mesh[];
  /** The device each of its meshes belongs to. */
  devices: Map<THREE.Object3D, InfoDevice>;
  /** Reports where the pointer rests on a device, or null. */
  onHover: (hover: InfoHover | null) => void;
}

/**
 * Listens for the mouse resting on a device.
 *
 * @param options - canvas, camera, meshes and callback
 * @returns a function that stops listening
 */
export function createInfoPicker(options: InfoPickerOptions): { dispose: () => void } {
  const { canvas, camera, meshes, devices, onHover } = options;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let waiting: { device: InfoDevice; timer: number } | null = null;
  let shown: InfoDevice | null = null;

  /** Forgets the device the pointer was on. */
  const clear = (): void => {
    if (waiting) window.clearTimeout(waiting.timer);
    waiting = null;
    shown = null;
    onHover(null);
  };

  /**
   * Finds the device whose part is the first visible part under the pointer.
   *
   * @param event - the pointer event
   * @returns the device, or null over anything else
   */
  const deviceAt = (event: PointerEvent): InfoDevice | null => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const [hit] = raycaster.intersectObjects(
      meshes.filter((mesh) => mesh.visible),
      false,
    );
    return (hit && devices.get(hit.object)) ?? null;
  };

  const handleMove = (event: PointerEvent): void => {
    // Only a mouse hovers; while a button is held the view is being turned
    const device = event.pointerType === "mouse" && event.buttons === 0 ? deviceAt(event) : null;
    const rect = canvas.getBoundingClientRect();
    const at = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (!device) {
      clear();
    } else if (device === shown) {
      onHover({ ...at, device });
    } else if (waiting?.device !== device) {
      clear();
      const timer = window.setTimeout(() => {
        waiting = null;
        shown = device;
        onHover({ ...at, device });
      }, HOVER_DELAY_MS);
      waiting = { device, timer };
    }
  };

  canvas.addEventListener("pointermove", handleMove);
  canvas.addEventListener("pointerdown", clear);
  canvas.addEventListener("pointerleave", clear);
  return {
    dispose: () => {
      clear();
      canvas.removeEventListener("pointermove", handleMove);
      canvas.removeEventListener("pointerdown", clear);
      canvas.removeEventListener("pointerleave", clear);
    },
  };
}
