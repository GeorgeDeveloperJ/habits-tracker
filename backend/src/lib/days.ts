export type DayKey = string;

export const SPRINT_DAYS = 31;
export const REQUIRED_PILLARS = 3;

const DAY_MS = 86_400_000;

export function resolveTimeZone(value: unknown): string {
  if (typeof value !== 'string') return 'UTC';
  const trimmed = value.trim();
  if (!trimmed) return 'UTC';
  try {
    Intl.DateTimeFormat('en-US', { timeZone: trimmed });
    return trimmed;
  } catch {
    return 'UTC';
  }
}

export function localDayKey(timeZone: string, now: Date = new Date()): DayKey {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;

  if (!year || !month || !day) {
    return storedDayKey(now);
  }
  return `${year}-${month}-${day}`;
}

export function storedDayKey(stored: Date): DayKey {
  return stored.toISOString().slice(0, 10);
}

export function dayKeyToDate(key: DayKey): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

export function addDays(key: DayKey, days: number): DayKey {
  const date = dayKeyToDate(key);
  date.setUTCDate(date.getUTCDate() + days);
  return storedDayKey(date);
}

export function dayNumber(startKey: DayKey, key: DayKey): number {
  const diffMs = dayKeyToDate(key).getTime() - dayKeyToDate(startKey).getTime();
  return Math.round(diffMs / DAY_MS) + 1;
}

export function dayRange(key: DayKey): { gte: Date; lt: Date } {
  return {
    gte: dayKeyToDate(key),
    lt: dayKeyToDate(addDays(key, 1)),
  };
}

export function sprintToday(startDate: Date, timeZone: string, now: Date = new Date()): DayKey {
  const startKey = storedDayKey(startDate);
  const local = localDayKey(timeZone, now);
  return local < startKey ? startKey : local;
}
