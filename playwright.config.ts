import { defineConfig, devices } from '@playwright/test';

const port = process.env.PORT ?? '4321';

export default defineConfig({
  testDir: 'tests',
  forbidOnly: !!process.env.CI,
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['iPhone 14'], browserName: 'chromium' } },
  ],
  webServer: { command: `npm run preview -- --ignore-lock --port ${port}`, url: `http://localhost:${port}`, reuseExistingServer: !process.env.CI },
});
