/**
 * Hero section with headline, badges, call-to-action buttons and gallery.
 *
 * @module
 */

import { ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";
import { type ReactElement } from "react";
import HeroGallery from "./hero-gallery";
import RotatingWord from "./rotating-word";

/** The headline's last word in turn: the kinds of events the box is rented for. */
const EVENT_WORDS = ["Event", "Vereinsfest", "Straßenfest", "Weinfest", "Sommerfest"];
/** The hero's parts in the order they slide up (the text and the gallery beside it together). */
const RISE_ORDER = { headline: 1, text: 2, gallery: 2, buttons: 3 };
/** Delay (ms) between the hero's parts as they slide up when the page has loaded. */
const RISE_STEP_MS = 110;

/**
 * Makes one of the hero's parts slide up at its turn.
 *
 * @param order - the part's place in the row
 * @returns the part's inline style
 */
function riseAt(order: number): { animationDelay: string } {
  return { animationDelay: `${order * RISE_STEP_MS}ms` };
}

/**
 * Hero section with the headline, badges, call-to-action buttons and the
 * image gallery; its parts slide up one after the other when the page has
 * loaded, and the headline's last word changes every few seconds.
 */
export default function Hero(): ReactElement {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/80 to-white/30 dark:from-slate-900/80 dark:to-slate-950/40">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 md:py-24 lg:items-center">
        <div>
          <div className="anim-lift flex flex-wrap gap-2">
            <span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-sm font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
              Event-Vermietung
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
              <MapPin size={14} />
              Raum Esslingen &amp; Umgebung
            </span>
          </div>
          <h1
            style={riseAt(RISE_ORDER.headline)}
            className="anim-lift mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl md:text-6xl dark:text-white"
          >
            Wertmarkendrucker mieten für Ihr <RotatingWord words={EVENT_WORDS} />
          </h1>
          <p
            style={riseAt(RISE_ORDER.text)}
            className="anim-lift mt-6 text-lg leading-relaxed text-slate-600 dark:text-slate-300"
          >
            Verkaufspreisberechnung, Pfandsystem, Rückgeldrechner und SumUp-Kartenzahlung - alles in einer Box.
            Individuell gestaltbare Bons.
          </p>
          <div style={riseAt(RISE_ORDER.buttons)} className="anim-lift mt-8 grid max-w-md grid-cols-2 gap-3">
            <Link href="#booking" className="btn-primary group w-full">
              Jetzt anfragen
              <ArrowRight
                size={18}
                aria-hidden
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
            <Link href="/demo" className="btn-secondary w-full">
              Live-Demo
            </Link>
          </div>
        </div>

        <div style={riseAt(RISE_ORDER.gallery)} className="anim-lift">
          <HeroGallery />
        </div>
      </div>
    </section>
  );
}
