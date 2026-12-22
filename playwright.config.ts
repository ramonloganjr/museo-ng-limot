import { defineConfig, devices } from '@playwright/test';

/** Runs against the built preview in dist/, served with its real security headers. Build first: npm run build:preview */
const PORT = Number(process.env['E2E_PORT'] ?? 4319);
export default defineConfig({
  testDir: 'tests/e2e',
  // Give each run its own port and folder to run parts of the suite side by side.
  outputDir: `test-results/${PORT}`,
  fullyParallel: true,
  workers: process.env['CI'] ? 2 : 9,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  timeout: 30_000,
  reporter: [['list', { printSteps: false }]],
  use: { baseURL: `http://127.0.0.1:${PORT}`, locale: 'fil-PH', timezoneId: 'Asia/Manila', 
    // Pictures, but no copy of the whole page after every step. On the long Tanong page those copies turned 1 second into 15.
    trace: { mode: 'retain-on-failure', screenshots: true, snapshots: false, sources: false },
    // Requests made by a service worker cannot be blocked or delayed by a test. offline.spec.ts turns it on.
    serviceWorkers: 'block' },
  webServer: { command: `npx tsx scripts/serve.ts dist ${PORT}`, url: `http://127.0.0.1:${PORT}/`, reuseExistingServer: false },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 5'], viewport: { width: 360, height: 740 } } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }, testIgnore: /(headers|cards|offline|dataset)\.spec/ },
    // On 2026-12-22 Playwright 1.63 once missed that a page had loaded in Firefox on GitHub, although the page itself had finished.
    // One more try there. A real fault fails twice, and a pass on the second try is listed as flaky.
    { name: 'firefox', use: { ...devices['Desktop Firefox'], navigationTimeout: 20_000 }, retries: process.env['CI'] ? 1 : 0, testMatch: /(smoke|life)\.spec/ },
    { name: 'webkit', use: { ...devices['iPhone 13'] }, testMatch: /(smoke|life)\.spec/ },
  ],
});
