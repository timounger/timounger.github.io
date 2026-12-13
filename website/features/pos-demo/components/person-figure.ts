/**
 * A bought-in person (see {@link PERSON_FILES}) set up to walk a round in the
 * festival tent: dressed in the scene's materials, its walk played as far as
 * it has walked, standing idle at its stops, and its arms bent into the
 * scene's poses (carrying, at the register) on top of the animation.
 *
 * @module
 */
import * as THREE from "three";
import { type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { type BoxMaterial, type BoxPart, type Vec3 } from "../lib/box-model";
import {
  apronSheet,
  armPose,
  type ArmPose,
  gaitTime,
  PERSON,
  PERSON_BUILD,
  type PersonBuild,
  type PersonFigure,
  type PersonFile,
  twoBoneElbow,
} from "../lib/person-model";

/** A figure ready to move: its root (placed in the walker's body), animation and arms. */
export interface FigureRig {
  /** The figure, scaled into the scene, standing on the floor. */
  root: THREE.Object3D;
  /** Plays its clips. */
  mixer: THREE.AnimationMixer;
  /** Its walk and its standing idle. */
  walk: THREE.AnimationAction;
  idle: THREE.AnimationAction;
  /** The file's units to the scene's. */
  scale: number;
  /** The right and the left arm's bones, shoulder to wrist. */
  arms: [THREE.Bone[], THREE.Bone[]];
  /** The arms in each pose (but hanging down: the animation's), as seen from the walker. */
  poses: Map<string, [ArmPose, ArmPose]>;
  /** What it made for itself and must give back (its badge's texture and material). */
  owned: { dispose(): void }[];
}

/**
 * Sets a figure up from its loaded file.
 *
 * @param gltf - the loaded file (shared: the figure is a copy)
 * @param figure - which and how dressed
 * @param arms - the walker's drawn arms in each pose
 * @param floor - the floor's height
 * @param materials - the scene's materials
 * @returns the figure
 */
export function rigFigure(
  gltf: GLTF,
  figure: PersonFigure,
  arms: Partial<Record<string, readonly BoxPart[]>>,
  floor: number,
  materials: Record<BoxMaterial, THREE.Material>,
): FigureRig {
  const { root, scale, clip, bones } = dressed(gltf, figure, materials);
  root.position.y = floor;
  const mixer = new THREE.AnimationMixer(root);
  const walk = mixer.clipAction(clip(PERSON.clips.walk));
  const idle = mixer.clipAction(clip(PERSON.clips.idle));
  for (const action of [walk, idle]) action.play();
  const rig: FigureRig = {
    root,
    mixer,
    walk,
    idle,
    scale,
    arms: [bones(PERSON.bones.right), bones(PERSON.bones.left)],
    poses: new Map(
      Object.entries(arms).flatMap(([pose, parts]) => (parts && pose !== "down" ? [[pose, armPose(parts)]] : [])),
    ),
    owned: [],
  };
  addBand(rig, materials.black);
  if (figure.apron) addApron(rig, materials[figure.apron]);
  if (figure.badge) addBadge(rig, figure.badge, figure.badgeOn ?? "left");
  return rig;
}

/**
 * A copy of a figure's file, scaled into the scene and dressed in its materials.
 *
 * @param gltf - the loaded file (shared)
 * @param figure - which and how dressed
 * @param materials - the scene's materials
 * @param head - the loaded file of the head it wears instead of its own (see `PersonFigure.head`)
 * @returns the copy, its scale, its clips and its bones by name
 */
function dressed(
  gltf: GLTF,
  figure: PersonFigure,
  materials: Record<BoxMaterial, THREE.Material>,
  head?: GLTF,
): {
  root: THREE.Object3D;
  scale: number;
  clip: (name: string) => THREE.AnimationClip;
  bones: (names: readonly string[]) => THREE.Bone[];
} {
  neatCollar(gltf);
  build(gltf, figure.file);
  const root = cloneSkinned(gltf.scene);
  const scale = PERSON.height[figure.file] / PERSON.top[figure.file];
  root.scale.setScalar(scale);
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const dress = (m: THREE.Material): THREE.Material => materials[figure.dress[m.name] ?? "black"];
    // what it was in the file (the parts are one per material), to know the body from the hair and the jewelry
    o.userData.part = ([o.material].flat() as THREE.Material[])[0].name;
    o.material = Array.isArray(o.material) ? o.material.map(dress) : dress(o.material);
    o.castShadow = true;
    // skinned: its bounds do not follow the bones
    o.frustumCulled = false;
  });
  if (figure.head && head) putHeadOn(root, head, figure.head.dress, materials);
  return {
    root,
    scale,
    clip: (name) => {
      const found = gltf.animations.find((a) => a.name === name);
      if (!found) throw new Error(`${figure.file}: no ${name}`);
      return found;
    },
    bones: (names) =>
      names.map((name) => {
        const bone = root.getObjectByName(name);
        if (!(bone instanceof THREE.Bone)) throw new Error(`${figure.file}: no ${name}`);
        return bone;
      }),
  };
}

/**
 * Puts another file's head on a figure: the figure's own head (all that its
 * head's bone alone moves: face, hair, glasses) is taken off, the other
 * file's set in its place, moved by the figure's head bone.
 *
 * @param root - the figure
 * @param from - the loaded file the head is taken from (shared, left as it is)
 * @param dress - the scene's material for each of that file's materials (by name)
 * @param materials - the scene's materials
 */
function putHeadOn(
  root: THREE.Object3D,
  from: GLTF,
  dress: Readonly<Record<string, BoxMaterial>>,
  materials: Record<BoxMaterial, THREE.Material>,
): void {
  const body = skinnedOf(root);
  for (const part of body) {
    const kept = trianglesOf(part).filter((corners) => !isHead(part, corners));
    part.geometry = part.geometry.clone();
    part.geometry.setIndex(kept.flat());
    if (kept.length === 0) part.removeFromParent();
  }
  from.scene.updateMatrixWorld(true);
  const [onto] = body;
  const neck = headBone(onto);
  for (const part of skinnedOf(from.scene)) {
    const taken = trianglesOf(part).filter((corners) => isHead(part, corners));
    if (taken.length === 0) continue;
    // from where the other file draws its head to where this figure's is drawn (both before the bones move them)
    const across = onto.bindMatrixInverse
      .clone()
      .multiply(onto.skeleton.boneInverses[neck].clone().invert())
      .multiply(part.skeleton.boneInverses[headBone(part)])
      .multiply(part.bindMatrix);
    const turned = new THREE.Matrix3().getNormalMatrix(across);
    const points = [...new Set(taken.flat())];
    const place = new Map(points.map((i, k) => [i, k]));
    const position = new Float32Array(points.length * ITEM_SIZE.xyz);
    const normal = new Float32Array(points.length * ITEM_SIZE.xyz);
    const skinIndex = new Uint16Array(points.length * ITEM_SIZE.four);
    const skinWeight = new Float32Array(points.length * ITEM_SIZE.four);
    const p = new THREE.Vector3();
    points.forEach((i, k) => {
      p.fromBufferAttribute(part.geometry.getAttribute("position"), i)
        .applyMatrix4(across)
        .toArray(position, k * ITEM_SIZE.xyz);
      p.fromBufferAttribute(part.geometry.getAttribute("normal"), i)
        .applyMatrix3(turned)
        .normalize()
        .toArray(normal, k * ITEM_SIZE.xyz);
      // the head's bone alone moves it
      skinIndex[k * ITEM_SIZE.four] = neck;
      skinWeight[k * ITEM_SIZE.four] = 1;
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(position, ITEM_SIZE.xyz));
    geometry.setAttribute("normal", new THREE.BufferAttribute(normal, ITEM_SIZE.xyz));
    geometry.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, ITEM_SIZE.four));
    geometry.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, ITEM_SIZE.four));
    geometry.setIndex(taken.flat().map((i) => place.get(i) ?? 0));
    const name = ([part.material].flat() as THREE.Material[])[0].name;
    const worn = new THREE.SkinnedMesh(geometry, materials[dress[name] ?? "black"]);
    worn.position.copy(onto.position);
    worn.quaternion.copy(onto.quaternion);
    worn.scale.copy(onto.scale);
    worn.castShadow = true;
    worn.frustumCulled = false;
    worn.userData.part = name;
    onto.parent?.add(worn);
    worn.bind(onto.skeleton, onto.bindMatrix);
  }
}

/**
 * A figure's skinned parts.
 *
 * @param root - the figure
 * @returns the parts
 */
function skinnedOf(root: THREE.Object3D): THREE.SkinnedMesh[] {
  const parts: THREE.SkinnedMesh[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) parts.push(o);
  });
  return parts;
}

/**
 * A part's triangles.
 *
 * @param part - the part
 * @returns each triangle's corners (its points' numbers)
 */
function trianglesOf(part: THREE.SkinnedMesh): number[][] {
  const index = part.geometry.getIndex();
  const count = index ? index.count : part.geometry.getAttribute("position").count;
  const corner = (k: number): number => (index ? index.getX(k) : k);
  return Array.from({ length: count / ITEM_SIZE.xyz }, (_, t) => [
    corner(t * ITEM_SIZE.xyz),
    corner(t * ITEM_SIZE.xyz + 1),
    corner(t * ITEM_SIZE.xyz + 2),
  ]);
}

/**
 * Whether a triangle is the head's: the head's bone moves each of its corners most.
 *
 * @param part - the part the triangle is of
 * @param corners - the triangle's corners
 * @returns whether it is
 */
function isHead(part: THREE.SkinnedMesh, corners: readonly number[]): boolean {
  return corners.every((i) => PERSON.headBones.test(mainBone(part, i)));
}

/**
 * Which of a part's bones the head's is.
 *
 * @param part - the part
 * @returns the bone's number in the part's skeleton
 */
function headBone(part: THREE.SkinnedMesh): number {
  const k = part.skeleton.bones.findIndex((bone) => bone.name === PERSON.bones.head);
  if (k < 0) throw new Error(`no ${PERSON.bones.head}`);
  return k;
}

/**
 * The bone that moves a point of a part most.
 *
 * @param part - the part
 * @param i - which of its points
 * @returns the bone's name
 */
function mainBone(part: THREE.SkinnedMesh, i: number): string {
  const { skinIndex, skinWeight } = part.geometry.attributes;
  let main = 0;
  for (let j = 1; j < ITEM_SIZE.four; j++) {
    if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, main)) main = j;
  }
  return part.skeleton.bones[skinIndex.getComponent(i, main)].name;
}

/** The loaded files whose collar is already neat. */
const NEAT = new WeakSet<GLTF>();

/**
 * Makes a uniform's collar neat, once (a file without a vest has none): the
 * neck's lower rim, which the file lets stand out over the collar in jags,
 * drawn in under it; the shirt's collar, which the file lets the vest stick
 * through, brought forward before it (the cords on it with it); the
 * jacket's collar, which the file lets the neck come through in jags, a
 * little looser round it, and the jags of its own rim there cut down.
 *
 * @param gltf - the loaded file (changed)
 */
function neatCollar(gltf: GLTF): void {
  const parts = new Map(
    skinnedOf(gltf.scene).map((part) => [([part.material].flat() as THREE.Material[])[0].name, part]),
  );
  const { collar } = PERSON;
  const neck = parts.get(collar.neck);
  const shirt = parts.get(collar.shirt);
  if (neck && shirt && parts.has(collar.vest) && !NEAT.has(gltf)) {
    NEAT.add(gltf);
    const position = neck.geometry.getAttribute("position");
    const pointsOfPart = (part: THREE.SkinnedMesh): number[] => [...new Set(trianglesOf(part).flat())];
    // (the points as the file's scene stands them up: upright along y, facing +z)
    gltf.scene.updateMatrixWorld(true);
    const back = neck.matrixWorld.clone().invert();
    const at = (i: number): THREE.Vector3 =>
      new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(neck.matrixWorld);
    const put = (i: number, p: THREE.Vector3): void => {
      p.applyMatrix4(back);
      position.setXYZ(i, p.x, p.y, p.z);
    };
    // the neck's rim: the skin the trunk's bones move
    const trunk: readonly string[] = PERSON_BUILD.bones.trunk;
    const rim = pointsOfPart(neck).filter((i) => trunk.includes(mainBone(neck, i)));
    const middle = rim.reduce((sum, i) => sum.add(at(i)), new THREE.Vector3()).divideScalar(Math.max(rim.length, 1));
    // (how far a point is from the upright line through the rim's middle)
    const out = (p: THREE.Vector3): number => Math.hypot(p.x - middle.x, p.z - middle.z);
    const wide = rim.reduce((sum, i) => sum + out(at(i)), 0) / Math.max(rim.length, 1);
    const widened = (p: THREE.Vector3, by: number): THREE.Vector3 =>
      p.set(middle.x + (p.x - middle.x) * by, p.y, middle.z + (p.z - middle.z) * by);
    for (const i of rim) put(i, widened(at(i), collar.tuck));
    // the jacket's collar a little looser round the neck (from the rim's height up, more the higher): the neck
    // does not come through it in jags
    const jacket = parts.get(collar.jacket);
    const atNeck = (p: THREE.Vector3): number =>
      out(p) < collar.reach * wide ? THREE.MathUtils.clamp((p.y - middle.y) / (collar.fade * wide) + 1, 0, 1) : 0;
    for (const i of jacket ? pointsOfPart(jacket) : []) {
      const p = at(i);
      if (atNeck(p) > 0) put(i, widened(p, 1 + (collar.loose - 1) * atNeck(p)));
    }
    // and its rim there evened out: a point standing up over those beside it along the rim comes down to them
    const edge = jacket ? openEdges(jacket) : new Map<number, number[]>();
    const height = new Map([...edge.keys()].filter((i) => atNeck(at(i)) > 0).map((i) => [i, at(i).y]));
    for (let pass = 0; pass < collar.passes; pass++) {
      const before = new Map(height);
      for (const [i, y] of before) {
        const beside = (edge.get(i) ?? []).map((k) => before.get(k) ?? y);
        height.set(i, Math.min(y, mean(beside)));
      }
    }
    // (a point the file holds more than once: each of them)
    const twins = jacket ? twinsOf(jacket) : new Map<number, number[]>();
    for (const [i, y] of height) {
      for (const k of twins.get(i) ?? []) put(k, at(k).setY(y));
    }
    // the shirt's collar before the vest, what lies on it (the cords, their clasp) with it: as far down as the
    // collar reaches, less and less below it (the cords' ends at the belly stay where they are)
    const outline = new THREE.Box3().setFromPoints(pointsOfPart(shirt).map(at));
    const tall = outline.max.y - outline.min.y;
    for (const name of [collar.shirt, ...collar.onShirt]) {
      const part = parts.get(name);
      for (const i of part ? pointsOfPart(part) : []) {
        const p = at(i);
        const share = THREE.MathUtils.clamp((p.y - outline.min.y) / (collar.fade * tall) + 1, 0, 1);
        put(i, p.setZ(p.z + collar.lift * tall * share));
      }
    }
    position.needsUpdate = true;
  }
}

/**
 * The points of a part the file holds more than once (at the same place, for a seam in its shading).
 *
 * @param part - the part
 * @returns for the first of each such points: all of them (itself too)
 */
function twinsOf(part: THREE.SkinnedMesh): Map<number, number[]> {
  const position = part.geometry.getAttribute("position");
  const first = new Map<string, number>();
  const twins = new Map<number, number[]>();
  for (const i of new Set(trianglesOf(part).flat())) {
    const place = `${position.getX(i)},${position.getY(i)},${position.getZ(i)}`;
    const one = first.get(place) ?? i;
    first.set(place, one);
    twins.set(one, [...(twins.get(one) ?? []), i]);
  }
  return twins;
}

/**
 * A part's open edges (its rims: the edges only one triangle has), by their
 * points (of points the file holds more than once, the first).
 *
 * @param part - the part
 * @returns for each point on a rim: the points beside it along the rim
 */
function openEdges(part: THREE.SkinnedMesh): Map<number, number[]> {
  const one = new Map<number, number>();
  for (const [first, all] of twinsOf(part)) for (const i of all) one.set(i, first);
  const count = new Map<string, number>();
  for (const corners of trianglesOf(part)) {
    const [a, b, c] = corners.map((i) => one.get(i) ?? i);
    for (const [from, to] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const edge = `${Math.min(from, to)}-${Math.max(from, to)}`;
      count.set(edge, (count.get(edge) ?? 0) + 1);
    }
  }
  const beside = new Map<number, number[]>();
  for (const [edge, times] of count) {
    const [from, to] = edge.split("-").map(Number);
    if (times === 1 && from !== to) {
      beside.set(from, [...(beside.get(from) ?? []), to]);
      beside.set(to, [...(beside.get(to) ?? []), from]);
    }
  }
  return beside;
}

/**
 * The mean of some numbers.
 *
 * @param values - the numbers
 * @returns their mean
 */
function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** The loaded files already built as their people (each file is one person's). */
const BUILT = new WeakSet<GLTF>();

/**
 * Builds a loaded file's body as its person's (see {@link PERSON_BUILD}),
 * once: the points the trunk's bones move pushed out from the upright line
 * through them (wider or narrower; the back only by a share), the belly's
 * forward, the thighs' out from
 * their bones; all its parts alike (the clothes with the skin), in the file's
 * own space before the bones move it (upright along z, facing -y).
 *
 * @param gltf - the loaded file (changed)
 * @param file - which
 */
function build(gltf: GLTF, file: PersonFile): void {
  const people: Partial<Record<PersonFile, PersonBuild>> = PERSON_BUILD.people;
  const shape = people[file];
  if (!shape || BUILT.has(gltf)) return;
  BUILT.add(gltf);
  const { bones, hipsShare, thigh, back } = PERSON_BUILD;
  const done = new Set<THREE.BufferAttribute | THREE.InterleavedBufferAttribute>();
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    const position = o.geometry.getAttribute("position");
    if (done.has(position)) return;
    done.add(position);
    const { skinIndex, skinWeight } = o.geometry.attributes;
    // the bones where the skin is bound to them
    const names = o.skeleton.bones.map((b) => b.name);
    const bound = o.skeleton.boneInverses.map((m) => new THREE.Vector3().setFromMatrixPosition(m.clone().invert()));
    const index = (name: string): number => names.indexOf(name);
    const trunk = new Set(bones.trunk.map(index));
    const thighs = bones.thighs.map(([from, to]) => ({
      id: index(from),
      from: bound[index(from)],
      to: bound[index(to)],
    }));
    const p = new THREE.Vector3();
    const out = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i);
      out.set(0, 0, 0);
      let inTrunk = 0;
      let belly = 0;
      const axis = new THREE.Vector3();
      for (let j = 0; j < skinIndex.itemSize; j++) {
        const bone = skinIndex.getComponent(i, j);
        const weight = skinWeight.getComponent(i, j);
        if (trunk.has(bone)) {
          inTrunk += weight;
          axis.addScaledVector(bound[bone], weight);
        }
        if (names[bone] === bones.belly) belly += weight;
        if (names[bone] === bones.hips) belly += weight * hipsShare;
        const leg = thighs.find((t) => t.id === bone);
        if (leg) {
          // out from the thigh's bone
          const along = leg.to.clone().sub(leg.from);
          const on = leg.from.clone().addScaledVector(along, p.clone().sub(leg.from).dot(along) / along.lengthSq());
          out.addScaledVector(p.clone().sub(on), (shape.girth - 1) * thigh * weight);
        }
      }
      if (inTrunk > 0) {
        // out from the upright line through the trunk's bones, the belly further forward
        axis.divideScalar(inTrunk);
        const off = new THREE.Vector3(p.x - axis.x, p.y - axis.y, 0);
        // the back hardly (against the chair's back as before)
        const grow = (shape.girth - 1) * inTrunk;
        out.x += off.x * grow;
        out.y += off.y * grow * (off.y > 0 ? back : 1);
        if (off.y < 0) out.y += off.y * shape.belly * Math.min(belly / inTrunk, 1);
      }
      position.setXYZ(i, p.x + out.x, p.y + out.y, p.z + out.z);
    }
    position.needsUpdate = true;
  });
}

/** Where a figure of the band plays, round its place (facing +z): sitting or standing. */
export interface PlayerPlace {
  /** The floor's height. */
  floor: number;
  /** Sitting: the seat's top and the front of the chair's back (a stool has none); standing: none. */
  sits?: { seat: number; back?: number };
  /** The right and the left arm holding what it plays (elbow and hand). */
  arms: [ArmPose, ArmPose];
  /** The instrument's mouthpiece (none: it blows nothing). */
  mouth?: Vec3;
}

/** A figure of the band, playing: its root (placed round its place), its arms, how far its instrument is moved. */
export interface PlayerRig {
  /** The figure at its place. */
  root: THREE.Object3D;
  /** The right and the left arm's bones, shoulder to wrist. */
  arms: [THREE.Bone[], THREE.Bone[]];
  /** How far the instrument is moved to come to the figure's mouth (its hands with it). */
  shift: THREE.Vector3;
}

/**
 * Sets a figure of the band up playing (still: posed once): sitting (its sit
 * clip, its hips on the seat, its legs bent down so its feet stand on the
 * floor) or standing (its idle clip's start); its arms reaching for what it
 * plays, an instrument it blows moved to its mouth.
 *
 * @param gltf - the loaded file (shared: the figure is a copy)
 * @param figure - which and how dressed
 * @param place - where it sits or stands and how it holds what it plays
 * @param materials - the scene's materials
 * @param head - the loaded file of the head it wears instead of its own (see `PersonFigure.head`)
 * @returns the figure and how far the instrument is to be moved
 */
export function placeFigure(
  gltf: GLTF,
  figure: PersonFigure,
  place: PlayerPlace,
  materials: Record<BoxMaterial, THREE.Material>,
  head?: GLTF,
): PlayerRig {
  const { root, clip, bones } = dressed(gltf, figure, materials, head);
  const { sit } = PERSON;
  const mixer = new THREE.AnimationMixer(root);
  const action = mixer.clipAction(clip(place.sits ? PERSON.clips.sit : PERSON.clips.idle));
  action.play();
  action.time = place.sits ? sit.at : 0;
  mixer.update(0);
  root.position.y = place.floor;
  if (place.sits) sitDown(root, bones, place.floor, place.sits);
  root.updateMatrixWorld(true);
  // the instrument moved to the mouth: the mouthpiece a little in front of the lips
  const shift = new THREE.Vector3();
  if (place.mouth) {
    const mouth = placed(pointsOf(root, sit.lips));
    shift
      .add(mouth.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(mouth.length))
      .add(new THREE.Vector3(0, 0, sit.mouth))
      .sub(new THREE.Vector3(place.mouth.x, place.mouth.y, place.mouth.z));
  }
  const arms: [THREE.Bone[], THREE.Bone[]] = [bones(PERSON.bones.right), bones(PERSON.bones.left)];
  // (the tips are ends, not bones)
  const tips = PERSON.bones.fingers.map((name) => {
    const end = root.getObjectByName(name);
    if (!end) throw new Error(`${figure.file}: no ${name}`);
    return end;
  });
  arms.forEach((arm, k) => {
    const moved = (q: Vec3): THREE.Vector3 => new THREE.Vector3(q.x, q.y, q.z).add(shift);
    const hand = moved(place.arms[k].hand);
    const elbow = moved(place.arms[k].elbow);
    // the hand's middle (halfway from the wrist to the fingers' tips, carried by the forearm) at the drawn hand
    bend(arm, hand, elbow, () =>
      arm[2].getWorldPosition(new THREE.Vector3()).add(tips[k].getWorldPosition(new THREE.Vector3())).divideScalar(2),
    );
  });
  return { root, arms, shift };
}

/** A still shape baked from a posed figure, in one of the scene's materials. */
export interface BakedPart {
  /** The scene's material. */
  material: THREE.Material;
  /** Its points (and normals), as seen from the figure's place. */
  geometry: THREE.BufferGeometry;
}

/** How far along its normal (in the file's units) a point is moved to see which way the skin turns it. */
const NORMAL_STEP = 0.1;

/**
 * Bakes a posed figure (placed once, not moving) into still shapes, one for
 * each of the scene's materials it wears: each point where its skeleton puts
 * it, as seen from the figure's place, its normal turned alike; so many
 * people alike can be drawn as copies of a few shapes.
 *
 * @param root - the figure, posed (see {@link placeFigure})
 * @returns its shapes, by material
 */
export function bakeFigure(root: THREE.Object3D): BakedPart[] {
  root.updateMatrixWorld(true);
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  root.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    if (Array.isArray(o.material)) throw new Error("a figure's part in more than one material");
    o.skeleton.update();
    const { geometry } = o;
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const points = new Float32Array(position.count * ITEM_SIZE.xyz);
    const normals = new Float32Array(position.count * ITEM_SIZE.xyz);
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i);
      // a point a little out along the normal, moved by the bones alike: the normal is the way to it
      n.fromBufferAttribute(normal, i).multiplyScalar(NORMAL_STEP).add(p);
      o.applyBoneTransform(i, p).applyMatrix4(o.matrixWorld);
      o.applyBoneTransform(i, n).applyMatrix4(o.matrixWorld);
      n.sub(p).normalize();
      p.toArray(points, i * ITEM_SIZE.xyz);
      n.toArray(normals, i * ITEM_SIZE.xyz);
    }
    const still = new THREE.BufferGeometry();
    still.setAttribute("position", new THREE.BufferAttribute(points, ITEM_SIZE.xyz));
    still.setAttribute("normal", new THREE.BufferAttribute(normals, ITEM_SIZE.xyz));
    const index = geometry.getIndex();
    if (index) still.setIndex(index.clone());
    byMaterial.set(o.material, [...(byMaterial.get(o.material) ?? []), still]);
  });
  return [...byMaterial].map(([material, shapes]) => {
    if (shapes.length === 1) return { material, geometry: shapes[0] };
    const geometry = mergeGeometries(shapes);
    for (const shape of shapes) shape.dispose();
    return { material, geometry };
  });
}

/**
 * Puts a figure (sitting as its clip does, on the floor) on the seat: lifted so
 * its thighs lie on it, moved so its back is just before the chair's (on a
 * stool, its hips over the middle); legs too short to reach the floor: it
 * sits further forward, its thighs sloping down over the seat's edge; its
 * shins swung forward to bring the feet down again, and as far as they still
 * do not reach the floor, standing on tiptoe.
 *
 * @param root - the figure
 * @param bones - its bones by name
 * @param floor - the floor's height
 * @param seat - the seat's top and the chair's back
 * @param seat.seat - the seat's top
 * @param seat.back - the front of the chair's back (none: a stool)
 */
function sitDown(
  root: THREE.Object3D,
  bones: (names: readonly string[]) => THREE.Bone[],
  floor: number,
  seat: { seat: number; back?: number },
): void {
  const { sit } = PERSON;
  root.updateMatrixWorld(true);
  const [hips] = bones([PERSON.bones.hips]);
  const legs = [bones(PERSON.bones.legs.right), bones(PERSON.bones.legs.left)];
  const at = (bone: THREE.Object3D): THREE.Vector3 => bone.getWorldPosition(new THREE.Vector3());
  const before = at(hips);
  const thighs = Math.min(...placed(pointsOf(root, /^UpperLeg/)).map((p) => p.y));
  const back = Math.min(
    ...placed(pointsOf(root, /^(Hips|Abdomen|Torso)/))
      .filter((p) => p.y > thighs + sit.above)
      .map((p) => p.z),
  );
  const move = new THREE.Vector3(
    -before.x,
    seat.seat + sit.on - thighs,
    seat.back === undefined ? -before.z : seat.back + sit.back - back,
  );
  const feet = legs.map(([, , foot]) => ({
    height: at(foot).y,
    turn: foot.getWorldQuaternion(new THREE.Quaternion()),
    points: pointsOf(root, new RegExp(`^${foot.name}`)),
  }));
  // the shins' lengths (the feet are not carried by them: they stay where the clip puts them unless moved)
  const shins = legs.map(([, shin, foot]) => at(foot).distanceTo(at(shin)));
  root.position.add(move);
  root.updateMatrixWorld(true);
  // too short to reach the floor from the seat: sitting further forward, the thighs sloping down over its edge
  const short = Math.max(...legs.map(([, shin], k) => at(shin).y - feet[k].height - shins[k]));
  if (short > 0) {
    root.position.z += short * sit.forward;
    root.updateMatrixWorld(true);
  }
  legs.forEach(([thigh, shin, foot], k) => {
    if (short > 0) {
      // the thigh turned down about the hip, the knee as much lower
      const hip = at(thigh);
      const bent = at(shin).sub(hip);
      const level = Math.hypot(bent.x, bent.z);
      const y = bent.y - Math.min(short, bent.y + bent.length());
      const outward = Math.sqrt(Math.max(bent.lengthSq() - y * y, 0)) / (level || 1);
      aim(thigh, at(shin), new THREE.Vector3(bent.x * outward, y, bent.z * outward).add(hip));
    }
    // the ankle down to its height on the floor, the shin swung forward to it (straight down if it does not reach)
    const knee = at(shin);
    const now = at(foot);
    const long = shins[k];
    const down = Math.min(long, knee.y - feet[k].height);
    const ahead = new THREE.Vector3(now.x - knee.x, 0, now.z - knee.z);
    if (ahead.lengthSq() === 0) ahead.set(0, 0, 1);
    const ankle = ahead
      .setLength(Math.sqrt(long * long - down * down))
      .add(knee)
      .setY(knee.y - down);
    aim(shin, now.clone(), ankle.clone());
    foot.position.copy(foot.parent ? foot.parent.worldToLocal(ankle.clone()) : ankle);
    foot.updateMatrixWorld(true);
    // the foot as it was, its toes turned down (about the figure's side to side) until they touch the floor
    const parent = foot.parent?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion();
    const pointed = (angle: number): number => {
      const toes = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle);
      foot.quaternion.copy(parent.clone().invert().multiply(toes.multiply(feet[k].turn)));
      foot.updateMatrixWorld(true);
      return Math.min(...placed(feet[k].points).map((p) => p.y)) - floor;
    };
    let flat = 0;
    let steep: number = sit.tiptoe;
    if (pointed(flat) <= sit.on) return;
    for (let step = 0; step < sit.steps; step++) {
      const middle = (flat + steep) / 2;
      if (pointed(middle) > sit.on) flat = middle;
      else steep = middle;
    }
    pointed(steep);
  });
}

/** A point of a skinned part: the part and the point's number. */
interface SkinPoint {
  /** The part. */
  mesh: THREE.SkinnedMesh;
  /** The point's number. */
  i: number;
}

/**
 * A figure's points that a bone mainly moves, or those of a part.
 *
 * @param root - the figure
 * @param which - the bones' names (a pattern), or the part's material in the file
 * @returns the points
 */
function pointsOf(root: THREE.Object3D, which: RegExp | string): SkinPoint[] {
  const points: SkinPoint[] = [];
  root.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    if (typeof which === "string" && o.userData.part !== which) return;
    const { position, skinIndex, skinWeight } = o.geometry.attributes;
    const index = o.geometry.getIndex();
    // the points its triangles use (the parts share their points)
    const used = new Set(
      Array.from({ length: index ? index.count : position.count }, (_, k) => (index ? index.getX(k) : k)),
    );
    for (const i of used) {
      if (which instanceof RegExp) {
        let main = 0;
        for (let j = 1; j < skinIndex.itemSize; j++) {
          if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, main)) main = j;
        }
        if (!which.test(o.skeleton.bones[skinIndex.getComponent(i, main)].name)) continue;
      }
      points.push({ mesh: o, i });
    }
  });
  if (points.length === 0) throw new Error(`no ${String(which)}`);
  return points;
}

/**
 * Where the skeleton puts points now.
 *
 * @param points - the points
 * @returns where they are (as the figure's parent sees them)
 */
function placed(points: readonly SkinPoint[]): THREE.Vector3[] {
  const meshes = new Set(points.map((p) => p.mesh));
  for (const mesh of meshes) mesh.skeleton.update();
  return points.map(({ mesh, i }) =>
    mesh
      .applyBoneTransform(i, new THREE.Vector3().fromBufferAttribute(mesh.geometry.getAttribute("position"), i))
      .applyMatrix4(mesh.matrixWorld),
  );
}

/**
 * The black band on the right wrist, on the forearm's bone near the wrist.
 *
 * @param rig - the figure
 * @param material - the band's material
 */
function addBand(rig: FigureRig, material: THREE.Material): void {
  const [, forearm, wrist] = rig.arms[0];
  const { r, w, along, segments } = PERSON.band;
  // in the bone's units: the figure's scale and the file's own
  rig.root.updateMatrixWorld(true);
  const units = forearm.getWorldScale(new THREE.Vector3()).x;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r / units, r / units, w / units, segments), material);
  band.position.copy(wrist.position).multiplyScalar(along);
  band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wrist.position.clone().normalize());
  forearm.add(band);
}

/** How many numbers make one item of the apron's attributes: a point's place, its bones and weights. */
const ITEM_SIZE = { xyz: 3, four: 4 };

/** The figure's trunk and legs, in its own space (its units, standing on the floor, facing +z). */
interface TrunkSurface {
  /** A skinned part of it (they share the skeleton), in the file's resting pose. */
  body: THREE.SkinnedMesh & { parent: THREE.Object3D };
  /** The trunk's and the legs' points (not the hanging hands'). */
  surface: THREE.Vector3[];
  /** How the skeleton moves each point: its four bones (by number) and their weights. */
  skinOf: { index: number[]; weight: number[] }[];
  /** Where a bone is. */
  boneAt: (name: string) => THREE.Vector3;
  /** From the body part's geometry into the figure's space. */
  toRoot: THREE.Matrix4;
}

/**
 * The figure's trunk and legs, to fit what it wears onto them (all its parts: one per material).
 *
 * @param rig - the figure (still in its file's resting pose)
 * @returns the surface
 */
function trunkSurface(rig: FigureRig): TrunkSurface {
  const parts: THREE.SkinnedMesh[] = [];
  rig.root.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) parts.push(o);
  });
  const body = parts.at(0);
  const parent = body?.parent;
  if (!body || !parent) throw new Error("no body to wear it on");
  rig.root.updateMatrixWorld(true);
  const rootInverse = rig.root.matrixWorld.clone().invert();
  const surface: THREE.Vector3[] = [];
  const skinOf: { index: number[]; weight: number[] }[] = [];
  for (const part of parts) {
    // only the skin and the clothes (not the hair hanging down the front, nor the jewelry)
    if (!PERSON.wornOn.includes(part.userData.part)) continue;
    const { skeleton, geometry } = part;
    const trunk = new Set(
      skeleton.bones.flatMap((bone, k) =>
        /^(Body|Hips|Abdomen|Torso|Shoulder|UpperLeg|LowerLeg)/.test(bone.name) ? [k] : [],
      ),
    );
    const toRoot = rootInverse.clone().multiply(part.matrixWorld);
    const position = geometry.attributes.position;
    const bones = geometry.attributes.skinIndex;
    const weight = geometry.attributes.skinWeight;
    // the points its triangles use (the parts share their points)
    const index = geometry.getIndex();
    const used = new Set(
      Array.from({ length: index ? index.count : position.count }, (_, k) => (index ? index.getX(k) : k)),
    );
    for (const i of used) {
      // the vertex's main bone
      let main = 0;
      for (let j = 1; j < bones.itemSize; j++) if (weight.getComponent(i, j) > weight.getComponent(i, main)) main = j;
      if (!trunk.has(bones.getComponent(i, main))) continue;
      surface.push(new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(toRoot));
      const each = Array.from({ length: bones.itemSize }, (_, j) => j);
      skinOf.push({
        index: each.map((j) => bones.getComponent(i, j)),
        weight: each.map((j) => weight.getComponent(i, j)),
      });
    }
  }
  return {
    body: Object.assign(body, { parent }),
    surface,
    skinOf,
    boneAt: (name) => {
      const bone = rig.root.getObjectByName(name);
      if (!bone) throw new Error(`no ${name}`);
      return bone.getWorldPosition(new THREE.Vector3()).applyMatrix4(rootInverse);
    },
    toRoot: rootInverse.clone().multiply(body.matrixWorld),
  };
}

/**
 * How far forward a surface is near a point (its foremost point within a box round it).
 *
 * @param surface - the surface's points
 * @param x - across
 * @param y - up
 * @param reach - how far across to look
 * @param band - how far up and down to look
 * @param least - the least it is (where no point is near)
 * @returns how far forward
 */
function frontOf(
  surface: readonly THREE.Vector3[],
  x: number,
  y: number,
  reach: number,
  band: number,
  least: number,
): number {
  return surface.reduce(
    (most, p) => (Math.abs(p.x - x) < reach && Math.abs(p.y - y) < band ? Math.max(most, p.z) : most),
    least,
  );
}

/**
 * The name badge on the chest: white, round, the name across it; moved as the
 * shirt there, so it moves with it.
 *
 * @param rig - the figure (still in its file's resting pose)
 * @param name - the name
 * @param side - which side of the chest (the left at +x)
 */
function addBadge(rig: FigureRig, name: string, side: "left" | "right"): void {
  const { body, surface, skinOf, boneAt, toRoot } = trunkSurface(rig);
  const { badge } = PERSON;
  const unit = (cm: number): number => cm / rig.scale;
  const x = unit(side === "left" ? badge.x : -badge.x);
  const y = boneAt("Torso").y + unit(badge.up);
  const at = new THREE.Vector3(x, y, frontOf(surface, x, y, unit(badge.r), unit(badge.r), 0) + unit(badge.gap));
  // moved by the skeleton as the shirt is there (by the torso and the shoulder together)
  let nearest = 0;
  surface.forEach((p, k) => {
    if (p.distanceTo(at) < surface[nearest].distanceTo(at)) nearest = k;
  });
  const skin = skinOf[nearest];
  const texture = new THREE.CanvasTexture(badgeCanvas(name, badge.pixels));
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4 });
  // facing forward at its place, in the body's geometry space
  const disc = new THREE.CircleGeometry(unit(badge.r), badge.segments);
  disc.translate(at.x, at.y, at.z);
  disc.applyMatrix4(toRoot.clone().invert());
  const count = disc.getAttribute("position").count;
  const { four } = ITEM_SIZE;
  disc.setAttribute(
    "skinIndex",
    new THREE.Uint16BufferAttribute(Array.from({ length: count }, () => skin.index).flat(), four),
  );
  disc.setAttribute(
    "skinWeight",
    new THREE.Float32BufferAttribute(Array.from({ length: count }, () => skin.weight).flat(), four),
  );
  const mesh = new THREE.SkinnedMesh(disc, material);
  mesh.position.copy(body.position);
  mesh.quaternion.copy(body.quaternion);
  mesh.scale.copy(body.scale);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  body.parent.add(mesh);
  mesh.bind(body.skeleton, body.bindMatrix);
  rig.owned.push(texture, material);
}

/**
 * The badge's face: a white disc with a grey rim, the name in black italics across it.
 *
 * @param name - the name
 * @param size - its width and height in pixels
 * @returns the canvas
 */
function badgeCanvas(name: string, size: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  const { rim, font, fill } = BADGE_FACE;
  g.fillStyle = "#fbfbfb";
  g.beginPath();
  g.arc(size / 2, size / 2, size / 2 - rim, 0, 2 * Math.PI);
  g.fill();
  g.lineWidth = rim;
  g.strokeStyle = "#b8b8b8";
  g.stroke();
  g.fillStyle = "#111111";
  g.textAlign = "center";
  g.textBaseline = "middle";
  // as large as it fits across
  let px = size * font;
  g.font = `italic ${px}px Georgia, serif`;
  const wide = g.measureText(name).width;
  if (wide > size * fill) px *= (size * fill) / wide;
  g.font = `italic ${px}px Georgia, serif`;
  g.fillText(name, size / 2, size / 2);
  return canvas;
}

/** The badge's face: its rim (pixels), the name's size (of the badge) and how much of it the name fills at most. */
const BADGE_FACE = { rim: 3, font: 0.3, fill: 0.78 };

/**
 * The apron, worn on the figure: shaped close to its body's front (its
 * trunk and legs, not its hanging hands) and bound to its hips and thighs,
 * so it moves with them.
 *
 * @param rig - the figure (still in its file's resting pose)
 * @param material - the apron's material
 */
function addApron(rig: FigureRig, material: THREE.Material): void {
  const { body, surface, boneAt, toRoot } = trunkSurface(rig);
  const { skeleton, bindMatrix } = body;
  const named = PERSON.bones.apron;
  const { apron } = PERSON;
  const unit = (cm: number): number => cm / rig.scale;
  const hips = boneAt(named.hips);
  const front = (x: number, y: number): number => frontOf(surface, x, y, unit(apron.reach), unit(apron.band), hips.z);
  const sheet = apronSheet(
    {
      w: unit(apron.w),
      top: boneAt(named.waist).y,
      bottom: boneAt(named.knee).y - unit(apron.below),
      gap: unit(apron.gap),
      columns: apron.columns,
      rows: apron.rows,
      hips: apron.hips,
    },
    front,
  );
  // into the body's geometry space, bound to the hips and the thighs
  const fromRoot = toRoot.clone().invert();
  const index = (name: string): number => skeleton.bones.findIndex((bone) => bone.name === name);
  const ids = [index(named.hips), index(named.right), index(named.left)];
  // a point's place, and its four bones and weights (the fourth unused)
  const { xyz, four } = ITEM_SIZE;
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      sheet.positions.flatMap((p) => new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(fromRoot).toArray()),
      xyz,
    ),
  );
  cloth.setAttribute(
    "skinIndex",
    new THREE.Uint16BufferAttribute(
      sheet.positions.flatMap(() => [...ids, 0]),
      four,
    ),
  );
  cloth.setAttribute(
    "skinWeight",
    new THREE.Float32BufferAttribute(
      sheet.weights.flatMap((w) => [...w, 0]),
      four,
    ),
  );
  cloth.setIndex(sheet.indices);
  cloth.computeVertexNormals();
  const worn = new THREE.SkinnedMesh(cloth, material);
  worn.position.copy(body.position);
  worn.quaternion.copy(body.quaternion);
  worn.scale.copy(body.scale);
  worn.castShadow = true;
  worn.frustumCulled = false;
  body.parent.add(worn);
  worn.bind(skeleton, bindMatrix);
}

/**
 * Moves the figure for a moment of its round: the walk as far as it has
 * walked or the idle, then the arms in the pose (if not hanging down).
 *
 * @param rig - the figure
 * @param body - the walker's body (placed and turned already)
 * @param state - where it is in its round
 * @param state.walking - whether it walks
 * @param state.walked - how far it has walked
 * @param state.pose - its arms' pose
 * @param seconds - the time (for the idle)
 */
export function poseFigure(
  rig: FigureRig,
  body: THREE.Object3D,
  state: { walking: boolean; walked: number; pose: string },
  seconds: number,
): void {
  rig.walk.setEffectiveWeight(state.walking ? 1 : 0);
  rig.idle.setEffectiveWeight(state.walking ? 0 : 1);
  rig.walk.time = gaitTime(state.walked, rig.walk.getClip().duration, rig.scale);
  rig.idle.time = seconds % rig.idle.getClip().duration;
  rig.mixer.update(0);
  const pose = rig.poses.get(state.pose);
  if (!pose) return;
  body.updateMatrixWorld(true);
  rig.arms.forEach((bones, k) => reach(bones, pose[k], body));
}

/**
 * Bends an arm so its wrist reaches the pose's hand, the elbow out towards the pose's.
 *
 * @param bones - shoulder, elbow and wrist bones
 * @param bones."0" - the shoulder's (the upper arm)
 * @param bones."1" - the elbow's (the forearm)
 * @param bones."2" - the wrist's
 * @param arm - the pose's elbow and hand, as seen from the walker
 * @param body - the walker's body
 */
function reach(bones: THREE.Bone[], arm: ArmPose, body: THREE.Object3D): void {
  const target = body.localToWorld(new THREE.Vector3(arm.hand.x, arm.hand.y, arm.hand.z));
  const pole = body.localToWorld(new THREE.Vector3(arm.elbow.x, arm.elbow.y, arm.elbow.z));
  bend(bones, target, pole);
}

/**
 * Bends a limb (an arm or a leg) so a point its lower part carries (its end, if not said) reaches a target,
 * its middle joint out towards a pole.
 *
 * @param bones - its first, middle and end bones
 * @param bones."0" - the first's (the upper arm, the thigh)
 * @param bones."1" - the middle's (the forearm, the shin)
 * @param bones."2" - the end's (the wrist, the ankle)
 * @param target - where the point goes (world)
 * @param pole - which way the middle joint bends (world)
 * @param carried - where the point is now (world; it moves with the lower part, as the hand's middle does)
 */
function bend(
  [upper, lower, end]: THREE.Bone[],
  target: THREE.Vector3,
  pole: THREE.Vector3,
  carried: () => THREE.Vector3 = () => end.getWorldPosition(new THREE.Vector3()),
): void {
  const at = (bone: THREE.Bone): THREE.Vector3 => bone.getWorldPosition(new THREE.Vector3());
  const start = at(upper);
  // the lower part and what it carries turn as one about the middle joint: the point keeps its distance to it
  const joint = twoBoneElbow(start, target, at(lower).distanceTo(start), carried().distanceTo(at(lower)), pole);
  aim(upper, at(lower), new THREE.Vector3(joint.x, joint.y, joint.z));
  aim(lower, carried(), target.clone());
}

/**
 * Turns a bone about its own place so a point it carries comes to lie towards another.
 *
 * @param bone - the bone
 * @param from - where the point is now (world)
 * @param to - where it should point (world)
 */
function aim(bone: THREE.Bone, from: THREE.Vector3, to: THREE.Vector3): void {
  const pivot = bone.getWorldPosition(new THREE.Vector3());
  const turn = new THREE.Quaternion().setFromUnitVectors(from.sub(pivot).normalize(), to.sub(pivot).normalize());
  const world = turn.multiply(bone.getWorldQuaternion(new THREE.Quaternion()));
  const parent = bone.parent?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion();
  bone.quaternion.copy(parent.invert().multiply(world));
  bone.updateMatrixWorld(true);
}
