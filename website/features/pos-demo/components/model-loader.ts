/**
 * Loading the bought-in models (people and instruments): their files are
 * packed with meshopt, their points' places written as whole steps of a
 * grid, and the clips most people share are in files of their own (see
 * `scripts/compress-models.mjs`).
 *
 * @module
 */
import * as THREE from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { createLoadQueue, type LoadQueue } from "../lib/load-queue";
import { CLIP_FILES, type ClipSet } from "../lib/person-model";

/** The three axes of a place. */
const AXES = 3;

/**
 * A queue that loads models a few at a time, in the order asked for (the
 * urgent ones first).
 *
 * @param limit - how many load at a time
 * @returns the queue
 */
export function createModelQueue(limit: number): LoadQueue<GLTF> {
  return createLoadQueue(limit, fetchModel);
}

/**
 * Loads a model's file.
 *
 * @param url - the file
 * @returns the model, its points where they belong
 */
async function fetchModel(url: string): Promise<GLTF> {
  return unpacked(await modelLoader().loadAsync(url));
}

/**
 * Reads a model from its file's bytes.
 *
 * @param data - the bytes
 * @returns the model, its points where they belong
 */
export async function parseModel(data: ArrayBuffer): Promise<GLTF> {
  return unpacked(await modelLoader().parseAsync(data, ""));
}

/**
 * Gives a person's loaded file the clips it shares with others (they move
 * its bones by their names, the same in every file of a set).
 *
 * @param gltf - the person's loaded file
 * @param clipsOf - loads a shared set's file (best once for all)
 * @returns the file, with its clips
 */
export async function withSharedClips(gltf: GLTF, clipsOf: (set: ClipSet) => Promise<GLTF>): Promise<GLTF> {
  const set = sharedClipSet(gltf);
  if (set !== null) gltf.animations = (await clipsOf(set)).animations;
  return gltf;
}

/**
 * A loader that reads the packed files.
 *
 * @returns the loader
 */
function modelLoader(): GLTFLoader {
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
}

/**
 * Puts a loaded model's points back where they belong: a file that names
 * its grid (`asset.extras.places`) holds them as whole steps of it from the
 * model's lowest corner. The places come out exactly as they were written,
 * as floats again; meshes that shared their points still do.
 *
 * @param gltf - the loaded file
 * @returns it
 */
function unpacked(gltf: GLTF): GLTF {
  const places = (gltf.asset.extras as { places?: { grid: number; origin: number[] } } | undefined)?.places;
  const done = new Map<unknown, THREE.BufferAttribute>();
  gltf.scene.traverse((o) => {
    if (!places || !(o instanceof THREE.Mesh)) return;
    const geometry = o.geometry as THREE.BufferGeometry;
    const steps = geometry.getAttribute("position");
    if (steps.array instanceof Float32Array) return;
    let position = done.get(steps);
    if (!position) {
      const array = new Float32Array(steps.count * AXES);
      for (let i = 0; i < steps.count; i++) {
        for (let axis = 0; axis < AXES; axis++) {
          array[i * AXES + axis] = steps.getComponent(i, axis) / places.grid + places.origin[axis];
        }
      }
      position = new THREE.BufferAttribute(array, AXES);
      done.set(steps, position);
    }
    geometry.setAttribute("position", position);
    // (the file's bounds were in steps)
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  });
  return gltf;
}

/**
 * Which shared set of clips a person's file names instead of holding its own.
 *
 * @param gltf - the person's loaded file
 * @returns the set, or null if the file has its own clips
 */
function sharedClipSet(gltf: GLTF): ClipSet | null {
  const named: unknown = (gltf.asset.extras as { clips?: unknown } | undefined)?.clips;
  return typeof named === "string" && named in CLIP_FILES ? (named as ClipSet) : null;
}
