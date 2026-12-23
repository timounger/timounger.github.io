/**
 * Tilt card: leans towards the mouse pointer while it is over the card, a soft light on its edge following the pointer.
 *
 * @module
 */
"use client";

import { useRef, type PointerEvent, type ReactElement, type ReactNode } from "react";

/** How far the card leans at its edges (degrees), the depth of the view (px) and the card's middle (share). */
const TILT = { maxDegrees: 3, perspectivePx: 1000, middle: 0.5 };

/** Props of {@link TiltCard}. */
interface TiltCardProps {
  /** The card's content. */
  children: ReactNode;
  /** The card's classes. */
  className?: string;
}

/**
 * A card that leans a little towards the mouse pointer, a soft light on its
 * edge following the pointer (see `.glow-card` in globals.css). Touch and pen
 * leave it as it is; a visitor who prefers reduced motion gets the light only.
 *
 * @param props - the component's props
 * @param props.children - the card's content
 * @param props.className - the card's classes
 * @returns the card
 */
export default function TiltCard({ children, className = "" }: TiltCardProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);

  /**
   * Leans the card towards the pointer.
   *
   * @param event - the pointer's move over the card
   */
  const lean = (event: PointerEvent<HTMLDivElement>): void => {
    const element = ref.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (element && event.pointerType === "mouse") {
      const box = element.getBoundingClientRect();
      element.style.setProperty("--glow-x", `${event.clientX - box.left}px`);
      element.style.setProperty("--glow-y", `${event.clientY - box.top}px`);
    }
    if (element && event.pointerType === "mouse" && !still) {
      const box = element.getBoundingClientRect();
      const across = (event.clientX - box.left) / box.width - TILT.middle;
      const down = (event.clientY - box.top) / box.height - TILT.middle;
      const [aboutX, aboutY] = [-down * 2 * TILT.maxDegrees, across * 2 * TILT.maxDegrees];
      element.style.transform = `perspective(${TILT.perspectivePx}px) rotateX(${aboutX}deg) rotateY(${aboutY}deg)`;
    }
  };

  /** Lays the card flat again. */
  const rest = (): void => {
    if (ref.current) ref.current.style.transform = "";
  };

  return (
    <div
      ref={ref}
      onPointerMove={lean}
      onPointerLeave={rest}
      className={`glow-card transition-transform duration-200 ease-out ${className}`}
    >
      {children}
    </div>
  );
}
