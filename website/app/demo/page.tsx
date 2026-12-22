/**
 * Full-screen demo page that loads the article grid and renders the POS demo.
 *
 * @module
 */

import ThemeToggle from "@/components/theme/theme-toggle";
import { DemoViewProvider, DemoViewSwitch, PosDemo } from "@/features/pos-demo";
import { loadArticleText } from "@/features/pos-demo/data/load-articles";
import { loadUsers } from "@/features/pos-demo/data/load-users";
import { DEMO_ROUTE_ATTRIBUTE, demoRoutePendingScript } from "@/features/pos-demo/lib/demo-route";
import { X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { type ReactElement } from "react";

/** Page-specific metadata for the live demo page. */
export const metadata: Metadata = {
  title: "Kasse live testen",
  description:
    "Probieren Sie die BonPrinter-Kassensoftware direkt im Browser aus: Artikel buchen, Rückgeld berechnen und Wertmarken drucken.",
  alternates: { canonical: "/demo/" },
  openGraph: {
    title: "BonPrinter Box - Live-Demo der Kassensoftware",
    description: "Im Browser ausprobieren: Artikel buchen, Rückgeld berechnen, Wertmarken drucken.",
    url: "/demo/",
  },
};

/**
 * Renders the full-screen live demo page with a top bar (title and close link)
 * and the interactive POS demo loaded with the article grid.
 */
export default function DemoPage(): ReactElement {
  const articleText = loadArticleText();
  const users = loadUsers();
  return (
    <DemoViewProvider>
      <div className="fixed inset-0 z-30 flex flex-col bg-slate-100 dark:bg-slate-950">
        {/* Before the first picture: with another view in the URL, the register built into the page stays hidden */}
        <script dangerouslySetInnerHTML={{ __html: demoRoutePendingScript() }} />
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 dark:border-slate-800 dark:bg-slate-900">
          {/* Narrow screens: short title and icon-only buttons, so the bar fits in one line */}
          <span className="font-semibold text-slate-900 dark:text-white">
            BonPrinter<span className="hidden sm:inline"> Live-Demo</span>
          </span>
          {/* Own item between title and actions: justify-between gives it equal space to both */}
          <div {...{ [DEMO_ROUTE_ATTRIBUTE]: "" }}>
            <DemoViewSwitch />
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/#booking" className="btn-primary whitespace-nowrap px-3 py-1.5 text-sm sm:px-4">
              Jetzt mieten
            </Link>
            <ThemeToggle />
            <Link
              href="/"
              aria-label="Demo schließen und zur Startseite"
              title="Schließen"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-slate-700 transition hover:bg-slate-100 sm:px-3 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <X size={18} />
              <span className="hidden sm:inline">Schließen</span>
            </Link>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto overflow-x-clip">
          <div className="mx-auto max-w-[1000px] px-4 py-6" {...{ [DEMO_ROUTE_ATTRIBUTE]: "" }}>
            <PosDemo articleText={articleText} users={users} />
          </div>
        </div>
      </div>
    </DemoViewProvider>
  );
}
