/**
 * Unit tests for what the card terminal shows.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { CARD_TERMINAL_AMOUNT, formatCardTerminalAmount } from "./card-terminal";

describe("card terminal", () => {
  it("formats an amount like the SumUp display: euro sign first, decimal comma", () => {
    expect(formatCardTerminalAmount(25.5)).toBe("€ 25,50");
    expect(formatCardTerminalAmount(0)).toBe("€ 0,00");
    expect(formatCardTerminalAmount(3.456)).toBe("€ 3,46");
  });

  it("shows the same total as the customer display and the app on the monitor", () => {
    expect(CARD_TERMINAL_AMOUNT).toBe("€ 25,50");
  });
});
