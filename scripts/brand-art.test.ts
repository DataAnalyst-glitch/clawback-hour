// ui-final-polish R5.1 to R5.4, design C5, Property 6: the logo obeys its drawing rules.
// Feature: ui-final-polish, Property 6: The logo obeys its drawing rules.
// Written before scripts/brand-art.mjs exists (expected red). Example tests on pure SVG and HTML text; no browser.
// The PNG files themselves are checked in apps/web/src/brand-files.test.ts.
import { describe, expect, test } from 'vitest';
import {
  COLOURS,
  anyIconSvg,
  brandPlan,
  logoSvg,
  maskableIconSvg,
  shareImageHtml,
} from './brand-art.mjs';

interface PlanEntry {
  readonly file: string;
  readonly width?: number | null;
  readonly height?: number | null;
}

const PRODUCT_NAME = 'Clawback Hour';
const STORY_LINE = 'Calm, step-by-step help for the first hour after a scam payment.';
// Words that promise recovery or call something safe (legal-safety rule 3, safety rule 2).
const PROMISE_WORDS =
  /\b(guarantee[ds]?|guaranteeing|100\s*%|money back|refund(s|ed)?|recover(s|ed|y|ies)?|get(ting)? it back|safe|safely|safety)\b/i;

// design C5 table: the files that brandPlan() lists, with their sizes (SVG files have no fixed pixel size).
const EXPECTED_PNGS: ReadonlyArray<readonly [string, number, number]> = [
  ['favicon-32.png', 32, 32],
  ['icon-192.png', 192, 192],
  ['icon-512.png', 512, 512],
  ['icon-192-maskable.png', 192, 192],
  ['icon-512-maskable.png', 512, 512],
  ['apple-touch-icon.png', 180, 180],
  ['share.png', 1200, 630],
];
const EXPECTED_SVGS = ['logo.svg', 'favicon.svg'];

const plan = (): PlanEntry[] => brandPlan();
const base = (file: string): string => file.replaceAll('\\', '/').split('/').pop() ?? '';

/** The text of one `<g id="...">` group (groups in the logo are not nested inside each other's closing tags). */
function groupText(svg: string, id: string): string[] {
  const out: string[] = [];
  const open = new RegExp(`<g\\b[^>]*\\bid="${id}"[^>]*>`, 'g');
  for (const match of svg.matchAll(open)) {
    const start = match.index + match[0].length;
    let depth = 1;
    let i = start;
    const tag = /<(\/?)g\b[^>]*>/g;
    tag.lastIndex = start;
    for (let m = tag.exec(svg); m !== null; m = tag.exec(svg)) {
      depth += m[1] === '/' ? -1 : 1;
      i = m.index;
      if (depth === 0) break;
    }
    out.push(svg.slice(start, i));
  }
  return out;
}

describe('ui-final-polish R5.1: the logo has only allowed parts', () => {
  const svg = (): string => logoSvg();

  test('ui-final-polish R5.1: logoSvg returns an svg with a 512 viewBox', () => {
    expect(svg()).toMatch(/^\s*<svg\b[^>]*viewBox="0 0 512 512"/);
  });

  test('ui-final-polish R5.1: no text, no gradient, no embedded image', () => {
    expect(svg()).not.toMatch(/<text\b/i);
    expect(svg()).not.toMatch(/gradient/i);
    expect(svg()).not.toMatch(/<image\b/i);
  });

  test('ui-final-polish R5.1: no hand and no ray ids', () => {
    const ids = [...svg().matchAll(/\bid="([^"]*)"/g)].map((m) => m[1] ?? '');
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(id).not.toMatch(/hand|ray/i);
  });

  test('ui-final-polish R5.1: no rounded-square frame (no rect spanning the whole canvas)', () => {
    for (const m of svg().matchAll(/<rect\b[^>]*>/g)) {
      const w = Number(/\bwidth="([\d.]+)"/.exec(m[0])?.[1] ?? '0');
      const h = Number(/\bheight="([\d.]+)"/.exec(m[0])?.[1] ?? '0');
      expect(w >= 500 && h >= 500).toBe(false);
    }
  });

  test('ui-final-polish R5.1: exactly one return-arrow group, in violet', () => {
    const groups = groupText(svg(), 'return-arrow');
    expect(groups).toHaveLength(1);
    const arrow = groups[0] ?? '';
    expect(arrow.toLowerCase()).toContain(COLOURS.violet.toLowerCase());
    // a violet fill (the arrow head) and no other colour inside the group
    expect(arrow).toMatch(new RegExp(`fill="${COLOURS.violet}"`, 'i'));
    const hexes = [...arrow.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(hex).toBe(COLOURS.violet.toLowerCase());
  });

  test('ui-final-polish R5.1: the return arrow is one counter-clockwise arc (sweep-flag 0)', () => {
    const arrow = groupText(svg(), 'return-arrow')[0] ?? '';
    const arcs = [
      ...arrow.matchAll(/\bA\s*[\d.]+[\s,]+[\d.]+[\s,]+-?[\d.]+[\s,]+([01])[\s,]*([01])/g),
    ];
    expect(arcs).toHaveLength(1);
    expect(arcs[0]?.[2]).toBe('0');
  });

  test('ui-final-polish R5.1: the violet appears only inside the return-arrow group', () => {
    const outside = svg().replace(groupText(svg(), 'return-arrow')[0] ?? '', '');
    expect(outside.toLowerCase()).not.toContain(COLOURS.violet.toLowerCase());
  });
});

describe('ui-final-polish R5.1: colours', () => {
  test('ui-final-polish R5.1: COLOURS holds the seven design values', () => {
    expect(COLOURS).toEqual({
      blue: '#1A5A9E',
      white: '#FFFFFF',
      gold: '#F2B84B',
      goldDark: '#B86E00',
      goldRing: '#D98E0B',
      violet: '#5B3FD1',
      paper: '#F3F8FD',
    });
  });

  test('ui-final-polish R5.1: logoSvg uses only COLOURS hex values', () => {
    const allowed = new Set(Object.values(COLOURS).map((c) => c.toLowerCase()));
    const used = [...logoSvg().matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0].toLowerCase());
    expect(used.length).toBeGreaterThan(0);
    for (const hex of used) expect(allowed.has(hex)).toBe(true);
  });
});

describe('ui-final-polish R5.2: stroke widths at 48 px', () => {
  test('ui-final-polish R5.2: every stroke is at least 2 px when the logo is drawn at 48 px', () => {
    const svg = logoSvg();
    const tags = [...svg.matchAll(/<[a-zA-Z][^>]*\bstroke-width="([\d.]+)"[^>]*>/g)];
    expect(tags.length).toBeGreaterThan(0);
    for (const tag of tags) {
      if (/\bid="[^"]*edge[^"]*"/i.test(tag[0])) continue; // the white hairline marked `edge`
      const px = (Number(tag[1]) * 48) / 512;
      expect(px, tag[0]).toBeGreaterThanOrEqual(2);
    }
  });

  test('ui-final-polish R5.2: a stroke hairline is allowed only on an element whose id holds "edge"', () => {
    for (const tag of logoSvg().matchAll(/<[a-zA-Z][^>]*\bstroke-width="([\d.]+)"[^>]*>/g)) {
      const px = (Number(tag[1]) * 48) / 512;
      if (px < 2) expect(tag[0]).toMatch(/\bid="[^"]*edge[^"]*"/i);
    }
  });
});

describe('ui-final-polish R5.3: maskable icon safe zone', () => {
  test('ui-final-polish R5.3: the maskable symbol is scaled to at most 0.8', () => {
    const svg = maskableIconSvg(512);
    const scales = [...svg.matchAll(/scale\(\s*([\d.]+)/g)].map((m) => Number(m[1]));
    expect(scales.length).toBeGreaterThan(0);
    for (const s of scales) expect(s).toBeLessThanOrEqual(0.8);
  });

  test('ui-final-polish R5.3: the maskable icon has a paper background', () => {
    expect(maskableIconSvg(512).toLowerCase()).toContain(COLOURS.paper.toLowerCase());
  });
});

describe('ui-final-polish R5.3 and R5.4: brandPlan lists the files and sizes of design C5', () => {
  test('ui-final-polish R5.3: every PNG of design C5 is in the plan with its size', () => {
    for (const [name, width, height] of EXPECTED_PNGS) {
      const entry = plan().find((e) => base(e.file) === name);
      expect(entry, name).toBeDefined();
      expect(entry?.width, name).toBe(width);
      expect(entry?.height, name).toBe(height);
    }
  });

  test('ui-final-polish R5.1: the two SVG files of design C5 are in the plan', () => {
    for (const name of EXPECTED_SVGS)
      expect(
        plan().some((e) => base(e.file) === name),
        name,
      ).toBe(true);
  });

  test('ui-final-polish R5.3: icon files sit in apps/web/public/icons, the share image in apps/web/public', () => {
    for (const entry of plan()) {
      const file = entry.file.replaceAll('\\', '/');
      if (base(file) === 'share.png') expect(file).toMatch(/apps\/web\/public\/share\.png$/);
      else expect(file).toMatch(/apps\/web\/public\/icons\/[^/]+$/);
    }
  });

  test('ui-final-polish R5.3: the plan has no duplicate file', () => {
    const files = plan().map((e) => e.file);
    expect(new Set(files).size).toBe(files.length);
  });
});

describe('ui-final-polish R5.4: the share image', () => {
  test('ui-final-polish R5.4: shareImageHtml is a 1200 by 630 page', () => {
    const html = shareImageHtml();
    expect(html).toMatch(/1200/);
    expect(html).toMatch(/630/);
  });

  test('ui-final-polish R5.4: it holds the product name and the story line', () => {
    const html = shareImageHtml();
    expect(html).toContain(PRODUCT_NAME);
    expect(html).toContain(STORY_LINE);
  });

  test('ui-final-polish R5.4: it makes no promise of recovery and never says safe', () => {
    const text = shareImageHtml().replace(/<style[\s\S]*?<\/style>/gi, '');
    expect(text).not.toMatch(PROMISE_WORDS);
  });

  test('ui-final-polish R5.4: it shows no phone number, email or identifier', () => {
    const text = shareImageHtml().replace(/<style[\s\S]*?<\/style>/gi, '');
    expect(text).not.toMatch(/\d{10,}/);
    expect(text).not.toMatch(/@[a-z0-9-]+\./i);
  });
});

describe('ui-final-polish R5.1 (fix round, owner decision 7): the rupee mark on the coin', () => {
  test('ui-final-polish R5.1: the coin holds exactly one rupee path in dark amber, drawn as a shape and not as text', () => {
    const coin = groupText(logoSvg(), 'coin')[0] ?? '';
    const paths = [...coin.matchAll(/<path\b[^>]*>/g)];
    expect(paths).toHaveLength(1);
    expect(paths[0]?.[0]).toMatch(new RegExp(`fill="${COLOURS.goldDark}"`, 'i'));
    expect(coin).not.toMatch(/<text\b|₹|&#8377;|&#x20b9;/i);
  });

  test('ui-final-polish R5.1: the rupee path has a top bar, a shorter second bar, a bowl on the right and a diagonal leg', () => {
    const coin = groupText(logoSvg(), 'coin')[0] ?? '';
    const d = /<path\b[^>]*\bd="([^"]+)"/.exec(coin)?.[1] ?? '';
    const parts = d
      .split('Z')
      .map((p) => p.trim())
      .filter((p) => p !== '');
    expect(parts).toHaveLength(4);
    const width = (part: string): number => {
      const m = /^M([\d.]+) [\d.]+H([\d.]+)/.exec(part);
      return Number(m?.[2] ?? 0) - Number(m?.[1] ?? 0);
    };
    // 1 top bar and 2 second bar: horizontal, and the second one is shorter.
    expect(width(parts[0] ?? '')).toBeGreaterThan(0);
    expect(width(parts[1] ?? '')).toBeGreaterThan(0);
    expect(width(parts[1] ?? '')).toBeLessThan(width(parts[0] ?? ''));
    // 3 bowl: a curve that starts at the top bar and ends at the second bar.
    // No \b: it never matches between a digit and the command letter ("102C290").
    expect(parts[2]).toMatch(/C/);
    // 4 leg: a line that ends further right and lower than it starts.
    const leg = /^M([\d.]+) ([\d.]+)H[\d.]+L([\d.]+) ([\d.]+)/.exec(parts[3] ?? '');
    expect(leg).not.toBeNull();
    expect(Number(leg?.[3])).toBeGreaterThan(Number(leg?.[1]));
    expect(Number(leg?.[4])).toBeGreaterThan(Number(leg?.[2]));
  });

  test('ui-final-polish R5.1: every icon source draws the same rupee path as the logo', () => {
    const rupee = /<path\b[^>]*\bid="rupee"[^>]*>/.exec(logoSvg())?.[0] ?? '';
    expect(rupee).not.toBe('');
    for (const svg of [anyIconSvg(192), maskableIconSvg(192), shareImageHtml()])
      expect(svg).toContain(rupee);
  });
});
