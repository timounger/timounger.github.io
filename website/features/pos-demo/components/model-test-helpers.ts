/**
 * Shared helper of the tests that read the bought-in models' files.
 *
 * @module
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { CLIP_FILES, type ClipSet } from "../lib/person-model";
import { parseModel, withSharedClips } from "./model-loader";

/** The shared clips' files, each read once. */
const CLIPS = new Map<ClipSet, Promise<GLTF>>();

/**
 * Loads a model's file from the public folder as the view does: unpacked,
 * its points where they belong, a person with the clips it shares.
 *
 * @param path - the file as the site serves it (`/pos-demo/...`)
 * @returns the parsed glTF
 */
export async function loadModel(path: string): Promise<GLTF> {
  return withSharedClips(await parse(path), (set) => {
    const clips = CLIPS.get(set) ?? parse(CLIP_FILES[set]);
    CLIPS.set(set, clips);
    return clips;
  });
}

/**
 * Parses a file of the public folder.
 *
 * @param path - the file as the site serves it
 * @returns the parsed glTF
 */
function parse(path: string): Promise<GLTF> {
  const bytes = readFileSync(join("public", path));
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return parseModel(data);
}
