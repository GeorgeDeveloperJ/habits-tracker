import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { prisma } from '../src/config/db';
import { csvRow } from '../src/lib/csv';
import {
  apiRequest,
  getBaseUrl,
  getCategories,
  registerTestUser,
  startTestServer,
  stopTestServer,
} from './helpers';

const EXPORT_HEADER = 'sprint_start,day_number,date,pillar,goal,done,day_closed';

describe('csvRow', () => {
  it('quotes values, escapes quotes, preserves newlines, accents, numbers and booleans', () => {
    assert.equal(
      csvRow(['a,b', 'say "hi"', 'two\nlines', 'añil', 3, true]),
      '"a,b","say ""hi""","two\nlines","añil","3","true"'
    );
  });

  it('neutralizes formula-triggering prefixes with a leading single quote', () => {
    for (const risky of ['=1+1', '+1', '-1', '@x', '\tx', '\rx']) {
      assert.equal(csvRow([risky]), `"'${risky}"`);
    }
  });
});

describe('Account export and deletion', () => {
  let categories: Array<{ id: string; name: string; description: string }> = [];

  before(async () => {
    await prisma.authRateBucket.deleteMany();
    await startTestServer();
    categories = await getCategories();
  });

  after(async () => {
    await prisma.authRateBucket.deleteMany();
    await stopTestServer();
  });

  it('GET /api/account/export requires authentication', async () => {
    const res = await fetch(`${getBaseUrl()}/api/account/export`);
    assert.equal(res.status, 401);
  });

  it('GET /api/account/export returns BOM + header only when caller has no goals', async () => {
    const user = await registerTestUser('export_empty');

    const res = await fetch(`${getBaseUrl()}/api/account/export`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });

    assert.equal(res.status, 200);
    const contentType = res.headers.get('content-type') ?? '';
    assert.match(contentType, /^text\/csv;\s*charset=utf-8/i);

    const bytes = new Uint8Array(await res.arrayBuffer());
    assert.deepEqual(
      Array.from(bytes.slice(0, 3)),
      [0xef, 0xbb, 0xbf],
      'CSV must start with UTF-8 BOM'
    );
    const body = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes).slice(1).trimEnd();
    assert.equal(body, EXPORT_HEADER);
  });

  it('GET /api/account/export exports only caller goals ordered by date with escaped values', async () => {
    const alice = await registerTestUser('export_alice');
    const bob = await registerTestUser('export_bob');

    const startAlice = await apiRequest<{ data: { id: string } }>('/api/cycles', {
      method: 'POST',
      token: alice.token,
      headers: { 'X-Timezone': 'UTC' },
      body: {
        initialGoals: [
          { categoryId: categories[0].id, description: 'Read "Clean Code", chapter 1' },
          { categoryId: categories[1].id, description: '=SUM(A1:A2)' },
        ],
      },
    });
    assert.equal(startAlice.status, 201);

    const tomorrowGoal = await apiRequest<{ data: { id: string } }>('/api/actions', {
      method: 'POST',
      token: alice.token,
      headers: { 'X-Timezone': 'UTC' },
      body: {
        categoryId: categories[2].id,
        description: 'Añil & tea\nno sugar',
        targetDate: 'tomorrow',
      },
    });
    assert.equal(tomorrowGoal.status, 201);

    // Mark one of Alice's goals complete
    const aliceProgress = await apiRequest<{
      data: { todayLog: { plans: Array<{ id: string; description: string }> } };
    }>(`/api/cycle-progress/${startAlice.body.data.id}`, {
      token: alice.token,
      headers: { 'X-Timezone': 'UTC' },
    });
    const firstPlan = aliceProgress.body.data.todayLog.plans.find((p) =>
      p.description.includes('Clean Code')
    );
    assert.ok(firstPlan);
    const toggleRes = await apiRequest(`/api/actions/${firstPlan.id}`, {
      method: 'PATCH',
      token: alice.token,
      body: { isCompleted: true },
    });
    assert.equal(toggleRes.status, 200);

    // Bob creates a goal that must never appear in Alice's export
    const startBob = await apiRequest('/api/cycles', {
      method: 'POST',
      token: bob.token,
      headers: { 'X-Timezone': 'UTC' },
      body: {
        initialGoals: [{ categoryId: categories[0].id, description: 'BOB_SECRET_GOAL' }],
      },
    });
    assert.equal(startBob.status, 201);

    const res = await fetch(`${getBaseUrl()}/api/account/export`, {
      headers: { Authorization: `Bearer ${alice.token}` },
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /^text\/csv;\s*charset=utf-8/i);

    const bytes = new Uint8Array(await res.arrayBuffer());
    assert.deepEqual(
      Array.from(bytes.slice(0, 3)),
      [0xef, 0xbb, 0xbf],
      'CSV must start with UTF-8 BOM'
    );
    const rawText = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
    assert.equal(rawText.includes('BOB_SECRET_GOAL'), false);

    const withoutBom = rawText.slice(1).trimEnd();
    assert.ok(withoutBom.startsWith(`${EXPORT_HEADER}\n`), 'Header must match exactly');
    assert.ok(withoutBom.includes('"Read ""Clean Code"", chapter 1"'));
    assert.ok(withoutBom.includes('"\'=SUM(A1:A2)"'));
    assert.ok(withoutBom.includes('"Añil & tea\nno sugar"'));
    assert.ok(withoutBom.includes('"true"'));
    assert.ok(withoutBom.includes('"false"'));

    // Verify ordering: today's day_number "1" rows appear before tomorrow's day_number "2" row
    const idxDay1 = withoutBom.indexOf(',"1",');
    const idxDay2 = withoutBom.indexOf(',"2",');
    assert.ok(idxDay1 > -1 && idxDay2 > -1 && idxDay1 < idxDay2, 'Rows must be ordered by date');
  });

  it('DELETE /api/account validates password and rejects wrong password with 403', async () => {
    const user = await registerTestUser('delete_invalid');
    await apiRequest('/api/cycles', {
      method: 'POST',
      token: user.token,
      body: { initialGoals: [{ categoryId: categories[0].id, description: 'Keep me' }] },
    });

    const missing = await apiRequest<{ success: boolean; message: string }>('/api/account', {
      method: 'DELETE',
      token: user.token,
      body: {},
    });
    assert.equal(missing.status, 400);

    const wrong = await apiRequest<{ success: boolean; message: string }>('/api/account', {
      method: 'DELETE',
      token: user.token,
      body: { password: 'WrongPassword!' },
    });
    assert.equal(wrong.status, 403);
    assert.equal(wrong.body.message, 'Incorrect password.');

    // User and data remain intact
    const stillThere = await prisma.user.findUnique({ where: { id: user.id } });
    assert.ok(stillThere);
    const cycleCount = await prisma.cycle.count({ where: { userId: user.id } });
    assert.equal(cycleCount, 1);
  });

  it('DELETE /api/account removes all caller data in one transaction and keeps other users intact', async () => {
    const alice = await registerTestUser('delete_alice');
    const bob = await registerTestUser('delete_bob');

    await apiRequest('/api/cycles', {
      method: 'POST',
      token: alice.token,
      body: { initialGoals: [{ categoryId: categories[0].id, description: 'Alice goal' }] },
    });
    await apiRequest('/api/cycles', {
      method: 'POST',
      token: bob.token,
      body: { initialGoals: [{ categoryId: categories[0].id, description: 'Bob goal' }] },
    });

    await prisma.passwordResetToken.create({
      data: {
        userId: alice.id,
        tokenHash: `hash_${alice.id}`,
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    await prisma.emailVerificationChallenge.create({
      data: {
        id: `chal_${alice.id}`,
        email: alice.email,
        userId: alice.id,
        codeDigest: 'digest',
        attemptsLeft: 5,
        sentAt: new Date(),
        expiresAt: new Date(Date.now() + 60_000),
        retryUntil: new Date(Date.now() + 60_000),
      },
    });

    const del = await apiRequest<{ success: boolean }>('/api/account', {
      method: 'DELETE',
      token: alice.token,
      body: { password: alice.password },
    });
    assert.equal(del.status, 200);
    assert.equal(del.body.success, true);

    assert.equal(await prisma.user.findUnique({ where: { id: alice.id } }), null);
    assert.equal(await prisma.cycle.count({ where: { userId: alice.id } }), 0);
    assert.equal(await prisma.dailyLog.count({ where: { userId: alice.id } }), 0);
    assert.equal(await prisma.plannedAction.count({ where: { userId: alice.id } }), 0);
    assert.equal(await prisma.passwordResetToken.count({ where: { userId: alice.id } }), 0);
    assert.equal(
      await prisma.emailVerificationChallenge.count({ where: { email: alice.email } }),
      0
    );

    // Old token now returns 401
    const afterDelete = await apiRequest('/api/cycles', { token: alice.token });
    assert.equal(afterDelete.status, 401);

    // Bob's data is untouched
    assert.ok(await prisma.user.findUnique({ where: { id: bob.id } }));
    assert.equal(await prisma.cycle.count({ where: { userId: bob.id } }), 1);
    assert.equal(await prisma.plannedAction.count({ where: { userId: bob.id } }), 1);
  });

  it('DELETE /api/account rate limits the 11th attempt within 15 minutes with 429', async () => {
    const user = await registerTestUser('delete_ratelimit');

    for (let i = 1; i <= 10; i++) {
      const res = await apiRequest<{ message: string }>('/api/account', {
        method: 'DELETE',
        token: user.token,
        body: { password: 'WrongPassword!' },
      });
      assert.equal(res.status, 403, `Attempt ${i} should return 403`);
    }

    const eleventh = await apiRequest<{ message: string }>('/api/account', {
      method: 'DELETE',
      token: user.token,
      body: { password: 'WrongPassword!' },
    });
    assert.equal(eleventh.status, 429);
  });
});
