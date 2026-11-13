// Core error model (foundation R14.2, R14.3). An error carries only a code, an optional event index
// and an optional field path. It never carries a payload value or user text.
export const CORE_ERROR_CODES = [
  'E-EVENT-INVALID',
  'E-EVENT-CONFLICT',
  'E-CHAIN-BROKEN',
  'E-TRANSITION-DENIED',
  'E-CONFIG-INVALID',
] as const;

export type CoreErrorCode = (typeof CORE_ERROR_CODES)[number];

export interface CoreError {
  readonly code: CoreErrorCode;
  readonly index?: number;
  readonly path?: string;
}

/** Builds a frozen CoreError, copying only the allowed fields. */
export function coreError(
  code: CoreErrorCode,
  opts: { readonly index?: number; readonly path?: string } = {},
): CoreError {
  const e: { code: CoreErrorCode; index?: number; path?: string } = { code };
  if (opts.index !== undefined) e.index = opts.index;
  if (opts.path !== undefined) e.path = opts.path;
  return Object.freeze(e);
}
