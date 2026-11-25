/// <reference lib="dom" />
// Inclusive UI (inclusive-ui tasks 7.1 to 7.3: R1.1, R1.4, R1.6, R1.9, R2.3, R2.9, R3.3, R3.4, R3.6, R4.1).
// 360 px wide (see playwright.config.ts). Fictional data only. Written, not run: the owner runs `npm run e2e`.
// R6.1 (the preview error screen) is a component test in apps/web/src/preview-error.test.tsx: the packs are bundled,
// and no existing e2e step can make a pack fail to load.
import type { Locator, Page } from '@playwright/test';
import { chooseCountry, expect, expectNoAxeViolations, test } from './fixtures';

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
      await chooseCountry(page, /United Kingdom/);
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
      await expect(page.getByTestId('ritual-progress')).toHaveText('Step 1 of 6');
    },
  ],
];

const SIZES: readonly Size[] = ['normal', 'large', 'largest'];

// seal-crack R7.2: neither the text size group nor the language group is on the page.
async function expectNoDisplayControls(page: Page): Promise<void> {
  await expect(page.getByRole('group', { name: 'Text size' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Language' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'English', exact: true })).toHaveCount(0);
}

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
      await expect.poll(() => overflow(page)).toBeLessThanOrEqual(0);
    });

    // seal-crack R7.1 R7.2 (flagged change, owner approved): the control comes before the heading on the start
    // screen, and is absent on every other screen.
    test(`seal-crack R7.1 R7.2: the display controls are ${name === 'Gate' ? 'before the heading' : 'absent'} on ${name}`, async ({
      page,
    }) => {
      await page.goto('/');
      await open(page);
      if (name === 'Gate') {
        const before = await page.evaluate(() => {
          const group = document.querySelector('[role="group"][aria-label="Text size"]');
          const heading = document.querySelector('main h2');
          if (group === null || heading === null) return false;
          return (group.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
        });
        expect(before).toBe(true);
        await expect(page.getByRole('group', { name: 'Language' })).toBeVisible();
      } else {
        await expectNoDisplayControls(page);
      }
    });
  }

  test('inclusive-ui R1.4: a chosen text size is on html after a reload', async ({ page }) => {
    await page.goto('/');
    await setSize(page, 'largest');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'largest');
  });

  // Flagged change (seal-crack R7.1 R7.3, owner approved): the size is now chosen on the start screen, so the
  // chosen size must still apply on the step screen, with the typed value and the step kept.
  test('seal-crack R7.3: a size chosen on the start screen applies on the step, and typed values stay', async ({
    page,
  }) => {
    await page.goto('/');
    await setSize(page, 'large');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await page.getByRole('button', { name: 'Done, next step' }).click();
    await page.locator('#field-reference').fill('123456789012');
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large');
    await expect(page.locator('#field-reference')).toHaveValue('123456789012');
    await expect(page.getByTestId('ritual-progress')).toBeVisible();
    await expectNoDisplayControls(page);
  });

  test('seal-crack R7.2 R7.3: no display controls on /judge, and the saved size still applies there', async ({
    page,
  }) => {
    await page.goto('/');
    await setSize(page, 'largest');
    await page.goto('/judge');
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'largest');
    await expectNoDisplayControls(page);
  });

  test('seal-crack R7.3 R7.4: a language chosen on the start screen applies on the next screens, and Home stays', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'te');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'te');
    // The check screen: Telugu still applies, the display controls are gone, and Home is in the top bar.
    await page
      .getByRole('button', {
        name: '\u0c32\u0c47\u0c26\u0c41, \u0c07\u0c02\u0c15\u0c3e \u0c32\u0c47\u0c26\u0c41',
      })
      .click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'te');
    await expect(page.locator('.lang')).toHaveCount(0);
    await expect(page.locator('.top-bar').getByRole('button').last()).toBeVisible();
  });
});

async function focused(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (el === null || el === document.body) return '';
    // A radio card has no text of its own: its accessible name is the text of the label around it.
    const labelled = el instanceof HTMLInputElement ? el.labels?.[0]?.textContent : undefined;
    const label = el.getAttribute('aria-label') ?? labelled ?? el.textContent;
    return `${el.tagName.toLowerCase()}:${label.trim().replace(/\s+/g, ' ')}`;
  });
}

async function tabTo(
  page: Page,
  target: Locator,
  limit = 80,
  key: 'Tab' | 'Shift+Tab' = 'Tab',
): Promise<void> {
  for (let i = 0; i < limit; i += 1) {
    await page.keyboard.press(key);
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
    // ui-final-polish R1.1: Back is in the top bar, above the content, so it is reached backwards from the result.
    await tabTo(page, page.getByRole('button', { name: 'Back', exact: true }), 80, 'Shift+Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Yes, I have' })).toBeVisible();
    await tabTo(page, page.getByRole('button', { name: 'Yes, I have' }));
    await page.keyboard.press('Enter');
    await expect(page.locator('h2:focus')).toHaveCount(1);
    await tabTo(page, page.getByRole('button', { name: 'I lost money' }));
    await page.keyboard.press('Space');
    await expect(page.getByTestId('ritual-progress')).toHaveText('Step 1 of 6');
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
    await chooseCountry(page, /United Kingdom/);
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

// ui-calm-polish tasks 1.7 (R1.4, R1.6, R4.1 to R4.5, R7.1 to R7.5). Fictional data only. Written, not run:
// the owner runs these after wave 5, so they fail until the light theme, the helpline bar sizing and the
// compact text-size control exist.
const CALM_REFERENCE = '123456789012';
const CALM_ACK = 'ACK-77-AB';

function nextStep(page: Page): Promise<void> {
  return page.getByRole('button', { name: 'Done, next step' }).click();
}

// Walks the IN ritual from the Gate to the finale, then the card, the packet and the seal.
// `visit` runs on each screen. The six steps are: tell, details, call script, acknowledgement, bank block, finale.
async function walkCaseScreens(page: Page, visit: (name: string) => Promise<void>): Promise<void> {
  await page.getByRole('button', { name: 'Yes, I have' }).click();
  await page.getByRole('button', { name: 'I lost money' }).click();
  await visit('tell');
  await nextStep(page);
  await page.locator('#field-paymentMode').fill('upi');
  await page.locator('#field-reference').fill(CALM_REFERENCE);
  await page.locator('#field-amount').fill('5,000');
  await visit('details');
  await nextStep(page);
  await visit('call script');
  await nextStep(page);
  await page.locator('#ack').fill(CALM_ACK);
  await page.getByRole('button', { name: 'Save this number' }).click();
  await visit('acknowledgement');
  await nextStep(page);
  await visit('bank block');
  await nextStep(page);
  await expect(page.getByRole('heading', { name: 'The first steps are done.' })).toBeVisible();
  await visit('finale');
  await page.getByRole('button', { name: 'See your case card' }).click();
  await expect(page.getByRole('heading', { name: 'Your case card' })).toBeVisible();
  await visit('case card');
  await page.getByRole('button', { name: 'Open the complaint packet' }).click();
  await expect(page.getByRole('heading', { name: 'Complaint packet' })).toBeVisible();
  await visit('complaint packet');
  await page.getByRole('button', { name: 'Back to your case card' }).click();
  await page.getByRole('button', { name: 'Open the case seal' }).click();
  await expect(page.getByRole('heading', { name: 'Case seal' })).toBeVisible();
  await visit('case seal');
}

interface BarFacts {
  readonly barTop: number;
  readonly barHeight: number;
  readonly detail: string;
  readonly mainPaddingBottom: number;
  readonly lastControlBottom: number;
}

// Scrolls to the bottom, then reads where the last control in main ends and where the fixed bar starts.
async function readBarFacts(page: Page): Promise<BarFacts> {
  // Scroll instantly (no smooth scrolling) and wait until the page is at the very bottom. At A++ the
  // acknowledgement screen grows after "Save this number", so one scroll call can stop short.
  await expect
    .poll(async () =>
      page.evaluate(() => {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
        const root = document.documentElement;
        return Math.abs(root.scrollHeight - (window.scrollY + window.innerHeight)) <= 1;
      }),
    )
    .toBe(true);
  const facts = await page.evaluate(() => {
    const bar = document.querySelector('.helpline');
    const main = document.querySelector('main');
    if (bar === null || main === null) return null;
    const controls = Array.from(
      main.querySelectorAll<HTMLElement>('button, a[href], input, textarea, summary'),
    ).filter((el) => el.getClientRects().length > 0);
    const last = controls.at(-1);
    if (last === undefined) return null;
    const barBox = bar.getBoundingClientRect();
    return {
      barTop: barBox.top,
      barHeight: barBox.height,
      mainPaddingBottom: parseFloat(getComputedStyle(main).paddingBottom),
      lastControlBottom: last.getBoundingClientRect().bottom,
      detail: [
        `innerHeight=${String(window.innerHeight)}`,
        `scrollY=${String(window.scrollY)}`,
        `scrollHeight=${String(document.documentElement.scrollHeight)}`,
        `barTop=${String(barBox.top)}`,
        `barHeight=${String(barBox.height)}`,
        `mainPaddingBottom=${getComputedStyle(main).paddingBottom}`,
        `--helpline-height='${document.documentElement.style.getPropertyValue('--helpline-height')}'`,
        `data-input-focus=${String(document.documentElement.hasAttribute('data-input-focus'))}`,
        `lastControl=${last.outerHTML.slice(0, 80)}`,
      ].join('; '),
    };
  });
  expect(facts).not.toBeNull();
  return facts as BarFacts;
}

test.describe('ui-calm-polish: light theme', () => {
  test('ui-calm-polish R1.6: no axe violation on the gate, every ritual screen, the card, the packet and the seal in the light theme', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'night');
    await test.step('gate', () => expectNoAxeViolations(page));
    await walkCaseScreens(page, async (name) => {
      await test.step(name, async () => {
        await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'night');
        await expectNoAxeViolations(page);
      });
    });
  });

  test('ui-calm-polish R1.4 R1.6: /judge uses the night theme and has no axe violation', async ({
    page,
  }) => {
    await page.goto('/judge');
    await expect(page.getByRole('heading', { name: 'For judges' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await expectNoAxeViolations(page);
    await page.getByRole('link', { name: 'Back to the app' }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'night');
  });
});

test.describe('ui-calm-polish: helpline bar clears content', () => {
  test('ui-calm-polish R4.1 R4.2: at A++ on 360 px, the last control is above the bar and main padding is at least the bar height', async ({
    page,
  }) => {
    await page.goto('/');
    await setSize(page, 'largest');
    await walkCaseScreens(page, async (name) => {
      await test.step(name, async () => {
        const facts = await readBarFacts(page);
        expect(
          facts.lastControlBottom,
          `${name}: last control bottom; ${facts.detail}`,
        ).toBeLessThanOrEqual(facts.barTop);
        expect(
          facts.mainPaddingBottom,
          `${name}: main padding-bottom; ${facts.detail}`,
        ).toBeGreaterThanOrEqual(facts.barHeight);
      });
    });
  });

  test('ui-calm-polish R4.3 R4.4 R4.5: with an input focused the bar is one row and the call link is clickable; it grows back on blur', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await nextStep(page);
    const bar = page.locator('.helpline');
    const dial = bar.locator('a[href="tel:1930"]');
    await expect(bar.getByRole('link', { name: /Report online/ })).toBeVisible();
    // Wait until the bar height stops changing (two equal reads in a row) before it is used as the reference.
    let last = -1;
    await expect
      .poll(async () => {
        const height = Math.round((await bar.boundingBox())?.height ?? 0);
        const stable = height > 0 && height === last;
        last = height;
        return stable;
      })
      .toBe(true);
    const full = await bar.boundingBox();
    expect(full).not.toBeNull();

    await page.locator('#field-amount').focus();
    await expect(page.locator('html')).toHaveAttribute('data-input-focus', /.*/);
    await expect(bar.getByRole('link', { name: /Report online/ })).toBeHidden();
    await expect(dial).toBeVisible();
    await dial.click({ trial: true });
    const hit = await dial.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return top !== null && (top === el || el.contains(top));
    });
    expect(hit).toBe(true);
    await expect
      .poll(async () => (await bar.boundingBox())?.height ?? Number.POSITIVE_INFINITY)
      .toBeLessThan(full?.height ?? 0);
    // The one row holds the call link only: it is as tall as the link plus padding, not two rows.
    await expect
      .poll(async () => {
        const small = (await bar.boundingBox())?.height ?? Number.POSITIVE_INFINITY;
        return small < ((await dial.boundingBox())?.height ?? 0) * 2;
      })
      .toBe(true);

    await page.locator('#field-amount').blur();
    await expect(page.locator('html')).not.toHaveAttribute('data-input-focus', /.*/);
    await expect(bar.getByRole('link', { name: /Report online/ })).toBeVisible();
    await expect
      .poll(async () => Math.round((await bar.boundingBox())?.height ?? 0))
      .toBe(Math.round(full?.height ?? -1));
  });
});

test.describe('ui-calm-polish: compact text-size control', () => {
  async function expectCompact(page: Page): Promise<void> {
    const group = page.getByRole('group', { name: 'Text size' });
    const buttons = group.getByRole('button');
    await expect(buttons).toHaveCount(3);
    const viewport = page.viewportSize();
    expect(viewport).not.toBeNull();
    // Polled until the layout is stable, never a single read (a slower Linux CI run reads half-settled layout).
    await expect
      .poll(async () => {
        const boxes = await buttons.evaluateAll((els) =>
          els.map((el) => {
            const b = el.getBoundingClientRect();
            return { y: b.y, width: b.width, height: b.height };
          }),
        );
        const first = boxes[0]?.y ?? 0;
        return (
          boxes.length === 3 &&
          boxes.every((box) => Math.abs(box.y - first) <= 1 && box.width >= 48 && box.height >= 48)
        );
      })
      .toBe(true);
    await expect
      .poll(async () => (await group.boundingBox())?.height ?? Number.POSITIVE_INFINITY)
      .toBeLessThanOrEqual((viewport?.height ?? 0) * 0.15);
  }

  test('ui-calm-polish R7.1 R7.2 R7.3: at A++ on 360 px the three buttons share one row, are at least 48 by 48 and the group is at most 15% of the viewport', async ({
    page,
  }) => {
    await page.goto('/');
    await setSize(page, 'largest');
    await test.step('gate', () => expectCompact(page));
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await nextStep(page);
    // seal-crack R7.2 (owner approved): the control is on the start screen only, so it is absent on the details step.
    await test.step('details', () => expectNoDisplayControls(page));
  });

  test('ui-calm-polish R7.4 R7.5: the size picked on the start screen shows as pressed there, and a later step keeps it and the typed value', async ({
    page,
  }) => {
    await page.goto('/');
    await setSize(page, 'largest');
    await expect(
      page
        .getByRole('group', { name: 'Text size' })
        .getByRole('button', { name: SIZE_BUTTON.largest, exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Yes, I have' }).click();
    await page.getByRole('button', { name: 'I lost money' }).click();
    await nextStep(page);
    await page.locator('#field-amount').fill('5,000');
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'largest');
    await expect(page.locator('#field-amount')).toHaveValue('5,000');
    await expect(page.getByTestId('ritual-progress')).toHaveText('Step 2 of 6');
  });
});
