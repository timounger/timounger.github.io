/**
 * The white paving for the blind on the pavements either side of the crossing
 * by the bridge, as measured in the aerial photos: slabs along the kerb, a
 * strip of plates with studs across the pavement that leads to the traffic
 * light's pole, plates with ribs where it ends and beside the pole, the ribs
 * pointing across the street. The plates' studs and ribs are drawn after a
 * photo of such a crossing. In the scene's centimeters.
 *
 * @module
 */
import type { BoxPart } from "./box-model";
import { beam, ORIGIN, type Spot } from "./festival-shapes";
import { streetAt, STREET_WIDTH } from "./festival-survey";

/** A plate for the blind (cm): how long and wide it is; its picture shows `across` by `across` of them. */
export const GUIDE_PLATE = { s: 30, across: 2 };

/** Plates of one kind: from where to where along the kerb, and how far behind it they begin and end (cm). */
export interface GuideField {
  /** What is on them. */
  look: "guideStuds" | "guideRibs";
  /** Where they begin along the kerb. */
  from: number;
  /** Where they end along the kerb. */
  to: number;
  /** How far behind the kerb they begin. */
  near: number;
  /** How far behind the kerb they end. */
  far: number;
}

/**
 * One side of the crossing (the same on both): the `slabs` along the kerb,
 * `from` its stones' backs on, `gap` between them; the ribbed plates at the end of the `strip` and in the
 * `field` beside the pole, `deep`; the `pole`, along the kerb and behind it;
 * how high slabs and plates lie over the pavement.
 */
const SIDE = {
  slabs: { count: 4, l: 97, gap: 1, from: 12, d: 24, h: 0.3 },
  strip: { from: 52, to: 142 },
  field: { from: 190, to: 370 },
  deep: 60,
  pole: { along: 167, back: 92 },
  over: 0.25,
};

/** Where the slabs begin on either side (x), which way the pavement lies from the kerb (z), and how many plates long the strip is. */
const PLACES = [
  { x: -810, kerb: 0, way: -1, strip: 10 },
  { x: -734, kerb: STREET_WIDTH, way: 1, strip: 10 },
] as const;

/** One side of the crossing: a point on it so far along the kerb and so far behind it, and its plates. */
export interface GuideSide {
  /** A point on the ground. */
  at: (along: number, back: number) => Spot;
  /** Which way the pavement lies from the kerb. */
  way: 1 | -1;
  /** Its plates. */
  fields: readonly GuideField[];
  /** Where the traffic light's pole stands. */
  pole: Spot;
}

/** Both sides of the crossing, the tent's first. */
export const GUIDE_SIDES: readonly GuideSide[] = PLACES.map(({ x, kerb, way, strip }) => {
  const { slabs, field, deep, pole } = SIDE;
  const l = slabs.count * slabs.l;
  const rise = streetAt(x + l) - streetAt(x);
  const unit = Math.hypot(l, rise);
  const [cos, sin] = [l / unit, rise / unit];
  const at = (along: number, back: number): Spot => ({
    x: x + cos * along - sin * way * back,
    z: streetAt(x) + kerb + sin * along + cos * way * back,
  });
  const near = slabs.d;
  const far = near + deep;
  return {
    at,
    way,
    fields: [
      { look: "guideRibs", ...SIDE.strip, near, far },
      { look: "guideStuds", ...SIDE.strip, near: far, far: near + strip * GUIDE_PLATE.s },
      { look: "guideRibs", ...field, near, far },
    ],
    pole: at(pole.along, pole.back),
  };
});

/**
 * The white paving for the blind on both pavements.
 *
 * @param paved - the pavements' height
 * @returns its parts
 */
export function guidePaving(paved: number): BoxPart[] {
  const { slabs, over } = SIDE;
  const picture = GUIDE_PLATE.s * GUIDE_PLATE.across;
  const middle = (slabs.from + slabs.d) / 2;
  return GUIDE_SIDES.flatMap(({ at, way, fields }, i) => [
    ...Array.from({ length: slabs.count }, (_, k): BoxPart => {
      const from = k * (slabs.l + slabs.gap);
      const ends: [Spot, Spot] = [at(from, middle), at(from + slabs.l, middle)];
      return beam(`outside-guide-slab-${i + 1}-${k + 1}`, "guideSlab", ends, paved, slabs.h, slabs.d - slabs.from);
    }),
    ...fields.map(({ look, from, to, near, far }, k): BoxPart => {
      // the picture's lower edge always lies towards +z, so its light falls the way the sun does
      const [low, high] = way < 0 ? [near, far] : [far, near];
      return {
        kind: "quad",
        name: `outside-guide-field-${i + 1}-${k + 1}`,
        material: look,
        picture: true,
        clip: { left: 0, right: (to - from) / picture, bottom: 0, top: (far - near) / picture },
        points: [at(from, low), at(to, low), at(to, high), at(from, high)].map((p) => ({ ...p, y: paved + over })),
        position: ORIGIN,
      };
    }),
  ]);
}
