/// <reference lib="dom" />
// confirm-flow-silent-drop task 1: journey tests, written first (red). Requirements: bugfix.md, Introduction (R1.1 to R6.1).
// R2.1 is a unit test (apps/web/src/ritual/details-body.suggest.test.tsx), not e2e: no Firebase config or App Check
// exists in e2e, so the helper never returns suggestions here. R3.1 and R4.1 make unconfirmed values by typing values
// that fail their check (R1.1: a failed check stays unconfirmed).
// Fictional data only. Written, not run: the owner runs the e2e script.
// No expected-failure markers are used. A failing test stays a failing test until the fix passes it.
// Exact copy the fix must use: "Confirm all", "Go on without them", "2 values are not confirmed yet. Confirm them, or go on without them."
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

test.use({ viewport: { width: 360, height: 780 } });

const PAID = 'upi';
const REFERENCE = '912345678901';
const AMOUNT = '4500';
const AMOUNT_TYPED_WRONG = '45000';
const AMOUNT_IN_RUPEES = '\u20b94,500'; // smoke-fixes R2.1: AMOUNT as the call script says it
// Values that fail their checks, so they stay unconfirmed (R3.1, R4.1). "XX-BAD-REF" is a synthetic
// reference that the pack's format check rejects (assumed; the pack rule was not read).
const AMOUNT_BAD = 'abc';
const REFERENCE_BAD = 'XX-BAD-REF';
const ACK = 'ACK-TEST-0001';
const UNCONFIRMED_LINE = '2 values are not confirmed yet. Confirm them, or go on without them.';
const CONFIRM_ALL = 'Confirm all';
const GO_ON = 'Go on without them';
const CONFIRM_BUTTON = 'This is correct';
const SCRIPT_HEADING = 'What you can say on the call';
const EMPTY_VALUE = 'To fill';

// Live labels (exact). "How you paid" is the one step 2 label that is not in the live list; it is kept
// unverified (see the output of task 1). The reference field uses the live packet label "Transaction ID / UTR".
const LABEL_PAID = 'How you paid (for example UPI)';
const LABEL_REFERENCE = 'Reference number';
const LABEL_AMOUNT = 'Amount';
const LABEL_ACK = 'Acknowledgement number from the call';

function next(page: Page): Promise<void> {
  return page.getByRole('button', { name: 'Done, next step' }).click();
}

async function startCase(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Yes, I have' }).click();
  await page.getByRole('button', { name: 'I lost money' }).click();
  await next(page);
}

// Types the three values on step 2. No "This is correct" tap.
async function typeValues(
  page: Page,
  amount: string,
  reference: string = REFERENCE,
): Promise<void> {
  await page.getByLabel(LABEL_PAID, { exact: true }).fill(PAID);
  await page.getByLabel(LABEL_REFERENCE, { exact: true }).fill(reference);
  await page.getByLabel(LABEL_AMOUNT, { exact: true }).fill(amount);
}

// Types two values that fail their checks. They stay unconfirmed without any AI suggestion.
async function typeUnconfirmedValues(page: Page): Promise<void> {
  await typeValues(page, AMOUNT_BAD, REFERENCE_BAD);
}

// From the call script to the complaint packet, the same path as e2e/hero-path.spec.ts.
async function finishToPacket(page: Page): Promise<void> {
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

// The clipboard is replaced by a stand-in before the page loads. It records what the app copies.
async function stubClipboard(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const bag = window as unknown as { __copied?: string[] };
    bag.__copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string): Promise<void> => {
          (bag.__copied ??= []).push(text);
          return Promise.resolve();
        },
      },
    });
  });
}

async function copiedTexts(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __copied?: string[] }).__copied ?? []);
}

test.describe('Confirm flow: typed values reach the script and the packet', () => {
  test('confirm-flow-silent-drop R1.1: typed values without "This is correct" reach the 1930 script and the packet', async ({
    page,
  }) => {
    await startCase(page);
    await typeValues(page, AMOUNT);
    // ui-calm-polish R2.1: entering and checking are one details screen, so no step sits between it and the script.
    // The fields are shown on this step, so the group must exist before "no button" is checked.
    await expect(page.getByRole('group', { name: LABEL_REFERENCE, exact: true })).toBeVisible();
    await expect(page.getByRole('group', { name: LABEL_AMOUNT, exact: true })).toBeVisible();
    await expect(
      page
        .getByRole('group', { name: LABEL_REFERENCE, exact: true })
        .getByRole('button', { name: CONFIRM_BUTTON }),
    ).toHaveCount(0);
    await expect(
      page
        .getByRole('group', { name: LABEL_AMOUNT, exact: true })
        .getByRole('button', { name: CONFIRM_BUTTON }),
    ).toHaveCount(0);
    await next(page); // details to the call script
    const script = page.getByRole('heading', { name: SCRIPT_HEADING });
    await expect(script).toBeVisible();
    const scriptBody = page.getByTestId('teleprompter');
    await expect(scriptBody).toContainText(REFERENCE);
    // smoke-fixes R2.1: the script now says the amount in rupees (the requirement changed; the value is the same).
    await expect(scriptBody).toContainText(AMOUNT_IN_RUPEES);
    await finishToPacket(page);
    await expect(page.getByText(REFERENCE, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(AMOUNT, { exact: true }).first()).toBeVisible();
  });

  test('confirm-flow-silent-drop R3.1: two unconfirmed values show one line with two buttons, and hold the step', async ({
    page,
  }) => {
    await startCase(page);
    await typeUnconfirmedValues(page);
    await next(page); // one tap leaves the details screen; the hold shows here
    await expect(page.getByText(UNCONFIRMED_LINE, { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: CONFIRM_ALL })).toBeVisible();
    await expect(page.getByRole('button', { name: GO_ON })).toBeVisible();
    await expect(page.getByTestId('teleprompter')).toHaveCount(0);
  });

  test('confirm-flow-silent-drop R4.1: "Go on without them" moves on, shows "To fill" in the packet, and leaves the values out of the script', async ({
    page,
  }) => {
    await startCase(page);
    await typeUnconfirmedValues(page);
    await next(page); // one tap leaves the details screen; the hold shows here
    await page.getByRole('button', { name: GO_ON }).click();
    const scriptBody = page.getByTestId('teleprompter');
    await expect(scriptBody).toBeVisible();
    await expect(scriptBody).not.toContainText(REFERENCE_BAD);
    await expect(scriptBody).not.toContainText(AMOUNT_BAD);
    await finishToPacket(page);
    // Assumption: the packet shows "To fill" for a value that was never confirmed, not only for an empty one.
    expect(await page.getByText(EMPTY_VALUE, { exact: true }).count()).toBeGreaterThanOrEqual(2);
    await expect(page.getByText(REFERENCE_BAD, { exact: true })).toHaveCount(0);
    await expect(page.getByText(AMOUNT_BAD, { exact: true })).toHaveCount(0);
  });

  test('confirm-flow-silent-drop R5.1: editing on the details step confirms the value and reaches the script and the packet', async ({
    page,
  }) => {
    await startCase(page);
    await typeValues(page, AMOUNT_TYPED_WRONG);
    await page.getByLabel(LABEL_AMOUNT, { exact: true }).fill(AMOUNT);
    await next(page);
    const script = page.getByTestId('teleprompter');
    await expect(script).toContainText(AMOUNT_IN_RUPEES);
    await expect(script).not.toContainText(AMOUNT_TYPED_WRONG);
    await finishToPacket(page);
    await expect(page.getByText(AMOUNT, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(AMOUNT_TYPED_WRONG, { exact: true })).toHaveCount(0);
  });

  test('confirm-flow-silent-drop R6.1: the details step shows the amount as ₹4,500 and the packet copy button copies the raw digits', async ({
    page,
  }) => {
    await stubClipboard(page);
    await startCase(page);
    await typeValues(page, AMOUNT_TYPED_WRONG);
    await page.getByLabel(LABEL_AMOUNT, { exact: true }).fill(AMOUNT);
    await expect(page.getByLabel(LABEL_AMOUNT, { exact: true })).toHaveValue(AMOUNT);
    await expect(page.getByText('₹4,500', { exact: true })).toBeVisible();
    await next(page);
    await finishToPacket(page);
    await page
      .getByRole('listitem')
      .filter({ hasText: AMOUNT })
      .getByRole('button', { name: /^Copy / })
      .click();
    expect(await copiedTexts(page)).toEqual([AMOUNT]);
  });
});
