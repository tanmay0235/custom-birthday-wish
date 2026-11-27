import { env } from './env';
import { AppError } from '../utils/AppError';

export interface CountdownSnapshot {
  serverNowMs: number;
  targetTimeIso: string;
  targetMs: number;
  remainingMs: number;
  unlocked: boolean;
}

const TARGET_MS = Date.parse(env.UNLOCK_TIME_ISO);

/**
 * Computes the authoritative server-side countdown snapshot.
 * All time-gate checks derive from this single source of truth.
 */
export function getCountdownSnapshot(nowMs: number = Date.now()): CountdownSnapshot {
  const remainingMs = Math.max(0, TARGET_MS - nowMs);
  return {
    serverNowMs: nowMs,
    targetTimeIso: env.UNLOCK_TIME_ISO,
    targetMs: TARGET_MS,
    remainingMs,
    unlocked: remainingMs === 0,
  };
}

/**
 * Throws a 403 COUNTDOWN_LOCKED operational error if the unlock moment
 * (default: Dec 17, 2026 00:00:00 NST) has not yet been reached.
 */
export function assertUnlocked(nowMs: number = Date.now()): CountdownSnapshot {
  const snapshot = getCountdownSnapshot(nowMs);
  if (!snapshot.unlocked) {
    throw new AppError(
      403,
      'COUNTDOWN_LOCKED',
      'The gates remain sealed until midnight on December 17 (Nepal Standard Time).',
    );
  }
  return snapshot;
}
