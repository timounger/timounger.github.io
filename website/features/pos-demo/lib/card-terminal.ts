/**
 * What the SumUp Solo card terminal shows, in the framed demo and the 3D view.
 *
 * @module
 */
import { CUSTOMER_DISPLAY_TOTAL } from "./customer-display";

/**
 * An amount as the SumUp display shows it: euro sign first, decimal comma.
 *
 * @param amount - the amount in euro
 * @returns the text, e.g. "€ 25,50"
 */
export function formatCardTerminalAmount(amount: number): string {
  return `€ ${amount.toFixed(2).replace(".", ",")}`;
}

/** Amount waiting for payment in the 3D view: the same total as on the customer display and the app. */
export const CARD_TERMINAL_AMOUNT = formatCardTerminalAmount(Number(CUSTOMER_DISPLAY_TOTAL));
