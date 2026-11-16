// golden-hour-ritual task 4.1 (P6, R7.1) and repair wave (review finding 18): static scan for sending code.
// This scan is a first guard and NOT proof of R7.1. It looks for sending constructs (POST, PUT, PATCH, DELETE,
// XMLHttpRequest, sendBeacon, form submit, form with an https action) in a file that also names an official host.
// It misses indirect code (a host built from parts, a request made by a library, a call in another file).
// The scanner is `findSubmitCalls` below, proved on string fixtures first, then run on the real files in
// apps/web/src and, when the folder exists, netlify/functions.
// Assumptions (design is silent):
//  - "together with, or targeting" is read as: the same file holds a sending construct AND names a host.
//    This is deliberately strict; a sending call with no host in the file is allowed (a same-origin call).
//  - cybercrime.gov.in is added to the host list because the rules name it (1930 / cybercrime.gov.in) although
//    it is not in OFFICIAL_DOMAINS. REPORTED to the owner.
//  - The scan leaves out this one test file, because its fixtures hold the patterns on purpose.
//  - Files with the extensions .ts, .tsx, .js, .mjs and .cjs are scanned; node_modules and dist folders are not.
import { OFFICIAL_DOMAINS } from '@clawback/packs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

type Finding = 'fetch-write' | 'xhr' | 'beacon' | 'form-submit' | 'form-action-https';

const SENDERS: readonly (readonly [Finding, RegExp])[] = [
  ['fetch-write', /\bfetch\s*\([\s\S]{0,600}?\bmethod\s*:\s*['"`](?:POST|PUT|PATCH|DELETE)['"`]/i],
  ['xhr', /\bXMLHttpRequest\b/],
  ['beacon', /\bsendBeacon\b/],
  ['form-submit', /\bform\w*\.submit\s*\(|\.requestSubmit\s*\(/],
  ['form-action-https', /<form\b[^>]*\baction\s*=\s*\{?\s*['"`]?\s*https:\/\//i],
];

/** Names of the sending constructs found in `text`, or [] when the text names none of `hosts`. */
function findSubmitCalls(text: string, hosts: readonly string[]): Finding[] {
  const lower = text.toLowerCase();
  if (!hosts.some((h) => lower.includes(h.toLowerCase()))) return [];
  const found: Finding[] = [];
  for (const [name, pattern] of SENDERS) if (pattern.test(text)) found.push(name);
  return found;
}

const HOSTS: readonly string[] = [...OFFICIAL_DOMAINS.map((d) => d.host), 'cybercrime.gov.in'];
const FIXTURE_HOSTS: readonly string[] = ['cybercrime.gov.in', 'examplebank.example'];

test('golden-hour-ritual R7.1: the host list holds the official domains and cybercrime.gov.in', () => {
  expect(HOSTS.length).toBeGreaterThan(OFFICIAL_DOMAINS.length);
  expect(HOSTS).toContain('cybercrime.gov.in');
  expect(HOSTS).toContain('rbi.org.in');
});

test('golden-hour-ritual R7.1: the scanner flags a POST fetch to an official portal', () => {
  const code = "await fetch('https://cybercrime.gov.in/x', { method: 'POST', body: data });";
  expect(findSubmitCalls(code, FIXTURE_HOSTS)).toContain('fetch-write');
  const lowercase = 'fetch("https://cybercrime.gov.in/x", {\n  method: "post",\n})';
  expect(findSubmitCalls(lowercase, FIXTURE_HOSTS)).toContain('fetch-write');
  for (const verb of ['PUT', 'PATCH', 'DELETE']) {
    const c = `fetch(url, { headers: {}, method: '${verb}' }); // https://cybercrime.gov.in`;
    expect(findSubmitCalls(c, FIXTURE_HOSTS)).toContain('fetch-write');
  }
});

test('golden-hour-ritual R7.1: the scanner flags a form whose action is a bank host', () => {
  const jsx =
    '<form method="post" action="https://examplebank.example/pay"><button>Send</button></form>';
  expect(findSubmitCalls(jsx, FIXTURE_HOSTS)).toContain('form-action-https');
  const braces = "<form action={'https://examplebank.example/pay'}>";
  expect(findSubmitCalls(braces, FIXTURE_HOSTS)).toContain('form-action-https');
});

test('golden-hour-ritual R7.1: the scanner flags XMLHttpRequest, sendBeacon and form.submit next to a host', () => {
  expect(findSubmitCalls('new XMLHttpRequest(); // cybercrime.gov.in', FIXTURE_HOSTS)).toContain(
    'xhr',
  );
  expect(
    findSubmitCalls("navigator.sendBeacon('https://cybercrime.gov.in/b', d)", FIXTURE_HOSTS),
  ).toContain('beacon');
  expect(
    findSubmitCalls("const u = 'examplebank.example'; form.submit();", FIXTURE_HOSTS),
  ).toContain('form-submit');
});

test('golden-hour-ritual R7.1: the scanner does not flag a plain link, a tel: link or display text', () => {
  const clean: readonly string[] = [
    '<a href="https://cybercrime.gov.in" rel="noopener">Open the official portal</a>',
    '<a href="tel:1930">Call 1930</a>',
    "const label = 'cybercrime.gov.in';",
    "const text = 'Report at examplebank.example or call your bank.';",
    "window.open('https://cybercrime.gov.in', '_blank');",
    "await fetch('https://cybercrime.gov.in/page');",
    "await fetch('https://cybercrime.gov.in/page', { method: 'GET' });",
    '<form action="/local" method="post"><button>Copy</button></form>',
    '',
  ];
  for (const code of clean) expect(findSubmitCalls(code, FIXTURE_HOSTS)).toEqual([]);
});

test('golden-hour-ritual R7.1: a write call with no official host in the file is not flagged', () => {
  expect(findSubmitCalls("await fetch('/api/health', { method: 'POST' });", FIXTURE_HOSTS)).toEqual(
    [],
  );
  expect(findSubmitCalls('new XMLHttpRequest();', FIXTURE_HOSTS)).toEqual([]);
});

const SCANNED_EXTENSIONS: readonly string[] = ['.ts', '.tsx', '.js', '.mjs', '.cjs'];
const SKIPPED_FOLDERS: readonly string[] = ['node_modules', 'dist'];

function listSources(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_FOLDERS.includes(entry.name)) out.push(...listSources(full));
    } else if (SCANNED_EXTENSIONS.includes(extname(entry.name))) out.push(full);
  }
  return out;
}

function offendersIn(files: readonly string[]): string[] {
  const offenders: string[] = [];
  for (const file of files) {
    const hits = findSubmitCalls(readFileSync(file, 'utf8'), HOSTS);
    if (hits.length > 0) offenders.push(`${file}: ${hits.join(', ')}`);
  }
  return offenders;
}

const HERE = fileURLToPath(import.meta.url);
const SRC_ROOT = resolve(dirname(HERE), '..'); // apps/web/src
const REPO_ROOT = resolve(SRC_ROOT, '..', '..', '..');
const FUNCTIONS_ROOT = join(REPO_ROOT, 'netlify', 'functions');

test('golden-hour-ritual R7.1: no file under apps/web/src sends data while naming an official host', () => {
  const files = listSources(SRC_ROOT).filter((f) => resolve(f) !== resolve(HERE));
  // The scan must really see the app files, or the test would pass for no reason.
  expect(files.length).toBeGreaterThan(0);
  expect(offendersIn(files)).toEqual([]);
});

test('golden-hour-ritual R7.1: no file under netlify/functions sends data while naming an official host', () => {
  // The folder may not exist yet; when it does, it is scanned in the same way.
  if (!existsSync(FUNCTIONS_ROOT)) {
    expect(existsSync(FUNCTIONS_ROOT)).toBe(false);
    return;
  }
  const files = listSources(FUNCTIONS_ROOT);
  expect(offendersIn(files)).toEqual([]);
});
