import { defineConfig, devices } from '@playwright/test';

// Chrome runs here as it does for a visitor, without special options for the graphics card.
// The tests with @gpu play the game in 3D, and need a real graphics card. The runners of GitHub do not have one.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: process.env['CI'] ? 2 : 4,
  retries: process.env['CI'] ? 1 : 0,
  timeout: 45_000,
  // On GitHub each failure is also written on the run, where it can be read without an account.
  reporter: process.env['CI'] ? [['list'], ['github']] : [['list']],
  grepInvert: process.env['CI'] ? /@gpu/ : undefined,
  use: {
    baseURL: process.env['SITE'] ?? 'http://127.0.0.1:4300',
    channel: process.env['CI'] ? undefined : 'chrome',
    launchOptions: { args: process.env['CI'] ? [] : ['--autoplay-policy=no-user-gesture-required'] },
  },
  projects: [
    { name: 'computador', use: { viewport: { width: 1440, height: 810 } } },
    { name: 'celular', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, channel: process.env['CI'] ? undefined : 'chrome' } },
  ],
  webServer: { command: 'node e2e/serve.ts', url: 'http://127.0.0.1:4300/', reuseExistingServer: true },
});
