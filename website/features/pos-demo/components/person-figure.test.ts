/**
 * Unit tests for setting up a bought-in person: what it wears is fitted onto
 * its body.
 *
 * @module
 */
import * as THREE from "three";
import { type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { partBounds } from "../lib/box-model";
import { FESTIVAL_FIGURE_REPEATS, FESTIVAL_MUSICIANS, FESTIVAL_WALKERS, type Walker } from "../lib/festival-people";
import { FESTIVAL_FLOOR } from "../lib/festival-scene";
import { part, repeat } from "../lib/festival-test-helpers";
import { armPose, PERSON, PERSON_BUILD, PERSON_FILES, type PersonBuild, type PersonFile } from "../lib/person-model";
import { loadModel } from "./model-test-helpers";
import { bakeFigure, placeFigure, rigFigure } from "./person-figure";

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
  return loadModel(PERSON_FILES[file]);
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

/**
 * How straight the band's jackets are cut, in the files' own space (arms
 * out along x, z up): the hem looked at beyond a little more than half the
 * front `opening`, the sleeves' ends on the arms (beyond `arm` from the
 * middle); all of the hem within `straight` of one height, each sleeve's end
 * within `square` across its arm.
 */
const UNIFORM_CUT = { opening: 0.12, arm: 1, straight: 0.01, square: 0.03 };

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
  const gltf = await load(walker.figure.file);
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
  it("bakes a posed figure into still shapes, one for each of the scene's materials, where its skin puts them", async () => {
    const guest = FESTIVAL_FIGURE_REPEATS.find((r) => r.sits);
    if (!guest) throw new Error("no guest sitting");
    // each of the scene's materials its own
    const own = new Map<PropertyKey, THREE.Material>();
    const materials = new Proxy(
      {},
      {
        get: (_, key) => {
          const known = own.get(key) ?? new THREE.MeshBasicMaterial();
          own.set(key, known);
          return known;
        },
      },
    ) as Parameters<typeof placeFigure>[3];
    const { root } = placeFigure(
      await load(guest.figure.file),
      guest.figure,
      { floor: FESTIVAL_FLOOR, sits: guest.sits, arms: guest.arms },
      materials,
    );
    const baked = bakeFigure(root);
    const dressed = new Set<THREE.Material>();
    let triangles = 0;
    root.traverse((o) => {
      if (!(o instanceof THREE.SkinnedMesh)) return;
      dressed.add(o.material as THREE.Material);
      triangles += (o.geometry.getIndex()?.count ?? 0) / 3;
    });
    expect(baked.map((b) => b.material).sort()).toEqual([...dressed].sort());
    expect(baked.reduce((sum, b) => sum + (b.geometry.getIndex()?.count ?? 0) / 3, 0)).toBe(triangles);
    // its points where the skeleton puts them, the normals of unit length
    const skinned = new THREE.Box3().setFromPoints(pointsOf(root, /./));
    const still = new THREE.Box3();
    for (const { geometry } of baked) {
      geometry.computeBoundingBox();
      if (geometry.boundingBox) still.union(geometry.boundingBox);
      const normal = geometry.getAttribute("normal");
      for (let i = 0; i < normal.count; i += 97) {
        expect(new THREE.Vector3().fromBufferAttribute(normal, i).length()).toBeCloseTo(1, 3);
      }
    }
    for (const end of ["min", "max"] as const) {
      expect(still[end].distanceTo(skinned[end])).toBeLessThan(0.01);
    }
    // sitting: the feet on the floor, the head well over the seat
    expect(still.min.y).toBeGreaterThan(FESTIVAL_FLOOR - 1);
    expect(still.max.y).toBeGreaterThan((guest.sits?.seat ?? 0) + 70);
  });

  it.each(["matthiasG", "steffenSax"] as const)(
    "draws %s helping in the tent as one of the staff, a template's body in their clothes, with his own head on it",
    async (file) => {
      const helper = FESTIVAL_FIGURE_REPEATS.find((r) => r.figure.head?.file === file);
      if (!helper?.figure.head) throw new Error(`${file} does not help`);
      const own = new Map<PropertyKey, THREE.Material>();
      const materials = new Proxy(
        {},
        {
          get: (_, key) => {
            const known = own.get(key) ?? new THREE.MeshBasicMaterial();
            own.set(key, known);
            return known;
          },
        },
      ) as Parameters<typeof placeFigure>[3];
      const place = { floor: FESTIVAL_FLOOR, arms: helper.arms };
      const body = await load(helper.figure.file);
      const { root } = placeFigure(body, helper.figure, place, materials, await load(file));
      const { root: plain } = placeFigure(body, { ...helper.figure, head: undefined }, place, materials);
      // by the part: where the points are that the head's bone moves most, and the others
      const pointsBy = (figure: THREE.Object3D): { head: Map<string, THREE.Vector3[]>; rest: Map<string, number> } => {
        const head = new Map<string, THREE.Vector3[]>();
        const rest = new Map<string, number>();
        figure.updateMatrixWorld(true);
        figure.traverse((o) => {
          if (!(o instanceof THREE.SkinnedMesh)) return;
          const { skinIndex, skinWeight } = o.geometry.attributes;
          const index = o.geometry.getIndex();
          if (!index) throw new Error("no index");
          for (const i of new Set<number>(Array.from(index.array as ArrayLike<number>))) {
            let main = 0;
            for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, main)) main = j;
            const part: string = o.userData.part;
            if (PERSON.headBones.test(o.skeleton.bones[skinIndex.getComponent(i, main)].name)) {
              head.set(part, [...(head.get(part) ?? []), placed(o, i)]);
            } else rest.set(part, (rest.get(part) ?? 0) + 1);
          }
        });
        return { head, rest };
      };
      const worn = pointsBy(root);
      const template = pointsBy(plain);
      // the body the template's, untouched: its shirt, its trousers, its arms
      for (const part of ["Shirt", "Pants", "Shoes"]) expect(worn.rest.get(part)).toBe(template.rest.get(part));
      expect(worn.rest.get("Jacket")).toBeUndefined();
      // the head his own: his file's glasses (the template wears none), a face and eyes
      expect(worn.head.get("Frame")?.length).toBeGreaterThan(100);
      expect(template.head.get("Frame")).toBeUndefined();
      expect(worn.head.get("Skin")?.length).toBeGreaterThan(300);
      expect(worn.head.get("Eyes")?.length).toBeGreaterThan(20);
      // and it sits where the template's head was: on the neck, as high and as far forward (a few cm)
      const middle = (points: THREE.Vector3[]): THREE.Vector3 =>
        new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
      const moved = middle(worn.head.get("Skin") ?? []).sub(middle(template.head.get("Skin") ?? []));
      expect(Math.abs(moved.x)).toBeLessThan(2);
      expect(Math.abs(moved.y)).toBeLessThan(4);
      expect(Math.abs(moved.z)).toBeLessThan(4);
      // baked still like the others: each of its points where the bones put it
      const baked = bakeFigure(root);
      expect(baked.some((b) => b.material === own.get("sumupWhite"))).toBe(true);
      expect(baked.some((b) => b.material === own.get("black"))).toBe(true);
    },
  );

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

  it.each([...new Set(FESTIVAL_MUSICIANS.map((m) => m.figure.file))])(
    "cuts %s's uniform jacket straight: its hem at one height, its sleeves square at the wrists",
    async (file) => {
      // the points (in the file's own space: x across, z up; arms out along x) of each part, by where they are
      const parts = new Map<string, Map<string, THREE.Vector3>>();
      (await load(file)).scene.traverse((o) => {
        if (!(o instanceof THREE.SkinnedMesh)) return;
        const position = o.geometry.getAttribute("position");
        const index = o.geometry.getIndex();
        const name = (o.material as THREE.Material).name;
        const points = parts.get(name) ?? new Map<string, THREE.Vector3>();
        parts.set(name, points);
        for (let k = 0; k < (index?.count ?? 0); k++) {
          const p = new THREE.Vector3().fromBufferAttribute(position, index?.getX(k) ?? k);
          points.set(
            p
              .toArray()
              .map((c) => c.toFixed(3))
              .join(),
            p,
          );
        }
      });
      const border = (a: string, b: string): THREE.Vector3[] => {
        const other = parts.get(b);
        return [...(parts.get(a) ?? new Map<string, THREE.Vector3>())].filter(([k]) => other?.has(k)).map(([, p]) => p);
      };
      const spread = (values: number[]): number => Math.max(...values) - Math.min(...values);
      // the hem: where the jacket meets the trousers, beside the front opening, all at one height
      const hem = border("Jacket", "Pants").filter((p) => Math.abs(p.x) > UNIFORM_CUT.opening);
      expect(hem.length).toBeGreaterThan(10);
      expect(spread(hem.map((p) => p.z))).toBeLessThan(UNIFORM_CUT.straight);
      // the sleeves' ends: where the jacket meets the hands, across each arm
      for (const side of [-1, 1]) {
        const cuff = border("Jacket", "Skin").filter((p) => side * p.x > UNIFORM_CUT.arm);
        expect(cuff.length, `side ${side}`).toBeGreaterThan(6);
        expect(spread(cuff.map((p) => p.x)), `side ${side}`).toBeLessThan(UNIFORM_CUT.square);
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
      const template = FESTIVAL_FIGURE_REPEATS.find((r) => r.figure.file === file);
      const figure = musician?.figure ?? template?.figure;
      const arms = musician ? armPose(musician.parts) : template?.arms;
      if (!figure || !arms) throw new Error(`${file} plays in the band or is a guest`);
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
