// Shared fast-check settings (foundation R2.2, R11.7).
// FC_NUM_RUNS sets the run count (default 100). FC_SEED replays a failure.
import { VerbosityLevel, type Parameters } from 'fast-check';

export function parseRuns(raw: string | undefined): number {
  if (raw === undefined || raw === '') return 100;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : 100;
}

export function parseSeed(raw: string | undefined): number | undefined {
  if (raw === undefined || raw === '') return undefined;
  const n = Number(raw);
  return Number.isSafeInteger(n) ? n : undefined;
}

export function fcConfig<T = unknown>(extra: Parameters<T> = {}): Parameters<T> {
  const seed = parseSeed(process.env['FC_SEED']);
  const base: Parameters<T> = {
    numRuns: parseRuns(process.env['FC_NUM_RUNS']),
    verbose: VerbosityLevel.Verbose,
  };
  return seed === undefined ? { ...base, ...extra } : { ...base, seed, ...extra };
}
