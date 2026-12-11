/**
 * A button for the privacy policy that takes back the consent to YouTube's
 * player (the tent's music in the live demo's 3D view).
 *
 * @module
 */
"use client";

import { useState, type ReactElement } from "react";
import { clearMusicConsent } from "../lib/music-consent";

/**
 * Takes the stored consent back with a click and says so.
 *
 * @returns the button, then the confirmation
 */
export default function MusicConsentRevoke(): ReactElement {
  const [revoked, setRevoked] = useState(false);
  return revoked ? (
    <span role="status" className="font-medium text-slate-900 dark:text-white">
      Ihre Zustimmung wurde widerrufen und aus Ihrem Browser gelöscht.
    </span>
  ) : (
    <button
      type="button"
      onClick={() => {
        clearMusicConsent();
        setRevoked(true);
      }}
      className="rounded-lg bg-slate-200 px-3 py-1.5 text-sm font-medium text-slate-800 transition hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
    >
      YouTube-Zustimmung widerrufen
    </button>
  );
}
