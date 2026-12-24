import { chromium, expect, webkit } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

import { checkoutPort } from './checkout-port.mjs';

const output = process.argv[2];
await mkdir(output, { recursive: true });
const port = checkoutPort(new URL('..', import.meta.url));
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', 'dist'], { stdio: 'ignore' });
const browsers = [];
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://127.0.0.1:${port}`)).ok) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  for (const engine of [chromium, webkit]) browsers.push(await engine.launch());
  const [desktop, phone] = browsers;
  // The phone picture comes from WebKit, the engine of every iPhone. It has drawn the relief map wrongly while Chromium was right.
  for (const [name, browser, width, height, path] of [['desktop',desktop,1440,1000,'/'],['mobile',phone,390,844,'/'],['research',desktop,1440,1000,'/research/'],['typology',desktop,1440,1000,'/research/'],['detail',desktop,1440,1400,'/?entry=busan-016']]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    // The reviewer sees the relief map, not the flat one that a browser without a graphics processor would choose.
    await page.addInitScript(() => localStorage.setItem('map-view', 'relief'));
    await page.goto(`http://127.0.0.1:${port}${path}`, { waitUntil: 'networkidle' });
    if (!path.startsWith('/research')) await expect(page.locator('.national-map-stage')).toHaveAttribute('data-map-mode', 'relief', { timeout: 20_000 });
    if (name === 'typology') await page.locator('#typology-axes').screenshot({ path: `${output}/${name}.png` });
    else await page.screenshot({ path: `${output}/${name}.png`, fullPage: false });
    await page.close();
  }
} finally { await Promise.all(browsers.map(browser => browser.close())); server.kill(); }
