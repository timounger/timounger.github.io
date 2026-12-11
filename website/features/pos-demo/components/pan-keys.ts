/**
 * Moving the view's middle with the keys (W A S D, Shift for faster), as an
 * alternative to dragging with the right mouse button: which keys are held,
 * read with every picture.
 *
 * @module
 */

/** The keys: which way each moves the view (forward, to the right). */
const KEYS: Record<string, { forward?: number; right?: number }> = {
  KeyW: { forward: 1 },
  KeyS: { forward: -1 },
  KeyA: { right: -1 },
  KeyD: { right: 1 },
};

/** The keys to move faster with. */
const FAST_KEYS = ["ShiftLeft", "ShiftRight"];

/** Which way the held keys move the view. */
export interface PanMove {
  /** Forward (1), back (-1) or neither. */
  forward: number;
  /** To the right (1), to the left (-1) or neither. */
  right: number;
  /** Whether to move faster. */
  fast: boolean;
}

/** The keys that move the view's middle. */
export interface PanKeys {
  /**
   * Listens to the keys, or stops listening (and forgets the held ones).
   *
   * @param on - whether to listen
   */
  listen: (on: boolean) => void;
  /** Which way the held keys move the view now. */
  read: () => PanMove;
}

/**
 * Whether a key press is meant for a field the visitor types in.
 *
 * @param target - where the key was pressed
 * @returns true if it is
 */
function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

/**
 * The keys that move the view's middle (not listening yet).
 *
 * @returns the keys
 */
export function createPanKeys(): PanKeys {
  const held = new Set<string>();
  let listening = false;
  const onKeyDown = (event: KeyboardEvent): void => {
    const known = event.code in KEYS || FAST_KEYS.includes(event.code);
    if (known && !typing(event.target) && !event.ctrlKey && !event.metaKey && !event.altKey) held.add(event.code);
  };
  const onKeyUp = (event: KeyboardEvent): void => {
    held.delete(event.code);
  };
  const onBlur = (): void => held.clear();
  return {
    listen: (on) => {
      if (on !== listening) {
        listening = on;
        const change = on ? "addEventListener" : "removeEventListener";
        window[change]("keydown", onKeyDown as EventListener);
        window[change]("keyup", onKeyUp as EventListener);
        window[change]("blur", onBlur);
        held.clear();
      }
    },
    read: () => {
      let forward = 0;
      let right = 0;
      for (const code of held) {
        forward += KEYS[code]?.forward ?? 0;
        right += KEYS[code]?.right ?? 0;
      }
      return { forward, right, fast: FAST_KEYS.some((code) => held.has(code)) };
    },
  };
}
