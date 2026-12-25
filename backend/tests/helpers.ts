import assert from 'node:assert/strict';
import http from 'node:http';
import type { Express } from 'express';

process.env.NODE_ENV = 'test';

import 'dotenv/config';
import { prisma } from '../src/config/db';

let app: Express;
let server: http.Server | undefined;
let baseUrl = '';

export const TEST_EMAIL_PREFIX = 'e2e_';
export const createdUserIds: string[] = [];

export interface JsonResponse<T = Record<string, unknown>> {
  status: number;
  body: T;
}

export async function apiRequest<T = Record<string, unknown>>(
  path: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
): Promise<JsonResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  const parsed = text ? (JSON.parse(text) as T) : ({} as T);
  return { status: res.status, body: parsed };
}

export function getBaseUrl(): string {
  return baseUrl;
}

export type Session = { token: string; id: string; email: string };
export type Verification = { challengeId: string; email: string; deliveryFailed: boolean };
export const verificationMailbox = new Map<string, { code: string; language: string }>();
let failVerificationDelivery = false;

export function setFailVerificationDelivery(fail: boolean): void {
  failVerificationDelivery = fail;
}

export const testMailbox = new Map<string, { resetToken: string; expiresAt: string }>();

export async function requestResetFromMailbox(
  path: '/api/auth/forgot-password',
  options: { method: 'POST'; body: { email: string } }
) {
  const email = options.body.email.trim().toLowerCase();
  testMailbox.delete(email);
  const response = await apiRequest<{ success: boolean; message: string; data: null }>(path, options);
  assert.equal(response.status, 200);
  assert.equal(response.body.data, null, 'The public API must never return recovery credentials');
  const delivery = testMailbox.get(email);
  assert.ok(delivery, 'The reset link must be delivered to the account mailbox');
  return { ...response, delivery };
}

export function uniqueEmail(label: string): string {
  return `${TEST_EMAIL_PREFIX}${label}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}@example.com`;
}

export function startSignup(email: string, password: string, language = 'en') {
  return apiRequest<{ success: boolean; code: string; data: Verification }>('/api/auth/register', {
    method: 'POST',
    body: { email, password, language },
  });
}

export function verifyEmail(challengeId: string, code: string) {
  return apiRequest<{ success: boolean; data: Session }>('/api/auth/verify-email', {
    method: 'POST',
    body: { challengeId, code },
  });
}

export async function registerTestUser(label: string, password = 'Password123!', email = uniqueEmail(label)) {
  const started = await startSignup(email, password);
  assert.equal(started.status, 202, `Expected 202 starting registration for ${label}, got ${started.status}`);
  const mail = verificationMailbox.get(email.trim().toLowerCase());
  assert.ok(mail, 'The verification code must be sent to the inbox');
  const verified = await verifyEmail(started.body.data.challengeId, mail.code);
  assert.equal(verified.status, 201, `Expected 201 completing registration for ${label}, got ${verified.status}`);
  createdUserIds.push(verified.body.data.id);
  return { password, ...verified.body.data };
}

export async function cleanupTestUsers() {
  await prisma.emailVerificationChallenge.deleteMany({ where: { email: { startsWith: TEST_EMAIL_PREFIX } } });
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { id: { in: createdUserIds } },
        { email: { startsWith: TEST_EMAIL_PREFIX } },
      ],
    },
    select: { id: true },
  });
  const ids = users.map((u) => u.id);
  if (ids.length === 0) return;

  await prisma.passwordResetToken.deleteMany({ where: { userId: { in: ids } } });
  await prisma.plannedAction.deleteMany({ where: { userId: { in: ids } } });
  await prisma.dailyLog.deleteMany({ where: { userId: { in: ids } } });
  await prisma.cycle.deleteMany({ where: { userId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}

export async function getCategories(): Promise<Array<{ id: string; name: string; description: string }>> {
  const existingCats = await prisma.habitCategory.findMany({ orderBy: { createdAt: 'asc' } });
  assert.equal(existingCats.length, 8, 'Database must be seeded with 8 core habit categories');
  return existingCats.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description ?? '',
  }));
}

export async function startTestServer(): Promise<{ app: Express; server: http.Server; baseUrl: string }> {
  const mod = await import('../src/index');
  app = mod.app;
  app.locals.passwordResetDelivery = async (email: string, resetToken: string, expiresAt: Date) => {
    testMailbox.set(email, { resetToken, expiresAt: expiresAt.toISOString() });
  };

  app.locals.emailVerificationDelivery = async (email: string, code: string, _expiresAt: Date, language: string) => {
    if (failVerificationDelivery) throw Object.assign(new Error('SMTP unavailable'), { code: 'ETIMEDOUT' });
    verificationMailbox.set(email, { code, language });
  };

  await cleanupTestUsers();

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server?.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });

  return { app, server: server!, baseUrl };
}

export async function stopTestServer(): Promise<void> {
  await cleanupTestUsers();
  await prisma.$disconnect();
  if (server) {
    const runningServer = server;
    server = undefined;
    await new Promise<void>((resolve, reject) => {
      runningServer.close((err) => (err ? reject(err) : resolve()));
    });
  }
}
