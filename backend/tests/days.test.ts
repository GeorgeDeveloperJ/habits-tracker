import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addDays,
  dayKeyToDate,
  dayNumber,
  dayRange,
  localDayKey,
  REQUIRED_PILLARS,
  resolveTimeZone,
  SPRINT_DAYS,
  sprintToday,
  storedDayKey,
} from '../src/lib/days';
import { countStreaks } from '../src/lib/streaks';

const at = (iso: string) => new Date(iso);

describe('days helpers', () => {
  it('exports sprint constants', () => {
    assert.equal(SPRINT_DAYS, 31);
    assert.equal(REQUIRED_PILLARS, 3);
  });

  it('resolves valid timezones and falls back to UTC', () => {
    assert.equal(resolveTimeZone('America/New_York'), 'America/New_York');
    assert.equal(resolveTimeZone('Pacific/Kiritimati'), 'Pacific/Kiritimati');
    for (const bad of [undefined, '', 'Not/AZone', ['UTC', 'UTC']]) {
      assert.equal(resolveTimeZone(bad), 'UTC');
    }
  });

  it('computes localDayKey across midnight and timezones', () => {
    assert.equal(localDayKey('America/New_York', at('2026-01-02T04:59:00Z')), '2026-01-01');
    assert.equal(localDayKey('America/New_York', at('2026-01-02T05:00:00Z')), '2026-01-02');
    assert.equal(localDayKey('Asia/Tokyo', at('2026-01-01T15:00:00Z')), '2026-01-02');
  });

  it('handles storedDayKey, dayKeyToDate, addDays, and dayRange', () => {
    assert.equal(storedDayKey(at('2026-01-01T23:30:00Z')), '2026-01-01');
    assert.equal(dayKeyToDate('2026-01-05').toISOString(), '2026-01-05T00:00:00.000Z');
    assert.equal(addDays('2026-01-31', 1), '2026-02-01');
    assert.equal(addDays('2026-02-01', -1), '2026-01-31');
    assert.deepEqual(dayRange('2026-01-05'), {
      gte: at('2026-01-05T00:00:00.000Z'),
      lt: at('2026-01-06T00:00:00.000Z'),
    });
  });

  it('handles DST transitions and sprint start clamping', () => {
    // Clocks change in New York on 2026-03-08.
    assert.equal(dayNumber('2026-03-07', localDayKey('America/New_York', at('2026-03-09T04:30:00Z'))), 3);
    assert.equal(dayNumber('2026-03-07', '2026-03-06'), 0);
    // Review Focus 1: started 9 PM on Jan 1 in New York by the old version.
    assert.equal(sprintToday(at('2026-01-02T02:00:00Z'), 'America/New_York', at('2026-01-02T02:30:00Z')), '2026-01-02');
    assert.equal(sprintToday(at('2026-01-02T00:00:00Z'), 'America/New_York', at('2026-01-03T12:00:00Z')), '2026-01-03');
  });
});

describe('countStreaks', () => {
  const days = (...keys: string[]) => new Set(keys);

  it('counts untouched mornings, today activity, gaps, and multiple missed days', () => {
    // Untouched this morning: keep yesterday's streak.
    assert.deepEqual(countStreaks(days('2026-01-01', '2026-01-02'), '2026-01-01', '2026-01-03'), { current: 2, best: 2 });
    // Today counts.
    assert.deepEqual(countStreaks(days('2026-01-01', '2026-01-02', '2026-01-03'), '2026-01-01', '2026-01-03'), { current: 3, best: 3 });
    // A missing day breaks it.
    assert.deepEqual(countStreaks(days('2026-01-01', '2026-01-02', '2026-01-04'), '2026-01-01', '2026-01-04'), { current: 1, best: 2 });
    // Two missed days.
    assert.deepEqual(countStreaks(days('2026-01-01'), '2026-01-01', '2026-01-03'), { current: 0, best: 1 });
  });
});
