/**
 * Unit tests for the bought-in instruments: their files, how they are
 * measured and dressed, and which of the band's players hold them.
 *
 * @module
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { FESTIVAL_MUSICIANS } from "./festival-people";
import { INSTRUMENT_FILES, INSTRUMENT_MODEL, type InstrumentFile } from "./instrument-model";

/**
 * Loads one of the instruments' files from the public folder.
 *
 * @param file - which
 * @returns the parsed glTF
 */
async function load(file: InstrumentFile): Promise<GLTF> {
  const bytes = readFileSync(join("public", INSTRUMENT_FILES[file]));
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return new Promise((resolve, reject) => new GLTFLoader().parse(data, "", resolve, reject));
}

/**
 * A file's corners, where they are, each with its material's name.
 *
 * @param gltf - the file
 * @returns its points
 */
function points(gltf: GLTF): { at: THREE.Vector3; material: string }[] {
  const found: { at: THREE.Vector3; material: string }[] = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const position = (o.geometry as THREE.BufferGeometry).getAttribute("position");
    const { name } = o.material as THREE.Material;
    for (let k = 0; k < position.count; k++) {
      found.push({
        at: new THREE.Vector3().fromBufferAttribute(position, k).applyMatrix4(o.matrixWorld),
        material: name,
      });
    }
  });
  return found;
}

describe("bought-in instruments", () => {
  it.each(Object.keys(INSTRUMENT_FILES) as InstrumentFile[])(
    "has a small %s, dressed in the scene's materials, drawn from both sides",
    async (file) => {
      expect(statSync(join("public", INSTRUMENT_FILES[file])).size).toBeLessThan(INSTRUMENT_MODEL.maxBytes);
      const gltf = await load(file);
      gltf.scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const material = o.material as THREE.Material;
        expect(INSTRUMENT_MODEL.dress[material.name], material.name).toBeDefined();
        // its open surfaces (the trumpet's bell seen from the front) are single sheets
        expect(material.side).toBe(THREE.DoubleSide);
      });
    },
  );

  it("has a clarinet as held: the mouthpiece's tip at the origin, black, down and forward, its silver keys in front", async () => {
    const all = points(await load("clarinet"));
    // the black mouthpiece's tip at the origin
    const tip = all.reduce((a, b) => (b.at.length() < a.at.length() ? b : a));
    expect(tip.at.length()).toBeLessThan(0.5);
    expect(tip.material).toBe("Black");
    // as long as a real one (cm), along its way
    const { clarinet: way } = INSTRUMENT_MODEL.way;
    const axis = new THREE.Vector3(way.x, way.y, way.z);
    const along = all.map((p) => p.at.dot(axis));
    expect(Math.max(...along)).toBeGreaterThan(62);
    expect(Math.max(...along)).toBeLessThan(70);
    expect(Math.min(...along)).toBeGreaterThan(-1);
    // its keys mostly in front of it (away from the player, square to its way and up), not behind
    const front = new THREE.Vector3(0, 1, 0).sub(axis.clone().multiplyScalar(axis.y)).normalize();
    const keys = all.filter((p) => p.material === "Silver" && p.at.dot(axis) > 15 && p.at.dot(axis) < 50);
    const before = keys.filter((p) => p.at.dot(front) > 1).length;
    const behind = keys.filter((p) => p.at.dot(front) < -1).length;
    expect(before).toBeGreaterThan(2 * behind);
  });

  it("puts the clarinet into each clarinettist's hands, along the drawn one, the file not turned", () => {
    const players = FESTIVAL_MUSICIANS.filter((m) => m.kind === "clarinet");
    expect(players.length).toBe(8);
    const { clarinet: way } = INSTRUMENT_MODEL.way;
    for (const m of players) {
      const { instrumentFile, mouth } = m;
      if (!instrumentFile || !mouth) throw new Error(`${m.figure.file} holds no clarinet`);
      const toward = new THREE.Vector3(
        instrumentFile.toward.x - mouth.x,
        instrumentFile.toward.y - mouth.y,
        instrumentFile.toward.z - mouth.z,
      );
      expect(toward.normalize().angleTo(new THREE.Vector3(way.x, way.y, way.z)), m.figure.file).toBeLessThan(0.02);
    }
  });

  it("gives the files' instruments to their players only: the clarinettists and the horn players", () => {
    const filed: Readonly<Record<string, InstrumentFile>> = {
      clarinet: "clarinet",
      horn: "horn",
    };
    // the trumpet drawn, no longer from a file
    expect(Object.keys(INSTRUMENT_FILES)).not.toContain("trumpet");
    expect(existsSync(join("public", "pos-demo", "instruments", "trumpet.glb"))).toBe(false);
    expect(FESTIVAL_MUSICIANS.filter((m) => m.kind === "trumpet").length).toBe(5);
    expect(FESTIVAL_MUSICIANS.filter((m) => m.kind === "horn").length).toBe(2);
    for (const m of FESTIVAL_MUSICIANS) {
      expect(m.instrumentFile?.file, m.figure.file).toBe(filed[m.kind]);
      if (m.instrumentFile) expect(m.mouth, m.figure.file).toBeDefined();
    }
  });

  it("has a horn as held: the mouthpiece's tip at the origin, the bell's open middle where the drawn one's is", async () => {
    const horn = FESTIVAL_MUSICIANS.find((m) => m.kind === "horn");
    const { instrumentFile, mouth } = horn ?? {};
    if (!instrumentFile || !mouth) throw new Error("nobody holds the horn");
    const all = points(await load("horn"));
    // the silver mouthpiece's tip at the origin (the mouth)
    const tip = all.reduce((a, b) => (b.at.length() < a.at.length() ? b : a));
    expect(tip.at.length()).toBeLessThan(0.5);
    expect(tip.material).toBe("Silver");
    // the drawn bell's middle, seen from the mouth, along the file's way: the file is not turned
    const middle = new THREE.Vector3(
      instrumentFile.toward.x - mouth.x,
      instrumentFile.toward.y - mouth.y,
      instrumentFile.toward.z - mouth.z,
    );
    const { way } = INSTRUMENT_MODEL;
    expect(
      middle
        .clone()
        .normalize()
        .angleTo(new THREE.Vector3(way.horn.x, way.horn.y, way.horn.z)),
    ).toBeLessThan(0.02);
    // and there in the file the bell's open middle: nothing near it, its brass rim round it (a real one's 30 cm)
    const apart = all.map((p) => ({ ...p, d: p.at.distanceTo(middle) }));
    expect(Math.min(...apart.map((p) => p.d))).toBeGreaterThan(7);
    const rim = apart.filter((p) => p.material === "Brass" && p.d > 13 && p.d < 17).map((p) => p.at);
    expect(rim.length).toBeGreaterThan(40);
    const round = rim.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(rim.length);
    expect(round.distanceTo(middle)).toBeLessThan(3.5);
    // the drawn bell there too, beside the right thigh, below the chest
    const bell = horn?.held.find((p) => p.name.endsWith("-instrument-bell"));
    expect(bell?.position).toEqual(instrumentFile.toward);
    expect(middle.x).toBeLessThan(-15);
    expect(middle.y).toBeLessThan(-30);
  });

  it("puts the drawn trumpet into each trumpeter's hands, its mouthpiece's tip at the mouth", () => {
    const players = FESTIVAL_MUSICIANS.filter((p) => p.kind === "trumpet");
    expect(players.length).toBe(5);
    for (const m of players) {
      const { mouth, held } = m;
      if (!mouth) throw new Error(`${m.figure.file} blows no trumpet`);
      // its three valves with their buttons, its silver mouthpiece closed at the lips
      for (const k of [1, 2, 3]) {
        expect(
          held.some((p) => p.name.endsWith(`-valve-${k}-button`)),
          m.figure.file,
        ).toBe(true);
      }
      const mouthpiece = held.find((p) => p.name.endsWith("-mouthpiece"));
      if (mouthpiece?.kind !== "tube") throw new Error(`${m.figure.file}'s trumpet has a mouthpiece`);
      expect(mouthpiece.material).toBe("chrome");
      const tip = mouthpiece.points[0];
      expect(Math.hypot(tip.x - mouth.x, tip.y - mouth.y, tip.z - mouth.z), m.figure.file).toBeLessThan(0.2);
    }
  });
});
