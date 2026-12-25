import { addDays, type DayKey } from './days';

export function countStreaks(
  counted: ReadonlySet<DayKey>,
  startKey: DayKey,
  todayKey: DayKey
): { current: number; best: number } {
  if (todayKey < startKey) {
    return { current: 0, best: 0 };
  }

  let best = 0;
  let running = 0;

  for (let key = startKey; key <= todayKey; key = addDays(key, 1)) {
    if (counted.has(key)) {
      running++;
      if (running > best) best = running;
    } else {
      running = 0;
    }
  }

  let current = 0;
  const startCursor = counted.has(todayKey) ? todayKey : addDays(todayKey, -1);
  for (let key = startCursor; key >= startKey && counted.has(key); key = addDays(key, -1)) {
    current++;
  }

  return { current, best };
}
