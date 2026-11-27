import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodType, ZodTypeDef } from 'zod';
import { AppError } from '../utils/AppError';

/**
 * Validates and strips/coerces req.body against a Zod schema before the route runs.
 */
export function validateBody<TOutput, TInput = unknown>(
  schema: ZodType<TOutput, ZodTypeDef, TInput>,
): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      next(new AppError(400, 'VALIDATION_ERROR', 'Invalid request payload', details));
      return;
    }

    req.body = parsed.data;
    next();
  };
}
