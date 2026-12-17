/**
 * Guards for the public endpoints: who is calling, how often, and how much they send.
 */
import type http from 'http';
import { isIP } from 'net';

/**
 * Identify the visitor for rate limiting.
 *
 * Behind a hosting proxy the socket address is the proxy's, so every visitor would share
 * one allowance. CLIENT_IP_HEADER names the header the proxy sets with the real address
 * (Fly.io: fly-client-ip). Leave it unset when nothing in front of the API sets that
 * header, because visitors could then forge it.
 */
export function clientKey(
  req: Pick<http.IncomingMessage, 'headers' | 'socket'>,
  header: string | undefined = process.env.CLIENT_IP_HEADER,
): string {
  const name = header?.trim().toLowerCase();
  const value = name ? req.headers[name] : undefined;
  const forwarded = typeof value === 'string' ? value.trim() : '';
  return normaliseIp(isIP(forwarded) ? forwarded : req.socket.remoteAddress ?? 'unknown');
}

/** One IPv6 customer controls a whole /64, so count the network rather than the address. */
function normaliseIp(ip: string): string {
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return mapped[1];
  if (isIP(ip) !== 6) return ip;
  const [head, tail] = ip.split('%')[0].toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = tail === undefined
    ? left
    : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return `${groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(':')}::/64`;
}

export interface RateCheck { allowed: boolean; retryAfterSecs: number }

/** Fixed-window, in-memory limiter. Counts are per process and reset on restart. */
export function createRateLimiter(
  max: number,
  windowMs: number,
  now: () => number = Date.now,
): (key: string) => RateCheck {
  const entries = new Map<string, { count: number; resetAt: number }>();
  let nextSweep = now() + windowMs;

  return (key) => {
    const t = now();
    if (t >= nextSweep) {
      for (const [k, e] of entries) if (t >= e.resetAt) entries.delete(k);
      nextSweep = t + windowMs;
    }
    const entry = entries.get(key);
    if (!entry || t >= entry.resetAt) {
      entries.set(key, { count: 1, resetAt: t + windowMs });
      return { allowed: true, retryAfterSecs: 0 };
    }
    if (entry.count >= max) {
      return { allowed: false, retryAfterSecs: Math.ceil((entry.resetAt - t) / 1000) };
    }
    entry.count += 1;
    return { allowed: true, retryAfterSecs: 0 };
  };
}

export class BodyTooLargeError extends Error {}

/** Read a request body, rejecting as soon as it passes maxBytes. */
export function readBody(req: http.IncomingMessage, maxBytes: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let rejected = false;
    req.on('data', (chunk: Buffer) => {
      if (rejected) return;
      size += chunk.length;
      if (size > maxBytes) {
        rejected = true;
        chunks.length = 0;
        reject(new BodyTooLargeError('Request body too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => { if (!rejected) resolve(Buffer.concat(chunks).toString('utf8')); });
    req.on('error', reject);
  });
}
