/**
 * The bought-in instruments (glTF files): where they are, how they are
 * measured and how they are dressed in the scene's materials.
 *
 * @module
 */
import { type BoxMaterial, type Vec3 } from "./box-model";

/** The files, under the public folder. */
export const INSTRUMENT_FILES = {
  trumpet: "/pos-demo/instruments/trumpet.glb",
  horn: "/pos-demo/instruments/horn.glb",
} as const;

/** Which of the files. */
export type InstrumentFile = keyof typeof INSTRUMENT_FILES;

/**
 * How the files are made and used: each in cm, the mouthpiece's tip at the
 * origin, turned as played (facing +z, upright); the `way` each points from
 * there (turned in the scene onto where its player's drawn one points): the
 * trumpet along its length, the horn to its bell's middle; the scene's
 * material for each of their materials (by name); their largest size.
 */
export const INSTRUMENT_MODEL: {
  way: Readonly<Record<InstrumentFile, Vec3>>;
  dress: Readonly<Record<string, BoxMaterial>>;
  maxBytes: number;
} = {
  way: {
    trumpet: { x: 0, y: 0, z: 1 },
    horn: { x: -0.5188, y: -0.8501, z: -0.0904 },
  },
  dress: { Brass: "brass", Black: "black", Silver: "chrome", Pearl: "sumupWhite" },
  maxBytes: 250_000,
};
