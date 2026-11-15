// Playwright (foundation R2.5): one Chromium project, 360 x 640 touch viewport, scale factor 2.
// The Web Shell is built and served with `vite preview` on a fixed port.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  forbidOnly: process.env['CI'] !== undefined,
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium-mobile',
      use: {
        browserName: 'chromium',
        viewport: { width: 360, height: 640 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        // Use the installed Chrome when PW_CHROME_CHANNEL is set (local machines without the download).
        ...(process.env['PW_CHROME_CHANNEL'] === undefined
          ? {}
          : { channel: process.env['PW_CHROME_CHANNEL'] }),
      },
    },
  ],
  webServer: {
    command: 'npm run build -w @clawback/web && npm run preview -w @clawback/web',
    url: 'http://localhost:4173',
    reuseExistingServer: process.env['CI'] === undefined,
    timeout: 180_000,
  },
});
