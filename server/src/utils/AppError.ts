export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'COUNTDOWN_LOCKED'
  | 'UNAUTHORIZED'
  | 'INVALID_TRANSITION'
  | 'RATE_LIMITED'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

export interface ErrorDetail {
  path: string;
  message: string;
}

/**
 * Operational error with an explicit HTTP status code and machine-readable code.
 * Keeps error handling predictable across routes and centralized error middleware.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: readonly ErrorDetail[];

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: readonly ErrorDetail[],
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
