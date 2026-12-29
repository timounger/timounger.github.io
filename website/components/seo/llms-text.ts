/**
 * Text of /llms.txt: a short Markdown summary of the site for AI assistants,
 * put together from the same data the home page shows, so it never differs.
 *
 * @module
 */

import { faqs } from "@/components/home/faq";
import { features } from "@/components/home/features";
import { includes, PRICES } from "@/components/home/pricing";

/** Base site URL used to build the absolute links. */
const BASE = "https://timounger.github.io";

/** The pages an assistant may point a visitor to. */
const LINKS = [
  { title: "Startseite", path: "/", about: "Funktionen, Preise und häufige Fragen" },
  { title: "Preise", path: "/#pricing", about: "Mietpreis und enthaltene Leistungen" },
  { title: "Live-Demo", path: "/demo/", about: "die Kassensoftware direkt im Browser ausprobieren" },
  { title: "Anfrage", path: "/#booking", about: "Zeitraum wählen und unverbindlich per E-Mail anfragen" },
  { title: "Über mich", path: "/about/", about: "wer hinter der BonPrinter Box steht" },
  { title: "Impressum", path: "/impressum/", about: "Anbieter und Kontakt" },
];

/**
 * Builds the text of /llms.txt.
 *
 * @returns the Markdown text
 */
export function llmsText(): string {
  return [
    "# BonPrinter Box",
    "",
    "> Vermietung von Wertmarkendruckern mit Kassensystem für Vereinsfeste und Events im Raum Esslingen und Umgebung.",
    "",
    "## Funktionen",
    "",
    ...features.map(({ title, description }) => `- ${title}: ${description}`),
    "",
    "## Preise",
    "",
    `- ${PRICES.perDay} € pro Box und Einsatztag`,
    `- zzgl. einmalig ${PRICES.setup} € für Konfiguration und Einweisung`,
    "- Alle Preise netto, zzgl. gesetzlicher Umsatzsteuer",
    "",
    "Enthaltene Leistungen:",
    "",
    ...includes.map((item) => `- ${item}`),
    "",
    "## Häufige Fragen",
    "",
    ...faqs.flatMap(({ question, answer }) => [`### ${question}`, "", answer, ""]),
    "## Seiten",
    "",
    ...LINKS.map(({ title, path, about }) => `- [${title}](${BASE}${path}): ${about}`),
    "",
  ].join("\n");
}
