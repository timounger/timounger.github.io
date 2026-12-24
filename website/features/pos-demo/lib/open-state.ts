/**
 * Which devices of the 3D view are open, and how opening or closing one
 * changes that.
 *
 * @module
 */
import { type Openable } from "./box-model";

/** All devices closed (the power cable out, the printer's holder on the box, the card terminal in its cradle, the second one in its printer station, the kitchen printer's lid with its corner piece on its box, its paper cover shut, the routers' antennas folded down, the kitchen printer's mains cable stowed in its box, the TSE stick plugged into the mini PC, the dust cover folded in the box). */
export const ALL_CLOSED: Record<Openable, boolean> = {
  printer: false,
  drawer: false,
  lid: false,
  cable: false,
  holder: false,
  terminal: false,
  printerTerminal: false,
  kitchenLid: false,
  kitchenPrinter: false,
  antenna: false,
  kitchenAntenna: false,
  kitchenCorner: false,
  kitchenCable: false,
  tse: false,
  panelPc: false,
  dustCover: false,
};

/**
 * How the view starts: the kitchen printer in use - its router's antenna
 * standing up, its mains cable taken out, so its lid lies on it without the
 * corner piece; all else closed.
 */
export const AT_START: Record<Openable, boolean> = {
  ...ALL_CLOSED,
  kitchenAntenna: true,
  kitchenCable: true,
  kitchenCorner: true,
};

/** What the dust cover hides: none of these opens or closes while it is over the box. */
const UNDER_DUST_COVER: readonly Openable[] = ["printer", "drawer", "lid", "cable", "holder"];

/**
 * Which devices are open after one is opened or closed: the printer does not
 * open while its holder is stowed, and it goes into the box closed. The kitchen
 * printer's lid comes off and goes on only as a whole. Its router's antenna is
 * unfolded and its mains cable taken out (and both put back) only while the
 * lid is off; while the antenna stands up or the cable is out, the lid's
 * corner piece does not go on with the lid (`kitchenCorner`: it is laid on the
 * printer under the lid instead). The TSE stick is pulled out of the mini PC
 * (and plugged in again) only while the box's lid is open. The dust cover goes
 * over the box only with the printer's holder and the power cable stowed and
 * the lid shut (the drawer is shut with it); while it is on, nothing under it
 * opens or closes.
 *
 * @param state - which devices are open now
 * @param device - the device to open or close
 * @returns which devices are open then
 */
export function nextOpen(state: Record<Openable, boolean>, device: Openable): Record<Openable, boolean> {
  if (state.dustCover && UNDER_DUST_COVER.includes(device)) return state;
  if (device === "dustCover" && !state.dustCover) {
    return state.holder && state.cable && !state.lid ? { ...state, dustCover: true, drawer: false } : state;
  }
  if (device === "printer" && state.holder) return state;
  if (device === "tse" && !state.lid) return state;
  if (device === "holder" && !state.holder) return { ...state, holder: true, printer: false };
  if (device === "kitchenCorner") return state;
  if (device === "kitchenAntenna" || device === "kitchenCable") {
    const next = { ...state, [device]: !state[device] };
    return state.kitchenLid ? { ...next, kitchenCorner: next.kitchenAntenna || next.kitchenCable } : state;
  }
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
