import { defineConfig, devices } from '@playwright/test'

// Tests de bout en bout contre le VRAI backend (docker compose up -d a la racine).
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5183', trace: 'retain-on-failure', locale: 'fr-FR' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'npm run dev', url: 'http://localhost:5183', reuseExistingServer: true, timeout: 60_000 },
})
