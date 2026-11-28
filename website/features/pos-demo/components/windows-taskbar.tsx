/**
 * Decorative Windows 11 style taskbar shown at the bottom of the device screen,
 * making the POS app look like a running desktop application.
 *
 * @module
 */
"use client";

import { Folder, Globe, Keyboard, Search } from "lucide-react";
import { useEffect, useState, type ReactElement } from "react";
import { CLOCK_REFRESH_MS, formatClock } from "../lib/clock";
import { TASKBAR_ITEMS } from "../lib/monitor-screen";
import { useWindowState } from "./window-context";
/** The four panes of the Windows logo. */
const LOGO_PANES = 4;

/**
 * Provides the current local time ("HH:MM") and date ("DD.MM.YYYY"), updated
 * periodically.
 *
 * @remarks
 * Starts empty so the server-rendered and first client render match (no
 * hydration mismatch); the real values are filled in after mount.
 * @returns the current time and date strings, empty before mount
 */
function useClock(): { time: string; date: string } {
  const [clock, setClock] = useState({ time: "", date: "" });
  useEffect(() => {
    /** Reads the current time and date into padded "HH:MM" / "DD.MM.YYYY" strings. */
    const update = () => setClock(formatClock(new Date()));
    update();
    const id = window.setInterval(update, CLOCK_REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);
  return clock;
}

/**
 * Renders a stylized Windows 11 taskbar: centered Start logo, search box, File
 * Explorer and the BonPrinter app (marked as open). Purely decorative.
 *
 * @returns the taskbar element
 */
export function WindowsTaskbar(): ReactElement {
  const { time, date } = useClock();
  const { toggle, closed, open, toggleStart, toggleCalendar, toggleKeyboard } = useWindowState();
  const { gap, logo, search, folder, icon, underline, tray } = TASKBAR_ITEMS;
  return (
    <div
      className="relative grid select-none grid-cols-[1fr_auto_1fr] items-center bg-[#1f1f1f]/95 backdrop-blur"
      style={{ paddingRight: tray.right }}
    >
      {/* (empty left third, so the icon group stays centered) */}
      <div />

      {/* Centered icon group, sized like the 3D view's screen */}
      <div className="flex items-center" style={{ gap }}>
        {/* Start: Windows logo */}
        <button
          type="button"
          onClick={toggleStart}
          className="rounded p-1 transition hover:bg-white/10"
          aria-label="Start"
        >
          <div className="grid grid-cols-2" style={{ gap: logo.gap }}>
            {Array.from({ length: LOGO_PANES }, (_, i) => (
              <span key={i} className="rounded-[1px] bg-[#2b88d8]" style={{ width: logo.pane, height: logo.pane }} />
            ))}
          </div>
        </button>

        {/* Search box */}
        <div
          className="flex items-center gap-2 rounded-full bg-white/10 text-zinc-300 ring-1 ring-white/10"
          style={{ width: search.w, height: search.h, paddingLeft: search.padding, font: search.font }}
        >
          <Search size={search.icon * 2 + search.icon / 2} />
          <span>{search.label}</span>
        </div>

        {/* File Explorer (decorative, not clickable) */}
        <span className="select-none rounded p-0.5" aria-label="Explorer">
          <Folder size={folder.w} strokeWidth={1.5} className="text-[#c8881f]" fill="#f6c64b" />
        </span>

        {/* BonPrinter app - opens when closed, otherwise minimizes/restores; the underline marks it as running */}
        <button
          type="button"
          onClick={() => (closed ? open() : toggle())}
          className="relative rounded p-0.5 transition hover:bg-white/10"
          aria-label="BonPrinter"
        >
          <img src="/pos-demo/app.png" alt="" style={{ width: icon, height: icon }} />
          {!closed && (
            <span
              className="absolute left-1/2 -translate-x-1/2 rounded-full bg-white/80"
              style={{ width: underline.w, height: underline.h, bottom: -underline.below }}
            />
          )}
        </button>
      </div>

      {/* System tray at the right edge: keyboard, network (no internet = globe), clock and date */}
      <div className="flex items-center justify-end gap-1.5 text-zinc-300">
        <button
          type="button"
          onClick={toggleKeyboard}
          className="select-none rounded p-1 transition hover:bg-white/10"
          aria-label="Bildschirmtastatur"
        >
          <Keyboard size={tray.icon} />
        </button>
        <span className="select-none rounded p-1" aria-label="Netzwerk (kein Internet)">
          <Globe size={tray.icon} />
        </span>
        <button
          type="button"
          onClick={toggleCalendar}
          className="flex select-none flex-col items-end justify-center rounded px-1 py-0.5 leading-tight transition hover:bg-white/10"
          aria-label="Kalender"
        >
          <span className="leading-tight" style={{ font: tray.time }}>
            {time}
          </span>
          <span className="leading-tight" style={{ font: tray.date }}>
            {date}
          </span>
        </button>
      </div>
    </div>
  );
}
