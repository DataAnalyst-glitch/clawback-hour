// ui-final-polish R5, design C5: writes the logo, icons and share image listed by brandPlan().
// Run by the owner: node scripts/make-brand.mjs  (Chromium comes with @playwright/test; no new dependency).
// SVG files are written without a browser. PNG files are screenshots of the SVG or HTML text.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { anyIconSvg, brandPlan, logoSvg, maskableIconSvg, shareImageHtml } from './brand-art.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * @param {{ source: string, width: number | null }} entry
 * @returns {string} page markup for a PNG entry
 */
function pageFor(entry) {
  const size = entry.width ?? 0;
  if (entry.source === 'share') return shareImageHtml();
  const svg = entry.source === 'maskable' ? maskableIconSvg(size) : anyIconSvg(size);
  return `<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`;
}

const plan = brandPlan();
const written = [];

for (const entry of plan.filter((e) => e.kind === 'svg')) {
  const target = join(root, entry.file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, logoSvg());
  written.push(entry.file);
}

const browser = await chromium.launch();
try {
  for (const entry of plan.filter((e) => e.kind === 'png')) {
    const width = entry.width ?? 0;
    const height = entry.height ?? 0;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.setContent(pageFor(entry));
    const target = join(root, entry.file);
    mkdirSync(dirname(target), { recursive: true });
    await page.screenshot({
      path: target,
      omitBackground: entry.source === 'any',
      clip: { x: 0, y: 0, width, height },
    });
    await page.close();
    written.push(entry.file);
  }
} finally {
  await browser.close();
}

process.stdout.write(`brand files written:\n${written.map((f) => `  ${f}`).join('\n')}\n`);
