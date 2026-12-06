/**
 * Unit tests for the bought-in instruments: their files, how they are
 * measured and dressed, and which of the band's players hold them.
 *
 * @module
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { modelBounds } from "./box-model";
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
 * The bounds of a file's parts in one material.
 *
 * @param gltf - the file
 * @param material - the material's name
 * @returns their bounds
 */
function partBox(gltf: GLTF, material: string): THREE.Box3 {
  const box = new THREE.Box3();
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.Mesh && (o.material as THREE.Material).name === material) box.expandByObject(o);
  });
  return box;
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

  it("has a trumpet: the mouthpiece's tip at the origin, the bell towards +z, the valves' buttons on top", async () => {
    const gltf = await load("trumpet");
    const all = new THREE.Box3().setFromObject(gltf.scene);
    // as long as a real one (cm)
    expect(all.max.z).toBeGreaterThan(40);
    expect(all.max.z).toBeLessThan(55);
    expect(all.min.z).toBeGreaterThan(-0.5);
    // the silver mouthpiece at the origin, the brass bell at the far end, round
    const mouthpiece = partBox(gltf, "Silver");
    expect(mouthpiece.min.z).toBeCloseTo(0, 0);
    expect(mouthpiece.max.z).toBeLessThan(10);
    expect(Math.abs((mouthpiece.min.y + mouthpiece.max.y) / 2)).toBeLessThan(1);
    expect(Math.abs((mouthpiece.min.x + mouthpiece.max.x) / 2)).toBeLessThan(1);
    const brass = partBox(gltf, "Brass");
    expect(brass.max.z).toBeCloseTo(all.max.z, 0);
    expect(brass.max.y - brass.min.y).toBeGreaterThan(10);
    // the buttons on top, about halfway
    const buttons = partBox(gltf, "Pearl");
    expect(buttons.min.y).toBeGreaterThan(0);
    expect(buttons.min.z).toBeGreaterThan(all.max.z / 4);
    expect(buttons.max.z).toBeLessThan(all.max.z * 0.6);
  });

  it("gives the files' instruments to their players only: the five trumpeters and the horn player", () => {
    const filed: Readonly<Record<string, InstrumentFile>> = { trumpet: "trumpet", horn: "horn" };
    expect(FESTIVAL_MUSICIANS.filter((m) => m.kind === "trumpet").length).toBe(5);
    expect(FESTIVAL_MUSICIANS.filter((m) => m.kind === "horn").length).toBe(1);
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

  it("puts the trumpet into each trumpeter's hands, pointing as the drawn one does, its mouthpiece at the mouth", () => {
    for (const m of FESTIVAL_MUSICIANS.filter((p) => p.kind === "trumpet")) {
      const { instrumentFile, mouth } = m;
      if (!instrumentFile || !mouth) throw new Error(`${m.figure.file} holds no trumpet`);
      expect(instrumentFile.file).toBe("trumpet");
      // forward, nearly level, along the drawn trumpet: its far end on that line
      const way = new THREE.Vector3(
        instrumentFile.toward.x - mouth.x,
        instrumentFile.toward.y - mouth.y,
        instrumentFile.toward.z - mouth.z,
      ).normalize();
      expect(way.z).toBeGreaterThan(0.9);
      const drawn = modelBounds(m.held);
      const end = new THREE.Vector3(0, (drawn.min.y + drawn.max.y) / 2, drawn.max.z).sub(
        new THREE.Vector3(mouth.x, mouth.y, mouth.z),
      );
      expect(
        end
          .clone()
          .sub(way.clone().multiplyScalar(end.dot(way)))
          .length(),
      ).toBeLessThan(3);
    }
  });
});
