/// <reference lib="dom" />
// Shared Playwright fixtures (foundation R2.6, R12.8, R13.10).
// `expectNoAxeViolations` scans the page against the five WCAG tags and fails on any violation.
// `watch` records CSP violations and every request origin while a test runs.
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] as const;

type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>;
type AxeNode = AxeResults['violations'][number]['nodes'][number];

/** The plain CSS selector of an axe node, or null when it is inside an iframe or a shadow root. */
function plainSelector(node: AxeNode): string | null {
  const parts = node.target;
  if (parts.length !== 1) return null;
  const only = parts[0];
  return typeof only === 'string' ? only : null;
}

/** Scrolls the element to the centre of the viewport at once, and waits until its position stops moving. */
async function centre(page: Page, selector: string): Promise<void> {
  const target = page.locator(selector).first();
  await target.evaluate((el) => {
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  });
  let last = Number.NaN;
  await expect
    .poll(async () => {
      const top = await target.evaluate((el) => Math.round(el.getBoundingClientRect().top));
      const stable = top === last;
      last = top;
      return stable;
    })
    .toBe(true);
}

/**
 * Re-checks one target-size node that axe reported as "partially obscured".
 *
 * Why: the helpline bar is fixed at the bottom of the screen (and the top bar is sticky at normal and large text).
 * When a test scrolls (for example Playwright scrolling a clicked button into view), a control can end up exactly
 * on the edge of a bar. CI on Linux saw a check box with "smallest space is 24px by 0.6px" for that reason. That
 * is the geometry of one scroll position, not the size of the control: a person scrolls to the control or Tab moves
 * to it, and scroll-padding (app.css) keeps a focused control clear of both bars. So the node is scrolled to the
 * centre of the viewport and axe runs again with the same tags, limited to that node. The violation is reported
 * only if the same rule still fails there. No rule is disabled and no node is excluded: a real size or spacing
 * problem still fails, because it fails in the centre too.
 *
 * Example: a 24 by 24 check box half under the bar fails the first pass and passes in the centre, so it is not
 * reported. A 10 by 10 check box fails in both places and is reported.
 */
async function stillFailsWhenCentred(page: Page, ruleId: string, node: AxeNode): Promise<boolean> {
  const selector = plainSelector(node);
  if (selector === null) return true;
  if ((await page.locator(selector).count()) !== 1) return true;
  await centre(page, selector);
  const again = await new AxeBuilder({ page })
    .include(selector)
    .withTags([...AXE_TAGS])
    .analyze();
  return again.violations.some((v) => v.id === ruleId && v.nodes.length > 0);
}

export async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();
  const scrollY = await page.evaluate(() => window.scrollY);
  const violations: { readonly id: string; readonly nodes: AxeNode[] }[] = [];
  for (const v of results.violations) {
    const nodes: AxeNode[] = [];
    for (const n of v.nodes) {
      const obscured =
        v.id === 'target-size' && (n.failureSummary ?? '').includes('partially obscured');
      if (!obscured || (await stillFailsWhenCentred(page, v.id, n))) nodes.push(n);
    }
    if (nodes.length > 0) violations.push({ id: v.id, nodes });
  }
  // Put the page back where the test left it, so the next step starts from the same scroll position.
  await page.evaluate((y) => {
    window.scrollTo({ top: y, behavior: 'instant' });
  }, scrollY);
  // Each node's target and failureSummary are printed, so a CI log shows which element failed and why.
  const summary = violations.map((v) => {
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
