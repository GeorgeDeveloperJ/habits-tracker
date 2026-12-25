import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { prisma } from '../src/config/db';
import { addDays, dayKeyToDate, dayRange, localDayKey } from '../src/lib/days';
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

interface ActionData {
  id: string;
  categoryId: string;
  description: string;
  isCompleted: boolean;
}

interface RepeatResponse {
  success: boolean;
  message?: string;
  data?: {
    copied: number;
  };
}

describe('POST /api/days/repeat', () => {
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

  it('copies only missing pillars as incomplete and leaves existing tomorrow goals unchanged', async () => {
    const user = await registerTestUser('repeat_partial');
    const tz = 'UTC';
    const startRes = await apiRequest<{ success: boolean; data: CycleData }>('/api/cycles', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': tz },
    });
    assert.equal(startRes.status, 201);
    const cycleId = startRes.body.data.id;

    // Add all 8 goals for today
    for (let i = 0; i < categories.length; i += 1) {
      const cat = categories[i];
      const actionRes = await apiRequest<{ success: boolean; data: ActionData }>('/api/actions', {
        method: 'POST',
        token: user.token,
        headers: { 'X-Timezone': tz },
        body: {
          categoryId: cat.id,
          description: `Today goal ${i + 1}`,
          targetDate: 'today',
        },
      });
      assert.equal(actionRes.status, 201);

      // Mark first goal as completed
      if (i === 0) {
        const patchRes = await apiRequest<{ success: boolean; data: ActionData }>(
          `/api/actions/${actionRes.body.data.id}`,
          {
            method: 'PATCH',
            token: user.token,
            headers: { 'X-Timezone': tz },
            body: { isCompleted: true },
          }
        );
        assert.equal(patchRes.status, 200);
        assert.equal(patchRes.body.data.isCompleted, true);
      }
    }

    // Add 1 goal for tomorrow on category 0
    const existingTomorrowRes = await apiRequest<{ success: boolean; data: ActionData }>(
      '/api/actions',
      {
        method: 'POST',
        token: user.token,
        headers: { 'X-Timezone': tz },
        body: {
          categoryId: categories[0].id,
          description: 'Custom tomorrow goal',
          targetDate: 'tomorrow',
        },
      }
    );
    assert.equal(existingTomorrowRes.status, 201);

    const repeatRes = await apiRequest<RepeatResponse>('/api/days/repeat', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': tz },
    });
    assert.equal(repeatRes.status, 200);
    assert.equal(repeatRes.body.success, true);
    assert.equal(repeatRes.body.data?.copied, 7);

    const tomorrowKey = addDays(localDayKey(tz), 1);
    const tomorrowLogs = await prisma.dailyLog.findMany({
      where: {
        userId: user.id,
        cycleId,
        date: dayRange(tomorrowKey),
      },
      include: { plans: true },
    });
    assert.equal(tomorrowLogs.length, 1);
    assert.equal(tomorrowLogs[0].plans.length, 8);

    const cat0Plan = tomorrowLogs[0].plans.find((p) => p.categoryId === categories[0].id);
    assert.ok(cat0Plan);
    assert.equal(cat0Plan.description, 'Custom tomorrow goal');
    assert.equal(cat0Plan.isCompleted, false);

    for (let i = 1; i < categories.length; i += 1) {
      const plan = tomorrowLogs[0].plans.find((p) => p.categoryId === categories[i].id);
      assert.ok(plan);
      assert.equal(plan.description, `Today goal ${i + 1}`);
      assert.equal(plan.isCompleted, false);
    }

    // Repeating again adds nothing
    const repeatAgainRes = await apiRequest<RepeatResponse>('/api/days/repeat', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': tz },
    });
    assert.equal(repeatAgainRes.status, 200);
    assert.equal(repeatAgainRes.body.data?.copied, 0);
  });

  it('handles two concurrent requests atomically without duplicates', async () => {
    const user = await registerTestUser('repeat_concurrent');
    const tz = 'UTC';
    const startRes = await apiRequest<{ success: boolean; data: CycleData }>('/api/cycles', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': tz },
    });
    assert.equal(startRes.status, 201);
    const cycleId = startRes.body.data.id;

    for (let i = 0; i < categories.length; i += 1) {
      const actionRes = await apiRequest('/api/actions', {
        method: 'POST',
        token: user.token,
        headers: { 'X-Timezone': tz },
        body: {
          categoryId: categories[i].id,
          description: `Concurrent goal ${i + 1}`,
          targetDate: 'today',
        },
      });
      assert.equal(actionRes.status, 201);
    }

    const [resA, resB] = await Promise.all([
      apiRequest<RepeatResponse>('/api/days/repeat', {
        method: 'POST',
        token: user.token,
        headers: { 'X-Timezone': tz },
      }),
      apiRequest<RepeatResponse>('/api/days/repeat', {
        method: 'POST',
        token: user.token,
        headers: { 'X-Timezone': tz },
      }),
    ]);

    assert.equal(resA.status, 200);
    assert.equal(resB.status, 200);
    const totalCopied = (resA.body.data?.copied ?? 0) + (resB.body.data?.copied ?? 0);
    assert.equal(totalCopied, 8);

    const tomorrowKey = addDays(localDayKey(tz), 1);
    const tomorrowLogs = await prisma.dailyLog.findMany({
      where: {
        userId: user.id,
        cycleId,
        date: dayRange(tomorrowKey),
      },
      include: { plans: true },
    });
    assert.equal(tomorrowLogs.length, 1);
    assert.equal(tomorrowLogs[0].plans.length, 8);
  });

  it('returns 400 on day 31 with the exact message', async () => {
    const user = await registerTestUser('repeat_day31');
    const tz = 'UTC';
    const startRes = await apiRequest<{ success: boolean; data: CycleData }>('/api/cycles', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': tz },
    });
    assert.equal(startRes.status, 201);
    const cycleId = startRes.body.data.id;

    // Move cycle startDate back 30 days so today is day 31
    const todayKey = localDayKey(tz);
    const startKey = addDays(todayKey, -30);
    await prisma.cycle.update({
      where: { id: cycleId },
      data: {
        startDate: dayKeyToDate(startKey),
        endDate: dayKeyToDate(addDays(startKey, 31)),
      },
    });

    const repeatRes = await apiRequest<RepeatResponse>('/api/days/repeat', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': tz },
    });
    assert.equal(repeatRes.status, 400);
    assert.equal(repeatRes.body.success, false);
    assert.equal(
      repeatRes.body.message,
      'This sprint ends today, so there is nothing to plan for tomorrow.'
    );
  });

  it('returns 400 when user has no active sprint', async () => {
    const user = await registerTestUser('repeat_no_sprint');
    const repeatRes = await apiRequest<RepeatResponse>('/api/days/repeat', {
      method: 'POST',
      token: user.token,
    });
    assert.equal(repeatRes.status, 400);
    assert.equal(repeatRes.body.success, false);
    assert.equal(repeatRes.body.message, 'No active cycle found');
  });

  it('returns 401 when no token is provided', async () => {
    const repeatRes = await apiRequest<RepeatResponse>('/api/days/repeat', {
      method: 'POST',
    });
    assert.equal(repeatRes.status, 401);
  });

  it('never copies another user goals', async () => {
    const userA = await registerTestUser('repeat_user_a');
    const userB = await registerTestUser('repeat_user_b');
    const tz = 'UTC';

    await apiRequest('/api/cycles', {
      method: 'POST',
      token: userA.token,
      headers: { 'X-Timezone': tz },
    });
    await apiRequest('/api/actions', {
      method: 'POST',
      token: userA.token,
      headers: { 'X-Timezone': tz },
      body: {
        categoryId: categories[0].id,
        description: 'User A private goal',
        targetDate: 'today',
      },
    });

    const startB = await apiRequest<{ success: boolean; data: CycleData }>('/api/cycles', {
      method: 'POST',
      token: userB.token,
      headers: { 'X-Timezone': tz },
    });
    assert.equal(startB.status, 201);

    const repeatB = await apiRequest<RepeatResponse>('/api/days/repeat', {
      method: 'POST',
      token: userB.token,
      headers: { 'X-Timezone': tz },
    });
    assert.equal(repeatB.status, 200);
    assert.equal(repeatB.body.data?.copied, 0);

    const tomorrowKey = addDays(localDayKey(tz), 1);
    const bTomorrowLogs = await prisma.dailyLog.findMany({
      where: {
        userId: userB.id,
        cycleId: startB.body.data.id,
        date: dayRange(tomorrowKey),
      },
      include: { plans: true },
    });
    const bPlans = bTomorrowLogs.flatMap((l) => l.plans);
    assert.equal(bPlans.length, 0);
  });

  it('returns 400 when tomorrow log is already closed', async () => {
    const user = await registerTestUser('repeat_closed_tomorrow');
    const tz = 'UTC';
    const startRes = await apiRequest<{ success: boolean; data: CycleData }>('/api/cycles', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': tz },
    });
    assert.equal(startRes.status, 201);
    const cycleId = startRes.body.data.id;

    // Add a goal for today
    const actionRes = await apiRequest<{ success: boolean; data: ActionData }>('/api/actions', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': tz },
      body: {
        categoryId: categories[0].id,
        description: 'Today goal before closed tomorrow',
        targetDate: 'today',
      },
    });
    assert.equal(actionRes.status, 201);

    // Create tomorrow's log and force-close it
    const tomorrowDayRes = await apiRequest<{ success: boolean; data: { id: string } }>('/api/days', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': tz },
      body: {
        cycleId,
        targetDate: 'tomorrow',
      },
    });
    assert.equal(tomorrowDayRes.status, 201);

    const closeRes = await apiRequest<{ success: boolean }>(`/api/days/${tomorrowDayRes.body.data.id}`, {
      method: 'PATCH',
      token: user.token,
      headers: { 'X-Timezone': tz },
      body: { isClosed: true, forceClose: true },
    });
    assert.equal(closeRes.status, 200);

    const repeatRes = await apiRequest<RepeatResponse>('/api/days/repeat', {
      method: 'POST',
      token: user.token,
      headers: { 'X-Timezone': tz },
    });
    assert.equal(repeatRes.status, 400);
    assert.equal(repeatRes.body.success, false);
    assert.equal(repeatRes.body.message, 'Cannot add or modify actions on a closed day');

    const tomorrowLogs = await prisma.dailyLog.findMany({
      where: {
        id: tomorrowDayRes.body.data.id,
      },
      include: { plans: true },
    });
    assert.equal(tomorrowLogs[0].plans.length, 0);
  });
});
