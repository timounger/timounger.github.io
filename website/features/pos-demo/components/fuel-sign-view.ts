/**
 * Whether the visitor reads the petrol station's price sign: near it, with
 * the sign in the picture and one of its faces towards them. Only then it is
 * said where its prices come from.
 *
 * @module
 */
import * as THREE from "three";
import { FESTIVAL_PETROL } from "../lib/festival-scene";

/**
 * From how near the prices can be read (cm), and how far round its edge one
 * must stand to see a face (the cosine to where the face looks).
 */
const READ = { near: 3000, facing: 0.2 };

/** The sign's middle, and where its one face looks (the other one looks the other way). */
const SIGN = ((): { at: THREE.Vector3; face: THREE.Vector3 } => {
  const { parts, at } = FESTIVAL_PETROL;
  const panel = parts.find(({ name }) => name === "outside-petrol-pylon-panel")?.position ?? at;
  const up = new THREE.Vector3(0, 1, 0);
  const turn = at.turn ?? 0;
  return {
    at: new THREE.Vector3(panel.x, panel.y, panel.z).applyAxisAngle(up, turn).add(new THREE.Vector3(at.x, at.y, at.z)),
    face: new THREE.Vector3(1, 0, 0).applyAxisAngle(up, turn),
  };
})();

/**
 * Whether the visitor reads the price sign.
 *
 * @param camera - the camera they see through
 * @returns true if they are near it and have it before them
 */
export function readsFuelSign(camera: THREE.PerspectiveCamera): boolean {
  const way = SIGN.at.clone().sub(camera.position);
  let reads = false;
  if (way.length() <= READ.near && Math.abs(way.clone().normalize().dot(SIGN.face)) >= READ.facing) {
    camera.updateMatrixWorld();
    const seen = SIGN.at.clone().project(camera);
    // (what lies behind the camera is projected beyond its far end)
    reads = seen.z < 1 && Math.abs(seen.x) <= 1 && Math.abs(seen.y) <= 1;
  }
  return reads;
}
