import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { api } from './helpers.js';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('Health and startup errors', () => {
  it('GET /api/health returns the API and database status', async () => {
    const response = await api().get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.database).toBe('connected');
  });

  it('returns JSON 404 for unknown API routes', async () => {
    const response = await api().get('/api/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  it('fails fast with a clear error when the MongoDB connection fails', () => {
    const result = spawnSync(process.execPath, ['src/server.js'], {
      cwd: serverRoot,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        JWT_SECRET: 'test-jwt-secret-applyflow-1234567890',
        MONGODB_URI: 'mongodb://127.0.0.1:1/applyflow?serverSelectionTimeoutMS=300',
      },
      encoding: 'utf8',
      timeout: 20000,
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Failed to start ApplyFlow server');
  });

  it('refuses to start when required environment variables are missing', () => {
    const env = { ...process.env };
    delete env.JWT_SECRET;
    delete env.MONGODB_URI;

    // ENV_FILE points to a missing file so the local server/.env is not loaded.
    env.ENV_FILE = 'missing-test-env-file.env';
    const result = spawnSync(process.execPath, ['src/server.js'], {
      cwd: serverRoot,
      env,
      encoding: 'utf8',
      timeout: 20000,
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Invalid environment configuration');
  });
});
