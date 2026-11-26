/// <reference lib="dom" />
// Judge board e2e (judge-board R1.1, R1.3 to R1.6, R2.1, R2.2, R3.2, R4.1, R5.1).
// 360 px wide (see playwright.config.ts). Fictional data only. Written, not run: the owner runs `npm run e2e`.
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, readCspViolations, test } from './fixtures';

const ORIGIN = 'http://localhost:4173';

const SECTIONS: readonly string[] = [
  'The Lab (try to break it)',
  'The Seal (change the case, see it fail)',
  'The Ledger (check the packs)',
  'The Drill (practise a failure)',
  'The Coven (our AI agents)',
];

const PRESETS: readonly string[] = [
  'An OTP in a message',
  'A card number with odd separators',
  'A line that asks for your OTP',
  'A very long paste',
  'Digits written in Telugu',
];

const HALLOWEEN =
  /halloween|spooky|ghost|witch|haunt|coven|pumpkin|candle|spirit|demon|ritual|lantern|seance|trick|treat|grave/i;

type Size = 'normal' | 'largest';

async function setSize(page: Page, size: Size): Promise<void> {
  if (size === 'largest') {
    await page
      .getByRole('group', { name: 'Text size' })
      .getByRole('button', { name: 'A++, Largest text size', exact: true })
      .click();
  }
  await expect(page.locator('html')).toHaveAttribute('data-text-size', size);
}

async function overflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

/** Opens every section so each shows its result. Needs no network. */
async function openAll(page: Page): Promise<void> {
  await page.getByRole('button', { name: PRESETS[0] ?? '', exact: true }).click();
  await expect(page.getByText('Masked', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Try to change the case', exact: true }).click();
  await expect(page.getByText('The changed copy fails the check.')).toBeVisible();
  await expect(page.getByText('The original still passes.')).toBeVisible();
  await page.getByRole('button', { name: 'Check the packs', exact: true }).click();
  await expect(
    page.getByRole('list', { name: 'Pack check results' }).getByRole('listitem'),
  ).toHaveCount(3);
}

test.describe('Judge board', () => {
  test('judge-board R1.1 R1.4 R1.6: /judge shows one h1, the five sections in order and a way back', async ({
    page,
  }) => {
    await page.goto('/judge');
    await expect(page.getByRole('heading', { level: 1, name: 'Clawback Hour' })).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'For judges' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'For judges' })).toBeFocused();
    const h2 = await page.locator('main h2').allTextContents();
    const sections = h2.map((t) => t.trim()).filter((t) => SECTIONS.includes(t));
    expect(sections).toEqual([...SECTIONS]);
    // seal-crack R7.2 (owner approved, no exception for /judge): the display controls are not on /judge.
    await expect(page.getByRole('group', { name: 'Text size' })).toHaveCount(0);
    await expect(page.getByRole('group', { name: 'Language' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'English' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Back to the app' }).click();
    await expect(page).toHaveURL(`${ORIGIN}/`);
    await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
  });

  test('judge-board R1.2 R1.3: the footer link on the hero path opens /judge', async ({ page }) => {
    await page.goto('/');
    const link = page.getByRole('link', { name: 'For judges', exact: true });
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href', '/judge');
    await link.click();
    await expect(page).toHaveURL(`${ORIGIN}/judge`);
    await expect(page.getByRole('heading', { level: 1, name: 'Clawback Hour' })).toHaveCount(1);
  });

  test('judge-board R1.3: the footer link text holds no Halloween word', async ({ page }) => {
    await page.goto('/');
    const text = await page.getByRole('link', { name: 'For judges', exact: true }).innerText();
    expect(text).not.toMatch(HALLOWEEN);
  });

  for (const preset of PRESETS) {
    test(`judge-board R2.1 R2.2: the preset "${preset}" shows Masked and a masked count`, async ({
      page,
    }) => {
      await page.goto('/judge');
      await page.getByRole('button', { name: preset, exact: true }).click();
      await expect(page.getByText('Masked', { exact: true }).first()).toBeVisible();
      await expect(page.getByText(/Masked count: [1-9]/).first()).toBeVisible();
      await expect(page.getByText('Not masked', { exact: true })).toHaveCount(0);
    });
  }

  test('judge-board R2.3: a preset is shown as text and adds no script or element from the paste', async ({
    page,
  }) => {
    await page.goto('/judge');
    const before = await page.locator('main script, main iframe').count();
    for (const preset of PRESETS) {
      await page.getByRole('button', { name: preset, exact: true }).click();
      await expect(page.getByText('Masked', { exact: true }).first()).toBeVisible();
    }
    expect(await page.locator('main script, main iframe').count()).toBe(before);
  });

  test('judge-board R3.2: changing the case fails the check and the original still passes', async ({
    page,
  }) => {
    await page.goto('/judge');
    await page.getByRole('button', { name: 'Try to change the case', exact: true }).click();
    await expect(page.getByText('The changed copy fails the check.')).toBeVisible();
    await expect(page.getByText('The original still passes.')).toBeVisible();
  });

  test('judge-board R4.1 R4.2: the Ledger lists three packs and each shows Valid', async ({
    page,
  }) => {
    await page.goto('/judge');
    await page.getByRole('button', { name: 'Check the packs', exact: true }).click();
    const rows = page.getByRole('list', { name: 'Pack check results' }).getByRole('listitem');
    await expect(rows).toHaveCount(3);
    for (let i = 0; i < 3; i += 1) await expect(rows.nth(i)).toContainText('Valid');
  });

  test('judge-board R5.1: the Drill links open the two failure drills', async ({ page }) => {
    await page.goto('/judge');
    await expect(page.getByRole('link', { name: 'The AI helper is down' })).toHaveAttribute(
      'href',
      '/?drill=ai-down',
    );
    await expect(page.getByRole('link', { name: 'The AI helper is slow' })).toHaveAttribute(
      'href',
      '/?drill=slow',
    );
  });

  test('judge-board R1.5: every request stays on the app origin and no CSP rule is broken', async ({
    page,
    watch,
  }) => {
    await page.goto('/judge');
    await openAll(page);
    await page.getByRole('link', { name: 'Back to the app' }).click();
    await expect(page).toHaveURL(`${ORIGIN}/`);
    expect([...watch.origins]).toEqual([ORIGIN]);
    expect(await readCspViolations(page)).toEqual([]);
  });

  for (const size of ['normal', 'largest'] as const) {
    test(`judge-board R1.6: no axe violation with every section opened at ${size} text`, async ({
      page,
    }) => {
      await page.goto('/');
      await setSize(page, size);
      await page.goto('/judge');
      await expect(page.locator('html')).toHaveAttribute('data-text-size', size);
      await openAll(page);
      await expectNoAxeViolations(page);
    });

    test(`judge-board R1.6: no horizontal scroll at 360 px at ${size} text`, async ({ page }) => {
      await page.goto('/');
      await setSize(page, size);
      await page.goto('/judge');
      await expect(page.locator('html')).toHaveAttribute('data-text-size', size);
      await openAll(page);
      await expect.poll(() => overflow(page)).toBeLessThanOrEqual(0);
    });
  }

  test('judge-board R1.5: offline, the Lab, the Seal and the Ledger still work and no request leaves', async ({
    page,
    context,
    watch,
  }) => {
    await page.goto('/judge');
    await expect(page.getByRole('heading', { name: 'For judges' })).toBeVisible();
    const seen = new Set(watch.origins);
    await context.setOffline(true);
    const requests: string[] = [];
    page.on('request', (r) => requests.push(r.url()));
    await openAll(page);
    expect(requests.filter((u) => u.startsWith('http'))).toEqual([]);
    expect([...watch.origins].sort()).toEqual([...seen].sort());
  });

  test('judge-board R1.4: the Telugu button keeps the board and the five section headings change', async ({
    page,
  }) => {
    // seal-crack R7.2 R7.3: Telugu is chosen on the start screen, and /judge shows it with no language button.
    await page.goto('/');
    await page.getByRole('button', { name: '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41' }).click();
    await page.goto('/judge');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    // The board is a lazy chunk (app.tsx), so the h2s arrive after the shell h1. Wait for them, do not read once.
    await expect
      .poll(async () => (await page.locator('main h2').allTextContents()).length)
      .toBeGreaterThanOrEqual(SECTIONS.length);
    const h2 = (await page.locator('main h2').allTextContents()).map((t) => t.trim());
    expect(h2.length).toBeGreaterThanOrEqual(SECTIONS.length);
    for (const english of SECTIONS) expect(h2).not.toContain(english);
    await expect.poll(() => overflow(page)).toBeLessThanOrEqual(0);
  });
});
