/**
 * Unit tests for the petrol station's current prices.
 *
 * @module
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFuelRows } from "./fuel-prices";

/** A station's number. */
const STATION = "station-1";

/**
 * An answer of the service.
 *
 * @param prices - what it says of the station
 * @returns the answer
 */
const answer = (prices: object): object => ({ ok: true, prices: { [STATION]: prices } });

/** An answer with all prices. */
const OPEN = answer({ status: "open", e5: 1.899, e10: 1.839, diesel: 1.7 });

/**
 * Loads the module as built with a key (or without one), with a service that answers.
 *
 * @param reply - how the service answers
 * @param key - the key
 * @returns the module, and the service
 */
async function withKey(
  reply: () => Promise<unknown>,
  key = "key",
): Promise<{ prices: typeof import("./fuel-prices"); service: ReturnType<typeof vi.fn> }> {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_TANKERKOENIG_KEY", key);
  vi.stubEnv("NEXT_PUBLIC_TANKERKOENIG_STATION", STATION);
  const service = vi.fn(reply);
  vi.stubGlobal("fetch", service);
  return { prices: await import("./fuel-prices"), service };
}

describe("the petrol station's prices", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("are read in the sign's order, the tenth of a cent by itself", () => {
    expect(readFuelRows(OPEN, STATION)).toEqual([
      { fuel: ["Diesel"], price: "1.70", last: "0" },
      { fuel: ["Super", "E10"], price: "1.83", last: "9" },
      { fuel: ["Super"], price: "1.89", last: "9" },
      // (estimated: nine cents more than Super)
      { fuel: ["Super", "Plus"], price: "1.98", last: "9" },
    ]);
  });

  it("leave out a fuel the station does not sell, and Super Plus with Super", () => {
    const rows = readFuelRows(answer({ status: "open", e5: false, e10: 1.839, diesel: 1.739 }), STATION);
    expect(rows.map(({ fuel }) => fuel.join(" "))).toEqual(["Diesel", "Super E10"]);
  });

  it("are none while the station is closed or the answer is no good", () => {
    const bad = [answer({ status: "closed" }), { ok: false, message: "no" }, { ok: true, prices: {} }, null, "text"];
    for (const one of bad) expect(readFuelRows(one, STATION)).toEqual([]);
  });

  it("are not asked for without a key", async () => {
    const { prices, service } = await withKey(() => Promise.reject(new Error("asked")), "");
    expect(prices.FUEL_PRICES_ON).toBe(false);
    expect(await prices.currentFuelRows()).toEqual([]);
    expect(service).not.toHaveBeenCalled();
  });

  it("are asked for once in five minutes", async () => {
    vi.useFakeTimers();
    const { prices, service } = await withKey(() => Promise.resolve({ json: () => Promise.resolve(OPEN) }));
    expect(await prices.currentFuelRows()).toHaveLength(4);
    await prices.currentFuelRows();
    expect(service).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(301_000);
    await prices.currentFuelRows();
    expect(service).toHaveBeenCalledTimes(2);
  });

  it("are none if the service cannot be reached", async () => {
    const { prices } = await withKey(() => Promise.reject(new Error("no line")));
    expect(await prices.currentFuelRows()).toEqual([]);
  });
});
