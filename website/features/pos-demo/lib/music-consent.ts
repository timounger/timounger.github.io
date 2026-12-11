/**
 * The visitor's consent to load YouTube's player for the tent's music:
 * remembered in the browser's local storage for some months (never sent
 * anywhere), so they are not asked again with every visit, and taken back
 * whenever they want.
 *
 * @module
 */

/** Where the consent is kept (the time it was given), and for how many `days` it holds. */
export const MUSIC_CONSENT = { key: "bonprinter-youtube-consent", days: 183 };

/** Milliseconds in a day. */
const MS_PER_DAY = 86_400_000;

/**
 * Whether a stored consent still holds.
 *
 * @param stored - what is stored (the time it was given, in milliseconds), or null
 * @param now - the time now, in milliseconds
 * @returns true if it was given and not too long ago
 */
export function musicConsentHolds(stored: string | null, now: number): boolean {
  const given = stored === null ? Number.NaN : Number(stored);
  return Number.isFinite(given) && given <= now && now - given < MUSIC_CONSENT.days * MS_PER_DAY;
}

/**
 * Whether the visitor has agreed to YouTube's player being loaded (and that
 * still holds). An outdated consent is removed.
 *
 * @returns true if they have
 */
export function readMusicConsent(): boolean {
  let holds = false;
  try {
    const stored = localStorage.getItem(MUSIC_CONSENT.key);
    holds = musicConsentHolds(stored, Date.now());
    if (stored !== null && !holds) localStorage.removeItem(MUSIC_CONSENT.key);
  } catch {
    // no storage (blocked by the browser): asked with every visit
  }
  return holds;
}

/** Remembers that the visitor has agreed, from now on. */
export function saveMusicConsent(): void {
  try {
    localStorage.setItem(MUSIC_CONSENT.key, String(Date.now()));
  } catch {
    // no storage: the consent holds for this visit only
  }
}

/** Takes the visitor's consent back: they are asked again before the player is loaded. */
export function clearMusicConsent(): void {
  try {
    localStorage.removeItem(MUSIC_CONSENT.key);
  } catch {
    // no storage: nothing was kept
  }
}
