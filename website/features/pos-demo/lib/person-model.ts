/**
 * The bought-in people (glTF files with a skeleton and animations): where
 * they are, how they are measured, how they are dressed in the scene's
 * materials, and the arithmetic to put their arms in the scene's poses and
 * play their walk as far as they have walked.
 *
 * @module
 */
import { type BoxMaterial, type BoxPart, type Vec3 } from "./box-model";

/**
 * The files (Quaternius, CC0), under the public folder: the people of the
 * band and the waiters, the guests' templates (no one in particular: several
 * looks, each repeated) and me at the register.
 */
export const PERSON_FILES = {
  alica: "/pos-demo/people/alica.glb",
  jenny: "/pos-demo/people/jenny.glb",
  roland: "/pos-demo/people/roland.glb",
  ute: "/pos-demo/people/ute.glb",
  maren: "/pos-demo/people/maren.glb",
  monja: "/pos-demo/people/monja.glb",
  annalena: "/pos-demo/people/annalena.glb",
  ina: "/pos-demo/people/ina.glb",
  kathrin: "/pos-demo/people/kathrin.glb",
  luisa: "/pos-demo/people/luisa.glb",
  stefan: "/pos-demo/people/stefan.glb",
  alicia: "/pos-demo/people/alicia.glb",
  elke: "/pos-demo/people/elke.glb",
  eva: "/pos-demo/people/eva.glb",
  pia: "/pos-demo/people/pia.glb",
  steffi: "/pos-demo/people/steffi.glb",
  sofie: "/pos-demo/people/sofie.glb",
  dirigentin: "/pos-demo/people/dirigentin.glb",
  kim: "/pos-demo/people/kim.glb",
  steffenSax: "/pos-demo/people/steffen-sax.glb",
  achim: "/pos-demo/people/achim.glb",
  andreas: "/pos-demo/people/andreas.glb",
  steffenFlugel: "/pos-demo/people/steffen-flugel.glb",
  timo: "/pos-demo/people/timo.glb",
  robin: "/pos-demo/people/robin.glb",
  marcel: "/pos-demo/people/marcel.glb",
  martin: "/pos-demo/people/martin.glb",
  alexander: "/pos-demo/people/alexander.glb",
  felix: "/pos-demo/people/felix.glb",
  matthias: "/pos-demo/people/matthias.glb",
  maxi: "/pos-demo/people/maxi.glb",
  florian: "/pos-demo/people/florian.glb",
  markusB: "/pos-demo/people/markus-b.glb",
  markusS: "/pos-demo/people/markus-s.glb",
  steffenTenor: "/pos-demo/people/steffen-tenor.glb",
  dennis: "/pos-demo/people/dennis.glb",
  matthiasG: "/pos-demo/people/matthias-g.glb",
  matthiasW: "/pos-demo/people/matthias-w.glb",
  maex: "/pos-demo/people/maex.glb",
  guenter: "/pos-demo/people/guenter.glb",
  hans: "/pos-demo/people/hans.glb",
  markus: "/pos-demo/people/markus.glb",
  julia: "/pos-demo/people/julia.glb",
  christiane: "/pos-demo/people/christiane.glb",
  tanja: "/pos-demo/people/tanja.glb",
  uteClarinet: "/pos-demo/people/ute-clarinet.glb",
  carolin: "/pos-demo/people/carolin.glb",
  daniel: "/pos-demo/people/daniel.glb",
  eckhard: "/pos-demo/people/eckhard.glb",
  markusHorn: "/pos-demo/people/markus-horn.glb",
  christoph: "/pos-demo/people/christoph.glb",
  guestWoman1: "/pos-demo/people/guest-woman-1.glb",
  guestWoman2: "/pos-demo/people/guest-woman-2.glb",
  guestWoman3: "/pos-demo/people/guest-woman-3.glb",
  guestWoman4: "/pos-demo/people/guest-woman-4.glb",
  guestMan1: "/pos-demo/people/guest-man-1.glb",
  guestMan2: "/pos-demo/people/guest-man-2.glb",
  guestMan3: "/pos-demo/people/guest-man-3.glb",
  guestMan4: "/pos-demo/people/guest-man-4.glb",
  timoRegister: "/pos-demo/people/timo-register.glb",
} as const;

/** Which of the files. */
export type PersonFile = keyof typeof PERSON_FILES;

/**
 * The clips (walk, idle, sit) most of the people share, each set in a file of
 * its own beside theirs: a person's file names its set instead of holding
 * the same clips again (`asset.extras.clips`, see
 * `scripts/compress-models.mjs`, which also rounds and packs the meshes).
 */
export const CLIP_FILES = {
  men: "/pos-demo/people/clips-men.glb",
  women: "/pos-demo/people/clips-women.glb",
} as const;

/** Which of the shared sets of clips. */
export type ClipSet = keyof typeof CLIP_FILES;

/**
 * How the files are measured and used: each one's `top` (its head's top, in
 * the file's units) and `height` in the scene (cm); the `stride` (how far the
 * planted foot moves in one walk cycle, in the file's units; the same for
 * both); the `clips` played; the arms' `bones` (shoulder to wrist, the right
 * one at -x as the scene's figures), the fingers' tips (the right's, the
 * left's), the legs' (hip to ankle), the hips',
 * the head's top and a foot; sitting
 * (`sit`: the moment of its clip shown, the thighs `on` the seat and the
 * back `back` before the chair's (cm, its points more than `above` over the
 * thighs); legs too short for the seat: sitting `forward` cm further forward
 * for each cm they lack, the thighs sloping down; the feet pointed at
 * most `tiptoe` (radians, found in so many `steps`) to reach the floor, the
 * lips' part and the mouthpiece `mouth` cm in front of them); the parts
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
  top: {
    alica: 457,
    jenny: 457,
    roland: 472,
    ute: 457,
    maren: 457,
    monja: 457,
    annalena: 457,
    ina: 457,
    kathrin: 457,
    luisa: 457,
    stefan: 472,
    alicia: 457,
    elke: 457,
    eva: 457,
    pia: 457,
    steffi: 457,
    sofie: 457,
    dirigentin: 457,
    kim: 472,
    steffenSax: 472,
    achim: 472,
    andreas: 472,
    steffenFlugel: 472,
    timo: 472,
    robin: 472,
    marcel: 472,
    martin: 472,
    alexander: 472,
    felix: 472,
    matthias: 472,
    maxi: 472,
    florian: 472,
    markusB: 472,
    markusS: 472,
    steffenTenor: 472,
    dennis: 472,
    matthiasG: 472,
    matthiasW: 472,
    maex: 472,
    guenter: 472,
    hans: 472,
    markus: 472,
    julia: 457,
    christiane: 457,
    tanja: 457,
    uteClarinet: 457,
    carolin: 457,
    daniel: 472,
    eckhard: 472,
    markusHorn: 472,
    christoph: 472,
    guestWoman1: 457,
    guestWoman2: 457,
    guestWoman3: 457,
    guestWoman4: 457,
    guestMan1: 472,
    guestMan2: 472,
    guestMan3: 472,
    guestMan4: 472,
    timoRegister: 472,
  } satisfies Record<PersonFile, number>,
  height: {
    alica: 158,
    jenny: 166,
    roland: 176,
    ute: 166,
    maren: 168,
    monja: 168,
    annalena: 172,
    ina: 168,
    kathrin: 170,
    luisa: 165,
    stefan: 178,
    alicia: 165,
    elke: 166,
    eva: 163,
    pia: 167,
    steffi: 170,
    sofie: 164,
    dirigentin: 168,
    kim: 178,
    steffenSax: 180,
    achim: 176,
    andreas: 182,
    steffenFlugel: 177,
    timo: 184,
    robin: 181,
    marcel: 179,
    martin: 183,
    alexander: 180,
    felix: 182,
    matthias: 186,
    maxi: 178,
    florian: 185,
    markusB: 179,
    markusS: 177,
    steffenTenor: 181,
    dennis: 183,
    matthiasG: 176,
    matthiasW: 184,
    maex: 179,
    guenter: 175,
    hans: 172,
    markus: 180,
    julia: 172,
    christiane: 166,
    tanja: 168,
    uteClarinet: 164,
    carolin: 169,
    daniel: 181,
    eckhard: 176,
    markusHorn: 178,
    christoph: 182,
    guestWoman1: 170,
    guestWoman2: 163,
    guestWoman3: 160,
    guestWoman4: 167,
    guestMan1: 179,
    guestMan2: 184,
    guestMan3: 172,
    guestMan4: 177,
    timoRegister: 184,
  } satisfies Record<PersonFile, number>,
  stride: 468,
  clips: { walk: "walk", idle: "idle", sit: "sit" },
  sit: { at: 1, on: 0.3, back: 1, above: 10, forward: 1.5, tiptoe: 1, steps: 12, lips: "Lips", mouth: 1 },
  bones: {
    right: ["UpperArmR", "LowerArmR", "PalmR"],
    left: ["UpperArmL", "LowerArmL", "PalmL"],
    fingers: ["FingersR_end", "FingersL_end"],
    top: "Head_end",
    head: "Head",
    foot: "FootL",
    legs: { right: ["UpperLegR", "LowerLegR", "FootR"], left: ["UpperLegL", "LowerLegL", "FootL"] },
    hips: "Hips",
    apron: { hips: "Hips", right: "UpperLegR", left: "UpperLegL", waist: "Abdomen", knee: "LowerLegR" },
  },
  wornOn: ["Skin", "Shirt", "Shirt2", "Jacket", "LightJacket", "Pants"] as readonly string[],
  // a uniform's collar made neat (a file with a `vest` has one): the `neck`'s lower rim drawn in under it (to
  // `tuck` of its width), the `shirt`'s collar and what lies on it (`onShirt`) brought forward before the vest
  // by `lift` (a share of the collar's height; less and less below the collar, over `fade` of its height); the
  // `jacket`'s collar `loose` (so many times as wide) round the neck: what of it is within `reach` neck rims'
  // widths of the neck's middle, fading out over `fade` of that width below the rim; its own rim there evened
  // out in so many `passes`
  collar: {
    neck: "Skin",
    vest: "Vest",
    shirt: "Shirt",
    jacket: "Jacket",
    onShirt: ["Cord", "Silver"] as readonly string[],
    tuck: 0.7,
    lift: 0.06,
    loose: 1.12,
    reach: 1.6,
    fade: 0.6,
    passes: 4,
  },
  // the bones that move the head alone (it and its end)
  headBones: /^Head/,
  maxBytes: 220_000,
  band: { r: 3.2, w: 3, along: 0.85, segments: 16 },
  badge: { r: 3.4, x: 8, up: 16, gap: 0.5, segments: 24, pixels: 128 },
  apron: { w: 36, below: 6, gap: 0.6, columns: 10, rows: 12, hips: 0.2, reach: 9, band: 4 },
} as const;

/** How a person is built, against the file's body (as the files' people, after photos of them). */
export interface PersonBuild {
  /** How much wider the trunk is round its spine and the thighs round their bones (1: as the file's). */
  girth: number;
  /** How much further the belly stands out in front (a share of how far it does in the file). */
  belly: number;
}

/**
 * The people built otherwise than the file's body (the others are as it):
 * slimmer (`girth` under 1), sturdier, broader, with a belly. The bones it
 * goes by: the trunk's (`trunk`, round an upright line through them, its
 * `back` only by that share of it, as it leans against a chair's), the
 * belly's (`belly`, its weight there pushing it forward, the hips' `hips` of
 * it), the thighs' (`thighs`: each from its bone to the next, by `thigh` of
 * the girth).
 */
export const PERSON_BUILD = {
  bones: {
    trunk: ["Hips", "Abdomen", "Torso"],
    belly: "Abdomen",
    hips: "Hips",
    thighs: [
      ["UpperLegL", "LowerLegL"],
      ["UpperLegR", "LowerLegR"],
    ],
  },
  hipsShare: 0.5,
  back: 0.3,
  thigh: 0.4,
  people: {
    maren: { girth: 0.96, belly: 0 },
    monja: { girth: 1.08, belly: 0.05 },
    annalena: { girth: 0.95, belly: 0 },
    ina: { girth: 0.94, belly: 0 },
    kathrin: { girth: 1.12, belly: 0.1 },
    luisa: { girth: 0.94, belly: 0 },
    alicia: { girth: 0.94, belly: 0 },
    elke: { girth: 1.05, belly: 0.05 },
    eva: { girth: 0.97, belly: 0 },
    kim: { girth: 0.96, belly: 0 },
    pia: { girth: 0.94, belly: 0 },
    steffenSax: { girth: 1.05, belly: 0.08 },
    steffi: { girth: 0.95, belly: 0 },
    sofie: { girth: 0.94, belly: 0 },
    dennis: { girth: 0.96, belly: 0 },
    matthiasG: { girth: 1.04, belly: 0.06 },
    matthiasW: { girth: 1.05, belly: 0.03 },
    robin: { girth: 1.06, belly: 0.05 },
    martin: { girth: 1.08, belly: 0.08 },
    alexander: { girth: 1.1, belly: 0.08 },
    matthias: { girth: 1.07, belly: 0.04 },
    markusS: { girth: 1.05, belly: 0.06 },
    steffenTenor: { girth: 1.08, belly: 0.08 },
    hans: { girth: 0.95, belly: 0.03 },
    markus: { girth: 1.16, belly: 0.14 },
    dirigentin: { girth: 1.1, belly: 0.05 },
    julia: { girth: 0.93, belly: 0 },
    christiane: { girth: 1.02, belly: 0.03 },
    tanja: { girth: 1.12, belly: 0.08 },
    uteClarinet: { girth: 0.95, belly: 0 },
    carolin: { girth: 0.94, belly: 0 },
    daniel: { girth: 0.97, belly: 0 },
    eckhard: { girth: 1.1, belly: 0.12 },
    markusHorn: { girth: 1.05, belly: 0.05 },
    christoph: { girth: 1.03, belly: 0.03 },
    guestWoman1: { girth: 0.94, belly: 0 },
    guestWoman2: { girth: 1.1, belly: 0.08 },
    guestWoman4: { girth: 1.02, belly: 0.03 },
    guestMan1: { girth: 0.96, belly: 0 },
    guestMan2: { girth: 1.12, belly: 0.12 },
    guestMan3: { girth: 0.97, belly: 0.04 },
    guestMan4: { girth: 1.05, belly: 0.06 },
  } satisfies Partial<Record<PersonFile, PersonBuild>>,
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
  /** Another file's head worn instead of its own (face, hair, glasses): which, and how that is dressed. */
  head?: { file: PersonFile; dress: Readonly<Record<string, BoxMaterial>> };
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
 * The elbows and hands of a pose's drawn arms: the right arm's (`â€¦-arm-1`,
 * `â€¦-forearm-1`) and the left's.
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
