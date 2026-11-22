/**
 * Security information of the BonPrinter Android app.
 *
 * Public contact point for vulnerability reports and the security notes for users that the
 * EU Cyber Resilience Act asks for. The source repository of the app is private, so this page
 * is where reporters and users find that information. Linked from the app privacy policy.
 *
 * @module
 */

import type { Metadata } from "next";
import Link from "next/link";
import { type ReactElement } from "react";

/** Page-specific metadata for the app security page (noindex). */
export const metadata: Metadata = {
  title: "Sicherheit BonPrinter App",
  description: "Sicherheitslücken melden und Hinweise für den sicheren Betrieb der Android-App BonPrinter.",
  alternates: { canonical: "/bonprinter-app/sicherheit/" },
  robots: { index: false, follow: true },
};

/** Shared Tailwind class string for the inline links on this page. */
const linkClass = "inline-block py-1 text-brand-600 hover:underline dark:text-brand-400";
/** Shared Tailwind class string for section headings. */
const headingClass = "mt-10 text-2xl font-semibold text-slate-900 dark:text-white";
/** Shared Tailwind class string for body paragraphs. */
const textClass = "mt-4 text-slate-700 dark:text-slate-300";
/** Shared Tailwind class string for bullet lists. */
const listClass = "mt-4 list-disc space-y-2 pl-6 text-slate-700 dark:text-slate-300";
/** Shared Tailwind class string for numbered lists. */
const orderedListClass = "mt-4 list-decimal space-y-2 pl-6 text-slate-700 dark:text-slate-300";
/** Shared Tailwind class string for the date line below a title. */
const dateClass = "mt-2 text-sm text-slate-500 dark:text-slate-400";

/** Mail link to the security contact, used in both languages. */
function MailLink(): ReactElement {
  return (
    <a href="mailto:bonprinter@gmx.de" className={linkClass}>
      bonprinter@gmx.de
    </a>
  );
}

/** Renders the security information of the BonPrinter Android app, German first, then English. */
export default function BonPrinterAppSecurityPage(): ReactElement {
  return (
    <section className="py-16">
      <div className="container-page max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">Sicherheit</h1>
        <p className={dateClass}>
          BonPrinter (Android-App) &middot; Stand: 22. November 2026 &middot;{" "}
          <a href="#en" className={linkClass}>
            English version
          </a>
        </p>

        <h2 className={headingClass}>Sicherheitslücke melden</h2>
        <p className={textClass}>
          Wer eine Schwachstelle in der App oder in der NFC-Übergabe an die BonPrinter-Kasse findet, meldet sie bitte
          vertraulich per E-Mail an <MailLink /> &ndash; nicht öffentlich, etwa in einer Bewertung im Play Store.
        </p>
        <p className={textClass}>Hilfreich sind folgende Angaben:</p>
        <ul className={listClass}>
          <li>Version der App (im Play Store oder unter Einstellungen &rarr; Apps &rarr; BonPrinter)</li>
          <li>Android-Version und Gerätemodell</li>
          <li>Betriebsart (Kellner oder Wertmarken)</li>
          <li>Beschreibung, mögliche Auswirkung und Schritte zum Nachvollziehen</li>
        </ul>

        <h2 className={headingClass}>Was Sie erwarten können</h2>
        <ul className={listClass}>
          <li>Eingangsbestätigung innerhalb von 72 Stunden</li>
          <li>Ersteinschätzung des Schweregrads innerhalb von 7 Tagen</li>
          <li>
            Behebung kritischer und schwerer Lücken möglichst innerhalb von 30 Tagen, sonst mit dem nächsten Update
          </li>
          <li>
            Nach dem Update ein Hinweis in den Versionshinweisen und auf dieser Seite, auf Wunsch mit Nennung der
            meldenden Person
          </li>
        </ul>
        <p className={textClass}>
          Gegen Personen, die in gutem Glauben nach Sicherheitslücken suchen und sie auf diesem Weg melden, gehen wir
          nicht rechtlich vor.
        </p>

        <h2 className={headingClass}>Hinweise für den sicheren Betrieb</h2>
        <ol className={orderedListClass}>
          <li>
            <strong>Nur aus Google Play installieren.</strong> Keine APK-Dateien aus anderen Quellen verwenden.
          </li>
          <li>
            <strong>Updates einspielen.</strong> Automatische Updates im Play Store eingeschaltet lassen.
          </li>
          <li>
            <strong>Displaysperre einrichten.</strong> Die Schlüssel der App liegen geschützt im
            Android-Schlüsselspeicher; vor fremdem Zugriff auf das entsperrte Gerät schützt nur die Displaysperre.
          </li>
          <li>
            <strong>Nur an der eigenen Kasse registrieren.</strong> Die Registrierung nur freigeben, wenn die eigene
            BonPrinter-Kasse sie anfordert. Die Freigabe läuft nach 60 Sekunden von selbst ab.
          </li>
          <li>
            <strong>Berichte schützen.</strong> Exportierte Berichte im Ordner <em>Dokumente/BonPrinter</em> können
            andere Apps mit Speicherzugriff lesen. Nicht mehr benötigte Dateien löschen.
          </li>
          <li>
            <strong>Gerät verloren?</strong> An der Kasse in der Benutzerverwaltung die Registrierung dieses Geräts
            entfernen. Danach kann es keine Bestellungen mehr übergeben.
          </li>
          <li>
            <strong>Gerät weitergeben?</strong> In den Einstellungen der App die Registrierungen und Daten löschen, die
            App deinstallieren und die Dateien in <em>Dokumente/BonPrinter</em> entfernen. Eine Sicherung in die
            Google-Cloud legt die App nicht an.
          </li>
        </ol>

        <h2 className={headingClass}>Unterstützte Versionen und Updates</h2>
        <p className={textClass}>
          Sicherheitsupdates gibt es für die jeweils aktuelle Version im Play Store, kostenlos und solange die App
          gepflegt wird. Ein Ende der Pflege wird rechtzeitig im Play Store und auf dieser Seite angekündigt.
        </p>

        <h2 className={headingClass}>Hersteller</h2>
        <p className={textClass}>
          Timo Unger
          <br />
          Nordring 16, 73269 Hochdorf
          <br />
          E-Mail: <MailLink />
        </p>
        <p className={textClass}>
          Zum Umgang mit Daten siehe die{" "}
          <Link href="/bonprinter-app/datenschutz/" className={linkClass}>
            Datenschutzerklärung der App
          </Link>
          .
        </p>

        <hr className="mt-16 border-slate-200 dark:border-slate-700" />

        <div lang="en">
          <h1 id="en" className="mt-16 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
            Security
          </h1>
          <p className={dateClass}>BonPrinter (Android app) &middot; Last updated: 22 November 2026</p>

          <h2 className={headingClass}>Reporting a vulnerability</h2>
          <p className={textClass}>
            If you find a vulnerability in the app or in the NFC handover to the BonPrinter till, please report it
            confidentially by e-mail to <MailLink /> &ndash; not publicly, for example in a Play Store review. Please
            include the app version, Android version and device model, the operating mode (waiter or token printer), a
            description, the possible impact and steps to reproduce.
          </p>

          <h2 className={headingClass}>What you can expect</h2>
          <p className={textClass}>
            Acknowledgement within 72 hours, an initial severity assessment within 7 days, and a fix for critical and
            high-severity issues within 30 days where possible, otherwise with the next update. After the update, a note
            appears in the release notes and on this page, crediting the reporter on request. We take no legal action
            against anyone who researches in good faith and reports through this channel.
          </p>

          <h2 className={headingClass}>Using the app securely</h2>
          <ul className={listClass}>
            <li>Install only from Google Play and keep automatic updates on.</li>
            <li>Protect the device with a screen lock.</li>
            <li>Approve a registration only when your own BonPrinter till requests it; approval expires after 60 s.</li>
            <li>
              Reports exported to <em>Documents/BonPrinter</em> are readable by other apps with storage access; delete
              them when no longer needed.
            </li>
            <li>Lost a device? Remove its registration in the till&apos;s user management.</li>
            <li>
              Passing a device on? Delete registrations and data in the app settings, uninstall the app and remove the
              files in <em>Documents/BonPrinter</em>. The app makes no cloud backup.
            </li>
          </ul>

          <h2 className={headingClass}>Supported versions</h2>
          <p className={textClass}>
            Security updates are provided free of charge for the current Play Store version for as long as the app is
            maintained. An end of support will be announced in advance in the Play Store and on this page.
          </p>
        </div>
      </div>
    </section>
  );
}
