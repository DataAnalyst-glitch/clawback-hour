// evidence-extractor R9.2, D68 (T-074): every failure of the Firebase path becomes one existing manual-path code,
// so the person always gets the calm message and the manual form. Pure. No new code was needed.
// Error names are from firebase/ai 13.4.0 (AIError.code is the bare AIErrorCode, for example 'fetch-error';
// customErrorData.status is the HTTP status) and from firebase/app-check (codes start with 'appCheck/').
import type { ManualCode } from '../ritual/extraction-port';

/** AIErrorCode values that mean the AI cannot be used here at all (setup, support or on-device availability). */
const UNAVAILABLE = new Set([
  'api-not-enabled',
  'unsupported',
  'no-api-key',
  'no-app-id',
  'no-project-id',
  'no-model',
  'already-initialized',
  'invalid-schema',
  'session-closed',
]);

/** AIErrorCode values that mean the answer could not be used. */
const INVALID = new Set([
  'response-error',
  'parse-failed',
  'invalid-content',
  'request-error',
  'error',
]);

function field(value: unknown, key: string): unknown {
  if (typeof value !== 'object' || value === null) return undefined;
  try {
    return Reflect.get(value, key);
  } catch {
    // A getter threw: treated as a missing field, so the error falls through to E-AI-INVALID.
    return undefined;
  }
}

export function mapFirebaseError(error: unknown, online: boolean): ManualCode {
  if (!online) return 'E-OFFLINE';
  if (field(error, 'name') === 'AbortError') return 'E-AI-TIMEOUT';
  const status = field(field(error, 'customErrorData'), 'status');
  if (status === 429) return 'E-RATE-LIMIT';
  if (status === 401 || status === 403) return 'E-KILL-SWITCH';
  const code = field(error, 'code');
  if (typeof code !== 'string') return 'E-AI-INVALID';
  if (code.startsWith('appCheck/')) return 'E-KILL-SWITCH';
  if (code === 'fetch-error') return 'E-OFFLINE';
  if (UNAVAILABLE.has(code)) return 'E-KILL-SWITCH';
  if (INVALID.has(code)) return 'E-AI-INVALID';
  return 'E-AI-INVALID';
}
