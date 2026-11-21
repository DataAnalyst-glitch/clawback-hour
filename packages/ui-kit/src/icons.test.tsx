// inclusive-ui R2.8, R5.5 (task 4.1): the ten original inline SVG icons (design 5).
// Assumption: each file `icons/<name>-icon.tsx` exports `<Name>Icon({ size })`; `size` is optional.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { ArrowLeftIcon } from './icons/arrow-left-icon';
import { ArrowRightIcon } from './icons/arrow-right-icon';
import { CheckIcon } from './icons/check-icon';
import { CopyIcon } from './icons/copy-icon';
import { GlobeIcon } from './icons/globe-icon';
import { HomeIcon } from './icons/home-icon';
import { MoonIcon } from './icons/moon-icon';
import { PhoneIcon } from './icons/phone-icon';
import { ShareIcon } from './icons/share-icon';
import { SpeakerIcon } from './icons/speaker-icon';
import { StopIcon } from './icons/stop-icon';

interface IconProps {
  readonly size?: number;
}

const ICONS: readonly (readonly [string, ComponentType<IconProps>])[] = [
  ['phone-icon', PhoneIcon],
  ['globe-icon', GlobeIcon],
  ['speaker-icon', SpeakerIcon],
  ['stop-icon', StopIcon],
  ['share-icon', ShareIcon],
  ['copy-icon', CopyIcon],
  ['check-icon', CheckIcon],
  ['arrow-left-icon', ArrowLeftIcon],
  ['arrow-right-icon', ArrowRightIcon],
  ['moon-icon', MoonIcon],
  // ui-final-polish R1.1 (task 3.1): the top bar Home button added an eleventh icon.
  ['home-icon', HomeIcon],
];

const DIR = fileURLToPath(new URL('./icons', import.meta.url));

test('inclusive-ui R2.8: the icons folder holds exactly the eleven icon files (design 5 plus home)', () => {
  expect(existsSync(DIR)).toBe(true);
  const sources = readdirSync(DIR)
    .filter((n) => n.endsWith('.tsx') && !n.endsWith('.test.tsx'))
    .sort();
  expect(sources).toEqual(ICONS.map(([name]) => `${name}.tsx`).sort());
});

test.each(ICONS)('inclusive-ui R2.8: %s is a hidden decorative inline svg', (_name, Icon) => {
  const markup = renderToStaticMarkup(createElement(Icon, {}));
  expect(markup.startsWith('<svg')).toBe(true);
  expect(markup).toContain('aria-hidden="true"');
  expect(markup).toContain('focusable="false"');
  expect(markup).toContain('viewBox="0 0 24 24"');
  expect(markup).toContain('fill="none"');
  expect(markup).toContain('stroke="currentColor"');
  expect(markup).toContain('stroke-width="2"');
  expect(markup).not.toMatch(/<title/i);
  expect(markup).not.toMatch(/\saria-label=/);
  expect(markup).not.toMatch(/\srole=/);
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toMatch(/<(image|script|foreignObject)\b/i);
  expect(markup).not.toMatch(/\b(href|xlink:href)=/);
});

test.each(ICONS)('inclusive-ui R2.8: %s takes its size from the size prop', (_name, Icon) => {
  const small = renderToStaticMarkup(createElement(Icon, { size: 20 }));
  const large = renderToStaticMarkup(createElement(Icon, { size: 36 }));
  expect(small).not.toBe(large);
  expect(small).toContain('20');
  expect(large).toContain('36');
});

test('inclusive-ui R2.8: the ten icons are ten different shapes', () => {
  const shapes = ICONS.map(([, Icon]) => renderToStaticMarkup(createElement(Icon, {})));
  expect(new Set(shapes).size).toBe(ICONS.length);
});

const BANNED =
  /ghost|skull|blood|candle|demon|spirit|seance|haunted|curse|witch|grave|tomb|dead|death|countdown|urgent/i;

test.each(ICONS)('inclusive-ui R5.5: %s has no spooky word in its file name or source', (name) => {
  expect(BANNED.test(name)).toBe(false);
  const source = readFileSync(join(DIR, `${name}.tsx`), 'utf8');
  expect(BANNED.test(source)).toBe(false);
});
