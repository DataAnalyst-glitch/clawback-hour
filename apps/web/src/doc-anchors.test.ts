// submission-docs R15.1 (task 24.1): every `#anchor` link in README.md and JUDGES.md matches a real heading slug
// in its target file (GitHub slug rules). External URLs are skipped. Reads only the two docs and the markdown files
// they link to with an anchor.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const root = new URL('../../../', import.meta.url);
const readDoc = (path: string): string => readFileSync(new URL(path, root), 'utf8');

/** GitHub-style slug for one heading text. */
export function slugify(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, '')
    .replace(/ /g, '-');
}

/** Lines of a markdown file that sit outside code fences. */
function outsideFences(markdown: string): string[] {
  const kept: string[] = [];
  let fence: string | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1] ?? '';
    if (fence === null) {
      if (marker !== '') {
        fence = marker;
        continue;
      }
      kept.push(line);
    } else if (
      marker !== '' &&
      marker.charAt(0) === fence.charAt(0) &&
      marker.length >= fence.length
    ) {
      fence = null;
    }
  }
  return kept;
}

/** Heading slugs of a markdown file; duplicates get -1, -2 suffixes. */
export function headingSlugs(markdown: string): string[] {
  const seen = new Map<string, number>();
  const slugs: string[] = [];
  for (const line of outsideFences(markdown)) {
    const match = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/.exec(line);
    if (!match) continue;
    const base = slugify(match[1] ?? '');
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    slugs.push(count === 0 ? base : `${base}-${String(count)}`);
  }
  return slugs;
}

type AnchorLink = { file: string; target: string; anchor: string };

/** Anchor links of a markdown file (outside code fences and inline code), external URLs skipped. */
export function anchorLinks(file: string, markdown: string): AnchorLink[] {
  const links: AnchorLink[] = [];
  for (const line of outsideFences(markdown)) {
    const text = line.replace(/`[^`]*`/g, '');
    for (const match of text.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      const href = match[1] ?? '';
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) continue;
      const hash = href.indexOf('#');
      if (hash < 0) continue;
      const path = href.slice(0, hash);
      links.push({ file, target: path === '' ? file : path, anchor: href.slice(hash + 1) });
    }
  }
  return links;
}

const DOCS = ['README.md', 'JUDGES.md'] as const;
const cache = new Map<string, string[]>();
const slugsOf = (path: string): string[] => {
  let slugs = cache.get(path);
  if (!slugs) {
    slugs = headingSlugs(readDoc(path));
    cache.set(path, slugs);
  }
  return slugs;
};

test('submission-docs R15.1: slug rules match the fixed examples', () => {
  const examples: Array<[string, string]> = [
    ['Engineering depth', 'engineering-depth'],
    ['The problem', 'the-problem'],
    ["The judges' questions, answered", 'the-judges-questions-answered'],
    ['For judges: 2-minute path', 'for-judges-2-minute-path'],
    ['Kiro impact ledger', 'kiro-impact-ledger'],
    ['`npm run check` gate', 'npm-run-check-gate'],
    ['A [link](x.md) title', 'a-link-title'],
    ['Done (v2) & more', 'done-v2--more'],
  ];
  for (const [heading, slug] of examples) expect(slugify(heading)).toBe(slug);
});

test('submission-docs R15.1: duplicate headings get -1, -2 suffixes and fenced headings are ignored', () => {
  const markdown = [
    '# Scope',
    '## Scope',
    '```',
    '# Hidden',
    '```',
    '### Scope',
    '~~~',
    '## Also hidden',
    '~~~',
    '## Other',
  ].join('\n');
  expect(headingSlugs(markdown)).toEqual(['scope', 'scope-1', 'scope-2', 'other']);
});

test('submission-docs R15.1: external URLs and links inside code are not checked', () => {
  const markdown = [
    '[a](https://example.org/x#y) [b](#here) [c](docs/A.md#there) [d](mailto:a@b.c)',
    '`[e](#code)`',
    '```',
    '[f](#fenced)',
    '```',
  ].join('\n');
  expect(anchorLinks('README.md', markdown)).toEqual([
    { file: 'README.md', target: 'README.md', anchor: 'here' },
    { file: 'README.md', target: 'docs/A.md', anchor: 'there' },
  ]);
});

for (const doc of DOCS) {
  test(`submission-docs R15.1: every anchor link in ${doc} matches a heading slug in its target file`, () => {
    const links = anchorLinks(doc, readDoc(doc));
    const broken = links
      .filter((link) => link.anchor === '' || !slugsOf(link.target).includes(link.anchor))
      .map((link) => `${link.file} -> ${link.target}#${link.anchor}`);
    expect(broken).toEqual([]);
  });
}

test('submission-docs R15.1: past broken anchors must not return', () => {
  const judges = readDoc('JUDGES.md');
  expect(judges).not.toContain('README.md#the-problem-in-30-seconds');
  expect(judges).not.toContain('README.md#proof-table');
  const readmeSlugs = slugsOf('README.md');
  expect(readmeSlugs).toContain('the-problem');
  expect(readmeSlugs).toContain('engineering-depth');
  const judgeLinks = anchorLinks('JUDGES.md', judges).map(
    (link) => `${link.target}#${link.anchor}`,
  );
  expect(judgeLinks).toContain('README.md#the-problem');
  expect(judgeLinks).toContain('README.md#engineering-depth');
});
