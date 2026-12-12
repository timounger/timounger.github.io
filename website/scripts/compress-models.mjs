/**
 * Shrinks the 3D models of the festival tent (public/pos-demo/people and
 * public/pos-demo/instruments) without changing how they look.
 *
 * For each .glb file it
 * - takes out the clips (walk, idle, sit) that many people share: those are
 *   kept once, in a file of their own (see CLIP_SETS), and the person's file
 *   only names its set (`asset.extras.clips`);
 * - drops the converter's leftovers on the nodes (`extras`);
 * - rounds the meshes' numbers further than anyone could see (see ROUNDING)
 *   and puts their points and triangles into an order that packs well; a
 *   file done is marked (`asset.extras.packed`) and not rounded again;
 * - writes the points' places as whole steps of their grid from the model's
 *   lowest corner (`asset.extras.places`: the `grid` and that `origin`). The
 *   view's loader turns them back into the very same places; another viewer
 *   would not;
 * - writes the skeleton's resting numbers no longer than they are exact;
 * - packs all of it with meshopt (EXT_meshopt_compression), unfiltered: what
 *   was rounded comes back exactly (a triangle may start at another of its
 *   corners, which draws the same). Skeletons and clips are not rounded.
 *
 * Each result is read back and compared with what went in before it is
 * written. Running the script again changes nothing; a new file is simply
 * picked up.
 *
 * @module
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { prune } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** The folder of the people's files. */
const PEOPLE_DIR = fileURLToPath(new URL("../public/pos-demo/people/", import.meta.url));
/** The folder of the instruments' files. */
const INSTRUMENTS_DIR = fileURLToPath(new URL("../public/pos-demo/instruments/", import.meta.url));
/**
 * The shared clips: each set's file is made from the named person's clips
 * (if it is not there yet); everyone with exactly those clips then uses it.
 */
const CLIP_SETS = { men: "achim", women: "alicia" };
/** The corners of a triangle. */
const CORNERS = 3;
/**
 * The marks of a file (`asset.extras.packed`): its meshes rounded and
 * ordered, and (the last one, of a finished file) its places written as
 * whole steps and its skeleton's numbers shortened.
 */
const PACKED = { rounded: 2, steps: 3 };
/** The most steps a place can be written in (16 bits). */
const STEPS_MAX = 65535;
/** The digits a resting number of the skeleton keeps (it was a 32-bit float: no more are exact). */
const DIGITS = 9;
/**
 * How the meshes' numbers are rounded: a point's place to a grid of
 * 1 / `grid` of the file's unit (a person is some 5 units tall: 0.02 mm at
 * most); a normal's and a weight's parts to whole `steps` (a normal turns by
 * 0.4 degrees at most; a point's weights still add up to exactly one); a
 * normal may be `long` off one before it is rounded.
 */
const ROUNDING = { grid: 8192, steps: { normal: 127, weight: 255 }, long: 0.01 };
/** The largest number of a byte (bones are numbered in bytes where they fit). */
const BYTE_MAX = 255;
/** A .glb file: where its length stands, where its first part (the JSON) starts and how parts are padded. */
const GLB = { length: 8, jsonLength: 12, json: 20, pad: 4 };

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });

let before = 0;
let after = 0;
const clipSets = await sharedClips();
for (const name of await models(PEOPLE_DIR)) await compress(join(PEOPLE_DIR, name), clipSets);
for (const name of await models(INSTRUMENTS_DIR)) await compress(join(INSTRUMENTS_DIR, name), new Map());
console.log(`\n${before} -> ${after} bytes`);

/**
 * The models of a folder (but the shared clips' files).
 *
 * @param dir - the folder
 * @returns their names
 */
async function models(dir) {
  const names = await readdir(dir);
  return names.filter((name) => name.endsWith(".glb") && !name.startsWith("clips-")).sort();
}

/**
 * A shared set's file.
 *
 * @param set - the set's name
 * @returns its path
 */
function clipsPath(set) {
  return join(PEOPLE_DIR, `clips-${set}.glb`);
}

/**
 * Reads a model.
 *
 * @param path - its file
 * @returns the model
 */
async function read(path) {
  const document = await io.readBinary(new Uint8Array(await readFile(path)));
  document.getLogger().info = () => undefined;
  document.getLogger().debug = () => undefined;
  return document;
}

/**
 * The shared sets' files, made from their people's clips where missing.
 *
 * @returns each set's name by its clips' print
 */
async function sharedClips() {
  const sets = new Map();
  for (const [set, person] of Object.entries(CLIP_SETS)) {
    const path = clipsPath(set);
    if (!existsSync(path)) {
      const source = await read(join(PEOPLE_DIR, `${person}.glb`));
      const print = clipsPrint(source);
      if (print === null) throw new Error(`${person}.glb has no clips to make clips-${set}.glb from`);
      // only the skeleton and its clips
      for (const mesh of source.getRoot().listMeshes()) mesh.dispose();
      for (const skin of source.getRoot().listSkins()) skin.dispose();
      await write(path, source, { clips: print, same: () => true });
    }
    const print = clipsPrint(await read(path));
    if (print === null) throw new Error(`clips-${set}.glb has no clips`);
    sets.set(print, set);
  }
  return sets;
}

/**
 * Shrinks one model in place.
 *
 * @param path - its file
 * @param sets - the shared sets by their clips' print
 */
async function compress(path, sets) {
  const document = await read(path);
  const root = document.getRoot();
  const print = clipsPrint(document);
  const set = print === null ? undefined : sets.get(print);
  if (set !== undefined) {
    for (const animation of root.listAnimations()) {
      for (const channel of animation.listChannels()) channel.dispose();
      for (const sampler of animation.listSamplers()) sampler.dispose();
      animation.dispose();
    }
    root.getAsset().extras = { ...root.getAsset().extras, clips: set };
  }
  const done = root.getAsset().extras?.packed ?? 0;
  if (done < PACKED.rounded) {
    roundMeshes(document);
    orderMeshes(document);
  }
  if (done < PACKED.steps) {
    shortenNodes(document);
    const places = placesInSteps(document);
    root.getAsset().extras = { ...root.getAsset().extras, ...(places ? { places } : {}), packed: PACKED.steps };
  }
  const shape = shapePrint(document);
  await write(path, document, {
    clips: set === undefined ? print : null,
    same: (written) => shapePrint(written) === shape,
  });
}

/**
 * A model's mesh numbers, each list once (the parts of a mesh share theirs).
 *
 * @param document - the model
 * @param semantic - which (a pattern of the attribute's name)
 * @returns the lists
 */
function attributes(document, semantic) {
  const found = new Set();
  for (const mesh of document.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      for (const name of primitive.listSemantics()) {
        if (semantic.test(name)) found.add(primitive.getAttribute(name));
      }
    }
  }
  return [...found];
}

/**
 * Rounds a model's mesh numbers (see ROUNDING): places stay floats on a
 * grid, normals and weights become bytes, the bones' numbers bytes too.
 *
 * @param document - the model
 */
function roundMeshes(document) {
  const { grid, steps, long } = ROUNDING;
  for (const position of attributes(document, /^POSITION$/)) {
    const array = position.getArray();
    if (!(array instanceof Float32Array)) throw new Error("places that are no floats");
    position.setArray(Float32Array.from(array, (v) => Math.round(v * grid) / grid));
  }
  for (const normal of attributes(document, /^NORMAL$/)) {
    const array = normal.getArray();
    if (!(array instanceof Float32Array)) throw new Error("normals that are no floats");
    const rounded = new Int8Array(array.length);
    for (let i = 0; i < array.length; i += CORNERS) {
      const length = Math.hypot(array[i], array[i + 1], array[i + 2]);
      if (Math.abs(length - 1) > long) throw new Error(`a normal ${length} long`);
      for (let k = 0; k < CORNERS; k++) rounded[i + k] = Math.round((array[i + k] / length) * steps.normal);
    }
    normal.setArray(rounded).setNormalized(true);
  }
  for (const weight of attributes(document, /^WEIGHTS_\d+$/)) {
    const array = weight.getArray();
    const size = weight.getElementSize();
    if (!(array instanceof Float32Array)) throw new Error("weights that are no floats");
    const rounded = new Uint8Array(array.length);
    for (let i = 0; i < array.length; i += size) rounded.set(sharedOut(array.subarray(i, i + size), steps.weight), i);
    weight.setArray(rounded).setNormalized(true);
  }
  for (const joint of attributes(document, /^JOINTS_\d+$/)) {
    const array = joint.getArray();
    if (array && array.every((v) => v <= BYTE_MAX)) joint.setArray(Uint8Array.from(array));
  }
  if (attributes(document, /^NORMAL$/).length > 0) document.createExtension(KHRMeshQuantization).setRequired(true);
}

/**
 * Writes a model's places as whole steps of their grid from its lowest
 * corner (they lie on the grid: nothing is lost).
 *
 * @param document - the model
 * @returns the grid and the corner, or null if the model is too big for it (then nothing is changed)
 */
function placesInSteps(document) {
  const { grid } = ROUNDING;
  const positions = attributes(document, /^POSITION$/);
  const origin = [Infinity, Infinity, Infinity];
  const reach = [-Infinity, -Infinity, -Infinity];
  for (const position of positions) {
    position.getArray().forEach((v, i) => {
      origin[i % CORNERS] = Math.min(origin[i % CORNERS], v);
      reach[i % CORNERS] = Math.max(reach[i % CORNERS], v);
    });
  }
  const fits = positions.length > 0 && reach.every((v, k) => (v - origin[k]) * grid <= STEPS_MAX);
  if (fits) {
    for (const position of positions) {
      const array = position.getArray();
      const steps = Uint16Array.from(array, (v, i) => Math.round((v - origin[i % CORNERS]) * grid));
      if (steps.some((step, i) => step / grid + origin[i % CORNERS] !== array[i]))
        throw new Error("places off the grid");
      position.setArray(steps).setNormalized(false);
    }
    document.createExtension(KHRMeshQuantization).setRequired(true);
  }
  return fits ? { grid, origin } : null;
}

/**
 * Writes the skeleton's resting numbers (each node's place, turn and size)
 * no longer than they are exact.
 *
 * @param document - the model
 */
function shortenNodes(document) {
  const short = (values) => values.map((v) => Number(v.toPrecision(DIGITS)));
  for (const node of document.getRoot().listNodes()) {
    node.setTranslation(short(node.getTranslation()));
    node.setRotation(short(node.getRotation()));
    node.setScale(short(node.getScale()));
  }
}

/**
 * Shares whole steps out by weights: each gets its part rounded down, the
 * steps left over go to those that lost most, so that all are given out.
 *
 * @param weights - the weights (not negative, not all zero)
 * @param steps - how many steps to share out
 * @returns each weight's steps
 */
function sharedOut(weights, steps) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!(sum > 0) || weights.some((v) => v < 0)) throw new Error(`weights ${Array.from(weights)}`);
  const exact = Array.from(weights, (v) => (v / sum) * steps);
  const shares = exact.map(Math.floor);
  const left = steps - shares.reduce((a, b) => a + b, 0);
  const byLoss = exact.map((v, i) => i).sort((a, b) => exact[b] - shares[b] - (exact[a] - shares[a]) || a - b);
  for (const i of byLoss.slice(0, left)) shares[i] += 1;
  return shares;
}

/**
 * Puts a model's points and triangles into an order that packs well: each
 * part's triangles so that they follow on each other, the points as the
 * triangles first use them. What is drawn stays the same. Only for meshes
 * whose parts all share the same points.
 *
 * @param document - the model
 */
function orderMeshes(document) {
  for (const mesh of document.getRoot().listMeshes()) {
    const primitives = mesh.listPrimitives();
    const shared = primitives.every(
      (primitive) =>
        primitive.getMode() === primitives[0].getMode() &&
        primitive.getIndices() !== null &&
        primitive.listTargets().length === 0 &&
        primitive.listSemantics().join() === primitives[0].listSemantics().join() &&
        primitive.listAttributes().every((attribute, i) => attribute === primitives[0].listAttributes()[i]),
    );
    const triangleMode = 4;
    if (!shared || primitives[0].getMode() !== triangleMode) continue;
    const count = primitives[0].getAttribute("POSITION").getCount();
    // each part's triangles in their new order (still by the points' old numbers)
    const ordered = primitives.map((primitive) => {
      const turned = Uint32Array.from(primitive.getIndices().getArray());
      const [renumbered] = MeshoptEncoder.reorderMesh(turned, true, false);
      const old = new Uint32Array(count);
      renumbered.forEach((now, was) => {
        if (now < count) old[now] = was;
      });
      return turned.map((now) => old[now]);
    });
    // the points as they are first used, the unused ones behind them
    const place = new Int32Array(count).fill(-1);
    let next = 0;
    for (const corners of ordered) {
      for (const point of corners) if (place[point] < 0) place[point] = next++;
    }
    for (let point = 0; point < count; point++) if (place[point] < 0) place[point] = next++;
    for (const attribute of primitives[0].listAttributes()) {
      const array = attribute.getArray();
      const size = attribute.getElementSize();
      const moved = array.slice();
      for (let point = 0; point < count; point++) {
        moved.set(array.subarray(point * size, (point + 1) * size), place[point] * size);
      }
      attribute.setArray(moved);
    }
    primitives.forEach((primitive, i) => {
      const indices = primitive.getIndices();
      indices.setArray(indices.getArray().constructor.from(ordered[i], (point) => place[point]));
    });
  }
}

/**
 * Packs a model and writes it, if reading it back gives what went in (and
 * the file is not that already).
 *
 * @param path - its file
 * @param document - the model
 * @param expected - what must come back
 * @param expected.clips - its clips' print
 * @param expected.same - whether its shape is right
 */
async function write(path, document, expected) {
  for (const node of document.getRoot().listNodes()) node.setExtras({});
  await document.transform(prune({ keepAttributes: true, keepLeaves: true }));
  document
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const bytes = withExactNodes(await io.writeBinary(document), document);
  const written = await io.readBinary(bytes);
  if (clipsPrint(written) !== expected.clips || !expected.same(written)) {
    throw new Error(`${path}: packed, it is not what it was`);
  }
  const old = existsSync(path) ? await readFile(path) : null;
  before += old ? old.length : 0;
  after += bytes.length;
  if (old === null || !old.equals(Buffer.from(bytes))) {
    await writeFile(path, bytes);
    console.log(`${path}: ${old ? old.length : 0} -> ${bytes.length}`);
  }
}

/**
 * Puts every node's place, turn and size into a written file exactly as the
 * model has them (the writer leaves out what is nearly the default).
 *
 * @param bytes - the written file
 * @param document - the model
 * @returns the file with the nodes as in the model
 */
function withExactNodes(bytes, document) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = GLB.json + view.getUint32(GLB.jsonLength, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(GLB.json, end)));
  const nodes = document.getRoot().listNodes();
  if (nodes.length !== (json.nodes ?? []).length) throw new Error("the written nodes are not the model's");
  nodes.forEach((node, i) => {
    const written = json.nodes[i];
    if ((written.name ?? "") !== node.getName())
      throw new Error(`the written node ${written.name} is not ${node.getName()}`);
    const exact = {
      translation: { value: node.getTranslation(), unset: [0, 0, 0] },
      rotation: { value: node.getRotation(), unset: [0, 0, 0, 1] },
      scale: { value: node.getScale(), unset: [1, 1, 1] },
    };
    for (const [key, { value, unset }] of Object.entries(exact)) {
      if (value.every((v, k) => v === unset[k])) delete written[key];
      else written[key] = value;
    }
  });
  let text = JSON.stringify(json);
  // (JSON is padded with spaces; all of it is ASCII but perhaps a name, so count bytes)
  let encoded = new TextEncoder().encode(text);
  if (encoded.length % GLB.pad !== 0) {
    text += " ".repeat(GLB.pad - (encoded.length % GLB.pad));
    encoded = new TextEncoder().encode(text);
  }
  const rest = bytes.subarray(end);
  const out = new Uint8Array(GLB.json + encoded.length + rest.length);
  out.set(bytes.subarray(0, GLB.json));
  out.set(encoded, GLB.json);
  out.set(rest, GLB.json + encoded.length);
  const outView = new DataView(out.buffer);
  outView.setUint32(GLB.length, out.length, true);
  outView.setUint32(GLB.jsonLength, encoded.length, true);
  return out;
}

/**
 * A print of a model's clips: the same for the same clips (names, bones,
 * times and values, bit for bit).
 *
 * @param document - the model
 * @returns the print, or null without clips
 */
function clipsPrint(document) {
  const animations = document.getRoot().listAnimations();
  const hash = createHash("sha256");
  for (const animation of animations) {
    hash.update(`clip ${animation.getName()};`);
    const channels = animation
      .listChannels()
      .map((channel) => ({ key: `${channel.getTargetNode()?.getName()} ${channel.getTargetPath()}`, channel }))
      .sort((a, b) => a.key.localeCompare(b.key));
    for (const { key, channel } of channels) {
      const sampler = channel.getSampler();
      hash.update(`${key} ${sampler?.getInterpolation()};`);
      hashArray(hash, sampler?.getInput());
      hashArray(hash, sampler?.getOutput());
    }
  }
  return animations.length === 0 ? null : hash.digest("hex");
}

/**
 * A print of a model's shape: the same for the same nodes, skins, materials
 * and meshes (every number bit for bit; a triangle may start at another of
 * its corners).
 *
 * @param document - the model
 * @returns the print
 */
function shapePrint(document) {
  const root = document.getRoot();
  const hash = createHash("sha256");
  for (const node of root.listNodes()) {
    const children = node.listChildren().map((child) => child.getName());
    hash.update(JSON.stringify([node.getName(), node.getTranslation(), node.getRotation(), node.getScale(), children]));
  }
  for (const skin of root.listSkins()) {
    hash.update(JSON.stringify(skin.listJoints().map((joint) => joint.getName())));
    hashArray(hash, skin.getInverseBindMatrices());
  }
  for (const mesh of root.listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      const material = primitive.getMaterial();
      hash.update(JSON.stringify([primitive.getMode(), material?.getName(), material?.getBaseColorFactor()]));
      for (const semantic of primitive.listSemantics().sort()) {
        hash.update(`${semantic};`);
        hashArray(hash, primitive.getAttribute(semantic));
      }
      hash.update(JSON.stringify(triangles(primitive.getIndices())));
    }
  }
  return hash.digest("hex");
}

/**
 * Adds an accessor's numbers to a print, bit for bit.
 *
 * @param hash - the print
 * @param accessor - the numbers
 */
function hashArray(hash, accessor) {
  const array = accessor?.getArray();
  if (!accessor || !array) {
    hash.update("none;");
  } else {
    hash.update(`${accessor.getType()} ${accessor.getComponentType()} ${accessor.getNormalized()} ${array.length};`);
    hash.update(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
  }
}

/**
 * A mesh's triangles, each starting at its lowest corner (packing may turn
 * a triangle, which draws the same).
 *
 * @param indices - the corners
 * @returns the corners, each triangle turned to its lowest first
 */
function triangles(indices) {
  const array = Array.from(indices?.getArray() ?? []);
  const turned = [];
  for (let i = 0; i + CORNERS <= array.length; i += CORNERS) {
    const corners = array.slice(i, i + CORNERS);
    const first = corners.indexOf(Math.min(...corners));
    turned.push(...corners.slice(first), ...corners.slice(0, first));
  }
  return turned;
}
