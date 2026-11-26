/// <reference lib="dom" />
// smoke-fixes R2.1 to R2.4, R3.1 to R3.4, R6.2 (D144 b): type the values, then check the call script and the packet.
// 360 px wide (see playwright.config.ts). Fictional data only: "Test Bank" and made-up numbers.
// Written, not run: the owner runs `npx.cmd playwright test e2e/smoke-fixes.spec.ts`.
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, test } from './fixtures';

const REFERENCE = '123456789012';
const ACK = 'ACK-77-AB';
const LABEL_ACK = 'Acknowledgement number from the call';

async function next(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Done, next step' }).click();
}

/** Start a case and open the details screen (the evidence step). */
async function openDetails(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Yes, I have' }).click();
  await page.getByRole('button', { name: 'I lost money' }).click();
  await next(page);
}

/** From the details screen to the call script, the finale, then the complaint packet (same path as confirm-flow.spec.ts). */
async function finishToPacket(page: Page): Promise<void> {
  await next(page); // details to the call script
  await next(page); // call script to the acknowledgement step
  await page.getByRole('textbox', { name: LABEL_ACK, exact: true }).fill(ACK);
  await page.getByRole('button', { name: 'Save this number' }).click();
  await next(page);
  await next(page);
  await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toBeVisible();
  await page.getByRole('button', { name: 'See your case card' }).click();
  await page.getByRole('button', { name: 'Open the complaint packet' }).click();
  await expect(page.getByRole('heading', { name: 'Complaint packet' })).toBeVisible();
}

test.describe('Smoke fixes: call script and packet description', () => {
  test('smoke-fixes R2.1 R2.3: the call script says the rupee amount and "I paid by UPI from Test Bank."', async ({
    page,
  }) => {
    await openDetails(page);
    await page.locator('#field-paymentMode').fill('upi');
    await page.locator('#field-bankOrApp').fill('Test Bank');
    await page.locator('#field-amount').fill('25000');
    await page.locator('#field-reference').fill(REFERENCE);
    await next(page);

    const script = page.getByTestId('teleprompter');
    await expect(script).toBeVisible();
    await expect(script).toContainText('I sent \u20b925,000.');
    await expect(script).toContainText('I paid by UPI from Test Bank.');
    await expect(script).not.toContainText('I sent 25000');
    await expect(script).not.toContainText('I paid through');
    await expectNoAxeViolations(page);
  });

  test('smoke-fixes R2.4: with only the bank typed, the script keeps the bank-only line', async ({
    page,
  }) => {
    await openDetails(page);
    await page.locator('#field-bankOrApp').fill('Test Bank');
    await next(page);
    const script = page.getByTestId('teleprompter');
    await expect(script).toContainText('I paid through Test Bank.');
    await expect(script).not.toContainText('I paid by');
  });

  test('smoke-fixes R3.1 R3.4: the packet Incident description shows the confirmed sentences and can be copied', async ({
    page,
  }) => {
    await openDetails(page);
    await page.locator('#field-paymentMode').fill('upi');
    await page.locator('#field-bankOrApp').fill('Test Bank');
    await page.locator('#field-amount').fill('25000');
    await page.locator('#field-reference').fill(REFERENCE);
    await finishToPacket(page);

    const row = page.locator('li.packet-row', { hasText: 'Incident description' });
    await expect(row).toHaveCount(1);
    const value = row.locator('.packet-value');
    await expect(value).toContainText('I was targeted by an online scam.');
    await expect(value).toContainText('I sent \u20b925,000.');
    await expect(value).toContainText('I paid by UPI from Test Bank.');
    await expect(value).toContainText(`The payment reference is ${REFERENCE}.`);
    await expect(row.getByText('To fill')).toHaveCount(0);
    await expect(row.getByRole('button', { name: 'Copy Incident description' })).toBeVisible();
    // The acknowledgement number has its own entry; the description holds no greeting and no ack line.
    await expect(value).not.toContainText('Hello');
    await expect(value).not.toContainText(ACK);
    await expectNoAxeViolations(page);
  });

  test('smoke-fixes R3.3: with nothing that feeds the description confirmed, the entry stays "To fill"', async ({
    page,
  }) => {
    await openDetails(page);
    await page.locator('#field-scamType').fill('fake courier');
    await finishToPacket(page);

    const row = page.locator('li.packet-row', { hasText: 'Incident description' });
    await expect(row).toHaveCount(1);
    await expect(row.getByText('To fill')).toBeVisible();
    await expect(row.locator('.packet-value')).toHaveCount(0);
  });
});
