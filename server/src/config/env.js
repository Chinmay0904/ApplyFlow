import dotenv from 'dotenv';
import { z } from 'zod';

// ENV_FILE lets tests/tools point to a different env file (default: ./.env).
dotenv.config({ path: process.env.ENV_FILE || '.env' });

/**
 * Environment schema. Every required setting is validated once at startup
 * so the server fails fast with a clear message instead of crashing later.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // An empty PORT or PORT=0 (some shells export it) falls back to the default port.
  PORT: z.preprocess(
    (value) => (value === '' || value === undefined || value === '0' || value === 0 ? undefined : value),
    z.coerce.number().int().min(1).max(65535).default(5000)
  ),
  MONGODB_URI: z
    .string()
    .min(1, 'MONGODB_URI is required')
    .refine(
      (value) => value.startsWith('mongodb://') || value.startsWith('mongodb+srv://'),
      'MONGODB_URI must start with mongodb:// or mongodb+srv://'
    ),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters long'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.preprocess((value) => (value === '' || value === undefined ? 587 : value), z.coerce.number().int().min(1).max(65535).default(587)),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  EMAIL_FROM: z.string().default(''),
  COOKIE_NAME: z.string().default('token'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('\n');
  console.error(`Invalid environment configuration:\n${details}`);
  console.error('Copy server/.env.example to server/.env and fill in the values.');
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
