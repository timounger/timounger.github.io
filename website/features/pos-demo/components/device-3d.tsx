/**
 * Rotatable 3D view of the BonPrinter Box (three.js). The box is built from the
 * part list in box-model.ts; the monitor shows a screenshot of the POS app.
 * Loaded on demand, so the three.js bundle only downloads when the 3D view opens.
 *
 * @module
 */
"use client";

import {
  Archive,
  Cable,
  Footprints,
  Import,
  Music,
  PackageOpen,
  Printer,
  RotateCcw,
  Square,
  Squircle,
  Tent,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactElement } from "react";
import { clearMusicConsent, readMusicConsent, saveMusicConsent } from "../lib/music-consent";
import { createDragCursor } from "./drag-cursor";
import { createFuelSign } from "./fuel-sign";
import { dragButtons, keepMenuClosed } from "./mouse-drag";
import { createPanKeys } from "./pan-keys";
import { createTentMusic, type TentMusic } from "./tent-music";
import { createInfoPicker, type InfoHover } from "./info-picker";
import { createTogglePicker, type ToggleHover, type ToggleMesh } from "./toggle-picker";
import { infoDeviceOf, type InfoDevice } from "../lib/part-info";
import { VIEW_3D_SIZE } from "./view-3d-size";
import type { ShootingGame } from "./shooting-game";
import type { SignalButton } from "./signal-button";
import type { WalkControls } from "./walk-controls";
import { currentDemoRoute, writeDemoRoute } from "./use-demo-route";
import type { DrivingCar, FestivalKit, RollingCar, Traffic } from "./festival-kit";
import { createTrailerPrints, type TrailerPrints } from "./trailer-prints";
import { createFairPrints, type FairPrints } from "./fair-prints";
import { createFencePrints, type FencePrints } from "./fence-prints";
import { createBankFlagPrint } from "./bank-flag-canvas";
import { createPumpPrints } from "./fuel-pump-canvas";
import { createResidenceSign } from "./residence-sign";
import { createChargerSigns } from "./charging-station-canvas";
import { createRepairSigns, REPAIR_GREEN } from "./bike-repair-canvas";
import { createBoardAd } from "./board-ad-canvas";
import { createSolarPanel } from "./solar-panel-canvas";
import { createTubeGeometry, roundSegments, tubePath } from "./tube-geometry";
import { View3DLoading } from "./view-3d-loading";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { type GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { FigureRig } from "./person-figure";
import type { InstrumentFile } from "../lib/instrument-model";
import { EXIT_SIGN_FACE } from "../lib/exit-sign-face";
import { currentFuelRows } from "../lib/fuel-prices";
import { FIRE_SIGN_FACE } from "../lib/fire-sign-face";
import type { ClipSet, PersonFigure, PersonFile } from "../lib/person-model";
import { T } from "../i18n/translations";
import {
  BOX_PARTS,
  KITCHEN_COVER_HINGE,
  DEBUG_DISPLAY_PARTS,
  DEBUG_PC_PARTS,
  DEBUG_FRITZBOX_PARTS,
  FRITZBOX_NAMES,
  type FritzNames,
  DEBUG_ROUTER_PARTS,
  KITCHEN_PRINTER_PARTS,
  COVER_HINGE,
  COVER_OPEN_ANGLE,
  DRAWER_TRAVEL,
  TERMINAL_MIDDLE,
  terminalPose,
  PRINTER_TERMINAL_MIDDLE,
  printerTerminalPose,
  SOLO_PRINTER_HINGE,
  PANEL_PC_PARTS,
  SMARTPHONE_PARTS,
  SOLO_PRINTER_PARTS,
  WRISTBAND_PARTS,
  soloPrinterFold,
  kitchenLidPose,
  kitchenCornerPose,
  TSE_STICK_PIVOT,
  tseStickPose,
  kitchenCableAt,
  LID_HINGE,
  LID_OPEN_ANGLE,
  holderPose,
  sleevePathAt,
  powerCableAt,
  lidChainPoses,
  type ChainLinkPose,
  BOX_SHELL_PARTS,
  modelBounds,
  type BoxMaterial,
  type BoxPart,
  type FlatPart,
  type ReliefPart,
  type Openable,
  type PictureClip,
  type PrinterState,
  type RoundedPlatePart,
  type SectionPart,
  type Vec3,
} from "../lib/box-model";
import { MAXIMIZED_ASPECT } from "../lib/monitor-screen";
import { AT_START, displayStandsInside, nextOpen } from "../lib/open-state";
import { DUST_COVER_ANCHOR, DUST_COVER_PARTS, foldedCoverOffset, wrappedCoverPose } from "../lib/dust-cover";
import { fitScale } from "../lib/lettering";
import { type Axis, cutAcrossGrain, grainAxis, varnished } from "../lib/wood-grain";
import { createMonitorScreen } from "./monitor-screen-texture";
import { drawSymbol, PRINTER_SYMBOLS, SYMBOL_LINE } from "../lib/printer-symbols";
import { drawCableBridge } from "./cable-bridge-canvas";
import { drawManholeCover, drawTableNet } from "./cast-iron-canvas";
import { drawStreetDrain } from "./street-drain-canvas";
import { drawGuideRibs, drawGuideStuds } from "./guide-plate-canvas";
import { drawStandingFigure, drawWalkingFigure } from "./signal-figure-canvas";
import { drawGravel, drawPlanks, drawRoughConcrete } from "./floor-canvas";
import { drawGrain, GLAZED_SPRUCE, type Grain, SPRUCE } from "./wood-grain-canvas";
import { CUSTOMER_DISPLAY_COLUMNS, CUSTOMER_DISPLAY_TOTAL, customerDisplayLines } from "../lib/customer-display";
import { CARD_TERMINAL_AMOUNT } from "../lib/card-terminal";
import { meshRelief } from "../lib/relief-mesh";
import { meshSmooth, POINT_SIZE } from "../lib/smooth-mesh";
import type { Round } from "../lib/festival-people";
import { VIEW_DEPTH, nearPlane } from "../lib/view-depth";
import { SKY, skySpot, skyStretch } from "../lib/festival-sky";
import { shadowsDue } from "../lib/shadow-refresh";
import { type Lang } from "../types";

/** Props for the {@link Device3D} component. */
export interface Device3DProps {
  /** Current UI language, for the hint and button texts. */
  lang: Lang;
}

/** Screenshot of the maximized POS app shown on the monitor (above the taskbar). */
const SCREEN_IMAGE = "/img/monitor_screen.webp";
/** BonPrinter app icon in the taskbar on the monitor. */
const APP_ICON = "/pos-demo/app.png";
/** The "KASSE" sign on the back of the box. */
const CASH_SIGN_IMAGE = "/img/sign_cash.webp";
/** The rental advert on the back of the printer holder. */
const RENTAL_SIGN_IMAGE = "/img/sign_rental.webp";
const BOX_ID_IMAGE = "/img/sign_box_id.webp";

/** Camera settings: field of view (degrees) and starting direction (its clipping: see VIEW_DEPTH). */
const CAMERA = {
  fov: 35,
  direction: { x: 0.55, y: 0.35, z: 1 },
  // in the festival tent from the front right, past the person to the monitor
  festivalDirection: { x: 1, y: 0.55, z: 0.7 },
  margin: 0.95,
};
/**
 * Orbit settings: damping, auto-rotation speed, zoom range relative to the
 * start distance (close enough for the printer's LEDs), and how far the
 * point turned about may be moved past the model's bounds (a share of its size).
 */
const ORBIT = { damping: 0.08, autoRotateSpeed: 1.2, minZoom: 0.1, maxZoom: 2.2, panMargin: 0.1 };

/** Milliseconds in a second (the frames' times are in milliseconds, the spits' speed in turns per second). */
const MS_PER_SECOND = 1000;
/** How many of the people's and the instruments' files load at a time (the others wait their turn). */
const MODEL_FETCHES = 6;
/** Light colors, intensities and positions (centimeters, like the model). */
const LIGHT = {
  sky: 0xffffff,
  ground: 0x8a94a6,
  ambient: 1.1,
  key: 2.2,
  keyPosition: { x: 70, y: 140, z: 90 },
  fill: 1.4,
  fillPosition: { x: -90, y: 60, z: -80 },
  under: 0.9,
  underPosition: { x: 20, y: -120, z: 40 },
  shadowMapSize: 2048,
  shadowExtent: 90,
  // in the festival tent the shadows reach the chair and the person on the tent floor
  festivalShadowExtent: 160,
  shadowFar: 400,
  shadowBias: -0.0005,
};
/** Size and darkness of the floor that catches the box's shadow. */
const FLOOR = { size: 600, shadowOpacity: 0.18 };
/** Upper limit for the device pixel ratio, to keep phones fast. */
const MAX_PIXEL_RATIO = 2;
/** How long the printer's paper cover takes to swing fully open or shut, in milliseconds. */
const COVER_SWING_MS = 600;
/** How long the cash drawer takes to slide fully open or shut, in milliseconds. */
const DRAWER_SLIDE_MS = 500;
/** How long the lid takes to swing fully open or shut, in milliseconds. */
const LID_SWING_MS = 900;
/**
 * The LEDs: the power LEDs (printer, mini PC's standby symbol) blue, the NFC
 * reader's green, glowing while the box has power; dark grey without.
 */
const LED = { on: 0x2f6bff, green: 0x22c55e, orange: 0xff8a1a, glow: 1.2, bright: 3, off: 0x2a3138 };
/**
 * The symbols printed beside the printer's feed button and LEDs, and the
 * triangle on its cover-open lever (canvas pixels): white, the triangle in `mark`.
 */
const PRINTER_SYMBOL = {
  size: 128,
  color: "#ffffff",
  // the lever's triangle: the lever's own grey, only pressed in a little (a shadow along its top
  // edge, light along its lower edges, `edge` canvas pixels)
  mark: { fill: "#6e6f73", shade: "#55565a", light: "#86878b", edge: 5 },
};
/** Grey of the printer's cover-open lever (from the photo). */
const LEVER_GREY = 0x6e6f73;
/**
 * The standby symbol on the mini PC's power button (canvas pixels): a ring
 * open on one side and a bar out through the gap. `facing` is where the gap
 * points (canvas angle): to the image's top; the model turns the picture so
 * that this points to the PC's lid (photo of the PC's front).
 */
const POWER_SYMBOL = { size: 128, radius: 38, line: 13, gap: 0.6, bar: 46, facing: -Math.PI / 2 };
/** Screens with a picture (the texture as it is) and black ones, without power (nothing of the picture shows). */
const SCREEN = { on: 0xffffff, off: 0x000000 };
/** Time for the power cable to move into the box or out (ms): pull forward, lift, move over, lower. */
const CABLE_MOVE_MS = 2400;
/** Time for the printer's holder to move into the box or out (ms): lift, turn, move over, lower. */
const HOLDER_MOVE_MS = 2400;
/** Time the card terminal takes out of its cradle onto the floor, in milliseconds. */
const TERMINAL_MOVE_MS = 2000;
/** Green of the lines on the wristband's pad (from the photo). */
const WRISTBAND_GREEN = 0xa4d65e;

/** The smartphone's dark glass (its screen is off). */
const PHONE_GLASS = 0x0b0c0e;

/** Time for the dust cover to be put over the box or taken off (ms): lift onto the lid, spread, pull down. */
const DUST_COVER_MOVE_MS = 3200;
/** Printer, drawer and lid start closed; the choice is not stored. */
/** A device that opens and closes in the view, animated. */
interface Motion {
  /** How far it is open: 0 shut, 1 open. */
  open: number;
  /** Where it is heading (0 or 1). */
  target: number;
  /** Time for the full way, in milliseconds. */
  durationMs: number;
  /** Shows the device at its current opening. */
  show: () => void;
}
/**
 * Tools for examining the model (a switch for the boards' sharp edges): only
 * on the developer's machine - with `next dev`, or in a build made with
 * NEXT_PUBLIC_DEBUG=1 - never on the published site.
 */
const DEBUG_TOOLS = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEBUG === "1";

/**
 * Info cards that name a device and say what it is (and what a click on it
 * does), shown in the view's upper left corner while the mouse rests on it: for now only on the developer's machine.
 */
const PART_INFO = DEBUG_TOOLS;

/** Gap between the mouse pointer and the tooltip above it, in pixels. */
const TOOLTIP_GAP_PX = 12;

/**
 * Checks once whether the browser can render WebGL (old browsers or a disabled
 * GPU cannot), so the view can show a notice instead of an empty area.
 *
 * @returns whether a WebGL context can be created
 */
function supportsWebGL(): boolean {
  const canvas = document.createElement("canvas");
  return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
}

/** Number of steps used to draw the rounded corners of a plate. */
const PLATE_CORNER_SEGMENTS = 8;

/**
 * Builds a plate facing the front (+z) with four rounded corners, centred on its middle.
 *
 * @param plate - the plate part (size and corner radius)
 * @returns the geometry
 */
function createRoundedPlateGeometry(plate: RoundedPlatePart): THREE.BufferGeometry {
  const { size } = plate;
  const x = size.w / 2;
  const y = size.h / 2;
  const r = Math.min(plate.radius, x, y);
  const quarter = Math.PI / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.absarc(x - r, -y + r, r, -quarter, 0, false);
  shape.lineTo(x, y - r);
  shape.absarc(x - r, y - r, r, 0, quarter, false);
  shape.lineTo(-x + r, y);
  shape.absarc(-x + r, y - r, r, quarter, Math.PI, false);
  shape.lineTo(-x, -y + r);
  shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI + quarter, false);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: size.d,
    bevelEnabled: false,
    curveSegments: PLATE_CORNER_SEGMENTS,
  });
  geometry.translate(0, 0, -size.d / 2);
  return geometry;
}

/** Number of steps used to round a profile's edges. */
const ROUNDING_SEGMENTS = 3;

/**
 * A wooden board's rounding: finer than the other parts' (`segments` steps
 * round an edge and round a corner), and shaded as one round surface - faces
 * meeting flatter than `crease` (radians) run into each other smoothly, real
 * corners keep their edge. A hole narrower than `tightHole` (cm, a sunk
 * screw's) is kept straight (see {@link createFlatGeometry}; `match`: how
 * exactly a point must lie on a hole point's way to count as moved along it).
 */
const BOARD_ROUNDING = { segments: 6, crease: 0.5, tightHole: 1.5, match: 1e-4 };

/**
 * Shades the sides of an extrusion (its rounded edges, its rim and its
 * rounded corners) as one round surface; its two faces stay flat.
 *
 * @param geometry - the extrusion, as built
 * @returns the same geometry
 */
function withSmoothSides(geometry: THREE.ExtrudeGeometry): THREE.ExtrudeGeometry {
  // (an extrusion's corners come in two groups: first those of its faces, then those of its sides)
  const [, sides] = geometry.groups;
  if (sides) {
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const from = sides.start * POINT_SIZE;
    const side = new THREE.BufferGeometry();
    side.setAttribute(
      "position",
      new THREE.BufferAttribute(
        Float32Array.from(position.array.slice(from, from + sides.count * POINT_SIZE)),
        POINT_SIZE,
      ),
    );
    const smooth = toCreasedNormals(side, BOARD_ROUNDING.crease).getAttribute("normal");
    for (let i = 0; i < sides.count; i++) {
      normal.setXYZ(sides.start + i, smooth.getX(i), smooth.getY(i), smooth.getZ(i));
    }
    side.dispose();
  }
  return geometry;
}

/** A point of an outline and the way a rounding moves it: `reach` along `out` (out of the outline's inside). */
interface HoleMove {
  q: THREE.Vector2;
  out: THREE.Vector2;
  reach: number;
}

/**
 * The way the rounding of a board's edges moves the points of an outline (the
 * board's own or a hole's): along the bisector of the point's two edges.
 *
 * @param ring - the outline
 * @param radius - the rounding's radius
 * @returns the points with their ways
 */
function ringMoves(ring: THREE.Vector2[], radius: number): HoleMove[] {
  const turn = THREE.ShapeUtils.isClockWise(ring) ? 1 : -1;
  const normal = (a: THREE.Vector2, b: THREE.Vector2): THREE.Vector2 =>
    new THREE.Vector2(turn * (a.y - b.y), turn * (b.x - a.x)).normalize();
  return ring.map((q, i) => {
    const before = ring[(i + ring.length - 1) % ring.length];
    const after = ring[(i + 1) % ring.length];
    const out = normal(before, q).add(normal(q, after)).normalize();
    // (a sharper corner moves further: by the radius measured square to its edges)
    return { q, out, reach: radius / Math.max(out.dot(normal(q, after)), BOARD_ROUNDING.match) };
  });
}

/**
 * The way the rounding of a board's edges moves the points of a narrow hole
 * (see {@link BOARD_ROUNDING}): out of the hole.
 *
 * @param hole - the hole's outline
 * @param radius - the rounding's radius
 * @returns the points with their ways; none for a hole that is not narrow (or too narrow to be drawn tighter)
 */
function narrowHoleMoves(hole: THREE.Vector2[], radius: number): HoleMove[] {
  const box = new THREE.Box2().setFromPoints(hole);
  const across = Math.min(box.max.x - box.min.x, box.max.y - box.min.y);
  const narrow = radius > 0 && across < BOARD_ROUNDING.tightHole && across > 2 * radius;
  return narrow ? ringMoves(hole, radius) : [];
}

/**
 * Lays the two faces of a rounded extrusion with holes out anew. The
 * extrusion lays them out round its outline as the rounding draws it in, and
 * that outline folds up where a corner is rounded as tightly as the edges -
 * then a face can run across a hole. Here they are laid out round the outline
 * as drawn (`rings`) and set onto the points the rounding moves it to
 * (`laid`), taken from the extrusion's own so the faces keep meeting its sides.
 *
 * @param geometry - the extrusion, as built (its shape in x / y)
 * @param rings - the outline and the holes, as drawn
 * @param laid - where each of their points lies in the faces
 * @returns the same geometry
 */
function withFacesLaidOut(
  geometry: THREE.ExtrudeGeometry,
  rings: THREE.Vector2[][],
  laid: THREE.Vector2[][],
): THREE.ExtrudeGeometry {
  const { match } = BOARD_ROUNDING;
  const [faces, sides] = geometry.groups;
  const triangles = THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1));
  if (faces && sides) {
    const position = geometry.getAttribute("position");
    geometry.computeBoundingBox();
    const box = geometry.boundingBox ?? new THREE.Box3();
    const own: THREE.Vector2[] = [];
    for (let i = 0; i < position.count; i++) {
      if (position.getZ(i) - box.min.z < match) own.push(new THREE.Vector2(position.getX(i), position.getY(i)));
    }
    const nearest = (to: THREE.Vector2): THREE.Vector2 =>
      own.reduce((best, p) => (p.distanceToSquared(to) < best.distanceToSquared(to) ? p : best), own[0]);
    const points = laid.flat().map(nearest);
    // the lower face, then the upper one: each triangle turned so that it faces outwards
    const corners = [-1, 1].flatMap((side) =>
      triangles.flatMap((triangle) => {
        const [a, b, c] = triangle.map((k) => points[k]);
        const outwards = side * ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) > 0;
        return (outwards ? [a, b, c] : [a, c, b]).map((p) => ({ p, side }));
      }),
    );
    const z = (side: number): number => (side < 0 ? box.min.z : box.max.z);
    const laidOut = {
      position: corners.flatMap(({ p, side }) => [p.x, p.y, z(side)]),
      normal: corners.flatMap(({ side }) => [0, 0, side]),
      uv: corners.flatMap(({ p }) => [p.x, p.y]),
    };
    // (the faces come first in the extrusion, the sides follow them unchanged)
    for (const [name, values] of Object.entries(laidOut)) {
      const old = geometry.getAttribute(name);
      const kept = Array.from(old.array).slice(sides.start * old.itemSize, (sides.start + sides.count) * old.itemSize);
      geometry.setAttribute(name, new THREE.Float32BufferAttribute([...values, ...kept], old.itemSize));
    }
    geometry.clearGroups();
    geometry.addGroup(0, corners.length, faces.materialIndex);
    geometry.addGroup(corners.length, sides.count, sides.materialIndex);
  }
  return geometry;
}

/**
 * An outline without the points that lie on the one before them (as where a
 * straight side runs into a rounded corner).
 *
 * @param ring - the outline
 * @returns its distinct points
 */
function distinctPoints(ring: THREE.Vector2[]): THREE.Vector2[] {
  return ring.filter((p, i) => p.distanceTo(ring[(i + ring.length - 1) % ring.length]) > BOARD_ROUNDING.match);
}

/**
 * Puts an extrusion's narrow holes straight after its edges were rounded:
 * every point of a hole drawn tighter (see {@link createFlatGeometry}) goes
 * onto the hole's own outline.
 *
 * @param geometry - the extrusion, as built (its shape in x / y)
 * @param moves - the holes' points with their ways
 * @returns the same geometry
 */
function withStraightHoles(geometry: THREE.ExtrudeGeometry, moves: HoleMove[]): THREE.ExtrudeGeometry {
  const { match } = BOARD_ROUNDING;
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count && moves.length; i++) {
    const dx = position.getX(i);
    const dy = position.getY(i);
    const from = moves.find(({ q, out, reach }) => {
      const along = (dx - q.x) * out.x + (dy - q.y) * out.y;
      const off = Math.abs((dx - q.x) * out.y - (dy - q.y) * out.x);
      return off < match && along <= match && along >= -reach - match;
    });
    if (from) position.setXY(i, from.q.x, from.q.y);
  }
  if (moves.length) geometry.computeVertexNormals();
  return geometry;
}

/** Number of quarter turns in a full turn. */
const QUARTER_TURNS = 4;

/**
 * Turns the picture on a cuboid's faces by quarter turns, anticlockwise as
 * one looks at a face.
 *
 * @param geometry - the cuboid
 * @param turns - how many quarter turns
 * @returns the same geometry
 */
function withPictureTurned(geometry: THREE.BufferGeometry, turns: number): THREE.BufferGeometry {
  const uv = geometry.getAttribute("uv");
  const half = 1 / 2;
  const quarters = ((turns % QUARTER_TURNS) + QUARTER_TURNS) % QUARTER_TURNS;
  for (let i = 0; i < uv.count; i++) {
    let x = uv.getX(i) - half;
    let y = uv.getY(i) - half;
    // (a spot of the face shows what lay a quarter turn clockwise of it)
    for (let k = 0; k < quarters; k++) [x, y] = [y, -x];
    uv.setXY(i, x + half, y + half);
  }
  return geometry;
}

/**
 * Builds a flat-lying part: its outline seen from above, extruded upwards and
 * centred on its middle height, the top and bottom edges rounded. The
 * rounding widens every hole towards the faces and lays the faces out anew
 * around the widened holes; a narrow hole (a sunk screw's) would reach past
 * the board's edge and be closed over, so it is drawn tighter by as much, comes
 * out at its own size in the faces and is put straight below them.
 *
 * @param part - the flat part
 * @returns the geometry
 */
function createFlatGeometry(part: FlatPart): THREE.BufferGeometry {
  // Drawn as x / -z, so the quarter turn below stands the extrusion up along y and maps back onto +z
  const shape = cornerRoundedShape(
    part.outline.map((p) => new THREE.Vector2(p.x, -p.z)),
    part.corner,
  );
  const holes = (part.holes ?? []).map((hole) => hole.map((p) => new THREE.Vector2(p.x, -p.z)));
  const radius = part.rounding ?? 0;
  const moves = holes.map((hole) => narrowHoleMoves(hole, radius));
  holes.forEach((hole, i) => {
    const tighter = moves[i].map(({ q, out, reach }) => q.clone().addScaledVector(out, -reach));
    shape.holes.push(new THREE.Path(tighter.length ? tighter : hole));
  });
  const depth = part.thickness - 2 * radius;
  // (a board, its corners rounded too: rounded finer and shaded round)
  const board = radius > 0 && part.corner !== undefined;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: radius > 0,
    bevelThickness: radius,
    bevelSize: radius,
    bevelOffset: -radius,
    bevelSegments: board ? BOARD_ROUNDING.segments : ROUNDING_SEGMENTS,
    curveSegments: BOARD_ROUNDING.segments,
  });
  withStraightHoles(geometry, moves.flat());
  if (radius > 0 && holes.length) {
    const outline = distinctPoints(shape.getPoints(BOARD_ROUNDING.segments));
    // (the rounding draws the outline in and widens the holes - but for the narrow ones, kept straight)
    const drawnIn = ringMoves(outline, radius).map(({ q, out, reach }) => q.clone().addScaledVector(out, -reach));
    const widened = holes.map((hole, i) =>
      moves[i].length
        ? hole
        : ringMoves(hole, radius).map(({ q, out, reach }) => q.clone().addScaledVector(out, reach)),
    );
    withFacesLaidOut(geometry, [outline, ...holes], [drawnIn, ...widened]);
  }
  if (board) withSmoothSides(geometry);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -depth / 2, 0);
  if (part.tilt) geometry.rotateX(part.tilt);
  return geometry;
}

/**
 * An outline as a shape, its outer corners rounded (inner ones, as in a
 * notch, stay sharp); a corner between short sides is rounded less, by half
 * the shorter side at most.
 *
 * @param points - the outline's corners
 * @param radius - the corners' radius (0 or none: all stay sharp)
 * @returns the shape
 */
function cornerRoundedShape(points: THREE.Vector2[], radius = 0): THREE.Shape {
  const shape = new THREE.Shape();
  const turn = THREE.ShapeUtils.isClockWise(points) ? -1 : 1;
  points.forEach((corner, i) => {
    const before = points[(i + points.length - 1) % points.length];
    const after = points[(i + 1) % points.length];
    const back = before.clone().sub(corner);
    const on = after.clone().sub(corner);
    const reach = Math.min(radius, back.length() / 2, on.length() / 2);
    // (which way the outline turns here: outwards at an outer corner)
    const outer = turn * (-back.x * on.y + back.y * on.x) > 0;
    if (radius > 0 && outer && reach > 0) {
      const from = corner.clone().addScaledVector(back.normalize(), reach);
      const to = corner.clone().addScaledVector(on.normalize(), reach);
      if (i === 0) shape.moveTo(from.x, from.y);
      else shape.lineTo(from.x, from.y);
      shape.quadraticCurveTo(corner.x, corner.y, to.x, to.y);
    } else if (i === 0) {
      shape.moveTo(corner.x, corner.y);
    } else {
      shape.lineTo(corner.x, corner.y);
    }
  });
  shape.closePath();
  return shape;
}

/**
 * Draws a board's shape out along z round its middle, the edges of both faces
 * rounded (finely, shaded round): the bevel adds its radius on both faces and grows the outline by
 * it, so the extrusion is shortened and the bevel starts inset - the outer
 * size stays exact.
 *
 * @param shape - the outline (in x/y)
 * @param thickness - how thick the part is in all
 * @param radius - the rounding's radius
 * @returns the geometry, its middle at z = 0
 */
function roundedExtrusion(shape: THREE.Shape, thickness: number, radius: number): THREE.BufferGeometry {
  const depth = thickness - 2 * radius;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: radius,
    bevelSize: radius,
    bevelOffset: -radius,
    bevelSegments: BOARD_ROUNDING.segments,
    curveSegments: BOARD_ROUNDING.segments,
  });
  withSmoothSides(geometry);
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

/**
 * A board as a cuboid with the edges round its two largest faces rounded,
 * and those faces' corners.
 *
 * @param size - its size
 * @param size.w - its width (x)
 * @param size.h - its height (y)
 * @param size.d - its depth (z)
 * @param radius - the rounding's radius
 * @param corner - the corners' radius
 * @returns the geometry, centred
 */
function createBoardGeometry(
  size: { w: number; h: number; d: number },
  radius: number,
  corner?: number,
): THREE.BufferGeometry {
  const rectangle = (a: number, b: number): THREE.Shape =>
    cornerRoundedShape(
      [
        new THREE.Vector2(-a / 2, -b / 2),
        new THREE.Vector2(a / 2, -b / 2),
        new THREE.Vector2(a / 2, b / 2),
        new THREE.Vector2(-a / 2, b / 2),
      ],
      corner,
    );
  const thin = Math.min(size.w, size.h, size.d);
  let geometry: THREE.BufferGeometry;
  if (thin === size.d) {
    geometry = roundedExtrusion(rectangle(size.w, size.h), size.d, radius);
  } else if (thin === size.w) {
    // drawn in z/y, the quarter turn lays the extrusion along x
    geometry = roundedExtrusion(rectangle(size.d, size.h), size.w, radius);
    geometry.rotateY(Math.PI / 2);
  } else {
    // drawn in x/z, the quarter turn stands the extrusion up along y
    geometry = roundedExtrusion(rectangle(size.w, size.d), size.h, radius);
    geometry.rotateX(Math.PI / 2);
  }
  return geometry;
}

/** Faces of a solid under a top line that meet flatter than this (radians) run into each other smoothly, sharper ones keep their edge. */
const RELIEF_CREASE = 0.7;

/**
 * Builds a solid standing on a flat underside: its outline seen from above
 * straight up to its top's line, rounded corners and arcs shaded smoothly.
 *
 * @param part - the part
 * @returns the geometry
 */
function createReliefGeometry(part: ReliefPart): THREE.BufferGeometry {
  const corners = meshRelief(part.outline, part.top, part.from);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(corners, POINT_SIZE));
  // (the surface's place across and along as its texture place, so it has what the other shapes have)
  const places = new Float32Array((corners.length / POINT_SIZE) * 2);
  for (let i = 0; i < corners.length / POINT_SIZE; i++) {
    places[i * 2] = corners[i * POINT_SIZE];
    places[i * 2 + 1] = corners[i * POINT_SIZE + 2];
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(places, 2));
  return toCreasedNormals(geometry, RELIEF_CREASE);
}

/** Fineness of the mesh round a bore in a cross-section (cm): fine enough that its rim looks round. */
const BORE_MESH_STEP = 0.02;

/**
 * A cross-section drawn out along z (centred on the part's middle). Where
 * round holes are bored in from the top, that stretch is built from a fine
 * mesh round the outline, its points inside the hole lowered to the hole's
 * floor; the stretches between are plain extrusions.
 *
 * @param part - the cross-section
 * @returns the geometry
 */
function createSectionGeometry(part: SectionPart): THREE.BufferGeometry {
  const extruded = (from: number, to: number): THREE.BufferGeometry => {
    const shape = new THREE.Shape(part.outline.map((p) => new THREE.Vector2(p.x, p.y)));
    for (const hole of part.holes ?? []) shape.holes.push(new THREE.Path(hole.map((p) => new THREE.Vector2(p.x, p.y))));
    const piece = new THREE.ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false });
    piece.translate(0, 0, from);
    return piece;
  };
  const half = part.thickness / 2;
  const bores = [...(part.bores ?? [])].sort((a, b) => a.z - b.z);
  if (!bores.length && part.rounding) {
    const shape = cornerRoundedShape(
      part.outline.map((p) => new THREE.Vector2(p.x, p.y)),
      part.corner,
    );
    for (const hole of part.holes ?? []) shape.holes.push(new THREE.Path(hole.map((p) => new THREE.Vector2(p.x, p.y))));
    return roundedExtrusion(shape, part.thickness, part.rounding);
  }
  if (!bores.length) return extruded(-half, half);
  const pieces: THREE.BufferGeometry[] = [];
  let from = -half;
  for (const bore of bores) {
    pieces.push(extruded(from, bore.z - bore.radius), boredStretch(part.outline, bore));
    from = bore.z + bore.radius;
  }
  pieces.push(extruded(from, half));
  const merged = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  if (!merged) throw new Error(`${part.name}: its pieces do not fit together`);
  return merged;
}

/**
 * The stretch of a cross-section around a bore: the outline's surface as a
 * fine mesh along z over the bore's width, lowered inside the bore to its
 * floor (its ends are closed by the stretches on either side).
 *
 * @param outline - the cross-section
 * @param bore - the bore
 * @returns the geometry
 */
function boredStretch(
  outline: SectionPart["outline"],
  bore: NonNullable<SectionPart["bores"]>[number],
): THREE.BufferGeometry {
  // round the outline counter-clockwise, so the faces point outwards; each side cut into short pieces
  const corners = THREE.ShapeUtils.isClockWise(outline.map((p) => new THREE.Vector2(p.x, p.y)))
    ? [...outline].reverse()
    : outline;
  const ring = corners.flatMap((p, i) => {
    const q = corners[(i + 1) % corners.length];
    const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / BORE_MESH_STEP));
    return Array.from({ length: steps }, (_, k) => ({
      x: p.x + ((q.x - p.x) * k) / steps,
      y: p.y + ((q.y - p.y) * k) / steps,
    }));
  });
  const zFrom = bore.z - bore.radius;
  const steps = Math.ceil((2 * bore.radius) / BORE_MESH_STEP);
  const zs = Array.from({ length: steps + 1 }, (_, j) => zFrom + (2 * bore.radius * j) / steps);
  const at = (p: { x: number; y: number }, z: number): number[] => {
    const inside = (p.x - bore.x) ** 2 + (z - bore.z) ** 2 < bore.radius ** 2;
    return [p.x, inside ? Math.min(p.y, bore.floor) : p.y, z];
  };
  const positions: number[] = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    for (let j = 0; j < steps; j++) {
      const [a, b, c, d] = [at(p, zs[j]), at(q, zs[j]), at(p, zs[j + 1]), at(q, zs[j + 1])];
      positions.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
  });
  const size = { position: 3, uv: 2 };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, size.position));
  // texture coordinates as the extrusions have them (the wood's grain sets them anew)
  const uv = new Array((positions.length / size.position) * size.uv).fill(0);
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, size.uv));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Lays the wood's grain onto a geometry: texture coordinates in centimeters,
 * the growth rings running along the grain; faces cut across the grain (ends,
 * slanted cuts) get the plain corner of the texture, so no rings show there.
 *
 * @param geometry - the part's geometry
 * @param axis - the axis along the grain
 * @param at - where the part is, if its grain is laid out from the box's origin (several parts of one board)
 * @returns the same geometry
 */
function withGrain(geometry: THREE.BufferGeometry, axis: Axis, at?: Vec3): THREE.BufferGeometry {
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = new THREE.Float32BufferAttribute(new Float32Array(position.count * 2), 2);
  const along = new THREE.Vector3(axis === "x" ? 1 : 0, axis === "y" ? 1 : 0, axis === "z" ? 1 : 0);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const across = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(normal, i);
    if (cutAcrossGrain(n, axis)) {
      uv.setXY(i, 0, 0);
      continue;
    }
    p.fromBufferAttribute(position, i);
    if (at) p.set(p.x + at.x, p.y + at.y, p.z + at.z);
    across.crossVectors(n, along).normalize();
    uv.setXY(i, p.dot(along), p.dot(across));
  }
  geometry.setAttribute("uv", uv);
  return geometry;
}

/**
 * Builds the geometry of one part: a box for cuboids, or for profiles the side
 * view outline (with its cut-outs) extruded to the board thickness along x,
 * optionally with rounded edges.
 *
 * @param part - the part from the part list
 * @returns the geometry, centred like the part list expects
 */
function createGeometry(part: BoxPart): THREE.BufferGeometry {
  const geometry = createShape(part);
  if ((part.kind === undefined || part.kind === "cuboid") && part.pictureTurns) {
    withPictureTurned(geometry, part.pictureTurns);
  }
  // Wood shows its grain, along the way it runs; the tent's floors (boards, gravel) and the fences' feet
  // theirs in centimeters too
  const wood =
    part.material === "wood" ||
    part.material === "spruce" ||
    part.material === "varnished" ||
    part.material === "tableWood" ||
    part.material === "floorBoards" ||
    part.material === "gravel" ||
    part.material === "roughConcrete";
  const grained = wood ? withGrain(geometry, grainAxis(part), part.sharesGrain ? part.position : undefined) : geometry;
  if (part.material === "coverFabric") withCloth(geometry);
  return part.material === "varnished" ? withVarnish(grained) : grained;
}

/**
 * Lays a cloth's weave onto a geometry: texture coordinates in centimeters,
 * on each face along the two axes it lies in most (its threads run up the
 * upright faces).
 *
 * @param geometry - the part's geometry
 * @returns the same geometry
 */
function withCloth(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = new THREE.Float32BufferAttribute(new Float32Array(position.count * UV_SIZE), UV_SIZE);
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs);
    if (nx >= ny && nx >= nz) uv.setXY(i, z / CLOTH.cm, y / CLOTH.cm);
    else if (ny >= nz) uv.setXY(i, x / CLOTH.cm, z / CLOTH.cm);
    else uv.setXY(i, x / CLOTH.cm, y / CLOTH.cm);
  }
  geometry.setAttribute("uv", uv);
  return geometry;
}

/** Tint of the boat varnish over the white glaze: only a little darker, slightly brownish (red, green, blue). */
const VARNISH = { r: 0.94, g: 0.9, b: 0.82 };

/**
 * Tints the faces of a varnished part that have the varnish on them (all but
 * the underside), as colors on its corners; the rest keeps the wood's own look.
 *
 * @param geometry - the part's geometry
 * @returns the same geometry
 */
function withVarnish(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  const normal = geometry.getAttribute("normal");
  const plain = [1, 1, 1];
  const tint = [VARNISH.r, VARNISH.g, VARNISH.b];
  const colors = Array.from({ length: normal.count }, (_, i) =>
    varnished({ x: normal.getX(i), y: normal.getY(i), z: normal.getZ(i) }) ? tint : plain,
  ).flat();
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, tint.length));
  return geometry;
}

/** How many numbers a picture point of a four-cornered face has. */
const UV_SIZE = 2;

/** Where a four-cornered face's corners lie on its material's picture: all over it. */
const QUAD_PICTURE = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
/** The same for a plain face: all at one point. */
const QUAD_PLAIN = QUAD_PICTURE.map(() => [0, 0]);
/** A picture shown as a whole. */
const WHOLE_PICTURE: PictureClip = { left: 0, right: 1, bottom: 0, top: 1 };

/**
 * Builds the shape of one part (see {@link createGeometry}).
 *
 * @param part - the part from the part list
 * @returns the geometry
 */
function createShape(part: BoxPart): THREE.BufferGeometry {
  if (part.kind === "cylinder") {
    // Cylinders are built along y; a quarter turn lays them along z (facing the front) or along x (across)
    const cylinder = new THREE.CylinderGeometry(
      part.radius,
      part.radius,
      part.length,
      roundSegments(part.radius, part.off),
    );
    if (part.axis === "x") cylinder.rotateZ(Math.PI / 2);
    else if (part.axis !== "y") cylinder.rotateX(Math.PI / 2);
    return cylinder;
  }
  if (part.kind === "roundedPlate") return createRoundedPlateGeometry(part);
  if (part.kind === "quad") {
    // two triangles, once for each side it is seen from, so it needs no two-sided material
    const [a, b, c, d] = part.points;
    const turn = [a, b, c, a, c, d];
    const corners = [...turn, ...[...turn].reverse()];
    // the picture's corners, in the order of the points
    const { left, right, bottom, top } = part.clip ?? WHOLE_PICTURE;
    const [lowerLeft, lowerRight, upperRight, upperLeft] = (part.picture ? QUAD_PICTURE : QUAD_PLAIN).map(([u, v]) => [
      left + u * (right - left),
      bottom + v * (top - bottom),
    ]);
    const shown = [lowerLeft, lowerRight, upperRight, lowerLeft, upperRight, upperLeft];
    const uvs = [...shown, ...[...shown].reverse()].flat();
    const quad = new THREE.BufferGeometry();
    quad.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(corners.flatMap((p) => [p.x, p.y, p.z])), POINT_SIZE),
    );
    quad.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), UV_SIZE));
    quad.computeVertexNormals();
    return quad;
  }
  if (part.kind === "smooth") {
    const mesh = meshSmooth(part.shapes, part.blend, part.cell);
    const smooth = new THREE.BufferGeometry();
    smooth.setAttribute("position", new THREE.BufferAttribute(mesh.positions, POINT_SIZE));
    smooth.setAttribute("normal", new THREE.BufferAttribute(mesh.normals, POINT_SIZE));
    smooth.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
    return smooth;
  }
  if (part.kind === "lathe") {
    // Lathes turn round y (upright as built); a quarter turn lays the axis along z, or along x
    const lathe = new THREE.LatheGeometry(
      part.profile.map((p) => new THREE.Vector2(p.r, p.along)),
      roundSegments(Math.max(...part.profile.map((p) => p.r)), part.off),
    );
    if (part.axis === "x") lathe.rotateZ(-Math.PI / 2);
    else if (part.axis !== "y") lathe.rotateX(Math.PI / 2);
    return lathe;
  }
  if (part.kind === "flat") return createFlatGeometry(part);
  if (part.kind === "relief") return createReliefGeometry(part);
  if (part.kind === "section") return createSectionGeometry(part);
  if (part.kind === "tube") {
    const tube = createTubeGeometry(part);
    if (part.material === "braid") {
      // the weave in its real size: the texture goes once round the sleeve (so it has one seam) and repeats
      // along it; its columns go round the sleeve, so the strands' zigzag ridges run along it (photo)
      const uv = tube.getAttribute("uv");
      const along = tubePath(part.points).getLength() / BRAID.cm;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i) * along);
    }
    return tube;
  }
  if (part.kind !== "profile") {
    return part.rounding
      ? createBoardGeometry(part.size, part.rounding, part.corner)
      : new THREE.BoxGeometry(part.size.w, part.size.h, part.size.d);
  }
  // The shape is drawn in the extrusion's x/y plane: x = -z so that the
  // quarter turn below maps it back onto +z (front) and extrudes along x.
  const toShapePoint = (p: { z: number; y: number }): THREE.Vector2 => new THREE.Vector2(-p.z, p.y);
  const shape = cornerRoundedShape(part.outline.map(toShapePoint), part.corner);
  for (const hole of part.holes ?? []) shape.holes.push(new THREE.Path(hole.map(toShapePoint)));
  // The bevel adds its radius on both faces and grows the outline by it, so the
  // extrusion is shortened and the bevel starts inset: the outer size stays exact.
  const radius = part.rounding ?? 0;
  const depth = part.thickness - 2 * radius;
  // (a board, its corners rounded too: rounded finer and shaded round)
  const board = radius > 0 && part.corner !== undefined;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: radius > 0,
    bevelThickness: radius,
    bevelSize: radius,
    bevelOffset: -radius,
    bevelSegments: board ? BOARD_ROUNDING.segments : ROUNDING_SEGMENTS,
    curveSegments: BOARD_ROUNDING.segments,
  });
  if (board) withSmoothSides(geometry);
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-depth / 2, 0, 0);
  return part.open ? asOpenSkin(geometry, radius) : geometry;
}

/** Faces of a skin count as looking down from this share of their direction on, and as lying along its lower edge within this of it (cm). */
const OPEN_SKIN = { facing: 0.5, reach: 0.01 };

/**
 * Makes a solid shape a skin that is open below: drops its faces that look
 * down along its lower edge.
 *
 * @param solid - the solid shape (given back to the graphics card)
 * @param rounding - its edges' radius: how far from its lower edge such faces lie
 * @returns the skin
 */
function asOpenSkin(solid: THREE.BufferGeometry, rounding: number): THREE.BufferGeometry {
  const plain = solid.index ? solid.toNonIndexed() : solid;
  plain.computeBoundingBox();
  const low = (plain.boundingBox?.min.y ?? 0) + rounding + OPEN_SKIN.reach;
  const position = plain.getAttribute("position");
  const normal = plain.getAttribute("normal");
  const corners = [0, 1, 2];
  const kept: number[] = [];
  for (let i = 0; i < position.count; i += corners.length) {
    const ys = corners.map((k) => position.getY(i + k));
    const facing = corners.reduce((sum, k) => sum + normal.getY(i + k), 0) / corners.length;
    const below = facing < -OPEN_SKIN.facing && Math.max(...ys) < low;
    if (!below) kept.push(...corners.map((k) => i + k));
  }
  const skin = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv"]) {
    const from = plain.getAttribute(name);
    const values = kept.flatMap((k) => Array.from({ length: from.itemSize }, (_, n) => from.getComponent(k, n)));
    skin.setAttribute(name, new THREE.Float32BufferAttribute(values, from.itemSize));
  }
  if (plain !== solid) plain.dispose();
  solid.dispose();
  return skin;
}

/**
 * Look of the NFC mark on the reader (from the data sheet's photo, canvas
 * pixels): a white rounded tile, the TM beside its top right corner. Its "N"
 * is left open (the reader's black shows): two point-symmetric shapes, given
 * as fractions of the tile, each a band with a notch from the top left down
 * to the middle and a curved stroke down the left to the bottom edge.
 */
const NFC_MARK = {
  tile: { w: 480, h: 580, radius: 82 },
  tm: { w: 100, font: "bold 40px Arial, sans-serif", gap: 12 },
  shape: [
    { u: 0.212, v: 0.065 },
    { u: 0.619, v: 0.443 },
    { u: 0.622, v: 0.553 },
    { u: 0.305, v: 0.261 },
    { u: 0.313, v: 0.428 },
    { u: 0.325, v: 0.62 },
    { u: 0.346, v: 0.763 },
    { u: 0.382, v: 0.887 },
    { u: 0.415, v: 1 },
    { u: 0.374, v: 1 },
    { u: 0.327, v: 0.916 },
    { u: 0.285, v: 0.782 },
    { u: 0.257, v: 0.62 },
    { u: 0.236, v: 0.428 },
    { u: 0.22, v: 0.218 },
  ],
};

/** The acs logo on the reader: "acs" in a thin oval, both turned a little (canvas pixels). */
const ACS_LOGO = { w: 300, h: 200, rx: 134, ry: 76, ring: 9, turn: 0, font: "bold 92px Arial, sans-serif" };

/** Lettering on a plate: text runs drawn side by side and centred (canvas pixels). */
interface Lettering {
  /** Canvas width. */
  width: number;
  /** Canvas height. */
  height: number;
  /** Plate color. */
  plate: string;
  /** Text color. */
  color: string;
  /** Text runs, each with its own font. */
  runs: { text: string; font: string }[];
  /** Drawn upside down (it reads from the other side). */
  turned?: boolean;
  /** Share of the canvas width the text may take: longer text is drawn smaller to fit. */
  fit?: number;
}

/**
 * The maker's name on the glass of the monitor with the PC built in: white, clear around the letters, which are
 * small letters only and so set large enough to fill the plate's height.
 */
const EXONE_LOGO: Lettering = {
  width: 460,
  height: 90,
  plate: "rgba(0, 0, 0, 0)",
  color: "#f2f2f2",
  runs: [{ text: "exone", font: "900 170px Arial, sans-serif" }],
  fit: 1,
};

/**
 * The layer a part is drawn on, and the one it is put on to be hidden whatever else shows or hides it: a monitor's
 * parts while the other monitor is shown, the debug tools' devices in the festival tent.
 */
const PART_LAYERS = { shown: 0, hidden: 1 };

/** Time for the one monitor to be swapped for the other (ms): at once. */
const MONITOR_SWAP_MS = 1;

/** Red of the FRITZ!Box's panel. */
const FRITZ_RED = 0xa5142c;

/** The "FRITZ!Box" lettering on the router's red panel: white, slanted, clear around the letters. */
const FRITZ_LOGO: Lettering = {
  width: 512,
  height: 90,
  plate: "rgba(0, 0, 0, 0)",
  color: "#ffffff",
  runs: [{ text: "FRITZ!Box", font: "italic 900 72px Arial, sans-serif" }],
  fit: 0.96,
};

/**
 * How the FRITZ!Box's lettering is painted: `scale` canvas pixels for each
 * centimetre; each plate's `color` and `font`, and how far its lines are
 * apart (`line`).
 */
const FRITZ_NAMES = {
  scale: 80,
  leds: { color: "#ffffff", font: "bold 24px Arial, sans-serif", line: 26 },
  keys: { color: "#5a5d61", font: "bold 21px Arial, sans-serif", line: 22 },
  sockets: { color: "#c3c6ca", font: "bold 20px Arial, sans-serif", line: 22 },
};

/**
 * Paints one of the FRITZ!Box's plates of lettering, clear around the letters.
 *
 * @param plate - the plate's size and names
 * @param style - how it is written
 * @param style.color - the letters' colour
 * @param style.font - their font
 * @param style.line - how far the lines of a name are apart (canvas pixels)
 * @returns the texture
 */
function createFritzNamesTexture(
  plate: FritzNames,
  style: { color: string; font: string; line: number },
): THREE.CanvasTexture {
  const { scale } = FRITZ_NAMES;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(plate.w * scale);
  canvas.height = Math.round(plate.h * scale);
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = style.color;
    context.font = style.font;
    context.textAlign = plate.centred ? "center" : "left";
    context.textBaseline = "middle";
    for (const name of plate.names) {
      context.save();
      context.translate(name.x * scale, name.y * scale);
      if (plate.turned) context.rotate(-Math.PI / 2);
      name.lines.forEach((line, i) => context.fillText(line, 0, (i - (name.lines.length - 1) / 2) * style.line));
      context.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The FRITZ!Box's type label (canvas pixels): a white `plate`, across its
 * top a dark `bar` (`h` high) with the model's `name` in it, under it the
 * `hint`, and at the bottom the maker's mark (`maker`) and the CE mark
 * (`ce`). None of the real label's numbers and keys are on it.
 */
const FRITZ_LABEL = {
  w: 488,
  h: 376,
  plate: "#f2f2f0",
  ink: "#1d1e20",
  bar: { h: 84, color: "#1d1e20" },
  name: { text: "FRITZ!Box 7430", font: "italic 900 50px Arial, sans-serif", color: "#ffffff" },
  hint: { text: "Einfache Einrichtung: http://fritz.box", font: "22px Arial, sans-serif", y: 124 },
  maker: { text: "AVM", font: "italic 900 76px Arial, sans-serif", x: 120, y: 290, color: "#c8102e" },
  ce: { text: "CE", font: "bold 60px Arial, sans-serif", x: 380, y: 292 },
};

/**
 * Paints the FRITZ!Box's type label.
 *
 * @returns the texture
 */
function createFritzLabelTexture(): THREE.CanvasTexture {
  const { w, h, plate, ink, bar, name, hint, maker, ce } = FRITZ_LABEL;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = plate;
    context.fillRect(0, 0, w, h);
    context.fillStyle = bar.color;
    context.fillRect(0, 0, w, bar.h);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = name.color;
    context.font = name.font;
    context.fillText(name.text, w / 2, bar.h / 2, w);
    context.fillStyle = ink;
    context.font = hint.font;
    context.fillText(hint.text, w / 2, hint.y, w);
    context.font = ce.font;
    context.fillText(ce.text, ce.x, ce.y);
    context.fillStyle = maker.color;
    context.font = maker.font;
    context.fillText(maker.text, maker.x, maker.y);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The "EPSON" lettering on the printer's top: light grey on the black housing,
 * upside down for the operator (photo), so its tops point to the front.
 */
const EPSON_LABEL: Lettering = {
  width: 256,
  height: 46,
  plate: "#1c1c1e",
  color: "#a9acb2",
  runs: [{ text: "EPSON", font: "bold 44px Arial, sans-serif" }],
  turned: true,
};

/** The grey "EPSON" lettering on the front of the DM-D70 customer display's white stand. */
const EPSON_LABEL_LIGHT: Lettering = {
  width: 256,
  height: 58,
  plate: "#f4f4f4",
  color: "#8e9299",
  runs: [{ text: "EPSON", font: "bold 52px Arial, sans-serif" }],
};

/** What the wooden signs over the food counter and the drinks bar say. */
const HANGING_SIGNS = {
  signChicken: "1/2 Hähnchen",
  signFood: "Essen",
  signRegister: "Kasse",
  signDishes: "Geschirrrückgabe",
  signDrinks: "Wein/Cola",
  signBeer: "Bier",
  signGlasses: "Gläserrückgabe",
  signToilets: "Zu den Toiletten",
} as const;

/** One of the wooden signs over the counter and the bar. */
type HangingSign = keyof typeof HANGING_SIGNS;

/** Look of the wooden signs (canvas pixels): dark letters burnt into light wood. */
const WOODEN_SIGN = {
  width: 512,
  height: 128,
  plate: "#c8955a",
  color: "#3a210f",
  font: "bold 72px Georgia, serif",
  fit: 0.88,
};

/**
 * The lettering of a wooden sign.
 *
 * @param text - what it says
 * @returns its lettering
 */
function woodenSign(text: string): Lettering {
  const { width, height, plate, color, font, fit } = WOODEN_SIGN;
  return { width, height, plate, color, runs: [{ text, font }], fit };
}

/** "BAR" in big dark letters on the wooden bar's boards, nothing round them (the wood shows). */
const BAR_SIGN: Lettering = {
  width: 512,
  height: 170,
  plate: "rgba(0, 0, 0, 0)",
  color: "#2b1a0e",
  runs: [{ text: "BAR", font: "bold 150px Georgia, serif" }],
};

/** "FEUERWEHR" in red letters on the fire station's wall, nothing round them (the plaster shows). */
const FIRE_STATION_SIGN: Lettering = {
  width: 1024,
  height: 150,
  plate: "rgba(0, 0, 0, 0)",
  color: "#b3262b",
  runs: [{ text: "FEUERWEHR", font: "bold 150px Arial, sans-serif" }],
  fit: 0.98,
};

/** The fire station's address in red letters over the window of its low wing, on the wing's plaster. */
const FIRE_ADDRESS_SIGN: Lettering = {
  width: 512,
  height: 88,
  plate: "#c3ccd2",
  color: "#b3262b",
  runs: [{ text: "Bachstraße 1", font: "bold 72px Arial, sans-serif" }],
  fit: 0.92,
};

/** What the small signs by the bridge say in black letters on white: the 30 zone, the lane, the way to the depot. */
const BRIDGE_SIGNS = {
  signZone: {
    width: 130,
    height: 90,
    plate: "#f4f4f1",
    color: "#1a1a1a",
    runs: [{ text: "30", font: "bold 96px Arial, sans-serif" }],
  },
  signMeadowLane: {
    width: 512,
    height: 102,
    plate: "#f4f4f1",
    color: "#1a1a1a",
    runs: [{ text: "Brunnenwiesenweg", font: "bold 60px Arial, sans-serif" }],
    fit: 0.92,
  },
  signDepot: {
    width: 384,
    height: 128,
    plate: "#f4f4f1",
    color: "#1a1a1a",
    runs: [{ text: "◄ BAUHOF", font: "bold 70px Arial, sans-serif" }],
    fit: 0.9,
  },
  signFireEngine: {
    width: 512,
    height: 80,
    plate: "#c62828",
    color: "#ffffff",
    runs: [{ text: "FEUERWEHR", font: "bold 72px Arial, sans-serif" }],
    fit: 0.92,
  },
  signDepotRight: {
    width: 384,
    height: 128,
    plate: "#f4f4f1",
    color: "#1a1a1a",
    runs: [{ text: "BAUHOF ►", font: "bold 70px Arial, sans-serif" }],
    fit: 0.9,
  },
} satisfies Record<string, Lettering>;

/** "Autowäsche" in black letters on the salmon sign over the petrol station's car wash. */
const CAR_WASH_SIGN: Lettering = {
  width: 512,
  height: 80,
  plate: "#f0825a",
  color: "#1a1a1a",
  runs: [{ text: "Autowäsche", font: "bold 60px Arial, sans-serif" }],
  fit: 0.9,
};

/** The station's name in black letters on the white front of the petrol station's canopy. */
const STATION_SIGN: Lettering = {
  width: 256,
  height: 80,
  plate: "#f4f4f1",
  color: "#1a1a1a",
  runs: [{ text: "bft", font: "italic 900 84px Arial, sans-serif" }],
};

/** The mill's name on the white sign by the crossing before the petrol station. */
const MILL_SIGN: Lettering = {
  width: 256,
  height: 640,
  plate: "#eceae4",
  color: "#2a2a2c",
  runs: [{ text: "Zinser Mühle", font: "bold 40px Arial, sans-serif" }],
  fit: 0.86,
};

/**
 * The white tiles on the car wash's front (canvas pixels): one tile `size`
 * square in its `base` color, the `grout` round it `line` wide; how many of
 * them lie `across` and `up` each `pier` and the `lintel` over the bay.
 */
const CAR_WASH_TILES = {
  size: 64,
  line: 3,
  base: "#f3f3ee",
  grout: "#b4b4ac",
  pier: { across: 9, up: 19 },
  lintel: { across: 45, up: 6 },
};

/**
 * Draws the car wash's tiles into a repeating texture.
 *
 * @param count - how many tiles lie across and up the face it is for
 * @param count.across - across it
 * @param count.up - up it
 * @returns the texture
 */
function createTilesTexture(count: { across: number; up: number }): THREE.CanvasTexture {
  const { size, line, base, grout } = CAR_WASH_TILES;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = grout;
    context.fillRect(0, 0, size, size);
    context.fillStyle = base;
    context.fillRect(line / 2, line / 2, size - line, size - line);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(count.across, count.up);
  return texture;
}

/**
 * Paints the sky over the festival tent (see {@link SKY}): blue, paler
 * towards the horizon, haze below it; the sun with its glow, no clouds. What lies away from the horizon is
 * drawn wider, so it looks round on the dome.
 *
 * @returns the texture, laid round the sky's dome
 */
function createSkyTexture(): THREE.CanvasTexture {
  const { width, height, sun } = SKY;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) {
    const blue = context.createLinearGradient(0, 0, 0, height / 2);
    blue.addColorStop(0, SKY.top);
    blue.addColorStop(SKY.midAt, SKY.mid);
    blue.addColorStop(1, SKY.horizon);
    context.fillStyle = blue;
    context.fillRect(0, 0, width, height / 2);
    const haze = context.createLinearGradient(0, height / 2, 0, height);
    haze.addColorStop(0, SKY.horizon);
    haze.addColorStop(SKY.midAt, SKY.haze);
    context.fillStyle = haze;
    context.fillRect(0, height / 2, width, height / 2);
    /**
     * A round blob fading out, as wide on the dome as it is high.
     *
     * @param x - its middle across (pixels)
     * @param y - its middle down (pixels)
     * @param r - its radius (pixels)
     * @param stops - its colors from the middle out (each `at` 0..1)
     */
    const blob = (x: number, y: number, r: number, stops: readonly { at: number; color: string }[]): void => {
      context.save();
      context.translate(x, y);
      context.scale(skyStretch(y / height), 1);
      const fade = context.createRadialGradient(0, 0, 0, 0, 0, r);
      for (const stop of stops) fade.addColorStop(stop.at, stop.color);
      context.fillStyle = fade;
      context.beginPath();
      context.arc(0, 0, r, 0, 2 * Math.PI);
      context.fill();
      context.restore();
    };
    // the sun: its glow, then its disc
    const at = skySpot(sun.direction);
    blob(at.u * width, at.v * height, sun.halo * height, [
      { at: 0, color: sun.glow },
      { at: 1, color: sun.clear },
    ]);
    blob(at.u * width, at.v * height, sun.r * height, [
      { at: 0, color: sun.color },
      { at: 1, color: sun.color },
    ]);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The lattice of the glass crates' sides (canvas pixels, one side 60 × 21 cm):
 * the plastic's `color`, a solid `band` at the top and the `foot` at the
 * bottom, `panels` split by ribs `rib` wide, in each a lattice of diamond
 * holes `hole` across, `every` apart, the plastic between them.
 */
const CRATE_LATTICE = {
  width: 300,
  height: 105,
  color: "#8e9297",
  band: 10,
  foot: 12,
  panels: 3,
  rib: 8,
  hole: 20,
  every: 26,
};

/**
 * Draws the glass crates' side (see {@link CRATE_LATTICE}): grey plastic, its
 * diamond holes left clear so the glasses show through.
 *
 * @returns the texture
 */
function createCrateLatticeTexture(): THREE.CanvasTexture {
  const { width, height, color, band, foot, panels, rib, hole, every } = CRATE_LATTICE;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = "destination-out";
    const panel = (width - (panels + 1) * rib) / panels;
    const top = band;
    const bottom = height - foot;
    for (let p = 0; p < panels; p++) {
      const left = rib + p * (panel + rib);
      context.save();
      context.beginPath();
      context.rect(left, top, panel, bottom - top);
      context.clip();
      // the diamonds in rows, every other row shifted by half a diamond
      for (let row = 0; top + (row - 1) * (every / 2) < bottom; row++) {
        const y = top + (row * every) / 2;
        const shift = row % 2 === 0 ? 0 : every / 2;
        for (let x = left + shift; x < left + panel + every; x += every) {
          context.beginPath();
          context.moveTo(x, y - hole / 2);
          context.lineTo(x + hole / 2, y);
          context.lineTo(x, y + hole / 2);
          context.lineTo(x - hole / 2, y);
          context.closePath();
          context.fill();
        }
      }
      context.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Draws the emergency exit sign's face (see {@link EXIT_SIGN_FACE}): green, the
 * figure running towards the door, the arrow pointing down, the door.
 *
 * @returns the texture
 */
function createExitSignTexture(): THREE.CanvasTexture {
  const { width, height, green, white, cap, head, strokes, arrow, door } = EXIT_SIGN_FACE;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = green;
    context.fillRect(0, 0, width, height);
    context.fillStyle = white;
    context.strokeStyle = white;
    context.lineCap = cap;
    context.lineJoin = "miter";
    // the figure: its head and its limbs
    context.beginPath();
    context.arc(head.x, head.y, head.r, 0, 2 * Math.PI);
    context.fill();
    for (const { w, points } of strokes) {
      context.lineWidth = w;
      context.beginPath();
      for (const [k, p] of points.entries()) {
        if (k === 0) context.moveTo(p.x, p.y);
        else context.lineTo(p.x, p.y);
      }
      context.stroke();
    }
    // the arrow: its shaft and its head
    const { shaft } = arrow;
    context.fillRect(shaft.x - shaft.w / 2, shaft.from, shaft.w, shaft.to - shaft.from);
    for (const shape of [arrow.head, door]) {
      context.beginPath();
      for (const [k, p] of shape.entries()) {
        if (k === 0) context.moveTo(p.x, p.y);
        else context.lineTo(p.x, p.y);
      }
      context.closePath();
      context.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Draws the fire extinguisher sign's face (see {@link FIRE_SIGN_FACE}): white
 * on red in a white border, the extinguisher and its hose.
 *
 * @returns the texture
 */
function createFireSignTexture(): THREE.CanvasTexture {
  const { size, border, red, white, body, base, slot, highlights, neck, handle, nozzle, hose } = FIRE_SIGN_FACE;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = white;
    context.fillRect(0, 0, size, size);
    context.fillStyle = red;
    context.fillRect(border, border, size - 2 * border, size - 2 * border);
    context.fillStyle = white;
    context.strokeStyle = white;
    context.lineCap = "round";
    context.lineJoin = "round";
    // the body's outline: up its left side, round over its shoulder, down its right side
    const middle = (body.left + body.right) / 2;
    context.lineWidth = body.w;
    context.beginPath();
    context.moveTo(body.left, body.bottom);
    context.lineTo(body.left, body.shoulder);
    context.bezierCurveTo(body.left, body.top, middle, body.top, middle, body.top);
    context.bezierCurveTo(middle, body.top, body.right, body.top, body.right, body.shoulder);
    context.lineTo(body.right, body.bottom);
    context.stroke();
    for (const box of [base, neck, handle]) context.fillRect(box.x, box.y, box.w, box.h);
    for (const line of [...highlights, nozzle]) {
      context.lineWidth = line.w;
      context.beginPath();
      context.moveTo(line.points[0].x, line.points[0].y);
      for (const p of line.points.slice(1)) context.lineTo(p.x, p.y);
      context.stroke();
    }
    // the hose, thicker towards its end: piece by piece, each a bow round one of its points from the middle
    // before it to the middle after it (the first and the last reaching to the hose's ends)
    const last = hose.points.length - 1;
    const between = (a: number, b: number): { x: number; y: number } => ({
      x: (hose.points[a].x + hose.points[b].x) / 2,
      y: (hose.points[a].y + hose.points[b].y) / 2,
    });
    for (let k = 1; k < last; k++) {
      const from = k === 1 ? hose.points[0] : between(k - 1, k);
      const to = k === last - 1 ? hose.points[last] : between(k, k + 1);
      context.lineWidth = hose.w.from + ((hose.w.to - hose.w.from) * k) / last;
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo(hose.points[k].x, hose.points[k].y, to.x, to.y);
      context.stroke();
    }
    context.fillStyle = red;
    context.fillRect(slot.x, slot.y, slot.w, slot.h);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The white "P" on the blue sign at the car park. */
const PARKING_SIGN: Lettering = {
  width: 128,
  height: 128,
  plate: "#1f5fae",
  color: "#ffffff",
  runs: [{ text: "P", font: "bold 110px Arial, sans-serif" }],
};

/** The bus stop sign's face (canvas pixels): a yellow disc `r` round in a square, on it the green ring and the "H". */
const BUS_STOP_SIGN = {
  size: 256,
  r: 126,
  yellow: "#f2c500",
  green: "#0b6b3a",
  ring: { r: 108, w: 24 },
  letter: { text: "H", font: "bold 150px Arial, sans-serif", down: 8 },
};

/**
 * Draws the bus stop sign's face (see {@link BUS_STOP_SIGN}), nothing round
 * the disc.
 *
 * @returns the texture
 */
function createBusStopSignTexture(): THREE.CanvasTexture {
  const { size, r, yellow, green, ring, letter } = BUS_STOP_SIGN;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  const middle = size / 2;
  if (context) {
    context.fillStyle = yellow;
    context.beginPath();
    context.arc(middle, middle, r, 0, 2 * Math.PI);
    context.fill();
    context.strokeStyle = green;
    context.lineWidth = ring.w;
    context.beginPath();
    context.arc(middle, middle, ring.r, 0, 2 * Math.PI);
    context.stroke();
    context.fillStyle = green;
    context.font = letter.font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(letter.text, middle, middle + letter.down);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The "Safescan" label on the drawer: silver plate, "Safe" bold and "scan" regular. */
const SAFESCAN_LABEL: Lettering = {
  width: 256,
  height: 64,
  plate: "#cfd2d6",
  color: "#2a2a2e",
  runs: [
    { text: "Safe", font: "bold 40px Arial, sans-serif" },
    { text: "scan", font: "40px Arial, sans-serif" },
  ],
};

/** The "BIXOLON" lettering below the customer display window: light grey on the black housing. */
const BIXOLON_LABEL: Lettering = {
  width: 256,
  height: 40,
  plate: "#1c1c1e",
  color: "#c8cbd0",
  runs: [{ text: "BIXOLON", font: "bold 30px Arial, sans-serif" }],
};

/** "Küchendrucker" written in black on the edge of the kitchen printer's lid, the wood showing through. */
const KITCHEN_LABEL: Lettering = {
  width: 512,
  height: 64,
  plate: "transparent",
  color: "#1c1c1e",
  runs: [{ text: "Küchendrucker", font: "bold 52px Arial, sans-serif" }],
  fit: 0.96,
};

/**
 * Draws lettering into a texture, the runs centred together on the plate.
 *
 * @param lettering - plate, colors and text runs
 * @returns the texture with the lettering
 */
function createLetteringTexture(lettering: Lettering): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = lettering.width;
  canvas.height = lettering.height;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = lettering.plate;
    context.fillRect(0, 0, lettering.width, lettering.height);
    if (lettering.turned) {
      context.translate(lettering.width, lettering.height);
      context.rotate(Math.PI);
    }
    context.fillStyle = lettering.color;
    context.textBaseline = "middle";
    const widths = lettering.runs.map((run) => {
      context.font = run.font;
      return context.measureText(run.text).width;
    });
    const total = widths.reduce((sum, w) => sum + w, 0);
    // too long for the plate: drawn smaller (keeping its shape) round the middle
    const scale = lettering.fit === undefined ? 1 : fitScale(total, lettering.width * lettering.fit);
    context.translate(lettering.width / 2, lettering.height / 2);
    context.scale(scale, scale);
    let x = -total / 2;
    lettering.runs.forEach((run, i) => {
      context.font = run.font;
      context.fillText(run.text, x, 0);
      x += widths[i];
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The router's window (canvas pixels): a mirroring silver pane with the maker's
 * logo - "T" and "Com" between small square dots - and the model's name under it.
 * - `logo`: its `font`, its middle `y` down the pane (share of the height), the
 *   dots `dot` wide (share of the font's size) and `gap` apart (likewise).
 * - `model`: the name, its `font` and its middle `y` down the pane.
 */
const ROUTER_WINDOW = {
  size: 470,
  plate: "#d6d8dc",
  color: "#17171a",
  logo: {
    font: "bold 76px Georgia, 'Times New Roman', serif",
    px: 76,
    y: 0.46,
    dot: 0.13,
    gap: 0.12,
    parts: ["", "T", "", "", "", "Com", ""],
  },
  model: { text: "Speedport W 701V", font: "30px Arial, sans-serif", y: 0.61 },
};

/**
 * Draws the router's window: the logo's letters and square dots side by side,
 * centred, the model's name under them.
 *
 * @returns the texture with the window's print
 */
function createRouterWindowTexture(): THREE.CanvasTexture {
  const { size, plate, color, logo, model } = ROUTER_WINDOW;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = plate;
    context.fillRect(0, 0, size, size);
    context.fillStyle = color;
    context.textBaseline = "middle";
    context.font = logo.font;
    const [dot, gap] = [logo.dot * logo.px, logo.gap * logo.px];
    // an empty part is a dot
    const widths = logo.parts.map((part) => (part === "" ? dot : context.measureText(part).width));
    const total = widths.reduce((sum, w) => sum + w, 0) + gap * (logo.parts.length - 1);
    let x = (size - total) / 2;
    logo.parts.forEach((part, i) => {
      if (part === "") {
        context.fillRect(x, size * logo.y - dot / 2, dot, dot);
      } else {
        context.fillText(part, x, size * logo.y);
      }
      x += widths[i] + gap;
    });
    context.font = model.font;
    context.textAlign = "center";
    context.fillText(model.text, size / 2, size * model.y);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The names of the router's lamps over and under its window (canvas pixels):
 * printed straight onto the silver face, each standing on end and read from
 * the right, `pitch` apart, `edge` off the strip's edge at the window.
 */
const ROUTER_LEDS = {
  width: 550,
  height: 120,
  color: "#3a3c40",
  font: "21px Arial, sans-serif",
  pitch: 80,
  edge: 4,
  top: ["Status", "LAN 1", "LAN 2", "LAN 3", "LAN 4", "WLAN"],
  bottom: ["Power", "WAN", "T-DSL", "Online", "Internet", "Festnetz"],
};

/**
 * Draws one row of the router's lamp names, only the letters showing.
 *
 * @param names - the names from the left
 * @param above - whether the row stands over the window (its names begin at
 *   the window) or under it (they end at the window)
 * @returns the texture with the names
 */
function createRouterLedsTexture(names: readonly string[], above: boolean): THREE.CanvasTexture {
  const { width, height, color, font, pitch, edge } = ROUTER_LEDS;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = color;
    context.font = font;
    context.textBaseline = "middle";
    context.textAlign = above ? "left" : "right";
    names.forEach((name, i) => {
      context.save();
      context.translate(width / 2 + (i - (names.length - 1) / 2) * pitch, above ? height - edge : edge);
      context.rotate(-Math.PI / 2);
      context.fillText(name, 0, 0);
      context.restore();
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Look of the customer display (canvas pixels): blue STN screen with white
 * characters in a grid of 2 lines, inside the visible area's margin.
 */
const CUSTOMER_DISPLAY = {
  cell: { w: 24, h: 48 },
  margin: { x: 7.5, y: 12 },
  background: "#1d4ed8",
  color: "#f8fafc",
  font: "bold 38px 'Courier New', monospace",
};

/**
 * Draws the customer display text into a texture, one character per cell, as
 * the BonPrinter software shows it ("Summe" with the total, then a thank-you).
 *
 * @returns the texture with the display text
 */
function createCustomerDisplayTexture(): THREE.CanvasTexture {
  const { cell, margin } = CUSTOMER_DISPLAY;
  const lines = customerDisplayLines(CUSTOMER_DISPLAY_TOTAL);
  const canvas = document.createElement("canvas");
  canvas.width = CUSTOMER_DISPLAY_COLUMNS * cell.w + 2 * margin.x;
  canvas.height = lines.length * cell.h + 2 * margin.y;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = CUSTOMER_DISPLAY.background;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = CUSTOMER_DISPLAY.color;
    context.font = CUSTOMER_DISPLAY.font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    lines.forEach((line, row) => {
      [...line].forEach((char, column) => {
        context.fillText(char, margin.x + (column + 1 / 2) * cell.w, margin.y + (row + 1 / 2) * cell.h);
      });
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Draws the NFC mark printed on the reader into a texture; where the reader's
 * black shows, the texture is clear.
 *
 * @returns the texture with the mark
 */
function createNfcMarkTexture(): THREE.CanvasTexture {
  const { tile, tm, shape } = NFC_MARK;
  const canvas = document.createElement("canvas");
  canvas.width = tile.w + tm.w;
  canvas.height = tile.h;
  const context = canvas.getContext("2d");
  if (context) {
    // Rounded tile drawn with arcTo (roundRect is missing in the older browsers the site supports)
    const { w, h, radius } = tile;
    context.fillStyle = "#ffffff";
    context.beginPath();
    context.moveTo(radius, 0);
    context.arcTo(w, 0, w, h, radius);
    context.arcTo(w, h, 0, h, radius);
    context.arcTo(0, h, 0, 0, radius);
    context.arcTo(0, 0, w, 0, radius);
    context.closePath();
    context.fill();
    // The "N": both shapes cut out, the second one the first turned half round
    context.globalCompositeOperation = "destination-out";
    for (const turned of [false, true]) {
      context.beginPath();
      shape.forEach((p, i) => {
        const x = (turned ? 1 - p.u : p.u) * w;
        const y = (turned ? 1 - p.v : p.v) * h;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.closePath();
      context.fill();
    }
    context.globalCompositeOperation = "source-over";
    context.font = tm.font;
    context.textBaseline = "top";
    context.fillText("TM", w + tm.gap, 0);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Draws a wood grain into a repeating texture; its coordinates are centimeters.
 *
 * @param grain - how the grain looks
 * @returns the texture
 */
function createGrainTexture(grain: Grain): THREE.CanvasTexture {
  return repeatingTexture({ canvas: drawGrain(grain, true), cm: grain.cm });
}

/**
 * Makes a repeating texture of a drawn canvas whose coordinates are centimeters.
 *
 * @param drawn - the canvas and the centimeters it stands for
 * @param drawn.canvas - the canvas
 * @param drawn.cm - the centimeters it stands for
 * @returns the texture
 */
function repeatingTexture(drawn: { canvas: HTMLCanvasElement; cm: number }): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(drawn.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / drawn.cm, 1 / drawn.cm);
  return texture;
}

/** Colour of the standby symbol engraved in the SumUp printer station's white power button: a soft grey. */
const STANDBY_MARK_COLOR = 0x9a9da1;

/**
 * Draws a standby symbol into a texture, clear around it.
 *
 * @param color - its colour (the mini PC's in the power LED's blue if not given)
 * @returns the texture with the symbol
 */
function createPowerSymbolTexture(color: number = LED.on): THREE.CanvasTexture {
  const { size, radius, line, gap, bar, facing } = POWER_SYMBOL;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    const centre = size / 2;
    context.strokeStyle = new THREE.Color(color).getStyle();
    context.lineWidth = line;
    context.lineCap = "round";
    // the ring, open where it faces
    context.beginPath();
    context.arc(centre, centre, radius, facing + gap, facing - gap + 2 * Math.PI);
    context.stroke();
    // the bar from the middle out through the gap
    context.beginPath();
    context.moveTo(centre, centre);
    context.lineTo(centre + bar * Math.cos(facing), centre + bar * Math.sin(facing));
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Draws one of the printer's symbols into a texture, clear around it.
 *
 * @param symbol - which symbol
 * @returns the texture
 */
function createPrinterSymbolTexture(symbol: keyof typeof PRINTER_SYMBOLS): THREE.CanvasTexture {
  const { size, color, mark } = PRINTER_SYMBOL;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    context.scale(size, size);
    context.lineCap = "round";
    context.lineJoin = "round";
    if (symbol === "mark") {
      // a slight recess: the lever's grey, its top edge in shadow, its lower edges catching the light
      const [a, b, tip] = PRINTER_SYMBOLS.mark.fills?.[0] ?? [];
      context.fillStyle = mark.fill;
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.lineTo(tip.x, tip.y);
      context.closePath();
      context.fill();
      context.lineWidth = mark.edge / size;
      context.strokeStyle = mark.light;
      context.beginPath();
      context.moveTo(b.x, b.y);
      context.lineTo(tip.x, tip.y);
      context.lineTo(a.x, a.y);
      context.stroke();
      context.strokeStyle = mark.shade;
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.stroke();
    } else {
      context.strokeStyle = color;
      context.fillStyle = color;
      context.lineWidth = SYMBOL_LINE;
      drawSymbol(context, PRINTER_SYMBOLS[symbol]);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The TSE stick's green light: it is lit steadily while the stick is plugged
 * in and the till has power; `off` is its colour otherwise, `on` its glow
 * (`intensity`) while it is lit.
 */
const TSE_LED = { off: 0x1f4a2a, on: 0x35ff6c, intensity: 2.5 };

/** The traffic light's lamps: their colors, how brightly they shine, and how much of its color a dark one shows. */
const SIGNAL = { red: 0xff2414, yellow: 0xffb000, green: 0x00e07a, intensity: 1, dark: 0.16 };

/** The lamps of the traffic light that go on and off. */
const SIGNAL_LAMPS = [
  "signalCarsRed",
  "signalCarsYellow",
  "signalCarsGreen",
  "signalWalkRed",
  "signalWalkGreen",
  "signalWaiting",
] as const satisfies readonly BoxMaterial[];

/**
 * Makes a lamp of the traffic light, switched off.
 *
 * @param color - the color it shines in
 * @param figure - the figure that shines, all round it dark (the whole lamp if not given)
 * @returns its material
 */
function signalLamp(color: number, figure: THREE.Texture | null = null): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color).multiplyScalar(SIGNAL.dark),
    map: figure,
    emissive: color,
    emissiveMap: figure,
    emissiveIntensity: 0,
    roughness: 0.4,
  });
}

/**
 * The print lasered into the TSE stick's metal (photos of the real one), each
 * side on a clear canvas of its own (`w` x `h`), in `ink`, the stick's metal
 * showing through. Its `front`
 * (close-up photo): the outline of a `shield` in a thick `line` - its upper
 * edge at `top` between `left` and `right`, its sides running down to
 * `leftTo` and `rightTo` (the right one shorter, clear of the tall letters
 * below) - with "SECURED BY" in slanted capitals inside it (`secured`: font,
 * middle `y`, at most `width` wide), under it the maker's name right across
 * (`brand`), wider than the shield, and below that the shield's pointed foot
 * as a bellied angle, thinner (`line`), its sides bowing out by `belly`
 * (`foot`: from, point, to). Its `back`: the maker's name, a data
 * matrix code (`code`: `cells` each way, each `cell` wide, its top `y`; which
 * cells are dark is made up from `mix`) with its solid edges left and below,
 * and the `lines` of type under it (the first one larger; middle `y`, `step`
 * apart). Its `side`: a crossed-out bin (`bin`: its middle `y`, half `size`)
 * and the FCC and CE marks, written up the edge (`marks`: each one's middle).
 */
const TSE_PRINT = {
  ink: "#2c2e31",
  metalness: 0.6,
  roughness: 0.45,
  front: {
    w: 288,
    h: 304,
    shield: { line: 25, top: 18, left: 41, right: 248, leftTo: 112, rightTo: 96 },
    secured: { font: "italic 900 25px Arial, sans-serif", y: 71, width: 152 },
    brand: { font: "bold 66px Arial, sans-serif", y: 146 },
    foot: { line: 20, belly: 16, from: { x: 66, y: 186 }, point: { x: 151, y: 290 }, to: { x: 232, y: 182 } },
  },
  back: {
    w: 256,
    h: 440,
    brand: { font: "bold 44px Arial, sans-serif", y: 26 },
    code: { cells: 16, cell: 10, y: 60, mix: { a: 7, b: 13, c: 5, of: 3 } },
    lines: { font: "30px Arial, sans-serif", small: "24px Arial, sans-serif", y: 256, step: 42 },
    texts: ["TSE-TR03153", "8GB", "SFU3008GC2AE2", "TO-E-GE-C32", "4825-S"],
  },
  side: {
    w: 64,
    h: 304,
    bin: { y: 70, size: 20, line: 4 },
    font: "bold 40px Arial, sans-serif",
    marks: [
      { text: "FC", y: 160 },
      { text: "CE", y: 250 },
    ],
  },
};

/**
 * A clear canvas, ready to be printed on in the TSE stick's ink.
 *
 * @param w - its width
 * @param h - its height
 * @returns the canvas and its context (null where a canvas cannot be drawn on)
 */
function tsePrintCanvas(w: number, h: number): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D | null } {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = TSE_PRINT.ink;
    context.strokeStyle = TSE_PRINT.ink;
    context.textAlign = "center";
    context.textBaseline = "middle";
  }
  return { canvas, context };
}

/**
 * Draws the print on the TSE stick's front: the shield with "SECURED BY" and "swissbit".
 *
 * @returns the texture
 */
function createTseFrontTexture(): THREE.CanvasTexture {
  const { w, h, shield, secured, brand, foot } = TSE_PRINT.front;
  const { canvas, context } = tsePrintCanvas(w, h);
  if (context) {
    // the shield's upper part: its top edge and the two sides, open below
    context.lineWidth = shield.line;
    context.lineJoin = "miter";
    context.lineCap = "butt";
    context.beginPath();
    context.moveTo(shield.left, shield.leftTo);
    context.lineTo(shield.left, shield.top);
    context.lineTo(shield.right, shield.top);
    context.lineTo(shield.right, shield.rightTo);
    context.stroke();
    context.font = secured.font;
    context.fillText("SECURED BY", (shield.left + shield.right) / 2, secured.y, secured.width);
    context.font = brand.font;
    context.fillText("swissbit", w / 2, brand.y, w);
    // its pointed foot
    context.lineWidth = foot.line;
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(foot.from.x, foot.from.y);
    context.quadraticCurveTo(
      (foot.from.x + foot.point.x) / 2 - foot.belly,
      (foot.from.y + foot.point.y) / 2 + foot.belly,
      foot.point.x,
      foot.point.y,
    );
    context.quadraticCurveTo(
      (foot.to.x + foot.point.x) / 2 + foot.belly,
      (foot.to.y + foot.point.y) / 2 + foot.belly,
      foot.to.x,
      foot.to.y,
    );
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Draws the print on the TSE stick's back: the maker's name, the data matrix code and the lines of type.
 *
 * @returns the texture
 */
function createTseBackTexture(): THREE.CanvasTexture {
  const { w, h, brand, code, lines, texts } = TSE_PRINT.back;
  const { canvas, context } = tsePrintCanvas(w, h);
  if (context) {
    context.font = brand.font;
    context.fillText("swissbit", w / 2, brand.y);
    const left = (w - code.cells * code.cell) / 2;
    for (let row = 0; row < code.cells; row++) {
      for (let column = 0; column < code.cells; column++) {
        // (solid along the left and the lower edge, every other cell along the other two)
        const edge = column === 0 || row === code.cells - 1;
        const timing = (row === 0 && column % 2 === 0) || (column === code.cells - 1 && row % 2 === 1);
        const dark = (row * code.mix.a + column * code.mix.b + row * column * code.mix.c) % code.mix.of === 0;
        if (edge || timing || dark) {
          context.fillRect(left + column * code.cell, code.y + row * code.cell, code.cell, code.cell);
        }
      }
    }
    texts.forEach((text, i) => {
      context.font = i === 0 ? lines.font : lines.small;
      context.fillText(text, w / 2, lines.y + i * lines.step, w);
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Draws the marks on the TSE stick's edge: the crossed-out bin, FCC and CE, written up the edge.
 *
 * @returns the texture
 */
function createTseSideTexture(): THREE.CanvasTexture {
  const { w, h, bin, font, marks } = TSE_PRINT.side;
  const { canvas, context } = tsePrintCanvas(w, h);
  if (context) {
    // the bin: a box narrowing downwards, crossed out
    context.lineWidth = bin.line;
    context.beginPath();
    context.moveTo(w / 2 - bin.size / 2, bin.y - bin.size / 2);
    context.lineTo(w / 2 + bin.size / 2, bin.y - bin.size / 2);
    context.lineTo(w / 2 + bin.size / 2 - bin.line, bin.y + bin.size / 2);
    context.lineTo(w / 2 - bin.size / 2 + bin.line, bin.y + bin.size / 2);
    context.closePath();
    context.stroke();
    context.beginPath();
    context.moveTo(w / 2 - bin.size, bin.y - bin.size);
    context.lineTo(w / 2 + bin.size, bin.y + bin.size);
    context.moveTo(w / 2 + bin.size, bin.y - bin.size);
    context.lineTo(w / 2 - bin.size, bin.y + bin.size);
    context.stroke();
    context.font = font;
    for (const mark of marks) {
      context.save();
      context.translate(w / 2, mark.y);
      context.rotate(-Math.PI / 2);
      context.fillText(mark.text, 0, 0);
      context.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Draws the white acs logo of the reader into a texture, clear around it.
 *
 * @returns the texture with the logo
 */
function createAcsLogoTexture(): THREE.CanvasTexture {
  const { w, h, rx, ry, ring, turn, font } = ACS_LOGO;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (context) {
    context.translate(w / 2, h / 2);
    context.rotate(turn);
    context.strokeStyle = "#ffffff";
    context.lineWidth = ring;
    context.beginPath();
    context.ellipse(0, 0, rx, ry, 0, 0, 2 * Math.PI);
    context.stroke();
    context.fillStyle = "#ffffff";
    context.font = font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("acs", 0, 0);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The pattern pressed into the felt gliders' underside, measured on the photo
 * of a glider (`photo`: its diameter there, in the photo's pixels): a grid of
 * cells (`cell` wide and high) holding slots with round ends, across and up by
 * turns like a checkerboard: the ones across (`across`: long, broad) shorter
 * and broader than the ones up (`up`). Each is pressed in a little: a shadow
 * along its upper left edge, light along its lower right (`edge` canvas
 * pixels). Drawn onto a canvas of `size` across the glider's round face;
 * `bump` is how deep it shows in the light.
 */
const FELT_PATTERN = {
  size: 512,
  base: "#ece9e2",
  photo: 690,
  cell: { w: 53, h: 58 },
  across: { length: 50, width: 20 },
  up: { length: 65, width: 17 },
  edge: 1.6,
  shade: "rgba(120, 114, 102, 0.5)",
  light: "rgba(255, 255, 255, 0.75)",
  bump: 0.015,
};

/**
 * Draws the felt gliders' underside with its pressed-in pattern into a texture.
 *
 * @returns the texture, covering the glider's round face
 */
function createFeltTexture(): THREE.CanvasTexture {
  const { size, base, photo, cell, across, up, edge, shade, light } = FELT_PATTERN;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = base;
    context.fillRect(0, 0, size, size);
    context.translate(size / 2, size / 2);
    context.lineCap = "round";
    const scale = size / photo;
    const w = cell.w * scale;
    const h = cell.h * scale;
    /**
     * Draws a slot with round ends: a line as broad as the slot, the round ends included in its length.
     *
     * @param x - its middle across
     * @param y - its middle up
     * @param slot - how long and broad (photo pixels)
     * @param slot.length - how long, the round ends included
     * @param slot.width - how broad
     * @param lying - true if it lies across, else it stands up
     * @param offset - shift down and right
     * @param color - its color
     * @param narrower - how much narrower than the slot
     */
    const slotLine = (
      x: number,
      y: number,
      slot: { length: number; width: number },
      lying: boolean,
      offset: number,
      color: string,
      narrower = 0,
    ): void => {
      const width = slot.width * scale - narrower;
      const half = (slot.length * scale - width) / 2;
      context.strokeStyle = color;
      context.lineWidth = width;
      context.beginPath();
      context.moveTo(x - (lying ? half : 0) + offset, y - (lying ? 0 : half) + offset);
      context.lineTo(x + (lying ? half : 0) + offset, y + (lying ? 0 : half) + offset);
      context.stroke();
    };
    const cols = Math.ceil(size / w);
    const rows = Math.ceil(size / h);
    for (let r = -rows; r <= rows; r++) {
      for (let c = -cols; c <= cols; c++) {
        // across and up by turns, like a checkerboard
        const lying = (r + c) % 2 === 0;
        const slot = lying ? across : up;
        const x = c * w;
        const y = r * h;
        // pressed in: light shows along the lower right edge, shadow along the upper left,
        // the slot's floor as the felt itself
        slotLine(x, y, slot, lying, edge, light);
        slotLine(x, y, slot, lying, 0, shade);
        slotLine(x, y, slot, lying, edge / 2, base, edge);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The braided cable sleeve (photo of a self-closing woven sleeve): thin glossy
 * black threads woven in a fine herringbone, wrapped round the cables with one
 * edge lying over the other (canvas pixels; the tile goes once round the sleeve
 * and repeats along it every `cm` centimeters).
 * - Each of the `columns` round the sleeve holds `rows` strands slanting the
 *   other way than its neighbors' (`slant`), each strand `threads` threads
 *   side by side, `pitch` apart and `width` thick, with a thin `shine` line
 *   (`shineWidth`, `shineOff` towards the light) where it catches the light.
 * - At a column's edges the strands dive under the next column's: a dark
 *   `dive` strip there (its width as a share of the column's, `diveDark` strong).
 * - `seam`: where the wrapped sleeve's edge lies over the other: a dark `groove`
 *   beside a raised hem `hem` wide, bound with `stitches` slanting stitches
 *   (`stitchWidth` thick).
 * - `look`: the colors of the picture; `relief`: the same drawn as heights
 *   (black deep, white high) for the bump map, `bump` strong.
 */
const BRAID = {
  width: 1024,
  height: 128,
  cm: 0.5,
  columns: 20,
  rows: 4,
  slant: 0.9,
  threads: 2,
  pitch: 16,
  thread: 11,
  shineWidth: 2.5,
  shineOff: 2.5,
  dive: 0.3,
  diveDark: 0.9,
  seam: { groove: 10, hem: 46, stitches: 8, stitchWidth: 6 },
  look: { base: "#020203", thread: "#1d1d21", shine: "#c9c9d3", groove: "#000000", hem: "#161619", stitch: "#3a3a41" },
  relief: {
    base: "#000000",
    thread: "#8c8c8c",
    shine: "#ffffff",
    groove: "#000000",
    hem: "#b4b4b4",
    stitch: "#ffffff",
  },
  bump: 0.15,
  anisotropy: 8,
};

/**
 * The dust cover's cloth (photos): a grey weave with a violet tinge, streaked
 * by darker and lighter threads, most of them running up. One tile is `size`
 * pixels and `cm` wide; it has `threads` threads each way, drawn over the
 * `base` color as stripes in `dark` or `light` (every `lightEvery`-th on
 * average), each up to `warp` (running up) or `weft` (running across) strong.
 * `seed`, `step`, `add` and `range` make the same streaks every time.
 */
const CLOTH = {
  size: 256,
  cm: 5,
  threads: 128,
  base: "#9794a0",
  dark: "40, 36, 52",
  light: "226, 224, 234",
  lightEvery: 3,
  warp: 0.3,
  weft: 0.14,
  seed: 20240,
  step: 1664525,
  add: 1013904223,
  range: 4294967296,
  roughness: 0.95,
};

/**
 * Draws the dust cover's weave into a repeating texture.
 *
 * @returns the texture, one tile {@link CLOTH}'s `cm` wide
 */
function createClothTexture(): THREE.CanvasTexture {
  const { size, threads, base, dark, light, lightEvery, warp, weft, seed, step, add, range } = CLOTH;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = base;
    context.fillRect(0, 0, size, size);
    let state = seed;
    const random = (): number => {
      state = (state * step + add) % range;
      return state / range;
    };
    const w = size / threads;
    for (const [strength, upright] of [
      [warp, true],
      [weft, false],
    ] as const) {
      for (let i = 0; i < threads; i++) {
        const color = random() * lightEvery < 1 ? light : dark;
        // (squared: most threads hardly differ, a few stand out)
        context.fillStyle = `rgba(${color}, ${strength * random() ** 2})`;
        if (upright) context.fillRect(i * w, 0, w, size);
        else context.fillRect(0, i * w, size, w);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = BRAID.anisotropy;
  return texture;
}

/**
 * Draws the braided sleeve's weave once: its picture, or its heights.
 *
 * @param colors - the colors to draw with ({@link BRAID}'s `look` or `relief`)
 * @returns the repeating texture
 */
function createBraidTexture(colors: typeof BRAID.look): THREE.CanvasTexture {
  const { width, height, columns, rows, slant, threads, pitch, thread, shineWidth, shineOff, dive, diveDark, seam } =
    BRAID;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = colors.base;
    context.fillRect(0, 0, width, height);
    context.lineCap = "butt";
    const colW = width / columns;
    const rowH = height / rows;
    for (let c = 0; c < columns; c++) {
      const way = c % 2 === 0 ? 1 : -1;
      const x0 = c * colW;
      const dy = (way * slant * colW) / 2;
      context.save();
      context.beginPath();
      context.rect(x0, 0, colW, height);
      context.clip();
      // one row more above and below, so the strands run on across the tile's edges
      for (let r = -1; r <= rows; r++) {
        for (let k = 0; k < threads; k++) {
          const y = (r + 1 / 2) * rowH + (k - (threads - 1) / 2) * pitch;
          for (const [color, w, off] of [
            [colors.thread, thread, 0],
            [colors.shine, shineWidth, -shineOff],
          ] as const) {
            context.strokeStyle = color;
            context.lineWidth = w;
            context.beginPath();
            context.moveTo(x0 - 1, y - dy + off);
            context.lineTo(x0 + colW + 1, y + dy + off);
            context.stroke();
          }
        }
      }
      // at the column's edges the strands dive under the next column's
      for (const [from, to] of [
        [x0, x0 + dive * colW],
        [x0 + colW, x0 + colW - dive * colW],
      ]) {
        const shade = context.createLinearGradient(from, 0, to, 0);
        shade.addColorStop(0, `rgba(0, 0, 0, ${diveDark})`);
        shade.addColorStop(1, "rgba(0, 0, 0, 0)");
        context.fillStyle = shade;
        context.fillRect(Math.min(from, to), 0, Math.abs(to - from), height);
      }
      context.restore();
    }
    // the seam along the sleeve: the groove under the overlapping edge, the bound hem beside it
    context.fillStyle = colors.groove;
    context.fillRect(0, 0, seam.groove, height);
    context.fillStyle = colors.hem;
    context.fillRect(seam.groove, 0, seam.hem, height);
    context.strokeStyle = colors.stitch;
    context.lineWidth = seam.stitchWidth;
    context.lineCap = "round";
    const step = height / seam.stitches;
    for (let i = -1; i <= seam.stitches; i++) {
      context.beginPath();
      context.moveTo(seam.groove + seam.stitchWidth, (i + 1) * step);
      context.lineTo(seam.groove + seam.hem - seam.stitchWidth, i * step);
      context.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = BRAID.anisotropy;
  return texture;
}

/**
 * The SumUp Solo's screen (canvas pixels): white, a small pull-down mark and
 * the status bar (signal, battery) at the top, the amount in large bold
 * figures, the keypad in three columns and the black, rounded pay button.
 */
const SUMUP_SCREEN = {
  w: 260,
  h: 256,
  background: "#ffffff",
  text: "#111111",
  pull: { y: 12, w: 8, h: 4, line: 2 },
  status: { right: 10, y: 14, font: "11px Arial, sans-serif", text: "100%", battery: { w: 16, h: 8, gap: 4 } },
  signal: { r: 7, steps: 3, line: 1.6, spread: Math.PI / 2 },
  amount: { text: CARD_TERMINAL_AMOUNT, font: "bold 42px Arial, sans-serif", y: 50 },
  keys: {
    labels: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "←"],
    font: "bold 22px Arial, sans-serif",
    top: 92,
    row: 30,
    inset: 18,
  },
  pay: { text: "Bezahlen", font: "bold 18px Arial, sans-serif", h: 30, margin: 10, radius: 5 },
};

/**
 * Draws the SumUp Solo's status bar: the radio signal arcs, the battery and its charge.
 *
 * @param context - the canvas to draw into
 */
function drawSumupStatus(context: CanvasRenderingContext2D): void {
  const { w, text, status, signal } = SUMUP_SCREEN;
  const { battery } = status;
  context.fillStyle = text;
  context.strokeStyle = text;
  context.font = status.font;
  context.textAlign = "right";
  context.fillText(status.text, w - status.right, status.y);
  const percentWidth = context.measureText(status.text).width;
  const batteryRight = w - status.right - percentWidth - battery.gap;
  context.fillRect(batteryRight - battery.w, status.y - battery.h / 2, battery.w, battery.h);
  // the signal: arcs around a point below, left of the battery
  const signalX = batteryRight - battery.w - battery.gap - signal.r;
  context.lineWidth = signal.line;
  for (let i = 1; i <= signal.steps; i++) {
    context.beginPath();
    context.arc(
      signalX,
      status.y + signal.r / 2,
      (signal.r * i) / signal.steps,
      -(Math.PI + signal.spread) / 2,
      -(Math.PI - signal.spread) / 2,
    );
    context.stroke();
  }
}

/**
 * Draws the SumUp Solo's screen into a texture.
 *
 * @returns the texture
 */
function createSumupScreenTexture(): THREE.CanvasTexture {
  const { w, h, background, text, pull, amount, keys, pay } = SUMUP_SCREEN;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = background;
    context.fillRect(0, 0, w, h);
    context.textBaseline = "middle";
    drawSumupStatus(context);
    // the pull-down mark: a flat chevron in the middle of the top edge
    context.lineWidth = pull.line;
    context.beginPath();
    context.moveTo(w / 2 - pull.w, pull.y);
    context.lineTo(w / 2, pull.y + pull.h);
    context.lineTo(w / 2 + pull.w, pull.y);
    context.stroke();
    context.textAlign = "center";
    context.fillStyle = text;
    context.font = amount.font;
    context.fillText(amount.text, w / 2, amount.y);
    context.font = keys.font;
    const columns = 3;
    const span = w - 2 * keys.inset;
    keys.labels.forEach((label, i) => {
      const col = i % columns;
      const row = Math.floor(i / columns);
      context.fillText(label, keys.inset + (span * (col + 1 / 2)) / columns, keys.top + row * keys.row);
    });
    context.beginPath();
    context.roundRect(pay.margin, h - pay.margin - pay.h, w - 2 * pay.margin, pay.h, pay.radius);
    context.fill();
    context.fillStyle = background;
    context.font = pay.font;
    context.fillText(pay.text, w / 2, h - pay.margin - pay.h / 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The SumUp logo printed on the cradle's front (canvas pixels): a grey
 * rounded square with a white "S", the grey word "sumup" and its dot.
 */
const SUMUP_LOGO = {
  w: 256,
  h: 64,
  plate: "#f4f4f4",
  grey: "#8a8a8e",
  mark: { x: 34, size: 44, radius: 7, font: "bold 34px Arial, sans-serif" },
  word: { text: "sumup", x: 66, font: "38px Arial, sans-serif", dot: 4 },
};

/**
 * Draws the SumUp logo into a texture.
 *
 * @returns the texture
 */
function createSumupLogoTexture(): THREE.CanvasTexture {
  const { w, h, plate, grey, mark, word } = SUMUP_LOGO;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = plate;
    context.fillRect(0, 0, w, h);
    context.fillStyle = grey;
    context.beginPath();
    context.roundRect(mark.x - mark.size / 2, (h - mark.size) / 2, mark.size, mark.size, mark.radius);
    context.fill();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = plate;
    context.font = mark.font;
    context.fillText("S", mark.x, h / 2);
    context.textAlign = "left";
    context.fillStyle = grey;
    context.font = word.font;
    context.fillText(word.text, word.x, h / 2);
    const end = word.x + context.measureText(word.text).width + 2 * word.dot;
    context.beginPath();
    context.arc(end, h / 2 - word.dot * 2, word.dot, 0, 2 * Math.PI);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The textures the materials are made of. */
interface Textures {
  /** The wooden signs over the food counter and the drinks bar, by what they say. */
  hangingSigns: Record<HangingSign, THREE.Texture>;
  /** Screen of the SumUp Solo. */
  sumupScreen: THREE.Texture;
  /** SumUp logo on the Solo's cradle. */
  sumupLogo: THREE.Texture;
  /** Weave of the braided cable sleeve. */
  braid: THREE.Texture;
  /** The weave's heights: its threads raised, the gaps between them and the seam's groove deep. */
  braidRelief: THREE.Texture;
  /** Weave of the dust cover's cloth, repeating. */
  cloth: THREE.Texture;
  /** Pressed-in pattern on the felt gliders' underside. */
  felt: THREE.Texture;
  /** App screenshot on the monitor. */
  screen: THREE.Texture;
  /** NFC mark of the reader. */
  nfcMark: THREE.Texture;
  /** acs logo of the reader. */
  acsLogo: THREE.Texture;
  tseFront: THREE.Texture;
  tseBack: THREE.Texture;
  tseSide: THREE.Texture;
  /** Standby symbol on the mini PC's power button. */
  powerSymbol: THREE.Texture;
  /** Standby symbol engraved in the SumUp printer station's power button. */
  standbyMark: THREE.Texture;
  /** Symbols beside the printer's feed button and LEDs, and the triangle on its lever. */
  printerSymbols: Record<keyof typeof PRINTER_SYMBOLS, THREE.Texture>;
  /** Grain of plain spruce, repeating, in centimeters. */
  spruce: THREE.Texture;
  /** Grain of spruce under a white wood glaze, repeating, in centimeters. */
  glazedSpruce: THREE.Texture;
  /** "Safescan" label of the cash drawer. */
  safescanLabel: THREE.Texture;
  /** "BIXOLON" lettering of the customer display. */
  bixolonLabel: THREE.Texture;
  kitchenLabel: THREE.Texture;
  /** "EPSON" lettering on the printer's top. */
  epsonLabel: THREE.Texture;
  /** "EPSON" lettering on the DM-D70 customer display's white stand. */
  epsonLabelLight: THREE.Texture;
  /** The router's silver window with its logo. */
  routerWindow: THREE.Texture;
  /** White lettering on the FRITZ!Box's red panel. */
  fritzLogo: THREE.Texture;
  /** The maker's name on the monitor with the PC built in. */
  exoneLogo: THREE.Texture;
  /** The FRITZ!Box's lettering (lamps, keys, sockets) and its type label. */
  fritzLedNames: THREE.Texture;
  fritzKeyNames: THREE.Texture;
  fritzSocketNames: THREE.Texture;
  fritzLabel: THREE.Texture;
  /** The router's lamp names over its window. */
  routerLedsTop: THREE.Texture;
  /** The router's lamp names under its window. */
  routerLedsBottom: THREE.Texture;
  /** Text of the customer display. */
  customerDisplay: THREE.Texture;
  /** "KASSE" sign on the back of the box. */
  cashSign: THREE.Texture;
  /** Rental advert on the back of the printer holder. */
  rentalSign: THREE.Texture;
  /** The festival tent's floor boards. */
  floorBoards: THREE.Texture;
  /** "BAR" painted on the wooden bar. */
  barSign: THREE.Texture;
  /** The petrol station's price board. */
  fuelPrices: THREE.Texture;
  /** "Autowäsche" over the petrol station's car wash. */
  carWashSign: THREE.Texture;
  stationSign: THREE.Texture;
  millSign: THREE.Texture;
  /** The "H" on the bus stop's sign. */
  busStopSign: THREE.Texture;
  /** The "P" on the car park's sign. */
  parkingSign: THREE.Texture;
  /** The manhole covers' face, nothing round it. */
  manholeCover: THREE.Texture;
  /** A street drain seen from above, the kerb on top. */
  streetDrain: THREE.Texture;
  /** The signs on the bicycle repair station. */
  repairSigns: THREE.Texture;
  /** The charging station's name and stickers, clear round them. */
  chargerSigns: THREE.Texture;
  /** The plates for the blind with studs, repeating. */
  guideStuds: THREE.Texture;
  /** The plates for the blind with ribs, repeating. */
  guideRibs: THREE.Texture;
  /** The figure that stands in the traffic light for people on foot. */
  standingFigure: THREE.Texture;
  /** The figure that walks there. */
  walkingFigure: THREE.Texture;
  /** A cable bridge seen from above. */
  cableBridge: THREE.Texture;
  /** The steel net of the table tennis table, nothing where it is punched through. */
  tableNet: THREE.Texture;
  /** What is printed on the trailers behind the festival tent. */
  trailerPrints: TrailerPrints;
  /** What is printed on the fair's rides and booths. */
  fairPrints: FairPrints;
  /** What is printed on the flag before the bank. */
  bankFlag: THREE.Texture;
  /** What is printed on the petrol station's pumps and its pay machine. */
  pumpPrints: THREE.Texture;
  /** The sign on the board on the lawn. */
  boardAd: THREE.Texture;
  /** A solar panel on the bank. */
  solarPanel: THREE.Texture;
  /** The banners on the fences outside, the fences' wire. */
  fencePrints: FencePrints;
  /** The tiles on the car wash's piers. */
  washTilesPier: THREE.Texture;
  /** The tiles over the car wash's bay. */
  washTilesLintel: THREE.Texture;
  /** "FEUERWEHR" on the fire station's wall. */
  fireStationSign: THREE.Texture;
  fireAddressSign: THREE.Texture;
  residenceSign: THREE.Texture;
  bridgeSigns: Record<keyof typeof BRIDGE_SIGNS, THREE.Texture>;
  /** The glass crates' lattice sides. */
  crateLattice: THREE.Texture;
  /** The emergency exit signs' face. */
  exitSign: THREE.Texture;
  /** The fire extinguisher sign's face. */
  fireSign: THREE.Texture;
  /** The festival tent's gravel. */
  gravel: THREE.Texture;
  /** The concrete of the construction fences' feet. */
  roughConcrete: THREE.Texture;
  /** Box ID card under the lid. */
  boxIdSign: THREE.Texture;
}

/**
 * Creates one three.js material per material name of the part list.
 *
 * @param textures - the textures for screen, labels and displays
 * @returns the materials, keyed by material name
 */
function createMaterials(textures: Textures): Record<BoxMaterial, THREE.Material> {
  return {
    // Spruce under a white wood glaze: white, the grain faintly showing
    wood: new THREE.MeshStandardMaterial({ map: textures.glazedSpruce, roughness: 0.75 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.55 }),
    charcoal: new THREE.MeshStandardMaterial({ color: 0x2c2c30, roughness: 0.45 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.85, roughness: 0.3 }),
    // Stainless steel (screws, the holder's brackets): bright, only a little metallic, so it stays light without reflections
    stainless: new THREE.MeshStandardMaterial({ color: 0xe4e7eb, metalness: 0.35, roughness: 0.35 }),
    // The NFC tags on the key ring: colored plastic
    tagRed: new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.55 }),
    tagGreen: new THREE.MeshStandardMaterial({ color: 0x2e8b3a, roughness: 0.55 }),
    tagBlue: new THREE.MeshStandardMaterial({ color: 0x1f4fb4, roughness: 0.55 }),
    // The holder's brackets: stainless sheet, a little darker than the screws in them
    steelSheet: new THREE.MeshStandardMaterial({ color: 0xbfc4ca, metalness: 0.4, roughness: 0.4 }),
    // The lid: the glazed wood under boat varnish, a little glossier; its faces tinted (see VARNISH)
    varnished: new THREE.MeshStandardMaterial({ map: textures.glazedSpruce, roughness: 0.55, vertexColors: true }),
    paper: new THREE.MeshStandardMaterial({ color: 0xfcfcf9, roughness: 0.9 }),
    // Unlit, so the screenshot stays readable from every angle
    screen: new THREE.MeshBasicMaterial({ map: textures.screen }),
    // The printer's LEDs light up brightly, like the real ones; the NFC reader's more softly
    led: new THREE.MeshStandardMaterial({ color: LED.on, emissive: LED.on, emissiveIntensity: LED.bright }),
    ledGreen: new THREE.MeshStandardMaterial({ color: LED.green, emissive: LED.green, emissiveIntensity: LED.glow }),
    ledOrange: new THREE.MeshStandardMaterial({
      color: LED.orange,
      emissive: LED.orange,
      emissiveIntensity: LED.bright,
    }),
    // The printer's light grey cover-open lever, with its triangle and the symbols beside the controls
    leverGrey: new THREE.MeshStandardMaterial({ color: LEVER_GREY, roughness: 0.55 }),
    // lit like the lever, so its triangle shows only as a slight recess in the same grey
    leverMark: new THREE.MeshStandardMaterial({ map: textures.printerSymbols.mark, alphaTest: 0.5, roughness: 0.55 }),
    iconFeed: new THREE.MeshBasicMaterial({ map: textures.printerSymbols.feed, alphaTest: 0.5 }),
    iconPaper: new THREE.MeshBasicMaterial({ map: textures.printerSymbols.paper, alphaTest: 0.5 }),
    iconError: new THREE.MeshBasicMaterial({ map: textures.printerSymbols.error, alphaTest: 0.5 }),
    iconPower: new THREE.MeshBasicMaterial({ map: textures.printerSymbols.power, alphaTest: 0.5 }),
    // Plain, unpainted spruce: pale, with its grain
    spruce: new THREE.MeshStandardMaterial({ map: textures.spruce, roughness: 0.85 }),
    // Unlit: the symbol glows; clear around it, so the button shows
    powerSymbol: new THREE.MeshBasicMaterial({ map: textures.powerSymbol, alphaTest: 0.5 }),
    standbyMark: new THREE.MeshBasicMaterial({ map: textures.standbyMark, alphaTest: 0.5 }),
    // Printed white on the black reader: clear where the reader shows through
    nfcMark: new THREE.MeshBasicMaterial({ map: textures.nfcMark, alphaTest: 0.5 }),
    acsLogo: new THREE.MeshBasicMaterial({ map: textures.acsLogo, alphaTest: 0.5 }),
    tseLed: new THREE.MeshStandardMaterial({ color: TSE_LED.off, emissive: TSE_LED.on, emissiveIntensity: 0 }),
    tseFront: new THREE.MeshStandardMaterial({
      map: textures.tseFront,
      transparent: true,
      metalness: TSE_PRINT.metalness,
      roughness: TSE_PRINT.roughness,
    }),
    tseBack: new THREE.MeshStandardMaterial({
      map: textures.tseBack,
      transparent: true,
      metalness: TSE_PRINT.metalness,
      roughness: TSE_PRINT.roughness,
    }),
    tseSide: new THREE.MeshStandardMaterial({
      map: textures.tseSide,
      transparent: true,
      metalness: TSE_PRINT.metalness,
      roughness: TSE_PRINT.roughness,
    }),
    // The reader's LED window when off: smoky, glossy grey
    ledWindow: new THREE.MeshStandardMaterial({ color: 0x74787f, roughness: 0.25 }),
    safescanLabel: new THREE.MeshStandardMaterial({ map: textures.safescanLabel, metalness: 0.5, roughness: 0.35 }),
    bixolonLabel: new THREE.MeshStandardMaterial({ map: textures.bixolonLabel, roughness: 0.6 }),
    // written straight onto the wood: only the letters show
    kitchenLabel: new THREE.MeshStandardMaterial({ map: textures.kitchenLabel, roughness: 0.8, transparent: true }),
    epsonLabel: new THREE.MeshStandardMaterial({ map: textures.epsonLabel, roughness: 0.6 }),
    epsonLabelLight: new THREE.MeshStandardMaterial({ map: textures.epsonLabelLight, roughness: 0.35 }),
    // the SumUp Solo and its cradle: glossy white plastic; its screen lit, unlit by the room
    sumupWhite: new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.35 }),
    sumupScreen: new THREE.MeshBasicMaterial({ map: textures.sumupScreen }),
    sumupLogo: new THREE.MeshStandardMaterial({ map: textures.sumupLogo, roughness: 0.35 }),
    // the mini PC's rubber cap: deep black and matte
    rubber: new THREE.MeshStandardMaterial({ color: 0x141415, roughness: 0.95 }),
    phoneGlass: new THREE.MeshStandardMaterial({ color: PHONE_GLASS, metalness: 0.4, roughness: 0.08 }),
    // the drawer's lock: bright silver (no surroundings to reflect, so not fully metallic, or it turns dark)
    chrome: new THREE.MeshStandardMaterial({ color: 0xd9dce0, metalness: 0.5, roughness: 0.25 }),
    // the braided cable sleeve: its woven strands, glossy and raised
    braid: new THREE.MeshStandardMaterial({
      map: textures.braid,
      bumpMap: textures.braidRelief,
      bumpScale: BRAID.bump,
      roughness: 0.3,
      metalness: 0.15,
    }),
    // Unlit like the monitor: the backlit display stays readable from every angle
    customerDisplay: new THREE.MeshBasicMaterial({ map: textures.customerDisplay }),
    // Printed sheets: matt paper, lit like the wood they are pinned to
    cashSign: new THREE.MeshStandardMaterial({ map: textures.cashSign, roughness: 0.9 }),
    rentalSign: new THREE.MeshStandardMaterial({ map: textures.rentalSign, roughness: 0.9 }),
    boxIdSign: new THREE.MeshStandardMaterial({ map: textures.boxIdSign, roughness: 0.4 }),
    // Clear laminate around the card: the wood shows through, a little glossy
    laminate: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, transparent: true, opacity: 0.35 }),
    // the kitchen printer's feet: grey felt glued onto a brown plastic cap
    feltGrey: new THREE.MeshStandardMaterial({ color: 0x8c8d88, roughness: 1 }),
    capBrown: new THREE.MeshStandardMaterial({ color: 0x4a3328, roughness: 0.5 }),
    // White felt with its pattern pressed in (seen from below); the pattern also shapes the light
    felt: new THREE.MeshStandardMaterial({
      map: textures.felt,
      bumpMap: textures.felt,
      bumpScale: FELT_PATTERN.bump,
      roughness: 1,
    }),
    sheet: new THREE.MeshStandardMaterial({ color: 0xc9cdd2, metalness: 0.3, roughness: 0.55 }),
    // Mini PC front panel: blue USB 3 tongues, pink and green audio jack rings
    usbBlue: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 }),
    // (a thin skin, seen from inside too)
    coverFabric: new THREE.MeshStandardMaterial({
      map: textures.cloth,
      roughness: CLOTH.roughness,
      side: THREE.DoubleSide,
    }),
    // the router: its matt silver face, the window in it and its yellow network sockets
    routerSilver: new THREE.MeshStandardMaterial({ color: 0xd3d5d9, metalness: 0.1, roughness: 0.45 }),
    // the FRITZ!Box: its red panel, the white lettering on it clear around the letters
    fritzRed: new THREE.MeshStandardMaterial({ color: FRITZ_RED, roughness: 0.4 }),
    fritzLogo: new THREE.MeshBasicMaterial({ map: textures.fritzLogo, transparent: true }),
    exoneLogo: new THREE.MeshBasicMaterial({ map: textures.exoneLogo, transparent: true }),
    fritzLedNames: new THREE.MeshBasicMaterial({ map: textures.fritzLedNames, transparent: true }),
    fritzKeyNames: new THREE.MeshBasicMaterial({ map: textures.fritzKeyNames, transparent: true }),
    fritzSocketNames: new THREE.MeshBasicMaterial({ map: textures.fritzSocketNames, transparent: true }),
    fritzLabel: new THREE.MeshStandardMaterial({ map: textures.fritzLabel, roughness: 0.6 }),
    wristbandMark: new THREE.MeshStandardMaterial({ color: WRISTBAND_GREEN, roughness: 0.7 }),
    // its window: silver too, but glossy like a mirror; the lamp names are printed onto the face, only the letters show
    routerWindow: new THREE.MeshStandardMaterial({ map: textures.routerWindow, metalness: 0.1, roughness: 0.15 }),
    routerLedsTop: new THREE.MeshStandardMaterial({ map: textures.routerLedsTop, roughness: 0.45, transparent: true }),
    routerLedsBottom: new THREE.MeshStandardMaterial({
      map: textures.routerLedsBottom,
      roughness: 0.45,
      transparent: true,
    }),
    portYellow: new THREE.MeshStandardMaterial({ color: 0xe3b21c, roughness: 0.55 }),
    audioPink: new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.5 }),
    audioGreen: new THREE.MeshStandardMaterial({ color: 0xbef264, roughness: 0.5 }),
    // The festival tent around the box: the person, the chair, the tent's canvas (seen from inside
    // and out), its wooden floor, the beer in the mugs, the string lights' glowing bulbs, the bunting
    skin: new THREE.MeshStandardMaterial({ color: 0xe2b08e, roughness: 0.7 }),
    lips: new THREE.MeshStandardMaterial({ color: 0xa8585a, roughness: 0.6 }),
    // the tent's windows: clear plastic with the daylight behind it
    tentWindow: new THREE.MeshStandardMaterial({
      color: 0xcfe0ee,
      emissive: 0x9cc0dc,
      emissiveIntensity: 0.35,
      roughness: 0.15,
    }),
    fridgeGlass: new THREE.MeshStandardMaterial({
      color: 0x9fc4dc,
      emissive: 0x6f9fc0,
      emissiveIntensity: 0.5,
      roughness: 0.1,
    }),
    // the white folding tables behind the food counter
    tableWhite: new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }),
    // the beer tables' boards: spruce, a little darker than the box's
    tableWood: new THREE.MeshStandardMaterial({ map: textures.spruce, color: 0xb98a5a, roughness: 0.8 }),
    chickenBrown: new THREE.MeshStandardMaterial({ color: 0xa8571c, roughness: 0.5 }),
    sausage: new THREE.MeshStandardMaterial({ color: 0x8a3b1e, roughness: 0.45 }),
    fries: new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.7 }),
    signChicken: new THREE.MeshStandardMaterial({ map: textures.hangingSigns.signChicken, roughness: 0.8 }),
    signFood: new THREE.MeshStandardMaterial({ map: textures.hangingSigns.signFood, roughness: 0.8 }),
    signRegister: new THREE.MeshStandardMaterial({ map: textures.hangingSigns.signRegister, roughness: 0.8 }),
    signDishes: new THREE.MeshStandardMaterial({ map: textures.hangingSigns.signDishes, roughness: 0.8 }),
    signDrinks: new THREE.MeshStandardMaterial({ map: textures.hangingSigns.signDrinks, roughness: 0.8 }),
    signBeer: new THREE.MeshStandardMaterial({ map: textures.hangingSigns.signBeer, roughness: 0.8 }),
    signGlasses: new THREE.MeshStandardMaterial({ map: textures.hangingSigns.signGlasses, roughness: 0.8 }),
    signToilets: new THREE.MeshStandardMaterial({ map: textures.hangingSigns.signToilets, roughness: 0.8 }),
    // the signs' plain boards, the tent's folding LED lamps, the clear gable over the kitchen
    signWood: new THREE.MeshStandardMaterial({ color: 0xc8955a, roughness: 0.8 }),
    ledPanel: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e0, emissiveIntensity: 2 }),
    gableClear: new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.1,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    // the green tarp over the food counter and the green cloth threaded along the tent's rafters
    tarpGreen: new THREE.MeshStandardMaterial({ color: 0x2f6b3a, roughness: 0.8 }),
    drapeGreen: new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.9 }),
    clothLime: new THREE.MeshStandardMaterial({ color: 0xb4e08a, roughness: 0.9 }),
    hair: new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.9 }),
    shirt: new THREE.MeshStandardMaterial({ color: 0x3f6fa8, roughness: 0.85 }),
    trousers: new THREE.MeshStandardMaterial({ color: 0x2b3445, roughness: 0.85 }),
    beechWood: new THREE.MeshStandardMaterial({ color: 0xb98552, roughness: 0.7 }),
    // the little linden trees at the stage's corners: bark and leaves
    barkBrown: new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.95 }),
    lindenLeaves: new THREE.MeshStandardMaterial({ color: 0x5f9a3a, roughness: 0.85 }),
    leavesDark: new THREE.MeshStandardMaterial({ color: 0x4a7d30, roughness: 0.9 }),
    // the drum kit's cymbals
    brass: new THREE.MeshStandardMaterial({ color: 0xc8a040, metalness: 0.7, roughness: 0.35 }),
    // the people in the tent: the band's grey jackets and red vests, the guests' shirts, Lederhosen, hair
    uniform: new THREE.MeshStandardMaterial({ color: 0x7b7e82, roughness: 0.8 }),
    vestRed: new THREE.MeshStandardMaterial({ color: 0xa82828, roughness: 0.75 }),
    // outside the tent: the grass, the driveway's and the car park's asphalt, the site trailer's paint
    grass: new THREE.MeshStandardMaterial({ color: 0x5f8f3a, roughness: 1 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x4a4a4d, roughness: 0.95 }),
    // the bridge carrying the street over the stream
    concrete: new THREE.MeshStandardMaterial({ color: 0x9a9a94, roughness: 0.9 }),
    // the paved parking bays
    paving: new THREE.MeshStandardMaterial({ color: 0xb4b2ab, roughness: 1 }),
    // the pavements' tarmac, lighter than the street's, and the small setts in the gutters and the drive-in
    walkTarmac: new THREE.MeshStandardMaterial({ color: 0x737376, roughness: 1 }),
    setts: new THREE.MeshStandardMaterial({ color: 0x93938a, roughness: 1 }),
    signParking: new THREE.MeshStandardMaterial({ map: textures.parkingSign, roughness: 0.6 }),
    // the manhole covers' cast iron and concrete, the punched steel sheet that is the table tennis table's net
    manholeCover: new THREE.MeshStandardMaterial({ map: textures.manholeCover, alphaTest: 0.5, roughness: 0.85 }),
    tableNet: new THREE.MeshStandardMaterial({ map: textures.tableNet, alphaTest: 0.5, roughness: 0.5 }),
    // the front of the advertising board on the lawn before the home
    // the street drains' rusty cast iron
    streetDrain: new THREE.MeshStandardMaterial({ map: textures.streetDrain, roughness: 0.85 }),
    // the bicycle repair station: painted steel, its signs on the same green
    repairGreen: new THREE.MeshStandardMaterial({ color: REPAIR_GREEN, roughness: 0.45 }),
    repairSigns: new THREE.MeshStandardMaterial({ map: textures.repairSigns, roughness: 0.45 }),
    chargerSigns: new THREE.MeshStandardMaterial({
      map: textures.chargerSigns,
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.45,
    }),
    // the white concrete plates and slabs for the blind at the crossing
    guideStuds: new THREE.MeshStandardMaterial({ map: textures.guideStuds, roughness: 0.95 }),
    guideRibs: new THREE.MeshStandardMaterial({ map: textures.guideRibs, roughness: 0.95 }),
    kerbStone: new THREE.MeshStandardMaterial({ color: 0xb9bab6, roughness: 0.95 }),
    guideSlab: new THREE.MeshStandardMaterial({ color: 0xdedfdd, roughness: 0.95 }),
    // the traffic light's lamps, dark until they are switched on
    signalCarsRed: signalLamp(SIGNAL.red),
    signalCarsYellow: signalLamp(SIGNAL.yellow),
    signalCarsGreen: signalLamp(SIGNAL.green),
    signalWalkRed: signalLamp(SIGNAL.red, textures.standingFigure),
    signalWalkGreen: signalLamp(SIGNAL.green, textures.walkingFigure),
    signalWaiting: signalLamp(SIGNAL.red),
    // the cable bridges' rubber ramps and lids
    cableBridge: new THREE.MeshStandardMaterial({ map: textures.cableBridge, roughness: 0.65 }),
    printBoardAd: new THREE.MeshStandardMaterial({ map: textures.boardAd, roughness: 0.7 }),
    printSolar: new THREE.MeshStandardMaterial({ map: textures.solarPanel, roughness: 0.3, metalness: 0.2 }),
    // the bus stop's round sign: what is round it is left out
    signBusStop: new THREE.MeshStandardMaterial({ map: textures.busStopSign, alphaTest: 0.5, roughness: 0.6 }),
    // the cords the bar's wooden signs hang on
    cord: new THREE.MeshStandardMaterial({ color: 0xc9b48a, roughness: 1 }),
    // the hedge behind the round bench
    hedge: new THREE.MeshStandardMaterial({ color: 0x3f6b2e, roughness: 1 }),
    // the stream beside the tent
    water: new THREE.MeshStandardMaterial({ color: 0x4d7f86, roughness: 0.25 }),
    wagonBrown: new THREE.MeshStandardMaterial({ color: 0x3f2a1c, roughness: 0.8 }),
    // the lit emergency exit signs: glowing by themselves
    exitSign: new THREE.MeshStandardMaterial({
      map: textures.exitSign,
      emissive: 0xffffff,
      emissiveMap: textures.exitSign,
      emissiveIntensity: 0.9,
    }),
    // the fire extinguisher sign at the post behind the food counter
    fireSign: new THREE.MeshStandardMaterial({ map: textures.fireSign, roughness: 0.6 }),
    // "BAR" painted on the wooden bar: the letters only, the wood showing round them
    signBar: new THREE.MeshStandardMaterial({
      map: textures.barSign,
      transparent: true,
      alphaTest: 0.3,
      roughness: 0.8,
    }),
    // the fire station beyond the stream: its plastered walls, and "FEUERWEHR" on them (the letters only)
    plaster: new THREE.MeshStandardMaterial({ color: 0xd6d0c2, roughness: 0.95 }),
    signFireStation: new THREE.MeshStandardMaterial({
      map: textures.fireStationSign,
      transparent: true,
      alphaTest: 0.3,
      roughness: 0.8,
    }),
    // the panes in the fire station's gates: clear, the hall seen through them
    gateGlass: new THREE.MeshStandardMaterial({
      color: 0xdfeaf2,
      roughness: 0.1,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    }),
    // the senior citizens' home: its grey ground floor, its balconies' panels and posts, its dark panes, the stairwell's blue ones
    homeGrey: new THREE.MeshStandardMaterial({ color: 0x85888d, roughness: 0.95 }),
    homePanel: new THREE.MeshStandardMaterial({ color: 0x7b838b, roughness: 0.3 }),
    homeYellow: new THREE.MeshStandardMaterial({ color: 0xf2b90f, roughness: 0.35 }),
    homeRailGlass: new THREE.MeshStandardMaterial({
      color: 0xb4cdd2,
      roughness: 0.1,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
    homeFrame: new THREE.MeshStandardMaterial({ color: 0x4b535a, roughness: 0.5 }),
    homeGlass: new THREE.MeshStandardMaterial({ color: 0x47535d, roughness: 0.15, metalness: 0.2 }),
    stairGlass: new THREE.MeshStandardMaterial({ color: 0x2a6b91, roughness: 0.12, metalness: 0.2 }),
    signFireAddress: new THREE.MeshStandardMaterial({ map: textures.fireAddressSign, roughness: 0.95 }),
    signResidence: new THREE.MeshStandardMaterial({
      map: textures.residenceSign,
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.8,
    }),
    signZone: new THREE.MeshStandardMaterial({ map: textures.bridgeSigns.signZone, roughness: 0.7 }),
    signMeadowLane: new THREE.MeshStandardMaterial({ map: textures.bridgeSigns.signMeadowLane, roughness: 0.7 }),
    signDepot: new THREE.MeshStandardMaterial({ map: textures.bridgeSigns.signDepot, roughness: 0.7 }),
    signFireEngine: new THREE.MeshStandardMaterial({ map: textures.bridgeSigns.signFireEngine, roughness: 0.5 }),
    signDepotRight: new THREE.MeshStandardMaterial({ map: textures.bridgeSigns.signDepotRight, roughness: 0.7 }),
    // the petrol station across the street: the orange stripe round its canopy, the sign over its car wash
    stationOrange: new THREE.MeshStandardMaterial({ color: 0xef7d1a, roughness: 0.7 }),
    signCarWash: new THREE.MeshStandardMaterial({ map: textures.carWashSign, roughness: 0.7 }),
    signStation: new THREE.MeshStandardMaterial({ map: textures.stationSign, roughness: 0.7 }),
    // round it: the mill's sign, the neighbours' plastered house with its staircase tower, the copper beech
    signMill: new THREE.MeshStandardMaterial({ map: textures.millSign, roughness: 0.7 }),
    houseGrey: new THREE.MeshStandardMaterial({ color: 0xc3ccd2, roughness: 0.95 }),
    houseBlue: new THREE.MeshStandardMaterial({ color: 0x74869c, roughness: 0.9 }),
    // the houses beside the bank and the fire station: pale plaster, roofs of red tiles
    wallCream: new THREE.MeshStandardMaterial({ color: 0xf3e2cf, roughness: 0.95 }),
    roofTiles: new THREE.MeshStandardMaterial({ color: 0x8f4433, roughness: 0.9 }),
    leavesCopper: new THREE.MeshStandardMaterial({ color: 0x4b2a33, roughness: 0.9 }),
    // the brewery's print on the beer trailer behind the tent, the red one on the smaller trailer beside it
    printBeerSide: new THREE.MeshStandardMaterial({ map: textures.trailerPrints.beerSide, roughness: 0.5 }),
    printBeerRear: new THREE.MeshStandardMaterial({ map: textures.trailerPrints.beerRear, roughness: 0.5 }),
    printSmallTrailer: new THREE.MeshStandardMaterial({ map: textures.trailerPrints.small, roughness: 0.5 }),
    printCoolTrailer: new THREE.MeshStandardMaterial({ map: textures.trailerPrints.cool, roughness: 0.5 }),
    // the butcher's logo on the bonnet of the van behind the construction fence
    printVan: new THREE.MeshStandardMaterial({ map: textures.trailerPrints.van, roughness: 0.5 }),
    // the fair on the car park: the carousel's purple banners, what is printed on the rides and booths
    fairPurple: new THREE.MeshStandardMaterial({ color: 0x3a2a66, roughness: 0.8 }),
    printGalaxy: new THREE.MeshStandardMaterial({ map: textures.fairPrints.galaxy, roughness: 0.6 }),
    printGalaxyBooth: new THREE.MeshStandardMaterial({ map: textures.fairPrints.galaxyBooth, roughness: 0.6 }),
    printSaloonSign: new THREE.MeshStandardMaterial({ map: textures.fairPrints.saloonSign, roughness: 0.6 }),
    printSaloonInside: new THREE.MeshStandardMaterial({ map: textures.fairPrints.saloonInside, roughness: 0.6 }),
    printDice: new THREE.MeshStandardMaterial({ map: textures.fairPrints.dice, roughness: 0.9 }),
    // the soft toys' furs, the mottled carpet on the counter and the colored bulbs in the shooting booth
    plushPink: new THREE.MeshStandardMaterial({ color: 0xe86aa0, roughness: 0.95 }),
    plushLime: new THREE.MeshStandardMaterial({ color: 0x9ed33a, roughness: 0.95 }),
    carpetMottled: new THREE.MeshStandardMaterial({ color: 0xa08a84, roughness: 1 }),
    bulbRed: new THREE.MeshStandardMaterial({ color: 0xd8281e, emissive: 0xc01810, emissiveIntensity: 0.7 }),
    bulbYellow: new THREE.MeshStandardMaterial({ color: 0xffc81e, emissive: 0xe09a00, emissiveIntensity: 0.7 }),
    printSnack: new THREE.MeshStandardMaterial({ map: textures.fairPrints.snack, roughness: 0.6 }),
    printSnackHeader: new THREE.MeshStandardMaterial({ map: textures.fairPrints.snackHeader, roughness: 0.6 }),
    snackSigns: new THREE.MeshStandardMaterial({ map: textures.fairPrints.snackSigns, alphaTest: 0.5, roughness: 0.8 }),
    printPopcorn: new THREE.MeshStandardMaterial({ map: textures.fairPrints.popcorn, roughness: 0.7 }),
    // the fences round the festival: the banners on them, the wire of the construction fences and the ball fence
    printBankFlag: new THREE.MeshStandardMaterial({ map: textures.bankFlag, roughness: 0.8 }),
    // (clear round the nozzles' shields)
    printPump: new THREE.MeshStandardMaterial({ map: textures.pumpPrints, alphaTest: 0.5, roughness: 0.5 }),
    pumpHousing: new THREE.MeshStandardMaterial({ color: 0xa5a292, roughness: 0.55, metalness: 0.1 }),
    printFences: new THREE.MeshStandardMaterial({ map: textures.fencePrints.banners, roughness: 0.75 }),
    fenceMesh: new THREE.MeshStandardMaterial({
      color: 0xb4babd,
      alphaMap: textures.fencePrints.wire,
      transparent: true,
      depthWrite: false,
      roughness: 0.6,
    }),
    ballMesh: new THREE.MeshStandardMaterial({
      color: 0x1f5a41,
      alphaMap: textures.fencePrints.ballWire,
      transparent: true,
      depthWrite: false,
      roughness: 0.7,
    }),
    containerBlue: new THREE.MeshStandardMaterial({ color: 0x2b3a5c, roughness: 0.55 }),
    // the car wash's front of white tiles, the reddish floor of its bay
    washTilesPier: new THREE.MeshStandardMaterial({ map: textures.washTilesPier, roughness: 0.35 }),
    washTilesLintel: new THREE.MeshStandardMaterial({ map: textures.washTilesLintel, roughness: 0.35 }),
    washFloor: new THREE.MeshStandardMaterial({ color: 0x8a4f3f, roughness: 0.8 }),
    // the wobble bridge's weathered brown wood
    playWood: new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.9 }),
    // the big plant pot at the car park's end
    terracotta: new THREE.MeshStandardMaterial({ color: 0xc98a6b, roughness: 0.9 }),
    // the bridge's railing: blue lacquered steel
    railingBlue: new THREE.MeshStandardMaterial({ color: 0x3f6594, metalness: 0.2, roughness: 0.6 }),
    signFuelPrices: new THREE.MeshStandardMaterial({ map: textures.fuelPrices, roughness: 0.6 }),
    shirtRed: new THREE.MeshStandardMaterial({ color: 0xb5473a, roughness: 0.85 }),
    shirtGreen: new THREE.MeshStandardMaterial({ color: 0x5c8a45, roughness: 0.85 }),
    lederhose: new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 0.8 }),
    hairBlond: new THREE.MeshStandardMaterial({ color: 0xc9a35a, roughness: 0.9 }),
    // Alica's: auburn hair and brows, freckles, blue-grey eyes, grey jeans, a black leather apron
    hairAuburn: new THREE.MeshStandardMaterial({ color: 0x8f4a2a, roughness: 0.85 }),
    browAuburn: new THREE.MeshStandardMaterial({ color: 0x5a2c1a, roughness: 0.9 }),
    freckles: new THREE.MeshStandardMaterial({ color: 0xb27a55, roughness: 0.8 }),
    eyesBlue: new THREE.MeshStandardMaterial({ color: 0x2e3f4f, roughness: 0.3 }),
    denimGrey: new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.9 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4 }),
    // Jenny's light brown hair and dark grey trainers, Ute's brown hair and blue sunglasses, their brows
    hairLightBrown: new THREE.MeshStandardMaterial({ color: 0xa0703e, roughness: 0.85 }),
    hairBrown: new THREE.MeshStandardMaterial({ color: 0x6e5a44, roughness: 0.85 }),
    browBrown: new THREE.MeshStandardMaterial({ color: 0x5e4028, roughness: 0.9 }),
    sneakerGrey: new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.7 }),
    lensBlue: new THREE.MeshStandardMaterial({ color: 0x2a7fd4, metalness: 0.3, roughness: 0.1 }),
    // the band's players' dark blond and dark brown hair
    hairDarkBlond: new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.85 }),
    hairDarkBrown: new THREE.MeshStandardMaterial({ color: 0x3e2a1c, roughness: 0.85 }),
    // and copper, ash blond, grey-brown and white hair
    hairCopper: new THREE.MeshStandardMaterial({ color: 0xb5703a, roughness: 0.85 }),
    hairAshBlond: new THREE.MeshStandardMaterial({ color: 0xa8987a, roughness: 0.85 }),
    hairGreyBrown: new THREE.MeshStandardMaterial({ color: 0x6a6258, roughness: 0.9 }),
    hairWhite: new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.9 }),
    hairGrey: new THREE.MeshStandardMaterial({ color: 0x8c8c8c, roughness: 0.9 }),
    // the guests' shirts and trousers in more colors, and darker skin
    shirtPink: new THREE.MeshStandardMaterial({ color: 0xc9708e, roughness: 0.85 }),
    shirtYellow: new THREE.MeshStandardMaterial({ color: 0xd8b545, roughness: 0.85 }),
    shirtTeal: new THREE.MeshStandardMaterial({ color: 0x2f7f86, roughness: 0.85 }),
    jeansBlue: new THREE.MeshStandardMaterial({ color: 0x3d5a80, roughness: 0.9 }),
    trousersBeige: new THREE.MeshStandardMaterial({ color: 0xb8a582, roughness: 0.85 }),
    skinTan: new THREE.MeshStandardMaterial({ color: 0xc28f66, roughness: 0.7 }),
    skinBrown: new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.7 }),
    // the drinks in the glasses: cola, spezi (cola with orange lemonade), cloudy apple spritzer
    cola: new THREE.MeshStandardMaterial({ color: 0x2b130a, roughness: 0.15 }),
    spezi: new THREE.MeshStandardMaterial({ color: 0x6e3413, roughness: 0.15 }),
    appleSpritzer: new THREE.MeshStandardMaterial({ color: 0xd9b25c, roughness: 0.3 }),
    tentCanvas: new THREE.MeshStandardMaterial({ color: 0xf7f5ee, roughness: 0.95, side: THREE.DoubleSide }),
    // the dark green stripes on the outside of the walls' tarps, and how faintly they show through inside
    tentStripe: new THREE.MeshStandardMaterial({ color: 0x2c5a3a, roughness: 0.95 }),
    tentStripeFaint: new THREE.MeshStandardMaterial({ color: 0xe3e8dc, roughness: 0.95 }),
    floorBoards: new THREE.MeshStandardMaterial({ map: textures.floorBoards, roughness: 0.9 }),
    gravel: new THREE.MeshStandardMaterial({ map: textures.gravel, roughness: 1 }),
    roughConcrete: new THREE.MeshStandardMaterial({ map: textures.roughConcrete, roughness: 1 }),
    beer: new THREE.MeshStandardMaterial({ color: 0xe7a321, roughness: 0.15, metalness: 0.1 }),
    // the beer mugs' thick glass: clear, faintly greenish, the beer showing through it
    mugGlass: new THREE.MeshStandardMaterial({
      color: 0xeef6ee,
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
    foam: new THREE.MeshStandardMaterial({ color: 0xfffdf4, roughness: 0.9 }),
    bulb: new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: 0xffd27a, emissiveIntensity: 1.6 }),
    pennantYellow: new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.6 }),
    // the stage elements' boards: dark brown, a little worn
    stageBoard: new THREE.MeshStandardMaterial({ color: 0x3f2f2a, roughness: 0.7 }),
    // the black cloth round the stage: dull, no shine
    stageSkirt: new THREE.MeshStandardMaterial({ color: 0x131314, roughness: 1 }),
    // the dishwashers' control strip: dark blue lacquer
    washerNavy: new THREE.MeshStandardMaterial({ color: 0x1d2b4a, roughness: 0.4 }),
    // the bar counter's posts: dark wine red lacquer
    wineRed: new THREE.MeshStandardMaterial({ color: 0x5a1420, roughness: 0.45 }),
    // the glass crates' grey plastic, and their sides' lattice (its holes clear)
    crateGrey: new THREE.MeshStandardMaterial({ color: 0x8e9297, roughness: 0.7 }),
    crateLattice: new THREE.MeshStandardMaterial({
      map: textures.crateLattice,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.7,
    }),
  };
}

/**
 * Adds the soft sky light, a shadow-casting key light, a fill light from behind and a weak light from below.
 *
 * @param scene - the scene to light
 * @returns the key light, whose shadow reaches further in the festival tent
 */
function addLights(scene: THREE.Scene): THREE.DirectionalLight {
  scene.add(new THREE.HemisphereLight(LIGHT.sky, LIGHT.ground, LIGHT.ambient));

  const key = new THREE.DirectionalLight(LIGHT.sky, LIGHT.key);
  key.position.set(LIGHT.keyPosition.x, LIGHT.keyPosition.y, LIGHT.keyPosition.z);
  key.castShadow = true;
  key.shadow.mapSize.set(LIGHT.shadowMapSize, LIGHT.shadowMapSize);
  setShadowExtent(key, LIGHT.shadowExtent);
  key.shadow.camera.far = LIGHT.shadowFar;
  key.shadow.bias = LIGHT.shadowBias;
  scene.add(key);

  const fill = new THREE.DirectionalLight(LIGHT.sky, LIGHT.fill);
  fill.position.set(LIGHT.fillPosition.x, LIGHT.fillPosition.y, LIGHT.fillPosition.z);
  scene.add(fill);

  // Weak light from below, so the underside (drawer bottom, gliders) stays readable
  const under = new THREE.DirectionalLight(LIGHT.sky, LIGHT.under);
  under.position.set(LIGHT.underPosition.x, LIGHT.underPosition.y, LIGHT.underPosition.z);
  scene.add(under);
  return key;
}

/**
 * Sets how far the key light's shadow reaches round the box.
 *
 * @param key - the key light
 * @param extent - half the width of the area its shadow covers
 */
function setShadowExtent(key: THREE.DirectionalLight, extent: number): void {
  key.shadow.camera.left = -extent;
  key.shadow.camera.right = extent;
  key.shadow.camera.top = extent;
  key.shadow.camera.bottom = -extent;
  key.shadow.camera.updateProjectionMatrix();
}

/**
 * The attributes merged geometries keep: all of them have position, normal and
 * uv; the varnished boards also their tint as colors (all parts of one look
 * have it or none).
 */
const MERGED_ATTRIBUTES = new Set(["position", "normal", "uv", "color"]);

/**
 * A part's geometry moved and turned to where the part is, ready to be merged
 * with others (with an index, so corners its faces share are there only
 * once, and only {@link MERGED_ATTRIBUTES}).
 *
 * @param part - the part
 * @returns its geometry, in place
 */
function placedGeometry(part: BoxPart): THREE.BufferGeometry {
  const built = createGeometry(part);
  // one without normals gets flat faces: each face its own corners
  const flat = !built.getAttribute("normal") && built.index !== null;
  const geometry = flat ? built.toNonIndexed() : built;
  if (geometry !== built) built.dispose();
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  if (!geometry.index) geometry.setIndex(Array.from({ length: geometry.getAttribute("position").count }, (_, i) => i));
  if (!geometry.getAttribute("uv")) {
    const count = geometry.getAttribute("position").count;
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
  }
  for (const name of Object.keys(geometry.attributes)) {
    if (!MERGED_ATTRIBUTES.has(name)) geometry.deleteAttribute(name);
  }
  const tilt = part.kind === undefined || part.kind === "cuboid" || part.kind === "roundedPlate" ? (part.tilt ?? 0) : 0;
  geometry.applyMatrix4(
    new THREE.Matrix4().makeRotationX(tilt).setPosition(part.position.x, part.position.y, part.position.z),
  );
  return geometry;
}

/**
 * Parts merged into one geometry per look (and per whether they cast shadows),
 * so they take only a few draw calls.
 *
 * @param parts - the parts
 * @param castsShadow - names of the parts that cast shadows
 * @param turned - more parts, each group in a frame of its own, set where that lies
 * @returns a geometry for each look
 */
function mergeByLook(
  parts: readonly BoxPart[],
  castsShadow: ReadonlySet<string>,
  turned: FestivalKit["FESTIVAL_TURNED"] = [],
): { material: BoxMaterial; castShadow: boolean; geometry: THREE.BufferGeometry }[] {
  const batches = new Map<string, { material: BoxMaterial; castShadow: boolean; pieces: THREE.BufferGeometry[] }>();
  const add = (part: BoxPart, frame?: THREE.Matrix4): void => {
    const castShadow = castsShadow.has(part.name);
    const key = `${part.material}:${castShadow}`;
    const batch = batches.get(key) ?? { material: part.material, castShadow, pieces: [] };
    batches.set(key, batch);
    const piece = placedGeometry(part);
    if (frame) piece.applyMatrix4(frame);
    batch.pieces.push(piece);
  };
  for (const part of parts) add(part);
  for (const { parts: own, at } of turned) {
    const frame = new THREE.Matrix4().makeRotationY(at.turn ?? 0).setPosition(at.x, at.y, at.z);
    for (const part of own) add(part, frame);
  }
  return [...batches.values()].map(({ material, castShadow, pieces }) => {
    const geometry = mergeGeometries(pieces);
    for (const piece of pieces) piece.dispose();
    if (!geometry) throw new Error(`festival parts in ${material} do not fit together`);
    return { material, castShadow, geometry };
  });
}

/**
 * How far (cm) the simple shapes drawn until a person's file is there may be off their true round: they are
 * seen from far away or only for a moment, so they get fewer faces.
 */
const STAND_IN_OFF = 0.3;

/**
 * Parts drawn coarser: what stands in for a person until its file is there.
 *
 * @param parts - the parts
 * @returns them, each allowed further off its true round
 */
function standIn(parts: readonly BoxPart[]): BoxPart[] {
  return parts.map((part) => ({ ...part, off: STAND_IN_OFF }));
}

/** A device used with the fingers first (a phone, a tablet). */
const TOUCH_FIRST = "(pointer: coarse)";

/**
 * How fast the keys move the view's middle (centimeters a second), and faster
 * with Shift: through the tent, and - much slower - round the box alone. From
 * farther away than `near` (cm) they move it faster by as much.
 */
const PAN_KEY_SPEED = { near: 2000, tent: { normal: 800, fast: 1800 }, box: { normal: 40, fast: 100 } };

/** The camera's near plane while walking through the tent: close, so nothing near the eyes is cut open. */
const WALK_NEAR = 4;

/** Where the camera looks and how far it may go: at the box alone, or in the festival tent. */
interface Framing {
  /** The point it turns about at the start. */
  target: THREE.Vector3;
  /** Radius of the sphere that has to fit into the view. */
  radius: number;
  /** From where it looks at the start (towards the target). */
  direction: THREE.Vector3;
  /** How far the point turned about may be moved: a little past the framed parts. */
  panMin: THREE.Vector3;
  /** See {@link Framing.panMin}. */
  panMax: THREE.Vector3;
  /** Farthest the camera may be from the target. */
  reach: number;
  /** Where the camera may be, for one it would move to (with the festival tent: on its map). */
  hold: (p: Vec3) => Vec3;
  /** Where the camera starts instead, looking at what (in the festival tent: down the hall). */
  view?: { from: Vec3; at: Vec3 };
}

/**
 * Aims at the middle of the given parts (or of some of them), far enough away
 * to see all of them.
 *
 * @param parts - the parts to show
 * @param direction - from where to look at them
 * @param reach - farthest the camera may be from them
 * @param hold - where the camera may be, for one it would move to
 * @param pan - where the point turned about may be moved (otherwise a little past the parts)
 * @param pan.min - its smallest corner
 * @param pan.max - its largest corner
 * @param view - where the camera starts instead, looking at what (otherwise at the parts)
 * @param view.from - where the camera starts
 * @param view.at - what it looks at
 * @param about - the parts whose middle the view turns about (otherwise that of all the parts)
 * @param fit - the parts that have to fit into the view at the start, however it is turned (otherwise all the parts)
 * @returns the framing
 */
function createFraming(
  parts: readonly BoxPart[],
  direction: Vec3,
  reach: number,
  hold: (p: Vec3) => Vec3 = (p) => p,
  pan?: { min: Vec3; max: Vec3 },
  view?: { from: Vec3; at: Vec3 },
  about: readonly BoxPart[] = parts,
  fit: readonly BoxPart[] = parts,
): Framing {
  const bounds = modelBounds(parts);
  const min = new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.min.z);
  const max = new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.max.z);
  const size = new THREE.Vector3().subVectors(max, min);
  // The point turned about stays near the parts, so it cannot be lost by moving away
  const margin = size.clone().multiplyScalar(ORBIT.panMargin);
  const middle = modelBounds(about);
  const target = new THREE.Vector3(
    (middle.min.x + middle.max.x) / 2,
    (middle.min.y + middle.max.y) / 2,
    (middle.min.z + middle.max.z) / 2,
  );
  // (the farthest corner of the parts to fit from there: they stay in the view however it is turned)
  const fitted = modelBounds(fit);
  const farthest = new THREE.Vector3(
    Math.max(fitted.max.x - target.x, target.x - fitted.min.x),
    Math.max(fitted.max.y - target.y, target.y - fitted.min.y),
    Math.max(fitted.max.z - target.z, target.z - fitted.min.z),
  );
  return {
    target,
    radius: farthest.length(),
    direction: new THREE.Vector3(direction.x, direction.y, direction.z).normalize(),
    panMin: pan ? new THREE.Vector3(pan.min.x, pan.min.y, pan.min.z) : min.clone().sub(margin),
    panMax: pan ? new THREE.Vector3(pan.max.x, pan.max.y, pan.max.z) : max.clone().add(margin),
    reach,
    hold,
    view,
  };
}

/** The chain's links with the lid all the way open, where they are built. */
const OPEN_CHAIN = lidChainPoses(LID_OPEN_ANGLE);

/** A link of the lid's chain and the inverse of the place it was built at. */
interface ChainMesh {
  /** The link. */
  mesh: THREE.Mesh;
  /** Undoes the pose it was built in. */
  built: THREE.Matrix4;
}

/**
 * The matrix that puts a link (its short axis as x, long axis as y) into a pose.
 *
 * @param pose - centre and axes of the link
 * @returns the matrix
 */
function poseMatrix(pose: ChainLinkPose): THREE.Matrix4 {
  const across = new THREE.Vector3(pose.across.x, pose.across.y, pose.across.z);
  const along = new THREE.Vector3(pose.along.x, pose.along.y, pose.along.z);
  const normal = new THREE.Vector3().crossVectors(across, along);
  return new THREE.Matrix4().makeBasis(across, along, normal).setPosition(pose.center.x, pose.center.y, pose.center.z);
}

/**
 * Moves each link of the chain from where it was built into its pose.
 *
 * @param links - the links with their built place
 * @param poses - where they are now
 */
function moveChainLinks(links: ChainMesh[], poses: ChainLinkPose[]): void {
  links.forEach(({ mesh, built }, i) => {
    mesh.matrix.multiplyMatrices(poseMatrix(poses[i]), built);
    mesh.matrixWorldNeedsUpdate = true;
  });
}

/**
 * Look of a button that switches something on and off, highlighted while on.
 *
 * @param on - whether it is on
 * @returns its classes
 */
function toggleButtonClass(on: boolean): string {
  return `rounded-lg p-2 shadow-sm backdrop-blur transition disabled:cursor-not-allowed disabled:opacity-40 ${
    on
      ? "bg-brand-600 text-white hover:bg-brand-700"
      : "bg-white/80 text-slate-700 hover:bg-white dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-900"
  }`;
}

/** What a device's button shows and does. */
interface DeviceButtonProps {
  /** The device it opens or closes. */
  device: Openable;
  /** Its icon. */
  icon: LucideIcon;
  /** What a press does next (title and label). */
  action: string;
  /** Which devices are open. */
  open: Record<Openable, boolean>;
  /** Opens or closes a device. */
  onToggle: (device: Openable) => void;
  /** True while the device cannot be opened or closed (the printer while it is stowed, all under the dust cover). */
  disabled?: boolean;
}

/** What an info card says about a device. */
interface InfoText {
  /** The device's name. */
  name: string;
  /** What it is for, in a sentence. */
  text: string;
  /** A few facts in one line (may be empty). */
  facts: string;
}

/**
 * A small card that names a device and says what it is.
 *
 * @param props - the card's content
 * @param props.info - the device's name, what it is for and a few facts
 * @param props.action - what a click on the part under the pointer does, if anything
 * @returns the card
 */
function InfoCard({ info, action }: { info: InfoText; action?: string }): React.JSX.Element {
  return (
    <div className="w-56 rounded-xl bg-white/95 p-3 text-left shadow-lg ring-1 ring-slate-900/10 backdrop-blur dark:bg-slate-900/95 dark:ring-white/15">
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{info.name}</p>
      <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-300">{info.text}</p>
      {info.facts && (
        <p className="mt-1.5 text-[11px] font-medium leading-snug text-brand-700 dark:text-brand-300">{info.facts}</p>
      )}
      {action && (
        <p className="mt-1.5 border-t border-slate-200 pt-1.5 text-[11px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {action}
        </p>
      )}
    </div>
  );
}

/**
 * A button that opens or closes a device, highlighted while the device is open.
 *
 * @param props - the button's settings
 * @param props.device - the device it opens or closes
 * @param props.icon - its icon
 * @param props.action - what a press does next
 * @param props.open - which devices are open
 * @param props.onToggle - opens or closes a device
 * @param props.disabled - true while the device cannot be opened or closed
 * @returns the button
 */
function DeviceButton({
  device,
  icon: Icon,
  action,
  open,
  onToggle,
  disabled = false,
}: DeviceButtonProps): ReactElement {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onToggle(device)}
      title={action}
      aria-label={action}
      aria-pressed={open[device]}
      className={toggleButtonClass(open[device])}
    >
      <Icon size={18} />
    </button>
  );
}

/**
 * Renders the BonPrinter Box in 3D. Drag rotates it (also from below), the mouse
 * wheel or a pinch zooms; it turns slowly on its own until the first touch,
 * unless the visitor prefers reduced motion.
 */
export default function Device3D({ lang }: Device3DProps): ReactElement {
  const t = T[lang];
  const containerRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<() => void>(() => undefined);
  // Whether the box stands in the festival tent (on a table, a person working it)
  const [festival, setFestival] = useState(() => currentDemoRoute() !== "box");
  const showFestivalRef = useRef<(on: boolean) => void>(() => undefined);
  // Debug: the boards drawn with sharp edges and corners, to see whether they meet exactly
  const sharpRef = useRef<(on: boolean) => void>(() => undefined);
  const [sharp, setSharp] = useState(false);
  // Whether the visitor walks through the tent as a person (only in the tent)
  const [walk, setWalk] = useState(() => currentDemoRoute() === "walk");
  // on a phone or a tablet the view is turned and the walk steered by touch: the hints say how
  const [touch] = useState(() => typeof window !== "undefined" && window.matchMedia(TOUCH_FIRST).matches);
  const walkRef = useRef<(on: boolean) => void>(() => undefined);
  // Whether music plays in the tent (from YouTube, in a small player; only in the tent)
  const [music, setMusic] = useState(false);
  // Whether the visitor has agreed to load YouTube's player (asked with the first click; remembered in the browser
  // for some months, until they take it back), and whether they are being asked
  const [musicAllowed, setMusicAllowed] = useState(readMusicConsent);
  const [musicAsked, setMusicAsked] = useState(false);
  const musicHostRef = useRef<HTMLDivElement>(null);
  const musicRef = useRef<TentMusic | null>(null);
  // Which devices are open (both start closed; nothing is stored)
  const [open, setOpen] = useState(AT_START);
  const openRef = useRef(open);
  const moveToRef = useRef<(device: Openable, open: boolean) => void>(() => undefined);
  // Tooltip at the mouse over the printer's lever or the drawer's front
  const [hoverAt, setHoverAt] = useState<ToggleHover | null>(null);
  // Info card: the device the mouse rests on
  const [infoAt, setInfoAt] = useState<InfoHover | null>(null);
  /**
   * Opens a closed device, or closes an open one.
   *
   * @param device - the printer or the drawer
   */
  const toggle = (device: Openable): void => setOpen((state) => nextOpen(state, device));
  // Client-only component (loaded with ssr: false), so the check can run on first render
  const [unsupported] = useState(() => !supportsWebGL());
  // Whether the first picture is drawn: until then the loading screen covers the view
  const [drawn, setDrawn] = useState(false);
  // Whether the festival tent is being built and its people loaded: the loading screen covers the view
  const [festivalLoading, setFestivalLoading] = useState(false);
  // Whether the visitor reads the petrol station's current prices (then it is said where they come from)
  const [fuelRead, setFuelRead] = useState(false);
  // Whether the tent has been built (or is being built) in the scene: shown again at once, without loading
  const festivalBuiltRef = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || unsupported) return undefined;
    let firstDrawn = false;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (error) {
      // WebGL passed the check but the context still failed (e.g. GPU lost)
      console.error("3D view could not start:", error);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    // (drawn anew only when due, see the loop: they cost nearly as many draw calls as half the picture)
    renderer.shadowMap.autoUpdate = false;
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const keyLight = addLights(scene);

    const loadImage = (src: string): THREE.Texture => {
      const texture = new THREE.TextureLoader().load(src);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return texture;
    };
    // The monitor: the whole app window on the Windows desktop, taskbar with a live clock below
    const monitorScreen = createMonitorScreen(SCREEN_IMAGE, APP_ICON, MAXIMIZED_ASPECT);
    const screen = monitorScreen.texture;
    screen.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const cashSign = loadImage(CASH_SIGN_IMAGE);
    const rentalSign = loadImage(RENTAL_SIGN_IMAGE);
    const boxIdSign = loadImage(BOX_ID_IMAGE);
    const nfcMark = createNfcMarkTexture();
    const acsLogo = createAcsLogoTexture();
    const tseFront = createTseFrontTexture();
    const tseBack = createTseBackTexture();
    const tseSide = createTseSideTexture();
    const powerSymbol = createPowerSymbolTexture();
    const standbyMark = createPowerSymbolTexture(STANDBY_MARK_COLOR);
    const printerSymbols = {
      feed: createPrinterSymbolTexture("feed"),
      paper: createPrinterSymbolTexture("paper"),
      error: createPrinterSymbolTexture("error"),
      power: createPrinterSymbolTexture("power"),
      mark: createPrinterSymbolTexture("mark"),
    };
    const spruce = createGrainTexture(SPRUCE);
    const glazedSpruce = createGrainTexture(GLAZED_SPRUCE);
    const floorBoards = repeatingTexture(drawPlanks());
    const barSign = createLetteringTexture(BAR_SIGN);
    const fuelSign = createFuelSign();
    const carWashSign = createLetteringTexture(CAR_WASH_SIGN);
    const stationSign = createLetteringTexture(STATION_SIGN);
    const millSign = createLetteringTexture(MILL_SIGN);
    const busStopSign = createBusStopSignTexture();
    const parkingSign = createLetteringTexture(PARKING_SIGN);
    const [manholeCover, tableNet, cableBridge, streetDrain, guideStuds, guideRibs, standingFigure, walkingFigure] = [
      drawManholeCover(),
      drawTableNet(),
      drawCableBridge(),
      drawStreetDrain(),
      drawGuideStuds(),
      drawGuideRibs(),
      drawStandingFigure(),
      drawWalkingFigure(),
    ].map((canvas) => {
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      // (the plates for the blind repeat)
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      // (the covers are seen nearly edge on by who walks there)
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return texture;
    });
    const trailerPrints = createTrailerPrints();
    const fairPrints = createFairPrints();
    const fencePrints = createFencePrints();
    const bankFlag = createBankFlagPrint();
    const pumpPrints = createPumpPrints();
    const boardAd = createBoardAd();
    const solarPanel = createSolarPanel();
    const washTilesPier = createTilesTexture(CAR_WASH_TILES.pier);
    const washTilesLintel = createTilesTexture(CAR_WASH_TILES.lintel);
    const fireStationSign = createLetteringTexture(FIRE_STATION_SIGN);
    const fireAddressSign = createLetteringTexture(FIRE_ADDRESS_SIGN);
    const residenceSign = createResidenceSign();
    const repairSigns = createRepairSigns();
    const chargerSigns = createChargerSigns();
    const bridgeSigns = {
      signZone: createLetteringTexture(BRIDGE_SIGNS.signZone),
      signMeadowLane: createLetteringTexture(BRIDGE_SIGNS.signMeadowLane),
      signDepot: createLetteringTexture(BRIDGE_SIGNS.signDepot),
      signFireEngine: createLetteringTexture(BRIDGE_SIGNS.signFireEngine),
      signDepotRight: createLetteringTexture(BRIDGE_SIGNS.signDepotRight),
    };
    const crateLattice = createCrateLatticeTexture();
    const exitSign = createExitSignTexture();
    const fireSign = createFireSignTexture();
    const gravel = repeatingTexture(drawGravel());
    const roughConcrete = repeatingTexture(drawRoughConcrete());
    const safescanLabel = createLetteringTexture(SAFESCAN_LABEL);
    const bixolonLabel = createLetteringTexture(BIXOLON_LABEL);
    const kitchenLabel = createLetteringTexture(KITCHEN_LABEL);
    const epsonLabel = createLetteringTexture(EPSON_LABEL);
    const epsonLabelLight = createLetteringTexture(EPSON_LABEL_LIGHT);
    const routerWindow = createRouterWindowTexture();
    const fritzLogo = createLetteringTexture(FRITZ_LOGO);
    const exoneLogo = createLetteringTexture(EXONE_LOGO);
    const fritzLedNames = createFritzNamesTexture(FRITZBOX_NAMES.leds, FRITZ_NAMES.leds);
    const fritzKeyNames = createFritzNamesTexture(FRITZBOX_NAMES.keys, FRITZ_NAMES.keys);
    const fritzSocketNames = createFritzNamesTexture(FRITZBOX_NAMES.sockets, FRITZ_NAMES.sockets);
    const fritzLabel = createFritzLabelTexture();
    const routerLedsTop = createRouterLedsTexture(ROUTER_LEDS.top, true);
    const routerLedsBottom = createRouterLedsTexture(ROUTER_LEDS.bottom, false);
    const customerDisplay = createCustomerDisplayTexture();
    const felt = createFeltTexture();
    const braid = createBraidTexture(BRAID.look);
    braid.colorSpace = THREE.SRGBColorSpace;
    const braidRelief = createBraidTexture(BRAID.relief);
    const cloth = createClothTexture();
    const sumupScreen = createSumupScreenTexture();
    const sumupLogo = createSumupLogoTexture();
    const sign = (which: HangingSign): THREE.CanvasTexture => createLetteringTexture(woodenSign(HANGING_SIGNS[which]));
    const hangingSigns: Record<HangingSign, THREE.Texture> = {
      signChicken: sign("signChicken"),
      signFood: sign("signFood"),
      signRegister: sign("signRegister"),
      signDishes: sign("signDishes"),
      signDrinks: sign("signDrinks"),
      signBeer: sign("signBeer"),
      signGlasses: sign("signGlasses"),
      signToilets: sign("signToilets"),
    };
    const materials = createMaterials({
      felt,
      braid,
      braidRelief,
      cloth,
      sumupScreen,
      sumupLogo,
      hangingSigns,
      screen,
      nfcMark,
      acsLogo,
      tseFront,
      tseBack,
      tseSide,
      powerSymbol,
      standbyMark,
      printerSymbols,
      spruce,
      glazedSpruce,
      safescanLabel,
      bixolonLabel,
      kitchenLabel,
      epsonLabel,
      epsonLabelLight,
      routerWindow,
      fritzLogo,
      exoneLogo,
      fritzLedNames,
      fritzKeyNames,
      fritzSocketNames,
      fritzLabel,
      routerLedsTop,
      routerLedsBottom,
      customerDisplay,
      cashSign,
      rentalSign,
      boxIdSign,
      floorBoards,
      barSign,
      fuelPrices: fuelSign.texture,
      carWashSign,
      stationSign,
      millSign,
      busStopSign,
      parkingSign,
      manholeCover,
      streetDrain,
      guideStuds,
      guideRibs,
      standingFigure,
      walkingFigure,
      cableBridge,
      tableNet,
      trailerPrints,
      fairPrints,
      fencePrints,
      bankFlag,
      pumpPrints,
      boardAd,
      solarPanel,
      washTilesPier,
      washTilesLintel,
      fireStationSign,
      fireAddressSign,
      bridgeSigns,
      residenceSign,
      repairSigns,
      chargerSigns,
      crateLattice,
      exitSign,
      fireSign,
      gravel,
      roughConcrete,
    });
    const geometries: THREE.BufferGeometry[] = [];
    // Debug: the boards with rounded edges, each with its sharp-edged shape too
    const boardMeshes: { mesh: THREE.Mesh; rounded: THREE.BufferGeometry; sharp: THREE.BufferGeometry }[] = [];
    // Parts of the open and of the closed printer are both built; only one set is visible
    const printerMeshes: { mesh: THREE.Mesh; state: PrinterState }[] = [];
    // Lever and the drawer's front (and the opened cover and drawer) open or close their device when clicked
    const toggleMeshes: ToggleMesh[] = [];
    const meshes: THREE.Mesh[] = [];
    // The device each mesh belongs to, for the info cards
    const infoMeshes = new Map<THREE.Object3D, InfoDevice>();
    // The opened cover with its lever and controls, which swing about the hinge
    const swingMeshes: THREE.Mesh[] = [];
    // The drawer's inner front with the till tray, which slides out
    const slideMeshes: THREE.Mesh[] = [];
    // The card terminal, which is taken out of its cradle
    const terminalMeshes: THREE.Mesh[] = [];
    // The second one, in its printer station (drawn only with the debug tools)
    const printerTerminalMeshes: THREE.Mesh[] = [];
    // The station's printer, which folds back to let the terminal out
    const soloPrinterMeshes: THREE.Mesh[] = [];
    // The TSE stick, which is pulled out of the mini PC
    const tseMeshes: THREE.Mesh[] = [];
    // Its green light (with a material of its own), lit while the stick is plugged in and the till has power
    const tseLeds: THREE.MeshStandardMaterial[] = [];
    // The kitchen printer's own printer: its two sets of parts and its swinging cover
    const kitchenPrinterMeshes: { mesh: THREE.Mesh; state: PrinterState }[] = [];
    const kitchenSwingMeshes: THREE.Mesh[] = [];
    // The kitchen printer's loose lid, which is taken off
    const kitchenLidMeshes: THREE.Mesh[] = [];
    const kitchenCornerMeshes: THREE.Mesh[] = [];
    // The routers' antennas, each swinging about its joint
    const antennaMeshes: { mesh: THREE.Mesh; device: Openable; turn: number; inKitchen: boolean }[] = [];
    // The lid (and its hinge leaves), which swings open; parts shown only with the lid open
    const lidMeshes: THREE.Mesh[] = [];
    const lidOpenMeshes: THREE.Mesh[] = [];
    // The chain's links, each with where it was built (the lid all the way open)
    const chainMeshes: ChainMesh[] = [];
    // The power cable out beside the box, or stowed in it
    const cableMeshes: {
      mesh: THREE.Mesh;
      state: NonNullable<BoxPart["cable"]>;
      at: THREE.Vector3;
      isCable: boolean;
    }[] = [];
    // The customer display on the lid or inside the box
    const displayMeshes: { mesh: THREE.Mesh; state: NonNullable<BoxPart["display"]> }[] = [];
    // The printer with its holder, which can be stowed in the box; parts shown only hanging on the box or stowed
    const holderMeshes: THREE.Mesh[] = [];
    const holderStateMeshes: { mesh: THREE.Mesh; state: NonNullable<BoxPart["holder"]> }[] = [];
    // The kitchen printer's mains cable, stowed or out, and its plug
    const kitchenCableMeshes: { mesh: THREE.Mesh; state: NonNullable<BoxPart["kitchenCable"]> }[] = [];
    const kitchenPlugMeshes: THREE.Mesh[] = [];
    // The dust cover: folded, or pulled over the box
    const dustCoverMeshes: { mesh: THREE.Mesh; state: NonNullable<BoxPart["dustCover"]> }[] = [];
    // The two monitors' parts: the plain one with the mini PC, and the one with the PC built in
    const monitorKindMeshes: { mesh: THREE.Mesh; kind: NonNullable<BoxPart["monitorKind"]> }[] = [];

    // The devices only the debug tools lay out beside the box
    const debugMeshes: THREE.Mesh[] = [];

    // (the kitchen printer beside the box is drawn with it, as a group: in the tent it stands on the chicken's counter)
    const kitchenGroup = new THREE.Group();
    scene.add(kitchenGroup);
    const kitchenNames = new Set(KITCHEN_PRINTER_PARTS.map((part) => part.name));
    // (the debug tools also lay the mini PC out beside the kitchen printer, to be looked at from all sides, and
    // stand the Epson customer display beside the SumUp cradle and the router right of the lying mini PC)
    const debugParts = DEBUG_TOOLS
      ? [
          ...DEBUG_PC_PARTS,
          ...DEBUG_DISPLAY_PARTS,
          ...DEBUG_ROUTER_PARTS,
          ...DEBUG_FRITZBOX_PARTS,
          ...SOLO_PRINTER_PARTS,
          ...SMARTPHONE_PARTS,
          ...WRISTBAND_PARTS,
          ...PANEL_PC_PARTS,
        ]
      : [];
    const debugNames = new Set(debugParts.map((part) => part.name));
    for (const part of [...BOX_PARTS, ...DUST_COVER_PARTS, ...KITCHEN_PRINTER_PARTS, ...debugParts]) {
      const geometry = createGeometry(part);
      geometries.push(geometry);
      const shared = materials[part.material];
      // (the monitors are swapped by a click only with the debug tools: only they draw the other one)
      const toggles = part.toggles && (DEBUG_TOOLS || part.toggles.device !== "panelPc") ? part.toggles : undefined;
      // A clickable part gets a material of its own, so only it lights up under the pointer
      const toggleMaterial = toggles ? shared.clone() : null;
      let mesh: THREE.Mesh;
      if (toggleMaterial && toggles) {
        const clickable = new THREE.Mesh(geometry, toggleMaterial);
        toggleMeshes.push({
          mesh: clickable,
          device: toggles.device,
          whenOpen: toggles.whenOpen ?? false,
          needs: [toggles.needs ?? []].flat(),
          blockedBy: [toggles.blockedBy ?? []].flat(),
        });
        mesh = clickable;
      } else {
        mesh = new THREE.Mesh(geometry, shared);
      }
      const infoDevice = PART_INFO ? infoDeviceOf(part.name) : null;
      if (infoDevice) infoMeshes.set(mesh, infoDevice);
      mesh.position.set(part.position.x, part.position.y, part.position.z);
      if (part.kind === undefined || part.kind === "cuboid" || part.kind === "roundedPlate") {
        mesh.rotation.x = part.tilt ?? 0;
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const inKitchen = kitchenNames.has(part.name);
      if (part.printer) (inKitchen ? kitchenPrinterMeshes : printerMeshes).push({ mesh, state: part.printer });
      if (part.swingsWithCover) (inKitchen ? kitchenSwingMeshes : swingMeshes).push(mesh);
      if (part.slidesWithDrawer) slideMeshes.push(mesh);
      if (part.movesWithTerminal) terminalMeshes.push(mesh);
      if (part.movesWithPrinterTerminal) printerTerminalMeshes.push(mesh);
      if (part.foldsWithSoloPrinter) soloPrinterMeshes.push(mesh);
      if (part.movesWithTse) tseMeshes.push(mesh);
      if (part.material === "tseLed" && mesh.material instanceof THREE.MeshStandardMaterial)
        tseLeds.push(mesh.material);
      if (part.movesWithKitchenLid) kitchenLidMeshes.push(mesh);
      if (part.movesWithKitchenCorner) kitchenCornerMeshes.push(mesh);
      if (part.swingsWithAntenna) antennaMeshes.push({ mesh, ...part.swingsWithAntenna, inKitchen });
      if (part.swingsWithLid) lidMeshes.push(mesh);
      if (part.lid) lidOpenMeshes.push(mesh);
      if (part.cable) {
        cableMeshes.push({ mesh, state: part.cable, at: mesh.position.clone(), isCable: part.kind === "tube" });
      }
      if (part.display) displayMeshes.push({ mesh, state: part.display });
      if (part.movesWithHolder && !part.swingsWithCover) holderMeshes.push(mesh);
      if (part.holder) holderStateMeshes.push({ mesh, state: part.holder });
      if (part.dustCover) dustCoverMeshes.push({ mesh, state: part.dustCover });
      if (part.monitorKind) monitorKindMeshes.push({ mesh, kind: part.monitorKind });
      else if (debugNames.has(part.name)) debugMeshes.push(mesh);
      if (part.kitchenCable) kitchenCableMeshes.push({ mesh, state: part.kitchenCable });
      if (part.movesWithKitchenPlug) kitchenPlugMeshes.push(mesh);
      if (part.chainLink !== undefined) {
        mesh.matrixAutoUpdate = false;
        chainMeshes.push({ mesh, built: poseMatrix(OPEN_CHAIN[part.chainLink]).invert() });
      }
      if (DEBUG_TOOLS && "corner" in part && part.corner !== undefined) {
        const plain = createGeometry({ ...part, rounding: undefined, corner: undefined });
        geometries.push(plain);
        boardMeshes.push({ mesh, rounded: geometry, sharp: plain });
      }
      meshes.push(mesh);
      (inKitchen ? kitchenGroup : scene).add(mesh);
    }

    // The printer with its holder moves as one when it is stowed in the box (the cover with it)
    const holderGroup = new THREE.Group();
    scene.add(holderGroup);
    for (const mesh of holderMeshes) holderGroup.add(mesh);
    // The opened cover hangs on its hinge, so it can swing shut and open again
    const coverPivot = new THREE.Group();
    coverPivot.position.set(0, COVER_HINGE.y, COVER_HINGE.z);
    holderGroup.add(coverPivot);
    for (const mesh of swingMeshes) {
      mesh.position.y -= COVER_HINGE.y;
      mesh.position.z -= COVER_HINGE.z;
      coverPivot.add(mesh);
    }
    // The dust cover: folded it is carried as one; over the box it is scaled about its top's middle
    const foldedCoverGroup = new THREE.Group();
    const wrappedCoverGroup = new THREE.Group();
    scene.add(foldedCoverGroup, wrappedCoverGroup);
    for (const { mesh, state } of dustCoverMeshes) {
      if (state === "on") {
        mesh.position.x -= DUST_COVER_ANCHOR.x;
        mesh.position.y -= DUST_COVER_ANCHOR.y;
        mesh.position.z -= DUST_COVER_ANCHOR.z;
      }
      (state === "on" ? wrappedCoverGroup : foldedCoverGroup).add(mesh);
    }
    /** Shows the dust cover where the holder's and its own way have brought it. */
    const showDustCover = (): void => {
      const wrapped = motions.dustCover.open;
      const offset = foldedCoverOffset(motions.holder.open, wrapped);
      const { shown, position, scale } = wrappedCoverPose(wrapped);
      foldedCoverGroup.position.set(offset.x, offset.y, offset.z);
      wrappedCoverGroup.position.set(position.x, position.y, position.z);
      wrappedCoverGroup.scale.set(scale.x, scale.y, scale.z);
      for (const { mesh, state } of dustCoverMeshes) mesh.visible = (state === "on") === shown;
    };
    // The drawer's sliding part moves as one
    const drawerSlide = new THREE.Group();
    scene.add(drawerSlide);
    for (const mesh of slideMeshes) drawerSlide.add(mesh);
    // The kitchen printer's opened cover hangs on a hinge of its own
    const kitchenCoverPivot = new THREE.Group();
    kitchenCoverPivot.position.set(0, KITCHEN_COVER_HINGE.y, KITCHEN_COVER_HINGE.z);
    kitchenGroup.add(kitchenCoverPivot);
    for (const mesh of kitchenSwingMeshes) {
      mesh.position.y -= KITCHEN_COVER_HINGE.y;
      mesh.position.z -= KITCHEN_COVER_HINGE.z;
      kitchenCoverPivot.add(mesh);
    }
    // The kitchen printer's lid is lifted off and laid beside its box
    const kitchenLidGroup = new THREE.Group();
    kitchenGroup.add(kitchenLidGroup);
    for (const mesh of kitchenLidMeshes) kitchenLidGroup.add(mesh);
    // (its corner piece likewise, with the lid or alone)
    const kitchenCornerGroup = new THREE.Group();
    kitchenGroup.add(kitchenCornerGroup);
    for (const mesh of kitchenCornerMeshes) kitchenCornerGroup.add(mesh);
    // The kitchen printer's mains plug moves and tilts as one, about the middle of its face (where it lies when out)
    const kitchenPlugGroup = new THREE.Group();
    kitchenGroup.add(kitchenPlugGroup);
    const kitchenPlugOut = kitchenCableAt(1).plug.at;
    for (const mesh of kitchenPlugMeshes) {
      mesh.position.x -= kitchenPlugOut.x;
      mesh.position.y -= kitchenPlugOut.y;
      mesh.position.z -= kitchenPlugOut.z;
      kitchenPlugGroup.add(mesh);
    }
    // A router's antenna swings about its joint: a pivot there, the antenna (built from its joint) on it
    const antennaPivots = antennaMeshes.map(({ mesh, device, turn, inKitchen }) => {
      const pivot = new THREE.Group();
      pivot.position.copy(mesh.position);
      mesh.position.set(0, 0, 0);
      (inKitchen ? kitchenGroup : scene).add(pivot);
      pivot.add(mesh);
      return { pivot, device, turn };
    });
    const swingAntennas = (device: Openable): void => {
      const open = THREE.MathUtils.smoothstep(motions[device].open, 0, 1);
      for (const antenna of antennaPivots)
        if (antenna.device === device) antenna.pivot.rotation.z = antenna.turn * open;
    };
    // The card terminal moves as one, turned about its middle
    // The TSE stick moves and turns about its middle
    const tseGroup = new THREE.Group();
    scene.add(tseGroup);
    for (const mesh of tseMeshes) {
      mesh.position.x -= TSE_STICK_PIVOT.x;
      mesh.position.y -= TSE_STICK_PIVOT.y;
      mesh.position.z -= TSE_STICK_PIVOT.z;
      tseGroup.add(mesh);
    }

    const terminalGroup = new THREE.Group();
    terminalGroup.position.set(TERMINAL_MIDDLE.x, TERMINAL_MIDDLE.y, TERMINAL_MIDDLE.z);
    scene.add(terminalGroup);
    for (const mesh of terminalMeshes) {
      mesh.position.x -= TERMINAL_MIDDLE.x;
      mesh.position.y -= TERMINAL_MIDDLE.y;
      mesh.position.z -= TERMINAL_MIDDLE.z;
      terminalGroup.add(mesh);
    }

    const printerTerminalGroup = new THREE.Group();
    printerTerminalGroup.position.set(PRINTER_TERMINAL_MIDDLE.x, PRINTER_TERMINAL_MIDDLE.y, PRINTER_TERMINAL_MIDDLE.z);
    scene.add(printerTerminalGroup);
    for (const mesh of printerTerminalMeshes) {
      mesh.position.x -= PRINTER_TERMINAL_MIDDLE.x;
      mesh.position.y -= PRINTER_TERMINAL_MIDDLE.y;
      mesh.position.z -= PRINTER_TERMINAL_MIDDLE.z;
      printerTerminalGroup.add(mesh);
    }

    const soloPrinterGroup = new THREE.Group();
    soloPrinterGroup.position.set(SOLO_PRINTER_HINGE.x, SOLO_PRINTER_HINGE.y, SOLO_PRINTER_HINGE.z);
    scene.add(soloPrinterGroup);
    for (const mesh of soloPrinterMeshes) {
      mesh.position.x -= SOLO_PRINTER_HINGE.x;
      mesh.position.y -= SOLO_PRINTER_HINGE.y;
      mesh.position.z -= SOLO_PRINTER_HINGE.z;
      soloPrinterGroup.add(mesh);
    }

    // The lid hangs on its hinge at the back top edge
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, LID_HINGE.y, LID_HINGE.z);
    scene.add(lidPivot);
    for (const mesh of lidMeshes) {
      mesh.position.y -= LID_HINGE.y;
      mesh.position.z -= LID_HINGE.z;
      lidPivot.add(mesh);
    }

    /**
     * A cable drawn anew along given points, for while it moves.
     *
     * @param name - the cable's part, for its material and thickness
     * @returns its mesh, and how to show it along points (or hide it with null)
     */
    const movingTube = (name: string): { mesh: THREE.Mesh; show: (points: Vec3[] | null) => void } => {
      const part = [...BOX_PARTS, ...KITCHEN_PRINTER_PARTS].find((p) => p.name === name);
      if (part?.kind !== "tube") throw new Error(`${name} is not a tube`);
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), materials[part.material]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      const show = (points: Vec3[] | null): void => {
        mesh.visible = points !== null;
        if (!points) return;
        mesh.geometry.dispose();
        mesh.geometry = createShape({ ...part, points });
      };
      return { mesh, show };
    };
    // While the holder or the power cable moves, the cable sleeve or the power cable, built anew each frame
    const movingSleeve = movingTube("cable-sleeve");
    const movingCable = movingTube("power-cable");
    scene.add(movingSleeve.mesh, movingCable.mesh);
    // (the kitchen printer's mains cable likewise, in its box's group)
    const movingKitchenCable = movingTube("kitchen-mains-cable");
    kitchenGroup.add(movingKitchenCable.mesh);
    /**
     * Shows the cable sleeve where it is with the holder on its way.
     *
     * @param progress - how far the holder is on its way into the box
     */
    const showMovingSleeve = (progress: number): void => {
      movingSleeve.show(progress > 0 && progress < 1 ? sleevePathAt(progress) : null);
    };

    const startAt = (device: Openable): number => (openRef.current[device] ? 1 : 0);
    // The monitor and the customer display show a picture only while the power cable is plugged in (out)
    const screens = [materials.screen, materials.customerDisplay].filter(
      (m): m is THREE.MeshBasicMaterial => m instanceof THREE.MeshBasicMaterial,
    );
    /** Shows the customer display inside the box or on the lid. */
    const showDisplay = (): void => {
      const inside = displayStandsInside(motions.lid.open > 0, motions.holder.open === 1);
      for (const { mesh, state } of displayMeshes) mesh.visible = state === (inside ? "inside" : "lid");
    };
    // Whether the festival tent is shown, and there the register's cable to the power strip
    let festivalOn = false;
    // whether the visitor wants it shown (until it is built the box stays as it is, under the loading screen)
    let festivalWanted = false;
    // whether the tent is being built the first time it is shown
    let festivalBuilding = false;
    let festivalPower: THREE.Group | null = null;
    // the chicken grill's spits, each turning about its axis
    const spits: THREE.Group[] = [];
    // the waiters and the cooks walking their rounds: each moved, turned, its legs swung, its arms in their
    // pose and what it carries shown
    const walkers: {
      route: Round;
      body: THREE.Group;
      legs: THREE.Group[];
      arms: Map<string, THREE.Group>;
      carry: Map<string, THREE.Group>;
      // what it holds in a pose (shown with it, also once drawn by a figure)
      tools: Map<string, THREE.Group>;
      // drawn by a figure from a file instead, once that is loaded
      figure?: FigureRig;
    }[] = [];
    // the people's files, each loaded once (when the tent is first shown); the view may be gone by then
    const personFiles = new Map<PersonFile, Promise<GLTF>>();
    // the clips most of them share, each set's file loaded once too
    const clipFiles = new Map<ClipSet, Promise<GLTF>>();
    // and the instruments' files, likewise
    const instrumentFiles = new Map<InstrumentFile, Promise<GLTF>>();
    // the scene's materials drawn from both sides, for a file's open single-sheet surfaces (a horn's bell)
    const bothSides = new Map<BoxMaterial, THREE.Material>();
    /**
     * The scene's material that dresses a file's part, drawn from both sides where the file's was.
     *
     * @param name - the scene's material
     * @param side - which sides the file's part is drawn from
     * @returns the material
     */
    const dress = (name: BoxMaterial, side: THREE.Side): THREE.Material => {
      if (side !== THREE.DoubleSide) return materials[name];
      const known = bothSides.get(name);
      if (known) return known;
      const made = materials[name].clone();
      made.side = THREE.DoubleSide;
      bothSides.set(name, made);
      return made;
    };
    let unmounted = false;
    // what the figures made for themselves (a badge's texture and material) and the cars' materials, given back
    // with the view
    const figureOwned: { dispose(): void }[] = [];
    /**
     * Takes a loaded file over: its geometries disposed with the view's (at once if that is gone), its own
     * materials now (the scene's replace them).
     *
     * @param gltf - the loaded file
     * @returns it
     */
    const owned = (gltf: GLTF): GLTF => {
      gltf.scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        for (const material of [o.material].flat() as THREE.Material[]) material.dispose();
        if (unmounted) o.geometry.dispose();
        else geometries.push(o.geometry);
      });
      return gltf;
    };
    // the sausage the grill's cook turns and the basket the fryer's cook shakes; the carousel outside
    let turnedSausage: THREE.Group | null = null;
    let carousel: THREE.Group | null = null;
    // the cars driving along the street, each drawn round the origin and moved to where it is
    const traffic: { car: DrivingCar; drawn: THREE.Group; axles: RollingCar["axles"] }[] = [];
    let shakenBasket: THREE.Group | null = null;
    let flow: Traffic | null = null;
    // seconds the people have been at it (only while the tent is shown)
    let festivalSeconds = 0;
    /** Places the kitchen printer's lid and its corner piece, which goes with it or onto the printer. */
    const showKitchenLid = (): void => {
      const offset = kitchenLidPose(motions.kitchenLid.open);
      kitchenLidGroup.position.set(offset.x, offset.y, offset.z);
      const corner = kitchenCornerPose(motions.kitchenLid.open, motions.kitchenCorner.open);
      kitchenCornerGroup.position.set(corner.x, corner.y, corner.z);
    };
    const motions: Record<Openable, Motion> = {
      printer: {
        open: startAt("printer"),
        target: startAt("printer"),
        durationMs: COVER_SWING_MS,
        // Fully shut, the seamless closed housing is shown; while the cover moves or is open,
        // the housing without the cover and the swinging cover
        show: () => {
          const shut = motions.printer.open === 0;
          const shown: PrinterState = shut ? "closed" : "open";
          for (const { mesh, state } of printerMeshes) mesh.visible = state === shown;
          coverPivot.rotation.x = -COVER_OPEN_ANGLE * (1 - THREE.MathUtils.smoothstep(motions.printer.open, 0, 1));
        },
      },
      drawer: {
        open: startAt("drawer"),
        target: startAt("drawer"),
        durationMs: DRAWER_SLIDE_MS,
        show: () => {
          drawerSlide.position.z = DRAWER_TRAVEL * THREE.MathUtils.smoothstep(motions.drawer.open, 0, 1);
        },
      },
      lid: {
        open: startAt("lid"),
        target: startAt("lid"),
        durationMs: LID_SWING_MS,
        // Once the lid starts to open, the customer display stands inside instead of on the lid
        // (with the printer stowed it stays there); the chain follows the lid, hanging slack until it is pulled taut
        show: () => {
          const shut = motions.lid.open === 0;
          for (const mesh of lidOpenMeshes) mesh.visible = !shut;
          showDisplay();
          const angle = LID_OPEN_ANGLE * THREE.MathUtils.smoothstep(motions.lid.open, 0, 1);
          lidPivot.rotation.x = -angle;
          if (!shut) moveChainLinks(chainMeshes, lidChainPoses(angle));
        },
      },
      cable: {
        open: startAt("cable"),
        target: startAt("cable"),
        durationMs: CABLE_MOVE_MS,
        // Pulled forward, lifted over the wall, laid down in the box (and back out); on its way
        // the cable is built anew each frame and the plug moved along with its end
        show: () => {
          const progress = motions.cable.open;
          const moving = progress > 0 && progress < 1;
          const way = moving ? powerCableAt(progress) : null;
          movingCable.show(way?.points ?? null);
          const plug = way?.plug ?? { x: 0, y: 0, z: 0 };
          if (festivalPower) festivalPower.visible = festivalOn && progress === 0;
          for (const { mesh, state, at, isCable } of cableMeshes) {
            // on its way, the plug that lies out is carried along
            const carried = moving && state === "out" && !isCable;
            // in the festival tent the cable that lies out runs to the power strip under the table instead
            const shown = moving ? carried : state === (progress === 0 ? "out" : "stowed");
            mesh.visible = shown && !(festivalOn && state === "out" && !moving);
            if (carried) mesh.position.set(at.x + plug.x, at.y + plug.y, at.z + plug.z);
            else mesh.position.set(at.x, at.y, at.z);
          }
          // the screens show a picture, and the LEDs (printer's power, NFC reader's, the mini PC's
          // standby symbol) light up, only while it is plugged in
          const powered = progress === 0;
          for (const material of screens) material.color.setHex(powered ? SCREEN.on : SCREEN.off);
          for (const [material, color, glow] of [
            [materials.led, LED.on, LED.bright],
            [materials.ledGreen, LED.green, LED.glow],
            [materials.ledOrange, LED.orange, LED.bright],
          ] as const) {
            if (material instanceof THREE.MeshStandardMaterial) {
              material.color.setHex(powered ? color : LED.off);
              material.emissiveIntensity = powered ? glow : 0;
            }
          }
          if (materials.powerSymbol instanceof THREE.MeshBasicMaterial) {
            materials.powerSymbol.color.setHex(powered ? SCREEN.on : LED.off);
          }
        },
      },
      holder: {
        open: startAt("holder"),
        target: startAt("holder"),
        durationMs: HOLDER_MOVE_MS,
        // Lifted, moved over the room on the right, turned there and lowered into it (and back out);
        // the cable sleeve moves along with it
        show: () => {
          const progress = motions.holder.open;
          const { turn, offset } = holderPose(progress);
          holderGroup.rotation.y = turn;
          holderGroup.position.set(offset.x, offset.y, offset.z);
          for (const { mesh, state } of holderStateMeshes) {
            mesh.visible = (state === "mounted" && progress === 0) || (state === "stowed" && progress === 1);
          }
          showMovingSleeve(progress);
          showDisplay();
          showDustCover();
        },
      },
      // Folded behind the box, lifted onto the lid, spread out and pulled down over the box (and back)
      dustCover: {
        open: startAt("dustCover"),
        target: startAt("dustCover"),
        durationMs: DUST_COVER_MOVE_MS,
        show: showDustCover,
      },
      terminal: {
        open: startAt("terminal"),
        target: startAt("terminal"),
        durationMs: TERMINAL_MOVE_MS,
        // Pushed up out of its cradle, lifted off and laid flat before it (and back in)
        show: () => {
          const { tilt, middle } = terminalPose(motions.terminal.open);
          terminalGroup.rotation.x = tilt;
          terminalGroup.position.set(middle.x, middle.y, middle.z);
        },
      },
      printerTerminal: {
        open: startAt("printerTerminal"),
        target: startAt("printerTerminal"),
        durationMs: TERMINAL_MOVE_MS,
        // The station's printer folded back, the terminal pushed up out, lifted off and laid flat beside it (and back)
        show: () => {
          const { tilt, middle } = printerTerminalPose(motions.printerTerminal.open);
          printerTerminalGroup.rotation.x = tilt;
          printerTerminalGroup.position.set(middle.x, middle.y, middle.z);
          soloPrinterGroup.rotation.x = soloPrinterFold(motions.printerTerminal.open);
        },
      },
      // The plain monitor with the mini PC, or the monitor with the PC built in: the other one's parts are put
      // on a layer the camera does not draw (so whatever else shows or hides them stays as it is); in the
      // festival tent always the plain one, as on the published site
      panelPc: {
        open: startAt("panelPc"),
        target: startAt("panelPc"),
        durationMs: MONITOR_SWAP_MS,
        show: () => {
          const shown = motions.panelPc.open === 1 && !festivalOn ? "panelPc" : "plain";
          for (const { mesh, kind } of monitorKindMeshes) {
            mesh.layers.set(kind === shown ? PART_LAYERS.shown : PART_LAYERS.hidden);
          }
        },
      },
      // Pulled up out of the mini PC's socket, turned flat and laid on the shelf beside the PC (and back)
      tse: {
        open: startAt("tse"),
        target: startAt("tse"),
        durationMs: TERMINAL_MOVE_MS,
        show: () => {
          const { at, turn } = tseStickPose(motions.tse.open);
          tseGroup.position.set(at.x, at.y, at.z);
          tseGroup.rotation.z = turn;
        },
      },
      kitchenPrinter: {
        open: startAt("kitchenPrinter"),
        target: startAt("kitchenPrinter"),
        durationMs: COVER_SWING_MS,
        // As the cash box's printer: shut, the seamless housing; otherwise the housing and the swinging cover
        show: () => {
          const shown: PrinterState = motions.kitchenPrinter.open === 0 ? "closed" : "open";
          for (const { mesh, state } of kitchenPrinterMeshes) mesh.visible = state === shown;
          kitchenCoverPivot.rotation.x =
            -COVER_OPEN_ANGLE * (1 - THREE.MathUtils.smoothstep(motions.kitchenPrinter.open, 0, 1));
        },
      },
      kitchenLid: {
        open: startAt("kitchenLid"),
        target: startAt("kitchenLid"),
        durationMs: TERMINAL_MOVE_MS,
        // Lifted straight up, moved to the right and laid on the floor beside the box (and back on)
        show: () => showKitchenLid(),
      },
      kitchenCorner: {
        open: startAt("kitchenCorner"),
        target: startAt("kitchenCorner"),
        durationMs: TERMINAL_MOVE_MS,
        // Whether the lid's corner piece goes on with the lid (0) or is laid on the printer under it (1)
        show: () => showKitchenLid(),
      },
      // Coiled on the router, or pulled out through the lid's corner opening and laid behind the box; on its way
      // it is built anew each frame, the plug moved and tilted along with its end
      kitchenCable: {
        open: startAt("kitchenCable"),
        target: startAt("kitchenCable"),
        durationMs: CABLE_MOVE_MS,
        show: () => {
          const progress = motions.kitchenCable.open;
          const moving = progress > 0 && progress < 1;
          const { points, plug } = kitchenCableAt(progress);
          movingKitchenCable.show(moving ? points : null);
          for (const { mesh, state } of kitchenCableMeshes) {
            mesh.visible = !moving && state === (progress === 0 ? "stowed" : "out");
          }
          kitchenPlugGroup.position.set(plug.at.x, plug.at.y, plug.at.z);
          kitchenPlugGroup.rotation.x = plug.tilt;
        },
      },
      // Folded down along the router's upper edge, or swung upright about its joint
      antenna: {
        open: startAt("antenna"),
        target: startAt("antenna"),
        durationMs: COVER_SWING_MS,
        show: () => swingAntennas("antenna"),
      },
      kitchenAntenna: {
        open: startAt("kitchenAntenna"),
        target: startAt("kitchenAntenna"),
        durationMs: COVER_SWING_MS,
        show: () => swingAntennas("kitchenAntenna"),
      },
    };
    moveToRef.current = (device, isOpen) => {
      motions[device].target = isOpen ? 1 : 0;
    };
    for (const motion of Object.values(motions)) motion.show();
    let lastFrame = performance.now();
    // when the shadows were last drawn: not yet
    let lastShadows = -Infinity;

    const floorGeometry = new THREE.PlaneGeometry(FLOOR.size, FLOOR.size);
    geometries.push(floorGeometry);
    const floorMaterial = new THREE.ShadowMaterial({ opacity: FLOOR.shadowOpacity });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // the sky over the festival tent: a dome round the camera, behind everything else (shown with the tent)
    const skyTexture = createSkyTexture();
    const skyGeometry = new THREE.SphereGeometry(SKY.radius, SKY.segments.across, SKY.segments.down);
    geometries.push(skyGeometry);
    const skyMaterial = new THREE.MeshBasicMaterial({
      map: skyTexture,
      side: THREE.BackSide,
      depthTest: false,
      depthWrite: false,
      fog: false,
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    sky.renderOrder = -1;
    sky.frustumCulled = false;
    sky.visible = false;
    scene.add(sky);

    // The box alone, or in the festival tent (built the first time it is shown)
    // (turning about the middle of the wooden cash box alone, not of all that stands there, and so near that
    // the wooden box just fits however the view is turned; what stands beside it may be cut off)
    const boxFraming = createFraming(
      [...BOX_PARTS, ...KITCHEN_PRINTER_PARTS],
      CAMERA.direction,
      Infinity,
      undefined,
      undefined,
      undefined,
      BOX_SHELL_PARTS,
      BOX_SHELL_PARTS,
    );
    // the tent's kit (its parts, its people, their files' loader): loaded when the tent is first shown, and with
    // it the tent's framing
    let kit: FestivalKit | null = null;
    let festivalFraming: Framing | null = null;
    let framing = boxFraming;
    let festival: THREE.Group | null = null;
    // the waiters' figures, each settled once drawn from its file (or not loaded): the tent is ready to be seen
    const walkersDrawn: Promise<void>[] = [];
    // loads the band's players' files, once (when the view first comes near the band)
    let bandToLoad: (() => void) | null = null;
    const buildFestival = (tent: FestivalKit): THREE.Group => {
      const {
        armPose,
        bakeFigure,
        CLIP_FILES,
        FESTIVAL_BOX_RISE,
        FESTIVAL_CAROUSEL,
        FESTIVAL_FAIR_PARTS,
        FESTIVAL_FENCE_PARTS,
        FESTIVAL_CASHIER,
        FESTIVAL_FIGURE_REPEATS,
        FESTIVAL_FLOOR,
        FESTIVAL_FRYER_BASKET,
        FESTIVAL_GRILL_SAUSAGE,
        FESTIVAL_GROUNDS_PARTS,
        FESTIVAL_MUSICIANS,
        FESTIVAL_OUTSIDE_PARTS,
        FESTIVAL_PARTS,
        FESTIVAL_PEOPLE_REPEATS,
        FESTIVAL_POWER_PARTS,
        FESTIVAL_REPEATS,
        FESTIVAL_SHADOW_CASTERS,
        FESTIVAL_SPITS,
        FESTIVAL_TURNED,
        FESTIVAL_WALKERS,
        INSTRUMENT_FILES,
        INSTRUMENT_MODEL,
        PERSON_FILES,
        placeFigure,
        rigFigure,
        withSharedClips,
      } = tent;
      // the people's and the instruments' files a few at a time, in the order asked for: asked for before the
      // tent is built, so they are on their way while that holds the page
      const models = tent.createModelQueue(MODEL_FETCHES);
      /**
       * A shared set of clips, its file loaded once.
       *
       * @param set - which
       * @returns the loaded file
       */
      const clipsOf = (set: ClipSet): Promise<GLTF> => {
        const loaded = clipFiles.get(set) ?? models.load(CLIP_FILES[set], true);
        clipFiles.set(set, loaded);
        return loaded;
      };
      // (asked for right away, not only once the first person's file names its set)
      for (const set of Object.keys(CLIP_FILES) as ClipSet[]) clipsOf(set).catch(() => undefined);
      /**
       * A person's file, loaded once (shared by everyone drawn from it).
       *
       * @param file - which
       * @param urgent - whether it is loaded before all that wait
       * @returns the loaded file
       */
      const personFile = (file: PersonFile, urgent = false): Promise<GLTF> => {
        const loaded =
          personFiles.get(file) ??
          models
            .load(PERSON_FILES[file], urgent)
            .then(owned)
            .then((gltf) => withSharedClips(gltf, clipsOf));
        personFiles.set(file, loaded);
        return loaded;
      };
      // the waiters and the cooks first: the tent is shown once they are drawn, the guests follow
      for (const walker of FESTIVAL_WALKERS) {
        if (walker.figure) personFile(walker.figure.file, true).catch(() => undefined);
      }
      // and the guests' files after them, already while the tent is built
      for (const { figure } of [...FESTIVAL_FIGURE_REPEATS, FESTIVAL_CASHIER]) {
        personFile(figure.file).catch(() => undefined);
        if (figure.head) personFile(figure.head.file).catch(() => undefined);
      }
      /**
       * A figure's file and, if it wears another file's head, that one's.
       *
       * @param figure - the figure
       * @returns the loaded files
       */
      const figureFiles = (figure: PersonFigure): Promise<[GLTF, GLTF | undefined]> =>
        Promise.all([personFile(figure.file), figure.head ? personFile(figure.head.file) : undefined]);
      const group = new THREE.Group();
      // Its many parts merged by look, so they take only a few draw calls; only the parts near
      // the box cast shadows, so the tent's roof does not darken the scene
      // (I at the register apart, drawn so until my figure from my file is there)
      const me = new Set(FESTIVAL_CASHIER.parts);
      const drawnMe = new THREE.Group();
      for (const [parts, into] of [
        [FESTIVAL_PARTS.filter((p) => !me.has(p)), group],
        [FESTIVAL_CASHIER.parts, drawnMe],
      ] as const) {
        for (const { material, castShadow, geometry } of mergeByLook(parts, FESTIVAL_SHADOW_CASTERS)) {
          geometries.push(geometry);
          const mesh = new THREE.Mesh(geometry, materials[material]);
          mesh.castShadow = castShadow;
          mesh.receiveShadow = true;
          into.add(mesh);
        }
      }
      group.add(drawnMe);
      // What stands many times alike (the beer table sets, the bar's tables, the registers) is drawn once
      // and repeated where each copy stands
      const at = new THREE.Matrix4();
      // (and the people sitting and standing in it: each kind's copies, by its name)
      const repeated = new Map<string, THREE.InstancedMesh[]>();
      for (const repeat of [...FESTIVAL_REPEATS, ...FESTIVAL_PEOPLE_REPEATS]) {
        if (repeat.at.length === 0) continue;
        for (const { material, geometry } of mergeByLook(repeat.parts, new Set())) {
          geometries.push(geometry);
          const mesh = new THREE.InstancedMesh(geometry, materials[material], repeat.at.length);
          repeat.at.forEach((p, i) => mesh.setMatrixAt(i, at.makeRotationY(p.turn ?? 0).setPosition(p.x, p.y, p.z)));
          mesh.computeBoundingSphere();
          mesh.receiveShadow = true;
          group.add(mesh);
          repeated.set(repeat.name, [...(repeated.get(repeat.name) ?? []), mesh]);
        }
      }
      // the guests, the customers and the helpers from the templates' files: each look posed once, baked still
      // and repeated at its places; the simple shapes they stand in for hidden once all of those are drawn
      const standIns = new Map<string, Promise<void>[]>();
      for (const look of FESTIVAL_FIGURE_REPEATS) {
        const drawn = figureFiles(look.figure).then(([gltf, head]) => {
          if (unmounted) return;
          const { root } = placeFigure(
            gltf,
            look.figure,
            { floor: FESTIVAL_FLOOR, sits: look.sits, arms: look.arms },
            materials,
            head,
          );
          for (const { material, geometry } of bakeFigure(root)) {
            geometries.push(geometry);
            const mesh = new THREE.InstancedMesh(geometry, material, look.at.length);
            look.at.forEach((p, i) => mesh.setMatrixAt(i, at.makeRotationY(p.turn ?? 0).setPosition(p.x, p.y, p.z)));
            mesh.computeBoundingSphere();
            mesh.receiveShadow = true;
            group.add(mesh);
          }
        });
        for (const name of look.replaces) standIns.set(name, [...(standIns.get(name) ?? []), drawn]);
      }
      for (const [name, drawn] of standIns) {
        Promise.all(drawn)
          .then(() => {
            for (const mesh of repeated.get(name) ?? []) mesh.visible = false;
          })
          .catch((error: unknown) => console.error(`festival: ${name} not drawn from the templates`, error));
      }
      // I at the register from my own file, sitting on the chair, my hands at the screen and on the table
      const cashier = FESTIVAL_CASHIER;
      figureFiles(cashier.figure)
        .then(([gltf, head]) => {
          if (unmounted) return;
          const { root } = placeFigure(
            gltf,
            cashier.figure,
            { floor: FESTIVAL_FLOOR, sits: cashier.sits, arms: cashier.arms },
            materials,
            head,
          );
          const place = new THREE.Group();
          place.position.set(cashier.at.x, cashier.at.y, cashier.at.z);
          place.rotation.y = cashier.at.turn ?? 0;
          place.add(root);
          group.add(place);
          drawnMe.visible = false;
        })
        .catch((error: unknown) => console.error(`festival: ${cashier.figure.file} not loaded`, error));
      /**
       * A group of parts merged by look, moved so `pivot` is its origin (it then turns about it).
       *
       * @param parts - the parts
       * @param pivot - the point it turns about
       * @returns the group, placed at the pivot
       */
      const pivoted = (parts: readonly BoxPart[], pivot: Vec3): THREE.Group => {
        const g = new THREE.Group();
        g.position.set(pivot.x, pivot.y, pivot.z);
        for (const { material, geometry } of mergeByLook(parts, new Set())) {
          geometry.translate(-pivot.x, -pivot.y, -pivot.z);
          geometries.push(geometry);
          g.add(new THREE.Mesh(geometry, materials[material]));
        }
        return g;
      };
      const origin = { x: 0, y: 0, z: 0 };
      for (const walker of FESTIVAL_WALKERS) {
        // (coarser where a figure from a file takes its place)
        const shaped = (parts: readonly BoxPart[]): readonly BoxPart[] => (walker.figure ? standIn(parts) : parts);
        const body = pivoted(shaped(walker.body), origin);
        const legs = walker.legs.map((leg) => pivoted(shaped(leg.parts), leg.hip));
        // the arms in each pose and what it carries: only one pose shown at a time
        const arms = new Map(
          Object.entries(walker.arms).flatMap(([pose, parts]) =>
            parts ? [[pose, pivoted(shaped(parts), origin)] as const] : [],
          ),
        );
        const carry = new Map(Object.entries(walker.carry).map(([what, parts]) => [what, pivoted(parts, origin)]));
        const tools = new Map(
          Object.entries(walker.tools ?? {}).flatMap(([pose, parts]) =>
            parts ? [[pose, pivoted(parts, origin)] as const] : [],
          ),
        );
        body.add(...legs, ...arms.values(), ...carry.values(), ...tools.values());
        const moving: (typeof walkers)[number] = { route: walker.route, body, legs, arms, carry, tools };
        walkers.push(moving);
        group.add(body);
        const { figure } = walker;
        if (!figure) continue;
        // until its file is there, the walker is drawn from simple shapes
        walkersDrawn.push(
          personFile(figure.file)
            .then((gltf) => {
              if (unmounted) return;
              const rig = rigFigure(gltf, figure, walker.arms, FESTIVAL_FLOOR, materials);
              // its wrist band's geometry is its own
              rig.root.traverse((o) => {
                if (o instanceof THREE.Mesh && !geometries.includes(o.geometry)) geometries.push(o.geometry);
              });
              for (const shape of [...body.children]) if (shape instanceof THREE.Mesh) shape.visible = false;
              for (const shape of [...legs, ...arms.values()]) shape.visible = false;
              body.add(rig.root);
              figureOwned.push(...rig.owned);
              moving.figure = rig;
            })
            .catch((error: unknown) => console.error(`festival: ${figure.file} not loaded`, error)),
        );
      }
      // the band's players drawn from their files: still at their places, sitting or standing, playing
      // (drawn from simple shapes until their file is there), an instrument they blow moved to their mouth; their
      // files only loaded once the view comes near the band
      const sharpen: (() => void)[] = [];
      for (const musician of FESTIVAL_MUSICIANS) {
        const place = new THREE.Group();
        place.position.set(musician.at.x, musician.at.y, musician.at.z);
        place.rotation.y = musician.at.turn ?? 0;
        const shapes = pivoted(standIn(musician.parts), origin);
        const played = new THREE.Group();
        // (the simple instrument too, where one from a file takes its place)
        const heldShapes = pivoted(musician.instrumentFile ? standIn(musician.held) : musician.held, origin);
        played.add(heldShapes);
        place.add(shapes, played);
        group.add(place);
        const { figure, instrumentFile, mouth: mouthpiece } = musician;
        sharpen.push(() => {
          // an instrument from its file instead of the simple one: its mouthpiece at the mouth, pointing as that one
          if (instrumentFile && mouthpiece) {
            const { file: which, toward } = instrumentFile;
            const loaded = instrumentFiles.get(which) ?? models.load(INSTRUMENT_FILES[which]).then(owned);
            instrumentFiles.set(which, loaded);
            loaded
              .then((gltf) => {
                if (unmounted) return;
                const model = gltf.scene.clone();
                model.traverse((o) => {
                  if (!(o instanceof THREE.Mesh)) return;
                  const own = o.material as THREE.Material;
                  o.material = dress(INSTRUMENT_MODEL.dress[own.name] ?? "brass", own.side);
                  o.castShadow = true;
                });
                model.position.set(mouthpiece.x, mouthpiece.y, mouthpiece.z);
                const way = INSTRUMENT_MODEL.way[which];
                model.quaternion.setFromUnitVectors(
                  new THREE.Vector3(way.x, way.y, way.z),
                  new THREE.Vector3(
                    toward.x - mouthpiece.x,
                    toward.y - mouthpiece.y,
                    toward.z - mouthpiece.z,
                  ).normalize(),
                );
                heldShapes.visible = false;
                played.add(model);
              })
              .catch((error: unknown) => console.error(`festival: ${which} not loaded`, error));
          }
          personFile(figure.file)
            .then((gltf) => {
              if (unmounted) return;
              const { sits, mouth } = musician;
              const { root, shift } = placeFigure(
                gltf,
                figure,
                { floor: FESTIVAL_FLOOR, sits, arms: armPose(musician.parts), mouth },
                materials,
              );
              shapes.visible = false;
              played.position.copy(shift);
              place.add(root);
            })
            .catch((error: unknown) => console.error(`festival: ${figure.file} not loaded`, error));
        });
      }
      bandToLoad = () => {
        for (const load of sharpen) load();
      };
      // what is outside, seen through the open entrances, with the trees, the fences and the fair, its carousel
      // turning; and what stands aslant there (the stream, the football pitch, the houses across the street, ...)
      for (const { material, geometry } of mergeByLook(
        [...FESTIVAL_OUTSIDE_PARTS, ...FESTIVAL_FAIR_PARTS, ...FESTIVAL_FENCE_PARTS, ...FESTIVAL_GROUNDS_PARTS],
        new Set(),
        FESTIVAL_TURNED,
      )) {
        geometries.push(geometry);
        group.add(new THREE.Mesh(geometry, materials[material]));
      }
      // the parked cars: each model's file loaded after the people's, all its cars drawn from it
      const carMaterials = tent.createCarMaterials();
      figureOwned.push(carMaterials.body, carMaterials.trim);
      for (const model of Object.keys(tent.CAR_FILES) as (keyof typeof tent.CAR_FILES)[]) {
        const cars = tent.FESTIVAL_CARS.filter((car) => car.model === model);
        models
          .load(tent.CAR_FILES[model])
          .then(owned)
          .then((gltf) => {
            if (unmounted) return;
            group.add(tent.parkedCars(gltf, cars, carMaterials));
            // and those driving along the street
            for (const car of tent.FESTIVAL_TRAFFIC.filter((driving) => driving.model === model)) {
              const { car: drawn, axles, geometries: made } = tent.rollingCar(gltf, car.paint, carMaterials);
              geometries.push(...made);
              drawn.visible = false;
              traffic.push({ car, drawn, axles });
              group.add(drawn);
            }
          })
          .catch((error: unknown) => console.error(`festival: car ${model} not loaded`, error));
      }
      flow = tent.createTraffic();
      carousel = pivoted(FESTIVAL_CAROUSEL.parts, FESTIVAL_CAROUSEL.axis);
      group.add(carousel);
      turnedSausage = pivoted(FESTIVAL_GRILL_SAUSAGE.parts, FESTIVAL_GRILL_SAUSAGE.axis);
      shakenBasket = pivoted(FESTIVAL_FRYER_BASKET, origin);
      group.add(turnedSausage, shakenBasket);
      // the chicken grill's spits with their chickens: each in its own group round its axis, so it can turn
      for (const spit of FESTIVAL_SPITS) {
        const turning = new THREE.Group();
        turning.position.set(spit.axis.x, spit.axis.y, spit.axis.z);
        for (const { material, geometry } of mergeByLook(spit.parts, new Set())) {
          geometry.translate(-spit.axis.x, -spit.axis.y, -spit.axis.z);
          geometries.push(geometry);
          turning.add(new THREE.Mesh(geometry, materials[material]));
        }
        spits.push(turning);
        group.add(turning);
      }
      // the box is drawn apart, at the origin: the tent set lower by what the box's table stands over its floor
      // level (on the wooden floor), so the table's top is the box's floor
      group.position.y = -FESTIVAL_BOX_RISE;
      scene.add(group);
      // the register's cable plugged into the power strip under the table, shown only in the tent
      festivalPower = new THREE.Group();
      festivalPower.position.y = -FESTIVAL_BOX_RISE;
      for (const { material, geometry } of mergeByLook(FESTIVAL_POWER_PARTS, new Set())) {
        geometries.push(geometry);
        festivalPower.add(new THREE.Mesh(geometry, materials[material]));
      }
      scene.add(festivalPower);
      return group;
    };

    const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, VIEW_DEPTH.near, VIEW_DEPTH.far);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = ORBIT.damping;
    controls.autoRotateSpeed = ORBIT.autoRotateSpeed;
    // Turn with the left button; move the view with the right or the middle one (or Ctrl + left,
    // for a laptop's touch pad), or with two fingers; the wheel zooms towards the pointer
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.zoomToCursor = true;
    // (set before the controls see the press: Shift, to move faster with the keys, must not swap the buttons)
    const setButtons = (event: PointerEvent): void => {
      controls.mouseButtons = dragButtons(event);
    };
    renderer.domElement.addEventListener("pointerdown", setButtons, { capture: true });
    const allowMenu = keepMenuClosed(renderer.domElement, window);
    const stopDragCursor = createDragCursor(renderer.domElement, window, () => controls.enabled);
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Once the visitor has turned the box, resizing no longer moves the camera
    let touched = false;
    // whether the box turns by itself: until the visitor turns it (never in the tent, looking down the hall)
    let spin = !reducedMotion;
    controls.addEventListener("start", () => {
      touched = true;
      spin = false;
      controls.autoRotate = false;
    });

    /**
     * Puts the camera at the start angle, just far enough away to show the whole
     * box (in the festival tent at its start view, looking down the hall).
     * Portrait screens are limited by the horizontal field of
     * view, so the narrower of both angles decides.
     */
    const placeCamera = (): void => {
      const halfVertical = THREE.MathUtils.degToRad(CAMERA.fov / 2);
      const halfHorizontal = Math.atan(Math.tan(halfVertical) * camera.aspect);
      const fit = (framing.radius / Math.sin(Math.min(halfVertical, halfHorizontal))) * CAMERA.margin;
      const distance = Math.min(fit, framing.reach);
      camera.position.copy(framing.direction).multiplyScalar(distance).add(framing.target);
      controls.target.copy(framing.target);
      controls.minDistance = distance * ORBIT.minZoom;
      // with the festival tent as far as its map allows (the camera is held on it)
      controls.maxDistance = Number.isFinite(framing.reach) ? framing.reach : distance * ORBIT.maxZoom;
      if (framing.view) {
        camera.position.set(framing.view.from.x, framing.view.from.y, framing.view.from.z);
        controls.target.set(framing.view.at.x, framing.view.at.y, framing.view.at.z);
      }
      controls.update();
    };

    // The keys (W A S D) move the view's middle too, like dragging with the right mouse button
    const panKeys = createPanKeys();
    panKeys.listen(true);
    const panForward = new THREE.Vector3();
    const panRight = new THREE.Vector3();
    /**
     * Moves the view's middle (and the camera with it) over the floor as the
     * held keys say: forward is where the camera looks.
     *
     * @param seconds - how long ago the last picture was
     */
    const panWithKeys = (seconds: number): void => {
      const move = panKeys.read();
      if (move.forward !== 0 || move.right !== 0) {
        // level with the floor; looking straight down, forward is the picture's top
        camera.getWorldDirection(panForward);
        panForward.y = 0;
        if (panForward.lengthSq() < Number.EPSILON) panForward.set(0, 1, 0).applyQuaternion(camera.quaternion).setY(0);
        panForward.normalize();
        panRight.crossVectors(panForward, camera.up).normalize();
        const speed = festivalOn ? PAN_KEY_SPEED.tent : PAN_KEY_SPEED.box;
        // (the farther away the view, the faster: over the map as well as through the tent)
        const pace = Math.max(1, camera.position.distanceTo(controls.target) / PAN_KEY_SPEED.near);
        const far = (move.fast ? speed.fast : speed.normal) * pace * Math.min(seconds, 1);
        const by = panForward
          .multiplyScalar(move.forward)
          .addScaledVector(panRight, move.right)
          .normalize()
          .multiplyScalar(far);
        const before = controls.target.clone();
        controls.target.add(by).clamp(framing.panMin, framing.panMax);
        // the camera goes along as far as the middle really moved
        camera.position.add(controls.target.clone().sub(before));
        touched = true;
      }
    };
    // Walking through the tent as a person: the camera at their eyes, moved with keys and mouse
    // (made with the tent's kit)
    let walkControls: WalkControls | null = null;
    let signalButton: SignalButton | null = null;
    let shootingGame: ShootingGame | null = null;
    // whether the petrol station's sign shows its current prices, and whether the visitor reads them
    let fuelCurrent = false;
    let fuelReadNow = false;
    let walking = false;
    resetRef.current = () => {
      touched = false;
      spin = !reducedMotion;
      controls.autoRotate = spin && !festivalOn;
      // walking: back to where the walk starts
      if (walking) walkControls?.start();
      else placeCamera();
    };
    walkRef.current = (on) => {
      const wanted = on && festivalOn;
      if (wanted !== walking) {
        walking = wanted;
        controls.enabled = !walking;
        // the keys walk now, or move the view's middle again
        panKeys.listen(!walking);
        if (walking) {
          camera.near = WALK_NEAR;
          camera.updateProjectionMatrix();
          walkControls?.start();
        } else {
          walkControls?.stop();
          signalButton?.hide();
          shootingGame?.hide();
          touched = false;
          placeCamera();
        }
      }
    };
    /**
     * Shows the built tent round the box, or the box alone: the camera, the
     * floor and the shadows as for it.
     *
     * @param on - whether the tent is shown
     */
    const applyFestival = (on: boolean): void => {
      festivalOn = on;
      if (festival) festival.visible = on;
      sky.visible = on;
      // the kitchen printer: beside the cash box, or in the tent on the chicken's counter
      const kitchenAt = on && kit ? kit.FESTIVAL_KITCHEN_PRINTER : { x: 0, y: 0, z: 0 };
      kitchenGroup.position.set(kitchenAt.x, kitchenAt.y, kitchenAt.z);
      motions.cable.show();
      // the debug tools' devices only beside the box alone: in the tent all is as on the published site
      for (const mesh of debugMeshes) mesh.layers.set(on ? PART_LAYERS.hidden : PART_LAYERS.shown);
      motions.panelPc.show();
      // the tent has its own floor; the box's shadow falls on the table
      floor.visible = !on;
      setShadowExtent(keyLight, on ? LIGHT.festivalShadowExtent : LIGHT.shadowExtent);
      framing = on && festivalFraming ? festivalFraming : boxFraming;
      controls.autoRotate = spin && !on;
      touched = false;
      placeCamera();
    };
    sharpRef.current = (on) => {
      for (const board of boardMeshes) board.mesh.geometry = on ? board.sharp : board.rounded;
    };
    showFestivalRef.current = (on) => {
      festivalWanted = on;
      if (festival || !on) {
        applyFestival(on);
        return;
      }
      if (festivalBuilding) return;
      // the first time: the loading screen (shown with the click) painted before the tent is built (which holds
      // the page a moment); the view stays on the box until the tent is there, the loading screen gone once the
      // waiters are drawn from their files and a picture with them is there
      festivalBuilding = true;
      festivalBuiltRef.current = true;
      setFestivalLoading(true);
      // the petrol station's current prices (the ones as in the photo stay if there are none)
      void currentFuelRows().then((rows) => {
        if (unmounted || rows.length === 0) return;
        fuelSign.show(rows);
        fuelCurrent = true;
      });
      const built = (tent: FestivalKit): void =>
        void requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (unmounted) return;
            kit = tent;
            festivalFraming = createFraming(
              tent.FESTIVAL_FRAME_PARTS,
              CAMERA.festivalDirection,
              tent.FESTIVAL_CAMERA_REACH,
              tent.holdCameraOnMap,
              tent.FESTIVAL_PAN,
              tent.FESTIVAL_START_VIEW,
            );
            const button = tent.createSignalButton(camera, renderer.domElement, () => flow?.press());
            signalButton = button;
            const game = tent.createShootingGame(camera, renderer.domElement, scene);
            shootingGame = game;
            walkControls = tent.createWalkControls(
              camera,
              renderer.domElement,
              () => setWalk(false),
              (at) => {
                button.click(at);
                game.click(at);
              },
            );
            festival = buildFestival(tent);
            // nothing is drawn past the map's edges: what runs on aslant (the stream, the football pitch along
            // it) is cut off there, so the ground ends as a rectangle
            const { min, max } = tent.FESTIVAL_GROUND;
            const edges = [
              new THREE.Plane(new THREE.Vector3(1, 0, 0), -min.x),
              new THREE.Plane(new THREE.Vector3(-1, 0, 0), max.x),
              new THREE.Plane(new THREE.Vector3(0, 0, 1), -min.z),
              new THREE.Plane(new THREE.Vector3(0, 0, -1), max.z),
            ];
            renderer.localClippingEnabled = true;
            for (const material of [...Object.values(materials), ...bothSides.values()]) {
              material.clippingPlanes = edges;
              material.needsUpdate = true;
            }
            if (festivalWanted) applyFestival(true);
            else festival.visible = false;
            void Promise.all(walkersDrawn).then(() =>
              requestAnimationFrame(() => {
                if (!unmounted) setFestivalLoading(false);
              }),
            );
          }),
        );
      import("./festival-kit").then(built).catch((error: unknown) => {
        // not loaded (the line is gone): the box stays, the tent can be asked for again
        console.error("festival: not loaded", error);
        festivalBuilding = false;
        festivalBuiltRef.current = false;
        if (!unmounted) setFestivalLoading(false);
      });
    };

    const resize = (): void => {
      const { clientWidth, clientHeight } = container;
      if (clientWidth === 0 || clientHeight === 0) return;
      renderer.setSize(clientWidth, clientHeight);
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      if (!touched) placeCamera();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    resetRef.current();

    const picker = createTogglePicker({
      canvas: renderer.domElement,
      camera,
      meshes,
      toggles: toggleMeshes,
      // (the monitors are not swapped in the festival tent)
      isUsable: (device) => device !== "panelPc" || !festivalOn,
      isOpen: (device) => openRef.current[device],
      onToggle: (device) => setOpen((state) => nextOpen(state, device)),
      onHover: setHoverAt,
    });
    const infoPicker = PART_INFO
      ? createInfoPicker({
          canvas: renderer.domElement,
          camera,
          meshes,
          devices: infoMeshes,
          onHover: setInfoAt,
        })
      : null;

    renderer.setAnimationLoop(() => {
      // Move cover and drawer towards their targets (at once if the visitor prefers reduced motion)
      const now = performance.now();
      const elapsed = now - lastFrame;
      lastFrame = now;
      let boxMoves = false;
      for (const motion of Object.values(motions)) {
        if (motion.open === motion.target) continue;
        boxMoves = true;
        const step = elapsed / motion.durationMs;
        if (reducedMotion) motion.open = motion.target;
        else if (motion.target > motion.open) motion.open = Math.min(motion.target, motion.open + step);
        else motion.open = Math.max(motion.target, motion.open - step);
        motion.show();
      }
      // the chickens turn slowly on their spits and the waiters walk their rounds (not for visitors who prefer
      // reduced motion: the waiters then stand at their first stop)
      if (!reducedMotion && festival?.visible && kit) {
        for (const spit of spits) spit.rotation.z += (elapsed / MS_PER_SECOND) * kit.FESTIVAL_SPIN * 2 * Math.PI;
        if (carousel) carousel.rotation.y += (elapsed / MS_PER_SECOND) * kit.FESTIVAL_CAROUSEL_SPIN * 2 * Math.PI;
        festivalSeconds += (elapsed / MS_PER_SECOND) * kit.FESTIVAL_PACE;
      }
      if (festival?.visible && kit) {
        const { basketLift, floorRise, nearBand, poseFigure, sausageTurn, waiterAt, WALK, WORKER_ROUTES } = kit;
        // the band drawn from its files once the view comes near it
        if (bandToLoad && nearBand(camera.position)) {
          bandToLoad();
          bandToLoad = null;
        }
        for (const walker of walkers) {
          const state = waiterAt(walker.route, festivalSeconds + walker.route.offset);
          // (on the wooden floor higher by it)
          walker.body.position.set(state.x, floorRise(state.x, state.z), state.z);
          walker.body.rotation.y = state.heading;
          for (const [what, carried] of walker.carry) carried.visible = state.carry.some((c) => c === what);
          for (const [pose, held] of walker.tools) held.visible = pose === state.pose;
          if (walker.figure) {
            poseFigure(walker.figure, walker.body, state, festivalSeconds + walker.route.offset);
            continue;
          }
          const swing = state.walking ? WALK.swing * Math.sin((2 * Math.PI * state.walked) / WALK.stride) : 0;
          walker.legs.forEach((leg, k) => (leg.rotation.x = k === 0 ? swing : -swing));
          for (const [pose, arms] of walker.arms) arms.visible = pose === state.pose;
        }
        if (turnedSausage) turnedSausage.rotation.z = sausageTurn(WORKER_ROUTES.grill, festivalSeconds);
        if (shakenBasket) shakenBasket.position.y = basketLift(WORKER_ROUTES.fryer, festivalSeconds);
        // the traffic light's lamps and the traffic that keeps to it: each car where it is by now, away while it is
        // not on the street, its wheels rolled as far as it has come (in real seconds: the people's clock runs faster)
        const seconds = festivalSeconds / kit.FESTIVAL_PACE;
        flow?.advance(seconds);
        const lit: readonly string[] = flow?.lit() ?? [];
        for (const lamp of SIGNAL_LAMPS) {
          const material = materials[lamp];
          if (material instanceof THREE.MeshStandardMaterial) {
            material.emissiveIntensity = lit.includes(lamp) ? SIGNAL.intensity : 0;
          }
        }
        for (const { car, drawn, axles } of traffic) {
          const at = flow?.placeOf(car) ?? null;
          drawn.visible = at !== null;
          if (at) {
            drawn.position.set(at.x, at.y, at.z);
            drawn.rotation.y = at.turn ?? 0;
            for (const { wheels, r } of axles) wheels.rotation.x = at.gone / r;
          }
        }
      }
      if (walking) {
        // on foot: the camera at the walker's eyes
        walkControls?.update(elapsed / MS_PER_SECOND);
        signalButton?.update(flow?.lit().includes("signalWaiting") ?? false);
        shootingGame?.update();
      } else {
        panWithKeys(elapsed / MS_PER_SECOND);
        controls.target.clamp(framing.panMin, framing.panMax);
        controls.update();
        // with the festival tent the camera stays on its map
        const held = framing.hold(camera.position);
        camera.position.set(held.x, held.y, held.z);
        // the near plane out with the distance, so thin layers far away (signs' lettering, screens) do not flicker
        const near = nearPlane(camera.position.distanceTo(controls.target));
        if (near !== camera.near) {
          camera.near = near;
          camera.updateProjectionMatrix();
        }
      }
      // near the petrol station's sign with its current prices before one: where they come from is said
      const reads = fuelCurrent && festival?.visible === true && kit !== null && kit.readsFuelSign(camera);
      if (reads !== fuelReadNow) {
        fuelReadNow = reads;
        setFuelRead(reads);
      }
      // the sky stays round the camera
      sky.position.copy(camera.position);
      // the TSE stick's light: on while it is plugged in and the till's mains cable is (the picker's glow under the
      // pointer is its own colour, so the light is set anew for each picture)
      const lit = motions.tse.open === 0 && motions.cable.open === 0;
      for (const led of tseLeds) {
        led.emissive.setHex(TSE_LED.on);
        led.emissiveIntensity = lit ? TSE_LED.intensity : 0;
      }
      const walkersAt = festival?.visible ? walkers.map((walker) => walker.body.position) : [];
      if (shadowsDue(boxMoves, now - lastShadows, walkersAt)) {
        renderer.shadowMap.needsUpdate = true;
        lastShadows = now;
      }
      renderer.render(scene, camera);
      // the first picture is there: the loading screen can go
      if (!firstDrawn) {
        firstDrawn = true;
        setDrawn(true);
      }
    });

    return () => {
      unmounted = true;
      renderer.setAnimationLoop(null);
      picker.dispose();
      infoPicker?.dispose();
      for (const { mesh } of toggleMeshes) mesh.material.dispose();
      observer.disconnect();
      walkControls?.dispose();
      signalButton?.dispose();
      shootingGame?.dispose();
      panKeys.listen(false);
      renderer.domElement.removeEventListener("pointerdown", setButtons, { capture: true });
      allowMenu();
      stopDragCursor();
      controls.dispose();
      for (const geometry of geometries) geometry.dispose();
      for (const owned of figureOwned) owned.dispose();
      movingSleeve.mesh.geometry.dispose();
      movingCable.mesh.geometry.dispose();
      for (const material of Object.values(materials)) material.dispose();
      for (const material of bothSides.values()) material.dispose();
      floorMaterial.dispose();
      skyMaterial.dispose();
      skyTexture.dispose();
      monitorScreen.dispose();
      nfcMark.dispose();
      acsLogo.dispose();
      tseFront.dispose();
      tseBack.dispose();
      tseSide.dispose();
      powerSymbol.dispose();
      standbyMark.dispose();
      for (const texture of Object.values(printerSymbols)) texture.dispose();
      spruce.dispose();
      glazedSpruce.dispose();
      safescanLabel.dispose();
      bixolonLabel.dispose();
      kitchenLabel.dispose();
      epsonLabel.dispose();
      epsonLabelLight.dispose();
      routerWindow.dispose();
      fritzLogo.dispose();
      exoneLogo.dispose();
      fritzLedNames.dispose();
      fritzKeyNames.dispose();
      fritzSocketNames.dispose();
      fritzLabel.dispose();
      routerLedsTop.dispose();
      routerLedsBottom.dispose();
      customerDisplay.dispose();
      cashSign.dispose();
      rentalSign.dispose();
      boxIdSign.dispose();
      floorBoards.dispose();
      barSign.dispose();
      fuelSign.texture.dispose();
      carWashSign.dispose();
      stationSign.dispose();
      millSign.dispose();
      busStopSign.dispose();
      parkingSign.dispose();
      manholeCover.dispose();
      cableBridge.dispose();
      streetDrain.dispose();
      guideStuds.dispose();
      guideRibs.dispose();
      standingFigure.dispose();
      walkingFigure.dispose();
      tableNet.dispose();
      Object.values({
        ...trailerPrints,
        ...fairPrints,
        ...fencePrints,
        bankFlag,
        pumpPrints,
        boardAd,
        solarPanel,
      }).forEach((print) => print.dispose());
      washTilesPier.dispose();
      washTilesLintel.dispose();
      fireStationSign.dispose();
      fireAddressSign.dispose();
      residenceSign.dispose();
      repairSigns.dispose();
      chargerSigns.dispose();
      for (const texture of Object.values(bridgeSigns)) texture.dispose();
      crateLattice.dispose();
      exitSign.dispose();
      fireSign.dispose();
      gravel.dispose();
      roughConcrete.dispose();
      felt.dispose();
      braid.dispose();
      braidRelief.dispose();
      cloth.dispose();
      sumupScreen.dispose();
      sumupLogo.dispose();
      for (const texture of Object.values(hangingSigns)) texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      resetRef.current = () => undefined;
      moveToRef.current = () => undefined;
      showFestivalRef.current = () => undefined;
      sharpRef.current = () => undefined;
      walkRef.current = () => undefined;
      festivalBuiltRef.current = false;
    };
  }, [unsupported]);

  // Debug: sharp or rounded boards
  useEffect(() => sharpRef.current(sharp), [sharp]);

  // Show or hide the festival tent
  useEffect(() => showFestivalRef.current(festival), [festival]);

  // Walk through the tent or look at it from outside (walking only once the tent is there)
  const walkable = festival && !festivalLoading;
  // how the view is steered, said for what the visitor steers it with: walking, in the tent, or at the box alone
  const mouseHint = festival ? t.festivalHint : t.view3dHint;
  const turnHint = touch ? t.view3dTouchHint : mouseHint;
  const walkHint = touch ? t.walkTouchHint : t.walkHint;
  const viewHint = walk && walkable ? walkHint : turnHint;
  useEffect(() => walkRef.current(walk && walkable), [walk, walkable]);
  // each of the three views has its own address: reloading the page shows the same one again
  useEffect(() => writeDemoRoute(festival ? (walk ? "walk" : "tent") : "box"), [festival, walk]);

  // Play the tent's music or stop it (nothing is loaded from YouTube before the first click on its button)
  const playing = music && walkable;
  useEffect(() => {
    const host = musicHostRef.current;
    if (!playing || !host) return undefined;
    musicRef.current ??= createTentMusic(host, () => setMusic(false));
    const tentMusic = musicRef.current;
    tentMusic.play();
    return () => tentMusic.stop();
  }, [playing]);

  // Open or close printer and drawer
  useEffect(() => {
    openRef.current = open;
    for (const device of Object.keys(open) as Openable[]) moveToRef.current(device, open[device]);
  }, [open]);

  if (unsupported) {
    return (
      <div
        className={`${VIEW_3D_SIZE} flex items-center justify-center rounded-2xl bg-slate-200 p-6 text-center text-slate-600 dark:bg-slate-800 dark:text-slate-300`}
      >
        {t.view3dUnsupported}
      </div>
    );
  }

  // What a click on a device does next
  const actions: Record<Openable, string> = {
    printer: open.printer ? t.printerCloseAction : t.printerOpenAction,
    drawer: open.drawer ? t.drawerCloseAction : t.drawerOpenAction,
    lid: open.lid ? t.lidCloseAction : t.lidOpenAction,
    cable: open.cable ? t.cableTakeOutAction : t.cableStowAction,
    holder: open.holder ? t.holderTakeOutAction : t.holderStowAction,
    terminal: open.terminal ? t.terminalPutBackAction : t.terminalTakeOutAction,
    printerTerminal: open.printerTerminal ? t.terminalPutBackAction : t.terminalTakeOutAction,
    kitchenLid: open.kitchenLid ? t.kitchenLidOnAction : t.kitchenLidOffAction,
    kitchenPrinter: open.kitchenPrinter ? t.printerCloseAction : t.printerOpenAction,
    antenna: open.antenna ? t.antennaFoldAction : t.antennaUnfoldAction,
    kitchenAntenna: open.kitchenAntenna ? t.antennaFoldAction : t.antennaUnfoldAction,
    kitchenCorner: open.kitchenLid ? t.kitchenLidOnAction : t.kitchenLidOffAction,
    kitchenCable: open.kitchenCable ? t.cableStowAction : t.cableTakeOutAction,
    dustCover: open.dustCover ? t.dustCoverOffAction : t.dustCoverOnAction,
    tse: open.tse ? t.tsePlugInAction : t.tseTakeOutAction,
    panelPc: open.panelPc ? t.panelPcOffAction : t.panelPcOnAction,
  };
  // What the info cards say about each device
  const infoTexts: Record<InfoDevice, InfoText> = {
    monitor: { name: t.infoMonitorName, text: t.infoMonitorText, facts: t.infoMonitorFacts },
    panelPc: { name: t.infoPanelPcName, text: t.infoPanelPcText, facts: t.infoPanelPcFacts },
    customerDisplay: { name: t.infoDisplayName, text: t.infoDisplayText, facts: t.infoDisplayFacts },
    printer: { name: t.infoPrinterName, text: t.infoPrinterText, facts: t.infoPrinterFacts },
    nfcReader: { name: t.infoNfcName, text: t.infoNfcText, facts: t.infoNfcFacts },
    cardTerminal: { name: t.infoTerminalName, text: t.infoTerminalText, facts: t.infoTerminalFacts },
    printerTerminal: {
      name: t.infoPrinterTerminalName,
      text: t.infoPrinterTerminalText,
      facts: t.infoPrinterTerminalFacts,
    },
    smartphone: { name: t.infoSmartphoneName, text: t.infoSmartphoneText, facts: t.infoSmartphoneFacts },
    wristband: { name: t.infoWristbandName, text: t.infoWristbandText, facts: t.infoWristbandFacts },
    pc: { name: t.infoPcName, text: t.infoPcText, facts: t.infoPcFacts },
    tse: { name: t.infoTseName, text: t.infoTseText, facts: t.infoTseFacts },
    drawer: { name: t.infoDrawerName, text: t.infoDrawerText, facts: t.infoDrawerFacts },
    router: { name: t.infoRouterName, text: t.infoRouterText, facts: t.infoRouterFacts },
    kitchenPrinter: { name: t.infoKitchenName, text: t.infoKitchenText, facts: t.infoKitchenFacts },
  };
  // A button for keyboard and screen readers (the power cable's and the holder's only while the lid is open);
  // the card terminal, the kitchen printer's lid and its paper cover have none: only a click on them moves them
  const devices = [
    { device: "printer", icon: Printer, action: actions.printer },
    { device: "drawer", icon: Archive, action: actions.drawer },
    { device: "lid", icon: PackageOpen, action: actions.lid },
  ] as const;

  return (
    <div
      className={`${VIEW_3D_SIZE} relative overflow-hidden rounded-2xl bg-gradient-to-b from-slate-200 to-white dark:from-slate-800 dark:to-slate-950`}
    >
      <div ref={containerRef} className="absolute inset-0" />
      {/* In the upper left corner, out of the way of what is looked at (below the walking hint, if that is shown) */}
      {infoAt && (
        <div className={`pointer-events-none absolute left-3 z-10 ${walk && walkable ? "top-24 sm:top-14" : "top-3"}`}>
          <InfoCard
            info={infoTexts[infoAt.device]}
            action={hoverAt ? `${t.infoClickHint} ${actions[hoverAt.device]}` : undefined}
          />
        </div>
      )}
      {hoverAt && !infoAt && (
        <span
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-slate-900/90 px-2 py-1 text-xs font-medium text-white shadow"
          style={{ left: hoverAt.x, top: hoverAt.y - TOOLTIP_GAP_PX }}
        >
          {actions[hoverAt.device]}
        </span>
      )}
      <div className="absolute right-3 top-3 flex gap-2">
        {/* Same as clicking the printer's lever or the drawer's front, for keyboard and screen readers */}
        {devices.map(({ device, icon, action }) =>
          device === "lid" ? (
            // The power cable and the printer can only be stowed or taken out with the lid open: their buttons sit below the lid's
            <div key={device} className="relative">
              <DeviceButton
                device={device}
                icon={icon}
                action={action}
                open={open}
                onToggle={toggle}
                disabled={open.dustCover}
              />
              {open.lid && (
                <div className="absolute left-0 top-full mt-2 flex flex-col gap-2">
                  <DeviceButton device="cable" icon={Cable} action={actions.cable} open={open} onToggle={toggle} />
                  <DeviceButton device="holder" icon={Import} action={actions.holder} open={open} onToggle={toggle} />
                </div>
              )}
            </div>
          ) : (
            <DeviceButton
              key={device}
              device={device}
              icon={icon}
              action={action}
              open={open}
              onToggle={toggle}
              disabled={open.dustCover || (device === "printer" && open.holder)}
            />
          ),
        )}
        <button
          type="button"
          onClick={() => resetRef.current()}
          title={t.view3dReset}
          aria-label={t.view3dReset}
          className="rounded-lg bg-white/80 p-2 text-slate-700 shadow-sm backdrop-blur transition hover:bg-white dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-900"
        >
          <RotateCcw size={18} />
        </button>
        {DEBUG_TOOLS && (
          <button
            type="button"
            onClick={() => setSharp((on) => !on)}
            aria-pressed={sharp}
            title={sharp ? t.debugRoundedAction : t.debugSharpAction}
            aria-label={sharp ? t.debugRoundedAction : t.debugSharpAction}
            className="rounded-lg bg-amber-200/90 p-2 text-slate-800 shadow-sm backdrop-blur transition hover:bg-amber-200"
          >
            {sharp ? <Square size={18} /> : <Squircle size={18} />}
          </button>
        )}
      </div>
      {/* The surroundings, apart from the devices' buttons at the top: bottom right, the hint leaves room for it */}
      <div className="absolute bottom-3 right-3 flex gap-2">
        {/* Music in the tent: only once the tent is shown */}
        {walkable && (
          <button
            type="button"
            onClick={() => {
              // the first time: asked before anything is loaded from YouTube
              if (music || musicAllowed) setMusic(!music);
              else setMusicAsked(true);
            }}
            title={music ? t.musicStopAction : t.musicStartAction}
            aria-label={music ? t.musicStopAction : t.musicStartAction}
            aria-pressed={music}
            className={toggleButtonClass(music)}
          >
            <Music size={18} />
          </button>
        )}
        {/* Walking through the tent as a person: only once the tent is shown */}
        {walkable && (
          <button
            type="button"
            onClick={() => setWalk(!walk)}
            title={walk ? t.walkStopAction : t.walkStartAction}
            aria-label={walk ? t.walkStopAction : t.walkStartAction}
            aria-pressed={walk}
            className={toggleButtonClass(walk)}
          >
            <Footprints size={18} />
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            // the first time the loading screen comes with the click (the tent is built once it is painted)
            if (!festival && !festivalBuiltRef.current) setFestivalLoading(true);
            // leaving the tent ends the walk and the music
            if (festival) {
              setWalk(false);
              setMusic(false);
              setMusicAsked(false);
            }
            setFestival(!festival);
          }}
          title={festival ? t.festivalHideAction : t.festivalShowAction}
          aria-label={festival ? t.festivalHideAction : t.festivalShowAction}
          aria-pressed={festival}
          className={toggleButtonClass(festival)}
        >
          <Tent size={18} />
        </button>
      </div>
      {/* YouTube's small player for the tent's music (shown while it plays: what plays, and its own controls) */}
      <div className={`absolute bottom-14 right-3 flex w-[200px] flex-col items-end gap-1 ${playing ? "" : "hidden"}`}>
        <div ref={musicHostRef} className="h-[113px] w-full overflow-hidden rounded-lg shadow" />
        {/* Taking the consent back is as easy as giving it: the music stops, the visitor is asked again next time */}
        <button
          type="button"
          onClick={() => {
            clearMusicConsent();
            setMusicAllowed(false);
            setMusic(false);
          }}
          className="rounded-md bg-slate-900/80 px-2 py-0.5 text-xs text-white underline-offset-2 hover:underline"
        >
          {t.musicConsentRevoke}
        </button>
      </div>
      {/* (on a narrow screen above the buttons, all across; over the tent's picture on a dark ground, to be read) */}
      <p className="pointer-events-none absolute inset-x-0 bottom-14 text-balance px-3 text-center text-sm text-slate-500 sm:bottom-3 sm:px-36 dark:text-slate-400">
        <span className={touch && festival ? "inline-block rounded-md bg-slate-900/75 px-2 py-1 text-white" : ""}>
          {viewHint}
        </span>
      </p>
      {/* Where the petrol station's prices come from, and their license (which wants both said and linked) */}
      {fuelRead && walkable && (
        <p className="absolute bottom-3 left-3 max-w-48 text-balance rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[10px] leading-4 text-white sm:max-w-32">
          {t.fuelPricesSource}{" "}
          <a href="https://www.tankerkoenig.de" target="_blank" rel="noopener noreferrer" className="underline">
            Tankerkönig
          </a>{" "}
          <a
            href={t.fuelPricesLicenseUrl}
            target="_blank"
            rel="noopener noreferrer license"
            className="whitespace-nowrap underline"
          >
            CC BY 4.0
          </a>
          , {t.fuelPricesEstimate}
        </p>
      )}
      {/* While walking: how to end it, clearly in sight */}
      {walk && walkable && (
        <p className="pointer-events-none absolute left-3 top-14 whitespace-nowrap rounded-md bg-slate-900/90 px-3 py-1.5 text-sm font-medium text-white shadow sm:top-3">
          {touch ? t.walkTouchEndHint : t.walkEndHint}
        </p>
      )}
      {/* Asked before YouTube's player is loaded: only with the visitor's consent */}
      {musicAsked && walkable && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="music-consent-title"
            className="max-w-sm rounded-xl bg-white p-5 text-left shadow-xl dark:bg-slate-900"
          >
            <h2 id="music-consent-title" className="text-base font-semibold text-slate-900 dark:text-white">
              {t.musicConsentTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{t.musicConsentText}</p>
            <a
              href="/datenschutz/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm text-brand-600 hover:underline dark:text-brand-400"
            >
              {t.musicConsentPrivacy}
            </a>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMusicAsked(false)}
                className="rounded-lg bg-slate-200 px-3 py-1.5 text-sm font-medium text-slate-800 transition hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
              >
                {t.musicConsentDecline}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  saveMusicConsent();
                  setMusicAllowed(true);
                  setMusicAsked(false);
                  setMusic(true);
                }}
                className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-brand-700"
              >
                {t.musicConsentAccept}
              </button>
            </div>
          </div>
        </div>
      )}
      <View3DLoading label={t.view3dLoading} done={drawn} />
      {festivalLoading && <View3DLoading label={t.festivalLoading} />}
    </div>
  );
}
