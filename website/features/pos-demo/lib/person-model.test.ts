/**
 * Unit tests for the bought-in people: their files, measures, dress and the
 * arithmetic for their arms and their walk.
 *
 * @module
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { type Vec3 } from "./box-model";
import { FESTIVAL_MUSICIANS, FESTIVAL_WALKERS, WAITER_ROUTES, WALK, waiterReach } from "./festival-people";
import {
  apronSheet,
  armPose,
  gaitTime,
  PERSON,
  PERSON_FILES,
  twoBoneElbow,
  type PersonFigure,
  type PersonFile,
} from "./person-model";

/**
 * Loads one of the people's files from the public folder.
 *
 * @param file - which
 * @returns the parsed glTF
 */
async function load(file: PersonFile): Promise<GLTF> {
  const bytes = readFileSync(join("public", PERSON_FILES[file]));
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return new Promise((resolve, reject) => new GLTFLoader().parse(data, "", resolve, reject));
}

const FILES = Object.keys(PERSON_FILES) as PersonFile[];

/**
 * The names of a file's materials.
 *
 * @param gltf - the file
 * @returns the names
 */
function materialNames(gltf: GLTF): Set<string> {
  const names = new Set<string>();
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.Mesh) for (const m of [o.material].flat() as THREE.Material[]) names.add(m.name);
  });
  return names;
}

/**
 * Where a file's parts in one material are (in its resting pose).
 *
 * @param gltf - the file
 * @param material - the material's name
 * @returns their box
 */
function partBox(gltf: GLTF, material: string): THREE.Box3 {
  const box = new THREE.Box3();
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    // one mesh per material as loaded
    if (([o.material].flat() as THREE.Material[])[0].name !== material) return;
    // only the points its triangles use (the parts share their points)
    const position = o.geometry.getAttribute("position");
    const index = o.geometry.getIndex();
    const used = Array.from({ length: index ? index.count : position.count }, (_, k) => (index ? index.getX(k) : k));
    for (const i of used)
      box.expandByPoint(new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld));
  });
  return box;
}

/**
 * A waiter's figure, by its file.
 *
 * @param file - which file
 * @returns the figure
 */
function waiterOf(file: PersonFile): PersonFigure {
  const figure = FESTIVAL_WALKERS.find((w) => w.figure?.file === file)?.figure;
  if (!figure) throw new Error(`no ${file}`);
  return figure;
}
const distance = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe("bought-in people", () => {
  it("has a small file for each, with the walk and the idle clips and the arms' bones", async () => {
    for (const file of FILES) {
      expect(statSync(join("public", PERSON_FILES[file])).size, file).toBeLessThan(PERSON.maxBytes);
      const gltf = await load(file);
      const clips = gltf.animations.map((a) => a.name);
      expect(clips, file).toEqual(expect.arrayContaining([PERSON.clips.walk, PERSON.clips.idle]));
      for (const name of [...PERSON.bones.right, ...PERSON.bones.left, PERSON.bones.top, PERSON.bones.foot]) {
        expect(gltf.scene.getObjectByName(name), `${file} ${name}`).toBeDefined();
      }
    }
  });

  it("knows how tall they are and how far a walk cycle goes (in the files' units)", async () => {
    for (const file of FILES) {
      const gltf = await load(file);
      const { scene } = gltf;
      scene.updateMatrixWorld(true);
      const at = new THREE.Vector3();
      expect(scene.getObjectByName(PERSON.bones.top)?.getWorldPosition(at).y, file).toBeCloseTo(PERSON.top[file], -1);
      // the planted foot (near the floor) moves back by about the stride in the cycle's half it is down
      const walk = gltf.animations.find((a) => a.name === PERSON.clips.walk);
      if (!walk) throw new Error("no walk");
      const mixer = new THREE.AnimationMixer(scene);
      mixer.clipAction(walk).play();
      const foot = scene.getObjectByName(PERSON.bones.foot);
      if (!foot) throw new Error("no foot");
      const steps = 80;
      const samples = Array.from({ length: steps }, (_, i) => {
        mixer.setTime((walk.duration * i) / steps);
        scene.updateMatrixWorld(true);
        const p = foot.getWorldPosition(at);
        return { y: p.y, z: p.z, t: i / steps };
      });
      const low = Math.min(...samples.map((s) => s.y));
      const planted = samples.filter((s) => s.y < low + 2);
      const speed = (planted[0].z - planted[planted.length - 1].z) / (planted[planted.length - 1].t - planted[0].t);
      expect(speed / PERSON.stride, file).toBeGreaterThan(0.9);
      expect(speed / PERSON.stride, file).toBeLessThan(1.1);
      // the toes point +z (as the scene's figures face)
      const toes = scene.getObjectByName(`${PERSON.bones.foot}_end`)?.getWorldPosition(new THREE.Vector3());
      expect(toes?.z ?? 0).toBeGreaterThan(foot.getWorldPosition(at).z);
    }
  });

  it("dresses each waiter's figure: every material of its file given one of the scene's", async () => {
    const waiters = FESTIVAL_WALKERS.filter((w) => w.figure);
    expect(waiters.length).toBeGreaterThanOrEqual(2);
    expect(new Set(waiters.map((w) => w.figure?.file))).toEqual(new Set(["alica", "jenny", "roland", "ute"]));
    // each with her or his name on a badge and a black leather apron
    expect(waiters.map((w) => w.figure?.badge).sort()).toEqual(["Alica", "Jenny", "Roland", "Ute"]);
    for (const waiter of waiters) {
      const figure = waiter.figure;
      if (!figure) continue;
      const names = materialNames(await load(figure.file));
      for (const name of names) expect(figure.dress[name], `${figure.file} ${name}`).toBeDefined();
      expect(figure.dress.Skin).toBe("skin");
      expect(figure.dress.Shirt).toBe("black");
      expect(figure.apron).toBe("leather");
    }
  });

  it("dresses the band's players in the uniform, each with their own face and hair, sitting in their file", async () => {
    // the whole band, the conductor too
    expect(FESTIVAL_MUSICIANS.length).toBe(38);
    for (const { figure } of FESTIVAL_MUSICIANS) {
      const gltf = await load(figure.file);
      expect(
        gltf.animations.map((a) => a.name),
        figure.file,
      ).toContain(PERSON.clips.sit);
      const names = materialNames(gltf);
      for (const name of names) expect(figure.dress[name], `${figure.file} ${name}`).toBeDefined();
      // the grey jacket, the red vest, the white shirt, the black cords with their silver clasp
      expect(figure.dress.Jacket).toBe("uniform");
      expect(figure.dress.Vest).toBe("vestRed");
      expect(figure.dress.Shirt).toBe("sumupWhite");
      expect(figure.dress.Cord).toBe("black");
      expect(figure.dress.Silver).toBe("chrome");
      expect(figure.dress.Skin).toBe("skin");
      expect(figure.dress.Lips).toBe("lips");
      for (const part of ["Vest", "Shirt", "Cord", "Silver", "Lips", "Hair"])
        expect(names, `${figure.file} ${part}`).toContain(part);
      // the hands bare: none of the fingers in the jacket's sleeves (at most the thumb's root, at the cuff)
      gltf.scene.traverse((o) => {
        if (!(o instanceof THREE.SkinnedMesh) || (o.material as THREE.Material).name !== "Jacket") return;
        const { skinIndex, skinWeight } = o.geometry.attributes;
        const index = o.geometry.getIndex();
        const count = index ? index.count : skinIndex.count;
        for (let k = 0; k < count; k++) {
          const i = index ? index.getX(k) : k;
          let main = 0;
          for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, main)) main = j;
          expect(o.skeleton.bones[skinIndex.getComponent(i, main)].name, figure.file).not.toMatch(
            /^(Thumb2|MiddleHand|Fingers)/,
          );
        }
      });
      // no badge, no apron
      expect(figure.badge, figure.file).toBeUndefined();
      expect(figure.apron, figure.file).toBeUndefined();
    }
    // the women with glasses, the hair longer than the file's (below the chin, at 409)
    for (const file of ["maren", "monja", "annalena", "ina", "kathrin", "luisa"] as const) {
      const gltf = await load(file);
      expect(materialNames(gltf), file).toContain("Frame");
      expect(partBox(gltf, "Hair").min.y, file).toBeLessThan(400);
    }
    // their beards and brows in their hair's color
    for (const { figure } of FESTIVAL_MUSICIANS) {
      if (figure.dress.Beard) expect(figure.dress.Beard, figure.file).toBe(figure.dress.Hair);
    }
    // grown-ups, not all of a height
    const heights = FESTIVAL_MUSICIANS.map((m) => PERSON.height[m.figure.file]);
    for (const h of heights) {
      expect(h).toBeGreaterThan(150);
      expect(h).toBeLessThan(200);
    }
    expect(new Set(heights).size).toBeGreaterThan(5);
  });

  it("bends the elbow towards the pole, the arm's lengths kept, stretched if the target is too far", () => {
    const shoulder = { x: -18, y: 130, z: 0 };
    const target = { x: -12, y: 105, z: 30 };
    const pole = { x: -25, y: 100, z: 0 };
    const elbow = twoBoneElbow(shoulder, target, 26, 29, pole);
    expect(distance(elbow, shoulder)).toBeCloseTo(26, 5);
    expect(distance(elbow, target)).toBeCloseTo(29, 5);
    expect(elbow.y).toBeLessThan(shoulder.y);
    expect(elbow.z).toBeLessThan(target.z);
    const far = { x: -18, y: 130, z: 100 };
    const stretched = twoBoneElbow(shoulder, far, 26, 29, pole);
    expect(distance(stretched, shoulder)).toBeCloseTo(26, 5);
    expect(stretched.x).toBeCloseTo(-18, 5);
    expect(stretched.y).toBeCloseTo(130, 5);
  });

  it("reads a pose's elbows and hands from the drawn arms", () => {
    const target = WAITER_ROUTES[0].reach[0].screen;
    const [right, left] = armPose(waiterReach(target));
    expect(distance(right.hand, target)).toBeLessThan(1e-6);
    expect(distance(right.elbow, target)).toBeGreaterThan(10);
    expect(left.hand.x).toBeGreaterThan(0);
  });

  it("plays the walk clip as far as the waiter has walked, round and round", () => {
    const seconds = 1.04;
    const scale = 0.4;
    const cycle = PERSON.stride * scale;
    expect(gaitTime(0, seconds, scale)).toBe(0);
    expect(gaitTime(cycle / 2, seconds, scale)).toBeCloseTo(seconds / 2, 6);
    expect(gaitTime(cycle * 3 + cycle / 4, seconds, scale)).toBeCloseTo(seconds / 4, 6);
  });

  it("hangs the apron close round the body, from the hips at the top and from the thighs below", () => {
    const size = { w: 40, top: 100, bottom: 40, gap: 1, columns: 8, rows: 10, hips: 0.25 };
    const front = (x: number, y: number): number => 12 - (x * x) / 100 + y / 50;
    const { positions, weights, indices } = apronSheet(size, front);
    expect(positions.length).toBe((size.columns + 1) * (size.rows + 1));
    expect(weights.length).toBe(positions.length);
    for (const [i, p] of positions.entries()) {
      // just in front of the body, within its width and height
      expect(p.z).toBeCloseTo(front(p.x, p.y) + size.gap, 6);
      expect(Math.abs(p.x)).toBeLessThanOrEqual(size.w / 2 + 1e-9);
      expect(p.y).toBeGreaterThanOrEqual(size.bottom - 1e-9);
      expect(p.y).toBeLessThanOrEqual(size.top + 1e-9);
      const [hips, right, left] = weights[i];
      expect(hips + right + left).toBeCloseTo(1, 9);
      for (const w of weights[i]) expect(w).toBeGreaterThanOrEqual(0);
      // the top on the hips alone; the bottom on the thighs, the right one (at -x) on the right
      if (p.y === size.top) expect(hips).toBe(1);
      if (p.y === size.bottom) expect(hips).toBe(0);
      if (p.y === size.bottom && p.x < 0) expect(right).toBeGreaterThan(left);
      if (p.y === size.bottom && p.x > 0) expect(left).toBeGreaterThan(right);
    }
    // its faces look forward (+z)
    expect(indices.length).toBe(size.columns * size.rows * 6);
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]].map((k) => positions[k]);
      const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      expect(cross).toBeGreaterThan(0);
    }
  });

  it("lets the waiters walk briskly", () => {
    expect(WALK.speed).toBeGreaterThanOrEqual(140);
  });

  it("has Alica waiting: smaller, auburn hair tied back, freckles, a smile, gold hoops and chain, her name badge", async () => {
    const alica = waiterOf("alica");
    expect(alica.badge).toBe("Alica");
    expect(PERSON.height.alica).toBeLessThan(PERSON.height.jenny);
    // her face and jewelry are drawn in her file
    const gltf = await load("alica");
    const names = materialNames(gltf);
    for (const part of ["Brows", "Lips", "Freckles", "Gold", "Hair"]) expect(names, part).toContain(part);
    // the ponytail: her hair reaches well behind her head
    expect(partBox(gltf, "Hair").min.z).toBeLessThan(-55);
    // dressed as in the photo: auburn hair, black shirt, grey jeans, white trainers, a black leather apron
    expect(alica.dress.Hair).toBe("hairAuburn");
    expect(alica.dress.Pants).toBe("denimGrey");
    expect(alica.dress.Shoes).toBe("sumupWhite");
    expect(alica.dress.Gold).toBe("brass");
    expect(alica.dress.Freckles).toBe("freckles");
  });

  it("has Jenny waiting: of the usual height, light brown braids over her shoulders, gold hoops and chains", async () => {
    const jenny = waiterOf("jenny");
    expect(PERSON.height.jenny).toBe(166);
    const gltf = await load("jenny");
    const names = materialNames(gltf);
    for (const part of ["Brows", "Lips", "Gold", "Buttons", "Hair"]) expect(names, part).toContain(part);
    // the braids hang down in front of her shoulders, below her chin (the eyes at 430)
    const hair = partBox(gltf, "Hair");
    expect(hair.min.y).toBeLessThan(360);
    expect(hair.max.z).toBeGreaterThan(10);
    // pulled back tight: the hair on the scalp reaches down to her nape (behind, below her eyes)
    const scalp = new THREE.Box3();
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || (o.material as THREE.Material).name !== "HairBase") return;
      const position = o.geometry.getAttribute("position");
      const index = o.geometry.getIndex();
      for (let k = 0; index && k < index.count; k++) {
        const p = new THREE.Vector3().fromBufferAttribute(position, index.getX(k)).applyMatrix4(o.matrixWorld);
        if (p.z < -25) scalp.expandByPoint(p);
      }
    });
    expect(scalp.min.y).toBeLessThan(405);
    expect(jenny.dress.Hair).toBe("hairLightBrown");
    expect(jenny.dress.HairBase).toBe("hairLightBrown");
    expect(jenny.dress.Gold).toBe("brass");
    expect(jenny.dress.Shoes).toBe("sneakerGrey");
    expect(jenny.badgeOn ?? "left").toBe("left");
  });

  it("has Roland waiting: grey hair, black glasses, his badge on his right chest", async () => {
    const roland = waiterOf("roland");
    expect(PERSON.height.roland).toBeGreaterThan(PERSON.height.jenny);
    const gltf = await load("roland");
    const names = materialNames(gltf);
    for (const part of ["Brows", "Lips", "Glasses"]) expect(names, part).toContain(part);
    // the glasses before his eyes (at 447 up, 18 forward)
    const glasses = partBox(gltf, "Glasses");
    expect(glasses.min.y).toBeLessThan(447);
    expect(glasses.max.y).toBeGreaterThan(447);
    expect(glasses.max.z).toBeGreaterThan(18);
    // rectangular: the rims' top (above his eyes, at 447) straight
    const top: THREE.Vector3[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || (o.material as THREE.Material).name !== "Glasses") return;
      const position = o.geometry.getAttribute("position");
      const index = o.geometry.getIndex();
      for (let k = 0; index && k < index.count; k++) {
        const p = new THREE.Vector3().fromBufferAttribute(position, index.getX(k)).applyMatrix4(o.matrixWorld);
        if (p.y > 450 && p.z > 5) top.push(p);
      }
    });
    // the highest of it (within 1) reaching right across each lens, not only over its middle as an oval's
    const highest = Math.max(...top.map((p) => p.y));
    const across = top.filter((p) => p.y > highest - 1).map((p) => Math.abs(p.x));
    expect(Math.min(...across)).toBeLessThan(5);
    expect(Math.max(...across)).toBeGreaterThan(18);
    expect(roland.dress.Hair).toBe("hairGrey");
    expect(roland.dress.Glasses).toBe("black");
    expect(roland.badgeOn).toBe("right");
  });

  it("has Ute waiting: brown hair lightening to blond tips, sunglasses pushed up, silver piercings", async () => {
    const ute = waiterOf("ute");
    const gltf = await load("ute");
    const names = materialNames(gltf);
    for (const part of ["Brows", "Lips", "HairTips", "Frame", "Lenses", "Silver"]) expect(names, part).toContain(part);
    // the tips below the rest of her hair, the sunglasses above her eyes (at 430)
    expect(partBox(gltf, "HairTips").min.y).toBeLessThan(partBox(gltf, "Hair").min.y);
    expect(partBox(gltf, "Lenses").min.y).toBeGreaterThan(430);
    expect(ute.dress.Hair).toBe("hairBrown");
    expect(ute.dress.HairTips).toBe("hairBlond");
    expect(ute.dress.Lenses).toBe("lensBlue");
    expect(ute.dress.Silver).toBe("chrome");
  });
});
