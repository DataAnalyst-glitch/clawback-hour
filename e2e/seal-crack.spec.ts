/// <reference lib="dom" />
// seal-crack task 7 (R3.1, R3.2, R4.4, R9.3, R9.5): the broken seal end to end, accessibility and reduced motion.
// 360 px wide (see playwright.config.ts). Fictional data only. Written, not run: the owner runs `npx.cmd playwright test`.
//
// Why the tamper runs on /judge: a case that was changed in storage fails to load at all (parseLog checks the hash
// chain), so the Seal_Screen can only be reached with a passing case. The Judge_Seal changes a copy of the
// fictional sample case, which is the one place a person can see the Broken_Stamp (R1.2).
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, test } from './fixtures';

const RUN = 'Try to change the case';
const REFERENCE = '123456789012';
const ACK = 'ACK-77-AB';

const stamp = (page: Page) => page.locator('.seal-broken-stamp');
const crack = (page: Page) => page.locator('.seal-crack');

/** Waits until the stamp animation has finished, so axe never reads a half-faded colour. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
}

// Walks the IN ritual from the start screen to the case seal. The text size is chosen on the start screen only.
async function openSealScreen(page: Page): Promise<void> {
  const next = () => page.getByRole('button', { name: 'Done, next step' }).click();
  await page.goto('/');
  await page.getByRole('button', { name: 'Yes, I have' }).click();
  await page.getByRole('button', { name: 'I lost money' }).click();
  await next();
  await page.locator('#field-paymentMode').fill('upi');
  await page.locator('#field-reference').fill(REFERENCE);
  await page.locator('#field-amount').fill('5,000');
  await expect(page.getByText('Confirmed')).toHaveCount(3);
  await next();
  await next();
  await page.locator('#ack').fill(ACK);
  await page.getByRole('button', { name: 'Save this number' }).click();
  await next();
  await next();
  await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toBeVisible();
  await page.getByRole('button', { name: 'See your case card' }).click();
  await page.getByRole('button', { name: 'Open the case seal' }).click();
  await expect(page.getByRole('heading', { name: 'Case seal' })).toBeVisible();
}

test.describe('seal-crack: broken seal', () => {
  test('seal-crack R9.3 R1.2 R1.3: tampering with the case and running the check shows the Broken_Stamp', async ({
    page,
  }) => {
    await page.goto('/judge');
    // Before the check, no mark.
    await expect(stamp(page)).toHaveCount(0);
    await expect(crack(page)).toHaveCount(0);
    await page.getByRole('button', { name: RUN, exact: true }).click();
    await expect(page.getByText('The changed copy fails the check.')).toBeVisible();
    await expect(stamp(page)).toHaveCount(1);
    // Owner decision (25 Nov): the catalog text is "Broken"; the stamp shows caps through CSS text-transform.
    await expect(stamp(page)).toHaveText('Broken');
    await expect(stamp(page)).toHaveCSS('text-transform', 'uppercase');
    await expect(crack(page)).toHaveCount(1);
    await expect(page.getByText('The original still passes.')).toBeVisible();
    // R4.1 R4.3: one polite announcement.
    await expect(page.locator('.seal-mark [role="status"]')).toHaveText('Seal broken');
    // R5.3: sound is off on load, so the toggle reads Off.
    await expect(page.getByRole('button', { name: /Wax-crack sound/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  test('seal-crack R1.3 R1.5: a passing check on the Seal_Screen shows no crack and no stamp', async ({
    page,
  }) => {
    await openSealScreen(page);
    await page.getByRole('button', { name: 'Check the seal' }).click();
    await expect(page.getByText('The seal matches. The case has not been changed.')).toBeVisible();
    await expect(stamp(page)).toHaveCount(0);
    await expect(crack(page)).toHaveCount(0);
  });
});

test.describe('seal-crack: accessibility', () => {
  test('seal-crack R9.5 R4.4: no axe violation on the Seal_Screen, before and after a passing check', async ({
    page,
  }) => {
    await openSealScreen(page);
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Check the seal' }).click();
    await expect(page.getByText('The seal matches. The case has not been changed.')).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('seal-crack R9.5 R4.4: no axe violation on the Judge_Seal, normal and broken', async ({
    page,
  }) => {
    await page.goto('/judge');
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: RUN, exact: true }).click();
    await expect(stamp(page)).toBeVisible();
    await settle(page);
    await expectNoAxeViolations(page);
  });
});

test.describe('seal-crack: reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('seal-crack R3.1 R3.2: with reduced motion the stamp and crack have no animation and sit in place', async ({
    page,
  }) => {
    await page.goto('/judge');
    await page.getByRole('button', { name: RUN, exact: true }).click();
    await expect(stamp(page)).toBeVisible();
    const animationNames = await page.evaluate(() => [
      getComputedStyle(document.querySelector('.seal-broken-stamp') as Element).animationName,
      getComputedStyle(document.querySelector('.seal-crack') as Element).animationName,
    ]);
    expect(animationNames).toEqual(['none', 'none']);
    // Final position at once: fully opaque, no running animation.
    await expect(stamp(page)).toHaveCSS('opacity', '1');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
});
