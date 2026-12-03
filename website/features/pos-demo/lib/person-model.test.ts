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
import { FESTIVAL_WALKERS, WAITER_ROUTES, WALK, waiterReach } from "./festival-people";
import { apronSheet, armPose, gaitTime, PERSON, PERSON_FILES, twoBoneElbow, type PersonFile } from "./person-model";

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
    expect(new Set(waiters.map((w) => w.figure?.file))).toEqual(new Set(["woman", "man"]));
    for (const waiter of waiters) {
      const figure = waiter.figure;
      if (!figure) continue;
      const gltf = await load(figure.file);
      const names = new Set<string>();
      gltf.scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          for (const m of [o.material].flat() as THREE.Material[]) names.add(m.name);
        }
      });
      for (const name of names) expect(figure.dress[name], `${figure.file} ${name}`).toBeDefined();
      // all in black but skin, eyes and hair
      for (const clothes of ["Shirt", "Pants", "Shoes"]) expect(figure.dress[clothes]).toBe("black");
      expect(figure.dress.Skin).toBe("skin");
      // a black apron worn on the figure
      expect(figure.apron).toBe("black");
    }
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
});
