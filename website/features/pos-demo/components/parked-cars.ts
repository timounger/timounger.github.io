/**
 * Drawing the cars parked round the festival tent from their models' files:
 * every car of a model is one copy of the same two meshes (the body, each
 * copy in its own paint, and the trim with its colours at the points). A car
 * that drives has its wheels apart, so they can roll.
 *
 * @module
 */
import * as THREE from "three";
import { type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { splitWheels } from "../lib/car-wheels";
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

/** A car made to drive: its wheels turn on their axles. */
export interface RollingCar {
  /** The whole car, standing at the origin. */
  car: THREE.Group;
  /** Its axles with their wheels (turned round x) and the wheels' radius (cm). */
  axles: { wheels: THREE.Group; r: number }[];
  /** The geometries made for it (to be disposed with the view). */
  geometries: THREE.BufferGeometry[];
}

/**
 * One car of a model whose wheels can roll.
 *
 * @param gltf - the model's loaded file (its geometries stay the file's)
 * @param paint - the body's paint (sRGB, 0xrrggbb)
 * @param materials - the materials all cars share
 * @returns the car, its axles and what was made for it
 */
export function rollingCar(gltf: GLTF, paint: number, materials: CarMaterials): RollingCar {
  const car = new THREE.Group();
  const axles: RollingCar["axles"] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const size = new THREE.Matrix4().makeScale(CAR_SCALE, CAR_SCALE, CAR_SCALE);
  gltf.scene.updateWorldMatrix(true, true);
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const geometry = o.geometry as THREE.BufferGeometry;
    const add = (
      to: THREE.Group,
      shape: THREE.BufferGeometry,
      material: THREE.Material,
      matrix: THREE.Matrix4,
    ): void => {
      // (an instanced mesh as the parked cars', so that they share their materials' programs)
      const mesh = new THREE.InstancedMesh(shape, material, 1);
      mesh.setMatrixAt(0, matrix);
      if (material === materials.body) mesh.setColorAt(0, new THREE.Color(paint));
      to.add(mesh);
    };
    const placed = size.clone().multiply(o.matrixWorld);
    if (!geometry.hasAttribute("color") || !geometry.index) {
      add(car, geometry, materials.body, placed);
      return;
    }
    const points = geometry.getAttribute("position");
    const point = new THREE.Vector3();
    const places = Array.from({ length: points.count }, (_, i) =>
      point.fromBufferAttribute(points, i).applyMatrix4(o.matrixWorld).toArray(),
    ).flat();
    // the same points, but only these triangles
    const only = (index: number[]): THREE.BufferGeometry => {
      const shape = new THREE.BufferGeometry();
      for (const [name, attribute] of Object.entries(geometry.attributes)) shape.setAttribute(name, attribute);
      shape.setIndex(index);
      geometries.push(shape);
      return shape;
    };
    const split = splitWheels(places, geometry.index.array);
    add(car, only(split.rest), materials.trim, placed);
    for (const { index, y, z, r } of split.axles) {
      const wheels = new THREE.Group();
      wheels.position.set(0, y * CAR_SCALE, z * CAR_SCALE);
      const toAxle = new THREE.Matrix4().makeTranslation(0, -y * CAR_SCALE, -z * CAR_SCALE);
      add(wheels, only(index), materials.trim, toAxle.multiply(placed));
      car.add(wheels);
      axles.push({ wheels, r: r * CAR_SCALE });
    }
  });
  return { car, axles, geometries };
}
