/**
 * Unit tests for the taskbar clock text.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { formatClock } from "./clock";

describe("formatClock", () => {
  it("shows the local time as HH:MM and the date as DD.MM.YYYY, with leading zeros", () => {
    expect(formatClock(new Date(2026, 0, 5, 9, 7))).toEqual({ time: "09:07", date: "05.01.2026" });
  });

  it("keeps two-digit values unchanged", () => {
    expect(formatClock(new Date(2026, 10, 28, 23, 45))).toEqual({ time: "23:45", date: "28.11.2026" });
  });
});
