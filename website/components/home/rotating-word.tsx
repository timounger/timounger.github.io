/**
 * Rotating word: the headline's last word, changing every few seconds.
 *
 * @module
 */
"use client";

import { useEffect, useState, type ReactElement } from "react";

/** How long each word stays (ms). */
const WORD_STAY_MS = 2600;

/** Looks of the word shown and of the others waiting their turn (stacked in the same place). */
const WORD_LOOK = {
  shown: "translate-y-0 opacity-100",
  waiting: "translate-y-3 opacity-0",
};

/** Props of {@link RotatingWord}. */
interface RotatingWordProps {
  /** The words in turn; the first is the one rendered on the server and read out by screen readers. */
  words: readonly string[];
}

/**
 * Shows one word after the other in the same place, in the brand's colour
 * gradient. The place is as wide as the widest word, so the text around it
 * stays put. A visitor who prefers reduced motion keeps the first word.
 *
 * @param props - the component's props
 * @param props.words - the words in turn
 * @returns the word
 */
export default function RotatingWord({ words }: RotatingWordProps): ReactElement {
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = still ? undefined : window.setInterval(() => setTurn((now) => now + 1), WORD_STAY_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      <span className="sr-only">{words[0]}</span>
      <span aria-hidden className="inline-grid justify-items-start align-bottom">
        {words.map((word, i) => (
          <span
            key={word}
            className={`col-start-1 row-start-1 bg-gradient-to-r from-brand-600 to-sky-400 bg-clip-text pb-1 text-transparent transition duration-500 ease-out dark:from-brand-400 dark:to-sky-300 ${
              i === turn % words.length ? WORD_LOOK.shown : WORD_LOOK.waiting
            }`}
          >
            {word}
          </span>
        ))}
      </span>
    </>
  );
}
