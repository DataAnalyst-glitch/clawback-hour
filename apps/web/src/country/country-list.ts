// hero-path R2.1, R2.2: the picker options. A country is full flow only when core lists it as ready.
import { listCountries, type CountryCode } from '@clawback/packs';

export interface CountryOption {
  readonly code: CountryCode;
  readonly full: boolean;
}

const ORDER: readonly CountryCode[] = ['IN', 'GB', 'US'];

export function countryOptions(): readonly CountryOption[] {
  const full = listCountries();
  return ORDER.map((code) => ({ code, full: full.includes(code) }));
}
