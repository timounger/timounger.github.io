/**
 * Which device a part of the 3D view belongs to, for the info cards that
 * name a device and say what it is.
 *
 * @module
 */

/** The devices an info card is shown for. */
export const INFO_DEVICES = [
  "monitor",
  "panelPc",
  "customerDisplay",
  "printer",
  "nfcReader",
  "cardTerminal",
  "printerTerminal",
  "smartphone",
  "wristband",
  "pc",
  "tse",
  "drawer",
  "router",
  "kitchenPrinter",
] as const;

/** A device an info card is shown for. */
export type InfoDevice = (typeof INFO_DEVICES)[number];

/** The parts' names each device is made of (keys and loose cables are no part of a device). */
const PARTS_OF: Record<InfoDevice, RegExp> = {
  monitor: /^(monitor|screen)(-|$)/,
  panelPc: /^panel-pc-(?!shelf)/,
  customerDisplay: /^display-(?!cable)/,
  printer: /^printer-(rail|skin|lever|feed|led|icon|body|cover|foot|paper|power|epson)(-|$)/,
  nfcReader: /^nfc-(?!cable)/,
  cardTerminal: /^sumup-(?!cable)/,
  printerTerminal: /^solo-printer-(?!cable)/,
  smartphone: /^smartphone-/,
  wristband: /^wristband-/,
  pc: /^mini-pc(-(?!tse)|$)/,
  tse: /^mini-pc-tse(-|$)/,
  drawer: /^drawer(-(?!key)|$)/,
  router: /^kitchen-router-/,
  kitchenPrinter: /^kitchen-printer-/,
};

/**
 * Finds the device a part belongs to.
 *
 * @param name - the part's name
 * @returns the device, or null if the part belongs to none (the box's wood, cables, screws)
 */
export function infoDeviceOf(name: string): InfoDevice | null {
  return INFO_DEVICES.find((device) => PARTS_OF[device].test(name)) ?? null;
}
