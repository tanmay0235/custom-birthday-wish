import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const DEFAULT_UNLOCK_TIME_ISO = '2026-12-17T00:00:00+05:45';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, 'MONGODB_URI is required')
    .default('mongodb://127.0.0.1:27017/custom-birthday-wish'),
  CLIENT_ORIGIN: z
    .string()
    .trim()
    .url('CLIENT_ORIGIN must be a valid URL')
    .default('http://localhost:5173')
    .transform((value) => new URL(value).origin),
  UNLOCK_TIME_ISO: z
    .string()
    .trim()
    .default(DEFAULT_UNLOCK_TIME_ISO)
    .refine((value) => Number.isFinite(Date.parse(value)), {
      message: 'UNLOCK_TIME_ISO must be a valid ISO-8601 date string with timezone offset',
    }),
  SESSION_TTL_HOURS: z.coerce.number().positive().max(24 * 30).default(12),
  WEBHOOK_URL: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z
      .string()
      .trim()
      .url('WEBHOOK_URL must be a valid HTTP(S) URL')
      .refine(
        (value) => {
          try {
            const protocol = new URL(value).protocol;
            return protocol === 'http:' || protocol === 'https:';
          } catch {
            return false;
          }
        },
        { message: 'WEBHOOK_URL must use http:// or https://' },
      )
      .optional(),
  ),
});

export type EnvConfig = z.infer<typeof envSchema>;

function loadEnv(): EnvConfig {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${formatted}`);
  }
  return parsed.data;
}

export const env: EnvConfig = loadEnv();
