/**
 * The cable bridges across the ways outside the festival tent: black rubber
 * ramps with five channels for the cables under a yellow lid ("Defender
 * Midi", 87 x 53.8 x 5.5 cm each), one put to the other, and where they lie as
 * measured in the aerial photos.
 *
 * @module
 */
import type { BoxPart, PictureClip, Vec3 } from "./box-model";
import { block, FESTIVAL_FAIR_SPOTS, FESTIVAL_FENCE_SPOTS, type TurnedParts } from "./festival-scene";
import { ORIGIN } from "./festival-shapes";

/** The ground they lie on. */
const { ground: GROUND } = FESTIVAL_FAIR_SPOTS;

/**
 * One bridge (cm): `l` long, `w` wide and `h` high, its outer edges `edge`
 * high; its yellow `lid` (as wide, as thick); the `channels` for the cables;
 * the `lugs` it is joined with to the next one; how far its rubber lies below
 * the picture on it (`under`).
 */
export const CABLE_BRIDGE = {
  l: 87,
  w: 53.8,
  h: 5.5,
  edge: 0.8,
  lid: { w: 26.4, t: 0.6 },
  channels: { count: 5, w: 3.7, h: 3.4, up: 0.9, every: 5 },
  lugs: { l: 5, w: 8, h: 3.6, at: 18 },
  under: 0.15,
};

/** Its picture seen from above, from its far edge to its near one: the shares its two slopes and its lid take. */
export const CABLE_BRIDGE_PICTURE = (() => {
  const { w, h, edge, lid } = CABLE_BRIDGE;
  const slope = Math.hypot((w - lid.w) / 2, h - edge);
  const whole = 2 * slope + lid.w;
  return { slope: slope / whole, lid: lid.w / whole, whole };
})();

/**
 * One bridge's parts, lying along x.
 *
 * @param name - the start of its parts' names
 * @param x - its middle
 * @returns the parts
 */
function bridge(name: string, x: number): BoxPart[] {
  const { l, w, h, edge, lid, channels, under } = CABLE_BRIDGE;
  const [out, top] = [w / 2, lid.w / 2];
  const { slope } = CABLE_BRIDGE_PICTURE;
  const y = (up: number): number => GROUND + up;
  const line = (z: number, up: number): [Vec3, Vec3] => [
    { x: x - l / 2, y: y(up), z },
    { x: x + l / 2, y: y(up), z },
  ];
  // (its face from its near edge to its far one: the picture's lower edge is the near one)
  const face = (part: string, near: [Vec3, Vec3], far: [Vec3, Vec3], bottom: number, upper: number): BoxPart => {
    const clip: PictureClip = { left: 0, right: 1, bottom, top: upper };
    return {
      kind: "quad",
      name: `${name}-${part}`,
      material: "cableBridge",
      picture: true,
      clip,
      points: [near[0], near[1], far[1], far[0]],
      position: ORIGIN,
    };
  };
  return [
    {
      kind: "profile",
      name: `${name}-rubber`,
      material: "black",
      thickness: l,
      outline: [
        { z: -out, y: y(0) },
        { z: out, y: y(0) },
        { z: out, y: y(edge - under) },
        { z: top, y: y(h - lid.t) },
        { z: -top, y: y(h - lid.t) },
        { z: -out, y: y(edge - under) },
      ],
      holes: Array.from({ length: channels.count }, (_, i) => {
        const z = (i - (channels.count - 1) / 2) * channels.every;
        const [low, high] = [y(channels.up), y(channels.up + channels.h)];
        return [
          { z: z - channels.w / 2, y: low },
          { z: z + channels.w / 2, y: low },
          { z: z + channels.w / 2, y: high },
          { z: z - channels.w / 2, y: high },
        ];
      }),
      position: { x, y: 0, z: 0 },
    },
    block(
      `${name}-lid`,
      "pennantYellow",
      { x, y: y(h - under - (lid.t - under) / 2), z: 0 },
      { w: l, h: lid.t - under, d: lid.w },
    ),
    face("slope-near", line(out, edge), line(top, h), 0, slope),
    face("top", line(top, h), line(-top, h), slope, 1 - slope),
    face("slope-far", line(-top, h), line(-out, edge), 1 - slope, 1),
  ];
}

/**
 * Bridges put one to the other, lying along x with their middle at the
 * origin, the first one's lugs reaching out.
 *
 * @param name - the start of their parts' names
 * @param count - how many
 * @returns their parts
 */
function row(name: string, count: number): BoxPart[] {
  const { l, lugs } = CABLE_BRIDGE;
  const from = (-count * l) / 2;
  return [
    ...[-1, 1].map((side, i) =>
      block(
        `${name}-lug-${i + 1}`,
        "black",
        { x: from - lugs.l / 2, y: GROUND + lugs.h / 2, z: side * lugs.at },
        { w: lugs.l, h: lugs.h, d: lugs.w },
      ),
    ),
    ...Array.from({ length: count }, (_, i) => bridge(`${name}-${i + 1}`, from + (i + 1 / 2) * l)).flat(),
  ];
}

/** A quarter turn. */
const QUARTER_TURN = Math.PI / 2;

/** So many in each of the rows, their middles (cm): the street's as measured in the photos, the car park's in the middle of its way. */
const PLACES = {
  street: { count: 7, turn: 0.058, z: 446 },
  park: { count: 5, x: 2077, z: -636 },
};

/**
 * Where they lie: across the street beside the tent, up to the car park's
 * kerb; and across the whole way through the car park, from kerb to kerb.
 */
export const FESTIVAL_CABLE_BRIDGES: readonly TurnedParts[] = (() => {
  const { way } = FESTIVAL_FENCE_SPOTS;
  const { street, park } = PLACES;
  const half = (street.count * CABLE_BRIDGE.l * Math.cos(street.turn)) / 2;
  return [
    {
      parts: row("outside-cable-bridge-street", street.count),
      at: { x: way.to - half, y: 0, z: street.z, turn: street.turn },
    },
    { parts: row("outside-cable-bridge-park", park.count), at: { x: park.x, y: 0, z: park.z, turn: -QUARTER_TURN } },
  ];
})();
