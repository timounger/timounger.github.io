/**
 * Unit tests for finding the wheels in the cars' own files.
 *
 * @module
 */
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { createCarMaterials, rollingCar } from "../components/parked-cars";
import { loadModel } from "../components/model-test-helpers";
import { CAR_FILES, CAR_MODELS, type CarModel } from "./festival-cars";

describe("the driving cars' wheels", () => {
  it.each(Object.keys(CAR_FILES) as CarModel[])("turn on two axles apart from the %s's body", async (model) => {
    const gltf = await loadModel(CAR_FILES[model]);
    const { car, axles } = rollingCar(gltf, 0xffffff, createCarMaterials());
    expect(axles).toHaveLength(2);
    // the front one before the rear one, both wheels on the ground and round about their axle
    expect(axles[0].wheels.position.z).toBeGreaterThan(0);
    expect(axles[1].wheels.position.z).toBeLessThan(0);
    for (const { wheels, r } of axles) {
      expect(r).toBeGreaterThan(20);
      expect(r).toBeLessThan(35);
      expect(Math.abs(wheels.position.y - r)).toBeLessThan(0.5);
      const mesh = wheels.children[0] as THREE.InstancedMesh;
      const matrix = new THREE.Matrix4();
      mesh.getMatrixAt(0, matrix);
      const points = mesh.geometry.getAttribute("position");
      const used = [...new Set(mesh.geometry.index?.array ?? [])];
      const places = used.map((i) => new THREE.Vector3().fromBufferAttribute(points, i).applyMatrix4(matrix));
      expect(used).toHaveLength(2 * 788);
      expect(Math.max(...places.map((p) => Math.hypot(p.y, p.z)))).toBeLessThan(r + 0.5);
      expect(Math.min(...places.map((p) => p.x))).toBeLessThan(-50);
      expect(Math.max(...places.map((p) => p.x))).toBeGreaterThan(50);
    }
    // nothing is lost: the parts' triangles together are the file's
    const corners = (root: THREE.Object3D): number => {
      let sum = 0;
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) sum += (o.geometry as THREE.BufferGeometry).index?.count ?? 0;
      });
      return sum;
    };
    expect(corners(car)).toBe(corners(gltf.scene));
    expect(CAR_MODELS[model].h).toBeGreaterThan(2 * axles[0].r);
  });
});
