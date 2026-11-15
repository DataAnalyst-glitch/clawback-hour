import { err, type Result } from '@clawback/core';
import gbPack from '../gb.json';
import inPack from '../in.json';
import usPack from '../us.json';
import type { CountryCode, Pack, PackIssue } from './pack-types';
import { validatePack } from './validate-pack';

export const REGISTRY_FILES: readonly string[] = ['in.json', 'us.json', 'gb.json'];

// Registry order. Adding a country: one new xx.json, one import and one entry here, plus its file name above.
const BUNDLED: readonly (readonly [CountryCode, unknown])[] = [
  ['IN', inPack],
  ['US', usPack],
  ['GB', gbPack],
];

export function getPack(code: CountryCode): Result<Pack, readonly PackIssue[]> {
  const entry = BUNDLED.find(([c]) => c === code);
  if (entry === undefined) return err([{ code: 'GATE-PACK', rule: 'PACK-SHAPE-1', path: '' }]);
  return validatePack(entry[1], { mode: 'build' });
}

export function listCountries(): readonly CountryCode[] {
  const out: CountryCode[] = [];
  for (const [code] of BUNDLED) {
    const r = getPack(code);
    if (r.ok && r.value.meta.status === 'ready') out.push(code);
  }
  return out;
}
