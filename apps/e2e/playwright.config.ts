import { connect } from 'node:net';
import { defineConfig, devices } from '@playwright/test';

// 開発用 Storybook (6006) と衝突しないよう専用ポートを使用
const DEFAULT_PORT = 6106;
const isCI = !!process.env.CI;
// E2E_STATIC=1 serves the static Storybook build instead of the dev server (used in CI): the dev
// server compiles each story on its first visit, which made the first tests time out
const isStatic = !!process.env.E2E_STATIC;
// Reuse a server already listening on PORT only when E2E_REUSE=1. Never set reuseExistingServer
// to true unconditionally: tests would silently run against a Storybook started from another
// checkout (e.g. a second git worktree).
const reuse = !isCI && !!process.env.E2E_REUSE;

/** Whether something accepts connections on the port (IPv4 or IPv6 localhost). */
const isListening = (port: number) =>
  Promise.all(
    ['127.0.0.1', '::1'].map(
      (host) =>
        new Promise<boolean>((resolve) => {
          const socket = connect({ host, port });
          const done = (listening: boolean) => {
            socket.destroy();
            resolve(listening);
          };
          socket.once('connect', () => done(true));
          socket.once('error', () => done(false));
          socket.setTimeout(500, () => done(false));
        }),
    ),
  ).then((results) => results.some(Boolean));

/**
 * Port for the E2E Storybook. An explicit E2E_PORT is used as is (and fails if taken unless
 * E2E_REUSE=1). Otherwise the first free port from 6106 is picked, so parallel runs in several
 * worktrees don't collide. The result is written back to E2E_PORT because Playwright evaluates
 * this file again in every worker process, which inherits the environment: without it, workers
 * would see the server's port as taken and pick a different one.
 */
const resolvePort = async () => {
  if (process.env.E2E_PORT) return Number(process.env.E2E_PORT);
  if (reuse) return DEFAULT_PORT;
  let port = DEFAULT_PORT;
  while (await isListening(port)) port++;
  return port;
};

const PORT = await resolvePort();
process.env.E2E_PORT = String(PORT);

/**
 * Storybook に対して E2E テストを実行します。
 * 各ストーリーは /iframe.html?id=<story-id> で単体表示できます。
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    // Every test runs in the three engines: native <dialog>, popover and focus behave
    // differently between them (adr/0029). CI runs one job per project.
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: {
    command: isStatic
      ? `node serve-static.mjs ${PORT}`
      : `pnpm --filter @leve-ui/storybook exec storybook dev -p ${PORT} --ci --no-open`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: reuse,
    timeout: 120_000,
  },
});
