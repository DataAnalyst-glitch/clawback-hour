// golden-hour-ritual R1.2 (design C1, O-4): which screen a step uses. The pack gives no screen kind, so this app
// table is keyed by step id, and any other id uses the generic screen. Pure; no React.
export const SCREEN_KINDS = [
  'generic',
  'details',
  'confirm',
  'teleprompter',
  'acknowledgement',
  'portal',
] as const;
export type ScreenKind = (typeof SCREEN_KINDS)[number];

const TABLE: Readonly<Record<string, ScreenKind>> = {
  evidence: 'details',
  confirm: 'confirm',
  'call-1930': 'teleprompter',
  'save-ack': 'acknowledgement',
  'portal-complaint': 'portal',
};

export function screenKindOf(stepId: string): ScreenKind {
  return Object.hasOwn(TABLE, stepId) ? (TABLE[stepId] ?? 'generic') : 'generic';
}
