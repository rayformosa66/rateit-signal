/**
 * Loads apps/api/.env into process.env (existing environment variables win).
 *
 * Import this FIRST in any entry point, before modules that read
 * process.env at import time (e.g. ./auth reads JWT_SECRET on load).
 */
import path from 'path';
import { config } from 'dotenv';

/** Absolute path to the apps/api package root (works from src/ and dist/). */
export const API_ROOT = path.resolve(__dirname, '..');

config({ path: path.join(API_ROOT, '.env') });
