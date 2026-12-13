/**
 * The fire extinguisher sign's face, as on the sign at the tent's post
 * (photo): red in a white border, on it in white an extinguisher - its body
 * as an outline with a rounded shoulder, two highlights down it, a solid base
 * with a slot, its neck and handle, a nozzle stub at its shoulder - and its
 * hose from the neck in a wide bow round to its base, getting thicker.
 *
 * @module
 */

/** A point on the face, in canvas pixels from its top left corner. */
interface FacePoint {
  /** Across, from the left. */
  x: number;
  /** Down, from the top. */
  y: number;
}

/** A filled rectangle on the face. */
interface FaceBox {
  /** Its left edge. */
  x: number;
  /** Its top edge. */
  y: number;
  /** Its width. */
  w: number;
  /** Its height. */
  h: number;
}

/** A line `w` wide through its points. */
interface FaceLine {
  /** Its width. */
  w: number;
  /** Where it runs. */
  points: FacePoint[];
}

/**
 * The face (`size` canvas pixels square, `red` on a `white` `border`): the
 * extinguisher's `body` (an outline `w` wide: from `left` to `right`, its
 * sides from `bottom` up to the `shoulder`, a round dome over them up to
 * `top`), its `base` (white, a red `slot` in it), its `highlights`, its
 * `neck` and `handle`, its `nozzle`, and the `hose` (from `w.from` to `w.to`
 * wide along its `points`).
 */
export const FIRE_SIGN_FACE: {
  size: number;
  border: number;
  red: string;
  white: string;
  body: { w: number; left: number; right: number; bottom: number; shoulder: number; top: number };
  base: FaceBox;
  slot: FaceBox;
  highlights: FaceLine[];
  neck: FaceBox;
  handle: FaceBox;
  nozzle: FaceLine;
  hose: { w: { from: number; to: number }; points: FacePoint[] };
} = {
  size: 256,
  border: 8,
  red: "#cc2229",
  white: "#ffffff",
  body: { w: 7, left: 72.7, right: 140.2, bottom: 204, shoulder: 110, top: 79.7 },
  base: { x: 69.2, y: 202.6, w: 74.5, h: 18.6 },
  slot: { x: 76.8, y: 208.2, w: 59.2, h: 2.6 },
  highlights: [
    {
      w: 5,
      points: [
        { x: 82, y: 108 },
        { x: 82, y: 197.5 },
      ],
    },
    {
      w: 5,
      points: [
        { x: 89.7, y: 108 },
        { x: 89.7, y: 181.5 },
      ],
    },
  ],
  neck: { x: 103.6, y: 57, w: 6.1, h: 23 },
  handle: { x: 93.3, y: 50.5, w: 27, h: 6.8 },
  nozzle: {
    w: 8,
    points: [
      { x: 75, y: 94 },
      { x: 60, y: 86.3 },
    ],
  },
  hose: {
    w: { from: 6.5, to: 15 },
    points: [
      { x: 103.6, y: 67.3 },
      { x: 93.6, y: 64.4 },
      { x: 85.6, y: 58.5 },
      { x: 83.4, y: 49.7 },
      { x: 89.2, y: 41 },
      { x: 102.4, y: 34.4 },
      { x: 121.4, y: 31.5 },
      { x: 146.3, y: 34.4 },
      { x: 168.2, y: 43.9 },
      { x: 185.8, y: 60 },
      { x: 194.6, y: 81.9 },
      { x: 193.1, y: 106.8 },
      { x: 182.9, y: 131.7 },
      { x: 165.3, y: 155.1 },
      { x: 144.1, y: 174.1 },
      { x: 118, y: 191.5 },
    ],
  },
};
