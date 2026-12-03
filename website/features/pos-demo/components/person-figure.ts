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
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { type BoxMaterial, type BoxPart } from "../lib/box-model";
import {
  apronSheet,
  armPose,
  type ArmPose,
  gaitTime,
  PERSON,
  type PersonFigure,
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
  const root = cloneSkinned(gltf.scene);
  const scale = PERSON.height[figure.file] / PERSON.top[figure.file];
  root.scale.setScalar(scale);
  root.position.y = floor;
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
  const clip = (name: string): THREE.AnimationClip => {
    const found = gltf.animations.find((a) => a.name === name);
    if (!found) throw new Error(`${figure.file}: no ${name}`);
    return found;
  };
  const mixer = new THREE.AnimationMixer(root);
  const walk = mixer.clipAction(clip(PERSON.clips.walk));
  const idle = mixer.clipAction(clip(PERSON.clips.idle));
  for (const action of [walk, idle]) action.play();
  const bones = (names: readonly string[]): THREE.Bone[] =>
    names.map((name) => {
      const bone = root.getObjectByName(name);
      if (!(bone instanceof THREE.Bone)) throw new Error(`${figure.file}: no ${name}`);
      return bone;
    });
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
function reach([upper, lower, wrist]: THREE.Bone[], arm: ArmPose, body: THREE.Object3D): void {
  const at = (bone: THREE.Bone): THREE.Vector3 => bone.getWorldPosition(new THREE.Vector3());
  const target = body.localToWorld(new THREE.Vector3(arm.hand.x, arm.hand.y, arm.hand.z));
  const pole = body.localToWorld(new THREE.Vector3(arm.elbow.x, arm.elbow.y, arm.elbow.z));
  const shoulder = at(upper);
  const elbow = twoBoneElbow(shoulder, target, at(lower).distanceTo(shoulder), at(wrist).distanceTo(at(lower)), pole);
  aim(upper, at(lower), new THREE.Vector3(elbow.x, elbow.y, elbow.z));
  aim(lower, at(wrist), target);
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
