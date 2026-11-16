// hero-path R1.3, R1.4: the five red-flag rules of the Pause Check and the verdict from the ticked ids.
// Pure: no I/O, no clock, no randomness. Unknown entries are ignored.
export const PAUSE_RULES = ['PG-1', 'PG-2', 'PG-3', 'PG-4', 'PG-5'] as const;

export type PauseRuleId = (typeof PAUSE_RULES)[number];

export type PauseVerdict =
  { readonly kind: 'stop'; readonly ids: readonly PauseRuleId[] } | { readonly kind: 'no-pattern' };

export function pauseVerdict(ticked: readonly unknown[]): PauseVerdict {
  const ids = PAUSE_RULES.filter((rule) => ticked.some((entry) => entry === rule));
  return ids.length === 0 ? { kind: 'no-pattern' } : { kind: 'stop', ids };
}
