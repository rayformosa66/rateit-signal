/**
 * Shared Prisma client factory — the single place the database URL is resolved.
 *
 * DATABASE_URL:
 *   - libsql://… or https://… → hosted libsql/Turso (DATABASE_AUTH_TOKEN optional)
 *   - file:./dev.db           → relative paths resolve from apps/api, matching the Prisma CLI
 *   - file:/abs/path.db       → used as-is
 *   - unset                   → file:<apps/api>/dev.db in development; startup error in production
 */
import path from 'path';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { PrismaClient } from './generated/prisma/client';
import { API_ROOT } from './env';

export function resolveDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const raw = env.DATABASE_URL?.trim();

  if (!raw) {
    if (env.NODE_ENV === 'production') {
      throw new Error('DATABASE_URL must be set when NODE_ENV=production.');
    }
    return `file:${path.join(API_ROOT, 'dev.db')}`;
  }

  if (raw.startsWith('file:')) {
    const filePath = raw.slice('file:'.length);
    return path.isAbsolute(filePath) ? raw : `file:${path.resolve(API_ROOT, filePath)}`;
  }

  return raw;
}

export function createPrismaClient(env: NodeJS.ProcessEnv = process.env): PrismaClient {
  const url = resolveDatabaseUrl(env);
  const authToken = env.DATABASE_AUTH_TOKEN?.trim() || undefined;
  const adapter = new PrismaLibSql({ url, authToken });
  return new PrismaClient({ adapter });
}
