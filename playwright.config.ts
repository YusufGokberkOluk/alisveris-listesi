import { defineConfig, devices } from '@playwright/test'

// Testler, Safari'nin motoru WebKit'te en küçük ve en büyük iPhone boyutlarında çalışır.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  timeout: 20_000,
  use: { baseURL: 'http://localhost:4173', locale: 'tr-TR' },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
  projects: [
    { name: 'iPhone SE', use: devices['iPhone SE'] },
    { name: 'iPhone 15 Pro Max', use: devices['iPhone 15 Pro Max'] },
  ],
})
