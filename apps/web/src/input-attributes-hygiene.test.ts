// ui-calm-polish task 1.6 (R8.1, R8.3, R8.4): repo guard for input attributes.
// Every JSX <input> and <textarea> (except checkbox, radio and button inputs) in non-test .tsx files of apps/web/src and
// packages/ui-kit/src carries autoComplete="off" and an inputMode. No type="password" and no id or name that looks
// like an OTP, PIN, CVV or password field (safety rule 1). findInputOffenders is exported so the guard itself is tested.
// This is a text scan, a first guard and not proof. Comments are removed before the scan.
// Expected RED until task 3.x: ack-body.tsx, details-body.tsx and ui-kit field.tsx lack the attributes today.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const SRC = fileURLToPath(new URL('.', import.meta.url));
const UI_KIT_SRC = join(SRC, '..', '..', '..', 'packages', 'ui-kit', 'src');
const SECRET_NAME = /otp|pin|cvv|passw/i;

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

/** The opening tags of `<input` and `<textarea`, read up to the `>` that closes them (braces are skipped). */
function openingTags(source: string): string[] {
  const tags: string[] = [];
  const start = /<(input|textarea)(?=[\s/>])/g;
  for (let m = start.exec(source); m !== null; m = start.exec(source)) {
    let depth = 0;
    let quote = '';
    let i = m.index + 1;
    for (; i < source.length; i += 1) {
      const ch = source.charAt(i);
      if (quote !== '') {
        if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || (ch === "'" && depth === 0)) quote = ch;
      else if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      else if (ch === '>' && depth === 0 && source.charAt(i - 1) !== '=') break;
    }
    tags.push(source.slice(m.index, i + 1));
  }
  return tags;
}

/** Returns one readable offender message per problem found in the source text. Empty when the source is fine. */
export function findInputOffenders(source: string): string[] {
  const text = stripComments(source);
  const offenders: string[] = [];
  if (/type\s*=\s*(\{\s*)?["'`]password["'`]/i.test(text)) offenders.push('type="password"');
  for (const tag of openingTags(text)) {
    const head = tag.slice(0, 40).replace(/\s+/g, ' ');
    if (/\btype\s*=\s*"(checkbox|radio|button)"/.test(tag)) continue;
    if (!/\bautoComplete\s*=\s*"off"/.test(tag))
      offenders.push(`missing autoComplete="off": ${head}`);
    if (!/\binputMode\s*=/.test(tag)) offenders.push(`missing inputMode: ${head}`);
    for (const m of tag.matchAll(/\b(id|name)\s*=\s*("[^"]*"|\{[^}]*\})/g)) {
      if (SECRET_NAME.test(m[2] ?? ''))
        offenders.push(`secret-like ${m[1] ?? 'id'}: ${m[2] ?? ''}`);
    }
  }
  return offenders;
}

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(full));
    else if (/\.tsx$/.test(entry.name) && !/\.(test|spec)\.tsx$/.test(entry.name)) out.push(full);
  }
  return out;
}

const GOOD = `<input id="field-x" type="text" autoComplete="off" inputMode="text" value={v} onChange={(e) => go(e.target.value)} />`;

test('ui-calm-polish R8.4: the helper accepts a correct input and ignores checkbox, radio and button inputs', () => {
  expect(findInputOffenders(GOOD)).toEqual([]);
  expect(findInputOffenders('<input type="checkbox" checked={a} onChange={b} />')).toEqual([]);
  expect(findInputOffenders('<input type="radio" name="r" />')).toEqual([]);
  expect(
    findInputOffenders('<textarea id="d" autoComplete="off" inputMode="text" rows={4} />'),
  ).toEqual([]);
});

test('ui-calm-polish R8.4: the helper reports a missing autoComplete, a missing inputMode and a bad textarea', () => {
  expect(findInputOffenders('<input id="a" type="text" inputMode="text" />')).toHaveLength(1);
  expect(findInputOffenders('<input id="a" type="text" autoComplete="off" />')).toHaveLength(1);
  expect(findInputOffenders('<input id="a" type="text" />')).toHaveLength(2);
  expect(
    findInputOffenders('<textarea id="d" rows={4} onChange={(e) => s(e)}></textarea>'),
  ).toHaveLength(2);
  expect(findInputOffenders('<input autoComplete="on" inputMode="text" />')).toHaveLength(1);
});

test('ui-calm-polish R8.3: the helper reports type="password" and ids or names like otp, pin, cvv, passw', () => {
  expect(
    findInputOffenders('<input type="password" autoComplete="off" inputMode="text" />').length,
  ).toBeGreaterThan(0);
  for (const bad of ['otp', 'Pin', 'card-CVV', 'password', 'passwd']) {
    const id = `<input id="${bad}" autoComplete="off" inputMode="text" />`;
    const name = `<input name="${bad}" autoComplete="off" inputMode="text" />`;
    expect(findInputOffenders(id), id).toHaveLength(1);
    expect(findInputOffenders(name), name).toHaveLength(1);
  }
});

test('ui-calm-polish R8.4: a comment that mentions an input does not count', () => {
  expect(findInputOffenders('// <input id="otp" />\n/* <input type="password" /> */')).toEqual([]);
});

test('ui-calm-polish R8.1 R8.3 R8.4: every text input and textarea in apps/web/src and ui-kit has the attributes and no secret-like name', () => {
  const files = [...sourceFiles(SRC), ...sourceFiles(UI_KIT_SRC)];
  expect(files.length).toBeGreaterThan(0);
  const found: string[] = [];
  for (const file of files) {
    const where = relative(join(SRC, '..', '..', '..'), file).replaceAll('\\', '/');
    for (const offender of findInputOffenders(readFileSync(file, 'utf8'))) {
      found.push(`${where}: ${offender}`);
    }
  }
  expect(found).toEqual([]);
});
