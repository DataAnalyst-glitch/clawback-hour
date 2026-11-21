// ui-final-polish R1.1 to R1.3, R1.6 (task 3.1): the pure model of the top app bar. No I/O. Total over edge values.

export type BarScreen =
  | { kind: 'gate' }
  | { kind: 'resume' }
  | { kind: 'step'; index: number; total: number }
  | { kind: 'finale' }
  | { kind: 'card' }
  | { kind: 'packet' }
  | { kind: 'seal' }
  | { kind: 'check' }
  | { kind: 'preview' };

export interface BarModel {
  readonly labelKey: string;
  readonly labelValues: { current?: number; total?: number };
  readonly showBack: boolean;
}

export type HomeTarget = 'resume' | 'start';

const LABEL_KEYS = {
  gate: 'nav.bar.start',
  resume: 'nav.bar.resume',
  step: 'nav.bar.step',
  finale: 'nav.bar.finale',
  card: 'nav.bar.card',
  packet: 'nav.bar.packet',
  seal: 'nav.bar.seal',
  check: 'nav.bar.check',
  preview: 'nav.bar.preview',
} as const;

function stepValues(index: number, total: number): { current: number; total: number } {
  if (!Number.isFinite(index) || !Number.isFinite(total) || index < 0 || total < 0) {
    return { current: 1, total: 1 };
  }
  const shownTotal = Math.max(Math.floor(total), 1);
  const current = Math.min(Math.max(Math.floor(index) + 1, 1), shownTotal);
  return { current, total: shownTotal };
}

export function barModel(screen: BarScreen): BarModel {
  const kind = screen.kind;
  const showBack = kind !== 'gate' && kind !== 'resume';
  if (kind === 'step') {
    return {
      labelKey: LABEL_KEYS.step,
      labelValues: stepValues(screen.index, screen.total),
      showBack,
    };
  }
  return { labelKey: LABEL_KEYS[kind], labelValues: {}, showBack };
}

export function homePlan(caseSaved: boolean): HomeTarget {
  return caseSaved ? 'resume' : 'start';
}
