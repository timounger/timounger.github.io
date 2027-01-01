/**
 * All the 3D view needs for the festival tent, in one module: the view loads
 * it (and with it the tent's parts, its people and their files' loader) only
 * when the tent is first shown, so the box alone starts with less code.
 *
 * @module
 */
export {
  FESTIVAL_BOX_RISE,
  FESTIVAL_CAMERA_REACH,
  FESTIVAL_FLOOR,
  FESTIVAL_FRAME_PARTS,
  FESTIVAL_FRYER_BASKET,
  FESTIVAL_GRILL_SAUSAGE,
  FESTIVAL_GROUND,
  FESTIVAL_KITCHEN_PRINTER,
  FESTIVAL_OUTSIDE_PARTS,
  FESTIVAL_PAN,
  FESTIVAL_PARTS,
  FESTIVAL_POWER_PARTS,
  FESTIVAL_REPEATS,
  FESTIVAL_SHADOW_CASTERS,
  FESTIVAL_SPIN,
  FESTIVAL_SPITS,
  FESTIVAL_START_VIEW,
  floorRise,
  holdCameraOnMap,
} from "../lib/festival-scene";
export {
  basketLift,
  FESTIVAL_CASHIER,
  FESTIVAL_FIGURE_REPEATS,
  FESTIVAL_MUSICIANS,
  FESTIVAL_PACE,
  FESTIVAL_PEOPLE_REPEATS,
  FESTIVAL_WALKERS,
  nearBand,
  sausageTurn,
  waiterAt,
  WALK,
  WORKER_ROUTES,
} from "../lib/festival-people";
export { FESTIVAL_CAROUSEL, FESTIVAL_CAROUSEL_SPIN, FESTIVAL_FAIR_PARTS } from "../lib/festival-fair";
export { FESTIVAL_FENCE_PARTS } from "../lib/festival-fences";
export { FESTIVAL_GROUNDS_PARTS } from "../lib/festival-grounds";
export { FESTIVAL_TURNED } from "../lib/festival-turned";
export { createTraffic, type Traffic } from "../lib/festival-traffic";
export { CAR_FILES, FESTIVAL_CARS, FESTIVAL_TRAFFIC, type DrivingCar } from "../lib/festival-cars";
export { INSTRUMENT_FILES, INSTRUMENT_MODEL } from "../lib/instrument-model";
export { armPose, CLIP_FILES, PERSON_FILES } from "../lib/person-model";
export { readsFuelSign } from "./fuel-sign-view";
export { createModelQueue, withSharedClips } from "./model-loader";
export { createCarMaterials, parkedCars, rollingCar, type RollingCar } from "./parked-cars";
export { bakeFigure, placeFigure, poseFigure, rigFigure } from "./person-figure";
export { createShootingGame } from "./shooting-game";
export { createSignalButton } from "./signal-button";
export { createWalkControls } from "./walk-controls";

/** The tent's kit, once loaded. */
export type FestivalKit = typeof import("./festival-kit");
