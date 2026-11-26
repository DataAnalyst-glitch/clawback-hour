/// <reference lib="dom" />
// Golden hour ritual, Failure Drill (golden-hour-ritual task 4.3: R2.3, R1.3, reliability rules 1 to 4).
// Drill switches: ?drill=ai-down and ?drill=slow pick a fake AI port (visible judge-mode switch, see ai-ports.ts).
// With no drill, the unavailable port is used until the real adapter exists (E-KILL-SWITCH).
// Each mode must show the manual path with the helpline visible. Written, not run: the owner runs `npm run check:ci`.
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, test } from './fixtures';

async function expectHelpline(page: Page): Promise<void> {
  await expect(page.getByRole('link', { name: 'Call 1930' })).toHaveAttribute('href', 'tel:1930');
}

async function openDetails(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.getByRole('button', { name: 'Yes, I have' }).click();
  await page.getByRole('button', { name: 'I lost money' }).click();
  await page.getByRole('button', { name: 'Done, next step' }).click();
  await expect(page.locator('#describe')).toBeVisible();
}

async function askHelper(page: Page): Promise<void> {
  await page.locator('#describe').fill('I sent money to a stranger and I want to report it.');
  await page.getByRole('button', { name: 'Fill the fields from my message' }).click();
}

async function expectManualPathWorks(page: Page): Promise<void> {
  await expectHelpline(page);
  await page.locator('#field-amount').fill('5,000');
  await expect(page.locator('#field-amount')).toHaveValue('5,000');
  await page.getByRole('button', { name: 'Done, next step' }).click();
  await expect(page.getByTestId('ritual-progress')).toHaveText('Step 3 of 6');
}

test.describe('Golden hour ritual: Failure Drill', () => {
  test('golden-hour-ritual R2.3: with no AI adapter, the manual path is offered with a calm message', async ({
    page,
  }) => {
    await openDetails(page, '/');
    await askHelper(page);
    await expect(
      page.getByText('The helper is not available now. Please fill these fields yourself.'),
    ).toBeVisible();
    await expectNoAxeViolations(page);
    await expectManualPathWorks(page);
  });

  test('golden-hour-ritual R2.3: drill ai-down shows the manual path and keeps the helpline', async ({
    page,
  }) => {
    await openDetails(page, '/?drill=ai-down');
    await askHelper(page);
    await expect(
      page.getByText('The helper could not read this. Please fill these fields yourself.'),
    ).toBeVisible();
    await expect(page.getByText(/TypeError|Error:|undefined/)).toHaveCount(0);
    await expectManualPathWorks(page);
  });

  test('golden-hour-ritual R2.3: drill slow waits, shows the helpline all the time, then the manual path', async ({
    page,
  }) => {
    // Before consent the path is on-device only and its limit is 20 s (D143 (a)); the wait needs more than the default.
    test.setTimeout(60_000);
    await openDetails(page, '/?drill=slow');
    await askHelper(page);
    await expect(page.getByText('Reading your message on this device.')).toBeVisible();
    await expectHelpline(page);
    // The on-device limit is 20 seconds; the message follows it.
    await expect(
      page.getByText('The helper is slow. Please fill these fields yourself.'),
    ).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('Reading your message on this device.')).toHaveCount(0);
    await expectManualPathWorks(page);
  });

  test('golden-hour-ritual R1.3 R2.3: with the network off, the steps, the helpline and the manual path work', async ({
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
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await page.getByRole('button', { name: 'Done, next step' }).click();
    await askHelper(page);
    await expect(page.getByText(/Please fill these fields yourself\./)).toBeVisible();
    await expectManualPathWorks(page);
  });

  test('golden-hour-ritual R1.3 reliability 2: when saving fails, the person is told calmly and can go on', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError');
      };
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await expect(
      page.getByText('Saving is limited here. Please keep this page open.'),
    ).toBeVisible();
    await expectHelpline(page);
    await page.getByRole('button', { name: 'Done, next step' }).click();
    await expect(page.getByTestId('ritual-progress')).toHaveText('Step 2 of 6');
  });

  test('golden-hour-ritual reliability 2: a broken saved case is kept, and a new case can start', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('clawback.case.v1', '[{"broken":true}]');
    });
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'We could not open your saved case.' }),
    ).toBeVisible();
    await expectHelpline(page);
    const kept = await page.evaluate(() => window.localStorage.getItem('clawback.case.v1'));
    expect(kept).toBe('[{"broken":true}]');
    await page.getByRole('button', { name: 'Start a new case' }).click();
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await expect(page.getByTestId('ritual-progress')).toHaveText('Step 1 of 6');
  });
});
