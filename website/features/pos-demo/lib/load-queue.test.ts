/**
 * Unit tests for the queue that loads many files a few at a time.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { createLoadQueue } from "./load-queue";

/**
 * A loader whose loads are finished by hand.
 *
 * @returns the loader, what it was asked for (in order) and how to finish one
 */
function byHand(): {
  fetchOne: (url: string) => Promise<string>;
  started: string[];
  finish: (url: string, failed?: boolean) => Promise<void>;
} {
  const started: string[] = [];
  const open = new Map<string, { resolve: (value: string) => void; reject: (error: Error) => void }>();
  return {
    fetchOne: (url) => {
      started.push(url);
      return new Promise<string>((resolve, reject) => open.set(url, { resolve, reject }));
    },
    started,
    finish: async (url, failed = false) => {
      const one = open.get(url);
      if (!one) throw new Error(`${url} is not loading`);
      if (failed) one.reject(new Error(url));
      else one.resolve(`loaded ${url}`);
      // (the queue goes on once the load's promise has settled)
      await new Promise((resolve) => setTimeout(resolve, 0));
    },
  };
}

describe("load queue", () => {
  it("loads only so many at a time, the others in the order asked for", async () => {
    const { fetchOne, started, finish } = byHand();
    const queue = createLoadQueue(2, fetchOne);
    const loads = ["a", "b", "c", "d"].map((url) => queue.load(url));
    expect(started).toEqual(["a", "b"]);
    await finish("b");
    expect(started).toEqual(["a", "b", "c"]);
    await finish("a");
    expect(started).toEqual(["a", "b", "c", "d"]);
    await finish("c");
    await finish("d");
    expect(await Promise.all(loads)).toEqual(["loaded a", "loaded b", "loaded c", "loaded d"]);
  });

  it("loads an urgent one before all that wait", async () => {
    const { fetchOne, started, finish } = byHand();
    const queue = createLoadQueue(1, fetchOne);
    void queue.load("a");
    void queue.load("b");
    const urgent = queue.load("now", true);
    void queue.load("c");
    await finish("a");
    expect(started).toEqual(["a", "now"]);
    await finish("now");
    expect(await urgent).toBe("loaded now");
    await finish("b");
    expect(started).toEqual(["a", "now", "b", "c"]);
  });

  it("goes on after a load that failed, which fails only its own asker", async () => {
    const { fetchOne, started, finish } = byHand();
    const queue = createLoadQueue(1, fetchOne);
    const broken = queue.load("a");
    const fine = queue.load("b");
    const caught = broken.catch((error: unknown) => (error instanceof Error ? error.message : ""));
    await finish("a", true);
    expect(await caught).toBe("a");
    expect(started).toEqual(["a", "b"]);
    await finish("b");
    expect(await fine).toBe("loaded b");
  });
});
