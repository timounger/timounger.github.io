/**
 * Site header with the brand logo, primary navigation and a mobile menu.
 *
 * @module
 */
"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, type ReactElement } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import ThemeToggle from "../theme/theme-toggle";
import ViewCounter from "../analytics/view-counter";
import ScrollProgress from "./scroll-progress";
import { useActiveSection } from "../util/use-active-section";
import { useScrolled } from "../util/use-scrolled";

/**
 * Primary navigation links shown in the header (desktop and mobile menu); `section` names the
 * landing page's section a link leads to: the link is marked while that section is being read.
 */
const navLinks: { href: string; label: string; section?: string }[] = [
  { href: "/#features", label: "Highlights", section: "features" },
  { href: "/demo", label: "Live-Demo" },
  { href: "/#pricing", label: "Preise", section: "pricing" },
];
/** The landing page's sections with a link of their own. */
const SECTIONS = navLinks.flatMap((link) => (link.section ? [link.section] : []));
/** Looks of a navigation link, and of the one whose section is being read. */
const LINK_LOOK = {
  idle: "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
  active: "text-brand-600 dark:text-brand-300",
};
/**
 * The line under a link in the wide navigation: it runs out from the left while the pointer is over the link,
 * and stays under the one whose section is being read.
 */
const UNDERLINE_LOOK = {
  line: "relative py-1 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:origin-left after:bg-brand-600 after:transition-transform after:duration-300 hover:after:scale-x-100 dark:after:bg-brand-400",
  idle: "after:scale-x-0",
  active: "after:scale-x-100",
};
/**
 * How far down (px) the header gets slimmer: by as much as it loses in height, which its lower margin takes
 * up - so the page below it does not move, and by then the freed strip lies above the window.
 */
const SLIM_AFTER_PX = 48;
/** Looks of the header at the page's top and slimmer once scrolled: its bar and its logo. */
const HEADER_LOOK = {
  tall: { bar: "h-28", logo: "h-14", below: "mb-0" },
  slim: { bar: "h-16", logo: "h-9", below: "mb-12" },
};

/**
 * Sticky site header with the logo, primary navigation, theme toggle and a
 * call-to-action; collapses into a toggleable mobile menu on small screens.
 * The link of the section being read is marked, and a thin line along its
 * lower edge shows how far the page is scrolled. Once the page is scrolled
 * the header gets slimmer and its logo smaller.
 */
export default function Header(): ReactElement {
  const [open, setOpen] = useState(false);
  const reading = useActiveSection(SECTIONS);
  const look = useScrolled(SLIM_AFTER_PX) ? HEADER_LOOK.slim : HEADER_LOOK.tall;

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[margin] duration-300 ${look.below} border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80`}
    >
      <div className={`container-page flex items-center justify-between transition-[height] duration-300 ${look.bar}`}>
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center font-semibold" aria-label="BonPrinter Box Startseite">
            <Image
              src="/img/logo.svg"
              alt="BonPrinter Box"
              width={263}
              height={88}
              className={`w-auto transition-[height] duration-300 dark:brightness-0 dark:invert ${look.logo}`}
              priority
            />
          </Link>
          <ViewCounter className="text-xs text-slate-400 dark:text-slate-500" />
        </div>

        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={l.section === reading ? "location" : undefined}
              className={`text-sm transition-colors ${UNDERLINE_LOOK.line} ${
                l.section === reading
                  ? `${LINK_LOOK.active} ${UNDERLINE_LOOK.active}`
                  : `${LINK_LOOK.idle} ${UNDERLINE_LOOK.idle}`
              }`}
            >
              {l.label}
            </Link>
          ))}
          <ThemeToggle />
          <Link href="/#booking" className="btn-primary group px-4 py-2 text-sm">
            Jetzt anfragen
            <ArrowRight size={16} aria-hidden className="transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </nav>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setOpen(!open)}
            aria-label="Menu"
            className="rounded-md p-2 text-slate-700 dark:text-slate-300"
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-200 md:hidden dark:border-slate-800">
          <div className="container-page flex flex-col gap-3 py-4">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={l.section === reading ? "location" : undefined}
                className={l.section === reading ? LINK_LOOK.active : LINK_LOOK.idle}
              >
                {l.label}
              </Link>
            ))}
            <Link href="/#booking" onClick={() => setOpen(false)} className="btn-primary mt-2">
              Jetzt anfragen
            </Link>
          </div>
        </div>
      )}
      <ScrollProgress />
    </header>
  );
}
