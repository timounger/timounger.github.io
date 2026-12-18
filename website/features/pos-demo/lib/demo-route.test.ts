/**
 * Unit tests for the demo views' addresses.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { DEMO_FRAGMENTS, demoHash, demoRoute, type DemoRoute } from "./demo-route";

describe("demo views' addresses", () => {
  it("gives every view its own fragment and reads it back", () => {
    const routes = Object.keys(DEMO_FRAGMENTS) as DemoRoute[];
    expect(new Set(routes.map(demoHash)).size).toBe(routes.length);
    for (const route of routes) expect(demoRoute(demoHash(route))).toBe(route);
  });

  it("has no fragment for the register and shows it for an unknown one", () => {
    expect(demoHash("app")).toBe("");
    expect(demoRoute("")).toBe("app");
    expect(demoRoute("#")).toBe("app");
    expect(demoRoute("#something")).toBe("app");
  });

  it("reads a fragment with or without its hash sign, in any case", () => {
    expect(demoRoute("3d")).toBe("box");
    expect(demoRoute("#Festzelt")).toBe("tent");
    expect(demoRoute("#rundgang")).toBe("walk");
  });
});
