const pad = (value: number, width = 2) => String(value).padStart(width, '0');

export function localDayKey(now: Date = new Date()): string {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function formatStoredDay(
  iso: string,
  locale: string,
  options?: Intl.DateTimeFormatOptions
): string {
  return new Date(iso).toLocaleDateString(locale, { ...options, timeZone: 'UTC' });
}

export function sprintLastDay(startIso: string): string {
  const start = new Date(startIso);
  return new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 30)
  ).toISOString();
}
