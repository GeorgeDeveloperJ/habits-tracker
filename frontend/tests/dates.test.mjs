import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.TZ = 'America/New_York';

test('localDayKey, formatStoredDay, and sprintLastDay follow calendar rules', async () => {
  const { formatStoredDay, localDayKey, sprintLastDay } = await import('../src/lib/dates.ts');
  assert.equal(localDayKey(new Date('2026-01-02T04:59:00Z')), '2026-01-01');
  assert.equal(localDayKey(new Date('2026-01-02T05:00:00Z')), '2026-01-02');
  assert.equal(formatStoredDay('2026-01-02T00:00:00.000Z', 'en-US'), '1/2/2026');
  assert.equal(sprintLastDay('2026-01-01T00:00:00.000Z').slice(0, 10), '2026-01-31');
});
