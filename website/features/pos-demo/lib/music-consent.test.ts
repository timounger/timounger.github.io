/**
 * Unit tests for remembering the consent to YouTube's player.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { MUSIC_CONSENT, musicConsentHolds } from "./music-consent";

describe("the consent to YouTube's player", () => {
  const day = 86_400_000;
  const now = 1_800_000_000_000;

  it("holds for about half a year after it was given", () => {
    expect(MUSIC_CONSENT.days).toBeGreaterThanOrEqual(180);
    expect(MUSIC_CONSENT.days).toBeLessThanOrEqual(186);
    expect(musicConsentHolds(String(now), now)).toBe(true);
    expect(musicConsentHolds(String(now - 30 * day), now)).toBe(true);
    expect(musicConsentHolds(String(now - (MUSIC_CONSENT.days - 1) * day), now)).toBe(true);
    expect(musicConsentHolds(String(now - MUSIC_CONSENT.days * day), now)).toBe(false);
    expect(musicConsentHolds(String(now - 400 * day), now)).toBe(false);
  });

  it("does not hold if nothing sensible is stored", () => {
    expect(musicConsentHolds(null, now)).toBe(false);
    expect(musicConsentHolds("", now)).toBe(false);
    expect(musicConsentHolds("yes", now)).toBe(false);
    // given in the future (a wrong clock, or tampered with)
    expect(musicConsentHolds(String(now + day), now)).toBe(false);
  });
});
