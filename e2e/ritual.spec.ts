/// <reference lib="dom" />
// Golden hour ritual, hero flow (golden-hour-ritual task 4.2: R1.1 to R1.3, R6.1, R6.2, R4.1, R6.4, R2.2, R3.3).
// IN pack, 360 px wide (see playwright.config.ts). Fictional data only: the numbers below are made up.
// Written, not run: the owner runs `npm run check:ci`.
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, test } from './fixtures';

const REFERENCE = '123456789012';
const ACK = 'ACK-77-AB';

async function expectHelpline(page: Page): Promise<void> {
  await expect(page.getByTestId('helpline')).toBeVisible();
  const dial = page.getByTestId('helpline').locator('a[href="tel:1930"]');
  await expect(dial).toBeVisible();
  await expect(dial).toHaveAttribute('href', 'tel:1930');
}

async function expectStep(page: Page, current: number, total = 6): Promise<void> {
  await expect(page.getByTestId('ritual-progress')).toHaveText(
    `Step ${String(current)} of ${String(total)}`,
  );
  await expectHelpline(page);
}

async function done(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Done, next step' }).click();
}

async function start(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Call 1930' })).toBeVisible();
  await expectHelpline(page);
  await page.getByRole('button', { name: 'Yes, I have' }).click();
  await page.getByRole('button', { name: 'I lost money' }).click();
}

test.describe('Golden hour ritual: hero flow', () => {
  test('golden-hour-ritual R1.1 R1.3: the first screen has the helpline, the notices and one button', async ({
    page,
  }) => {
    await page.goto('/');
    await expectHelpline(page);
    await expect(page.getByText('We never ask for your OTP, PIN or password.')).toBeVisible();
    await expect(
      page.getByText('Clawback Hour is not a law firm or a bank. This is not legal advice.'),
    ).toBeVisible();
    // hero-path R1.1: the first screen is now the Pause Gate. The start screen shows after "Yes, I have".
    await expect(page.getByText('Have you already sent money, an OTP or a code?')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await expectHelpline(page);
    await expect(page.getByText('We never ask for your OTP, PIN or password.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'I lost money' })).toBeVisible();
    await expect(page.getByTestId('ritual-progress')).toHaveCount(0);
    await expectNoAxeViolations(page);
  });

  test('golden-hour-ritual R1.2 R6.1 R6.2: every step shows once, in order, to the finale', async ({
    page,
  }) => {
    await start(page);

    await expectStep(page, 1);
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(1);
    await done(page);

    await expectStep(page, 2);
    await page.locator('#field-paymentMode').fill('upi');
    await page.locator('#field-reference').fill(REFERENCE);
    await page.locator('#field-amount').fill('5,000');
    // confirm-flow-silent-drop R1.1 (D132): typed values are confirmed on entry; no "This is correct" tap.
    // ui-calm-polish R2.1 R2.5: entering and checking are one details screen, so the count is asserted here.
    await expect(page.getByText('Confirmed')).toHaveCount(3);
    await expectNoAxeViolations(page);
    await done(page);

    await expectStep(page, 3);
    const script = page.getByTestId('teleprompter');
    await expect(script).toContainText(REFERENCE);
    await expect(script).toContainText('5,000');
    // ui-calm-polish R5: the 1930 line was removed from the script on purpose (the helpline bar holds the call).
    await expect(script).not.toContainText('undefined');
    await done(page);

    await expectStep(page, 4);
    await page.locator('#ack').fill(ACK);
    await page.getByRole('button', { name: 'Save this number' }).click();
    await expect(page.getByText(`Saved on this device: ${ACK}`)).toBeVisible();
    await done(page);

    await expectStep(page, 5);
    await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toHaveCount(0);
    await done(page);

    // Every critical step is done: the finale shows, the optional step is still offered.
    await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toBeVisible();
    await expectStep(page, 6);
    await expect(page.getByText('This step is optional. You can do it later.')).toBeVisible();
    await expect(page.getByText(ACK, { exact: true })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('golden-hour-ritual R6.1: the case is saved after each step and restored on reload', async ({
    page,
  }) => {
    await start(page);
    await done(page);
    await done(page);
    await expectStep(page, 3);
    await page.reload();
    // ui-calm-polish R9.4: a reload with a saved case shows the Resume_Choice first.
    await expect(page.getByRole('button', { name: 'Continue where you left off' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start a new case' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue where you left off' }).click();
    await expectStep(page, 3);
  });

  test('golden-hour-ritual R3.2 R3.3: a reference that fails the pack format is not confirmed', async ({
    page,
  }) => {
    await start(page);
    await done(page);
    await page.locator('#field-paymentMode').fill('upi');
    await page.locator('#field-reference').fill('12345');
    // ui-calm-polish R6.1 R6.2: the inline message states the format and ends with one action sentence.
    // The visually-hidden announcer repeats the message, so the visible copy is targeted (strict mode).
    const notHidden = page.locator(':not(.visually-hidden)');
    await expect(page.getByText('A UTR has 12 digits.').and(notHidden)).toBeVisible();
    await expect(page.getByText('Please check the 12 digits.').and(notHidden)).toBeVisible();
    await expect(page.locator('#field-reference')).toHaveValue('12345');
    // ui-calm-polish R2.1: one tap on the details screen shows the hold for the unconfirmed value.
    await done(page);
    await expect(page.getByText(/not confirmed yet/)).toBeVisible();
    // Scoped to the reference field group: the other typed value (how you paid) is confirmed on entry.
    await expect(
      page.getByRole('group', { name: 'Reference number', exact: true }).getByText('Confirmed'),
    ).toHaveCount(0);
    await expectHelpline(page);
  });

  test('golden-hour-ritual R6.4: a card-like acknowledgement number is refused with a calm hint', async ({
    page,
  }) => {
    await start(page);
    for (let i = 0; i < 3; i += 1) await done(page);
    await expectStep(page, 4);
    await page.locator('#ack').fill('4111111111111111');
    await page.getByRole('button', { name: 'Save this number' }).click();
    await expect(
      page.getByText('This does not look right. Please check it and try again.'),
    ).toBeVisible();
    await expect(page.getByText(/Saved on this device/)).toHaveCount(0);
  });

  // Flagged change (seal-crack R7.1 R7.3, owner approved): the language is switched on the start screen only. It
  // is switched there, the ritual keeps the step and the typed values, and no language button shows on a step.
  test('i18n rule 4 R1.3: a language chosen on the start screen keeps the step and the typed values', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'te');
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await start(page);
    await done(page);
    await page.locator('#field-reference').fill(REFERENCE);
    await expect(page.getByRole('button', { name: 'English', exact: true })).toHaveCount(0);
    await expect(page.locator('#field-reference')).toHaveValue(REFERENCE);
    await expectHelpline(page);
    await expectStep(page, 2);
  });

  test('foundation R13.2: no horizontal scroll on the golden-hour screens at 360 px', async ({
    page,
  }) => {
    await start(page);
    await done(page);
    await page.locator('#field-beneficiary').fill('x'.repeat(64));
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      )
      .toBeLessThanOrEqual(0);
  });

  test('reliability 1: after one visit, the helpline and the start button work with the network off', async ({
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
    await expectHelpline(page);
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await expectStep(page, 1);
    await done(page);
    await expectStep(page, 2);
  });
});
