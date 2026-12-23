/**
 * Count-up: a number that counts up from zero as it scrolls into view.
 *
 * @module
 */
"use client";

import { useEffect, useRef, type ReactElement } from "react";

/** How long the counting takes (ms), how much of the number must be in view, and the easing's power. */
const COUNT_UP = { durationMs: 1400, threshold: 0.5, easePower: 3 };

/** Props of {@link CountUp}. */
interface CountUpProps {
  /** The number counted up to. */
  to: number;
}

/**
 * Shows a whole number. It is rendered as it is: only when it lies below the
 * window when the page has loaded does it count up from zero once it is
 * reached - and not at all when the visitor prefers reduced motion.
 *
 * @param props - the component's props
 * @param props.to - the number counted up to
 * @returns the number
 */
export default function CountUp({ to }: CountUpProps): ReactElement {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop: (() => void) | undefined;
    if (element && !still && "IntersectionObserver" in window) {
      const below = element.getBoundingClientRect().top >= window.innerHeight;
      if (below) {
        let frame = 0;
        /**
         * Counts up from the moment the number came into view.
         *
         * @param since - when it came into view
         */
        const count = (since: number): void => {
          const share = Math.min((performance.now() - since) / COUNT_UP.durationMs, 1);
          // (fast at first, slowing down towards the number)
          element.textContent = String(Math.round(to * (1 - (1 - share) ** COUNT_UP.easePower)));
          if (share < 1) frame = requestAnimationFrame(() => count(since));
        };
        element.textContent = "0";
        const observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              observer.disconnect();
              count(performance.now());
            }
          },
          { threshold: COUNT_UP.threshold },
        );
        observer.observe(element);
        stop = () => {
          observer.disconnect();
          cancelAnimationFrame(frame);
          element.textContent = String(to);
        };
      }
    }
    return stop;
  }, [to]);

  return (
    <span ref={ref} className="tabular-nums">
      {to}
    </span>
  );
}
