import assert from 'node:assert/strict';
import { test } from 'node:test';

const makeCycle = (id, daysLogged) => ({
  id,
  startDate: '2026-01-01T00:00:00.000Z',
  endDate: '2026-02-01T00:00:00.000Z',
  isActive: false,
  summary: {
    daysLogged,
    closedDays: daysLogged,
    totalActions: daysLogged * 3,
    completedActions: daysLogged * 2,
    overallCompletionRate: daysLogged > 0 ? 67 : 0,
  },
});

test('pickLastSprint returns null for an empty list', async () => {
  const { pickLastSprint } = await import('../src/lib/lastSprint.ts');
  assert.equal(pickLastSprint([]), null);
});

test('pickLastSprint returns the first cycle with daysLogged > 0', async () => {
  const { pickLastSprint } = await import('../src/lib/lastSprint.ts');
  const newestEmpty = makeCycle('c-3', 0);
  const newestLogged = makeCycle('c-2', 12);
  const olderLogged = makeCycle('c-1', 31);
  assert.deepEqual(pickLastSprint([newestEmpty, newestLogged, olderLogged]), newestLogged);
});

test('pickLastSprint returns null when all cycles have daysLogged === 0', async () => {
  const { pickLastSprint } = await import('../src/lib/lastSprint.ts');
  assert.equal(pickLastSprint([makeCycle('c-2', 0), makeCycle('c-1', 0)]), null);
});
