import { defineConfig, devices } from '@playwright/test';
const executablePath = process.env.CHROMIUM_PATH || undefined;
export default defineConfig({
  testDir: 'test',
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions: { executablePath } } },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'iphone', use: devices['iPhone 14'] }
  ]
});
