/// <reference lib="dom" />
// ui-final-polish task 1.8 (R1 to R8, R7). 360 px wide (see playwright.config.ts). Fictional data only.
// Written, not run: the owner runs `npx.cmd playwright test e2e/ui-final-polish.spec.ts` after wave 5.
// The tests fail until the top bar, radio cards, outline buttons, brand files, paper style, view transitions
// and the Install app button exist.
import type { Locator, Page } from '@playwright/test';
import {
  chooseCountry,
  expect,
  expectNoAxeViolations,
  expectNoClippedText,
  test,
} from './fixtures';

const CASE_KEY = 'clawback.case.v1';
const REFERENCE = '123456789012';
const ACK = 'ACK-77-AB';
const TELUGU = '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41';

async function setLargest(page: Page): Promise<void> {
  await page
    .getByRole('group', { name: 'Text size' })
    .getByRole('button', { name: 'A++, Largest text size', exact: true })
    .click();
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'largest');
}

const bar = (page: Page): Locator => page.locator('.top-bar');
const backButton = (page: Page): Locator =>
  bar(page).getByRole('button', { name: 'Back', exact: true });
const homeButton = (page: Page): Locator =>
  bar(page).getByRole('button', { name: 'Home', exact: true });
const nextStep = (page: Page): Promise<void> =>
  page.getByRole('button', { name: 'Done, next step' }).click();
const progress = (page: Page): Locator => page.getByTestId('ritual-progress');

async function expectBar(page: Page, withBack: boolean): Promise<void> {
  await expect(bar(page)).toHaveCount(1);
  await expect(bar(page)).toBeVisible();
  await expect(homeButton(page)).toBeVisible();
  await expect(backButton(page)).toHaveCount(withBack ? 1 : 0);
}

async function expectFocusOnHeading(page: Page): Promise<void> {
  await expect(page.locator(':is(h1, h2, h3):focus')).toHaveCount(1);
}

async function savedCase(page: Page): Promise<string | null> {
  return page.evaluate((key) => window.localStorage.getItem(key), CASE_KEY);
}

async function openSecondStep(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Yes, I have' }).click();
  await page.getByRole('button', { name: 'I lost money' }).click();
  await nextStep(page);
  await expect(progress(page)).toHaveText('Step 2 of 6');
}

// Walks the IN ritual from the Gate to the seal. `visit` runs on each screen with its name and whether
// Back is expected in the bar. The six steps are: tell, details, call script, acknowledgement, bank block, finale.
async function walkCaseScreens(
  page: Page,
  visit: (name: string, withBack: boolean) => Promise<void>,
): Promise<void> {
  await page.getByRole('button', { name: 'Yes, I have' }).click();
  await page.getByRole('button', { name: 'I lost money' }).click();
  await visit('tell', true);
  await nextStep(page);
  await page.locator('#field-paymentMode').fill('upi');
  await page.locator('#field-reference').fill(REFERENCE);
  await page.locator('#field-amount').fill('5,000');
  await visit('details', true);
  await nextStep(page);
  await visit('call script', true);
  await nextStep(page);
  await page.locator('#ack').fill(ACK);
  await page.getByRole('button', { name: 'Save this number' }).click();
  await visit('acknowledgement', true);
  await nextStep(page);
  await visit('bank block', true);
  await nextStep(page);
  await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toBeVisible();
  await visit('finale', true);
  await page.getByRole('button', { name: 'See your case card' }).click();
  await expect(page.getByRole('heading', { name: 'Your case card' })).toBeVisible();
  await visit('case card', true);
  await page.getByRole('button', { name: 'Open the complaint packet' }).click();
  await expect(page.getByRole('heading', { name: 'Complaint packet' })).toBeVisible();
  await visit('complaint packet', true);
  await page.getByRole('button', { name: 'Back to your case card' }).click();
  await page.getByRole('button', { name: 'Open the case seal' }).click();
  await expect(page.getByRole('heading', { name: 'Case seal' })).toBeVisible();
  await visit('case seal', true);
}

test.describe('ui-final-polish R1: top app bar', () => {
  test('ui-final-polish R1.1 R1.2 R3.1: the bar is on every Main_Screen, the Check screen and a preview; one primary button each', async ({
    page,
  }) => {
    await page.goto('/');
    await test.step('gate', async () => {
      await expectBar(page, false);
      await expect(page.locator('.button-primary')).toHaveCount(1);
    });
    await test.step('check screen', async () => {
      await page.getByRole('button', { name: 'No, not yet' }).click();
      await expectBar(page, true);
      // The in-screen Back is gone: the only Back button is the one in the bar.
      await expect(page.getByRole('button', { name: 'Back', exact: true })).toHaveCount(1);
      await expect(page.locator('.button-primary')).toHaveCount(1);
      await backButton(page).click();
      await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    });
    await test.step('country preview', async () => {
      await chooseCountry(page, /United Kingdom/);
      await expect(page.getByText('Official sources, data-only preview').first()).toBeVisible();
      await expectBar(page, true);
      const primary = page.locator('.button-primary');
      await expect(primary).toHaveCount(1);
      await expect(primary).toHaveText('Back to India');
      await primary.click();
      await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    });
    await walkCaseScreens(page, async (name, withBack) => {
      await test.step(name, async () => {
        await expectBar(page, withBack);
        await expect(page.locator('.button-primary')).toHaveCount(1);
      });
    });
  });

  test('ui-final-polish R1.2: Back is hidden on the Gate and on the Resume_Choice', async ({
    page,
  }) => {
    await openSecondStep(page);
    await page.reload();
    await expect(page.getByRole('button', { name: 'Continue where you left off' })).toBeVisible();
    await expectBar(page, false);
    await page.getByRole('button', { name: 'Start a new case' }).click();
  });

  test('ui-final-polish R1.3: Home with a saved case shows the Resume_Choice and the stored case is unchanged', async ({
    page,
  }) => {
    await openSecondStep(page);
    const before = await savedCase(page);
    expect(before).not.toBeNull();
    await homeButton(page).click();
    await expect(page.getByRole('button', { name: 'Continue where you left off' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start a new case' })).toBeVisible();
    expect(await savedCase(page)).toBe(before);
    await expectFocusOnHeading(page);
    await page.getByRole('button', { name: 'Continue where you left off' }).click();
    await expect(progress(page)).toHaveText('Step 2 of 6');
    expect(await savedCase(page)).toBe(before);
  });

  test('ui-final-polish R1.3: Home with no saved case shows the Gate', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await homeButton(page).click();
    await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    expect(await savedCase(page)).toBeNull();
  });

  test('ui-final-polish R1.5: Back and page.goBack() land on the same step, and focus follows each move', async ({
    page,
  }) => {
    await openSecondStep(page);
    await backButton(page).click();
    await expect(progress(page)).toHaveText('Step 1 of 6');
    await expectFocusOnHeading(page);
    const viaBar = page.url();

    // Step 1 is done, so Back reopened it: its one filled button reads "Continue", not "Done, next step".
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(progress(page)).toHaveText('Step 2 of 6');
    await page.goBack();
    await expect(progress(page)).toHaveText('Step 1 of 6');
    await expectFocusOnHeading(page);
    expect(page.url()).toBe(viaBar);
  });

  test('ui-final-polish R1.5: Back from the Check screen moves focus to the Gate heading', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await backButton(page).click();
    await expectFocusOnHeading(page);
    // The Check screen adds no history entry (ui-calm-polish R9.11), so Phone_Back there leaves the app and is not
    // tested. Home is the other way to the Gate from here, and it moves focus the same way.
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await expect(page.getByRole('button', { name: 'Check', exact: true })).toBeVisible();
    await homeButton(page).click();
    await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    await expectFocusOnHeading(page);
  });

  for (const large of [false, true]) {
    test(`ui-final-polish R1.4: bar buttons are at least 48 by 48, the bar is at most 64 px and one row (${large ? 'A++' : 'normal'}, en and te)`, async ({
      page,
    }) => {
      for (const language of ['English', TELUGU]) {
        // seal-crack R7.1 (owner approved): the language is chosen on the start screen, then the check screen opens.
        await page.goto('/');
        if (large) await setLargest(page);
        await page.getByRole('button', { name: language, exact: true }).click();
        await page
          .getByRole('button', {
            name:
              language === 'English'
                ? 'No, not yet'
                : '\u0c32\u0c47\u0c26\u0c41, \u0c07\u0c02\u0c15\u0c3e \u0c32\u0c47\u0c26\u0c41',
          })
          .click();
        // Polled until the layout is stable: every rule below must hold, and the list of broken rules is the
        // failure message. A single read can catch a half-settled layout on a slower machine.
        await expect
          .poll(async () => {
            const back = await bar(page).getByRole('button').first().boundingBox();
            const home = await bar(page).getByRole('button').last().boundingBox();
            const label = await bar(page).locator('.top-bar-label').boundingBox();
            const box = await bar(page).boundingBox();
            if (back === null || home === null || label === null || box === null) {
              return [`${language}: a bar part has no box`];
            }
            const broken: string[] = [];
            for (const [name, b] of [
              ['back', back],
              ['home', home],
            ] as const) {
              if (b.width < 48 || b.height < 48) {
                broken.push(`${language}: ${name} is ${String(b.width)} by ${String(b.height)}`);
              }
            }
            if (box.height > 64) broken.push(`${language}: bar is ${String(box.height)} px tall`);
            // One row: Back, label and Home sit side by side, in that order, and share the bar's height.
            if (back.x + back.width > label.x + 1) broken.push(`${language}: label overlaps Back`);
            if (label.x + label.width > home.x + 1) broken.push(`${language}: label overlaps Home`);
            if (Math.abs(back.y - home.y) > 2)
              broken.push(`${language}: Back and Home differ in y`);
            if (label.y < box.y - 1) broken.push(`${language}: label starts above the bar`);
            if (label.y + label.height > box.y + box.height + 1) {
              broken.push(
                `${language}: label ends ${String(label.y + label.height)} below the bar end ${String(box.y + box.height)}`,
              );
            }
            return broken;
          })
          .toEqual([]);
      }
    });
  }
});

test.describe('ui-final-polish R2: country chooser', () => {
  const group = (page: Page): Locator => page.getByRole('radiogroup', { name: 'Country' });

  test('ui-final-polish R2.1 R2.2 R2.3: three equal radio cards, the checked one has the check icon and a 2 px border', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(group(page).getByRole('radio')).toHaveCount(3);
    const cards = group(page).locator('.picker-card');
    await expect(cards).toHaveCount(3);
    // Polled until the three cards have one size (the layout may still be settling right after the load).
    await expect
      .poll(async () => {
        const boxes = await cards.evaluateAll((els) =>
          els.map((el) => {
            const b = el.getBoundingClientRect();
            return { width: Math.round(b.width), height: Math.round(b.height) };
          }),
        );
        const first = boxes[0];
        return (
          first !== undefined &&
          boxes.every((b) => b.width === first.width && b.height === first.height)
        );
      })
      .toBe(true);
    const checked = group(page).locator('.picker-card:has(input:checked)');
    await expect(checked).toHaveCount(1);
    await expect(checked.locator('svg')).toHaveCount(1);
    await expect(group(page).locator('.picker-card svg')).toHaveCount(1);
    await expect(checked).toHaveCSS('border-top-width', '2px');
  });

  test('ui-final-polish R2.2: arrow keys move the choice', async ({ page }) => {
    await page.goto('/');
    const value = (): Promise<string> =>
      group(page)
        .locator('input[type=radio]:checked')
        .evaluate((el) => (el as HTMLInputElement).value);
    const start = await value();
    await group(page).locator('input[type=radio]:checked').focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(value).not.toBe(start);
    // Choosing a country other than India opens its preview, and focus moves to the preview heading (R1.5). The
    // preview holds the same chooser, so focus its checked card again; ArrowUp then moves the choice back.
    await expectFocusOnHeading(page);
    await group(page).locator('input[type=radio]:checked').focus();
    await page.keyboard.press('ArrowUp');
    await expect.poll(value).toBe(start);
  });

  test('ui-final-polish R2.4: the "Country" label is not clipped in Telugu at A++', async ({
    page,
  }) => {
    await page.goto('/');
    await setLargest(page);
    for (const language of [TELUGU, 'English']) {
      await page.getByRole('button', { name: language, exact: true }).click();
      const label = page.locator('#picker-label');
      await expect(label).toBeVisible();
      await expect
        .poll(() => label.evaluate((el) => el.scrollHeight - el.clientHeight), {
          message: language,
        })
        .toBeLessThanOrEqual(0);
    }
  });
});

test.describe('ui-final-polish R4: night theme', () => {
  test('ui-final-polish R4.4: /judge keeps data-theme="night"', async ({ page }) => {
    await page.goto('/judge');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
  });
});

test.describe('ui-final-polish R5: brand meta', () => {
  test('ui-final-polish R5.5: the head has the icons and the share meta, and the manifest lists the icons', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('link[rel="icon"]').first()).toHaveCount(1);
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
    const meta = (key: string): Locator =>
      page.locator(`meta[property="${key}"], meta[name="${key}"]`);
    for (const key of [
      'og:title',
      'og:description',
      'og:image',
      'og:image:alt',
      'twitter:title',
      'twitter:image',
    ]) {
      await expect(meta(key), key).toHaveCount(1);
    }
    await expect(meta('og:image:width')).toHaveAttribute('content', '1200');
    await expect(meta('og:image:height')).toHaveAttribute('content', '630');
    await expect(meta('twitter:card')).toHaveAttribute('content', 'summary_large_image');

    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(href).not.toBeNull();
    const response = await page.request.get(new URL(href ?? '', page.url()).toString());
    expect(response.ok()).toBe(true);
    const manifest = (await response.json()) as {
      icons: { sizes: string; purpose?: string }[];
    };
    const has = (sizes: string, purpose: string): boolean =>
      manifest.icons.some(
        (i) => i.sizes === sizes && (i.purpose ?? 'any').split(' ').includes(purpose),
      );
    for (const sizes of ['192x192', '512x512']) {
      expect(has(sizes, 'any'), `${sizes} any`).toBe(true);
      expect(has(sizes, 'maskable'), `${sizes} maskable`).toBe(true);
    }
  });
});

test.describe('ui-final-polish R6: seal stamp and print', () => {
  test('ui-final-polish R6.2 R6.4: the Seal screen shows "Sealed", and print hides the bars and buttons', async ({
    page,
  }) => {
    await page.goto('/');
    await walkCaseScreens(page, () => Promise.resolve());
    await page.getByRole('button', { name: 'Check the seal' }).click();
    await expect(page.getByText('Sealed', { exact: true })).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.top-bar')).toBeHidden();
    await expect(page.locator('.helpline')).toBeHidden();
    await expect(page.locator('.button:visible')).toHaveCount(0);
  });
});

test.describe('ui-final-polish R3.4: new case dialog', () => {
  test('ui-final-polish R3.4: with the new-case panel open there is still one primary button', async ({
    page,
  }) => {
    await page.goto('/');
    await walkCaseScreens(page, () => Promise.resolve());
    await page.getByRole('button', { name: 'Back to your case card' }).click();
    await page.getByRole('button', { name: 'Start a new case' }).click();
    await expect(page.locator('.button-primary')).toHaveCount(1);
  });
});

// Counts calls to document.startViewTransition without changing what it does.
async function spyOnViewTransitions(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const bag = window as unknown as { __vt: number };
    bag.__vt = 0;
    const original = (document as unknown as { startViewTransition?: (cb: () => void) => unknown })
      .startViewTransition;
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: (cb: () => void) => {
        bag.__vt += 1;
        if (typeof original === 'function') return original.call(document, cb);
        cb();
        const done = Promise.resolve();
        return {
          finished: done,
          ready: done,
          updateCallbackDone: done,
          skipTransition: () => undefined,
        };
      },
    });
  });
}

const vtCalls = (page: Page): Promise<number> =>
  page.evaluate(() => (window as unknown as { __vt: number }).__vt);

test.describe('ui-final-polish R8: reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('ui-final-polish R8.2: with reduced motion a screen change calls no startViewTransition', async ({
    page,
  }) => {
    await spyOnViewTransitions(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await expect(page.getByText('Tick anything that is true.')).toBeVisible();
    await backButton(page).click();
    await homeButton(page).click();
    expect(await vtCalls(page)).toBe(0);
  });
});

test.describe('ui-final-polish R8: motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('ui-final-polish R8.1: with motion allowed a screen change calls startViewTransition', async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName !== 'chromium',
      'the spy wraps the browser API; the app still guards its own use',
    );
    await spyOnViewTransitions(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await expect(page.getByText('Tick anything that is true.')).toBeVisible();
    expect(await vtCalls(page)).toBeGreaterThan(0);
  });
});

test.describe('ui-final-polish R8: Install app', () => {
  // Fires a stub install offer after the page has loaded, so the capture listener in the app receives it.
  async function offerInstall(page: Page): Promise<void> {
    await page.evaluate(() => {
      const bag = window as unknown as { __prompts: number };
      bag.__prompts = 0;
      const event = new Event('beforeinstallprompt', { cancelable: true });
      Object.assign(event, {
        platforms: ['web'],
        prompt: () => {
          bag.__prompts += 1;
          return Promise.resolve();
        },
        userChoice: Promise.resolve({ outcome: 'dismissed', platform: 'web' }),
      });
      window.dispatchEvent(event);
    });
  }

  const prompts = (page: Page): Promise<number> =>
    page.evaluate(() => (window as unknown as { __prompts: number }).__prompts);

  test('ui-final-polish R8.3 R8.4 R8.5: Install app shows in the footer, hides after one tap, and never shows on the Gate', async ({
    page,
  }) => {
    await page.goto('/');
    await offerInstall(page);
    await expect(page.getByRole('button', { name: 'Install app' })).toHaveCount(0);

    // The Check screen has the shell footer and is neither the Gate nor a ritual step.
    await page.getByRole('button', { name: 'No, not yet' }).click();
    const install = page.locator('footer').getByRole('button', { name: 'Install app' });
    await expect(install).toBeVisible();
    await expect(install).toHaveClass(/button-secondary/);
    await install.click();
    await expect(page.getByRole('button', { name: 'Install app' })).toHaveCount(0);
    expect(await prompts(page)).toBe(1);

    await backButton(page).click();
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await expect(page.getByRole('button', { name: 'Install app' })).toHaveCount(0);
    expect(await prompts(page)).toBe(1);
  });

  test('ui-final-polish R8.5: Install app never shows on a ritual step, even with an offer', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await offerInstall(page);
    await expect(progress(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Install app' })).toHaveCount(0);
  });

  test('ui-final-polish R8.3: with no offer there is no Install app button', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await expect(page.getByRole('button', { name: 'Install app' })).toHaveCount(0);
  });
});

test.describe('ui-final-polish R7: quality matrix at 360 px, A++, en and te', () => {
  test('ui-final-polish R7.1 R7.2: every Main_Screen and one preview has no clipped text and no axe violation in en and te', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.goto('/');
    await setLargest(page);

    // Flagged change (seal-crack R7.1 R7.2, owner approved): the language button is on the start screen only, so
    // this walk checks English on every screen. The Telugu checks are in the next test, on the screens that can be
    // reached with the language chosen on the start screen.
    const checkEn = async (name: string): Promise<void> => {
      await test.step(`${name} (en)`, async () => {
        await expectNoClippedText(page);
        await expectNoAxeViolations(page);
      });
    };

    await checkEn('gate');
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await checkEn('check');
    await backButton(page).click();
    await chooseCountry(page, /United Kingdom/);
    await expect(page.getByText('Official sources, data-only preview').first()).toBeVisible();
    await checkEn('preview');
    await page.getByRole('button', { name: 'Back to India' }).click();

    await walkCaseScreens(page, (name) => checkEn(name));

    await homeButton(page).click();
    await expect(page.getByRole('button', { name: 'Continue where you left off' })).toBeVisible();
    await checkEn('resume');
  });

  test('ui-final-polish R7.1 R7.2: with Telugu chosen on the start screen, the gate and check screens have no clipped text and no axe violation', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    await setLargest(page);
    await page.getByRole('button', { name: TELUGU, exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'te');
    await expectNoClippedText(page);
    await expectNoAxeViolations(page);
    await page
      .getByRole('button', {
        name: '\u0c32\u0c47\u0c26\u0c41, \u0c07\u0c02\u0c15\u0c3e \u0c32\u0c47\u0c26\u0c41',
      })
      .click();
    await expect(page.getByRole('button', { name: 'Home', exact: true })).toHaveCount(0);
    await expectNoClippedText(page);
    await expectNoAxeViolations(page);
  });
});
