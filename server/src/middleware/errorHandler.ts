import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError, type ErrorCode, type ErrorDetail } from '../utils/AppError';

interface ErrorEnvelope {
  ok: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: readonly ErrorDetail[];
  };
}

function isMalformedJsonError(err: unknown): err is SyntaxError & { status: number } {
  return err instanceof SyntaxError && 'status' in err && err.status === 400;
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
}

export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (err instanceof AppError) {
    const body: ErrorEnvelope = {
      ok: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    };
    res.status(err.statusCode).json(body);
    return;
  }

  if (err instanceof ZodError) {
    const details: ErrorDetail[] = err.issues.map((issue) => ({
      path: issue.path.join('.') || 'request',
      message: issue.message,
    }));
    const body: ErrorEnvelope = {
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details,
      },
    };
    res.status(400).json(body);
    return;
  }

  if (isMalformedJsonError(err)) {
    const body: ErrorEnvelope = {
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Malformed JSON request body',
      },
    };
    res.status(400).json(body);
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details: ErrorDetail[] = Object.values(err.errors).map((fieldError) => ({
      path: fieldError.path,
      message: fieldError.message,
    }));
    const body: ErrorEnvelope = {
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Database validation failed',
        details,
      },
    };
    res.status(400).json(body);
    return;
  }

  if (env.NODE_ENV !== 'test') {
    console.error('[Server Error]', err);
  }

  const body: ErrorEnvelope = {
    ok: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred',
    },
  };
  res.status(500).json(body);
};
