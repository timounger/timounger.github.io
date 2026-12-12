/**
 * A queue for loading many files: a few at a time, in the order asked for,
 * the urgent ones first. So what is asked for first is there first, instead
 * of all files sharing the line and arriving together at the end.
 *
 * @module
 */

/** Loads things one after another, a few at a time. */
export interface LoadQueue<T> {
  /**
   * Loads one when it is its turn.
   *
   * @param url - which
   * @param urgent - whether it goes before all that wait (what the first picture needs)
   * @returns what was loaded
   */
  load: (url: string, urgent?: boolean) => Promise<T>;
}

/**
 * Makes a queue.
 *
 * @param limit - how many load at a time
 * @param fetchOne - loads one
 * @returns the queue
 */
export function createLoadQueue<T>(limit: number, fetchOne: (url: string) => Promise<T>): LoadQueue<T> {
  const waiting: (() => void)[] = [];
  let loading = 0;
  const next = (): void => {
    const start = loading < limit ? waiting.shift() : undefined;
    if (start) {
      loading++;
      start();
    }
  };
  return {
    load: (url, urgent = false) =>
      new Promise<T>((resolve, reject) => {
        const start = (): void => {
          fetchOne(url)
            .then(resolve, reject)
            .finally(() => {
              loading--;
              next();
            });
        };
        if (urgent) waiting.unshift(start);
        else waiting.push(start);
        next();
      }),
  };
}
