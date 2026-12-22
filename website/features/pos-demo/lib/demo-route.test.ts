/**
 * Unit tests for the demo views' addresses.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import {
  DEMO_FRAGMENTS,
  DEMO_ROUTE_PENDING_CLASS,
  demoHash,
  demoRoute,
  demoRoutePendingScript,
  type DemoRoute,
} from "./demo-route";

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

describe("the script before the page's first picture", () => {
  it("marks the page as pending only when its URL has a fragment, so the register built into it stays hidden", () => {
    const run = (hash: string): string[] => {
      const added: string[] = [];
      const document = { documentElement: { classList: { add: (name: string) => added.push(name) } } };
      new Function("location", "document", demoRoutePendingScript())({ hash }, document);
      return added;
    };
    expect(run("#3d")).toEqual([DEMO_ROUTE_PENDING_CLASS]);
    expect(run("#festzelt")).toEqual([DEMO_ROUTE_PENDING_CLASS]);
    expect(run("")).toEqual([]);
    expect(run("#")).toEqual([]);
  });
});
