const { defineConfig } = require('@playwright/test');

const CLIENT_PORT = 5174;
const API_PORT = 5001;
const E2E_DB = 'mongodb://127.0.0.1:27017/applyflow_e2e';

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalTeardown: './e2e/globalTeardown.js',
  use: {
    baseURL: `http://127.0.0.1:${CLIENT_PORT}`,
    // Uses the Chrome that is already installed, so no browser download is needed.
    channel: 'chrome',
    headless: true,
    // Fixed timezone so follow-up buckets and the UTC .ics event are deterministic.
    timezoneId: 'UTC',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'node src/server.js',
      cwd: './server',
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        ...process.env,
        NODE_ENV: 'development',
        PORT: String(API_PORT),
        MONGODB_URI: E2E_DB,
        JWT_SECRET: 'applyflow-e2e-test-secret-0123456789',
        JWT_EXPIRES_IN: '1h',
        CLIENT_ORIGIN: `http://127.0.0.1:${CLIENT_PORT}`,
      },
    },
    {
      command: `npx vite --host 127.0.0.1 --port ${CLIENT_PORT} --strictPort`,
      cwd: './client',
      url: `http://127.0.0.1:${CLIENT_PORT}/login`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        ...process.env,
        VITE_PROXY_TARGET: `http://127.0.0.1:${API_PORT}`,
      },
    },
  ],
});
