/// <reference lib="dom" />
// Shared Playwright fixtures (foundation R2.6, R12.8, R13.10).
// `expectNoAxeViolations` scans the page against the five WCAG tags and fails on any violation.
// `watch` records CSP violations and every request origin while a test runs.
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] as const;

export async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();
  // Each node's target and failureSummary are printed, so a CI log shows which element failed and why.
  const summary = results.violations.map((v) => {
    const nodes = v.nodes
      .map(
        (n) =>
          `  target: ${n.target.join(' ')}\n  ${(n.failureSummary ?? '').replace(/\n/g, '\n  ')}`,
      )
      .join('\n');
    return `${v.id}: ${String(v.nodes.length)} node(s)\n${nodes}`;
  });
  expect(summary).toEqual([]);
}

export interface Watch {
  readonly cspViolations: string[];
  readonly origins: Set<string>;
}

export const test = base.extend<{ watch: Watch }>({
  watch: async ({ page }, use) => {
    const w: Watch = { cspViolations: [], origins: new Set() };
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (e) => {
        const bag = window as unknown as { __csp?: string[] };
        (bag.__csp ??= []).push(e.violatedDirective);
      });
    });
    page.on('request', (r) => {
      if (r.url().startsWith('http')) w.origins.add(new URL(r.url()).origin);
    });
    await use(w);
  },
});

export async function readCspViolations(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);
}

export { expect };
