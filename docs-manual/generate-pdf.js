/**
 * Automated DERBY User Manual Generator (`npm run docs:pdf`)
 * Captures fresh role-based screenshots via Playwright/Puppeteer into
 * docs-manual/manual.html and renders docs-manual/User-Manual.pdf.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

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

async function main() {
  await fs.mkdir(SHOTS_DIR, { recursive: true });

  let playwrightModule;
  try {
    playwrightModule = await import('playwright');
  } catch {
    throw new Error(
      'Playwright is required for npm run docs:pdf. Install with `npm i -D playwright` and run `npx playwright install chromium`.'
    );
  }

  const browser = await playwrightModule.chromium.launch();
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
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
