// The strip's arithmetic, copied from Salaat Widget (src/lib/strip.ts).

/** How far a zone's clock is ahead of UTC at an instant, in milliseconds. */
export function offsetOf(time: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(time);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second")) - Math.floor(time / 1000) * 1000;
}

/**
 * The instant a calendar day begins on a city's clock. The offset is read twice because it can change between
 * the first guess and the answer. The month counts from 1, and a day past its end falls into the next.
 */
export function dayStart(year: number, month: number, date: number, timeZone: string): number {
  const wall = Date.UTC(year, month - 1, date);
  const guess = wall - offsetOf(wall, timeZone);
  return wall - offsetOf(guess, timeZone);
}

/**
 * Puts labels as close to their places as they can go without touching: the least squares answer, found by
 * pooling neighbours that collide. `places` are where the middles want to be, and a label with little weight
 * gives way to its neighbours. The answer is the middles, all between `min` and `max`.
 */
export function spread(places: number[], sizes: number[], gap: number, min: number, max: number, weights = places.map(() => 1)): number[] {
  let taken = 0;
  const offsets = sizes.map((size) => {
    const middle = taken + size / 2;
    taken += size + gap;
    return middle;
  });

  const pools: { shift: number; weight: number; count: number }[] = [];
  places.forEach((place, i) => {
    pools.push({ shift: place - offsets[i], weight: weights[i], count: 1 });
    while (pools.length > 1 && pools[pools.length - 2].shift > pools[pools.length - 1].shift) {
      const [before, after] = pools.splice(-2);
      const weight = before.weight + after.weight;
      pools.push({ shift: (before.shift * before.weight + after.shift * after.weight) / weight, weight, count: before.count + after.count });
    }
  });

  const latest = Math.max(min, max - (taken - gap));
  return pools
    .flatMap(({ shift, count }) => Array<number>(count).fill(Math.min(Math.max(shift, min), latest)))
    .map((shift, i) => shift + offsets[i]);
}
