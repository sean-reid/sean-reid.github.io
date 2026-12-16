import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:4321' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['iPhone 14'], browserName: 'chromium' } },
  ],
  webServer: { command: 'npm run preview -- --ignore-lock', url: 'http://localhost:4321', reuseExistingServer: !process.env.CI },
});
