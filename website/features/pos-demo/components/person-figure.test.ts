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
import { partBounds } from "../lib/box-model";
import { FESTIVAL_MUSICIANS, FESTIVAL_WALKERS, type Walker } from "../lib/festival-people";
import { FESTIVAL_FLOOR } from "../lib/festival-scene";
import { part, repeat } from "../lib/festival-test-helpers";
import { armPose, PERSON, PERSON_BUILD, PERSON_FILES, type PersonBuild, type PersonFile } from "../lib/person-model";
import { placeFigure, rigFigure } from "./person-figure";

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

/**
 * Loads one of the people's files from the public folder.
 *
 * @param file - which
 * @returns the parsed glTF
 */
async function load(file: PersonFile): Promise<GLTF> {
  const bytes = readFileSync(join("public", PERSON_FILES[file]));
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return new Promise<GLTF>((resolve, reject) => new GLTFLoader().parse(data, "", resolve, reject));
}

/**
 * Where the skeleton puts the points of a figure that a bone mainly moves
 * (or, by their part's material in the file, of a part).
 *
 * @param root - the figure
 * @param which - the bones' names (a pattern), or the part's material
 * @returns the points
 */
function pointsOf(root: THREE.Object3D, which: RegExp | string): THREE.Vector3[] {
  root.updateMatrixWorld(true);
  const points: THREE.Vector3[] = [];
  root.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    if (typeof which === "string" && o.userData.part !== which) return;
    const { skinIndex, skinWeight } = o.geometry.attributes;
    const index = o.geometry.getIndex();
    const count = index ? index.count : o.geometry.getAttribute("position").count;
    const used = new Set(Array.from({ length: count }, (_, k) => (index ? index.getX(k) : k)));
    for (const i of used) {
      if (which instanceof RegExp) {
        let main = 0;
        for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, main)) main = j;
        if (!which.test(o.skeleton.bones[skinIndex.getComponent(i, main)].name)) continue;
      }
      points.push(placed(o, i));
    }
  });
  return points;
}

/** How far the eyes are over the lips (cm). */
const LIPS_TO_EYES = 7;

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

  it.each(["steffenSax", "robin", "alexander", "matthiasG", "guenter", "hans"] as const)(
    "rounds %s's bare head back over the forehead (nothing standing up from it)",
    async (file) => {
      const musician = FESTIVAL_MUSICIANS.find((m) => m.figure.file === file);
      if (!musician) throw new Error(`${file} plays in the band`);
      const plain = new THREE.MeshBasicMaterial();
      const materials = new Proxy({}, { get: () => plain }) as Parameters<typeof placeFigure>[3];
      const { root } = placeFigure(
        await load(file),
        musician.figure,
        { floor: 0, arms: armPose(musician.parts) },
        materials,
      );
      // the eyes about as far over the lips (the file's eyes' part has more in it)
      const lips = pointsOf(root, PERSON.sit.lips);
      const eyeHeight = lips.reduce((sum, p) => sum + p.y, 0) / lips.length + LIPS_TO_EYES;
      const skin = pointsOf(root, "Skin").filter((p) => Math.abs(p.x) < 4);
      const front = (from: number, to: number): number =>
        Math.max(...skin.filter((p) => p.y > eyeHeight + from && p.y < eyeHeight + to).map((p) => p.z));
      // the forehead high up well behind its front over the brows
      expect(front(2, 4) - front(12, 14)).toBeGreaterThan(3);
    },
  );

  it.each(Object.entries(PERSON_BUILD.people) as [PersonFile, PersonBuild][])(
    "builds %s's body as theirs: the waist as much wider or narrower, the belly further forward",
    async (file, shape) => {
      // the waist (the points the abdomen moves) in the file's own space: across (x), in front (-y)
      const waist = (gltf: GLTF): { across: number; front: number } => {
        let mesh: THREE.SkinnedMesh | undefined;
        gltf.scene.traverse((o) => {
          if (o instanceof THREE.SkinnedMesh && !mesh) mesh = o;
        });
        if (!mesh) throw new Error("no body");
        const { skinIndex, skinWeight, position } = mesh.geometry.attributes;
        const abdomen = mesh.skeleton.bones.findIndex((b) => b.name === "Abdomen");
        const xs: number[] = [];
        const ys: number[] = [];
        for (let i = 0; i < position.count; i++) {
          for (let j = 0; j < 4; j++) {
            if (skinIndex.getComponent(i, j) === abdomen && skinWeight.getComponent(i, j) > 0.6) {
              xs.push(position.getX(i));
              ys.push(position.getY(i));
            }
          }
        }
        return { across: Math.max(...xs) - Math.min(...xs), front: -Math.min(...ys) };
      };
      const before = waist(await load(file));
      const gltf = await load(file);
      const musician = FESTIVAL_MUSICIANS.find((m) => m.figure.file === file);
      if (!musician) throw new Error(`${file} plays in the band`);
      const { figure } = musician;
      const arms = armPose(musician.parts);
      const plain = new THREE.MeshBasicMaterial();
      const materials = new Proxy({}, { get: () => plain }) as Parameters<typeof placeFigure>[3];
      placeFigure(gltf, figure, { floor: 0, arms }, materials);
      // a second figure from the same file is not built again
      placeFigure(gltf, figure, { floor: 0, arms }, materials);
      const after = waist(gltf);
      // (where the arms and the legs also move the waist's sides, not quite all of it)
      const wider = (after.across / before.across - 1) / (shape.girth - 1);
      expect(wider).toBeGreaterThan(0.6);
      expect(wider).toBeLessThan(1.05);
      expect(after.front / before.front).toBeGreaterThan(shape.girth * (1 + shape.belly / 2) - 0.02);
      expect(after.front / before.front).toBeLessThan(shape.girth * (1 + shape.belly) + 0.03);
    },
  );

  it.each(FESTIVAL_MUSICIANS.map((m) => [m.figure.file, m] as const))(
    "places %s: sitting on the seat or standing, the feet on the floor, the hands and the mouth at the instrument",
    async (_, musician) => {
      const plain = new THREE.MeshBasicMaterial();
      const materials = new Proxy({}, { get: () => plain }) as Parameters<typeof placeFigure>[3];
      const arms = armPose(musician.parts);
      const { sits, mouth } = musician;
      const rig = placeFigure(
        await load(musician.figure.file),
        musician.figure,
        { floor: FESTIVAL_FLOOR, sits, arms, mouth },
        materials,
      );
      const { root, shift } = rig;
      const lowest = (points: THREE.Vector3[]): number => Math.min(...points.map((p) => p.y));
      // the feet on the floor
      expect(lowest(pointsOf(root, /^Foot/)) - FESTIVAL_FLOOR).toBeGreaterThan(-1);
      expect(lowest(pointsOf(root, /^Foot/)) - FESTIVAL_FLOOR).toBeLessThan(3);
      // flat on it, not on tiptoe: the ankles as low as standing (about 2 cm over the floor)
      for (const ankle of [PERSON.bones.legs.right[2], PERSON.bones.legs.left[2]]) {
        const y = root.getObjectByName(ankle)?.getWorldPosition(new THREE.Vector3()).y ?? Infinity;
        expect(y - FESTIVAL_FLOOR, ankle).toBeLessThan(3.5);
      }
      if (sits) {
        // the thighs resting on the seat (none of them in it)
        const onSeat = pointsOf(root, /^UpperLeg/).filter((p) => Math.abs(p.z) < 15);
        expect(lowest(onSeat) - sits.seat).toBeGreaterThan(-1.5);
        expect(lowest(onSeat) - sits.seat).toBeLessThan(2.5);
      } else {
        // standing upright: the hips high over the feet, the head at its height
        const top = Math.max(...pointsOf(root, /^Head/).map((p) => p.y));
        expect(top - FESTIVAL_FLOOR).toBeCloseTo(PERSON.height[musician.figure.file], -1);
        expect(lowest(pointsOf(root, /^UpperLeg/)) - FESTIVAL_FLOOR).toBeGreaterThan(40);
      }
      if (sits?.back !== undefined) {
        // the back in front of the chair's back, the knees over its front
        const seat = partBounds(part("stage-chair-seat", repeat("stage-chair").parts));
        const trunk = pointsOf(root, /^(Hips|Abdomen|Torso)/).filter((p) => p.y > sits.seat + 5);
        expect(Math.min(...trunk.map((p) => p.z))).toBeGreaterThan(sits.back - 1);
        expect(Math.max(...pointsOf(root, /^UpperLeg/).map((p) => p.z))).toBeGreaterThan(seat.max.z - 5);
        // the thighs over the seat's front edge, not in it
        const edge = pointsOf(root, /^UpperLeg/).filter((p) => p.z > seat.max.z - 4 && p.z < seat.max.z);
        expect(lowest(edge) - sits.seat).toBeGreaterThan(-1.5);
      }
      if (mouth) {
        // the instrument moved up to the mouth (the figures are taller than the simple shapes), hardly sideways
        expect(shift.y).toBeGreaterThan(0);
        expect(shift.y).toBeLessThan(30);
        expect(Math.abs(shift.x)).toBeLessThan(3);
        expect(Math.abs(shift.z)).toBeLessThan(10);
        // the mouthpiece at the lips, a little in front of them
        const lips = pointsOf(root, "Lips");
        const middle = lips.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(lips.length);
        const moved = new THREE.Vector3(mouth.x, mouth.y, mouth.z).add(shift);
        expect(moved.distanceTo(middle)).toBeLessThan(3);
        expect(moved.z).toBeGreaterThan(middle.z);
      } else {
        // the sticks, the mallets, the cymbals, the baton stay where they are
        expect(shift.length()).toBe(0);
      }
      // the hands' middles (between the wrist and the fingers' tips) where the drawn hands are (moved with the
      // instrument)
      rig.arms.forEach((bones, k) => {
        const wrist = bones[2].getWorldPosition(new THREE.Vector3());
        const tips = root.getObjectByName(PERSON.bones.fingers[k])?.getWorldPosition(new THREE.Vector3());
        if (!tips) throw new Error("no fingers");
        const hand = new THREE.Vector3(arms[k].hand.x, arms[k].hand.y, arms[k].hand.z).add(shift);
        expect(wrist.add(tips).multiplyScalar(0.5).distanceTo(hand), `arm ${k + 1}`).toBeLessThan(2.5);
      });
    },
  );
});
