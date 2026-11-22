// golden-hour-ritual R2.3, reliability rule 3 (task 3.2): an error code maps to the key of a calm message.
// An unknown code, including any core code, uses the generic message. A raw error is never shown.
const SHOWN_CODES: readonly string[] = [
  'E-VALIDATION',
  'E-TRANSITION-DENIED',
  'E-STORAGE',
  'E-AI-TIMEOUT',
  'E-AI-INVALID',
  'E-KILL-SWITCH',
  'E-RATE-LIMIT',
  'E-OFFLINE',
  'E-AI-NO-DEVICE',
];

export function errorMessageKey(code: string): string {
  return SHOWN_CODES.includes(code) ? `ritual.error.${code}` : 'ritual.error.generic';
}
