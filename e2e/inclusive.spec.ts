/// <reference lib="dom" />
// Inclusive UI (inclusive-ui tasks 7.1 to 7.3: R1.1, R1.4, R1.6, R1.9, R2.3, R2.9, R3.3, R3.4, R3.6, R4.1).
// 360 px wide (see playwright.config.ts). Fictional data only. Written, not run: the owner runs `npm run e2e`.
// R6.1 (the preview error screen) is a component test in apps/web/src/preview-error.test.tsx: the packs are bundled,
// and no existing e2e step can make a pack fail to load.
import type { Locator, Page } from '@playwright/test';
import { expect, expectNoAxeViolations, test } from './fixtures';

type Size = 'normal' | 'large' | 'largest';

const SIZE_BUTTON: Readonly<Record<Exclude<Size, 'normal'>, string>> = {
  large: 'A+, Large text size',
  largest: 'A++, Largest text size',
};

const NCRP = 'https://cybercrime.gov.in';
const REPORT_FRAUD = 'https://www.reportfraud.police.uk';

async function setSize(page: Page, size: Size): Promise<void> {
  if (size !== 'normal') {
    await page
      .getByRole('group', { name: 'Text size' })
      .getByRole('button', { name: SIZE_BUTTON[size], exact: true })
      .click();
  }
  await expect(page.locator('html')).toHaveAttribute('data-text-size', size);
}

function picker(page: Page): Locator {
  return page.getByRole('group', { name: 'Country' });
}

// Each step opens one victim screen from the Gate.
const SCREENS: readonly (readonly [string, (page: Page) => Promise<void>])[] = [
  ['Gate', () => Promise.resolve()],
  [
    'Check',
    async (page) => {
      await page.getByRole('button', { name: 'No, not yet' }).click();
    },
  ],
  [
    'Stop',
    async (page) => {
      await page.getByRole('button', { name: 'No, not yet' }).click();
      await page.getByLabel('You were asked to share a secret code or OTP.').check();
      await page.getByRole('button', { name: 'Check', exact: true }).click();
      await expect(page.getByText('Stop. Call the official number yourself.')).toBeVisible();
    },
  ],
  [
    'None',
    async (page) => {
      await page.getByRole('button', { name: 'No, not yet' }).click();
      await page.getByRole('button', { name: 'Check', exact: true }).click();
      await expect(page.getByText('No known scam pattern found.')).toBeVisible();
    },
  ],
  [
    'GB Preview',
    async (page) => {
      await picker(page)
        .getByRole('button', { name: /United Kingdom/ })
        .click();
      await expect(page.getByText('Official sources, data-only preview').first()).toBeVisible();
    },
  ],
  [
    'ritual start',
    async (page) => {
      await page.getByRole('button', { name: 'Yes, I have' }).click();
      await expect(page.getByRole('button', { name: 'I lost money' })).toBeVisible();
    },
  ],
  [
    'first step',
    async (page) => {
      await page.getByRole('button', { name: 'Yes, I have' }).click();
      await page.getByRole('button', { name: 'I lost money' }).click();
      await expect(page.getByTestId('ritual-progress')).toHaveText('Step 1 of 7');
    },
  ],
];

const SIZES: readonly Size[] = ['normal', 'large', 'largest'];

async function overflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test.describe('Inclusive UI: text sizes, keyboard, report online', () => {
  for (const size of SIZES) {
    for (const [name, open] of SCREENS) {
      test(`inclusive-ui R1.6: no axe violation on ${name} at ${size} text`, async ({ page }) => {
        await page.goto('/');
        await setSize(page, size);
        await open(page);
        await expect(page.locator('html')).toHaveAttribute('data-text-size', size);
        await expectNoAxeViolations(page);
      });
    }
  }

  for (const [name, open] of SCREENS) {
    test(`inclusive-ui R1.9: no horizontal scroll on ${name} at 360 px with A++`, async ({
      page,
    }) => {
      await page.goto('/');
      await setSize(page, 'largest');
      await open(page);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
    });

    test(`inclusive-ui R1.1: the text size control comes before the screen heading on ${name}`, async ({
      page,
    }) => {
      await page.goto('/');
      await open(page);
      const before = await page.evaluate(() => {
        const group = document.querySelector('[role="group"][aria-label="Text size"]');
        const heading = document.querySelector('main h2');
        if (group === null || heading === null) return false;
        return (group.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      });
      expect(before).toBe(true);
    });
  }

  test('inclusive-ui R1.4: a chosen text size is on html after a reload', async ({ page }) => {
    await page.goto('/');
    await setSize(page, 'largest');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'largest');
  });

  test('inclusive-ui R1.2: changing the text size keeps what was typed and the step', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await page.getByRole('button', { name: 'Done, next step' }).click();
    await page.locator('#field-reference').fill('123456789012');
    await setSize(page, 'large');
    await expect(page.locator('#field-reference')).toHaveValue('123456789012');
    await expect(page.getByTestId('ritual-progress')).toBeVisible();
  });
});

async function focused(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (el === null || el === document.body) return '';
    const label = el.getAttribute('aria-label') ?? el.textContent;
    return `${el.tagName.toLowerCase()}:${label.trim().replace(/\s+/g, ' ')}`;
  });
}

async function tabTo(page: Page, target: Locator, limit = 80): Promise<void> {
  for (let i = 0; i < limit; i += 1) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error('the control was not reached with Tab');
}

test.describe('Inclusive UI: keyboard only', () => {
  test('inclusive-ui R3.4: Tab visits each Gate control once, in the order of design 4.1', async ({
    page,
  }) => {
    await page.goto('/');
    const seen: string[] = [];
    for (let i = 0; i < 60; i += 1) {
      await page.keyboard.press('Tab');
      const now = await focused(page);
      if (now === '' || seen.includes(now)) break;
      seen.push(now);
    }
    const at = (pattern: RegExp): number => seen.findIndex((s) => pattern.test(s));
    const order = [
      at(/Normal text size/),
      at(/^button:English$/),
      at(/Read aloud/),
      at(/India/),
      at(/Yes, I have/),
      at(/No, not yet/),
      at(/^a:.*1930/),
    ];
    for (const index of order) expect(index, seen.join(' | ')).toBeGreaterThanOrEqual(0);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(new Set(seen).size).toBe(seen.length);
  });

  test('inclusive-ui R3.4 R3.3: the hero path works with Tab, Enter and Space only', async ({
    page,
  }) => {
    await page.goto('/');
    await tabTo(page, page.getByRole('button', { name: 'No, not yet' }));
    await page.keyboard.press('Enter');
    await expect(page.locator('h2:focus')).toHaveCount(1);
    await tabTo(page, page.getByLabel('You were asked to share a secret code or OTP.'));
    await page.keyboard.press('Space');
    await expect(page.getByLabel('You were asked to share a secret code or OTP.')).toBeChecked();
    await tabTo(page, page.getByRole('button', { name: 'Check', exact: true }));
    await page.keyboard.press('Enter');
    await expect(page.getByText('Stop. Call the official number yourself.')).toBeVisible();
    await tabTo(page, page.getByRole('button', { name: 'Back', exact: true }));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    await tabTo(page, page.getByRole('button', { name: 'Yes, I have' }));
    await page.keyboard.press('Enter');
    await expect(page.locator('h2:focus')).toHaveCount(1);
    await tabTo(page, page.getByRole('button', { name: 'I lost money' }));
    await page.keyboard.press('Space');
    await expect(page.getByTestId('ritual-progress')).toHaveText('Step 1 of 7');
    await expect(page.locator('h2:focus')).toHaveCount(1);
  });

  test('inclusive-ui R3.6: a screen change is announced once in the polite live region', async ({
    page,
  }) => {
    await page.goto('/');
    const live = page.locator('[role="status"][aria-live="polite"]');
    await expect(live).toHaveCount(1);
    await page.getByRole('button', { name: 'No, not yet' }).click();
    await expect(live).toHaveText(/^Now showing: /);
  });
});

test.describe('Inclusive UI: Cannot call? Report online', () => {
  async function expectReportBeside(page: Page, href: string): Promise<void> {
    const bar = page.getByTestId('helpline');
    await expect(bar).toBeVisible();
    await expect(bar.locator('a[href^="tel:"]')).toBeVisible();
    const link = bar.getByRole('link', { name: /Report online/ });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', href);
  }

  for (const [name, open] of SCREENS.filter(([n]) => n !== 'GB Preview')) {
    test(`inclusive-ui R4.1: the India report-online link is beside the 1930 call on ${name}`, async ({
      page,
    }) => {
      await page.goto('/');
      await open(page);
      await expectReportBeside(page, NCRP);
    });
  }

  test('inclusive-ui R4.1: the Report Fraud link is beside the call on the United Kingdom preview', async ({
    page,
  }) => {
    await page.goto('/');
    await picker(page)
      .getByRole('button', { name: /United Kingdom/ })
      .click();
    await expectReportBeside(page, REPORT_FRAUD);
  });

  test('inclusive-ui R4.6 R4.7: offline, the report-online link and the 1930 call still render', async ({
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
    await expectReportBeside(page, NCRP);
  });
});

test.describe('Inclusive UI: read aloud', () => {
  test.beforeEach(async ({ page }) => {
    // A fake speech engine on the page: it counts speak calls and never makes a sound.
    await page.addInitScript(() => {
      const bag = window as unknown as { __speaks: number };
      bag.__speaks = 0;
      const fake = {
        getVoices: () => [{ lang: 'en-IN', localService: true, name: 'Fake', default: true }],
        speak: () => {
          bag.__speaks += 1;
        },
        cancel: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        onvoiceschanged: null,
        speaking: false,
        pending: false,
        paused: false,
      };
      // The real utterance refuses a voice that is not a real SpeechSynthesisVoice, so it is replaced too.
      class FakeUtterance {
        text: string;
        lang = '';
        voice: unknown = null;
        onend: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor(text: string) {
          this.text = text;
        }
      }
      Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        value: FakeUtterance,
        configurable: true,
      });
    });
  });

  const speaks = (page: Page): Promise<number> =>
    page.evaluate(() => (window as unknown as { __speaks: number }).__speaks);

  test('inclusive-ui R2.3: walking the screens and changing language and size never starts speech', async ({
    page,
  }) => {
    await page.goto('/');
    await setSize(page, 'large');
    await page.getByRole('button', { name: '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41' }).click();
    await page.getByRole('button', { name: 'English' }).click();
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    expect(await speaks(page)).toBe(0);
  });

  test('inclusive-ui R2.9: pressing Read aloud speaks once and shows Stop reading', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Read aloud' }).click();
    expect(await speaks(page)).toBe(1);
    await expect(page.getByRole('button', { name: 'Stop reading' })).toBeVisible();
  });
});
