/**
 * The traffic light's yellow buttons as someone on foot can press them: where
 * they are, from where one reaches them and whether one points at one. In the
 * scene's centimeters.
 *
 * @module
 */
import type { Vec3 } from "./box-model";
import { FESTIVAL_TRAFFIC_LIGHTS, LIGHT_BUTTON } from "./festival-roadside";

/** From how far (cm) the button can be pressed, and how far beside its middle one still hits it. */
const REACH = { far: 250, beside: 16 };

/** A button at one of the poles. */
export interface PoleButton {
  /** Its middle. */
  at: Vec3;
  /** Its upper edge. */
  top: number;
  /** Which way its face looks along the ground (across and along the tent, together 1 long). */
  face: { x: number; z: number };
}

/** The buttons, one at each pole, on the side away from the street. */
export const POLE_BUTTONS: readonly PoleButton[] = FESTIVAL_TRAFFIC_LIGHTS.map(({ at }) => {
  const { up, h, behind } = LIGHT_BUTTON;
  const face = { x: -Math.sin(at.turn ?? 0), z: -Math.cos(at.turn ?? 0) };
  return {
    at: { x: at.x + face.x * behind, y: at.y + up, z: at.z + face.z * behind },
    top: at.y + up + h / 2,
    face,
  };
});

/**
 * The button someone can press from where they are: near enough and before it.
 *
 * @param eye - where their eyes are
 * @returns the button, or null
 */
export function buttonNear(eye: Vec3): PoleButton | null {
  return (
    POLE_BUTTONS.find(({ at, face }) => {
      const [x, y, z] = [eye.x - at.x, eye.y - at.y, eye.z - at.z];
      return Math.hypot(x, y, z) < REACH.far && x * face.x + z * face.z > 0;
    }) ?? null
  );
}

/**
 * Whether someone points at a button.
 *
 * @param button - the button
 * @param eye - where their eyes are
 * @param way - which way they point (1 long)
 * @returns true if they do
 */
export function aimsAt(button: PoleButton, eye: Vec3, way: Vec3): boolean {
  const to = { x: button.at.x - eye.x, y: button.at.y - eye.y, z: button.at.z - eye.z };
  const along = to.x * way.x + to.y * way.y + to.z * way.z;
  const beside = Math.hypot(to.x - way.x * along, to.y - way.y * along, to.z - way.z * along);
  return along > 0 && beside < REACH.beside;
}
