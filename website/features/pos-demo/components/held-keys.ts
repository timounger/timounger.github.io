/**
 * The keys held to move, and whether to move fast: while Shift is held, or
 * once it was tapped on the way, until all the keys that move are let go. So
 * Shift need not stay held while dragging with the right mouse button
 * (Firefox opens its menu for that, whatever the page says).
 *
 * @module
 */

/** The keys to move faster with. */
const FAST_KEYS = ["ShiftLeft", "ShiftRight"];

/** The keys held to move. */
export interface HeldKeys {
  /**
   * Whether a key is one of them.
   *
   * @param code - the key's code
   * @returns true if it moves or makes faster
   */
  knows: (code: string) => boolean;
  /**
   * A key is pressed.
   *
   * @param code - its code
   */
  press: (code: string) => void;
  /**
   * A key is let go.
   *
   * @param code - its code
   */
  release: (code: string) => void;
  /** Forgets them all. */
  clear: () => void;
  /** The held keys that move. */
  moving: () => string[];
  /** Whether to move fast. */
  fast: () => boolean;
}

/**
 * Keeps which keys are held to move.
 *
 * @param moves - the codes of the keys that move
 * @returns the held keys (none yet)
 */
export function createHeldKeys(moves: readonly string[]): HeldKeys {
  const held = new Set<string>();
  // Shift was held on the way: it stays fast until one stands
  let kept = false;
  const moving = (): string[] => moves.filter((code) => held.has(code));
  const fastHeld = (): boolean => FAST_KEYS.some((code) => held.has(code));
  return {
    knows: (code) => moves.includes(code) || FAST_KEYS.includes(code),
    press: (code) => {
      held.add(code);
      if (fastHeld() && moving().length > 0) kept = true;
    },
    release: (code) => {
      held.delete(code);
      if (moving().length === 0) kept = false;
    },
    clear: () => {
      held.clear();
      kept = false;
    },
    moving,
    fast: () => kept || fastHeld(),
  };
}
