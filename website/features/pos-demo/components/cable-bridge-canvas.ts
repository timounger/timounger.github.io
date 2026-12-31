/**
 * Draws a cable bridge seen from above, after a photo of one: its two black
 * rubber ramps and the yellow lid between them, all over with the raised
 * strokes of a tread plate, the lid with two warning triangles.
 *
 * @module
 */
import { CABLE_BRIDGE, CABLE_BRIDGE_PICTURE } from "../lib/festival-cable-bridges";

/** The canvas's pixels per centimetre. */
const SCALE = 12;

/** A raised thing's colours: its lit side and its shaded one. */
interface Raised {
  /** Where the light falls on it. */
  light: string;
  /** Its shade. */
  shade: string;
}

/** The colours of the rubber and of the lid. */
const LOOK = {
  rubber: { ground: "#232327", light: "#3d3d43", shade: "#131316" },
  lid: { ground: "#f6d912", light: "#ffec55", shade: "#c9ab08" },
};

/**
 * The tread (cm): in every field (`every` wide and deep) a bundle of `strokes`
 * side by side (`apart`, each `l` long and `w` wide), aslant, in every other
 * field the other way.
 */
const TREAD = { every: 3.4, strokes: 3, apart: 0.62, l: 3.1, w: 0.26, shade: 0.1 };

/**
 * The warning triangles on the lid (cm): `from` its ends, their side `s` and height `h`, how thick their edge is; the
 * flash in it: its corners from the triangle's middle. */
const TRIANGLE = {
  from: 15,
  s: 13,
  h: 11.3,
  line: 0.5,
  flash: [
    { x: 1, y: -2 },
    { x: -1, y: 1 },
    { x: 1, y: 1 },
    { x: -1, y: 4 },
  ],
};

/** The black teeth of the rubber that reach into the lid's far edge (cm). */
const TEETH = { count: 12, w: 3.6, d: 1.1 };

/** The smooth plate for a label on the near ramp (cm). */
const PLATE = { x: 6, w: 13, h: 6 };

/** How rounded (cm) that plate's corners are. */
const PLATE_CORNER = 0.6;

/**
 * Strokes the current path twice: its shade, and a little beside that its light.
 *
 * @param context - the canvas
 * @param look - its colours
 * @param w - how thick
 * @param path - draws the path, moved by this much
 */
function raised(context: CanvasRenderingContext2D, look: Raised, w: number, path: (by: number) => void): void {
  context.lineWidth = w;
  for (const [color, by] of [
    [look.shade, TREAD.shade],
    [look.light, 0],
  ] as const) {
    context.strokeStyle = color;
    context.beginPath();
    path(by);
    context.stroke();
  }
}

/**
 * Draws the tread over a band of the bridge.
 *
 * @param context - the canvas (in centimetres)
 * @param look - the band's colours
 * @param from - the band's upper edge
 * @param to - its lower edge
 */
function drawTread(context: CanvasRenderingContext2D, look: Raised, from: number, to: number): void {
  const { every, strokes, apart, l, w } = TREAD;
  const columns = Math.round(CABLE_BRIDGE.l / every);
  const rows = Math.round((to - from) / every);
  const [across, down] = [CABLE_BRIDGE.l / columns, (to - from) / rows];
  const reach = (l / 2) * Math.SQRT1_2;
  for (let n = 0; n < columns * rows; n++) {
    const [column, row] = [n % columns, Math.floor(n / columns)];
    const way = (column + row) % 2 ? 1 : -1;
    const [x, y] = [(column + 1 / 2) * across, from + (row + 1 / 2) * down];
    for (let k = 0; k < strokes; k++) {
      const off = (k - (strokes - 1) / 2) * apart * Math.SQRT1_2;
      raised(context, look, w, (by) => {
        context.moveTo(x - reach + off + by, y - way * (reach + off) + by);
        context.lineTo(x + reach + off + by, y + way * (reach - off) + by);
      });
    }
  }
}

/**
 * Draws a raised warning triangle with its mark on a smooth field.
 *
 * @param context - the canvas (in centimetres)
 * @param x - its middle across
 * @param y - its middle down
 */
function drawTriangle(context: CanvasRenderingContext2D, x: number, y: number): void {
  const { s, h, line, flash } = TRIANGLE;
  const outline = (by: number): void => {
    context.moveTo(x + by, y - h / 2 + by);
    context.lineTo(x + s / 2 + by, y + h / 2 + by);
    context.lineTo(x - s / 2 + by, y + h / 2 + by);
    context.closePath();
  };
  context.fillStyle = LOOK.lid.ground;
  context.beginPath();
  outline(0);
  context.fill();
  raised(context, LOOK.lid, line, outline);
  raised(context, LOOK.lid, line, (by) => {
    for (const corner of flash) context.lineTo(x + corner.x + by, y + corner.y + by);
  });
}

/**
 * Draws a cable bridge seen from above, its far ramp on top (see
 * {@link CABLE_BRIDGE_PICTURE}).
 *
 * @returns the canvas
 */
export function drawCableBridge(): HTMLCanvasElement {
  const { slope, whole } = CABLE_BRIDGE_PICTURE;
  const { l } = CABLE_BRIDGE;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(l * SCALE);
  canvas.height = Math.round(whole * SCALE);
  const context = canvas.getContext("2d");
  if (context) {
    context.scale(canvas.width / l, canvas.height / whole);
    context.lineCap = "round";
    context.lineJoin = "round";
    const [top, bottom] = [slope * whole, (1 - slope) * whole];
    context.fillStyle = LOOK.rubber.ground;
    context.fillRect(0, 0, l, whole);
    drawTread(context, LOOK.rubber, 0, top);
    drawTread(context, LOOK.rubber, bottom, whole);
    context.fillStyle = LOOK.rubber.ground;
    context.beginPath();
    context.roundRect(PLATE.x, (bottom + whole - PLATE.h) / 2, PLATE.w, PLATE.h, PLATE_CORNER);
    context.fill();
    raised(context, LOOK.rubber, TREAD.w, (by) =>
      context.roundRect(PLATE.x + by, (bottom + whole - PLATE.h) / 2 + by, PLATE.w, PLATE.h, PLATE_CORNER),
    );
    context.fillStyle = LOOK.lid.ground;
    context.fillRect(0, top, l, bottom - top);
    drawTread(context, LOOK.lid, top, bottom);
    for (const x of [TRIANGLE.from, l - TRIANGLE.from]) drawTriangle(context, x, (top + bottom) / 2);
    context.fillStyle = LOOK.rubber.ground;
    for (let i = 0; i < TEETH.count; i++) {
      context.fillRect(((i + 1 / 2) * l) / TEETH.count - TEETH.w / 2, top, TEETH.w, TEETH.d);
    }
  }
  return canvas;
}
