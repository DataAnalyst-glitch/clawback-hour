// judge-board R4.1 to R4.3, R4.5 (task 4.1): the validator result of the three bundled packs, one row each.
// A row holds codes only, never a pack value. Pure.
import { getPack, type CountryCode } from '@clawback/packs';

export interface PackRow {
  readonly country: CountryCode;
  readonly ok: boolean;
  /** The pack status when valid, else null. */
  readonly status: 'ready' | 'draft' | null;
  /** Each issue rule once, in the order first seen. Empty when valid. */
  readonly rules: readonly string[];
}

const ORDER: readonly CountryCode[] = ['IN', 'GB', 'US'];

export function checkBundledPacks(): readonly PackRow[] {
  return ORDER.map((country): PackRow => {
    const loaded = getPack(country);
    if (loaded.ok) return { country, ok: true, status: loaded.value.meta.status, rules: [] };
    return {
      country,
      ok: false,
      status: null,
      rules: [...new Set(loaded.error.map((issue) => issue.rule))],
    };
  });
}
