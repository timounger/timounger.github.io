/**
 * Which devices of the 3D view are open, and how opening or closing one
 * changes that.
 *
 * @module
 */
import { type Openable } from "./box-model";

/** All devices closed (the power cable out, the printer's holder on the box, the card terminal in its cradle, the kitchen printer's lid on its box, its paper cover shut): how the view starts. */
export const ALL_CLOSED: Record<Openable, boolean> = {
  printer: false,
  drawer: false,
  lid: false,
  cable: false,
  holder: false,
  terminal: false,
  kitchenLid: false,
  kitchenPrinter: false,
};

/**
 * Which devices are open after one is opened or closed: the printer does not
 * open while its holder is stowed, and it goes into the box closed.
 *
 * @param state - which devices are open now
 * @param device - the device to open or close
 * @returns which devices are open then
 */
export function nextOpen(state: Record<Openable, boolean>, device: Openable): Record<Openable, boolean> {
  if (device === "printer" && state.holder) return state;
  if (device === "holder" && !state.holder) return { ...state, holder: true, printer: false };
  return { ...state, [device]: !state[device] };
}

/**
 * Where the customer display stands: inside on the shelf while the lid is
 * open (or opening), and also with the lid closed while the printer's holder
 * is stowed in the box; otherwise on the lid.
 *
 * @param lidOpen - true while the lid is open or opening
 * @param holderStowed - true while the printer's holder is stowed
 * @returns true if it stands inside
 */
export function displayStandsInside(lidOpen: boolean, holderStowed: boolean): boolean {
  return lidOpen || holderStowed;
}
