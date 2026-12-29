/**
 * Features section rendering the grid of product feature cards.
 *
 * @module
 */

import { Calculator, CreditCard, Monitor, Printer, ShieldCheck, Users } from "lucide-react";
import { type ReactElement } from "react";
import Reveal from "@/components/util/reveal";

/** A link shown under a feature's description (opens in a new tab). */
interface FeatureLink {
  /** Where it goes. */
  href: string;
  /** Its text. */
  label: string;
}

/** Feature cards shown in the features grid (icon, title, description and maybe a link). */
export const features: { icon: typeof Printer; title: string; description: string; link?: FeatureLink }[] = [
  {
    icon: Printer,
    title: "Individuelles Design",
    description: "Wertmarken drucken mit speziell entworfenem Logo.",
  },
  {
    icon: Calculator,
    title: "Rückgeldberechnung",
    description:
      "Erhaltenen Betrag eingeben - das Wechselgeld erscheint sofort. Schneller Service ohne Rechenfehler, auch wenn's am Stand mal stressig wird.",
  },
  {
    icon: CreditCard,
    title: "SumUp Kartenterminal",
    description:
      "Bargeldlos kassieren auf Wunsch: Mit dem optionalen SumUp-Terminal zahlen Gäste per Karte, Apple Pay oder Google Pay - niemand muss mehr zum Geldautomat.",
  },
  {
    icon: ShieldCheck,
    title: "Pfandsystem",
    description: "Integriertes Pfandsystem für Gläser, Becher und Zubehör.",
  },
  {
    icon: Users,
    title: "Kellnermodus",
    description:
      "Kontaktlos anmelden per Armband - oder direkt mit der Kellner-App Bestellungen aufnehmen und an die Kasse übertragen.",
    link: {
      href: "https://play.google.com/store/apps/details?id=io.github.timounger.bonprinter.mobile&hl=de",
      label: "Kellner-App bei Google Play",
    },
  },
  {
    icon: Monitor,
    title: "Kundendisplay",
    description:
      "Zeigt Ihren Gästen den Verkaufspreis übersichtlich an - kein Nachfragen, kein Rätselraten an der Kasse.",
  },
];

/** Cards in a row on wide screens: each follows the one before it when the row is revealed. */
const ROW_LENGTH = 3;

/** Renders the features section as a responsive grid of feature cards. */
export default function Features(): ReactElement {
  return (
    <section id="features" className="py-20">
      <div className="container-page">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Alles drin, was Sie für Ihr Event brauchen
          </h2>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">
            Die BonPrinter Box ist mehr als nur ein Drucker - sie ist Ihr komplettes Verkaufssystem.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description, link }, i) => (
            <Reveal key={title} order={i % ROW_LENGTH}>
              <div className="group h-full rounded-2xl border-2 border-slate-400 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-500 hover:shadow-lg motion-reduce:transform-none dark:border-slate-800 dark:bg-slate-900 dark:shadow-none dark:hover:border-brand-400 dark:hover:shadow-slate-900">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-transform duration-200 group-hover:scale-110 motion-reduce:transform-none dark:bg-brand-900/40 dark:text-brand-300">
                  <Icon size={24} />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-2 text-slate-600 dark:text-slate-300">{description}</p>
                {link && (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block py-1 font-medium text-brand-600 hover:underline dark:text-brand-400"
                  >
                    {link.label} →
                  </a>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
