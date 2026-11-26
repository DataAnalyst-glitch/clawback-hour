/// <reference lib="dom" />
// Hero path (hero-path task 5.2: R1.1 to R1.5, R1.7, R1.8, R2.1 to R2.4, R2.7, R2.9, R2.10).
// 360 px wide (see playwright.config.ts). Fictional data only: the numbers below are made up.
// Written, not run: the owner runs `npm run check:ci`.
// Owner decision (R2.7): the country picker is on the Gate and the Preview only, never on a ritual step screen.
// The picker is found as the group named "Country".
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { chooseCountry, expect, expectNoAxeViolations, test } from './fixtures';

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
  return page.getByRole('radiogroup', { name: 'Country' });
}

async function pick(page: Page, country: RegExp): Promise<void> {
  await chooseCountry(page, country);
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
      await expect(picker(page).getByRole('radio', { name })).toBeAttached();
    }
    await expect(picker(page).getByRole('radio', { name: /India/ })).toBeChecked();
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
    await chooseCountry(page, te['picker.country.GB'] ?? '', te['picker.label'] ?? '');
    await expect(page.getByText(label ?? '').first()).toBeVisible();
    await expect(page.locator('[lang="en"]').first()).toBeVisible();
    await expectNoAxeViolations(page);
  });

  // Flagged change (seal-crack R7.1 R7.3, owner approved): the language is switched on the start screen only, so
  // it is switched there and back, then the ritual keeps what was typed and the language buttons are gone.
  test('hero-path R2.7: switching language and back on the start screen keeps the ritual typing, and no language button shows on a step', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41' }).click();
    await page.getByRole('button', { name: 'English' }).click();
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await page.getByRole('button', { name: 'Done, next step' }).click();
    await page.locator('#field-reference').fill(REFERENCE);
    await expect(page.getByRole('button', { name: 'English', exact: true })).toHaveCount(0);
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
    await expect(page.getByTestId('ritual-progress')).toHaveText('Step 1 of 6');
    await page.reload();
    // ui-calm-polish R9.4: the Resume_Choice shows first; the Gate stays skipped.
    await expect(page.getByRole('button', { name: 'Continue where you left off' })).toBeVisible();
    await expect(page.getByText('Have you already sent money, an OTP or a code?')).toHaveCount(0);
    await page.getByRole('button', { name: 'Continue where you left off' }).click();
    await expect(page.getByTestId('ritual-progress')).toHaveText('Step 1 of 6');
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
    await expect.poll(overflow).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await expect.poll(overflow).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await pick(page, /United Kingdom/);
    await expect.poll(overflow).toBeLessThanOrEqual(0);
  });
});

// Hero path tasks 6.1 to 8.2: case card, complaint packet and case seal (R3.1 to R3.5, R4.1 to R4.6, R5.1 to R5.4,
// R6.4). Fictional data only. Written, not run: the owner runs `npm run check:ci`.
// The clipboard is replaced by a small stand-in before the page loads, so the test needs no browser permission.
// The stand-in records what the app copies in `window.__copied`.
const CASE_REFERENCE = '123456789012';
const CASE_ACK = 'ACK-77-AB';
type TextSize = 'normal' | 'large' | 'largest';
const SIZE_BUTTON: Readonly<Record<Exclude<TextSize, 'normal'>, string>> = {
  large: 'A+, Large text size',
  largest: 'A++, Largest text size',
};

async function stubClipboard(page: Page, mode: 'works' | 'rejects'): Promise<void> {
  await page.addInitScript((m: 'works' | 'rejects') => {
    const bag = window as unknown as { __copied?: string[] };
    bag.__copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string): Promise<void> => {
          if (m === 'rejects') return Promise.reject(new Error('blocked'));
          (bag.__copied ??= []).push(text);
          return Promise.resolve();
        },
      },
    });
  }, mode);
}

async function copiedTexts(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __copied?: string[] }).__copied ?? []);
}

async function setTextSize(page: Page, size: TextSize): Promise<void> {
  if (size !== 'normal') {
    await page
      .getByRole('group', { name: 'Text size' })
      .getByRole('button', { name: SIZE_BUTTON[size], exact: true })
      .click();
  }
  await expect(page.locator('html')).toHaveAttribute('data-text-size', size);
}

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

// The same path as e2e/ritual.spec.ts, to the finale (every critical step done).
async function reachFinale(page: Page, size: TextSize = 'normal'): Promise<void> {
  const next = () => page.getByRole('button', { name: 'Done, next step' }).click();
  await page.goto('/');
  // seal-crack R7.1 R7.3: the size is chosen on the start screen and still applies on every later screen.
  await setTextSize(page, size);
  await page.getByRole('button', { name: 'Yes, I have' }).click();
  await page.getByRole('button', { name: 'I lost money' }).click();
  await next();
  await page.locator('#field-paymentMode').fill('upi');
  await page.locator('#field-reference').fill(CASE_REFERENCE);
  await page.locator('#field-amount').fill('5,000');
  // confirm-flow-silent-drop R1.1 (D132): typed values are confirmed on entry, so there is no "This is correct" tap.
  // ui-calm-polish R2.1: the details screen is the only entry and check screen, so the count is asserted here.
  await expect(page.getByText('Confirmed')).toHaveCount(3);
  await next(); // details to the call script
  await next(); // call script to the acknowledgement step
  await page.locator('#ack').fill(CASE_ACK);
  await page.getByRole('button', { name: 'Save this number' }).click();
  await next();
  await next();
  await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toBeVisible();
}

async function openCard(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'See your case card' }).click();
  await expect(page.getByRole('heading', { name: 'Your case card' })).toBeVisible();
}

async function openPacket(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Open the complaint packet' }).click();
  await expect(page.getByRole('heading', { name: 'Complaint packet' })).toBeVisible();
}

async function openSeal(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Open the case seal' }).click();
  await expect(page.getByRole('heading', { name: 'Case seal' })).toBeVisible();
}

async function backToCard(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Back to your case card' }).click();
  await expect(page.getByRole('heading', { name: 'Your case card' })).toBeVisible();
}

async function sealCode(page: Page): Promise<string> {
  const text = await page.locator('main').innerText();
  const match = /[0-9a-f]{64}/.exec(text);
  expect(match).not.toBeNull();
  return match?.[0] ?? '';
}

test.describe('Hero path: case card, complaint packet and case seal', () => {
  test('hero-path R3.1: before the case is bound there is no case card button', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await expect(page.getByRole('button', { name: 'See your case card' })).toHaveCount(0);
  });

  test('hero-path R3.1 R3.4 R3.5: the finale opens a case card with dates, the check sentence and no countdown', async ({
    page,
  }) => {
    await reachFinale(page);
    await openCard(page);
    await expectIndiaHelpline(page);
    await expect(page.locator('summary', { hasText: 'Cannot call? Report online' })).toBeVisible();
    await expect(page.getByText('Dates to know')).toBeVisible();
    await expect(page.getByText('Not known yet.').first()).toBeVisible();
    await expect(page.getByText('Check with your bank or the official page.')).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Open the complaint packet' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open the case seal' })).toBeVisible();
    await expect(page.getByText(/overdue|missed|countdown/i)).toHaveCount(0);
    await expect(page.getByText(/\bsafe\b/i)).toHaveCount(0);
    await expectNoAxeViolations(page);
  });

  test('ui-calm-polish R3.1 R3.3 R3.5 R3.6: from the finale, cancel keeps the case and confirm clears it and returns to the start screen', async ({
    page,
  }) => {
    await reachFinale(page);
    await page.getByRole('button', { name: 'Start a new case' }).click();
    // R3.4: the panel says the case on this device will be cleared, with a confirm and a cancel button.
    await expect(page.getByRole('button', { name: 'No, keep my case' })).toBeVisible();
    await page.getByRole('button', { name: 'No, keep my case' }).click();
    await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toBeVisible();
    expect(
      await page.evaluate(() => window.localStorage.getItem('clawback.case.v1')),
    ).not.toBeNull();

    await page.getByRole('button', { name: 'Start a new case' }).click();
    await page.getByRole('button', { name: 'Clear it and start again' }).click();
    // The same words are also in the hidden live region ("Now showing: ..."), so the visible heading is the target.
    await expect(
      page.getByRole('heading', { name: 'Have you already sent money, an OTP or a code?' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toHaveCount(0);
    await expectIndiaHelpline(page);
    expect(await page.evaluate(() => window.localStorage.getItem('clawback.case.v1'))).toBeNull();
    // The case is gone after a reload too.
    await page.reload();
    await expect(page.getByText('Have you already sent money, an OTP or a code?')).toBeVisible();
  });

  test('hero-path R4.1 R4.3 R4.5: the packet shows the confirmed values and copies one', async ({
    page,
  }) => {
    await stubClipboard(page, 'works');
    await reachFinale(page);
    await openCard(page);
    await openPacket(page);
    await expectIndiaHelpline(page);
    await expect(page.getByText(CASE_REFERENCE, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(CASE_ACK, { exact: true }).first()).toBeVisible();
    await expect(page.getByText('To fill').first()).toBeVisible();
    const copyButtons = page.getByRole('button', { name: /^Copy / });
    expect(await copyButtons.count()).toBeGreaterThanOrEqual(3);
    await copyButtons.first().click();
    await expect(page.getByText('Copied')).toBeVisible();
    const copied = await copiedTexts(page);
    expect(copied).toHaveLength(1);
    expect([CASE_REFERENCE, CASE_ACK, '5,000', 'upi']).toContain(copied[0]);
    await expect(page.getByRole('link', { name: 'Open the official portal' })).toHaveAttribute(
      'href',
      /cybercrime\.gov\.in/,
    );
    await expect(page.getByRole('button', { name: /submit|send/i })).toHaveCount(0);
    await expectNoAxeViolations(page);
  });

  test('hero-path R4.3: when copying fails the calm message and the code show and the value stays', async ({
    page,
  }) => {
    await stubClipboard(page, 'rejects');
    await reachFinale(page);
    await openCard(page);
    await openPacket(page);
    await page
      .getByRole('button', { name: /^Copy / })
      .first()
      .click();
    await expect(
      page.getByText('Copying did not work. Select the text and copy it yourself.'),
    ).toBeVisible();
    await expect(page.getByText('E-COPY-FAILED')).toBeVisible();
    await expect(page.getByText(CASE_REFERENCE, { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Copied')).toHaveCount(0);
    await expectIndiaHelpline(page);
    await expectNoAxeViolations(page);
  });

  test('hero-path R5.1 R5.2: the seal shows the code and the check passes', async ({ page }) => {
    await reachFinale(page);
    await openCard(page);
    await openSeal(page);
    await expectIndiaHelpline(page);
    expect(await sealCode(page)).toMatch(/^[0-9a-f]{64}$/);
    await page.getByRole('button', { name: 'Check the seal' }).click();
    await expect(page.getByText('The seal matches. The case has not been changed.')).toBeVisible();
    await expect(page.getByText(/\bsafe\b/i)).toHaveCount(0);
    await expectNoAxeViolations(page);
  });

  test('hero-path R5.3 R5.4: the tamper demo fails on the copy, the original still passes, nothing is saved', async ({
    page,
  }) => {
    await reachFinale(page);
    await openCard(page);
    await openSeal(page);
    const before = await sealCode(page);
    const storageBefore = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
    const demo = page.getByRole('button', { name: 'Try to change the case (demo)' });
    await demo.click();
    const result =
      'We changed a copy. The seal check on the copy fails, as it should. Your real case is untouched.';
    await expect(page.getByText(result)).toBeVisible();
    await expect(page.getByText('Your real case still checks out.')).toBeVisible();
    // A second tap gives the same result and no second copy.
    await demo.click();
    await expect(page.getByText(result)).toHaveCount(1);
    await page.getByRole('button', { name: 'Check the seal' }).click();
    await expect(page.getByText('The seal matches. The case has not been changed.')).toBeVisible();
    expect(await sealCode(page)).toBe(before);
    expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage)))).toBe(
      storageBefore,
    );
    // After a reload the saved case is the same case.
    await page.reload();
    await expect(page.getByRole('button', { name: 'Continue where you left off' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue where you left off' }).click();
    await openCard(page);
    await openSeal(page);
    expect(await sealCode(page)).toBe(before);
    await expectNoAxeViolations(page);
  });

  test('hero-path R6.4: the way back from the packet and the seal returns to the case card', async ({
    page,
  }) => {
    await reachFinale(page);
    await openCard(page);
    await openPacket(page);
    await backToCard(page);
    await openSeal(page);
    await backToCard(page);
  });

  for (const size of ['normal', 'largest'] as const) {
    test(`hero-path R6.4: the card, packet and seal pass axe with no sideways scroll at ${size} text size`, async ({
      page,
    }) => {
      await reachFinale(page, size);
      await expect(page.locator('html')).toHaveAttribute('data-text-size', size);
      await openCard(page);
      await expect.poll(() => horizontalOverflow(page)).toBeLessThanOrEqual(0);
      await expectNoAxeViolations(page);
      await openPacket(page);
      await expect.poll(() => horizontalOverflow(page)).toBeLessThanOrEqual(0);
      await expectNoAxeViolations(page);
      await backToCard(page);
      await openSeal(page);
      await expect.poll(() => horizontalOverflow(page)).toBeLessThanOrEqual(0);
      await expectNoAxeViolations(page);
      await expectIndiaHelpline(page);
    });
  }
});
