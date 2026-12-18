/**
 * Makes the parked cars' models of the festival tent (public/pos-demo/cars)
 * from the bought-in car pack's OBJ files (Quaternius, "Realistic Car Pack",
 * November 2018, CC0).
 *
 * For each car it
 * - reads the points, the normals and the faces with their materials (the
 *   body and the wheels become one mesh: the cars only stand);
 * - turns the car so that its front looks along +z, and sets it down with
 *   the middle of its footprint at the origin;
 * - splits the faces in two parts: the `body` (the paint, which the view
 *   colours per car) and the `trim` (tyres, rims, windows and lights, their
 *   colours written to the points);
 * - joins equal points and packs the result with meshopt
 *   (EXT_meshopt_compression).
 *
 * It prints each car's size in centimetres: those go into `CAR_MODELS`
 * (features/pos-demo/lib/festival-cars.ts).
 *
 * Usage: node scripts/convert-cars.mjs <folder of the pack's OBJ files>
 *
 * @module
 */
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** The folder the cars' files are written to. */
const CARS_DIR = fileURLToPath(new URL("../public/pos-demo/cars/", import.meta.url));
/** The cars taken from the pack: the pack's file and the name of ours. */
const CARS = [
  { from: "NormalCar1", to: "saloon" },
  { from: "NormalCar2", to: "hatchback" },
  { from: "SUV", to: "suv" },
  { from: "SportsCar", to: "coupe" },
  { from: "SportsCar2", to: "sports" },
];
/**
 * The trim's colours by the pack's material names (linear, as glTF wants
 * them); every material not named here is the body's paint.
 */
const TRIM = {
  Black: [0.012, 0.012, 0.012],
  Grey: [0.16, 0.16, 0.16],
  Windows: [0.02, 0.025, 0.03],
  Headlights: [0.9, 0.85, 0.55],
  TailLights: [0.64, 0.074, 0.059],
};
/** The material whose faces tell where a car's front is. */
const FRONT = "Headlights";
/** The corners of a triangle and the numbers of a place. */
const CORNERS = 3;
/** Centimetres in a metre (the pack's unit), for the printed sizes. */
const CM = 100;

/**
 * Reads an OBJ file's faces as triangles.
 *
 * @param text - the file's text
 * @returns the triangles: each corner's place and normal, and the face's material
 */
function readObj(text) {
  const places = [];
  const normals = [];
  const triangles = [];
  let material = "";
  for (const line of text.split(/\r?\n/)) {
    const [word, ...rest] = line.trim().split(/\s+/);
    if (word === "v") places.push(rest.map(Number));
    else if (word === "vn") normals.push(rest.map(Number));
    else if (word === "usemtl") material = rest[0];
    else if (word === "f") {
      const corners = rest.map((corner) => {
        const [v, , vn] = corner.split("/").map(Number);
        return { place: places[v - 1], normal: normals[vn - 1] };
      });
      // (a face with more corners as a fan of triangles)
      for (let i = 1; i + 1 < corners.length; i++) {
        triangles.push({ material, corners: [corners[0], corners[i], corners[i + 1]] });
      }
    }
  }
  return triangles;
}

/**
 * Turns a car's triangles so that its front looks along +z and sets it down
 * with the middle of its footprint at the origin.
 *
 * @param triangles - the triangles (changed in place: new places and normals)
 * @returns the car's size: `w` across, `h` high, `l` long
 */
function setDown(triangles) {
  const all = triangles.flatMap((t) => t.corners.map((c) => c.place));
  const min = [0, 1, 2].map((axis) => Math.min(...all.map((p) => p[axis])));
  const max = [0, 1, 2].map((axis) => Math.max(...all.map((p) => p[axis])));
  const middle = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  const lights = triangles.filter((t) => t.material === FRONT).flatMap((t) => t.corners.map((c) => c.place[2]));
  const front = lights.reduce((sum, z) => sum + z, 0) / lights.length;
  // (half a turn round the upright axis where the front looks along -z)
  const way = front < middle[2] ? -1 : 1;
  for (const triangle of triangles) {
    triangle.corners = triangle.corners.map(({ place, normal }) => ({
      place: [way * (place[0] - middle[0]), place[1] - middle[1], way * (place[2] - middle[2])],
      normal: [way * normal[0], normal[1], way * normal[2]],
    }));
  }
  return { w: max[0] - min[0], h: max[1] - min[1], l: max[2] - min[2] };
}

/**
 * The numbers of a part's mesh: equal corners joined.
 *
 * @param triangles - the part's triangles
 * @param colours - whether each point gets its material's colour
 * @returns the points' places, normals and colours, and the triangles' corners
 */
function meshOf(triangles, colours) {
  const known = new Map();
  const position = [];
  const normal = [];
  const colour = [];
  const index = [];
  for (const triangle of triangles) {
    for (const corner of triangle.corners) {
      const key = [...corner.place, ...corner.normal, colours ? triangle.material : ""].join(" ");
      let at = known.get(key);
      if (at === undefined) {
        at = position.length / CORNERS;
        known.set(key, at);
        position.push(...corner.place);
        normal.push(...corner.normal);
        if (colours) colour.push(...TRIM[triangle.material]);
      }
      index.push(at);
    }
  }
  return { position, normal, colour, index };
}

/**
 * Writes a car's file.
 *
 * @param folder - the folder of the pack's OBJ files
 * @param car - which car: the pack's file and the name of ours
 * @returns nothing; the file is written and the car's size printed
 */
async function convert(folder, car) {
  const triangles = readObj(await readFile(join(folder, `${car.from}.obj`), "utf8"));
  const size = setDown(triangles);
  const document = new Document();
  const buffer = document.createBuffer();
  const mesh = document.createMesh(car.to);
  for (const part of ["body", "trim"]) {
    const trim = part === "trim";
    const own = triangles.filter((t) => t.material in TRIM === trim);
    const { position, normal, colour, index } = meshOf(own, trim);
    const primitive = document
      .createPrimitive()
      .setMaterial(document.createMaterial(part))
      .setIndices(document.createAccessor().setType("SCALAR").setArray(new Uint16Array(index)).setBuffer(buffer))
      .setAttribute(
        "POSITION",
        document.createAccessor().setType("VEC3").setArray(new Float32Array(position)).setBuffer(buffer),
      )
      .setAttribute(
        "NORMAL",
        document.createAccessor().setType("VEC3").setArray(new Float32Array(normal)).setBuffer(buffer),
      );
    if (trim) {
      primitive.setAttribute(
        "COLOR_0",
        document.createAccessor().setType("VEC3").setArray(new Float32Array(colour)).setBuffer(buffer),
      );
    }
    mesh.addPrimitive(primitive);
  }
  document.createScene().addChild(document.createNode(car.to).setMesh(mesh));
  await document.transform(meshopt({ encoder: MeshoptEncoder }));
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
  await io.write(join(CARS_DIR, `${car.to}.glb`), document);
  const cm = (v) => Math.round(v * CM);
  console.log(`${car.to}: { w: ${cm(size.w)}, h: ${cm(size.h)}, l: ${cm(size.l)} }`);
}

const folder = process.argv[2];
if (!folder) throw new Error("usage: node scripts/convert-cars.mjs <folder of the pack's OBJ files>");
await MeshoptEncoder.ready;
for (const car of CARS) await convert(folder, car);
