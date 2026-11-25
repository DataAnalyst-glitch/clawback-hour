/// <reference lib="dom" />
// No dead ends: smooth navigation (ui-calm-polish task 1.9: R9.1 to R9.12, R9.14, R9.16, R9.18).
// 360 px wide (see playwright.config.ts). Fictional data only. Written, not run: the owner runs
// `npx.cmd playwright test e2e/no-dead-ends.spec.ts` after wave 5, so these tests fail until the navigation exists.
// English labels come from design.md Component 9 ("Copy"). Stepper dot names are
// "Step <i> of <n>, <state>" with the states "done", "you are here" and "not done yet".
import type { Locator, Page } from '@playwright/test';
import { chooseCountry, expect, expectNoAxeViolations, test } from './fixtures';

const REFERENCE = '123456789012';
const ACK = 'ACK-77-AB';
const CASE_KEY = 'clawback.case.v1';
const TOTAL = 6;
const REPORT_FRAUD_URL = 'https://www.reportfraud.police.uk/contact-us';
const IC3_URL = 'https://www.ic3.gov/';

const STATE = { done: 'done', current: 'you are here', notYet: 'not done yet' } as const;
type DotState = (typeof STATE)[keyof typeof STATE];

const LARGEST = 'A++, Largest text size';

// ---------- helpers ----------

function stepper(page: Page): Locator {
  return page.getByRole('list', { name: 'Your steps' });
}

function dotName(index: number, state: DotState): string {
  return `Step ${String(index)} of ${String(TOTAL)}, ${state}`;
}

function progress(page: Page, index: number): Locator {
  return page
    .getByTestId('ritual-progress')
    .filter({ hasText: `Step ${String(index)} of ${String(TOTAL)}` });
}

async function setLargest(page: Page): Promise<void> {
  await page
    .getByRole('group', { name: 'Text size' })
    .getByRole('button', { name: LARGEST, exact: true })
    .click();
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'largest');
}

async function blurActive(page: Page): Promise<void> {
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });
}

// The India pack holds the 1930 call link and the "Report online" link.
async function expectIndiaHelpline(page: Page, where: string): Promise<void> {
  await blurActive(page);
  const bar = page.getByTestId('helpline');
  await expect(bar, `${where}: helpline bar`).toBeVisible();
  await expect(bar.locator('a[href="tel:1930"]'), `${where}: Call 1930`).toBeVisible();
  await expect(
    bar.getByRole('link', { name: /Report online/ }),
    `${where}: Report online`,
  ).toBeVisible();
}

// At least one forward or back control: a button or a link whose name matches.
async function expectControl(page: Page, where: string, name: string | RegExp): Promise<void> {
  const control = page
    .getByRole('button', { name, exact: typeof name === 'string' })
    .or(page.getByRole('link', { name, exact: typeof name === 'string' }))
    .first();
  await expect(control, `${where}: control ${String(name)}`).toBeVisible();
}

async function readCase(page: Page): Promise<string | null> {
  return page.evaluate((key) => window.localStorage.getItem(key), CASE_KEY);
}

// Autosave may land a moment after a tap, so wait until two reads agree.
async function settledCase(page: Page): Promise<string | null> {
  let last = await readCase(page);
  for (let i = 0; i < 10; i += 1) {
    await page.waitForTimeout(150);
    const now = await readCase(page);
    if (now === last) return now;
    last = now;
  }
  return last;
}

async function focusAndScrollAtTop(page: Page, where: string): Promise<void> {
  await expect(page.locator('h2:focus'), `${where}: focus is on the step heading`).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => window.scrollY), `${where}: scrollY`).toBe(0);
}

async function scrollToBottom(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
}

const done = (page: Page): Locator => page.getByRole('button', { name: 'Done, next step' });
const backButton = (page: Page): Locator => page.getByRole('button', { name: 'Back', exact: true });
const continueButton = (page: Page): Locator =>
  page.getByRole('button', { name: 'Continue', exact: true });

// seal-crack R7.1 R7.3: the text size is chosen on the start screen (the only place with the control), before the
// ritual opens, and still applies on every later screen.
async function openRitual(page: Page, largest = false): Promise<void> {
  await page.goto('/');
  if (largest) await setLargest(page);
  await page.getByRole('button', { name: 'Yes, I have' }).click();
  await page.getByRole('button', { name: 'I lost money' }).click();
  await expect(progress(page, 1)).toBeVisible();
}

async function fillDetails(page: Page): Promise<void> {
  await page.locator('#field-paymentMode').fill('upi');
  await page.locator('#field-reference').fill(REFERENCE);
  await page.locator('#field-amount').fill('5,000');
  await expect(page.getByText('Confirmed')).toHaveCount(3);
}

// Completes step `index` (1 to 5) and waits for the next step.
async function completeStep(page: Page, index: number): Promise<void> {
  if (index === 2) await fillDetails(page);
  if (index === 4) {
    await page.locator('#ack').fill(ACK);
    await page.getByRole('button', { name: 'Save this number' }).click();
  }
  await done(page).click();
  await expect(progress(page, index + 1)).toBeVisible();
}

// Opens the ritual and completes the steps before `target` (1 to 6).
async function reachStep(page: Page, target: number, largest = false): Promise<void> {
  await openRitual(page, largest);
  for (let i = 1; i < target; i += 1) await completeStep(page, i);
}

// ---------- the walk: every screen has a way forward or back and its helpline controls ----------

test.describe('ui-calm-polish R9: no dead ends', () => {
  test('ui-calm-polish R9.8 R9.9: every screen has a forward or back control and its helpline controls', async ({
    page,
  }) => {
    await page.goto('/');

    await test.step('Pause Gate', async () => {
      await expectControl(page, 'gate', 'Yes, I have');
      await expectControl(page, 'gate', 'No, not yet');
      await expectIndiaHelpline(page, 'gate');
    });

    await test.step('Check and its result', async () => {
      await page.getByRole('button', { name: 'No, not yet' }).click();
      await expectControl(page, 'check', 'Back');
      await expectControl(page, 'check', 'Check');
      await expectIndiaHelpline(page, 'check');
      await page.getByRole('button', { name: 'Check', exact: true }).click();
      await expect(page.getByText('No known scam pattern found.')).toBeVisible();
      await expectControl(page, 'check result', 'Back');
      await expectIndiaHelpline(page, 'check result');
      await backButton(page).click();
      await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    });

    await test.step('United Kingdom preview', async () => {
      await chooseCountry(page, /United Kingdom/);
      await expectControl(page, 'GB preview', 'Back to India');
      const bar = page.getByTestId('helpline');
      await expect(bar).toBeVisible();
      await expect(bar.locator('a[href^="tel:"]')).toHaveAttribute('href', 'tel:03001232040');
      await expect(page.locator(`a[href="${REPORT_FRAUD_URL}"]`).first()).toBeVisible();
      await page.getByRole('button', { name: 'Back to India' }).click();
    });

    await test.step('United States preview', async () => {
      await chooseCountry(page, /United States/);
      await expectControl(page, 'US preview', 'Back to India');
      await expect(page.locator(`a[href="${IC3_URL}"]`).first()).toBeVisible();
      await expect(
        page.getByText('Call your bank on the number printed on your card'),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Back to India' }).click();
      await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    });

    await test.step('ritual start', async () => {
      await page.getByRole('button', { name: 'Yes, I have' }).click();
      await expectControl(page, 'ritual start', 'I lost money');
      await expectIndiaHelpline(page, 'ritual start');
      await page.getByRole('button', { name: 'I lost money' }).click();
    });

    for (let index = 1; index <= TOTAL; index += 1) {
      await test.step(`ritual step ${String(index)}`, async () => {
        await expect(progress(page, index)).toBeVisible();
        await expectControl(page, `step ${String(index)}`, /Done|Skip for now/);
        if (index > 1) await expectControl(page, `step ${String(index)}`, 'Back');
        await expect(stepper(page).getByRole('listitem')).toHaveCount(TOTAL);
        await expectIndiaHelpline(page, `step ${String(index)}`);
        if (index === TOTAL) {
          await expectControl(page, 'step 6', 'Skip for now');
        } else {
          await completeStep(page, index);
        }
      });
    }

    await test.step('Finale', async () => {
      await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toBeVisible();
      await expectControl(page, 'finale', 'See your case card');
      await expectIndiaHelpline(page, 'finale');
      await page.getByRole('button', { name: 'See your case card' }).click();
    });

    await test.step('Case card', async () => {
      await expect(page.getByRole('heading', { name: 'Your case card' })).toBeVisible();
      await expectControl(page, 'case card', 'Back to your steps');
      await expectControl(page, 'case card', 'Open the complaint packet');
      await expectIndiaHelpline(page, 'case card');
      await page.getByRole('button', { name: 'Open the complaint packet' }).click();
    });

    await test.step('Complaint packet', async () => {
      await expect(page.getByRole('heading', { name: 'Complaint packet' })).toBeVisible();
      await expectControl(page, 'packet', 'Back to your steps');
      await expectControl(page, 'packet', 'Back to your case card');
      await expectIndiaHelpline(page, 'packet');
      await page.getByRole('button', { name: 'Back to your case card' }).click();
      await page.getByRole('button', { name: 'Open the case seal' }).click();
    });

    await test.step('Case seal', async () => {
      await expect(page.getByRole('heading', { name: 'Case seal' })).toBeVisible();
      await expectControl(page, 'seal', 'Back to your steps');
      await expectControl(page, 'seal', 'Back to your case card');
      await expectIndiaHelpline(page, 'seal');
    });

    await test.step('Resume choice (reload with a saved case)', async () => {
      await page.reload();
      await expect(
        page.getByRole('heading', { name: 'Your case is saved on this device.' }),
      ).toBeVisible();
      await expectControl(page, 'resume', 'Continue where you left off');
      await expectControl(page, 'resume', 'Start a new case');
      await expectIndiaHelpline(page, 'resume');
    });

    await test.step('New case panel', async () => {
      await page.getByRole('button', { name: 'Start a new case' }).click();
      await expectControl(page, 'new case panel', 'No, keep my case');
      await expectControl(page, 'new case panel', 'Clear it and start again');
      await expectIndiaHelpline(page, 'new case panel');
      await page.getByRole('button', { name: 'No, keep my case' }).click();
      await expect(page.getByRole('button', { name: 'Continue where you left off' })).toBeVisible();
    });

    await test.step('Judge board', async () => {
      await page.goto('/judge');
      await expect(page.getByRole('heading', { name: 'For judges' })).toBeVisible();
      await expectControl(page, 'judge', 'Back to the app');
      await expectIndiaHelpline(page, 'judge');
    });
  });

  // ---------- (a) Back keeps the typed values ----------

  test('ui-calm-polish R9.1 R9.10: (a) Back then forward keeps the typed values and "Confirmed", and adds no event', async ({
    page,
  }) => {
    await reachStep(page, 2);
    await fillDetails(page);
    const before = await settledCase(page);
    expect(before).not.toBeNull();

    await backButton(page).click();
    await expect(progress(page, 1)).toBeVisible();
    await expect(continueButton(page)).toBeVisible();
    await continueButton(page).click();
    await expect(progress(page, 2)).toBeVisible();

    await expect(page.locator('#field-reference')).toHaveValue(REFERENCE);
    await expect(page.locator('#field-amount')).toHaveValue('5,000');
    await expect(page.getByText('Confirmed')).toHaveCount(3);
    expect(await settledCase(page)).toBe(before);
  });

  // ---------- (b) the stepper ----------

  test('ui-calm-polish R9.2 R9.18: (b) at 360 px and A++ the stepper has six dots on one row, each at least 48 by 48', async ({
    page,
  }) => {
    await openRitual(page, true);
    for (let i = 1; i <= 3; i += 1) await completeStep(page, i);
    await expect(progress(page, 4)).toBeVisible();

    const dots = stepper(page);
    const items = dots.getByRole('listitem');
    await expect(items).toHaveCount(TOTAL);
    const viewport = page.viewportSize();
    // Polled until the layout is stable: the first read after A++ can still be mid-reflow on a slower machine.
    await expect
      .poll(async () => {
        const boxes = await items.evaluateAll((els) =>
          els.map((el) => {
            const b = el.getBoundingClientRect();
            return { y: b.y, width: b.width, height: b.height, right: b.right };
          }),
        );
        const first = boxes[0]?.y ?? 0;
        return (
          boxes.length === TOTAL &&
          boxes.every(
            (box) =>
              Math.abs(box.y - first) <= 1 &&
              box.width >= 48 &&
              box.height >= 48 &&
              box.right <= (viewport?.width ?? 360),
          )
        );
      })
      .toBe(true);
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      )
      .toBeLessThanOrEqual(0);

    // done dots are buttons (3), the current dot is not a button, not-yet dots are not buttons
    await expect(dots.getByRole('button')).toHaveCount(3);
    for (let i = 1; i <= 3; i += 1) {
      const dot = dots.getByRole('button', { name: dotName(i, STATE.done), exact: true });
      await expect(dot).toBeVisible();
      await expect
        .poll(async () => (await dot.boundingBox())?.width ?? 0)
        .toBeGreaterThanOrEqual(48);
      await expect
        .poll(async () => (await dot.boundingBox())?.height ?? 0)
        .toBeGreaterThanOrEqual(48);
    }
    const current = dots.locator('[aria-current="step"]');
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText(dotName(4, STATE.current));
    await expect(dots.getByRole('button', { name: dotName(4, STATE.current) })).toHaveCount(0);
    for (const i of [5, 6]) {
      const dot = dots
        .locator('[aria-disabled="true"]')
        .filter({ hasText: dotName(i, STATE.notYet) });
      await expect(dot).toHaveCount(1);
      await expect(dots.getByRole('button', { name: dotName(i, STATE.notYet) })).toHaveCount(0);
    }
    await expect(dots.locator('[aria-disabled="true"]')).toHaveCount(2);
  });

  test('ui-calm-polish R9.2 R9.10: (b) tapping a done dot reopens that step; Continue walks forward to the frontier', async ({
    page,
  }) => {
    await reachStep(page, 4);
    const before = await settledCase(page);

    await stepper(page)
      .getByRole('button', { name: dotName(2, STATE.done), exact: true })
      .click();
    await expect(progress(page, 2)).toBeVisible();
    await expect(page.getByText('You finished this step. You can check it again.')).toBeVisible();
    await expect(stepper(page).locator('[aria-current="step"]')).toHaveText(
      dotName(2, STATE.current),
    );
    await expect(done(page)).toHaveCount(0);
    await expect(page.locator('#field-reference')).toHaveValue(REFERENCE);
    await expectControl(page, 'reopened step', 'Back');

    await continueButton(page).click();
    await expect(progress(page, 3)).toBeVisible();
    await continueButton(page).click();
    await expect(progress(page, 4)).toBeVisible();
    await expect(done(page)).toBeVisible();
    await expect(page.getByText('You finished this step. You can check it again.')).toHaveCount(0);
    expect(await settledCase(page)).toBe(before);
  });

  // ---------- (c) Phone_Back ----------

  test('ui-calm-polish R9.3 R9.10: (c) Phone_Back inside the Ritual moves one step back and stays in the app', async ({
    page,
  }) => {
    await reachStep(page, 3);
    const origin = new URL(page.url()).origin;
    const before = await settledCase(page);

    await page.goBack();
    await expect(progress(page, 2)).toBeVisible();
    expect(new URL(page.url()).origin).toBe(origin);
    await expect(page.locator('#field-reference')).toHaveValue(REFERENCE);

    await page.goBack();
    await expect(progress(page, 1)).toBeVisible();
    expect(new URL(page.url()).origin).toBe(origin);
    // Step 1 is done, so it is a reopened step: it shows Continue, not "Done, next step" (see test (b) above).
    await expect(continueButton(page)).toBeVisible();
    await expect(done(page)).toHaveCount(0);

    await page.goForward();
    await expect(progress(page, 2)).toBeVisible();
    expect(await settledCase(page)).toBe(before);
  });

  test('ui-calm-polish R9.11: (c) on the first step and before it, the app adds no history entry and shows no notice', async ({
    page,
  }) => {
    await page.goto('/');
    const length = await page.evaluate(() => window.history.length);
    await page.getByRole('button', { name: 'No, not yet' }).click();
    expect(await page.evaluate(() => window.history.length)).toBe(length);
    await backButton(page).click();
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await expect(progress(page, 1)).toBeVisible();
    expect(await page.evaluate(() => window.history.length)).toBe(length);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByText(/press back again|leave the app|are you sure/i)).toHaveCount(0);
    // ui-final-polish R1.1 (design C1): Back now lives in the top bar on every step, step 1 included (it opens the
    // start, like Home). There is exactly one Back, and it is inside nav.top-bar, never in the step itself.
    await expect(backButton(page)).toHaveCount(1);
    await expect(
      page.locator('nav.top-bar').getByRole('button', { name: 'Back', exact: true }),
    ).toHaveCount(1);
    await expectControl(page, 'step 1', 'Done, next step');
  });

  // ---------- (d) Resume_Choice ----------

  test('ui-calm-polish R9.4 R9.12 R9.13 R9.14: (d) a reload with a saved case shows the Resume_Choice and the helpline, Continue shows the same step, Start a new case can be cancelled', async ({
    page,
  }) => {
    await reachStep(page, 2);
    const before = await settledCase(page);
    expect(before).not.toBeNull();

    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Your case is saved on this device.' }),
    ).toBeVisible();
    await expect(page.getByText('You can carry on, or start again.')).toBeVisible();
    await expect(page.getByText('Have you already sent money, an OTP or a code?')).toHaveCount(0);
    await expect(page.getByTestId('ritual-progress')).toHaveCount(0);
    await expectIndiaHelpline(page, 'resume');

    // Start a new case opens the dialog; cancel keeps the case and the Resume_Choice.
    await page.getByRole('button', { name: 'Start a new case' }).click();
    await expect(page.getByRole('button', { name: 'No, keep my case' })).toBeVisible();
    await page.getByRole('button', { name: 'No, keep my case' }).click();
    await expect(page.getByRole('button', { name: 'Continue where you left off' })).toBeVisible();
    expect(await readCase(page)).toBe(before);

    await page.getByRole('button', { name: 'Continue where you left off' }).click();
    await expect(progress(page, 2)).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Your case is saved on this device.' }),
    ).toHaveCount(0);
    expect(await settledCase(page)).toBe(before);
  });

  test('ui-calm-polish R9.13: (d) confirming Start a new case in the Resume_Choice clears the case', async ({
    page,
  }) => {
    await reachStep(page, 2);
    await page.reload();
    await page.getByRole('button', { name: 'Start a new case' }).click();
    await page.getByRole('button', { name: 'Clear it and start again' }).click();
    // The visually-hidden announcer repeats the text, so only the visible Gate heading is targeted.
    await expect(
      page.getByRole('heading', { name: 'Have you already sent money, an OTP or a code?' }),
    ).toBeVisible();
    expect(await readCase(page)).toBeNull();
  });

  test('ui-calm-polish R9.14: (d) offline, the Resume_Choice and the helpline still show', async ({
    page,
    context,
  }) => {
    await reachStep(page, 2);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.setOffline(true);
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Your case is saved on this device.' }),
    ).toBeVisible();
    await expectIndiaHelpline(page, 'resume offline');
  });

  // ---------- (e) Skip for now ----------

  test('ui-calm-polish R9.5 R9.6 R9.16 R9.10: (e) Skip for now opens the case card, Back to your steps returns to step 6, which is still not complete, and no event is added', async ({
    page,
  }) => {
    await reachStep(page, 6);
    await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toBeVisible();
    const before = await settledCase(page);
    expect(before).not.toBeNull();

    await page.getByRole('button', { name: 'Skip for now' }).click();
    await expect(page.getByRole('heading', { name: 'Your case card' })).toBeVisible();
    await page.getByRole('button', { name: 'Back to your steps' }).click();

    await expect(progress(page, 6)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Skip for now' })).toBeVisible();
    await expect(stepper(page).locator('[aria-current="step"]')).toHaveText(
      dotName(6, STATE.current),
    );
    await expect(
      stepper(page).getByRole('button', { name: dotName(6, STATE.done), exact: true }),
    ).toHaveCount(0);
    expect(await settledCase(page)).toBe(before);
  });

  test('ui-calm-polish R9.5 R9.10: Back to your steps from the packet and the seal returns to the steps with no event', async ({
    page,
  }) => {
    await reachStep(page, 6);
    const before = await settledCase(page);
    await page.getByRole('button', { name: 'See your case card' }).click();
    await page.getByRole('button', { name: 'Open the complaint packet' }).click();
    await page.getByRole('button', { name: 'Back to your steps' }).click();
    await expect(progress(page, 6)).toBeVisible();
    await page.getByRole('button', { name: 'See your case card' }).click();
    await page.getByRole('button', { name: 'Open the case seal' }).click();
    await page.getByRole('button', { name: 'Back to your steps' }).click();
    await expect(progress(page, 6)).toBeVisible();
    expect(await settledCase(page)).toBe(before);
  });

  // ---------- (f) focus and scroll ----------

  test('ui-calm-polish R9.7: (f) after Done, Back, a dot tap and Continue, focus is on the step heading and the page is at the top', async ({
    page,
  }) => {
    await openRitual(page, true);

    await scrollToBottom(page);
    await completeStep(page, 1);
    await focusAndScrollAtTop(page, 'after Done');

    await fillDetails(page);
    await scrollToBottom(page);
    await backButton(page).click();
    await expect(progress(page, 1)).toBeVisible();
    await focusAndScrollAtTop(page, 'after Back');

    await scrollToBottom(page);
    await continueButton(page).click();
    await expect(progress(page, 2)).toBeVisible();
    await focusAndScrollAtTop(page, 'after Continue');

    await done(page).click();
    await expect(progress(page, 3)).toBeVisible();
    await scrollToBottom(page);
    await stepper(page)
      .getByRole('button', { name: dotName(1, STATE.done), exact: true })
      .click();
    await expect(progress(page, 1)).toBeVisible();
    await focusAndScrollAtTop(page, 'after a dot tap');
  });

  // ---------- (g) axe on the new screen states ----------

  test('ui-calm-polish R9.18: (g) no axe violation on the Resume_Choice', async ({ page }) => {
    await reachStep(page, 2);
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Your case is saved on this device.' }),
    ).toBeVisible();
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Start a new case' }).click();
    await expect(page.getByRole('button', { name: 'No, keep my case' })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  // Flagged change (seal-crack R7.1, owner approved): the size is chosen on the start screen, so the same checks
  // run once at normal text and once at A++, each from a fresh start.
  for (const largest of [false, true]) {
    test(`ui-calm-polish R9.2 R9.18: (g) no axe violation on the stepper and a reopened step, at ${largest ? 'A++' : 'normal'} text`, async ({
      page,
    }) => {
      await reachStep(page, 3, largest);
      await expect(stepper(page)).toBeVisible();
      await expectNoAxeViolations(page);

      await stepper(page)
        .getByRole('button', { name: dotName(1, STATE.done), exact: true })
        .click();
      await expect(page.getByText('You finished this step. You can check it again.')).toBeVisible();
      await expectNoAxeViolations(page);

      await continueButton(page).click();
      await expect(progress(page, 2)).toBeVisible();
      await expectNoAxeViolations(page);
    });
  }

  test('ui-calm-polish R9.8: (g) no axe violation on the step 6 and the case card with the new buttons', async ({
    page,
  }) => {
    await reachStep(page, 6);
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'See your case card' }).click();
    await expect(page.getByRole('heading', { name: 'Your case card' })).toBeVisible();
    await expectNoAxeViolations(page);
  });
});
