// ui-final-polish R5.3 and R5.5, design C5: the brand files exist with the right sizes, the page head and the
// manifest name them, and the share image is not precached. Expected red until the owner has run
// `node scripts/make-brand.mjs` and the meta, manifest and workbox edits of task 3.4 are in.
// Reads files only; nothing is built.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { brandPlan } from '../../../scripts/brand-art.mjs';

interface PlanEntry {
  readonly file: string;
  readonly width?: number | null;
  readonly height?: number | null;
}

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const WEB = join(ROOT, 'apps', 'web');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const plan = (): PlanEntry[] => brandPlan();
const pngs = (): PlanEntry[] => plan().filter((e) => e.file.toLowerCase().endsWith('.png'));

function pngSize(path: string): { signatureOk: boolean; width: number; height: number } {
  const bytes = readFileSync(path);
  return {
    signatureOk: bytes.subarray(0, 8).equals(PNG_SIGNATURE),
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  };
}

describe('ui-final-polish R5.3: the PNG files of brandPlan exist with the right size', () => {
  test('ui-final-polish R5.3: the plan lists PNG files', () => {
    expect(pngs().length).toBeGreaterThanOrEqual(7);
  });

  test('ui-final-polish R5.3: each PNG exists, is a PNG, and has the planned width and height', () => {
    for (const entry of pngs()) {
      const path = join(ROOT, entry.file);
      expect(existsSync(path), entry.file).toBe(true);
      const size = pngSize(path);
      expect(size.signatureOk, entry.file).toBe(true);
      expect(size.width, entry.file).toBe(entry.width);
      expect(size.height, entry.file).toBe(entry.height);
    }
  });

  test('ui-final-polish R5.4: the share image is 1200 by 630', () => {
    const path = join(WEB, 'public', 'share.png');
    expect(existsSync(path)).toBe(true);
    const size = pngSize(path);
    expect(size.width).toBe(1200);
    expect(size.height).toBe(630);
  });

  test('ui-final-polish R5.1: the logo and favicon SVG files exist', () => {
    expect(existsSync(join(WEB, 'public', 'icons', 'logo.svg'))).toBe(true);
    expect(existsSync(join(WEB, 'public', 'icons', 'favicon.svg'))).toBe(true);
  });
});

const html = (): string => readFileSync(join(WEB, 'index.html'), 'utf8');

/** Every <meta> and <link> tag of the page head as a map of its attributes. */
function tags(source: string, name: 'meta' | 'link'): Array<Record<string, string>> {
  return [...source.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'gi'))].map((m) => {
    const attrs: Record<string, string> = {};
    for (const a of (m[1] ?? '').matchAll(/([a-zA-Z:-]+)\s*=\s*"([^"]*)"/g))
      attrs[(a[1] ?? '').toLowerCase()] = a[2] ?? '';
    return attrs;
  });
}

function metaContent(key: string): string | undefined {
  return tags(html(), 'meta').find((t) => t.property === key || t.name === key)?.content;
}

describe('ui-final-polish R5.5: index.html favicon links', () => {
  test('ui-final-polish R5.5: an SVG favicon link', () => {
    const link = tags(html(), 'link').find((t) => t.rel === 'icon' && t.type === 'image/svg+xml');
    expect(link?.href).toBe('/icons/favicon.svg');
  });

  test('ui-final-polish R5.5: a 32 px PNG favicon link', () => {
    const link = tags(html(), 'link').find((t) => t.rel === 'icon' && t.type === 'image/png');
    expect(link?.href).toBe('/icons/favicon-32.png');
  });

  test('ui-final-polish R5.5: an apple-touch-icon link to the 180 px file', () => {
    const link = tags(html(), 'link').find((t) => t.rel === 'apple-touch-icon');
    expect(link?.href).toBe('/icons/apple-touch-icon.png');
  });
});

describe('ui-final-polish R5.5: index.html Open Graph and Twitter tags', () => {
  const REQUIRED_OG = [
    'og:type',
    'og:site_name',
    'og:title',
    'og:description',
    'og:image',
    'og:image:width',
    'og:image:height',
    'og:image:alt',
  ];
  const REQUIRED_TWITTER = [
    'twitter:card',
    'twitter:title',
    'twitter:description',
    'twitter:image',
    'twitter:image:alt',
  ];

  test('ui-final-polish R5.5: every Open Graph tag of design C5 is present and not empty', () => {
    for (const key of REQUIRED_OG) expect(metaContent(key)?.trim(), key).toBeTruthy();
  });

  test('ui-final-polish R5.5: every Twitter tag of design C5 is present and not empty', () => {
    for (const key of REQUIRED_TWITTER) expect(metaContent(key)?.trim(), key).toBeTruthy();
  });

  test('ui-final-polish R5.4: the image is 1200 by 630 and the card is summary_large_image', () => {
    expect(metaContent('og:image:width')).toBe('1200');
    expect(metaContent('og:image:height')).toBe('630');
    expect(metaContent('twitter:card')).toBe('summary_large_image');
  });

  test('ui-final-polish R5.4: both image tags name share.png', () => {
    expect(metaContent('og:image')).toMatch(/share\.png$/);
    expect(metaContent('twitter:image')).toMatch(/share\.png$/);
  });

  test('ui-final-polish R5.4: the meta text makes no promise of recovery and never says safe', () => {
    const words = /\b(guarantee[ds]?|100\s*%|money back|refund(s|ed)?|recover(s|ed|y)?|safe)\b/i;
    for (const key of [
      'og:title',
      'og:description',
      'og:image:alt',
      'twitter:title',
      'twitter:description',
      'twitter:image:alt',
    ])
      expect(metaContent(key) ?? '', key).not.toMatch(words);
  });
});

describe('ui-final-polish R5.5: the manifest in vite.config.ts', () => {
  const source = (): string => readFileSync(join(WEB, 'vite.config.ts'), 'utf8');

  interface ManifestIcon {
    src: string;
    sizes: string;
    purpose: string;
  }

  function icons(): ManifestIcon[] {
    const block = /manifest:\s*\{[\s\S]*?\n {6}\},/.exec(source())?.[0] ?? source();
    return [...block.matchAll(/\{[^{}]*\bsrc:[^{}]*\}/g)].map((m) => {
      const o = m[0];
      return {
        src: /src:\s*['"]([^'"]+)['"]/.exec(o)?.[1] ?? '',
        sizes: /sizes:\s*['"]([^'"]+)['"]/.exec(o)?.[1] ?? '',
        purpose: /purpose:\s*['"]([^'"]+)['"]/.exec(o)?.[1] ?? 'any',
      };
    });
  }

  for (const size of [192, 512]) {
    for (const purpose of ['any', 'maskable']) {
      test(`ui-final-polish R5.5: the manifest lists a ${String(size)} px ${purpose} icon`, () => {
        const wanted = `${String(size)}x${String(size)}`;
        const found = icons().find(
          (i) => i.sizes === wanted && i.purpose === purpose && i.src.endsWith('.png'),
        );
        expect(found).toBeDefined();
        if (purpose === 'maskable') expect(found?.src).toContain('maskable');
        else expect(found?.src).not.toContain('maskable');
      });
    }
  }

  test('ui-final-polish R5.5: every manifest icon file exists in the plan', () => {
    const planned = plan().map((e) => e.file.replaceAll('\\', '/').split('/').pop());
    for (const icon of icons()) expect(planned, icon.src).toContain(icon.src.split('/').pop());
  });

  test('ui-final-polish R5.5: the manifest has a description', () => {
    expect(source()).toMatch(/manifest:\s*\{[\s\S]*?description:\s*['"][^'"]+['"]/);
  });

  test('ui-final-polish R5.5: includeAssets covers the SVG icons', () => {
    expect(source()).toMatch(/includeAssets:\s*\[[^\]]*icons\/\*\.svg/);
  });

  test('ui-final-polish R5.4: share.png is in the workbox globIgnores, so it is not precached', () => {
    expect(source()).toMatch(/globIgnores:\s*\[[^\]]*share\.png/);
  });
});
