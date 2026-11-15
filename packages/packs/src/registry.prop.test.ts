// country-packs registry (task 5.1), written before the code. NOT RUN when written: expected RED.
// Signatures followed: REGISTRY_FILES: readonly string[] (file names such as 'in.json');
// getPack(code): Result<Pack, readonly PackIssue[]>; listCountries(): readonly CountryCode[].
// (The stub in the repo still has PACKS and getPack returning Pack | undefined; the listed signature wins.)
//
// RED UNTIL TASK 6.1: every test here reads data files (in.json, us.json, gb.json) that still use the old
// shape. They only go green when 6.1 migrates the data to schema v1 and the registry exists.
//
// Adding a country means one new file `xx.json` plus one registry entry; no other code change (R6.1, R6.2).
// The folder comparison below is the test that enforces it.
//
// The draft filter (R6.3) is not exported as a pure helper, so it is tested through the registered packs:
// a pack with status 'draft' (the US pack after 6.1) must be absent from listCountries().
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import type { CountryCode } from './pack-types';
import { REGISTRY_FILES, getPack, listCountries } from './registry';
import { validatePack } from './validate-pack';

const PACKS_DIR = fileURLToPath(new URL('../', import.meta.url));
const FILE_NAME = /^[a-z]{2}\.json$/;

function codeOf(file: string): CountryCode {
  return file.slice(0, 2).toUpperCase() as CountryCode;
}

test('country-packs R6.2: REGISTRY_FILES equals the set of two-letter json files in packages/packs', () => {
  const onDisk = readdirSync(PACKS_DIR).filter((f) => FILE_NAME.test(f));
  expect(onDisk.length).toBeGreaterThan(0);
  expect([...new Set(REGISTRY_FILES)].sort()).toEqual([...onDisk].sort());
  expect(new Set(REGISTRY_FILES).size).toBe(REGISTRY_FILES.length); // no duplicates
});

test('country-packs R6.2: every registry entry has the file shape xx.json', () => {
  for (const f of REGISTRY_FILES) expect(FILE_NAME.test(f)).toBe(true);
});

test('country-packs R6.1: every registered code returns a pack that passes validatePack in build mode', () => {
  for (const file of REGISTRY_FILES) {
    const code = codeOf(file);
    const r = getPack(code);
    if (!r.ok)
      throw new Error(
        `getPack(${code}) failed: ${r.error.map((i) => `${i.rule}@${i.path}`).join(',')}`,
      );
    expect(r.value.meta.country).toBe(code); // the file code equals meta.country
    const v = validatePack(JSON.parse(JSON.stringify(r.value)) as unknown, { mode: 'build' });
    if (!v.ok)
      throw new Error(
        `validatePack(${code}) failed: ${v.error.map((i) => `${i.rule}@${i.path}`).join(',')}`,
      );
  }
});

test('country-packs R6.3: listCountries contains every ready pack and never a draft pack', () => {
  const listed = listCountries();
  const ready: CountryCode[] = [];
  const draft: CountryCode[] = [];
  for (const file of REGISTRY_FILES) {
    const code = codeOf(file);
    const r = getPack(code);
    if (!r.ok) throw new Error(`getPack(${code}) failed`);
    (r.value.meta.status === 'ready' ? ready : draft).push(code);
  }
  for (const code of ready) expect(listed).toContain(code);
  for (const code of draft) expect(listed).not.toContain(code);
  expect([...listed].sort()).toEqual([...ready].sort()); // nothing else is listed
  expect(new Set(listed).size).toBe(listed.length);
});

test('country-packs R6.3: at least one registered pack is ready, so the app always has a country to show', () => {
  expect(listCountries().length).toBeGreaterThan(0);
});
