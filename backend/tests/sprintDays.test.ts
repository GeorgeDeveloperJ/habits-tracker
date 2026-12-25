import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { prisma } from '../src/config/db';
import { addDays, dayKeyToDate, localDayKey } from '../src/lib/days';
import {
  apiRequest,
  getCategories,
  registerTestUser,
  startTestServer,
  stopTestServer,
} from './helpers';

interface CycleData {
  id: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

interface LogData {
  id: string;
  date: string;
  isClosed: boolean;
  cycleId: string;
  plans: Array<{ id: string; categoryId: string; description: string; isCompleted: boolean }>;
}

interface ProgressData {
  stats: {
    cycleId: string;
    currentDayNumber: number;
    currentStreak: number;
    bestStreak: number;
    requiredPillars: number;
    perfectDays: number;
    tomorrowPlannedCount: number;
    canCloseToday: boolean;
  };
  logs: LogData[];
  todayLog: LogData | null;
  tomorrowLog: LogData | null;
  yesterdayLog: LogData | null;
  dailySeries: Array<{
    dayNumber: number;
    date: string;
    logId: string;
    isClosed: boolean;
    isToday: boolean;
    isTomorrow: boolean;
    isPerfect: boolean;
  }>;
  pillarStats: Array<{
    categoryId: string;
    currentStreak: number;
  }>;
}

describe('sprintDays API', () => {
  let categories: Array<{ id: string; name: string; description: string }> = [];

  before(async () => {
    await startTestServer();
    await prisma.authRateBucket.deleteMany({});
    categories = await getCategories();
  });

  after(async () => {
    await prisma.authRateBucket.deleteMany({});
    await stopTestServer();
  });

  it('stores startDate and first log as midnight UTC of the caller timezone', async () => {
    for (const [label, tz] of [
      ['kiritimati', 'Pacific/Kiritimati'],
      ['gmtp12', 'Etc/GMT+12'],
    ] as const) {
      const user = await registerTestUser(`tz_${label}`);
      const expectedKey = localDayKey(tz);
      const startRes = await apiRequest<{ success: boolean; data: CycleData }>('/api/cycles', {
        method: 'POST',
        token: user.token,
        headers: { 'X-Timezone': tz },
      });
      assert.equal(startRes.status, 201);
      assert.equal(startRes.body.data.startDate, `${expectedKey}T00:00:00.000Z`);
      assert.equal(startRes.body.data.endDate, `${addDays(expectedKey, 31)}T00:00:00.000Z`);

      const progRes = await apiRequest<{ success: boolean; data: ProgressData }>(
        `/api/cycle-progress/${startRes.body.data.id}`,
        { token: user.token, headers: { 'X-Timezone': tz } }
      );
      assert.equal(progRes.status, 200);
      assert.equal(progRes.body.data.logs.length, 1);
      assert.equal(progRes.body.data.logs[0].date, `${expectedKey}T00:00:00.000Z`);
      assert.equal(progRes.body.data.todayLog?.id, progRes.body.data.logs[0].id);
      assert.equal(progRes.body.data.yesterdayLog, null);
    }
  });

  it('falls back to UTC when X-Timezone is invalid or missing', async () => {
    const user = await registerTestUser('tz_fallback');
    const utcKey = localDayKey('UTC');

    const startRes = await apiRequest<{ success: boolean; data: CycleData }>('/api/cycles', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': 'Not/AZone' },
    });
    assert.equal(startRes.status, 201);
    assert.equal(startRes.body.data.startDate, `${utcKey}T00:00:00.000Z`);

    const invalidProg = await apiRequest<{ success: boolean; data: ProgressData }>(
      '/api/cycle-progress/current',
      { token: user.token, headers: { 'X-Timezone': 'Not/AZone' } }
    );
    assert.equal(invalidProg.status, 200);
    assert.equal(invalidProg.body.data.stats.currentDayNumber, 1);
    assert.equal(invalidProg.body.data.todayLog?.date, `${utcKey}T00:00:00.000Z`);

    const missingProg = await apiRequest<{ success: boolean; data: ProgressData }>(
      '/api/cycle-progress/current',
      { token: user.token }
    );
    assert.equal(missingProg.status, 200);
    assert.equal(missingProg.body.data.stats.currentDayNumber, 1);
    assert.equal(missingProg.body.data.todayLog?.date, `${utcKey}T00:00:00.000Z`);
  });

  it('opens a sprint started in Pacific/Kiritimati from Etc/GMT+12 without going below day 1', async () => {
    const user = await registerTestUser('tz_later_to_earlier');
    const startRes = await apiRequest<{ success: boolean; data: CycleData }>('/api/cycles', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': 'Pacific/Kiritimati' },
    });
    assert.equal(startRes.status, 201);

    const laterProg = await apiRequest<{ success: boolean; data: ProgressData }>(
      '/api/cycle-progress/current',
      { token: user.token, headers: { 'X-Timezone': 'Pacific/Kiritimati' } }
    );
    assert.equal(laterProg.status, 200);
    assert.equal(laterProg.body.data.stats.currentDayNumber, 1);

    const earlierProg = await apiRequest<{ success: boolean; data: ProgressData }>(
      '/api/cycle-progress/current',
      { token: user.token, headers: { 'X-Timezone': 'Etc/GMT+12' } }
    );
    assert.equal(earlierProg.status, 200);
    assert.equal(earlierProg.body.data.stats.currentDayNumber, 1);
    assert.ok(earlierProg.body.data.todayLog);
  });

  it('requires 3 planned pillars for tomorrow before closing today', async () => {
    const user = await registerTestUser('close_3_rule');
    const startRes = await apiRequest<{ success: boolean; data: CycleData }>('/api/cycles', {
      method: 'POST',
      token: user.token,
    });
    assert.equal(startRes.status, 201);

    const progRes = await apiRequest<{ success: boolean; data: ProgressData }>(
      '/api/cycle-progress/current',
      { token: user.token }
    );
    assert.equal(progRes.body.data.stats.requiredPillars, 3);
    const todayLogId = progRes.body.data.todayLog!.id;

    for (let i = 0; i < 2; i++) {
      const act = await apiRequest('/api/actions', {
        method: 'POST',
        token: user.token,
        body: {
          categoryId: categories[i].id,
          description: `Tomorrow plan ${i + 1}`,
          targetDate: 'tomorrow',
        },
      });
      assert.equal(act.status, 201);
    }

    const blocked = await apiRequest<{
      success: boolean;
      message: string;
      data: { plannedPillarsCount: number; requiredPillars: number };
    }>(`/api/days/${todayLogId}`, {
      method: 'PATCH',
      token: user.token,
      body: { isClosed: true },
    });
    assert.equal(blocked.status, 400);
    assert.equal(
      blocked.body.message,
      'Plan at least 3 pillars for the next day before closing this one.'
    );
    assert.deepEqual(blocked.body.data, { plannedPillarsCount: 2, requiredPillars: 3 });

    const third = await apiRequest('/api/actions', {
      method: 'POST',
      token: user.token,
      body: {
        categoryId: categories[2].id,
        description: 'Tomorrow plan 3',
        targetDate: 'tomorrow',
      },
    });
    assert.equal(third.status, 201);

    const closed = await apiRequest<{ success: boolean; data: LogData }>(`/api/days/${todayLogId}`, {
      method: 'PATCH',
      token: user.token,
      body: { isClosed: true },
    });
    assert.equal(closed.status, 200);
    assert.equal(closed.body.data.isClosed, true);
  });

  it('requires 3 pillars on today to close yesterday, including when today is day 31', async () => {
    const user = await registerTestUser('close_yesterday_day31');
    const todayKey = localDayKey('UTC');
    const startKey = addDays(todayKey, -30); // today is day 31
    const yesterdayKey = addDays(todayKey, -1); // yesterday is day 30

    const cycle = await prisma.cycle.create({
      data: {
        userId: user.id,
        startDate: dayKeyToDate(startKey),
        endDate: dayKeyToDate(addDays(startKey, 31)),
        isActive: true,
      },
    });
    const yesterdayLog = await prisma.dailyLog.create({
      data: { userId: user.id, cycleId: cycle.id, date: dayKeyToDate(yesterdayKey), isClosed: false },
    });
    const todayLog = await prisma.dailyLog.create({
      data: { userId: user.id, cycleId: cycle.id, date: dayKeyToDate(todayKey), isClosed: false },
    });

    const progRes = await apiRequest<{ success: boolean; data: ProgressData }>(
      '/api/cycle-progress/current',
      { token: user.token }
    );
    assert.equal(progRes.status, 200);
    assert.equal(progRes.body.data.stats.currentDayNumber, 31);
    assert.equal(progRes.body.data.yesterdayLog?.id, yesterdayLog.id);

    for (let i = 0; i < 2; i++) {
      await prisma.plannedAction.create({
        data: {
          userId: user.id,
          logId: todayLog.id,
          categoryId: categories[i].id,
          description: `Day 31 goal ${i + 1}`,
        },
      });
    }

    const blocked = await apiRequest<{
      success: boolean;
      message: string;
      data: { plannedPillarsCount: number; requiredPillars: number };
    }>(`/api/days/${yesterdayLog.id}`, {
      method: 'PATCH',
      token: user.token,
      body: { isClosed: true },
    });
    assert.equal(blocked.status, 400);
    assert.deepEqual(blocked.body.data, { plannedPillarsCount: 2, requiredPillars: 3 });

    await prisma.plannedAction.create({
      data: {
        userId: user.id,
        logId: todayLog.id,
        categoryId: categories[2].id,
        description: 'Day 31 goal 3',
      },
    });

    const closedYesterday = await apiRequest<{ success: boolean; data: LogData }>(
      `/api/days/${yesterdayLog.id}`,
      {
        method: 'PATCH',
        token: user.token,
        body: { isClosed: true },
      }
    );
    assert.equal(closedYesterday.status, 200);
    assert.equal(closedYesterday.body.data.isClosed, true);

    // Day 31 itself can still close with zero plans for day 32.
    const closedDay31 = await apiRequest<{ success: boolean; data: LogData }>(
      `/api/days/${todayLog.id}`,
      {
        method: 'PATCH',
        token: user.token,
        body: { isClosed: true },
      }
    );
    assert.equal(closedDay31.status, 200);
    assert.equal(closedDay31.body.data.isClosed, true);
  });

  it('marks isPerfect and counts perfectDays only for closed days with 8 planned pillars', async () => {
    const user = await registerTestUser('perfect_days');
    const todayKey = localDayKey('UTC');
    const startKey = addDays(todayKey, -2); // day 3 today

    const cycle = await prisma.cycle.create({
      data: {
        userId: user.id,
        startDate: dayKeyToDate(startKey),
        endDate: dayKeyToDate(addDays(startKey, 31)),
        isActive: true,
      },
    });

    const day1 = await prisma.dailyLog.create({
      data: { userId: user.id, cycleId: cycle.id, date: dayKeyToDate(startKey), isClosed: true },
    });
    const day2 = await prisma.dailyLog.create({
      data: { userId: user.id, cycleId: cycle.id, date: dayKeyToDate(addDays(startKey, 1)), isClosed: true },
    });
    const day3 = await prisma.dailyLog.create({
      data: { userId: user.id, cycleId: cycle.id, date: dayKeyToDate(todayKey), isClosed: false },
    });

    // Day 1: 8 planned, closed -> perfect
    for (const cat of categories) {
      await prisma.plannedAction.create({
        data: { userId: user.id, logId: day1.id, categoryId: cat.id, description: 'Goal' },
      });
    }
    // Day 2: 7 planned, closed -> not perfect
    for (const cat of categories.slice(0, 7)) {
      await prisma.plannedAction.create({
        data: { userId: user.id, logId: day2.id, categoryId: cat.id, description: 'Goal' },
      });
    }
    // Day 3: 8 planned, open -> not perfect
    for (const cat of categories) {
      await prisma.plannedAction.create({
        data: { userId: user.id, logId: day3.id, categoryId: cat.id, description: 'Goal' },
      });
    }

    const progRes = await apiRequest<{ success: boolean; data: ProgressData }>(
      '/api/cycle-progress/current',
      { token: user.token }
    );
    assert.equal(progRes.status, 200);
    assert.equal(progRes.body.data.stats.perfectDays, 1);

    const byLog = new Map(progRes.body.data.dailySeries.map((d) => [d.logId, d.isPerfect]));
    assert.equal(byLog.get(day1.id), true);
    assert.equal(byLog.get(day2.id), false);
    assert.equal(byLog.get(day3.id), false);
  });

  it('breaks currentStreak across missing calendar days and ignores unfinished goal today for pillar streak', async () => {
    const user = await registerTestUser('streak_gap');
    const todayKey = localDayKey('UTC');
    const startKey = addDays(todayKey, -3); // day 4 today

    const cycle = await prisma.cycle.create({
      data: {
        userId: user.id,
        startDate: dayKeyToDate(startKey),
        endDate: dayKeyToDate(addDays(startKey, 31)),
        isActive: true,
      },
    });

    const day1 = await prisma.dailyLog.create({
      data: { userId: user.id, cycleId: cycle.id, date: dayKeyToDate(startKey), isClosed: true },
    });
    const day2 = await prisma.dailyLog.create({
      data: { userId: user.id, cycleId: cycle.id, date: dayKeyToDate(addDays(startKey, 1)), isClosed: true },
    });
    const day4 = await prisma.dailyLog.create({
      data: { userId: user.id, cycleId: cycle.id, date: dayKeyToDate(todayKey), isClosed: false },
    });

    await prisma.plannedAction.create({
      data: { userId: user.id, logId: day1.id, categoryId: categories[0].id, description: 'P1', isCompleted: true },
    });
    await prisma.plannedAction.create({
      data: { userId: user.id, logId: day2.id, categoryId: categories[0].id, description: 'P2', isCompleted: true },
    });
    await prisma.plannedAction.create({
      data: { userId: user.id, logId: day4.id, categoryId: categories[0].id, description: 'P4', isCompleted: true },
    });
    // Unfinished goal today on categories[1] should not wipe out its completed streak from day 2.
    await prisma.plannedAction.create({
      data: { userId: user.id, logId: day2.id, categoryId: categories[1].id, description: 'Q2', isCompleted: true },
    });
    await prisma.plannedAction.create({
      data: { userId: user.id, logId: day4.id, categoryId: categories[1].id, description: 'Q4', isCompleted: false },
    });

    const progRes = await apiRequest<{ success: boolean; data: ProgressData }>(
      '/api/cycle-progress/current',
      { token: user.token }
    );
    assert.equal(progRes.status, 200);
    assert.equal(progRes.body.data.stats.currentStreak, 1);
    assert.equal(progRes.body.data.stats.bestStreak, 2);

    const p1 = progRes.body.data.pillarStats.find((p) => p.categoryId === categories[0].id);
    const p2 = progRes.body.data.pillarStats.find((p) => p.categoryId === categories[1].id);
    assert.equal(p1?.currentStreak, 3);
    assert.equal(p2?.currentStreak, 1);
  });

  it('does not return a sprint that started 31 days ago as current, but still reports its final streak by ID', async () => {
    const user = await registerTestUser('expired_sprint');
    const todayKey = localDayKey('UTC');
    const startKey = addDays(todayKey, -31); // day 32 today -> ended yesterday (day 31)

    const cycle = await prisma.cycle.create({
      data: {
        userId: user.id,
        startDate: dayKeyToDate(startKey),
        endDate: dayKeyToDate(addDays(startKey, 31)),
        isActive: true,
      },
    });

    await prisma.dailyLog.create({
      data: { userId: user.id, cycleId: cycle.id, date: dayKeyToDate(addDays(startKey, 29)), isClosed: true },
    });
    await prisma.dailyLog.create({
      data: { userId: user.id, cycleId: cycle.id, date: dayKeyToDate(addDays(startKey, 30)), isClosed: true },
    });

    const currentRes = await apiRequest<{ success: boolean; data: CycleData | null }>(
      '/api/cycles',
      { token: user.token }
    );
    assert.equal(currentRes.status, 200);
    assert.equal(currentRes.body.data, null);

    const currentProgRes = await apiRequest('/api/cycle-progress/current', { token: user.token });
    assert.equal(currentProgRes.status, 400);

    const byIdRes = await apiRequest<{ success: boolean; data: ProgressData }>(
      `/api/cycle-progress/${cycle.id}`,
      { token: user.token }
    );
    assert.equal(byIdRes.status, 200);
    assert.equal(byIdRes.body.data.stats.currentDayNumber, 31);
    assert.equal(byIdRes.body.data.stats.currentStreak, 2);
    assert.equal(byIdRes.body.data.stats.bestStreak, 2);
  });
});
