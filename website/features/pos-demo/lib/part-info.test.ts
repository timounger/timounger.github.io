/**
 * Tests for the devices the 3D view's info cards are shown for.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import {
  BOX_PARTS,
  KITCHEN_PRINTER_PARTS,
  PANEL_PC_PARTS,
  SMARTPHONE_PARTS,
  SOLO_PRINTER_PARTS,
  WRISTBAND_PARTS,
} from "./box-model";
import { INFO_DEVICES, infoDeviceOf } from "./part-info";

describe("infoDeviceOf", () => {
  it("names the device a part belongs to, and none for wood, cables and keys", () => {
    expect(infoDeviceOf("monitor")).toBe("monitor");
    expect(infoDeviceOf("screen")).toBe("monitor");
    expect(infoDeviceOf("monitor-stand-3")).toBe("monitor");
    expect(infoDeviceOf("display-head-1")).toBe("customerDisplay");
    expect(infoDeviceOf("display-cable-1")).toBeNull();
    expect(infoDeviceOf("printer-body-12")).toBe("printer");
    expect(infoDeviceOf("printer-board")).toBeNull();
    expect(infoDeviceOf("printer-side")).toBeNull();
    expect(infoDeviceOf("nfc-reader")).toBe("nfcReader");
    expect(infoDeviceOf("nfc-cable")).toBeNull();
    expect(infoDeviceOf("sumup-device-2")).toBe("cardTerminal");
    expect(infoDeviceOf("sumup-cable-1")).toBeNull();
    expect(infoDeviceOf("mini-pc-7")).toBe("pc");
    expect(infoDeviceOf("mini-pc-tse")).toBe("tse");
    expect(infoDeviceOf("mini-pc-tse-label")).toBe("tse");
    expect(infoDeviceOf("drawer")).toBe("drawer");
    expect(infoDeviceOf("drawer-tray-4")).toBe("drawer");
    expect(infoDeviceOf("drawer-key-1")).toBeNull();
    expect(infoDeviceOf("kitchen-router-antenna")).toBe("router");
    expect(infoDeviceOf("kitchen-printer-body-3")).toBe("kitchenPrinter");
    expect(infoDeviceOf("kitchen-lid")).toBeNull();
    expect(infoDeviceOf("lid")).toBeNull();
    expect(infoDeviceOf("power-cable")).toBeNull();
  });

  it("finds parts of every device in the 3D view", () => {
    const parts = [
      ...BOX_PARTS,
      ...KITCHEN_PRINTER_PARTS,
      ...SOLO_PRINTER_PARTS,
      ...SMARTPHONE_PARTS,
      ...WRISTBAND_PARTS,
      ...PANEL_PC_PARTS,
    ];
    const found = new Set(parts.map((part) => infoDeviceOf(part.name)));
    for (const device of INFO_DEVICES) expect(found.has(device)).toBe(true);
  });
});
