import { defineConfig } from '@playwright/test';

/**
 * End-to-end checks against the real API of the local stack. E2E_URL points at another address,
 * such as the container (http://admin.localhost). Never run them against real data.
 */
const baseURL = process.env.E2E_URL ?? 'http://localhost:5174';
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  use: { baseURL, locale: 'pt-PT', timezoneId: 'Europe/Lisbon', screenshot: 'only-on-failure' },
  webServer: process.env.E2E_URL
    ? undefined
    : { command: 'npm run dev', url: baseURL, reuseExistingServer: true },
});
