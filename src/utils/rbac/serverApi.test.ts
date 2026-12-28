import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { createApiApp } from '../../server/createApiApp.ts';
import { SlidingWindowRateLimiter } from './serverSecurity.ts';

async function withTestServer(
  options: Parameters<typeof createApiApp>[0],
  run: (baseUrl: string) => Promise<void>
) {
  const app = createApiApp(options);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('GET /api/health returns security headers and readiness flags without leaking secrets', async () => {
  await withTestServer(
    {
      isDev: false,
      firebaseApiKey: 'demo-key',
      firebaseProjectId: 'demo-project',
      appCheckSiteKey: 'demo-appcheck',
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
      assert.ok(res.headers.get('content-security-policy')?.includes("object-src 'none'"));

      const body = (await res.json()) as Record<string, unknown>;
      assert.equal(body.ok, true);
      assert.equal(body.firebaseConfigured, true);
      assert.equal(body.appCheckConfigured, true);
      assert.equal('firebaseApiKey' in body, false);
    }
  );
});

test('POST /api/logs/client-error validates payloads, sanitizes logs, and enforces rate limit', async () => {
  const logged: Array<Record<string, unknown>> = [];
  await withTestServer(
    {
      telemetryLimiter: new SlidingWindowRateLimiter({
        windowMs: 60_000,
        maxRequests: 2,
        maxTrackedKeys: 50,
      }),
      logClientError: (entry) => logged.push(entry),
    },
    async (baseUrl) => {
      const invalidRes = await fetch(`${baseUrl}/api/logs/client-error`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'invalid_src', message: '' }),
      });
      assert.equal(invalidRes.status, 400);

      const validRes = await fetch(`${baseUrl}/api/logs/client-error`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'react',
          operationType: 'render',
          path: '/dashboard',
          message: 'Test crash\ninjected line',
        }),
      });
      assert.equal(validRes.status, 202);
      assert.equal(logged.length, 1);
      assert.equal(logged[0]?.source, 'react');
      assert.equal(String(logged[0]?.message).includes('\n'), false);

      const limitedRes = await fetch(`${baseUrl}/api/logs/client-error`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'window', message: 'Quota test' }),
      });
      assert.equal(limitedRes.status, 429);
    }
  );
});

test('POST /api/notifications/membership-status-email enforces token, RBAC, and validation', async () => {
  await withTestServer(
    {
      verifyIdToken: async (token) => {
        if (token === 'student-token') return { uid: 'u-student', email: 's@fit.sebhau.edu.ly' };
        if (token === 'admin-token') return { uid: 'u-admin', email: 'admin@fit.sebhau.edu.ly' };
        return null;
      },
      verifyApprovalAuthority: async (caller) => caller.uid === 'u-admin',
      dispatchEmail: async () => ({
        delivered: true,
        deliveryStatus: 'sent',
        provider: 'smtp',
      }),
    },
    async (baseUrl) => {
      const unauthRes = await fetch(`${baseUrl}/api/notifications/membership-status-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(unauthRes.status, 401);

      const forbiddenRes = await fetch(`${baseUrl}/api/notifications/membership-status-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer student-token',
        },
        body: JSON.stringify({
          recipientEmail: 'member@fit.sebhau.edu.ly',
          recipientName: 'أحمد محمد',
          studentId: '20241001',
          status: 'active',
          cardNumber: 'ITSU-2026-0001',
        }),
      });
      assert.equal(forbiddenRes.status, 403);

      const badPayloadRes = await fetch(`${baseUrl}/api/notifications/membership-status-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer admin-token',
        },
        body: JSON.stringify({ status: 'active' }),
      });
      assert.equal(badPayloadRes.status, 400);

      const okRes = await fetch(`${baseUrl}/api/notifications/membership-status-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer admin-token',
        },
        body: JSON.stringify({
          recipientEmail: 'member@fit.sebhau.edu.ly',
          recipientName: 'أحمد محمد',
          studentId: '20241001',
          status: 'active',
          cardNumber: 'ITSU-2026-0001',
        }),
      });
      assert.equal(okRes.status, 200);
      const okBody = (await okRes.json()) as { ok: boolean; delivered: boolean };
      assert.equal(okBody.ok, true);
      assert.equal(okBody.delivered, true);

      const notFoundRes = await fetch(`${baseUrl}/api/non-existent`);
      assert.equal(notFoundRes.status, 404);
    }
  );
});
