/// <reference lib="dom" />
// Web Shell end-to-end checks (foundation R12.7, R12.8, R13.2, R13.8, R13.10, R2.6).
import { expect, expectNoAxeViolations, readCspViolations, test } from './fixtures';

const REQUIRED_HEADERS = [
  'content-security-policy',
  'permissions-policy',
  'strict-transport-security',
  'x-content-type-options',
  'referrer-policy',
  'cross-origin-opener-policy',
  'cross-origin-resource-policy',
];

test.describe('Web Shell', () => {
  test('foundation R12.7: security headers are sent on /, /sw.js and the manifest', async ({
    request,
  }) => {
    for (const path of ['/', '/sw.js', '/manifest.webmanifest']) {
      const res = await request.get(path);
      expect(res.ok(), `${path} responds`).toBe(true);
      const headers = res.headers();
      for (const name of REQUIRED_HEADERS) expect(headers[name], `${name} on ${path}`).toBeTruthy();
      expect(headers['access-control-allow-origin']).toBeUndefined();
      expect(headers['content-security-policy']).toContain("require-trusted-types-for 'script'");
    }
  });

  test('foundation R12.8: no CSP violation on load, and innerHTML with a string throws', async ({
    page,
    watch,
  }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    const thrown = await page.evaluate(() => {
      try {
        document.body.innerHTML = 'x';
        return 'no error';
      } catch (e) {
        return e instanceof TypeError ? 'TypeError' : 'other error';
      }
    });
    expect(thrown).toBe('TypeError');
    // Reading after the failed write: the violation event for the blocked sink is expected here only.
    const violations = (await readCspViolations(page)).filter(
      (d) => d !== 'require-trusted-types-for',
    );
    expect(violations).toEqual([]);
    expect(watch.cspViolations).toEqual([]);
  });

  test('foundation R13.1: one h1, a main landmark and a lang attribute', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Clawback Hour');
    await expect(page.locator('html')).toHaveAttribute('lang', /.+/);
  });

  test('foundation R13.2: no horizontal scroll at 360 px', async ({ page }) => {
    await page.goto('/');
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      )
      .toBeLessThanOrEqual(0);
  });

  test('foundation R13.10: every request goes to the page origin', async ({ page, watch }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect([...watch.origins]).toEqual(['http://localhost:4173']);
  });

  test('foundation R2.6: axe finds no violation', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('foundation R13.8: after one visit, a reload with the network off still shows the h1', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // The worker does not claim this page (prompt-style updates), so reload once to be controlled.
    await page.reload();
    // Wait until the worker controls this page; going offline earlier would race it.
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('h1')).toHaveText('Clawback Hour');
  });
});
