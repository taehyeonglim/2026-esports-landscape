import { chromium, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

import { checkoutPort } from './checkout-port.mjs';

const output = process.argv[2];
await mkdir(output, { recursive: true });
const port = checkoutPort(new URL('..', import.meta.url));
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', 'dist'], { stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://127.0.0.1:${port}`)).ok) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  browser = await chromium.launch();
  for (const [name, width, height, path] of [['desktop',1440,1000,'/'],['mobile',390,844,'/'],['research',1440,1000,'/research/'],['typology',1440,1000,'/research/'],['detail',1440,1400,'/?entry=busan-016']]) {
    const page = await browser.newPage({ viewport: { width, height } });
    // The reviewer sees the relief map, not the flat one that a browser without a graphics processor would choose.
    await page.addInitScript(() => localStorage.setItem('map-view', 'relief'));
    await page.goto(`http://127.0.0.1:${port}${path}`, { waitUntil: 'networkidle' });
    if (!path.startsWith('/research')) await expect(page.locator('.national-map-stage')).toHaveAttribute('data-map-mode', 'relief', { timeout: 20_000 });
    if (name === 'typology') await page.locator('#typology-axes').screenshot({ path: `${output}/${name}.png` });
    else await page.screenshot({ path: `${output}/${name}.png`, fullPage: false });
    await page.close();
  }
} finally { await browser?.close(); server.kill(); }
