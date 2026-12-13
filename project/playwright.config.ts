import { defineConfig, devices } from '@playwright/test';

// Whole journeys in a real browser, against a local copy of the real backend:
// `npx supabase start`, then `npm run test:e2e`. Never against the live site.
const { SUPABASE_URL = 'http://127.0.0.1:54321', SUPABASE_KEY = '' } = process.env;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    timezoneId: 'Asia/Kolkata',
    contextOptions: { reducedMotion: 'reduce' }, // Half-faded text fails contrast checks.
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'phone', use: devices['Pixel 7'] },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    env: { VITE_SUPABASE_URL: SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY: SUPABASE_KEY },
  },
});
