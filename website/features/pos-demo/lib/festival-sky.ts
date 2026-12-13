/**
 * The sky over the festival tent: a dome round the camera, painted with a
 * blue gradient and the sun.
 *
 * The picture is laid round the dome like a map of the world (across: once
 * round the horizon, down: from straight up to straight down), so a
 * direction in the scene has a spot in the picture; what is drawn away from
 * the horizon is stretched across to look round on the dome.
 *
 * @module
 */

import type { Vec3 } from "./box-model";

/** A spot in the sky's picture: `u` across and `v` down, each 0..1. */
export interface SkySpot {
  u: number;
  v: number;
}

/**
 * The sky: the dome's `radius` (cm, inside the camera's depth range) and its
 * `segments`; the picture's size (canvas pixels) and its colors from
 * straight up (`top`) over `mid` (at `midAt` of the way down to the horizon)
 * to the `horizon`, below it the `haze` over the far ground; the `sun` (the
 * `direction` it stands in, seen from the tent: over the petrol station
 * across the street; its disc `r` and its glow `halo`, shares of the
 * picture's height, the disc's `color` and the glow's from `glow` to
 * `clear`).
 */
export const SKY = {
  radius: 3000,
  segments: { across: 48, down: 24 },
  width: 2048,
  height: 1024,
  top: "#2f6fc4",
  mid: "#6fa8e6",
  midAt: 0.6,
  horizon: "#d6e8f7",
  haze: "#c3d2c6",
  sun: {
    direction: { x: 0.46, y: 0.8, z: 0.89 },
    r: 0.012,
    halo: 0.07,
    color: "#fffbe6",
    glow: "rgba(255, 246, 200, 0.85)",
    clear: "rgba(255, 246, 200, 0)",
  },
};

/**
 * Where a direction in the scene lies in the sky's picture (as a sphere's
 * picture is laid round it: straight up at the top, the horizon half way
 * down).
 *
 * @param direction - the direction from the camera (any length but zero)
 * @returns its spot in the picture
 */
export function skySpot(direction: Vec3): SkySpot {
  const length = Math.hypot(direction.x, direction.y, direction.z);
  const turn = Math.atan2(direction.z, -direction.x) / (2 * Math.PI);
  return { u: turn - Math.floor(turn), v: Math.acos(direction.y / length) / Math.PI };
}

/**
 * How much wider something must be drawn at a height in the picture to look
 * as wide on the dome as at the horizon (the picture's rows shrink towards
 * straight up and straight down).
 *
 * @param v - how far down the picture (0..1)
 * @returns the stretch across (1 at the horizon)
 */
export function skyStretch(v: number): number {
  return 1 / Math.max(Math.sin(v * Math.PI), Number.EPSILON);
}
