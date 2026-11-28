/**
 * Text of the Windows taskbar clock, shared by the 2D demo and the 3D view.
 *
 * @module
 */

/** How often the clock is refreshed, in milliseconds. */
export const CLOCK_REFRESH_MS = 30000;

/** Digits of the zero-padded clock parts (hours, minutes, day, month). */
const CLOCK_DIGITS = 2;

/**
 * Formats a moment like the Windows taskbar clock in German: local time
 * "HH:MM" and date "DD.MM.YYYY".
 *
 * @param now - the moment to show
 * @returns the time and date strings
 */
export function formatClock(now: Date): { time: string; date: string } {
  const pad = (value: number): string => String(value).padStart(CLOCK_DIGITS, "0");
  return {
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    date: `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`,
  };
}
