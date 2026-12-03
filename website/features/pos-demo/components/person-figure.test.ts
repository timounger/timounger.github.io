/**
 * Unit tests for setting up a bought-in person: what it wears is fitted onto
 * its body.
 *
 * @module
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { FESTIVAL_WALKERS, type Walker } from "../lib/festival-people";
import { FESTIVAL_FLOOR } from "../lib/festival-scene";
import { PERSON, PERSON_FILES } from "../lib/person-model";
import { rigFigure } from "./person-figure";

/**
 * Where the skeleton puts a point of a (skinned) mesh.
 *
 * @param mesh - the mesh
 * @param i - the point's number
 * @returns where it is
 */
function placed(mesh: THREE.Mesh, i: number): THREE.Vector3 {
  const p = new THREE.Vector3().fromBufferAttribute(mesh.geometry.getAttribute("position"), i);
  if (mesh instanceof THREE.SkinnedMesh) {
    mesh.skeleton.update();
    mesh.applyBoneTransform(i, p);
  }
  return p.applyMatrix4(mesh.matrixWorld);
}

/** The materials of the shirt in the files (the men's chest is in the second). */
const SHIRTS = new Set(["Shirt", "Shirt2"]);

/** The waiters with a name badge. */
const BADGED = FESTIVAL_WALKERS.filter((w) => w.figure?.badge);

/**
 * A waiter's figure set up as in the scene, with its badge and its shirt.
 *
 * @param walker - the waiter
 * @returns the figure, its badge and its shirt's parts
 */
async function setUp(
  walker: Walker,
): Promise<{ rig: ReturnType<typeof rigFigure>; badge: THREE.Mesh; shirt: THREE.SkinnedMesh[] }> {
  // the badge's face is drawn on a canvas: none here
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => null }) } });
  if (!walker.figure) throw new Error("no figure");
  const bytes = readFileSync(join("public", PERSON_FILES[walker.figure.file]));
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await new Promise<GLTF>((resolve, reject) => new GLTFLoader().parse(data, "", resolve, reject));
  // the shirt's geometry (shared by the figure, whose materials are the scene's)
  const shirts = new Set<THREE.BufferGeometry>();
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.Mesh && SHIRTS.has((o.material as THREE.Material).name)) shirts.add(o.geometry);
  });
  const plain = new THREE.MeshBasicMaterial();
  const materials = new Proxy({}, { get: () => plain }) as Parameters<typeof rigFigure>[4];
  const rig = rigFigure(gltf, walker.figure, walker.arms, FESTIVAL_FLOOR, materials);
  const badges: THREE.Mesh[] = [];
  const shirt: THREE.SkinnedMesh[] = [];
  rig.root.traverse((o) => {
    if (o instanceof THREE.Mesh && o.geometry instanceof THREE.CircleGeometry) badges.push(o);
    if (o instanceof THREE.SkinnedMesh && shirts.has(o.geometry)) shirt.push(o);
  });
  expect(badges.length).toBe(1);
  return { rig, badge: badges[0], shirt };
}

/**
 * How far the badge is off the (skinned) shirt: for each of its points, how
 * far in front of the shirt straight behind it (where a line from the front
 * meets the shirt's triangles, the foremost); the least of these.
 *
 * @param shirt - the shirt's parts
 * @param badge - the badge
 * @returns the least gap (negative if a point is inside; Infinity if none is before the shirt)
 */
function badgeGap(shirt: readonly THREE.SkinnedMesh[], badge: THREE.Mesh): number {
  const triangles: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
  for (const part of shirt) {
    const index = part.geometry.getIndex();
    if (!index) continue;
    part.skeleton.update();
    const position = part.geometry.getAttribute("position");
    const skinned = new Map<number, THREE.Vector3>();
    const point = (i: number): THREE.Vector3 => {
      const known = skinned.get(i);
      if (known) return known;
      const p = part.applyBoneTransform(i, new THREE.Vector3().fromBufferAttribute(position, i));
      p.applyMatrix4(part.matrixWorld);
      skinned.set(i, p);
      return p;
    };
    for (let t = 0; t < index.count; t += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => point(index.getX(t + j)));
      triangles.push([a, b, c]);
    }
  }
  const reach = 100;
  const hit = new THREE.Vector3();
  let least = Infinity;
  for (let i = 0; i < badge.geometry.getAttribute("position").count; i++) {
    const at = placed(badge, i);
    const ray = new THREE.Ray(new THREE.Vector3(at.x, at.y, at.z + reach), new THREE.Vector3(0, 0, -1));
    let front = -Infinity;
    for (const [a, b, c] of triangles) if (ray.intersectTriangle(a, b, c, false, hit)) front = Math.max(front, hit.z);
    least = Math.min(least, at.z - front);
  }
  return least;
}

describe("person figure", () => {
  it.each(BADGED.map((w) => [w.figure?.badge, w] as const))(
    "pins %s's name badge on the chest, on the side wanted, just in front of the shirt",
    async (_, walker) => {
      const { rig, badge, shirt } = await setUp(walker);
      rig.root.updateMatrixWorld(true);
      const at = placed(badge, 0);
      // the left chest at +x, the right at -x
      expect(at.x * (walker.figure?.badgeOn === "right" ? -1 : 1)).toBeGreaterThan(0);
      // just before the shirt (cm, as the badge), none of it inside
      const gap = badgeGap(shirt, badge);
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThan(1.5);
      // facing forward, upright, as big as a badge: its rim's first point (to its right), its centre
      const rim = placed(badge, 1).sub(at);
      expect(rim.length()).toBeCloseTo(PERSON.badge.r, 1);
      expect(rim.x / rim.length()).toBeGreaterThan(0.95);
    },
  );

  it.each(BADGED.map((w) => [w.figure?.badge, w] as const))(
    "keeps %s's badge in front of the shirt while walking and standing",
    async (_, walker) => {
      const { rig, badge, shirt } = await setUp(walker);
      for (const [action, steps] of [
        [rig.walk, 8],
        [rig.idle, 8],
      ] as const) {
        rig.walk.setEffectiveWeight(action === rig.walk ? 1 : 0);
        rig.idle.setEffectiveWeight(action === rig.idle ? 1 : 0);
        for (let k = 0; k < steps; k++) {
          action.time = (action.getClip().duration * k) / steps;
          rig.mixer.update(0);
          rig.root.updateMatrixWorld(true);
          const gap = badgeGap(shirt, badge);
          expect(gap, `${action.getClip().name} ${k}`).toBeGreaterThan(0);
          expect(gap, `${action.getClip().name} ${k}`).toBeLessThan(2);
        }
      }
    },
  );
});
