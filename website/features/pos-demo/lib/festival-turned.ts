/**
 * What stands turned outside the festival tent, all in one list: each group of
 * parts in a frame of its own, with where that lies. The 3D view draws them,
 * who walks there goes round them, trees and cars keep clear of them.
 *
 * @module
 */
import { partBounds, type Bounds, type BoxPart } from "./box-model";
import { FESTIVAL_BANK } from "./festival-bank";
import { FESTIVAL_BIKE_REPAIR } from "./festival-bike-repair";
import { FESTIVAL_BARRIERS } from "./festival-barriers";
import { FESTIVAL_CABLE_BRIDGES } from "./festival-cable-bridges";
import { FESTIVAL_CHARGING_STATION } from "./festival-charging-station";
import { FESTIVAL_TENNIS } from "./festival-fences";
import { FESTIVAL_FIRE_ENGINES } from "./festival-fire-engines";
import { FESTIVAL_FIRE_STATION } from "./festival-fire-station";
import { FESTIVAL_HOME } from "./festival-home";
import { FESTIVAL_HOME_COURT } from "./festival-home-court";
import { FESTIVAL_NEIGHBOURS } from "./festival-neighbours";
import { FESTIVAL_TRAFFIC_LIGHTS } from "./festival-roadside";
import {
  FESTIVAL_BEER_TRAILER,
  FESTIVAL_COOL_TRAILER,
  FESTIVAL_HOME_STAIRS,
  FESTIVAL_HOME_STEPS,
  FESTIVAL_PETROL,
  FESTIVAL_PITCH,
  FESTIVAL_PLAY,
  FESTIVAL_RIVER,
  FESTIVAL_RIVER_BELOW,
  FESTIVAL_RIVER_FURTHER,
  type Placement,
  type TurnedParts,
} from "./festival-scene";
import { FESTIVAL_VEHICLES } from "./festival-vehicles";

/** What stands turned on the ground: houses, trailers, the wobble bridge. */
export const FESTIVAL_TURNED_SOLIDS: readonly TurnedParts[] = [
  FESTIVAL_HOME,
  FESTIVAL_HOME_COURT,
  FESTIVAL_HOME_STAIRS,
  FESTIVAL_PLAY,
  FESTIVAL_FIRE_STATION,
  ...FESTIVAL_FIRE_ENGINES,
  FESTIVAL_PETROL,
  FESTIVAL_BANK,
  ...FESTIVAL_NEIGHBOURS,
  ...FESTIVAL_TRAFFIC_LIGHTS,
  ...FESTIVAL_VEHICLES,
  FESTIVAL_BEER_TRAILER,
  FESTIVAL_COOL_TRAILER,
  FESTIVAL_TENNIS,
  ...FESTIVAL_BARRIERS,
  ...FESTIVAL_CABLE_BRIDGES,
  FESTIVAL_BIKE_REPAIR,
  FESTIVAL_CHARGING_STATION,
];

/** Everything that is turned: that, and what lies lower than the ground (the stream, the football pitch) or is walked on (the steps before the home). */
export const FESTIVAL_TURNED: readonly TurnedParts[] = [
  FESTIVAL_RIVER,
  FESTIVAL_RIVER_BELOW,
  FESTIVAL_RIVER_FURTHER,
  FESTIVAL_PITCH,
  FESTIVAL_HOME_STEPS,
  ...FESTIVAL_TURNED_SOLIDS,
];

/** How long (cm) a box standing aslant may be before it is cut into pieces: the box round it would reach too far. */
const ASLANT = 200;

/**
 * A box in a frame of its own where that frame lies: turned round the upright
 * axis and moved there.
 *
 * @param b - the box in its frame
 * @param at - where the frame lies
 * @returns the box round the turned one
 */
export function placed(b: Bounds, at: Placement): Bounds {
  const turn = at.turn ?? 0;
  const corners = [b.min.x, b.max.x].flatMap((x) =>
    [b.min.z, b.max.z].map((z) => ({
      x: x * Math.cos(turn) + z * Math.sin(turn),
      z: -x * Math.sin(turn) + z * Math.cos(turn),
    })),
  );
  const xs = corners.map((c) => c.x + at.x);
  const zs = corners.map((c) => c.z + at.z);
  return {
    min: { x: Math.min(...xs), y: b.min.y + at.y, z: Math.min(...zs) },
    max: { x: Math.max(...xs), y: b.max.y + at.y, z: Math.max(...zs) },
  };
}

/**
 * Cuts a big box into pieces, across and along.
 *
 * @param b - the box
 * @returns its pieces
 */
function pieces(b: Bounds): Bounds[] {
  const cut = (from: number, to: number): [number, number][] => {
    const count = Math.max(1, Math.ceil((to - from) / ASLANT));
    return Array.from({ length: count }, (_, i) => [
      from + ((to - from) * i) / count,
      from + ((to - from) * (i + 1)) / count,
    ]);
  };
  return cut(b.min.x, b.max.x).flatMap(([left, right]) =>
    cut(b.min.z, b.max.z).map(([far, near]) => ({
      min: { x: left, y: b.min.y, z: far },
      max: { x: right, y: b.max.y, z: near },
    })),
  );
}

/**
 * The boxes round turned parts where they stand, the big ones in pieces.
 *
 * @param turned - the parts and where their frame lies
 * @param solids - the boxes round one part in its frame (the one round all of it when left out)
 * @returns the boxes
 */
export function turnedBounds(
  turned: TurnedParts,
  solids: (part: BoxPart) => Bounds[] = (part) => [partBounds(part)],
): Bounds[] {
  return turned.parts
    .flatMap(solids)
    .flatMap(pieces)
    .map((b) => placed(b, turned.at));
}
