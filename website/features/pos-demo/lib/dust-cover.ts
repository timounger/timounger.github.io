/**
 * The cash box's dust cover (cm; from the photos of it from the front and from
 * the side): a grey woven hood sewn to the box's shape, with a black hem. It
 * lies folded in the room of the box where the printer's holder is stowed;
 * when the holder goes in, it comes out and lies behind the box; with the
 * power cable stowed too, it is pulled over the whole box.
 *
 * @module
 */
import {
  BOX_OUTLINE,
  LID_HINGE,
  LID_OPEN_ANGLE,
  roundedRectangle,
  type BoxPart,
  type Openable,
  type Vec3,
} from "./box-model";

/**
 * The cover's sizes and ways.
 * - `margin`: how much larger than the box's outside it is on each side (left,
 *   right, back and front); on `top` it lies on the lid (a hair over it), and
 *   it stays `slope` off the box's slanted front (the lid's front edge stands
 *   out of that); it ends `above` the ground and is open below.
 * - `rounding`: the radius of the edges round its two side panels, `corner`
 *   that of the edges across it (back to top, top to slanted front, that to
 *   the upright front).
 * - `cloth`: how thick the cloth is; it is drawn as a skin in the middle of
 *   that.
 * - `hem`: the black hem, a band all round its lower edge (`h` high) that
 *   lies `over` the cloth on both its sides, so it is seen from outside and
 *   from inside; its corners are drawn with `steps` points each.
 * - `rib`: the seams' ribs round its two side panels (`w` wide, `proud`,
 *   reaching `deep` inside, set `in` from the sides) and across its front,
 *   above and below the slanted panel.
 * - `folded`: the folded cover, `w` x `d`: one band of cloth (`cloth` thick,
 *   the hood laid flat) folded to and fro into `layers`, `gap` between them,
 *   each fold a round bend drawn with `steps` points; the folds are not all
 *   as far out (`stagger`: each `in` from the pile's edge, in turn), and the
 *   top layer's free end stops `end` before the edge, the black `hem` on it
 *   (`h` wide, `proud` of the cloth). In the box it lies `fromBack` before
 *   the back wall, outside `behind` the box.
 * - `stow`: on its way out of the box it is lifted `clear` over the open lid.
 * - `wrap`: put over the box, the folded cover is lifted `lift` over the lid
 *   - no higher - and laid on it: it has risen `until.up` of the way's time
 *   and lies on the lid at `until.over`; there it is spread out to a sheet
 *   `sheet` thick (`until.spread`) and then pulled down over the box. Taken
 *   off, the same backwards.
 * - `ease`: each step starts and ends gently (ease * s^2 - 2 * s^3).
 */
const DUST_COVER = {
  margin: 1,
  top: 0.3,
  slope: 2,
  above: 1,
  rounding: 0.35,
  corner: 1,
  cloth: 0.1,
  hem: { h: 0.8, over: 0.1, steps: 8 },
  rib: { w: 0.35, proud: 0.12, deep: 0.1, in: 0.5 },
  folded: {
    w: 16,
    d: 12,
    layers: 6,
    cloth: 1,
    gap: 0.25,
    steps: 6,
    stagger: [{ in: 0 }, { in: 0.5 }, { in: 0.2 }],
    end: 2,
    fromBack: 0.5,
    behind: 8,
    hem: { h: 0.8, proud: 0.06 },
  },
  stow: { clear: 2, steps: 3 },
  wrap: { lift: 2, sheet: 2, until: { up: 0.15, over: 0.3, spread: 0.65 } },
  ease: 3,
};

/** A point of the cover's side view. */
interface SidePoint {
  /** From back to front. */
  z: number;
  /** Up. */
  y: number;
}

/**
 * The cover's outline in the side view: up the back, along the top, down the
 * slanted front and the upright front.
 *
 * @param extra - how much larger than the cover itself (for the ribs on it)
 * @returns the outline, from its lower back corner round to its lower front one
 */
function coverOutline(extra: number): SidePoint[] {
  const { margin, top: onTop, slope, above } = DUST_COVER;
  const { back, front, top } = BOX_OUTLINE;
  const { from, to } = BOX_OUTLINE.slope;
  const length = Math.hypot(to.z - from.z, to.y - from.y);
  const along = { z: (to.z - from.z) / length, y: (to.y - from.y) / length };
  // (the slanted front, moved out square to itself)
  const off = slope + extra;
  const start = { z: from.z - along.y * off, y: from.y + along.z * off };
  const high = top + onTop + extra;
  const far = front + margin + extra;
  return [
    { z: back - margin - extra, y: above },
    { z: back - margin - extra, y: high },
    { z: start.z + ((high - start.y) / along.y) * along.z, y: high },
    { z: far, y: start.y + ((far - start.z) / along.z) * along.y },
    { z: far, y: above },
  ];
}

/** The cover's outer size: `w` across, `h` high, `d` from back to front. */
const COVER_SIZE = {
  w: 2 * (BOX_OUTLINE.halfWidth + DUST_COVER.margin),
  h: BOX_OUTLINE.top + DUST_COVER.top - DUST_COVER.above,
  d: BOX_OUTLINE.front - BOX_OUTLINE.back + 2 * DUST_COVER.margin,
};

/** The middle of the cover's top as it lies over the box: the 3D view scales and moves the cover from there. */
export const DUST_COVER_ANCHOR: Vec3 = {
  x: 0,
  y: BOX_OUTLINE.top + DUST_COVER.top,
  z: (BOX_OUTLINE.back + BOX_OUTLINE.front) / 2,
};

/** Height of the folded cover: its layers and the gaps between them. */
const FOLDED_HEIGHT =
  DUST_COVER.folded.layers * DUST_COVER.folded.cloth + (DUST_COVER.folded.layers - 1) * DUST_COVER.folded.gap;

/** Where the folded cover is (the middle of its underside): in the box, behind it, and on the lid before it is spread. */
const FOLDED_PLACE = {
  inBox: {
    x: (BOX_OUTLINE.room.min.x + BOX_OUTLINE.room.max.x) / 2,
    y: BOX_OUTLINE.room.min.y,
    z: BOX_OUTLINE.room.min.z + DUST_COVER.folded.fromBack + DUST_COVER.folded.d / 2,
  },
  behind: { x: 0, y: 0, z: BOX_OUTLINE.back - DUST_COVER.folded.behind - DUST_COVER.folded.d / 2 },
  onLid: {
    x: 0,
    y: BOX_OUTLINE.top + DUST_COVER.top,
    z: (BOX_OUTLINE.back + BOX_OUTLINE.slope.from.z) / 2,
  },
};

/**
 * The open lid's highest point: its corners turned about its hinge.
 *
 * @returns how high it reaches
 */
function openLidTop(): number {
  const thick = BOX_OUTLINE.top - LID_HINGE.y;
  const long = BOX_OUTLINE.slope.from.z - LID_HINGE.z;
  const corners = [
    { y: 0, z: 0 },
    { y: thick, z: 0 },
    { y: 0, z: long },
    { y: thick, z: long },
  ];
  return LID_HINGE.y + Math.max(...corners.map((c) => c.y * Math.cos(LID_OPEN_ANGLE) + c.z * Math.sin(LID_OPEN_ANGLE)));
}

/** How high the folded cover's underside is carried on its way out of the box: over the open lid. */
const STOW_PEAK = openLidTop() + DUST_COVER.stow.clear;

/**
 * How far a step of a way is done, starting and ending gently.
 *
 * @param progress - how far the whole way is done (0 to 1)
 * @param from - where the step starts
 * @param to - where it ends
 * @returns 0 before the step, 1 after it
 */
function step(progress: number, from: number, to: number): number {
  const s = Math.min(1, Math.max(0, (progress - from) / (to - from)));
  return s * s * (DUST_COVER.ease - 2 * s);
}

/**
 * A value between two.
 *
 * @param a - the value at 0
 * @param b - the value at 1
 * @param t - how far from the one to the other
 * @returns the value
 */
function between(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Where the folded cover is, as the 3D view moves it from where it lies in the
 * box: lifted out over the open lid and laid down behind the box while the
 * printer's holder goes in; from there lifted onto the lid when it is put over
 * the box.
 *
 * @param stowed - how far the printer's holder is on its way into the box (0 to 1)
 * @param wrapped - how far the cover is pulled over the box (0 to 1)
 * @returns the offset from its place in the box
 */
export function foldedCoverOffset(stowed: number, wrapped: number): Vec3 {
  const { inBox, behind, onLid } = FOLDED_PLACE;
  const { steps } = DUST_COVER.stow;
  const { lift, until } = DUST_COVER.wrap;
  const [up, over, down] = Array.from({ length: steps }, (_, n) => step(stowed, n / steps, (n + 1) / steps));
  const rise = step(wrapped, 0, until.up);
  const across = step(wrapped, until.up, until.over);
  const lying = {
    x: between(inBox.x, behind.x, over),
    y: between(between(inBox.y, STOW_PEAK, up), behind.y, down),
    z: between(inBox.z, behind.z, over),
  };
  return {
    x: lying.x - inBox.x,
    y: lying.y + (onLid.y + lift - behind.y) * rise - lift * across - inBox.y,
    z: lying.z + (onLid.z - behind.z) * across - inBox.z,
  };
}

/**
 * How the cover over the box is drawn while it is put on: not before the
 * folded cover lies on the lid; then spread out from the pile's size to a flat
 * sheet over the lid, then pulled down to the ground. The 3D view scales it
 * about {@link DUST_COVER_ANCHOR} and moves that point to `position`.
 *
 * @param wrapped - how far the cover is pulled over the box (0 to 1)
 * @returns whether it is shown (else the folded one), where its top's middle is and its scale
 */
export function wrappedCoverPose(wrapped: number): { shown: boolean; position: Vec3; scale: Vec3 } {
  const { folded, wrap } = DUST_COVER;
  const { onLid } = FOLDED_PLACE;
  const spread = step(wrapped, wrap.until.over, wrap.until.spread);
  const pull = step(wrapped, wrap.until.spread, 1);
  const thick = between(FOLDED_HEIGHT, wrap.sheet, spread);
  return {
    shown: wrapped >= wrap.until.over,
    position: {
      x: DUST_COVER_ANCHOR.x,
      y: between(onLid.y + thick, DUST_COVER_ANCHOR.y, pull),
      z: between(onLid.z, DUST_COVER_ANCHOR.z, spread),
    },
    scale: {
      x: between(folded.w / COVER_SIZE.w, 1, spread),
      y: between(thick / COVER_SIZE.h, 1, pull),
      z: between(folded.d / COVER_SIZE.d, 1, spread),
    },
  };
}

/** The devices that must be stowed before the cover goes over the box. */
const NEEDS: readonly Openable[] = ["holder", "cable"];

/**
 * The folded cover's band of cloth in the side view, relative to the middle
 * of the pile's underside: it runs to the front, bends round and back over
 * itself, and so on up to the top layer, whose free end stops short.
 *
 * @returns the band's outline, and where its free end is (the middle of the cloth there, and which way it came)
 */
function foldedBand(): { outline: SidePoint[]; end: SidePoint; heading: number } {
  const { d, layers, cloth, gap, steps, stagger, end } = DUST_COVER.folded;
  const bend = (cloth + gap) / 2;
  const reach = bend + cloth / 2;
  // the band's middle line, with the way it runs at each point
  const line: { z: number; y: number; along: SidePoint }[] = [{ z: -d / 2, y: cloth / 2, along: { z: 1, y: 0 } }];
  for (let k = 0; k < layers - 1; k++) {
    const heading = k % 2 === 0 ? 1 : -1;
    const centre = {
      z: heading * (d / 2 - reach - stagger[k % stagger.length].in),
      y: cloth / 2 + k * 2 * bend + bend,
    };
    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps - 1 / 2) * Math.PI;
      line.push({
        z: centre.z + heading * bend * Math.cos(angle),
        y: centre.y + bend * Math.sin(angle),
        along: { z: -heading * Math.sin(angle), y: Math.cos(angle) },
      });
    }
  }
  const heading = layers % 2 === 0 ? -1 : 1;
  const last = { z: heading * (d / 2 - end), y: FOLDED_HEIGHT - cloth / 2 };
  line.push({ ...last, along: { z: heading, y: 0 } });
  const side = (sign: number): SidePoint[] =>
    line.map((p) => ({ z: p.z - sign * p.along.y * (cloth / 2), y: p.y + sign * p.along.z * (cloth / 2) }));
  return { outline: [...side(1), ...side(-1).reverse()], end: last, heading };
}

/**
 * The folded cover as it lies in the box: its cloth folded to and fro into a
 * pile, the black hem on the top layer's free end. A click on it (lying behind
 * the box, the lid shut) puts it over the box.
 *
 * @returns the parts
 */
function foldedCover(): BoxPart[] {
  const { w, cloth, hem } = DUST_COVER.folded;
  const { inBox } = FOLDED_PLACE;
  const mark = { dustCover: "folded", toggles: { device: "dustCover", needs: NEEDS, blockedBy: "lid" } } as const;
  const band = foldedBand();
  const [low, high] = [band.end.y - cloth / 2 - hem.proud, band.end.y + cloth / 2 + hem.proud];
  const [from, to] = [band.end.z + band.heading * hem.proud, band.end.z - band.heading * hem.h];
  return [
    {
      kind: "profile",
      name: "dust-cover-folded",
      material: "coverFabric",
      thickness: w,
      outline: band.outline,
      position: inBox,
      ...mark,
    },
    {
      kind: "profile",
      name: "dust-cover-folded-hem",
      material: "black",
      thickness: w + 2 * hem.proud,
      outline: [
        { z: from, y: low },
        { z: to, y: low },
        { z: to, y: high },
        { z: from, y: high },
      ],
      position: inBox,
      ...mark,
    },
  ];
}

/**
 * The cover over the box: a skin of cloth in the box's shape, open below, its
 * edges rounded; the ribs of its seams and its black hem. A click on it takes
 * it off again.
 *
 * @returns the parts
 */
function wrappedCover(): BoxPart[] {
  const { above, rounding, corner, cloth, hem, rib } = DUST_COVER;
  // (how far the hem reaches from the cloth's middle, outwards and inwards)
  const lap = cloth / 2 + hem.over;
  const mark = { dustCover: "on", toggles: { device: "dustCover" } } as const;
  const outline = coverOutline(0);
  const [, , slopeTop, slopeFoot] = outline;
  const across = COVER_SIZE.w - 2 * rib.in;
  return [
    {
      kind: "profile",
      name: "dust-cover",
      material: "coverFabric",
      thickness: COVER_SIZE.w,
      outline,
      rounding,
      corner,
      open: "below",
      position: { x: 0, y: 0, z: 0 },
      ...mark,
    },
    // the seams round the two side panels: narrow strips along the outline, nothing across the box
    ...[-1, 1].map((side, i): BoxPart => ({
      kind: "profile",
      name: `dust-cover-rib-side-${i + 1}`,
      material: "coverFabric",
      thickness: rib.w,
      outline: [...coverOutline(rib.proud), ...coverOutline(-rib.deep).reverse()],
      corner,
      position: { x: side * (COVER_SIZE.w / 2 - rib.in), y: 0, z: 0 },
      ...mark,
    })),
    // the seams across the front: where the top meets the slanted panel, and that the upright front
    {
      name: "dust-cover-rib-top",
      material: "coverFabric",
      size: { w: across, h: 2 * rib.proud, d: rib.w },
      position: { x: 0, y: slopeTop.y, z: slopeTop.z - corner },
      ...mark,
    },
    {
      name: "dust-cover-rib-front",
      material: "coverFabric",
      size: { w: across, h: rib.w, d: 2 * rib.proud },
      position: { x: 0, y: slopeFoot.y - corner, z: slopeFoot.z },
      ...mark,
    },
    // the hem: a band all round the cover's lower edge, over the cloth outside and inside
    {
      kind: "flat",
      name: "dust-cover-hem",
      material: "black",
      thickness: hem.h,
      outline: roundedRectangle(COVER_SIZE.w + 2 * lap, COVER_SIZE.d + 2 * lap, rounding + lap, hem.steps),
      holes: [roundedRectangle(COVER_SIZE.w - 2 * lap, COVER_SIZE.d - 2 * lap, rounding - lap, hem.steps)],
      position: { x: DUST_COVER_ANCHOR.x, y: above + hem.h / 2, z: DUST_COVER_ANCHOR.z },
      ...mark,
    },
  ];
}

/** The dust cover's parts: folded (as it lies in the box) and over the box; the 3D view shows one of the two. */
export const DUST_COVER_PARTS: readonly BoxPart[] = [...foldedCover(), ...wrappedCover()];
