import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { BodyTooLargeError, clientKey, createRateLimiter, readBody } from '../src/request-guards';

const request = (remoteAddress: string, headers: Record<string, string> = {}) =>
  ({ headers, socket: { remoteAddress } }) as never;

test('visitors behind the proxy are told apart by the configured header', () => {
  const a = clientKey(request('172.16.0.1', { 'fly-client-ip': '203.0.113.1' }), 'Fly-Client-IP');
  const b = clientKey(request('172.16.0.1', { 'fly-client-ip': '203.0.113.2' }), 'Fly-Client-IP');
  assert.equal(a, '203.0.113.1');
  assert.notEqual(a, b);
});

test('the header is ignored when not configured, and when it is not an IP', () => {
  assert.equal(clientKey(request('192.0.2.9', { 'fly-client-ip': '203.0.113.1' }), ''), '192.0.2.9');
  assert.equal(clientKey(request('192.0.2.9', { 'fly-client-ip': 'junk' }), 'fly-client-ip'), '192.0.2.9');
});

test('IPv6 is grouped by /64 and mapped IPv4 is unwrapped', () => {
  assert.equal(clientKey(request('2001:db8:1:2::1'), ''), clientKey(request('2001:db8:1:2:a:b:c:d'), ''));
  assert.notEqual(clientKey(request('2001:db8:1:2::1'), ''), clientKey(request('2001:db8:1:3::1'), ''));
  assert.equal(clientKey(request('::ffff:192.0.2.9'), ''), '192.0.2.9');
});

test('one visitor hitting the limit does not block another, and the window expires', () => {
  let t = 0;
  const check = createRateLimiter(2, 1000, () => t);
  assert.ok(check('a').allowed);
  assert.ok(check('a').allowed);
  assert.deepEqual(check('a'), { allowed: false, retryAfterSecs: 1 });
  assert.ok(check('b').allowed);
  t = 1000;
  assert.ok(check('a').allowed);
});

test('bodies are read up to the limit and refused beyond it', async () => {
  const body = (s: string) => Readable.from([Buffer.from(s)]) as never;
  assert.equal(await readBody(body('héllo'), 6), 'héllo');
  await assert.rejects(readBody(body('héllo!'), 6), BodyTooLargeError);
});
