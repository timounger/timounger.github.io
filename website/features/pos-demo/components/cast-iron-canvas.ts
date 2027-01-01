/**
 * Draws what a plain part cannot show of two small things outside the festival
 * tent, after photos: the face of a manhole cover and the perforated steel
 * sheet that is the net of the concrete table tennis table.
 *
 * @module
 */

import { seededRandom } from "./wood-grain-canvas";

/** A whole turn. */
const TURN = 2 * Math.PI;

/** Half a turn in degrees. */
const HALF_TURN = 180;

/** Degrees to radians. */
const DEGREE = Math.PI / HALF_TURN;

/** Notches in a ring of cast iron: how many there would be all round, from which radius to which, how wide. */
interface Notches {
  /** How many all round. */
  count: number;
  /** Where they begin, from the middle. */
  from: number;
  /** Where they end. */
  to: number;
  /** How wide they are. */
  w: number;
}

/** Raised lettering along a ring of cast iron, reading clockwise. */
interface RingLettering {
  /** What is written. */
  text: string;
  /** The middle of it (degrees clockwise from the right). */
  at: number;
  /** How much of the ring stays free of notches for it (degrees). */
  arc: number;
}

/**
 * The manhole cover seen from above (`size` units across, each `sharp` canvas
 * pixels; radii from its middle), rusty brown all over:
 * the cast frame `r` round with its notches; the lid in it past a dark `gap`,
 * with a notched rim of its own; on that `fields` rusty fields between
 * bars, each with a `hole` and raised `studs` (each so far round from the
 * field's middle and so far out); in the middle a disc of concrete with its
 * `grains`.
 */
const COVER = {
  size: 512,
  sharp: 2,
  seed: 21,
  iron: "#6f5546",
  rust: "#4b352a",
  dark: "#17120f",
  edge: { r: 253, w: 4 },
  frame: { count: 64, from: 221, to: 241, w: 9 } as Notches,
  gap: { r: 215, w: 5 },
  patina: { count: 5200, colors: ["#7d6150", "#62493b", "#845f48", "#574236"], r: { min: 0.5, max: 1.6 } },
  rim: { count: 76, from: 200, to: 210, w: 7 } as Notches,
  fields: { count: 16, from: 150, to: 194, bar: 7, corner: 7 },
  hole: { at: 166, r: 11 },
  studs: [
    { round: -6.2, at: 183 },
    { round: -2.2, at: 186 },
    { round: 2.2, at: 186 },
    { round: 6.2, at: 183 },
    { round: -6.5, at: 164 },
    { round: 6.5, at: 164 },
  ],
  stud: 6,
  disc: { r: 147, color: "#a39d92", edge: "#4a3f38" },
  grains: { count: 2600, colors: ["#8d877c", "#b9b3a7", "#7b746a", "#c9c3b6", "#95826f"], r: { min: 0.6, max: 1.9 } },
  lettering: {
    font: "bold 17px Arial, sans-serif",
    color: "#96786a",
    frame: 231,
    rim: 205,
    small: "bold 10px Arial, sans-serif",
  },
  onFrame: [
    { text: "D 400 - F 900 - EN 124", at: -115, arc: 74 },
    { text: "KANAL GUSS", at: -25, arc: 44 },
    { text: "EN 124", at: 60, arc: 30 },
  ] as RingLettering[],
  onRim: [
    { text: "D 400 - EN 124", at: -115, arc: 40 },
    { text: "KANAL GUSS", at: 65, arc: 38 },
  ] as RingLettering[],
};

/**
 * The table's net (canvas pixels): a light steel sheet with `rows` of slots
 * punched through it, `columns` in each, every other row half a slot further.
 */
const NET = {
  w: 1024,
  h: 128,
  color: "#d9dcdf",
  rows: 4,
  columns: 34,
  margin: { x: 14, y: 14 },
  slot: { w: 20, h: 14, corner: 6 },
};

/**
 * Draws rust-brown notches round a ring, but where something is written.
 *
 * @param context - the canvas, its middle the ring's
 * @param notches - the notches
 * @param written - the lettering on the ring
 */
function drawNotches(context: CanvasRenderingContext2D, notches: Notches, written: readonly RingLettering[]): void {
  const { count, from, to, w } = notches;
  context.strokeStyle = COVER.rust;
  context.lineWidth = w;
  context.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const angle = (i * TURN) / count;
    // (how far round from the lettering's middle, the shorter way)
    const free = written.every(({ at, arc }) => Math.cos(angle - at * DEGREE) < Math.cos((arc / 2) * DEGREE));
    if (free) {
      context.beginPath();
      context.moveTo(from * Math.cos(angle), from * Math.sin(angle));
      context.lineTo(to * Math.cos(angle), to * Math.sin(angle));
      context.stroke();
    }
  }
}

/**
 * Writes along a ring, letter by letter, their feet towards its middle.
 *
 * @param context - the canvas, its middle the ring's
 * @param lettering - what is written where
 * @param r - the ring's radius
 */
function writeRound(context: CanvasRenderingContext2D, lettering: RingLettering, r: number): void {
  const letters = [...lettering.text];
  const widths = letters.map((letter) => context.measureText(letter).width);
  const whole = widths.reduce((sum, w) => sum + w, 0);
  let along = -whole / 2;
  letters.forEach((letter, i) => {
    context.save();
    context.rotate(lettering.at * DEGREE + (along + widths[i] / 2) / r + Math.PI / 2);
    context.fillText(letter, 0, -r);
    context.restore();
    along += widths[i];
  });
}

/**
 * Draws one of the lid's fields, its hole and its studs.
 *
 * @param context - the canvas, its middle the lid's
 * @param angle - where round the lid the field's middle is
 */
function drawField(context: CanvasRenderingContext2D, angle: number): void {
  const { iron, rust, dark, fields, hole, studs, stud } = COVER;
  const { count, from, to, bar, corner } = fields;
  const half = (r: number): number => r * Math.tan(Math.PI / count) - bar / 2;
  context.save();
  context.rotate(angle);
  // the field: a wedge with rounded corners (its outline drawn as thick as those are round)
  context.fillStyle = rust;
  context.strokeStyle = rust;
  context.lineWidth = corner;
  context.lineJoin = "round";
  const [near, far] = [from + corner / 2, to - corner / 2];
  context.beginPath();
  context.moveTo(near, -half(near) + corner / 2);
  context.lineTo(far, -half(far) + corner / 2);
  context.lineTo(far, half(far) - corner / 2);
  context.lineTo(near, half(near) - corner / 2);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = iron;
  for (const { round, at } of studs) {
    const [x, y] = [at * Math.cos(round * DEGREE), at * Math.sin(round * DEGREE)];
    context.fillRect(x - stud / 2, y - stud / 2, stud, stud);
  }
  context.fillStyle = dark;
  context.beginPath();
  context.arc(hole.at, 0, hole.r, 0, TURN);
  context.fill();
  context.restore();
}

/**
 * Draws a manhole cover's face (see {@link COVER}), nothing round it.
 *
 * @returns the canvas
 */
export function drawManholeCover(): HTMLCanvasElement {
  const { size, sharp, seed, iron, rust, dark, edge, frame, gap, rim, fields } = COVER;
  const { disc, grains, patina, lettering, onFrame, onRim } = COVER;
  const canvas = document.createElement("canvas");
  canvas.width = size * sharp;
  canvas.height = size * sharp;
  const context = canvas.getContext("2d");
  if (context) {
    const random = seededRandom(seed);
    const fill = (r: number, color: string): void => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(0, 0, r, 0, TURN);
      context.fill();
    };
    const ring = (r: number, w: number, color: string): void => {
      context.strokeStyle = color;
      context.lineWidth = w;
      context.beginPath();
      context.arc(0, 0, r, 0, TURN);
      context.stroke();
    };
    // (specks spread evenly between two radii: the root sees to that)
    const speckle = ({ count, colors, r }: typeof patina, from: number, to: number): void => {
      for (let i = 0; i < count; i++) {
        const out = Math.sqrt(from ** 2 + random() * (to ** 2 - from ** 2));
        const angle = random() * TURN;
        context.fillStyle = colors[Math.floor(random() * colors.length)];
        context.beginPath();
        context.arc(out * Math.cos(angle), out * Math.sin(angle), r.min + random() * (r.max - r.min), 0, TURN);
        context.fill();
      }
    };
    context.scale(sharp, sharp);
    context.translate(size / 2, size / 2);
    fill(edge.r, iron);
    speckle(patina, disc.r, edge.r - edge.w);
    ring(edge.r - edge.w / 2, edge.w, rust);
    drawNotches(context, frame, onFrame);
    ring(gap.r, gap.w, dark);
    drawNotches(context, rim, onRim);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = lettering.color;
    context.font = lettering.font;
    onFrame.forEach((words) => writeRound(context, words, lettering.frame));
    context.font = lettering.small;
    onRim.forEach((words) => writeRound(context, words, lettering.rim));
    for (let i = 0; i < fields.count; i++) drawField(context, (i * TURN) / fields.count);
    fill(disc.r, disc.color);
    speckle(grains, 0, disc.r - grains.r.max);
    ring(disc.r, gap.w, disc.edge);
  }
  return canvas;
}

/**
 * Draws the table tennis table's net (see {@link NET}), nothing where its
 * slots are.
 *
 * @returns the canvas
 */
export function drawTableNet(): HTMLCanvasElement {
  const { w, h, color, rows, columns, margin, slot } = NET;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = color;
    context.fillRect(0, 0, w, h);
    context.globalCompositeOperation = "destination-out";
    const [across, down] = [(w - 2 * margin.x) / columns, (h - 2 * margin.y) / rows];
    for (let row = 0; row < rows; row++) {
      // (every other row begins half a slot further and has one less)
      const shift = row % 2;
      for (let column = 0; column < columns - shift; column++) {
        const x = margin.x + (column + (1 + shift) / 2) * across;
        const y = margin.y + (row + 1 / 2) * down;
        context.beginPath();
        context.roundRect(x - slot.w / 2, y - slot.h / 2, slot.w, slot.h, slot.corner);
        context.fill();
      }
    }
  }
  return canvas;
}
