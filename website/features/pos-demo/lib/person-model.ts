/**
 * The bought-in people (glTF files with a skeleton and animations): where
 * they are, how they are measured, how they are dressed in the scene's
 * materials, and the arithmetic to put their arms in the scene's poses and
 * play their walk as far as they have walked.
 *
 * @module
 */
import { type BoxMaterial, type BoxPart, type Vec3 } from "./box-model";

/** The files (Quaternius, CC0), under the public folder. */
export const PERSON_FILES = {
  alica: "/pos-demo/people/alica.glb",
  jenny: "/pos-demo/people/jenny.glb",
  roland: "/pos-demo/people/roland.glb",
  ute: "/pos-demo/people/ute.glb",
} as const;

/** Which of the files. */
export type PersonFile = keyof typeof PERSON_FILES;

/**
 * How the files are measured and used: each one's `top` (its head's top, in
 * the file's units) and `height` in the scene (cm); the `stride` (how far the
 * planted foot moves in one walk cycle, in the file's units; the same for
 * both); the `clips` played; the arms' `bones` (shoulder to wrist, the right
 * one at -x as the scene's figures), the head's top and a foot; the parts
 * (by their material in the file) that what is worn is fitted onto; the files'
 * largest size; the black `band` on the right wrist (cm: round, wide, how far
 * along the forearm; drawn with so many segments); the `apron` (cm: wide,
 * from the waist's bone to `below` the knee, `gap` off the body (looked for
 * within `reach` across and `band` up and down), drawn in `columns` and
 * `rows`, its top `hips` of it hanging from the hips alone); the name
 * `badge` (cm: round, `x` to the side, `up` above the torso's bone, `gap` off
 * the shirt; drawn with so many segments and a texture so many pixels wide).
 */
export const PERSON = {
  top: { alica: 457, jenny: 457, roland: 472, ute: 457 } satisfies Record<PersonFile, number>,
  height: { alica: 158, jenny: 166, roland: 176, ute: 166 } satisfies Record<PersonFile, number>,
  stride: 468,
  clips: { walk: "walk", idle: "idle" },
  bones: {
    right: ["UpperArmR", "LowerArmR", "PalmR"],
    left: ["UpperArmL", "LowerArmL", "PalmL"],
    top: "Head_end",
    foot: "FootL",
    apron: { hips: "Hips", right: "UpperLegR", left: "UpperLegL", waist: "Abdomen", knee: "LowerLegR" },
  },
  wornOn: ["Skin", "Shirt", "Shirt2", "Jacket", "LightJacket", "Pants"] as readonly string[],
  maxBytes: 600_000,
  band: { r: 3.2, w: 3, along: 0.85, segments: 16 },
  badge: { r: 3.4, x: 8, up: 16, gap: 0.5, segments: 24, pixels: 128 },
  apron: { w: 36, below: 6, gap: 0.6, columns: 10, rows: 12, hips: 0.2, reach: 9, band: 4 },
} as const;

/** A figure from a file: which, its dress (the file's material names to the scene's), parts drawn with it. */
export interface PersonFigure {
  /** Which file. */
  file: PersonFile;
  /** The scene's material for each of the file's materials (by name). */
  dress: Readonly<Record<string, BoxMaterial>>;
  /** An apron worn on it (moving with its hips and thighs), in this material. */
  apron?: BoxMaterial;
  /** The name on a round badge on its chest. */
  badge?: string;
  /** Which side of the chest the badge is on (the left if not said). */
  badgeOn?: "left" | "right";
}

/**
 * Where the elbow goes for the hand to reach a point: the upper arm and the
 * forearm keep their lengths, the elbow bends out towards the pole; out of
 * reach, the arm points straight at the target.
 *
 * @param shoulder - the shoulder
 * @param target - where the wrist goes
 * @param upper - the upper arm's length
 * @param fore - the forearm's length
 * @param pole - which way the elbow bends
 * @returns the elbow
 */
export function twoBoneElbow(shoulder: Vec3, target: Vec3, upper: number, fore: number, pole: Vec3): Vec3 {
  const to = { x: target.x - shoulder.x, y: target.y - shoulder.y, z: target.z - shoulder.z };
  const d = Math.hypot(to.x, to.y, to.z);
  const way = { x: to.x / d, y: to.y / d, z: to.z / d };
  if (d >= upper + fore) {
    return { x: shoulder.x + way.x * upper, y: shoulder.y + way.y * upper, z: shoulder.z + way.z * upper };
  }
  const along = (upper * upper - fore * fore + d * d) / (2 * d);
  const bend = Math.sqrt(Math.max(0, upper * upper - along * along));
  // the pole, less its part along the arm: the way the elbow bends (down if the pole lies on the arm's line)
  const p = { x: pole.x - shoulder.x, y: pole.y - shoulder.y, z: pole.z - shoulder.z };
  const on = p.x * way.x + p.y * way.y + p.z * way.z;
  let out = { x: p.x - way.x * on, y: p.y - way.y * on, z: p.z - way.z * on };
  let size = Math.hypot(out.x, out.y, out.z);
  if (size === 0) {
    out = { x: way.x * way.y, y: way.y * way.y - 1, z: way.z * way.y };
    size = Math.hypot(out.x, out.y, out.z);
  }
  return {
    x: shoulder.x + way.x * along + (out.x / size) * bend,
    y: shoulder.y + way.y * along + (out.y / size) * bend,
    z: shoulder.z + way.z * along + (out.z / size) * bend,
  };
}

/** An arm's elbow and hand (its forearm's end). */
export interface ArmPose {
  /** The elbow. */
  elbow: Vec3;
  /** The hand (the forearm's end). */
  hand: Vec3;
}

/**
 * The elbows and hands of a pose's drawn arms: the right arm's (`…-arm-1`,
 * `…-forearm-1`) and the left's.
 *
 * @param parts - the arms' parts
 * @returns the right and the left arm
 */
export function armPose(parts: readonly BoxPart[]): [ArmPose, ArmPose] {
  const end = (suffix: string): Vec3 => {
    const tube = parts.find((p) => p.kind === "tube" && p.name.endsWith(suffix));
    if (tube?.kind !== "tube") throw new Error(`no ${suffix}`);
    return tube.points[tube.points.length - 1];
  };
  const arm = (k: number): ArmPose => ({ elbow: end(`-arm-${k}`), hand: end(`-forearm-${k}`) });
  return [arm(1), arm(2)];
}

/**
 * Where in the walk clip someone is who has walked so far: one cycle per
 * stride (scaled into the scene), round and round.
 *
 * @param walked - how far it has walked (cm)
 * @param seconds - the clip's length
 * @param scale - the file's units to the scene's
 * @returns the clip's time
 */
export function gaitTime(walked: number, seconds: number, scale: number): number {
  const cycles = walked / (PERSON.stride * scale);
  return (cycles - Math.floor(cycles)) * seconds;
}

/** The apron's measures, in the figure's units: wide, its top and bottom, off the body, its grid, how much hangs from the hips. */
export interface ApronSize {
  /** Wide. */
  w: number;
  /** Its top's height. */
  top: number;
  /** Its bottom's height. */
  bottom: number;
  /** How far in front of the body. */
  gap: number;
  /** Its grid across. */
  columns: number;
  /** Its grid down. */
  rows: number;
  /** The top part of it (a share of its height) hanging from the hips alone. */
  hips: number;
}

/** A sheet of cloth: its points, each one's weights (the hips, the right and the left thigh), its triangles. */
export interface Sheet {
  /** The points. */
  positions: Vec3[];
  /** Each point's weights: the hips, the right thigh, the left thigh (adding up to 1). */
  weights: [number, number, number][];
  /** Its triangles (facing +z). */
  indices: number[];
}

/**
 * An apron worn close in front of the body: each point `gap` before the
 * body's front there; its top moving with the hips, further down more and
 * more with the thigh on its side (so it swings with the legs).
 *
 * @param size - its measures
 * @param front - how far forward the body is at a point (across, height)
 * @returns the sheet
 */
export function apronSheet(size: ApronSize, front: (x: number, y: number) => number): Sheet {
  const { w, top, bottom, gap, columns, rows, hips } = size;
  const positions: Vec3[] = [];
  const weights: [number, number, number][] = [];
  for (let r = 0; r <= rows; r++) {
    const down = r / rows;
    const y = r === rows ? bottom : top - (top - bottom) * down;
    const onHips = down <= hips ? 1 : 1 - (down - hips) / (1 - hips);
    for (let c = 0; c <= columns; c++) {
      const x = -w / 2 + (w * c) / columns;
      const side = (2 * x) / w;
      positions.push({ x, y, z: front(x, y) + gap });
      weights.push([onHips, ((1 - onHips) * (1 - side)) / 2, ((1 - onHips) * (1 + side)) / 2]);
    }
  }
  const indices: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const a = r * (columns + 1) + c;
      const b = a + 1;
      const d = a + columns + 1;
      indices.push(a, d, b, b, d, d + 1);
    }
  }
  return { positions, weights, indices };
}
