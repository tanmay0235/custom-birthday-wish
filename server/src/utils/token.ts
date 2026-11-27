import crypto from 'crypto';

/**
 * Generates a cryptographically random 192-bit opaque session token (48 hex chars).
 * Stored directly on SessionProgress for this single-user app to keep auth simple
 * and dependency-free while remaining unguessable.
 */
export function generateSessionToken(): string {
  return crypto.randomBytes(24).toString('hex');
}
