/**
 * Text shown on the customer display (Bixolon BCD-3000): two lines of 20
 * characters, as the BonPrinter software writes them.
 *
 * @module
 */

/** Characters per line of the customer display. */
export const CUSTOMER_DISPLAY_COLUMNS = 20;

/** Total shown in the 3D view: the same as on the app screenshot on the monitor. */
export const CUSTOMER_DISPLAY_TOTAL = "25.50";

/**
 * The two display lines: "Summe" with the amount right-aligned, then a thank-you.
 * A too long amount keeps its right end (the decimals) and pushes the label out.
 *
 * @param total - the amount to show, already formatted (e.g. "25.50")
 * @returns the two lines, each exactly {@link CUSTOMER_DISPLAY_COLUMNS} characters long
 */
export function customerDisplayLines(total: string): [string, string] {
  const first = "Summe".padEnd(CUSTOMER_DISPLAY_COLUMNS - total.length) + total;
  const second = "Vielen Dank!".padEnd(CUSTOMER_DISPLAY_COLUMNS);
  return [first.slice(-CUSTOMER_DISPLAY_COLUMNS), second.slice(0, CUSTOMER_DISPLAY_COLUMNS)];
}
