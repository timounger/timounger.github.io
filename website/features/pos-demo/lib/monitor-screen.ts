/**
 * Layout of the monitor screen in the 3D view: the BonPrinter window on the
 * Windows desktop, with the taskbar at the bottom.
 *
 * @module
 */

/** Pixel size of the screen texture: the full-HD panel of the iiyama T1634MC. */
export const MONITOR_SCREEN = { w: 1920, h: 1080 };
/** Display scaling of the BonPrinter PC (150 %): taskbar and app are drawn that much larger. */
export const DISPLAY_SCALE = 1.5;
/** Height of the Windows 11 taskbar at 100 % scaling. */
const TASKBAR_HEIGHT_UNSCALED = 48;
/** Height of the Windows 11 taskbar on the screen (72 px at 150 %). */
export const TASKBAR_HEIGHT = TASKBAR_HEIGHT_UNSCALED * DISPLAY_SCALE;
/**
 * Width / height of the maximized BonPrinter window: the whole screen above the
 * taskbar (its screenshot, taken with a lower taskbar, is drawn to fill it).
 */
export const MAXIMIZED_ASPECT = MONITOR_SCREEN.w / (MONITOR_SCREEN.h - TASKBAR_HEIGHT);
/**
 * Sizes of the taskbar items at 100 % scaling (48 px taskbar), the same in the
 * 3D view's screen and the framed demo: the centred group (Start logo, search
 * box, File Explorer, the app with the line marking it as running, `gap`
 * apart) and the tray at the right: the on-screen keyboard and the network
 * icons (`icon` large, `gap` apart) and the clock (`right` in from the edge,
 * time over date `line` from the middle). Fonts as CSS / canvas font strings.
 */
export const TASKBAR_ITEMS = {
  gap: 14,
  logo: { pane: 10, gap: 2 },
  search: { w: 200, h: 32, icon: 6, padding: 16, font: "18px 'Segoe UI', Arial, sans-serif", label: "Suche" },
  folder: { w: 28, h: 21, tab: 10, tabH: 4 },
  icon: 30,
  underline: { w: 16, h: 3, below: 3 },
  tray: {
    right: 16,
    icon: 18,
    gap: 14,
    time: "15px 'Segoe UI', Arial, sans-serif",
    date: "13px 'Segoe UI', Arial, sans-serif",
    line: 9,
  },
};

/**
 * Where the tray's icons sit, left of the clock: the network globe, and the
 * on-screen keyboard left of it.
 *
 * @param right - where the clock ends at the right
 * @param clockWidth - how wide the clock's text is
 * @returns the left edges of the keyboard and the globe, and their size
 */
export function trayIcons(right: number, clockWidth: number): { keyboard: number; globe: number; size: number } {
  const { icon, gap } = TASKBAR_ITEMS.tray;
  const globe = right - clockWidth - gap - icon;
  return { keyboard: globe - gap - icon, globe, size: icon };
}

/** A size in screen pixels. */
interface Size {
  /** Width. */
  w: number;
  /** Height. */
  h: number;
}

/** A rectangle in screen pixels. */
export interface Rect {
  /** Left edge. */
  x: number;
  /** Top edge. */
  y: number;
  /** Width. */
  w: number;
  /** Height. */
  h: number;
}

/** Where window and taskbar sit on the screen. */
interface ScreenLayout {
  /** The app window, as large as fits above the taskbar without distortion, centred. */
  window: Rect;
  /** The taskbar across the bottom. */
  taskbar: Rect;
}

/**
 * Places the app window (the screenshot, with title, menu and status bar) and
 * the taskbar on the screen. The whole window stays visible: it is scaled to
 * fit above the taskbar and centred; the desktop shows beside it.
 *
 * @param screen - screen size in pixels
 * @param windowAspect - width / height of the app window
 * @param taskbarHeight - height of the taskbar in pixels
 * @returns the window and taskbar rectangles
 */
export function screenLayout(screen: Size, windowAspect: number, taskbarHeight: number): ScreenLayout {
  const desktop = { w: screen.w, h: screen.h - taskbarHeight };
  const w = Math.min(desktop.w, desktop.h * windowAspect);
  const h = w / windowAspect;
  return {
    window: { x: (desktop.w - w) / 2, y: (desktop.h - h) / 2, w, h },
    taskbar: { x: 0, y: desktop.h, w: screen.w, h: taskbarHeight },
  };
}
