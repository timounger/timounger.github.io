/**
 * Scroll reveal: fades its content in as it scrolls into view.
 *
 * @module
 */
"use client";

import { useEffect, useRef, type ReactElement, type ReactNode } from "react";

/**
 * How content is revealed: the class that hides it until then (see globals.css),
 * the delay per place in a row, and how much of it must be in view.
 */
const REVEAL = { pendingClass: "reveal-pending", staggerMs: 80, threshold: 0.15 };

/** Props of {@link Reveal}. */
interface RevealProps {
  /** The content to reveal. */
  children: ReactNode;
  /** Extra classes for the wrapper (e.g. its place in a grid). */
  className?: string;
  /** Place in a row of revealed things: each later one follows a moment after. */
  order?: number;
}

/**
 * Wraps content that fades in and moves up a little once it scrolls into view.
 * It is rendered visible: only what lies below the window when the page has
 * loaded is hidden until it is reached - and nothing at all when the visitor
 * prefers reduced motion.
 *
 * @param props - the component's props
 * @param props.children - the content to reveal
 * @param props.className - extra classes for the wrapper
 * @param props.order - place in a row of revealed things
 * @returns the wrapper
 */
export default function Reveal({ children, className = "", order = 0 }: RevealProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop: (() => void) | undefined;
    if (element && !still && "IntersectionObserver" in window) {
      const below = element.getBoundingClientRect().top >= window.innerHeight;
      if (below) {
        element.classList.add(REVEAL.pendingClass);
        const observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              element.classList.remove(REVEAL.pendingClass);
              observer.disconnect();
            }
          },
          { threshold: REVEAL.threshold },
        );
        observer.observe(element);
        stop = () => {
          observer.disconnect();
          element.classList.remove(REVEAL.pendingClass);
        };
      }
    }
    return stop;
  }, []);

  return (
    <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${order * REVEAL.staggerMs}ms` }}>
      {children}
    </div>
  );
}
