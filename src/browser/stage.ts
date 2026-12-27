// One thing on the page moves or sounds at a time. Whatever starts here says how it's stopped, and stops the last.

let current: (() => void) | null = null;

export function take(stop: () => void): void {
  if (current !== stop) current?.();
  current = stop;
}

export function leave(stop: () => void): void {
  if (current === stop) current = null;
}

/** For what starts by itself. It never stops something a reader has started. */
export const free = () => current === null;
