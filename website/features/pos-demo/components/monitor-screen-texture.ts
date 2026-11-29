/**
 * Screen of the monitor in the 3D view, drawn into a canvas texture: the whole
 * BonPrinter window (title, menu and status bar) on the Windows desktop, and the
 * Windows 11 taskbar below it with the current time, kept up to date.
 *
 * @module
 */
import * as THREE from "three";
import { CLOCK_REFRESH_MS, formatClock } from "../lib/clock";
import {
  DISPLAY_SCALE,
  MONITOR_SCREEN,
  TASKBAR_HEIGHT,
  TASKBAR_ITEMS,
  screenLayout,
  trayIcons,
  type Rect,
} from "../lib/monitor-screen";

/** Colors of desktop and taskbar, as in the 2D demo. */
const LOOK = {
  /** Wallpaper: dark blue radial gradient (color stops from the middle outwards). */
  wallpaper: [
    { at: 0, color: "#0d56a0" },
    { at: 0.42, color: "#07336a" },
    { at: 0.72, color: "#041d3c" },
    { at: 1, color: "#02101f" },
  ],
  taskbar: "#1f1f1f",
  logo: "#2b88d8",
  text: "#d4d4d8",
  search: "rgba(255, 255, 255, 0.1)",
  folder: { tab: "#c8881f", body: "#f6c64b" },
  running: "rgba(255, 255, 255, 0.8)",
};

/** Sizes of the taskbar items at 100 % scaling (48 px taskbar); drawn enlarged by the display scaling. */
const BAR = TASKBAR_ITEMS;

/**
 * Adds a rectangle with rounded corners to the path (arcTo, since roundRect is
 * missing in the older browsers the site supports).
 *
 * @param context - the canvas context
 * @param x - left edge
 * @param y - top edge
 * @param w - width
 * @param h - height
 * @param r - corner radius
 */
function roundedRect(context: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

/** Images on the screen; drawn once they have loaded. */
interface ScreenImages {
  /** Screenshot of the BonPrinter window. */
  window: HTMLImageElement;
  /** BonPrinter app icon in the taskbar. */
  icon: HTMLImageElement;
}

/**
 * Tells whether an image has loaded and can be drawn.
 *
 * @param image - the image
 * @returns true once its pixels are available
 */
function isLoaded(image: HTMLImageElement): boolean {
  return image.complete && image.naturalWidth > 0;
}

/**
 * Draws the taskbar: centred Start logo, search box, File Explorer and the
 * running BonPrinter app; time and date at the right.
 *
 * @param context - the canvas context
 * @param bar - the taskbar rectangle
 * @param icon - the app icon
 * @param now - the moment the clock shows
 */
function drawTaskbar(context: CanvasRenderingContext2D, bar: Rect, icon: HTMLImageElement, now: Date): void {
  context.fillStyle = LOOK.taskbar;
  context.fillRect(bar.x, bar.y, bar.w, bar.h);
  // Draw the items in unscaled units: the transform enlarges them like the display scaling does
  context.save();
  context.translate(bar.x, bar.y);
  context.scale(DISPLAY_SCALE, DISPLAY_SCALE);
  drawTaskbarItems(context, { x: 0, y: 0, w: bar.w / DISPLAY_SCALE, h: bar.h / DISPLAY_SCALE }, icon, now);
  context.restore();
}

/**
 * Draws the items of the taskbar at 100 % scaling.
 *
 * @param context - the canvas context, scaled to the display scaling
 * @param bar - the taskbar rectangle in unscaled units
 * @param icon - the app icon
 * @param now - the moment the clock shows
 */
function drawTaskbarItems(context: CanvasRenderingContext2D, bar: Rect, icon: HTMLImageElement, now: Date): void {
  const middle = bar.y + bar.h / 2;
  const logoSize = 2 * BAR.logo.pane + BAR.logo.gap;
  const items = [logoSize, BAR.search.w, BAR.folder.w, BAR.icon];
  const groupWidth = items.reduce((sum, width) => sum + width, 0) + (items.length - 1) * BAR.gap;
  let x = bar.x + (bar.w - groupWidth) / 2;

  // Start: the four panes of the Windows logo
  context.fillStyle = LOOK.logo;
  for (const [col, row] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]) {
    const step = BAR.logo.pane + BAR.logo.gap;
    context.fillRect(x + col * step, middle - logoSize / 2 + row * step, BAR.logo.pane, BAR.logo.pane);
  }
  x += logoSize + BAR.gap;

  // Search box with magnifier
  const search = BAR.search;
  context.fillStyle = LOOK.search;
  roundedRect(context, x, middle - search.h / 2, search.w, search.h, search.h / 2);
  context.fill();
  context.strokeStyle = LOOK.text;
  context.lineWidth = 2;
  const lens = { x: x + search.padding + search.icon, y: middle - 1 };
  context.beginPath();
  context.arc(lens.x, lens.y, search.icon, 0, 2 * Math.PI);
  context.moveTo(lens.x + search.icon * Math.SQRT1_2, lens.y + search.icon * Math.SQRT1_2);
  context.lineTo(lens.x + search.icon * 2, lens.y + search.icon * 2);
  context.stroke();
  context.fillStyle = LOOK.text;
  context.font = search.font;
  context.textBaseline = "middle";
  context.textAlign = "left";
  context.fillText(search.label, lens.x + search.icon * 2 + search.padding / 2, middle);
  x += search.w + BAR.gap;

  // File Explorer: a yellow folder
  const folder = BAR.folder;
  const folderTop = middle - folder.h / 2;
  context.fillStyle = LOOK.folder.tab;
  context.fillRect(x, folderTop, folder.tab, folder.tabH);
  context.fillStyle = LOOK.folder.body;
  context.fillRect(x, folderTop + folder.tabH, folder.w, folder.h - folder.tabH);
  x += folder.w + BAR.gap;

  // BonPrinter app, marked as running
  if (isLoaded(icon)) context.drawImage(icon, x, middle - BAR.icon / 2, BAR.icon, BAR.icon);
  const line = BAR.underline;
  context.fillStyle = LOOK.running;
  roundedRect(context, x + (BAR.icon - line.w) / 2, middle + BAR.icon / 2 + line.below, line.w, line.h, line.h / 2);
  context.fill();

  // Clock: time above date, right-aligned
  const { time, date } = formatClock(now);
  const tray = BAR.tray;
  context.fillStyle = LOOK.text;
  context.textAlign = "right";
  const right = bar.x + bar.w - tray.right;
  context.font = tray.time;
  const timeWidth = context.measureText(time).width;
  context.fillText(time, right, middle - tray.line);
  context.font = tray.date;
  const dateWidth = context.measureText(date).width;
  context.fillText(date, right, middle + tray.line);

  // Left of the clock: the on-screen keyboard and the network (no internet: a globe), as in the framed demo
  const icons = trayIcons(right, Math.max(timeWidth, dateWidth));
  context.strokeStyle = LOOK.text;
  context.lineWidth = TRAY_STROKE;
  drawKeyboardIcon(context, icons.keyboard, middle - icons.size / 2, icons.size);
  drawGlobeIcon(context, icons.globe, middle - icons.size / 2, icons.size);
}

/** Line width of the tray's outline icons (like the framed demo's). */
const TRAY_STROKE = 1.5;
/**
 * The keyboard icon's proportions, as shares of its size: the body's height
 * and corner, three rows of keys (`keys` across, the last row the space bar).
 */
const KEYBOARD_ICON = { h: 0.66, corner: 0.12, keys: 5, key: 0.07, space: 0.5 };

/**
 * Draws the on-screen keyboard icon: a rounded outline with rows of keys and a space bar.
 *
 * @param context - the canvas context
 * @param x - left edge
 * @param y - top edge
 * @param size - width and height of the icon's square
 */
function drawKeyboardIcon(context: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const { h, corner, keys, key, space } = KEYBOARD_ICON;
  const top = y + (size * (1 - h)) / 2;
  const height = size * h;
  roundedRect(context, x, top, size, height, size * corner);
  context.stroke();
  context.fillStyle = LOOK.text;
  const dot = size * key;
  const rows = 3;
  for (let row = 0; row < rows - 1; row++) {
    for (let k = 0; k < keys; k++) {
      const cx = x + (size * (k + 1)) / (keys + 1);
      const cy = top + (height * (row + 1)) / (rows + 1);
      context.fillRect(cx - dot / 2, cy - dot / 2, dot, dot);
    }
  }
  const spaceW = size * space;
  context.fillRect(x + (size - spaceW) / 2, top + (height * rows) / (rows + 1) - dot / 2, spaceW, dot);
}

/**
 * Draws the network icon for "no internet": a globe with its meridian, equator and two latitudes.
 *
 * @param context - the canvas context
 * @param x - left edge
 * @param y - top edge
 * @param size - width and height of the icon's square
 */
function drawGlobeIcon(context: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const r = size / 2 - TRAY_STROKE;
  const cx = x + size / 2;
  const cy = y + size / 2;
  // the outline and the meridian (an upright ellipse)
  context.beginPath();
  context.arc(cx, cy, r, 0, 2 * Math.PI);
  context.stroke();
  context.beginPath();
  context.ellipse(cx, cy, r / 2, r, 0, 0, 2 * Math.PI);
  context.stroke();
  // the equator, and a latitude above and below it
  context.beginPath();
  context.moveTo(cx - r, cy);
  context.lineTo(cx + r, cy);
  for (const side of [-1, 1]) {
    const dy = (side * r) / 2;
    const half = Math.sqrt(r * r - dy * dy);
    context.moveTo(cx - half, cy + dy);
    context.lineTo(cx + half, cy + dy);
  }
  context.stroke();
}

/**
 * Draws the whole screen: wallpaper, app window and taskbar.
 *
 * @param canvas - the canvas of the screen texture
 * @param images - window screenshot and app icon
 * @param windowAspect - width / height of the window (its screenshot is drawn to fill it)
 * @param now - the moment the clock shows
 */
function drawScreen(canvas: HTMLCanvasElement, images: ScreenImages, windowAspect: number, now: Date): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const layout = screenLayout(MONITOR_SCREEN, windowAspect, TASKBAR_HEIGHT);
  const { w, h } = MONITOR_SCREEN;
  const wallpaper = context.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
  for (const stop of LOOK.wallpaper) wallpaper.addColorStop(stop.at, stop.color);
  context.fillStyle = wallpaper;
  context.fillRect(0, 0, w, h);
  const { window } = layout;
  if (isLoaded(images.window)) context.drawImage(images.window, window.x, window.y, window.w, window.h);
  drawTaskbar(context, layout.taskbar, images.icon, now);
}

/**
 * Creates the monitor screen texture and keeps its clock current.
 *
 * @param windowSrc - URL of the window screenshot
 * @param iconSrc - URL of the app icon
 * @param windowAspect - width / height of the window (its screenshot is drawn to fill it)
 * @returns the texture and a function that stops the clock and frees it
 */
export function createMonitorScreen(
  windowSrc: string,
  iconSrc: string,
  windowAspect: number,
): { texture: THREE.CanvasTexture; dispose: () => void } {
  const canvas = document.createElement("canvas");
  canvas.width = MONITOR_SCREEN.w;
  canvas.height = MONITOR_SCREEN.h;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const images: ScreenImages = { window: new Image(), icon: new Image() };
  const redraw = (): void => {
    drawScreen(canvas, images, windowAspect, new Date());
    texture.needsUpdate = true;
  };
  images.window.onload = redraw;
  images.icon.onload = redraw;
  images.window.src = windowSrc;
  images.icon.src = iconSrc;
  redraw();
  const timer = window.setInterval(redraw, CLOCK_REFRESH_MS);
  return {
    texture,
    dispose: () => {
      window.clearInterval(timer);
      images.window.onload = null;
      images.icon.onload = null;
      texture.dispose();
    },
  };
}
