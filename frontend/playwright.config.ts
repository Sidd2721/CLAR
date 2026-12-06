import { defineConfig, devices } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const FRONTEND_PORT = process.env.PLAYWRIGHT_PORT || '3001';
const BACKEND_PORT = process.env.PLAYWRIGHT_BACKEND_PORT || '8001';
const BASE_URL =
  process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${FRONTEND_PORT}`;
const BACKEND_URL =
  process.env.BACKEND_URL || `http://127.0.0.1:${BACKEND_PORT}`;
const E2E_JWT_SECRET =
  process.env.JWT_SECRET_KEY || 'test-secret-key-for-e2e-only';

function resolvePythonBin(): string {
  if (process.env.E2E_PYTHON) return process.env.E2E_PYTHON;
  const winVenv = path.resolve(__dirname, '..', '.venv', 'Scripts', 'python.exe');
  if (fs.existsSync(winVenv)) return `"${winVenv}"`;
  const unixVenv = path.resolve(__dirname, '..', '.venv', 'bin', 'python');
  if (fs.existsSync(unixVenv)) return `"${unixVenv}"`;
  return process.platform === 'win32' ? 'python' : 'python3';
}

const pythonBin = resolvePythonBin();
const nextCommand = `node -e "const fs=require('fs');const m='.next/routes-manifest.json';const ok=fs.existsSync('.next/BUILD_ID')&&fs.existsSync(m)&&fs.readFileSync(m,'utf8').includes(':${BACKEND_PORT}/api/');if(!ok)require('child_process').execSync('npm run build',{stdio:'inherit'})" && npm run start -- -p ${FRONTEND_PORT} -H 127.0.0.1`;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    ...(process.env.PW_WEBKIT === '1'
      ? [
          {
            name: 'webkit',
            use: { ...devices['Desktop Safari'] },
          },
        ]
      : []),
  ],
  webServer: [
    {
      command: `${pythonBin} e2e/test_backend_server.py`,
      url: `${BACKEND_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: {
        ...process.env,
        E2E_BACKEND_HOST: '127.0.0.1',
        E2E_BACKEND_PORT: BACKEND_PORT,
        JWT_SECRET_KEY: E2E_JWT_SECRET,
        APP_ENV: 'development',
      },
    },
    {
      command: nextCommand,
      url: BASE_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        ...process.env,
        BACKEND_URL,
        JWT_SECRET_KEY: E2E_JWT_SECRET,
        NEXT_PUBLIC_APP_ENV: 'development',
      },
    },
  ],
});
