/**
 * Automated DERBY User Manual Generator (`npm run docs:pdf`)
 * Captures fresh role-based screenshots via playwright-core (system Edge/Chrome)
 * into docs-manual/manual.html and renders docs-manual/User-Manual.pdf.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE_URL = process.env.DERBY_BASE_URL ?? 'http://127.0.0.1:3000';
const OUT_DIR = path.resolve(process.cwd(), 'docs-manual');
const SHOTS_DIR = path.join(OUT_DIR, 'screenshots');

const ROUTES = [
  { name: '01-landing-simulations', path: '/', title: 'Public Workspace Preview & Simulations' },
  { name: '02-workspace-home', path: '/app', title: 'Role Context Strip & Workspace Hub' },
  { name: '03-playbooks', path: '/app/playbooks', title: 'Day-1 Survival Playbooks (Mode Polosan)' },
  { name: '04-vault', path: '/app/vault', title: 'Corporate Asset & Template Vault' },
  { name: '05-projects', path: '/app/projects', title: 'Relay Baton Project Lineage Registry' },
  { name: '06-adrs', path: '/app/adrs', title: 'Architecture Decision Records & Verified Q&A' },
  { name: '07-handovers', path: '/app/handovers', title: 'VERIFIED & LOCKED Exit-Handover Gate' },
  { name: '08-radar', path: '/app/radar', title: 'Knowledge Health & Bus-Factor Radar' },
];

async function isServerUp(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (await isServerUp(BASE_URL)) {
    return null;
  }

  const nextBin = path.resolve(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
  const child = spawn(process.execPath, [nextBin, 'dev', '-H', '127.0.0.1', '-p', '3000'], {
    stdio: 'ignore',
    env: process.env,
  });

  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    if (await isServerUp(BASE_URL)) {
      return child;
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  child.kill();
  throw new Error(`Timed out waiting for DERBY server at ${BASE_URL}`);
}

async function launchBrowser() {
  for (const channel of ['msedge', 'chrome']) {
    try {
      return await chromium.launch({ channel, headless: true });
    } catch {
      // try next installed browser channel
    }
  }
  return chromium.launch({ headless: true });
}

async function main() {
  await fs.mkdir(SHOTS_DIR, { recursive: true });
  const tempServer = await ensureServer();
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const sectionsHtml = [];

    for (const route of ROUTES) {
      await page.goto(`${BASE_URL}${route.path}`, { waitUntil: 'networkidle' });
      const shotFile = `${route.name}.png`;
      await page.screenshot({ path: path.join(SHOTS_DIR, shotFile), fullPage: true });
      sectionsHtml.push(
        `<section class="manual-page"><h2>${route.title}</h2><p>Route: <code>${route.path}</code></p><img src="./screenshots/${shotFile}" alt="${route.title}" /></section>`
      );
    }

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>DERBY User Manual — PT Global Service Indonesia</title>
  <style>
    body { font-family: system-ui, sans-serif; color: #0f172a; margin: 24px; }
    .manual-page { page-break-after: always; }
    img { max-width: 100%; border: 1px solid #cbd5e1; border-radius: 12px; }
  </style>
</head>
<body>
  <h1>DERBY User Manual (PT Global Service Indonesia)</h1>
  <p>Generated: ${new Date().toISOString()}</p>
  ${sectionsHtml.join('\n')}
</body>
</html>`;

    const htmlPath = path.join(OUT_DIR, 'manual.html');
    await fs.writeFile(htmlPath, html, 'utf8');
    await page.goto(`file://${htmlPath}`, { waitUntil: 'load' });
    await page.pdf({
      path: path.join(OUT_DIR, 'User-Manual.pdf'),
      format: 'A4',
      landscape: true,
      printBackground: true,
    });
    console.log('Generated docs-manual/manual.html and docs-manual/User-Manual.pdf');
  } finally {
    await browser.close();
    if (tempServer) {
      tempServer.kill();
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
