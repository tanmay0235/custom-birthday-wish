import type { NextFunction, Request, Response } from 'express';
import type { SessionProgressDocument } from '../models/SessionProgress';
import { getSessionStore } from '../services/sessionStore';
import { AppError } from '../utils/AppError';

function extractBearerToken(headerValue: string | undefined): string | null {
  if (!headerValue) {
    return null;
  }
  const parts = headerValue.trim().split(/\s+/);
  if (parts.length !== 2) {
    return null;
  }
  const scheme = parts[0];
  const token = parts[1];
  if (!scheme || !token || scheme.toLowerCase() !== 'bearer') {
    return null;
  }
  return token;
}

/**
 * Verifies the Bearer sessionToken issued after unlocking all 3 seals in Stage 2.
 * Attaches the hydrated SessionProgress document to req.session.
 */
export async function requireSession(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Missing or malformed Bearer session token');
    }

    const session = await getSessionStore().findByToken(token);
    if (!session) {
      throw new AppError(401, 'UNAUTHORIZED', 'Session token is invalid');
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      throw new AppError(401, 'UNAUTHORIZED', 'Session token has expired');
    }

    req.session = session;
    next();
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * Type-safe accessor for routes mounted behind requireSession.
 */
export function getAuthenticatedSession(req: Request): SessionProgressDocument {
  if (!req.session) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authenticated session is required');
  }
  return req.session;
}
