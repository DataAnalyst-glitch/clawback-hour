// golden-hour-ritual R1.1, R1.3 (task 3.3): the active pack and the session settings, built once.
// Today the active country is the first ready one: IN (design C11). The packs are bundled, so this works offline.
import { err, ok, type Result } from '@clawback/core';
import { getPack, listCountries, toMachineConfig, type Pack } from '@clawback/packs';
import type { SessionInit } from './session';

/**
 * inclusive-ui R6.3: the number shown when the India pack itself cannot load, so a failure never leaves a blank
 * screen. It is the same national helpline number as the India pack, kept here only for that failure.
 */
export const FALLBACK_HELPLINE = '1930';

export interface RitualContext {
  readonly pack: Pack;
  readonly init: SessionInit;
}

export function buildContext(): Result<RitualContext, { readonly code: 'E-CONFIG-INVALID' }> {
  const failed = err({ code: 'E-CONFIG-INVALID' } as const);
  const country = listCountries()[0];
  if (country === undefined) return failed;
  const pack = getPack(country);
  if (!pack.ok) return failed;
  const config = toMachineConfig(pack.value);
  if (!config.ok) return failed;
  return ok({
    pack: pack.value,
    init: {
      config: config.value,
      formats: pack.value.refFormats,
      country: pack.value.meta.country,
      packVersion: pack.value.meta.version,
    },
  });
}
