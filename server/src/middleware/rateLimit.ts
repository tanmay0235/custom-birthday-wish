import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AppError } from '../utils/AppError';

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
}

/**
 * Dependency-free in-memory sliding-window rate limiter keyed by client IP.
 * Protects Stage 2 answer verification against rapid brute-force guessing.
 */
export function createRateLimiter(options: RateLimiterOptions): RequestHandler {
  const { windowMs, maxRequests, message = 'Too many attempts. Please pause a moment and try again.' } = options;
  const timestampsByIp = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const cutoff = now - windowMs;
    const key = req.ip || req.socket.remoteAddress || 'unknown';

    const existing = timestampsByIp.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= maxRequests) {
      const oldestActive = active[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldestActive + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      next(new AppError(429, 'RATE_LIMITED', message));
      return;
    }

    active.push(now);
    timestampsByIp.set(key, active);

    // Opportunistic cleanup to keep memory bounded across long runtimes
    if (timestampsByIp.size > 500) {
      for (const [ip, hits] of timestampsByIp.entries()) {
        const recent = hits.filter((ts) => ts > cutoff);
        if (recent.length === 0) {
          timestampsByIp.delete(ip);
        } else {
          timestampsByIp.set(ip, recent);
        }
      }
    }

    next();
  };
}
