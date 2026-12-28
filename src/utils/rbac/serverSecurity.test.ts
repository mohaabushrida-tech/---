import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildContentSecurityPolicy,
  normalizeClientIp,
  sanitizeLogValue,
  SlidingWindowRateLimiter,
} from './serverSecurity';

test('SlidingWindowRateLimiter enforces per-key limits and resets after window expires', () => {
  const limiter = new SlidingWindowRateLimiter({
    windowMs: 60_000,
    maxRequests: 3,
    maxTrackedKeys: 100,
  });

  const t0 = 1_700_000_000_000;
  assert.equal(limiter.allow('ip:1.2.3.4', t0), true);
  assert.equal(limiter.allow('ip:1.2.3.4', t0 + 100), true);
  assert.equal(limiter.allow('ip:1.2.3.4', t0 + 200), true);
  assert.equal(limiter.allow('ip:1.2.3.4', t0 + 300), false);

  // Separate client key remains unaffected
  assert.equal(limiter.allow('ip:5.6.7.8', t0 + 300), true);

  // Allowed again once window rolls past oldest timestamp
  assert.equal(limiter.allow('ip:1.2.3.4', t0 + 60_001), true);
});

test('sanitizeLogValue strips newlines and terminal control sequences to prevent log forging', () => {
  const malicious = 'Auth failed\r\n{"event":"forged_admin"}\u001b[31mFAKE\u0007';
  const clean = sanitizeLogValue(malicious, 100);
  assert.equal(clean.includes('\n'), false);
  assert.equal(clean.includes('\r'), false);
  assert.equal(clean.includes('\u001b'), false);
  assert.match(clean, /^Auth failed \{"event":"forged_admin"\} \[31mFAKE$/);
});

test('normalizeClientIp strips IPv4-mapped IPv6 prefix and invalid whitespace', () => {
  assert.equal(normalizeClientIp('::ffff:198.51.100.42', null), '198.51.100.42');
  assert.equal(normalizeClientIp('', '203.0.113.10\r\n'), '203.0.113.10');
  assert.equal(normalizeClientIp(undefined, undefined), 'unknown');
});

test('buildContentSecurityPolicy restricts object-src, base-uri, and frame-ancestors cleanly', () => {
  const prodCsp = buildContentSecurityPolicy(false);
  assert.match(prodCsp, /default-src 'self'/);
  assert.match(prodCsp, /object-src 'none'/);
  assert.match(prodCsp, /base-uri 'self'/);
  assert.match(prodCsp, /frame-ancestors 'self'/);
  assert.equal(prodCsp.includes("'unsafe-eval'"), false);

  const devCsp = buildContentSecurityPolicy(true);
  assert.match(devCsp, /'unsafe-eval'/);
});
