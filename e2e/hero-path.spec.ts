/// <reference lib="dom" />
// Hero path (hero-path task 5.2: R1.1 to R1.5, R1.7, R1.8, R2.1 to R2.4, R2.7, R2.9, R2.10).
// 360 px wide (see playwright.config.ts). Fictional data only: the numbers below are made up.
// Written, not run: the owner runs `npm run check:ci`.
// Owner decision (R2.7): the country picker is on the Gate and the Preview only, never on a ritual step screen.
// The picker is found as the group named "Country".
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, test } from './fixtures';

const REFERENCE = '123456789012';
const REPORT_FRAUD_URL = 'https://www.reportfraud.police.uk/contact-us';
const IC3_URL = 'https://www.ic3.gov/';

function catalog(name: 'en' | 'te'): Record<string, string> {
  // Playwright runs from the repository root.
  const path = join(process.cwd(), 'apps', 'web', 'locales', `${name}.json`);
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, string>;
}

async function expectIndiaHelpline(page: Page): Promise<void> {
  const bar = page.getByTestId('helpline');
  await expect(bar).toBeVisible();
  await expect(bar.locator('a[href="tel:1930"]')).toBeVisible();
}

function picker(page: Page) {
  return page.getByRole('group', { name: 'Country' });
}

async function pick(page: Page, country: RegExp): Promise<void> {
  await picker(page).getByRole('button', { name: country }).click();
}

test.describe('Hero path: Pause Gate, Check and country preview', () => {
  test('hero-path R1.1 R2.1 R1.8: the first screen shows the Gate, the picker and the 1930 helpline', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByText('Have you already sent money, an OTP or a code?')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'No, not yet' })).toBeVisible();
    for (const name of [/India/, /United Kingdom/, /United States/]) {
      await expect(picker(page).getByRole('button', { name })).toBeVisible();
    }
    await expect(picker(page).getByRole('button', { name: /India/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expectIndiaHelpline(page);
    await expect(page.getByRole('button', { name: 'I lost money' })).toHaveCount(0);
    await expectNoAxeViolations(page);
  });

  test('hero-path R1.2: Yes leads to the ritual start screen with the OTP notice', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await expect(page.getByText('We never ask for your OTP, PIN or password.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'I lost money' })).toBeVisible();
    await expectIndiaHelpline(page);
    await expectNoAxeViolations(page);
  });

  test('hero-path R1.3 R1.5: No, one tick, Check shows the stop message', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await expect(page.getByRole('checkbox')).toHaveCount(5);
    await expectIndiaHelpline(page);
    await page.getByLabel('You were asked to share a secret code or OTP.').check();
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(page.getByText('Stop. Call the official number yourself.')).toBeVisible();
    await expect(page.getByText('No known scam pattern found.')).toHaveCount(0);
    await expect(page.getByLabel('You were asked to share a secret code or OTP.')).toBeChecked();
    await expectNoAxeViolations(page);
  });

  test('hero-path R1.4 R1.5: No, no tick, Check shows the no-pattern message and never "safe"', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(page.getByText('No known scam pattern found.')).toBeVisible();
    await expect(page.getByText(/That does not mean it is genuine\./)).toBeVisible();
    await expect(page.getByText('Stop. Call the official number yourself.')).toHaveCount(0);
    await expect(page.getByText(/\bsafe\b/i)).toHaveCount(0);
    await expectIndiaHelpline(page);
    await expectNoAxeViolations(page);
  });

  test('hero-path R1.9: Back from the Check returns to the Gate', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
  });

  test('hero-path R2.4 R2.5 R2.10: the United Kingdom preview shows verified facts and the Report Fraud phone', async ({
    page,
  }) => {
    await page.goto('/');
    await pick(page, /United Kingdom/);
    await expect(page.getByText('Official sources, data-only preview').first()).toBeVisible();
    await expect(page.locator(`a[href="${REPORT_FRAUD_URL}"]`).first()).toBeVisible();
    const bar = page.getByTestId('helpline');
    await expect(bar).toBeVisible();
    await expect(bar.locator('a[href^="tel:"]')).toHaveAttribute('href', 'tel:03001232040');
    await expect(page.getByText('Call 1930')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /1930/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'I lost money' })).toHaveCount(0);
    await expect(page.getByTestId('ritual-progress')).toHaveCount(0);
    await expectNoAxeViolations(page);
  });

  test('hero-path R2.4 R2.10: the United States preview shows the IC3 link and the bank-card text, no helpline', async ({
    page,
  }) => {
    await page.goto('/');
    await pick(page, /United States/);
    await expect(page.locator(`a[href="${IC3_URL}"]`).first()).toBeVisible();
    await expect(page.getByText('Call your bank on the number printed on your card')).toBeVisible();
    await expect(page.getByTestId('helpline')).toHaveCount(0);
    await expect(page.getByText('Call 1930')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'I lost money' })).toHaveCount(0);
    await expectNoAxeViolations(page);
  });

  test('hero-path R2.9: with Telugu on the United Kingdom preview, the English-only label shows', async ({
    page,
  }) => {
    expect(catalog('en')['preview.englishOnly']).toBe('English only');
    const te = catalog('te');
    const label = te['preview.englishOnly'];
    expect(label).toBeDefined();
    await page.goto('/');
    await page.getByRole('button', { name: '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41' }).click();
    // The picker text is Telugu now, so it is read from the Telugu catalog.
    await page
      .getByRole('group', { name: te['picker.label'] ?? '' })
      .getByRole('button', { name: te['picker.country.GB'] ?? '' })
      .click();
    await expect(page.getByText(label ?? '').first()).toBeVisible();
    await expect(page.locator('[lang="en"]').first()).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('hero-path R2.7: switching language and back keeps what was typed in the ritual', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await page.getByRole('button', { name: 'Done, next step' }).click();
    await page.locator('#field-reference').fill(REFERENCE);
    await page.getByRole('button', { name: '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41' }).click();
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.locator('#field-reference')).toHaveValue(REFERENCE);
    await expect(page.getByTestId('ritual-progress')).toBeVisible();
    await expectIndiaHelpline(page);
  });

  test('hero-path R2.7: the picker is not shown on a ritual step screen', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await page.getByRole('button', { name: 'Done, next step' }).click();
    await expect(picker(page)).toHaveCount(0);
  });

  test('hero-path R2.6 R2.7: Back to India from a preview returns to India', async ({ page }) => {
    await page.goto('/');
    await pick(page, /United States/);
    await page.getByRole('button', { name: 'Back to India' }).click();
    await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    await expectIndiaHelpline(page);
  });

  test('hero-path R1.7: a reload with an opened case skips the Gate', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await expect(page.getByTestId('ritual-progress')).toHaveText('Step 1 of 7');
    await page.reload();
    await expect(page.getByTestId('ritual-progress')).toHaveText('Step 1 of 7');
    await expect(page.getByText('Have you already sent money, an OTP or a code?')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Yes, I have' })).toHaveCount(0);
    await expectIndiaHelpline(page);
  });

  test('hero-path R1.1 R1.8: with the network off, a reload shows the Gate and the 1930 helpline', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText('Have you already sent money, an OTP or a code?')).toBeVisible();
    await expectIndiaHelpline(page);
  });

  test('hero-path R6.4: no horizontal scroll on the Gate, the Check and a preview at 360 px', async ({
    page,
  }) => {
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    await page.goto('/');
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'No, not yet' }).click();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await pick(page, /United Kingdom/);
    expect(await overflow()).toBeLessThanOrEqual(0);
  });
});
