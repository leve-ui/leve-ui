#!/usr/bin/env node
/**
 * Generic Playwright + CDP screencast recorder for leve-ui promo videos.
 *
 * Usage:
 *   node .agents/skills/create-promo-video/scripts/record.mjs \
 *     --story promo-showcase--default \
 *     --scenario /path/to/scenario.mjs \
 *     --out /path/to/work-dir \
 *     [--port 6198] \
 *     [--theme dark]
 *
 * Scenario module contract:
 *   export default async function runScenario({ page, sleep, waitForReady }) {
 *     // Perform real keyboard/pointer interactions on `page`.
 *   }
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(__dirname, '../../../..');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key.startsWith('--')) {
      const name = key.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[name] = 'true';
      } else {
        args[name] = next;
        i++;
      }
    }
  }
  return args;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url, timeoutMs = 120_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch (err) {
      if (err?.cause?.code === 'EPERM') throw err;
    }
    await sleep(400);
  }
  throw new Error(`Timed out waiting for Storybook at ${url}`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const storyId = args.story;
  const scenarioPath = args.scenario ? path.resolve(args.scenario) : null;
  const outDir = args.out ? path.resolve(args.out) : null;
  const port = Number(args.port || 6198);
  const theme = args.theme || 'dark';
  const readyGlobal = args.readyGlobal || '__promo';

  if (!storyId || !scenarioPath || !outDir) {
    console.error(
      'Usage: node record.mjs --story <story-id> --scenario <scenario.mjs> --out <work-dir> [--port 6198] [--theme dark] [--readyGlobal __promo]',
    );
    process.exit(1);
  }

  const require = createRequire(path.join(WORKSPACE, 'apps/e2e/package.json'));
  const { chromium } = require('@playwright/test');

  const scenarioMod = await import(pathToFileURL(scenarioPath).href);
  const runScenario = scenarioMod.default;
  if (typeof runScenario !== 'function') {
    throw new Error(`Scenario file ${scenarioPath} must export a default async function`);
  }

  const framesDir = path.join(outDir, 'frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });

  console.log(`Starting Storybook on port ${port}...`);
  const sb = spawn(
    'pnpm',
    [
      '--filter',
      '@leve-ui/storybook',
      'exec',
      'storybook',
      'dev',
      '-p',
      String(port),
      '--host',
      '127.0.0.1',
      '--ci',
      '--no-open',
    ],
    {
      cwd: WORKSPACE,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, STORYBOOK_DISABLE_TELEMETRY: '1' },
    },
  );

  sb.stdout.on('data', (d) => {
    const s = d.toString();
    if (s.includes('Storybook') || s.includes('Local:')) process.stdout.write(`[sb] ${s}`);
  });
  sb.stderr.on('data', (d) => {
    const s = d.toString();
    if (s.includes('ERR') || s.includes('Error')) process.stderr.write(`[sb-err] ${s}`);
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  const url = `${baseUrl}/iframe.html?id=${encodeURIComponent(storyId)}&viewMode=story&globals=theme:${encodeURIComponent(theme)}`;

  let browser;
  let cdp;
  let recording = false;

  try {
    await waitForServer(baseUrl);
    console.log(`Storybook ready. Opening ${url}`);

    browser = await chromium.launch({
      headless: true,
      args: ['--font-render-hinting=none', '--disable-lcd-text', '--force-color-profile=srgb'],
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1.5, // Exact 1920x1080 Full HD output
      colorScheme: theme === 'light' ? 'light' : 'dark',
    });

    const page = await context.newPage();
    page.on('pageerror', (err) => console.error('[pageerror]', err));

    await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
    await page.waitForFunction((key) => Boolean(window[key]), readyGlobal, { timeout: 30_000 });
    await sleep(600);

    cdp = await context.newCDPSession(page);
    const frames = [];
    let frameIndex = 0;

    cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
      try {
        await cdp.send('Page.screencastFrameAck', { sessionId });
      } catch {}
      if (!recording) return;
      const idx = frameIndex++;
      const filename = `frame_${String(idx).padStart(5, '0')}.png`;
      const filepath = path.join(framesDir, filename);
      fs.writeFileSync(filepath, Buffer.from(data, 'base64'));
      frames.push({
        file: filepath,
        ts: metadata.timestamp ?? Date.now() / 1000,
      });
    });

    recording = true;
    await cdp.send('Page.startScreencast', {
      format: 'png',
      everyNthFrame: 1,
      maxWidth: 1920,
      maxHeight: 1080,
    });

    const recordStartSec = Date.now() / 1000;
    await runScenario({ page, sleep });
    const recordEndSec = Date.now() / 1000;

    recording = false;
    await cdp.send('Page.stopScreencast');

    const manifestPath = path.join(outDir, 'frames.json');
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({ frames, recordStartSec, recordEndSec }, null, 2),
    );
    console.log(
      `Captured ${frames.length} raw frames over ${(recordEndSec - recordStartSec).toFixed(2)}s -> ${manifestPath}`,
    );
  } finally {
    if (recording) {
      recording = false;
      await cdp?.send('Page.stopScreencast').catch(() => {});
    }
    await browser?.close().catch(() => {});
    sb.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
