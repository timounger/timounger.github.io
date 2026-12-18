/**
 * Unit tests for drawing the parked cars from their models' files.
 *
 * @module
 */
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { CAR_FILES, CAR_MODELS, CAR_SCALE, FESTIVAL_CARS, type CarModel } from "../lib/festival-cars";
import { loadModel } from "./model-test-helpers";
import { createCarMaterials, parkedCars } from "./parked-cars";

/** How exactly a file's size matches the one noted for it (centimetres). */
const EXACT = 1.5;

describe("the parked cars' files", () => {
  const models = Object.keys(CAR_FILES) as CarModel[];

  it.each(models)("holds the %s as noted: its size, standing on the origin, body and trim", async (model) => {
    const gltf = await loadModel(CAR_FILES[model]);
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = box.getSize(new THREE.Vector3()).multiplyScalar(CAR_SCALE);
    const noted = CAR_MODELS[model];
    expect(Math.abs(size.x - noted.w)).toBeLessThan(EXACT);
    expect(Math.abs(size.y - noted.h)).toBeLessThan(EXACT);
    expect(Math.abs(size.z - noted.l)).toBeLessThan(EXACT);
    expect(Math.abs(box.min.y * CAR_SCALE)).toBeLessThan(EXACT);
    expect(Math.abs((box.min.x + box.max.x) * CAR_SCALE)).toBeLessThan(EXACT);
    expect(Math.abs((box.min.z + box.max.z) * CAR_SCALE)).toBeLessThan(EXACT);
    const meshes: THREE.Mesh[] = [];
    gltf.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes.push(o);
    });
    expect(meshes.map((mesh) => mesh.geometry.hasAttribute("color")).sort()).toEqual([false, true]);
  });

  it("draws every car of a model where it is parked, the body in its paint", async () => {
    const materials = createCarMaterials();
    const cars = FESTIVAL_CARS.filter((car) => car.model === "suv");
    const group = parkedCars(await loadModel(CAR_FILES.suv), cars, materials);
    const copies = group.children as THREE.InstancedMesh[];
    expect(copies.map((mesh) => mesh.count)).toEqual([cars.length, cars.length]);
    const body = copies.find((mesh) => mesh.material === materials.body);
    expect(body).toBeDefined();
    expect(copies.some((mesh) => mesh.material === materials.trim)).toBe(true);
    cars.forEach((car, i) => {
      for (const mesh of copies) {
        const matrix = new THREE.Matrix4();
        mesh.getMatrixAt(i, matrix);
        mesh.geometry.computeBoundingBox();
        const box = (mesh.geometry.boundingBox ?? new THREE.Box3()).clone().applyMatrix4(matrix);
        const noted = CAR_MODELS.suv;
        // (across its bay: its length lies across the tent)
        expect(box.min.x).toBeGreaterThan(car.at.x - noted.l / 2 - noted.w);
        expect(box.max.x).toBeLessThan(car.at.x + noted.l / 2 + noted.w);
        expect(box.min.y).toBeGreaterThan(car.at.y - EXACT);
        expect(box.max.y).toBeLessThan(car.at.y + noted.h + EXACT);
        expect(Math.abs((box.min.z + box.max.z) / 2 - car.at.z)).toBeLessThan(noted.w);
      }
      const paint = new THREE.Color();
      body?.getColorAt(i, paint);
      expect(paint.getHex()).toBe(car.paint);
    });
    materials.body.dispose();
    materials.trim.dispose();
  });

  it("turns a car's front the way it is parked", async () => {
    const materials = createCarMaterials();
    const gltf = await loadModel(CAR_FILES.saloon);
    const at = { x: 0, y: 0, z: 0, turn: Math.PI / 2 };
    const group = parkedCars(gltf, [{ model: "saloon", paint: 0xffffff, at }], materials);
    const box = new THREE.Box3();
    for (const mesh of group.children as THREE.InstancedMesh[]) {
      const matrix = new THREE.Matrix4();
      mesh.getMatrixAt(0, matrix);
      mesh.geometry.computeBoundingBox();
      box.union((mesh.geometry.boundingBox ?? new THREE.Box3()).clone().applyMatrix4(matrix));
    }
    const size = box.getSize(new THREE.Vector3());
    expect(Math.abs(size.x - CAR_MODELS.saloon.l)).toBeLessThan(EXACT);
    expect(Math.abs(size.z - CAR_MODELS.saloon.w)).toBeLessThan(EXACT);
    materials.body.dispose();
    materials.trim.dispose();
  });
});
