/**
 * Unit tests for the text shown on the customer display.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { CUSTOMER_DISPLAY_COLUMNS, customerDisplayLines } from "./customer-display";

describe("customerDisplayLines", () => {
  it("shows Summe on the left and the amount on the right of the first line", () => {
    const [first] = customerDisplayLines("25.50");
    expect(first).toBe("Summe          25.50");
    expect(first).toHaveLength(CUSTOMER_DISPLAY_COLUMNS);
  });

  it("thanks the customer on the second line", () => {
    const [, second] = customerDisplayLines("25.50");
    expect(second.trimEnd()).toBe("Vielen Dank!");
    expect(second).toHaveLength(CUSTOMER_DISPLAY_COLUMNS);
  });

  it("never writes more than 20 characters per line", () => {
    const [first] = customerDisplayLines("123456789012345678.00");
    expect(first).toHaveLength(CUSTOMER_DISPLAY_COLUMNS);
    expect(first.endsWith(".00")).toBe(true);
  });
});
