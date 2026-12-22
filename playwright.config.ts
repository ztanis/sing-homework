import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5174'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL, screenshot: 'on' },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5174 --strictPort',
    url: baseURL,
    env: {
      export_import_enabled: process.env.export_import_enabled ?? 'false',
      VITE_SUPABASE_URL: 'https://test.supabase.invalid',
      VITE_SUPABASE_ANON_KEY: 'test-key',
    },
  },
})
