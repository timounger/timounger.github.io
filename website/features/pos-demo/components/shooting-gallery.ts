/**
 * What is seen of the game at the shooting booth: the dark curtain with the
 * three rows of targets running before it, the puff where a shot lands, and
 * the air rifle in the player's hands.
 *
 * @module
 */
import * as THREE from "three";
import type { Vec3 } from "../lib/box-model";
import { SHOOTING_ROOM } from "../lib/festival-shooting-booth";
import { CURTAIN, TARGET_ROWS, type Target, type TargetKind } from "../lib/festival-shooting-game";

/** The colors. */
const COLORS = {
  curtain: 0x1d2440,
  rail: 0x7a3b1c,
  can: 0xd7dbe0,
  band: 0xc62828,
  duck: 0xffc61a,
  beak: 0xe8641b,
  eye: 0x17181a,
  star: 0xffe45c,
  wood: 0x8a5a2e,
  steel: 0x26282c,
  puff: 0xffffff,
};

/** How much of their own color things give off: the booth is dark inside. */
const GLOW = 0.45;

/** The board before each row's feet (cm): its height, how far before the targets, how thick. */
const RAIL = { h: 5, out: 5, t: 1.5, below: 1 };

/** The tin can (cm): its radius and height, the red band round it. */
const CAN = { r: 4.6, h: 14, band: { r: 4.7, h: 6 }, faces: 16 };

/** The duck's outline (cm), swimming to the right, its middle at the origin; its beak and its eye. */
const DUCK = {
  body: [
    { x: -9, y: 1 },
    { x: -6, y: -1 },
    { x: 0, y: 0 },
    { x: 1, y: 4 },
    { x: 3, y: 7.5 },
    { x: 6, y: 7.5 },
    { x: 8, y: 5 },
    { x: 7, y: 2 },
    { x: 8.5, y: -2 },
    { x: 6, y: -6.5 },
    { x: -4, y: -6.5 },
    { x: -8, y: -3 },
  ],
  beak: [
    { x: 7.6, y: 5.6 },
    { x: 11, y: 4.4 },
    { x: 7.6, y: 3.4 },
  ],
  eye: { x: 5.2, y: 5.4, r: 0.8 },
  t: 1.6,
};

/** The star (cm): its points, how far they and the corners between them reach, how thick it is. */
const STAR = { points: 5, far: 7, near: 3, t: 1.6 };

/** How a hit target falls: in so many seconds, so far back (radians). */
const FALL = { seconds: 0.16, angle: 1.5 };

/** The puff where a shot lands: how long it is seen, how big it gets (cm). */
const PUFF = { seconds: 0.22, from: 1, to: 5 };

/**
 * The rifle in the hands, in its own frame (its barrel towards -z): its parts
 * as boxes and rods; where it is held before the eyes, how far it kicks back
 * and for how long.
 */
const RIFLE = {
  stock: { w: 3.2, h: 6, l: 30, y: -3, z: 12 },
  fore: { w: 2.8, h: 3.4, l: 30, y: -1.4, z: -16 },
  action: { r: 1.5, from: 6, to: -18 },
  barrel: { r: 0.8, from: -18, to: -58 },
  sight: { w: 0.4, h: 1.6, l: 1, y: 1.4, z: -56 },
  held: { x: 7.5, y: -8, z: -24, scale: 0.55, aside: 0.045, up: 0.05 },
  kick: { back: 3, seconds: 0.14 },
};

/** What the game shows in the booth and in the hands. */
export interface ShootingGallery {
  /** All of it, to be put into the scene. */
  group: THREE.Group;
  /**
   * Shows the targets where they are and the rifle before the eyes.
   *
   * @param targets - the targets
   * @param now - the time (seconds)
   * @param camera - the player's eyes
   */
  show: (targets: readonly Target[], now: number, camera: THREE.Camera) => void;
  /**
   * Shows a shot: the rifle's kick, and the puff where it lands.
   *
   * @param now - the time (seconds)
   * @param at - where it lands, or null when that is not in the booth
   */
  shot: (now: number, at: Vec3 | null) => void;
  /** Frees what it holds. */
  dispose: () => void;
}

/**
 * A flat shape cut out of a board.
 *
 * @param corners - its corners
 * @param t - how thick the board is
 * @returns its geometry, the board's middle at the origin
 */
function cutOut(corners: readonly { x: number; y: number }[], t: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(corners.map(({ x, y }) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2);
}

/**
 * Builds the curtain, the targets and the rifle.
 *
 * @returns them, not seen yet
 */
export function createShootingGallery(): ShootingGallery {
  const geometries: THREE.BufferGeometry[] = [];
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  const paint = (color: number): THREE.MeshStandardMaterial => {
    const made =
      materials.get(color) ??
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: GLOW, roughness: 0.6 });
    materials.set(color, made);
    return made;
  };
  const mesh = (geometry: THREE.BufferGeometry, color: number): THREE.Mesh => {
    geometries.push(geometry);
    return new THREE.Mesh(geometry, paint(color));
  };
  const { front, z, ground } = SHOOTING_ROOM;

  // the targets look towards the visitors (-x), made looking towards +z: a quarter turn (their right is +z then)
  const star = Array.from({ length: 2 * STAR.points }, (_, i) => {
    const angle = Math.PI / 2 + (i * Math.PI) / STAR.points;
    const far = i % 2 === 0 ? STAR.far : STAR.near;
    return { x: far * Math.cos(angle), y: far * Math.sin(angle) };
  });
  const shapes: Record<TargetKind, { geometry: THREE.BufferGeometry; color: number }[]> = {
    can: [
      { geometry: new THREE.CylinderGeometry(CAN.r, CAN.r, CAN.h, CAN.faces), color: COLORS.can },
      { geometry: new THREE.CylinderGeometry(CAN.band.r, CAN.band.r, CAN.band.h, CAN.faces), color: COLORS.band },
    ],
    duck: [
      { geometry: cutOut(DUCK.body, DUCK.t), color: COLORS.duck },
      { geometry: cutOut(DUCK.beak, DUCK.t), color: COLORS.beak },
      {
        geometry: new THREE.SphereGeometry(DUCK.eye.r).translate(DUCK.eye.x, DUCK.eye.y, DUCK.t / 2),
        color: COLORS.eye,
      },
    ],
    star: [{ geometry: cutOut(star, STAR.t), color: COLORS.star }],
  };
  Object.values(shapes).forEach((parts) => geometries.push(...parts.map(({ geometry }) => geometry)));

  const booth = new THREE.Group();
  const curtain = mesh(new THREE.PlaneGeometry(2 * CURTAIN.half, CURTAIN.to - CURTAIN.from), COLORS.curtain);
  curtain.rotation.y = -Math.PI / 2;
  curtain.position.set(front + CURTAIN.x, ground + (CURTAIN.from + CURTAIN.to) / 2, z);
  booth.add(curtain);
  const standing = TARGET_ROWS.flatMap((row) => {
    const rail = mesh(new THREE.BoxGeometry(RAIL.t, RAIL.h, 2 * CURTAIN.half), COLORS.rail);
    rail.position.set(front + CURTAIN.targets - RAIL.out, ground + row.up - row.r - RAIL.h / 2 + RAIL.below, z);
    booth.add(rail);
    return Array.from({ length: row.count }, () => {
      // (it falls back about its foot)
      const hinge = new THREE.Group();
      const body = new THREE.Group();
      body.position.y = row.r;
      body.rotation.y = -Math.PI / 2;
      // (the ducks swim the way they run)
      if (row.speed < 0) body.scale.x = -1;
      body.add(...shapes[row.kind].map(({ geometry, color }) => new THREE.Mesh(geometry, paint(color))));
      hinge.add(body);
      booth.add(hinge);
      return hinge;
    });
  });
  const puff = mesh(new THREE.SphereGeometry(1), COLORS.puff);
  puff.visible = false;
  booth.add(puff);

  const rifle = new THREE.Group();
  const box = (part: { w: number; h: number; l: number; y: number; z: number }, color: number): void => {
    const piece = mesh(new THREE.BoxGeometry(part.w, part.h, part.l), color);
    piece.position.set(0, part.y, part.z);
    rifle.add(piece);
  };
  const rod = (part: { r: number; from: number; to: number }): void => {
    const piece = mesh(
      new THREE.CylinderGeometry(part.r, part.r, part.from - part.to).rotateX(Math.PI / 2),
      COLORS.steel,
    );
    piece.position.z = (part.from + part.to) / 2;
    rifle.add(piece);
  };
  box(RIFLE.stock, COLORS.wood);
  box(RIFLE.fore, COLORS.wood);
  box(RIFLE.sight, COLORS.steel);
  rod(RIFLE.action);
  rod(RIFLE.barrel);
  rifle.scale.setScalar(RIFLE.held.scale);

  const group = new THREE.Group();
  group.add(booth, rifle);
  group.visible = false;
  let last = -Infinity;
  return {
    group,
    show: (targets, now, camera) => {
      targets.forEach(({ at, row, hit }, i) => {
        const hinge = standing[i];
        hinge.position.set(at.x, at.y - row.r, at.z);
        const fallen = hit === null ? 0 : Math.min((now - hit) / FALL.seconds, 1);
        hinge.rotation.z = -fallen * FALL.angle;
      });
      const since = now - last;
      puff.visible = puff.visible && since < PUFF.seconds;
      puff.scale.setScalar(PUFF.from + (PUFF.to - PUFF.from) * Math.min(since / PUFF.seconds, 1));
      const { held, kick } = RIFLE;
      const back = kick.back * Math.max(0, 1 - since / kick.seconds);
      camera.updateMatrixWorld();
      rifle.position.set(held.x, held.y, held.z + back).applyMatrix4(camera.matrixWorld);
      rifle.quaternion
        .copy(camera.quaternion)
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(held.up, held.aside, 0)));
    },
    shot: (now, at) => {
      last = now;
      puff.visible = at !== null;
      if (at) puff.position.set(at.x, at.y, at.z);
    },
    dispose: () => {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
    },
  };
}
