/**
 * Drawing the cars parked round the festival tent from their models' files:
 * every car of a model is one copy of the same two meshes (the body, each
 * copy in its own paint, and the trim with its colours at the points).
 *
 * @module
 */
import * as THREE from "three";
import { type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { CAR_SCALE, type ParkedCar } from "../lib/festival-cars";

/** How the cars' surfaces look: the paint a little glossy, the trim dull. */
const CAR_LOOK = {
  body: { roughness: 0.45, metalness: 0.15 },
  trim: { roughness: 0.7, metalness: 0 },
};

/** The two materials all cars share. */
export interface CarMaterials {
  /** The body: white, coloured by each car's paint. */
  body: THREE.MeshStandardMaterial;
  /** Tyres, rims, windows and lights: coloured at the points. */
  trim: THREE.MeshStandardMaterial;
}

/**
 * Makes the materials all cars share (to be disposed with the view).
 *
 * @returns the materials
 */
export function createCarMaterials(): CarMaterials {
  return {
    body: new THREE.MeshStandardMaterial({ color: 0xffffff, ...CAR_LOOK.body }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, ...CAR_LOOK.trim }),
  };
}

/**
 * The cars of one model, all drawn from its loaded file.
 *
 * @param gltf - the model's loaded file (its geometries stay the file's)
 * @param cars - the cars of that model
 * @param materials - the materials all cars share
 * @returns a group holding the cars
 */
export function parkedCars(gltf: GLTF, cars: readonly ParkedCar[], materials: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  gltf.scene.updateWorldMatrix(true, true);
  const stand = new THREE.Object3D();
  const paint = new THREE.Color();
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const geometry = o.geometry as THREE.BufferGeometry;
    // (the trim's points carry their colours, the body's do not)
    const trim = geometry.hasAttribute("color");
    const copies = new THREE.InstancedMesh(geometry, trim ? materials.trim : materials.body, cars.length);
    cars.forEach((car, i) => {
      stand.position.set(car.at.x, car.at.y, car.at.z);
      stand.rotation.set(0, car.at.turn ?? 0, 0);
      stand.scale.setScalar(CAR_SCALE);
      stand.updateMatrix();
      copies.setMatrixAt(i, stand.matrix.clone().multiply(o.matrixWorld));
      if (!trim) copies.setColorAt(i, paint.setHex(car.paint));
    });
    copies.instanceMatrix.needsUpdate = true;
    if (copies.instanceColor) copies.instanceColor.needsUpdate = true;
    group.add(copies);
  });
  return group;
}
