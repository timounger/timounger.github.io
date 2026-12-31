/**
 * The current prices of the petrol station by the festival tent, from
 * Tankerkoenig (the free service for the official German fuel prices). Asked
 * for by the visitor's browser when the tent is opened, and only if the
 * site was built with a key and the station's number.
 *
 * @module
 */

/** The key and the station (set when the site is built; without them nothing is asked). */
const ACCESS = {
  key: process.env.NEXT_PUBLIC_TANKERKOENIG_KEY ?? "",
  station: process.env.NEXT_PUBLIC_TANKERKOENIG_STATION ?? "",
};

/** Whether the site shows the current prices. */
export const FUEL_PRICES_ON = ACCESS.key !== "" && ACCESS.station !== "";

/** Where the prices are asked for. */
const SERVICE = "https://creativecommons.tankerkoenig.de/json/prices.php";

/** How long an answer is waited for, and how long prices count as current (ms; the service wants to be asked rarely). */
const TIMES = { wait: 8000, keep: 300_000 };

/** The fuels on the sign, in its order: the service's names for them, and the words on the sign. */
const FUELS = [
  { key: "diesel", words: ["Diesel"] },
  { key: "e10", words: ["Super", "E10"] },
  { key: "e5", words: ["Super"] },
];

/** A price in euros, to a tenth of a cent. */
const DECIMALS = 3;

/** A line of the price sign. */
export interface FuelRow {
  /** The fuel's name, word by word. */
  fuel: string[];
  /** The price in euros and cents ("1.73"). */
  price: string;
  /** Its tenth of a cent ("9"). */
  last: string;
}

/**
 * Whether something is an object with fields.
 *
 * @param value - anything
 * @returns true if it is
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Reads the sign's lines from the service's answer.
 *
 * @param answer - the answer
 * @param station - the station's number
 * @returns a line for each fuel that has a price (none if the station is closed or the answer is no good)
 */
export function readFuelRows(answer: unknown, station: string): FuelRow[] {
  const prices = isRecord(answer) && answer.ok === true && isRecord(answer.prices) ? answer.prices[station] : null;
  const open = isRecord(prices) && prices.status === "open" ? prices : {};
  return FUELS.flatMap(({ key, words }) => {
    const value = open[key];
    const text = typeof value === "number" && value > 0 ? value.toFixed(DECIMALS) : "";
    return text ? [{ fuel: words, price: text.slice(0, -1), last: text.slice(-1) }] : [];
  });
}

/** What was asked for last, and when: shown again without asking once more. */
let latest: { rows: Promise<FuelRow[]>; at: number } | null = null;

/**
 * Asks the service for the prices.
 *
 * @returns the sign's lines (none if they cannot be had)
 */
async function askForRows(): Promise<FuelRow[]> {
  let rows: FuelRow[] = [];
  try {
    const query = new URLSearchParams({ ids: ACCESS.station, apikey: ACCESS.key });
    const answer = await fetch(`${SERVICE}?${query}`, {
      signal: AbortSignal.timeout(TIMES.wait),
      credentials: "omit",
      referrerPolicy: "strict-origin",
    });
    rows = readFuelRows(await answer.json(), ACCESS.station);
  } catch {
    // (no line, or the service is down: the sign stays as it is drawn)
  }
  return rows;
}

/**
 * The station's current prices.
 *
 * @returns the sign's lines (none if they cannot be had, or the site has no key)
 */
export function currentFuelRows(): Promise<FuelRow[]> {
  if (FUEL_PRICES_ON && (!latest || Date.now() - latest.at > TIMES.keep)) {
    latest = { rows: askForRows(), at: Date.now() };
  }
  return latest?.rows ?? Promise.resolve([]);
}
