/**
 * Skeuomorphic frame that makes the POS app look like the physical BonPrinter
 * Box: the app as the screen in a wide black monitor frame, a cash drawer below
 * it and an Epson receipt printer to the right.
 *
 * @module
 */
"use client";

import { Info } from "lucide-react";
import { PRINTER_SYMBOLS, SYMBOL_LINE, symbolElements, type PrinterSymbol } from "../lib/printer-symbols";
import { useEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { T } from "../i18n/translations";
import { type Lang } from "../types";
import { CalendarFlyout } from "./calendar-flyout";
import { StartMenu } from "./start-menu";
import { TouchKeyboard } from "./touch-keyboard";
import { WindowContext, type WindowState } from "./window-context";
import { WindowsDesktop } from "./windows-desktop";
import { WindowsTaskbar } from "./windows-taskbar";
import { drawGrain, GLAZED_SPRUCE, turnedGrain } from "./wood-grain-canvas";
import { FRONT_VIEW, MONITOR_BORDER, SCREEN_ASPECT } from "../lib/box-model";
import { DISPLAY_SCALE, MONITOR_SCREEN, TASKBAR_HEIGHT } from "../lib/monitor-screen";
import { formatCardTerminalAmount } from "../lib/card-terminal";

/** Props for the {@link DeviceFrame} component. */
export interface DeviceFrameProps {
  /** The POS application, rendered as the device screen. */
  children: ReactNode;
  /** Current UI language, for the device info tooltips. */
  lang: Lang;
  /** Amount shown on the SumUp terminal (euro), taken over on card payment. */
  terminalAmount: number;
  /** Whether a receipt is shown on the printer (only after something was printed). */
  showBon: boolean;
  /** First receipt header line shown on the printer (from articles.ini [Header]). */
  bonHeader1: string;
  /** Second receipt header line shown on the printer (from articles.ini [Header]). */
  bonHeader2: string;
  /** Article name shown on the printed receipt (last printed article). */
  bonName: string;
  /** Article price (euro) shown on the printed receipt (last printed article). */
  bonPrice: number;
}

/** Torn-paper edge for the receipt hanging out of the printer. */
const RECEIPT_TEAR = "polygon(0 0,100% 0,100% 92%,90% 100%,75% 92%,60% 100%,45% 92%,30% 100%,15% 92%,0 100%)";
/** Number of teeth on the printer's serrated paper tear edge: fine, as on the real printer. */
const TEAR_TEETH_COUNT = 64;
/** Height (in percent) of the flat band above the tear teeth. */
const TEETH_BASE_PCT = 45;
/** Full percentage span, for building the tear-teeth polygon. */
const FULL_PCT = 100;
/**
 * Builds a downward sawtooth clip-path (straight top, serrated bottom) for the
 * printer's paper tear edge.
 *
 * @param count - number of teeth across the width
 * @returns a CSS clip-path polygon value
 */
function tearTeeth(count: number): string {
  const step = FULL_PCT / count;
  const points = ["0% 0%", "100% 0%"];
  for (let i = count; i > 0; i -= 1) {
    points.push(`${i * step}% ${TEETH_BASE_PCT}%`, `${i * step - step / 2}% 100%`);
  }
  points.push(`0% ${TEETH_BASE_PCT}%`);
  return `polygon(${points.join(", ")})`;
}
/** Clip-path for the serrated paper tear edge. */
const TEAR_TEETH = tearTeeth(TEAR_TEETH_COUNT);
/**
 * The feed button and the LEDs below the printer's lever, one below the other
 * in a column (the printer drawn at 18 px per cm, from the photo and the 3D
 * model): where each sits, its shape and look, and its symbol beside it.
 */
const PRINTER_CONTROLS: {
  symbol: PrinterSymbol;
  top: number;
  shape: string;
  iconSize: number;
  iconCentre: number;
}[] = [
  {
    symbol: "feed",
    top: 194,
    shape:
      "h-4 w-4 rounded-full bg-gradient-to-b from-[#4e4e51] to-[#2c2c2e] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] ring-1 ring-black/60",
    iconSize: 8,
    iconCentre: 37,
  },
  {
    symbol: "paper",
    top: 214,
    shape: "h-1 w-[11px] rounded-full bg-[#3a3a3d] ring-1 ring-black/50",
    iconSize: 7,
    iconCentre: 32,
  },
  {
    symbol: "error",
    top: 229,
    shape: "h-[5px] w-[5px] rounded-full bg-[#3a3a3d] ring-1 ring-black/50",
    iconSize: 7,
    iconCentre: 32,
  },
  {
    symbol: "power",
    top: 243,
    shape: "h-[5px] w-[5px] rounded-full bg-[#38bdf8] shadow-[0_0_6px_#38bdf8]",
    iconSize: 7,
    iconCentre: 32,
  },
];

/**
 * One of the printer's symbols, drawn as SVG like the 3D view paints it.
 *
 * @param props - the symbol and its size
 * @param props.symbol - which symbol
 * @param props.size - width and height in pixels
 * @param props.color - its color
 * @returns the SVG
 */
function PrinterSymbolSvg({
  symbol,
  size,
  color,
}: {
  symbol: PrinterSymbol;
  size: number;
  color: string;
}): ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1 1"
      aria-hidden
      fill="none"
      stroke={color}
      strokeWidth={SYMBOL_LINE}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {symbolElements(PRINTER_SYMBOLS[symbol]).map((el, i) =>
        el.kind === "circle" ? (
          <circle
            key={i}
            cx={el.cx}
            cy={el.cy}
            r={el.r}
            fill={el.filled ? color : "none"}
            stroke={el.filled ? "none" : color}
          />
        ) : (
          <path key={i} d={el.d} fill={el.filled ? color : "none"} stroke={el.filled ? "none" : color} />
        ),
      )}
    </svg>
  );
}
/** Small safety margin so the scaled device never touches the viewport edges. */
const VIEWPORT_PADDING_PX = 8;
/** Light falling on the box's top face (it is lit from above). */
const TOP_FACE_SHADE = "linear-gradient(to bottom, rgba(255,255,255,0.18), rgba(0,0,0,0.05))";
/** Shadow on the box's right side face. */
const SIDE_FACE_SHADE = "linear-gradient(to right, rgba(0,0,0,0.12), rgba(0,0,0,0.28))";
/**
 * The monitor's desktop as the 3D model shows it: the full-HD panel at 125 %
 * display scaling, the taskbar across the bottom (CSS pixels).
 */
const DESKTOP_PX = {
  w: MONITOR_SCREEN.w / DISPLAY_SCALE,
  h: MONITOR_SCREEN.h / DISPLAY_SCALE,
  taskbar: TASKBAR_HEIGHT / DISPLAY_SCALE,
};
/** Size the screen is drawn at in the frame: about as wide as the app window used to be, 16:9 like the panel. */
const SCREEN_WIDTH_PX = 740;
/** The screen drawn in the frame. */
const SCREEN_PX = { w: SCREEN_WIDTH_PX, h: SCREEN_WIDTH_PX / SCREEN_ASPECT };
/** The monitor's border round the screen, as on the 3D model's monitor. */
const SCREEN_BORDER_PX = { x: MONITOR_BORDER.x * SCREEN_PX.w, y: MONITOR_BORDER.y * SCREEN_PX.h };
/** Scale of the whole drawing: the screen is as wide as the 3D model's panel. */
const PX_PER_CM = SCREEN_PX.w / FRONT_VIEW.panelWidth;
/**
 * The box drawn to the 3D model's sizes: the boards (side walls, lid, middle
 * board, foot battens), the gap between the side walls and the narrower
 * monitor, the cash drawer's height, the felt gliders under the foot battens.
 */
const BOX_PX = {
  board: FRONT_VIEW.board * PX_PER_CM,
  beside: ((FRONT_VIEW.innerWidth - FRONT_VIEW.monitorWidth) / 2) * PX_PER_CM,
  drawer: FRONT_VIEW.drawerHeight * PX_PER_CM,
  glider: { h: FRONT_VIEW.glider.h * PX_PER_CM, w: 2 * FRONT_VIEW.glider.radius * PX_PER_CM },
};
/** Size of one repeat of the wood grain on the frame (px), as fine as on the 3D model. */
const GRAIN_TILE_PX = PX_PER_CM * GLAZED_SPRUCE.cm;
/**
 * The printer and its holder are laid out at this many px per cm, and drawn
 * scaled to the rest of the box.
 */
const PRINTER_LAYOUT_PX_PER_CM = 18;
/** How much the printer's layout is scaled to match the box. */
const PRINTER_SCALE = PX_PER_CM / PRINTER_LAYOUT_PX_PER_CM;
/** How far the printer with its holder extends to the right of the box, in its layout's pixels. */
const PRINTER_LAYOUT_OVERHANG_PX = 316;
/** How far the printer extends to the right of the box, in pixels (for the fit-to-width scaling). */
const PRINTER_OVERHANG_PX = PRINTER_LAYOUT_OVERHANG_PX * PRINTER_SCALE;
/** Shade on the printer holder's back board, standing behind the printer. */
const HOLDER_BACK_SHADE = "linear-gradient(to bottom, rgba(0,0,0,0.1), rgba(0,0,0,0.22))";
/** The white glaze's color where the frame's faces meet (in the side face's shadow). */
const CORNER_SHADE = "#dcd8cf";
/**
 * CSS variables on the device holding the grain images, the rings running
 * left to right (`along`, top and bottom beams) or top to bottom (`up`, left
 * and right beams). Set once drawn in the browser; until then the plain glaze shows.
 */
const GRAIN_VAR = { along: "--grain-along", up: "--grain-up" } as const;

/**
 * The look of a piece of the wooden frame: the white glaze with the grain
 * showing through, under an optional shade.
 *
 * @param way - which way the grain runs
 * @param shade - a gradient laid over it (light or shadow)
 * @returns the style
 */
function woodStyle(way: keyof typeof GRAIN_VAR, shade?: string): CSSProperties {
  const grain = `var(${GRAIN_VAR[way]}, none)`;
  const tile = `${GRAIN_TILE_PX}px ${GRAIN_TILE_PX}px`;
  return {
    backgroundColor: GLAZED_SPRUCE.base,
    backgroundImage: shade ? `${shade}, ${grain}` : grain,
    backgroundSize: shade ? `100% 100%, ${tile}` : tile,
  };
}

/**
 * Wraps the given app in a stylized BonPrinter Box (housing, cash drawer and
 * receipt printer). Purely decorative - the framed app stays fully interactive.
 *
 * @returns the framed device element
 */
export function DeviceFrame({
  children,
  lang,
  terminalAmount,
  showBon,
  bonHeader1,
  bonHeader2,
  bonName,
  bonPrice,
}: DeviceFrameProps): ReactElement {
  const t = T[lang];
  const terminalDisplay = formatCardTerminalAmount(terminalAmount);
  const [minimized, setMinimized] = useState(false);
  const [closed, setClosed] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  /** Closes every open flyout (start menu, calendar and keyboard). */
  const closeFlyouts = () => {
    setStartOpen(false);
    setCalendarOpen(false);
    setKeyboardOpen(false);
  };
  const windowState: WindowState = {
    minimized,
    minimize: () => setMinimized(true),
    restore: () => setMinimized(false),
    toggle: () => setMinimized((m) => !m),
    closed,
    close: () => setClosed(true),
    open: () => {
      setClosed(false);
      setMinimized(false);
    },
    startOpen,
    toggleStart: () => {
      setStartOpen((o) => !o);
      setCalendarOpen(false);
      setKeyboardOpen(false);
    },
    closeStart: () => setStartOpen(false),
    calendarOpen,
    toggleCalendar: () => {
      setCalendarOpen((o) => !o);
      setStartOpen(false);
      setKeyboardOpen(false);
    },
    closeCalendar: () => setCalendarOpen(false),
    keyboardOpen,
    toggleKeyboard: () => {
      setKeyboardOpen((o) => !o);
      setStartOpen(false);
      setCalendarOpen(false);
    },
    closeKeyboard: () => setKeyboardOpen(false),
  };

  // Scale the whole device down so it fits narrow viewports (desktop stays at scale 1).
  // The box is centred in the viewport and the printer overhangs to the right - that
  // overhang on the right half is what must still fit.
  const deviceRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [box, setBox] = useState({ width: 0, height: 0 });
  // The frame's wood, drawn like the 3D model's (only in the browser: it needs a canvas)
  useEffect(() => {
    const device = deviceRef.current;
    if (!device) return;
    const canvas = drawGrain(GLAZED_SPRUCE, false);
    device.style.setProperty(GRAIN_VAR.along, `url(${canvas.toDataURL()})`);
    device.style.setProperty(GRAIN_VAR.up, `url(${turnedGrain(canvas).toDataURL()})`);
  }, []);
  useEffect(() => {
    const device = deviceRef.current;
    if (!device) return undefined;
    /** Recomputes the scale from the viewport width and the measured box size. */
    const update = () => {
      const width = device.offsetWidth;
      const height = device.offsetHeight;
      const avail = document.documentElement.clientWidth - VIEWPORT_PADDING_PX;
      const halfNeeded = width / 2 + PRINTER_OVERHANG_PX;
      setScale(Math.min(1, avail / 2 / halfNeeded));
      setBox({ width, height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(device);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  // When scaled, centre the (over-wide) box via left/margin and collapse the freed height.
  const deviceStyle =
    scale < 1
      ? {
          left: "50%",
          marginLeft: -box.width / 2,
          marginBottom: -(box.height * (1 - scale)),
          transform: `scale(${scale})`,
          transformOrigin: "top center" as const,
        }
      : undefined;

  return (
    <WindowContext.Provider value={windowState}>
      <div className="pb-3 pt-1">
        {/* The box is centered; the printer hangs off to the right (absolute, not centered with it) */}
        <div ref={deviceRef} className={`relative w-fit ${scale < 1 ? "" : "mx-auto"}`} style={deviceStyle}>
          {/* 3D top face (top wooden plank). Depth 32px, thickness 24px -> angle arctan(32/24)=53deg.
              Front-left corner rounded with an elliptical radius (narrow + tall) so it tapers to a
              point and reaches down into the frame's rounded corner, closing flush. */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-full z-0 h-6 origin-bottom rounded-tl-md"
            style={{
              ...woodStyle("along", TOP_FACE_SHADE),
              transform: "skewX(-53deg)",
              borderBottomLeftRadius: "8px 8px",
              borderTopRightRadius: "16px 6px",
            }}
          />
          {/* 3D right face (right side). Complementary angle 37deg so its top edge meets the top face's right edge.
              Front-bottom corner rounded with an elliptical radius (wide + short) so it tapers into the
              frame's rounded bottom-right corner, closing flush. */}
          <div
            className="pointer-events-none absolute inset-y-0 left-full z-0 w-[28px] origin-left rounded-br-md"
            style={{
              ...woodStyle("up", SIDE_FACE_SHADE),
              transform: "skewY(-37deg)",
              borderBottomLeftRadius: "22px 4px",
              borderTopRightRadius: "4px 22px",
            }}
          />
          {/* Corner fill behind the frame's rounded top-right corner: keeps the corner round but
              hides the otherwise-black triangle where the three flat faces meet in a point. */}
          <div
            className="pointer-events-none absolute right-0 top-0 z-0 h-3 w-3"
            style={{ backgroundColor: CORNER_SHADE }}
          />
          {/* White-glazed spruce frame surrounding the whole device (rounded corners). At the
              top-right 3-way corner the top and right faces are tapered into this rounding so the
              corner stays round and the black triangle is filled. */}
          <div
            className="relative z-10 w-fit shrink-0 overflow-hidden rounded-lg shadow-[0_18px_34px_rgba(0,0,0,0.3)] ring-1 ring-black/10"
            style={{ ...woodStyle("along"), padding: BOX_PX.board }}
          >
            {/* The boards, 18 mm like on the 3D model, the grain running along each (the lid on top,
                the side walls, the foot batten below) */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0"
              style={{ ...woodStyle("along"), height: BOX_PX.board }}
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0"
              style={{ ...woodStyle("along"), height: BOX_PX.board }}
            />
            <div
              className="pointer-events-none absolute left-0"
              style={{ ...woodStyle("up"), top: BOX_PX.board, bottom: BOX_PX.board, width: BOX_PX.board }}
            />
            <div
              className="pointer-events-none absolute right-0"
              style={{ ...woodStyle("up"), top: BOX_PX.board, bottom: BOX_PX.board, width: BOX_PX.board }}
            />

            <div className="relative flex flex-col">
              {/* Light-grey backing: fills the gap between the side walls (41 cm apart) and the
                  narrower monitor (38.1 cm) */}
              <div
                className="rounded-sm bg-[#8f8f8f] pt-1.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.18)]"
                style={{ paddingLeft: BOX_PX.beside, paddingRight: BOX_PX.beside }}
              >
                {/* Black monitor frame, its border as wide as on the iiyama monitor of the 3D model */}
                <div
                  className="rounded-lg bg-gradient-to-b from-[#1c1c1c] to-[#030303] shadow-[inset_0_1px_2px_rgba(255,255,255,0.08)] ring-1 ring-black/70"
                  style={{ padding: `${SCREEN_BORDER_PX.y}px ${SCREEN_BORDER_PX.x}px` }}
                >
                  {/* Screen (16:9): the full-HD desktop at 125 % like the 3D model - the app maximized
                      above a Windows-style taskbar - drawn at its own size and scaled down to fit */}
                  <div
                    className="relative overflow-hidden bg-[#0a0a0a]"
                    style={{ width: SCREEN_PX.w, height: SCREEN_PX.h }}
                  >
                    <div
                      className="flex origin-top-left flex-col"
                      style={{
                        width: DESKTOP_PX.w,
                        height: DESKTOP_PX.h,
                        transform: `scale(${SCREEN_PX.w / DESKTOP_PX.w})`,
                      }}
                    >
                      {/* App screen with the desktop overlaid when minimized */}
                      <div className="relative min-h-0 flex-1">
                        {children}
                        {(minimized || closed) && <WindowsDesktop />}
                      </div>
                      <div className="flex shrink-0 flex-col [&>*]:flex-1" style={{ height: DESKTOP_PX.taskbar }}>
                        <WindowsTaskbar />
                      </div>
                    </div>

                    {/* Flyouts (start menu / calendar / keyboard): full-screen click-away backdrop plus the panel */}
                    {(startOpen || calendarOpen || keyboardOpen) && (
                      <>
                        <button
                          type="button"
                          aria-label="Menü schließen"
                          className="absolute inset-0 z-[55] cursor-default"
                          onClick={closeFlyouts}
                        />
                        {startOpen && <StartMenu />}
                        {calendarOpen && <CalendarFlyout />}
                        {keyboardOpen && <TouchKeyboard />}
                      </>
                    )}
                  </div>
                </div>

                {/* Monitor-mount remnants - grey shows to its left and right */}
                <div className="flex justify-center">
                  <div className="h-5 w-40 rounded-b-md bg-gradient-to-b from-[#2a2a2a] to-[#141414] shadow-[0_4px_8px_rgba(0,0,0,0.35)] ring-1 ring-black/50" />
                </div>
              </div>

              {/* The middle board on the drawer, below the mount (18 mm, grain along its length) */}
              <div style={{ ...woodStyle("along"), height: BOX_PX.board }} />

              {/* Cash drawer (Safescan LD-4141), closed - front view */}
              {/* Outer casing: wide black border */}
              <div
                className="flex flex-col rounded-[12px] bg-gradient-to-b from-[#1e1e1e] to-[#070707] px-6 py-4 shadow-[0_16px_28px_rgba(0,0,0,0.45)] ring-1 ring-black/70"
                style={{ height: BOX_PX.drawer }}
              >
                {/* Inner frame: the actual drawer face that slides out (10.3 cm high in all, like the model) */}
                <div className="relative flex-1 overflow-hidden rounded-md bg-gradient-to-b from-[#3a3a3a] via-[#1d1d1d] to-[#0d0d0d] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-black/60">
                  {/* Safescan logo plate, top right */}
                  <div className="absolute right-4 top-3 select-none rounded-sm bg-white px-1.5 py-1 text-[11px] leading-none text-black shadow-sm">
                    <span className="font-bold">Safe</span>
                    <span className="font-normal">scan</span>
                  </div>

                  {/* Narrow insert slot: left, almost centered vertically (slightly below) */}
                  <div className="absolute left-24 top-[56%] h-1.5 w-[28rem] -translate-y-1/2 rounded-full bg-black/70 shadow-[inset_0_2px_3px_rgba(0,0,0,0.85)]" />

                  {/* Key lock with an info tooltip on hover/focus: lower right */}
                  <button
                    type="button"
                    aria-label="Schloss der Kassenlade - Info"
                    className="group absolute bottom-3 right-24 flex h-7 w-7 cursor-help items-center justify-center rounded-full bg-gradient-to-b from-[#bcbcbc] via-[#7a7a7a] to-[#2e2e2e] shadow-[0_1px_2px_rgba(0,0,0,0.6)] ring-1 ring-black/70"
                  >
                    {/* Keyhole */}
                    <span className="h-2.5 w-1 rounded-full bg-black/85" />
                    {/* blue info icon - signals that hovering shows a tooltip */}
                    <Info
                      size={16}
                      strokeWidth={2.5}
                      fill="#1e88e5"
                      aria-hidden
                      className="absolute -right-2 -top-2 z-20 text-white drop-shadow"
                    />
                    <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-56 -translate-x-1/2 select-none rounded-md bg-zinc-900/95 px-2.5 py-1.5 text-left text-[11px] font-normal leading-snug text-white shadow-lg group-hover:block group-focus:block">
                      {t.drawerInfo}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Signature on the existing bottom wood */}
            <div
              className="absolute inset-x-0 bottom-0 flex select-none items-center justify-center text-[14px] font-bold text-[#4a3b22]"
              style={{ fontFamily: "Consolas, 'Courier New', monospace", height: BOX_PX.board }}
            >
              Timo Unger Software Engineering
            </div>
          </div>

          {/* The white felt gliders under the foot batten, where the 3D model has them */}
          {FRONT_VIEW.glider.x.map((x) => (
            <span
              key={x}
              className="absolute top-full z-0 rounded-b-sm bg-gradient-to-b from-[#f4f2ec] to-[#d9d6cc] shadow-[0_2px_3px_rgba(0,0,0,0.35)] ring-1 ring-black/10"
              style={{
                left: `calc(50% + ${x * PX_PER_CM - BOX_PX.glider.w / 2}px)`,
                width: BOX_PX.glider.w,
                height: BOX_PX.glider.h,
              }}
            />
          ))}

          {/* Optional SumUp Solo card terminal, on the floor right of the box, below the printer */}
          <div className="absolute bottom-1 left-full ml-16 block">
            <button type="button" aria-label="SumUp Solo - Info" className="group relative block cursor-help">
              {/* SumUp Solo in its white charging cradle */}
              <div className="w-36 select-none rounded-2xl bg-gradient-to-b from-[#fcfcfc] to-[#e4e4e4] p-1.5 shadow-[0_12px_20px_rgba(0,0,0,0.4)] ring-1 ring-black/15">
                {/* device with screen */}
                <div className="rounded-xl bg-[#f3f3f3] p-1 ring-1 ring-black/10">
                  <div className="overflow-hidden rounded-md bg-gradient-to-b from-[#ebf4fc] to-[#d8e8f6] px-1.5 pb-1 pt-0.5 ring-1 ring-black/15">
                    {/* status bar */}
                    <div className="flex items-center justify-end gap-1 text-[5px] font-medium leading-none text-zinc-500">
                      <span className="flex items-end gap-px">
                        <span className="h-[3px] w-px rounded-sm bg-zinc-500" />
                        <span className="h-[4px] w-px rounded-sm bg-zinc-500" />
                        <span className="h-[5px] w-px rounded-sm bg-zinc-500" />
                        <span className="h-[6px] w-px rounded-sm bg-zinc-400" />
                      </span>
                      <span>94%</span>
                    </div>
                    {/* amount */}
                    <div className="text-center text-[13px] font-bold leading-tight text-zinc-800">
                      {terminalDisplay}
                    </div>
                    <div className="mb-1 text-center text-[5px] leading-none text-zinc-500">Keine USt.</div>
                    {/* numeric keypad */}
                    <div className="grid grid-cols-3 gap-x-2 gap-y-0.5 text-center text-[9px] font-medium leading-tight text-zinc-700">
                      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "←"].map((k) => (
                        <span key={k}>{k}</span>
                      ))}
                    </div>
                    {/* pay button */}
                    <div className="mt-1 rounded bg-black py-1 text-center text-[7px] font-semibold leading-none text-white">
                      Bezahlen
                    </div>
                  </div>
                </div>
                {/* cradle bottom with the SumUp logo */}
                <div className="flex items-center justify-center gap-1 pt-1.5">
                  <span className="flex h-3 w-3 items-center justify-center rounded-[3px] bg-zinc-800 text-[7px] font-black leading-none text-white">
                    S
                  </span>
                  <span className="text-[9px] font-bold lowercase tracking-tight text-zinc-700">
                    sumup<span className="text-zinc-400">•</span>
                  </span>
                </div>
              </div>
              {/* soft shadow on the floor */}
              <div className="mx-auto mt-1.5 h-1 w-12 rounded-[50%] bg-black/30 blur-sm" />
              {/* blue info icon - signals that hovering shows a tooltip */}
              <Info
                size={16}
                strokeWidth={2.5}
                fill="#1e88e5"
                aria-hidden
                className="absolute -right-2 -top-2 z-20 text-white drop-shadow"
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-52 -translate-x-1/2 select-none rounded-md bg-zinc-900/95 px-2.5 py-1.5 text-left text-[11px] font-normal leading-snug text-white shadow-lg group-hover:block group-focus:block">
                {t.cardTerminalInfo}
              </span>
            </button>
          </div>

          {/* Epson TM-T20III on its holder, right of the box, seen from the front like the 3D model
              (about 18 px per cm): the holder's side board between box and printer, the printer
              upright with the NFC reader on top, its paper exit near the top, the cover-open lever
              and the controls on its left */}
          <div
            className="absolute left-full flex origin-top-left items-start"
            style={{ top: BOX_PX.board, transform: `scale(${PRINTER_SCALE})` }}
          >
            {/* The holder's back board the printer hangs on: as wide as the printer, from the top
                of the NFC reader to a little below the printer, standing behind it - drawn shifted
                up and right like everything further back, in the shade behind the printer, its
                top edge catching the light. It shows above and below the printer. */}
            <div
              className="pointer-events-none absolute left-12 top-[-16px] h-[392px] w-[252px] ring-1 ring-black/15"
              style={woodStyle("up", HOLDER_BACK_SHADE)}
            >
              <div className="absolute inset-x-0 top-0 h-[3px] bg-white/25" />
            </div>
            {/* Front edge of the holder's side board: white-glazed spruce, grain running up,
                from the top of the NFC reader to a little below the printer */}
            <div
              className="relative h-[392px] w-8 shadow-[0_10px_18px_rgba(0,0,0,0.25)] ring-1 ring-black/10"
              style={woodStyle("up")}
            >
              {/* its top, running back to the back board (45deg, like the printer's top) */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-full h-4 origin-bottom"
                style={{ ...woodStyle("along", TOP_FACE_SHADE), transform: "skewX(-45deg)" }}
              />
            </div>
            <div className="relative mt-[23px] w-[252px]">
              {/* 3D top face of the printer (45deg, about half the box depth).
                  Front-left + back-right corners rounded elliptically to close flush. */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-full z-0 h-3.5 origin-bottom rounded-tl-md bg-gradient-to-b from-[#4a4a4d] to-[#333336]"
                style={{
                  transform: "skewX(-45deg)",
                  borderBottomLeftRadius: "5px 10px",
                  borderTopRightRadius: "10px 4px",
                }}
              />
              {/* NFC reader lying on top, a little towards the box: matte black, its top panel edge
                  just showing (its LED lies on its top, which one does not see from the front) */}
              <div className="pointer-events-none absolute bottom-full left-[50px] z-0 h-[23px] w-[117px] rounded-t-[6px] bg-gradient-to-b from-[#2a2a2c] to-[#131314] shadow-[0_-1px_0_rgba(255,255,255,0.08)_inset] ring-1 ring-black/60">
                <div className="absolute inset-x-2 top-0.5 h-px bg-white/10" />
              </div>
              {/* 3D right face of the printer (complementary 45deg so the corner meets); depth pulled
                  back a touch so its back edge does not overshoot the top plank. */}
              <div
                className="pointer-events-none absolute inset-y-0 left-full z-0 w-[12px] origin-left rounded-br-md bg-gradient-to-r from-[#2f2f31] to-[#19191a]"
                style={{
                  transform: "skewY(-45deg)",
                  borderBottomLeftRadius: "10px 5px",
                  borderTopRightRadius: "4px 12px",
                }}
              />
              {/* Corner fill behind the body's rounded top-right corner: keeps it round but hides the
                  black triangle where the three flat faces meet in a point. The body below is
                  position:relative WITHOUT a z-index, so it paints over this fill (DOM order) but
                  does NOT become a stacking context - otherwise the lever's info icon would be
                  trapped below the overhanging receipt. */}
              <div className="pointer-events-none absolute right-0 top-0 z-0 h-2.5 w-2.5 bg-[#333336]" />
              {/* Printer body (charcoal, about 14 x 19.5 cm from the front) */}
              <div className="relative h-[351px] rounded-b-md rounded-t-[14px] bg-gradient-to-b from-[#3a3a3d] via-[#2c2c2f] to-[#202022] shadow-[0_18px_30px_rgba(0,0,0,0.45)] ring-1 ring-black/50">
                {/* Paper exit near the top, like the 3D model: a raised frame round the opening, the
                    cover's lip overhanging it at the top, under the lip the narrow slit with the
                    fine tear edge, and below it the sloping ledge the receipt slides out over */}
                <div className="absolute left-[45px] right-[38px] top-[67px] h-[65px] rounded-md bg-gradient-to-b from-[#3a3a3d] to-[#2a2a2d] p-1 shadow-[0_1px_2px_rgba(0,0,0,0.6)] ring-1 ring-black/60">
                  <div className="relative h-full overflow-hidden rounded-[3px] bg-[#0a0a0b] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)]">
                    {/* the lip: the cover's front edge, lit on its lower edge */}
                    <div className="absolute inset-x-0 top-0 h-[17px] bg-gradient-to-b from-[#2e2e31] to-[#38383b] shadow-[0_1px_0_rgba(255,255,255,0.14)]" />
                    {/* the slit, set back under the lip, with the fine tear edge along its top */}
                    <div className="absolute inset-x-1 top-[19px] h-[5px] bg-black" />
                    <div
                      className="absolute inset-x-1 top-[19px] h-[3px] bg-gradient-to-b from-[#a8a8a8] to-[#5c5c5c]"
                      style={{ clipPath: TEAR_TEETH }}
                    />
                    {/* the ledge sloping out and down from the slit */}
                    <div className="absolute inset-x-0 bottom-0 top-[24px] bg-gradient-to-b from-[#2b2b2e] via-[#4a4a4e] to-[#5b5b5f] shadow-[inset_0_1px_2px_rgba(0,0,0,0.8)]" />
                  </div>
                </div>

                {/* Cover-open lever standing out of the left edge, sized and placed like the 3D model's
                    (31 mm high at 1.8 px per mm), with a downward arrow and an info tooltip on hover/focus */}
                <button
                  type="button"
                  aria-label="Drucker öffnen - Info"
                  className="group absolute -left-1.5 top-[88px] flex h-[56px] w-[38px] cursor-help items-start justify-center rounded-sm bg-gradient-to-b from-[#7a7b7f] to-[#636468] pt-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_4px_rgba(0,0,0,0.5)] ring-1 ring-black/40"
                >
                  {/* the grey lever with its triangle pointing down, as on the photo: in the lever's own
                      grey, only pressed in a little (dark along its top, light along its lower edges) */}
                  <span className="h-0 w-0 border-x-[6px] border-t-[9px] border-x-transparent border-t-[#6a6b6f] drop-shadow-[0_1px_0_rgba(255,255,255,0.25)] [filter:drop-shadow(0_-1px_0_rgba(0,0,0,0.35))_drop-shadow(0_1px_0_rgba(255,255,255,0.2))]" />
                  {/* blue info icon - signals that hovering shows a tooltip */}
                  <Info
                    size={16}
                    strokeWidth={2.5}
                    fill="#1e88e5"
                    aria-hidden
                    className="absolute -right-2 -top-2 z-20 text-white drop-shadow"
                  />
                  <span className="pointer-events-none absolute left-full top-1/2 z-30 ml-3 hidden w-44 -translate-y-1/2 select-none rounded-md bg-zinc-900/95 px-2.5 py-1.5 text-left text-[11px] font-normal leading-snug text-white shadow-lg group-hover:block group-focus:block">
                    {t.printerInfo}
                  </span>
                </button>

                {/* Below the lever, as on the 3D model: the housing's ribbed recess, then the black ledge
                    standing out of it */}
                <span
                  className="pointer-events-none absolute -left-1.5 top-[144px] h-[12px] w-[38px]"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(90deg, #262628 0px, #262628 3px, #1a1a1c 3px, #1a1a1c 5px)",
                  }}
                />
                <span className="pointer-events-none absolute -left-1.5 top-[156px] h-[15px] w-[40px] rounded-[2px] bg-gradient-to-b from-[#3c3c3f] to-[#18181a] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_3px_4px_rgba(0,0,0,0.55)] ring-1 ring-black/60" />

                {/* Below the lever, as on the photo and the 3D model: the round feed button, the paper
                    LED (an oblong), the error and the power LED (round; only the power LED lit, blue),
                    each with its white symbol beside it */}
                {PRINTER_CONTROLS.map(({ symbol, top, shape, iconSize, iconCentre }) => (
                  <div key={symbol}>
                    <span className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: 18, top }}>
                      <span className={`block ${shape}`} />
                    </span>
                    <span
                      className="absolute -translate-x-1/2 -translate-y-1/2 leading-none"
                      style={{ left: iconCentre, top }}
                    >
                      <PrinterSymbolSvg symbol={symbol} size={iconSize} color="#ffffff" />
                    </span>
                  </div>
                ))}
              </div>

              {/* Receipt emerging from the slot (only after something was printed) */}
              {showBon && (
                <div
                  className="absolute left-[130px] top-[95px] z-10 w-36 -translate-x-1/2 rotate-1 bg-white px-2.5 py-3 shadow-md"
                  style={{ clipPath: RECEIPT_TEAR }}
                >
                  {/* The printer prints upside down, so the content is rotated 180 degrees */}
                  <div className="rotate-180 select-none text-zinc-800">
                    {/* Header: black-and-white football spanning both title lines */}
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="text-2xl grayscale" aria-hidden>
                        ⚽
                      </span>
                      <div className="leading-tight">
                        {bonHeader1 && <div className="text-[10px] font-semibold">{bonHeader1}</div>}
                        {bonHeader2 && <div className="text-[8px]">{bonHeader2}</div>}
                      </div>
                    </div>
                    {/* Article name: thermal-printer look (monospace, dark grey) and
                        ESC/POS double height at normal width (scaleY 2). */}
                    <div className="my-2 whitespace-nowrap font-mono text-[13px] font-bold leading-none text-[#3d3d3d]">
                      <span className="inline-block scale-y-[2]">{bonName}</span>
                    </div>
                    {/* Price: same thermal font/color as the name, but normal height */}
                    <div className="text-right font-mono text-[11px] leading-tight text-[#3d3d3d]">
                      EUR {bonPrice.toFixed(2)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </WindowContext.Provider>
  );
}
