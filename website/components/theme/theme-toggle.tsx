/**
 * Button that toggles between light and dark theme.
 *
 * @module
 */
"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { type ReactElement } from "react";
import { flushSync } from "react-dom";
import { useMounted } from "@/components/util/use-mounted";

/**
 * Button that toggles between light and dark theme. Renders a static
 * placeholder before mount to avoid a hydration mismatch, then reflects the
 * resolved theme. Where the browser can, the two looks blend into each other
 * (unless the visitor prefers reduced motion).
 */
export default function ThemeToggle(): ReactElement {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();

  if (!mounted) {
    return (
      <button
        type="button"
        aria-label="Theme wechseln"
        className="rounded-md p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <Sun size={20} />
      </button>
    );
  }

  const isDark = resolvedTheme === "dark";
  const label = isDark ? "Dunkel - auf Hell umschalten" : "Hell - auf Dunkel umschalten";

  /** Switches to the other theme, the page blending from the one look into the other. */
  const toggle = (): void => {
    const next = isDark ? "light" : "dark";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !("startViewTransition" in document)) {
      setTheme(next);
    } else {
      document.startViewTransition(() => flushSync(() => setTheme(next)));
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      aria-label={label}
      className="rounded-md p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      {isDark ? <Moon size={20} /> : <Sun size={20} />}
    </button>
  );
}
