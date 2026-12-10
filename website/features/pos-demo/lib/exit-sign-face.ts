/**
 * The emergency exit sign's face, as on the signs in the tent (photo): green,
 * from left to right a white figure running towards the door, an arrow
 * pointing straight down, and the door as a filled white panel.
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

/** A limb of the figure: a thick line `w` wide through its points. */
interface Limb {
  /** Its width. */
  w: number;
  /** Where it runs: from the body outwards. */
  points: FacePoint[];
}

/**
 * The face (`width` × `height` canvas pixels, `green` and `white`): the
 * figure's round `head` and its `strokes` (torso, arms, legs; drawn with
 * square ends, `cap`), the `arrow` (a `shaft` `w` wide at `x` from `from` down
 * to `to`, then the triangular `head`) and the `door` (its four corners).
 */
export const EXIT_SIGN_FACE: {
  width: number;
  height: number;
  green: string;
  white: string;
  cap: CanvasLineCap;
  head: FacePoint & { r: number };
  strokes: Limb[];
  arrow: { shaft: { x: number; w: number; from: number; to: number }; head: FacePoint[] };
  door: FacePoint[];
} = {
  width: 256,
  height: 128,
  green: "#0a8a3a",
  white: "#ffffff",
  cap: "butt",
  head: { x: 93, y: 27.5, r: 12.5 },
  strokes: [
    // the torso, leaning forward
    {
      w: 18,
      points: [
        { x: 85, y: 36 },
        { x: 64, y: 70 },
      ],
    },
    // the back arm, out behind and down
    {
      w: 13,
      points: [
        { x: 82, y: 34 },
        { x: 51, y: 34 },
        { x: 32, y: 51 },
      ],
    },
    // the front arm, bent forward
    {
      w: 13,
      points: [
        { x: 87, y: 46 },
        { x: 75, y: 60 },
        { x: 92, y: 72 },
      ],
    },
    // the back leg, stretched out behind
    {
      w: 13,
      points: [
        { x: 63, y: 68 },
        { x: 48, y: 81 },
        { x: 10, y: 81 },
      ],
    },
    // the front leg, its knee forward, its foot down
    {
      w: 14,
      points: [
        { x: 63, y: 72 },
        { x: 80, y: 94 },
        { x: 76, y: 117 },
      ],
    },
  ],
  arrow: {
    shaft: { x: 148.5, w: 10, from: 30, to: 81 },
    head: [
      { x: 124.5, y: 81 },
      { x: 172.5, y: 81 },
      { x: 148.5, y: 106 },
    ],
  },
  door: [
    { x: 196, y: 25 },
    { x: 240, y: 25 },
    { x: 234, y: 115 },
    { x: 190.5, y: 114 },
  ],
};
