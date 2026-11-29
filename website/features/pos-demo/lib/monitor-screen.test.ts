/**
 * Unit tests for the layout of the monitor screen in the 3D view.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { SCREEN_ASPECT } from "./box-model";
import {
  DISPLAY_SCALE,
  MONITOR_SCREEN,
  TASKBAR_HEIGHT,
  TASKBAR_ITEMS,
  MAXIMIZED_ASPECT,
  screenLayout,
  trayIcons,
} from "./monitor-screen";

describe("MONITOR_SCREEN", () => {
  it("has the shape of the monitor's visible area, so the screen is not distorted", () => {
    expect(MONITOR_SCREEN.w / MONITOR_SCREEN.h).toBeCloseTo(SCREEN_ASPECT, 2);
  });

  it("uses the 72 px taskbar of Windows 11 at 150 % display scaling", () => {
    expect(DISPLAY_SCALE).toBe(1.5);
    expect(TASKBAR_HEIGHT).toBe(72);
  });

  it("fills the whole screen above the taskbar with the maximized app window", () => {
    const { window } = screenLayout(MONITOR_SCREEN, MAXIMIZED_ASPECT, TASKBAR_HEIGHT);
    expect(window.x).toBeCloseTo(0);
    expect(window.y).toBeCloseTo(0);
    expect(window.w).toBeCloseTo(MONITOR_SCREEN.w);
    expect(window.h).toBeCloseTo(MONITOR_SCREEN.h - TASKBAR_HEIGHT);
  });
});

describe("trayIcons", () => {
  it("puts the network globe left of the clock and the keyboard left of it, a gap apart, as large as the tray's icons", () => {
    const right = 1000;
    const clock = 70;
    const { keyboard, globe, size } = trayIcons(right, clock);
    const { gap, icon } = TASKBAR_ITEMS.tray;
    expect(size).toBe(icon);
    expect(globe + size + gap).toBeCloseTo(right - clock, 5);
    expect(keyboard + size + gap).toBeCloseTo(globe, 5);
  });
});

describe("screenLayout", () => {
  const screen = { w: 1920, h: 1080 };

  it("puts the taskbar across the whole width at the bottom", () => {
    const { taskbar } = screenLayout(screen, 1000 / 640, 48);
    expect(taskbar).toEqual({ x: 0, y: 1032, w: 1920, h: 48 });
  });

  it("keeps a narrower window whole: full height, centred and undistorted", () => {
    const { window } = screenLayout(screen, 1000 / 640, 48);
    expect(window.y).toBe(0);
    expect(window.h).toBeCloseTo(1032);
    expect(window.w / window.h).toBeCloseTo(1000 / 640);
    expect(window.x).toBeCloseTo((1920 - window.w) / 2);
  });

  it("limits a very wide window by the screen width and centres it vertically", () => {
    const { window } = screenLayout(screen, 4, 48);
    expect(window.x).toBe(0);
    expect(window.w).toBe(1920);
    expect(window.h).toBeCloseTo(480);
    expect(window.y).toBeCloseTo((1032 - 480) / 2);
  });
});
