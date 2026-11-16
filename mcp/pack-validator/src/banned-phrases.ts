/**
 * Over-claims that user-facing copy must never contain (D114(f), T-160, legal-safety rule 3).
 * One list for the lint_copy tool, the tests and, later, the copy-lint stage (T-117).
 * Matching is case-insensitive and on whole words (see lint-copy.ts).
 */
export const BANNED_PHRASES: readonly string[] = Object.freeze([
  'guaranteed',
  'guarantee',
  'fraud-proof',
  '100% recovery',
  'risk-free',
  'always recover',
  'get your money back',
  'safe now',
]);
