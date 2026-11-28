// smoke-fixes R4.2, R4.5, R4.6 (D144 c): the update banner. No DOM library exists here, so the markup is rendered to a
// string and the button's click handler is read from the element the view returns.
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CATALOGS } from './i18n/catalogs';
import { createTranslator } from './i18n/translate';
import { UpdateBanner, UpdateBannerView } from './update-banner';
import { createUpdateStore } from './update-ready';

const en = createTranslator(CATALOGS, 'en');
const te = createTranslator(CATALOGS, 'te');

test('smoke-fixes R4.2: with no new version waiting the banner shows nothing', () => {
  const store = createUpdateStore();
  expect(renderToStaticMarkup(<UpdateBanner t={en} store={store} />)).toBe('');
});

test('smoke-fixes R4.2: with a new version waiting the banner shows the message and a Reload button', () => {
  const store = createUpdateStore();
  store.markReady({ postMessage: () => undefined });
  const markup = renderToStaticMarkup(<UpdateBanner t={en} store={store} />);
  expect(markup).toContain('A new version is ready');
  expect(markup).toMatch(/<button[^>]*>Reload<\/button>/);
});

test('smoke-fixes R4.3: the Reload button calls the handler it is given, and nothing else runs on render', () => {
  let taps = 0;
  const view = UpdateBannerView({
    t: en,
    onReload: () => {
      taps += 1;
    },
  });
  expect(taps).toBe(0);
  const children = (view.props as { children: { type: string; props: { onClick?: () => void } }[] })
    .children;
  const button = children.find((child) => child.type === 'button');
  expect(button).toBeDefined();
  button?.props.onClick?.();
  expect(taps).toBe(1);
});

test('smoke-fixes R4.6: the strings exist in en and te, and the Telugu differs from the English', () => {
  for (const key of ['app.update.message', 'app.update.reload']) {
    expect(CATALOGS.en[key], key).toBeDefined();
    expect(CATALOGS.te[key], key).toBeDefined();
    expect(CATALOGS.te[key]).not.toBe(CATALOGS.en[key]);
  }
  const store = createUpdateStore();
  store.markReady({ postMessage: () => undefined });
  expect(renderToStaticMarkup(<UpdateBanner t={te} store={store} />)).toContain(
    CATALOGS.te['app.update.message'],
  );
});

test('smoke-fixes R4.5: the banner has no fear or countdown words and no all-caps text', () => {
  for (const locale of ['en', 'te'] as const) {
    for (const key of ['app.update.message', 'app.update.reload']) {
      const text = CATALOGS[locale][key] ?? '';
      expect(text).not.toMatch(/urgent|hurry|now!|expire|last chance|danger|warning|\bsafe\b/i);
      expect(text).not.toMatch(/!/);
      expect(text === text.toUpperCase() && /[A-Z]/.test(text)).toBe(false);
    }
  }
});

test('smoke-fixes R4.5: the banner uses existing classes only, and the source holds no colour value', () => {
  const source = readFileSync(new URL('./update-banner.tsx', import.meta.url), 'utf8');
  expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(|style=/);
  const markup = renderToStaticMarkup(UpdateBannerView({ t: en, onReload: () => undefined }));
  expect(markup).toContain('class="notice-box"');
  expect(markup).toContain('class="button button-secondary"');
});

test('smoke-fixes R4.5: the banner sits above the footer and is not inside the helpline bar', () => {
  const app = readFileSync(new URL('./app.tsx', import.meta.url), 'utf8');
  const banner = app.indexOf('<UpdateBanner');
  expect(banner).toBeGreaterThan(-1);
  expect(banner).toBeLessThan(app.indexOf('<footer>'));
  expect(app.indexOf('<HelplineBar')).toBeLessThan(banner);
});
