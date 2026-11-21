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

// ui-final-polish C7 (R7.1): fails on clipped text, ellipsis on a text element, or horizontal scroll.
// An element clips when its overflow is `hidden` or `clip` and its content is larger than its box (1 px of
// rounding is allowed). Scrollable regions (`auto`, `scroll`) stay reachable, so they are not counted.
// Form controls and 1 px visually hidden elements (the sr-only radio inputs) are skipped.
export async function expectNoClippedText(page: Page): Promise<void> {
  // Layout settles after fonts, text size and screen changes. Polled until it holds, never a single read (a slower
  // Linux CI run reads half-settled layout).
  const read = (): Promise<string[]> =>
    page.evaluate(() => {
      const out: string[] = [];
      const describe = (el: Element): string =>
        `${el.tagName.toLowerCase()}${el.id === '' ? '' : `#${el.id}`}.${el.className} "${el.textContent.trim().slice(0, 40)}"`;
      const roots = Array.from(document.querySelectorAll('main, .top-bar'));
      const seen = new Set<Element>();
      for (const root of roots) {
        for (const el of [root, ...Array.from(root.querySelectorAll('*'))]) {
          if (seen.has(el) || !(el instanceof HTMLElement)) continue;
          seen.add(el);
          if (['INPUT', 'TEXTAREA', 'SELECT', 'SVG', 'PATH'].includes(el.tagName.toUpperCase()))
            continue;
          if (el.getClientRects().length === 0 || el.clientWidth <= 1 || el.clientHeight <= 1)
            continue;
          const cs = getComputedStyle(el);
          const clips = ['hidden', 'clip'];
          if (clips.includes(cs.overflowX) && el.scrollWidth > el.clientWidth + 1) {
            out.push(`clipped width: ${describe(el)}`);
          }
          if (clips.includes(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) {
            out.push(`clipped height: ${describe(el)}`);
          }
          const ownText = Array.from(el.childNodes).some(
            (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '',
          );
          if (ownText && cs.textOverflow === 'ellipsis') out.push(`ellipsis: ${describe(el)}`);
        }
      }
      if (document.documentElement.scrollWidth > window.innerWidth) {
        out.push(
          `horizontal scroll: ${String(document.documentElement.scrollWidth)} > ${String(window.innerWidth)}`,
        );
      }
      return out;
    });
  await expect.poll(read, { message: 'no clipped text and no horizontal scroll' }).toEqual([]);
}

// Picks a country by clicking its visible card. The radio input inside is visually hidden (1 px, no opacity), so
// it is never the click target. `group` is the accessible name of the radiogroup ("Country" in English).
export async function chooseCountry(
  page: Page,
  country: RegExp | string,
  group = 'Country',
): Promise<void> {
  await page
    .getByRole('radiogroup', { name: group })
    .locator('label.picker-card')
    .filter({ hasText: country })
    .click();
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
