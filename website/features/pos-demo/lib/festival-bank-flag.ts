/**
 * The flag before the bank, drawn after a photo of it: a tall banner on a
 * steel pole, held out at its top by an arm and waving a little below it. Its
 * print is on the side towards the street the right way round and shows
 * through mirrored on the other one, as on the real cloth.
 *
 * @module
 */
import type { BoxPart, Vec3 } from "./box-model";
import { FESTIVAL_GROUNDS_SPOTS, post } from "./festival-scene";
import { bar, ORIGIN } from "./festival-shapes";

const { ground: GROUND } = FESTIVAL_GROUNDS_SPOTS;

/** The banner (cm): how wide and high it is. */
export const BANK_FLAG_SIZE = { w: 120, h: 300 };

/** The pole at the wall by the tree, in the bank's frame, with its black cap. */
const POLE = { x: -900, z: 2272, r: 4, h: 530, cap: { r: 7, h: 5 } };

/** The arm along the banner's upper edge, and the rings that hold its side to the pole. */
const ARM = { up: 512, r: 1.2 };
const RINGS = { count: 4, from: 40, every: 72, r: 0.6 };

/** The cloth: how far from the pole's middle it begins, into how many fields it is cut. */
const CLOTH = { gap: 7, across: 14, down: 12 };

/** Its waves: how deep they get, how many lie across and down, how much narrower its foot hangs. */
const WAVES = { deep: 13, across: 1.5, down: 0.7, narrower: 0.07 };

/**
 * A point of the waving cloth: still along the pole and the arm, the deeper in
 * waves the farther from both.
 *
 * @param across - how far from the pole (0 to 1)
 * @param down - how far from the upper edge (0 to 1)
 * @returns the point
 */
function clothAt(across: number, down: number): Vec3 {
  const turn = 2 * Math.PI * (across * WAVES.across + down * WAVES.down);
  return {
    x: POLE.x + CLOTH.gap + BANK_FLAG_SIZE.w * across * (1 - WAVES.narrower * down),
    y: GROUND + ARM.up - BANK_FLAG_SIZE.h * down,
    z: POLE.z + WAVES.deep * Math.sqrt(across * down) * Math.sin(turn),
  };
}

/**
 * The flag before the bank.
 *
 * @param name - makes a part's whole name of its own one
 * @returns its parts, in the bank's frame
 */
export function bankFlag(name: (part: string) => string): BoxPart[] {
  const { across, down } = CLOTH;
  const top = GROUND + POLE.h;
  return [
    post(name("flag-pole"), "stainless", POLE, GROUND, top, POLE.r),
    post(name("flag-cap"), "black", POLE, top, top + POLE.cap.h, POLE.cap.r),
    bar(name("flag-arm"), "stainless", { ...clothAt(0, 0), x: POLE.x }, clothAt(1, 0), ARM.r),
    ...Array.from({ length: RINGS.count }, (_, k) => {
      const held = clothAt(0, (RINGS.from + k * RINGS.every) / BANK_FLAG_SIZE.h);
      return bar(name(`flag-ring-${k + 1}`), "black", { ...held, x: POLE.x }, held, RINGS.r);
    }),
    ...Array.from({ length: across * down }, (_, k): BoxPart => {
      const column = k % across;
      const row = Math.floor(k / across);
      const [left, right] = [column / across, (column + 1) / across];
      const [upper, lower] = [row / down, (row + 1) / down];
      return {
        kind: "quad",
        name: name(`flag-cloth-${k + 1}`),
        material: "printBankFlag",
        picture: true,
        clip: { left, right, bottom: 1 - lower, top: 1 - upper },
        points: [clothAt(left, lower), clothAt(right, lower), clothAt(right, upper), clothAt(left, upper)],
        position: ORIGIN,
      };
    }),
  ];
}
