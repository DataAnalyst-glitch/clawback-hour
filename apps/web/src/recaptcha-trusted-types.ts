// T-074 (19 Nov 2026, live test finding 2): reCAPTCHA Enterprise sets script src with a plain string inside
// enterprise.js, which a page that requires Trusted Types refuses ("This document requires 'TrustedScriptURL'
// assignment"). A Trusted Types policy named "default" is called by the browser for such plain-string
// assignments. This one lets through only script URLs under the two reCAPTCHA prefixes and refuses everything
// else, including any HTML or script from strings. It is created by the lazy Firebase chunk (ai/firebase-runtime.ts),
// before App Check starts, so pages that never use the helper never have it. It lives next to trusted-types.ts,
// outside apps/web/src/ai, because that folder may hold no web address (ai-hygiene.test.ts). Tests: web-weaver.
export const DEFAULT_POLICY_NAME = 'default';

/** Exact prefixes from the reCAPTCHA FAQ "CSP" answer (the same values as script-src in security-headers.mjs). */
export const RECAPTCHA_SCRIPT_PREFIXES = [
  'https://www.google.com/recaptcha/',
  'https://www.gstatic.com/recaptcha/',
] as const;

export interface DefaultPolicyRules {
  createHTML(input: string): string;
  createScript(input: string): string;
  createScriptURL(input: string): string;
}

function startsWithPrefix(value: string): boolean {
  return RECAPTCHA_SCRIPT_PREFIXES.some((prefix) => value.startsWith(prefix));
}

/** True only when the text and its parsed, normalised form both start with one of the exact prefixes. */
export function isRecaptchaScriptUrl(input: string): boolean {
  if (!startsWithPrefix(input)) return false;
  let href: string;
  try {
    href = new URL(input).href;
  } catch {
    // Not a URL: refused like any other value.
    return false;
  }
  return startsWithPrefix(href);
}

export function defaultPolicyRules(): DefaultPolicyRules {
  return {
    createHTML: () => {
      throw new TypeError('default policy: HTML from strings is not allowed');
    },
    createScript: () => {
      throw new TypeError('default policy: script from strings is not allowed');
    },
    createScriptURL: (input) => {
      if (!isRecaptchaScriptUrl(input)) {
        throw new TypeError('default policy: only reCAPTCHA script URLs are allowed');
      }
      return input;
    },
  };
}

/**
 * Creates the default policy once, when the browser has Trusted Types and no default policy exists yet.
 * Returns true when it was created by this call.
 */
export function installRecaptchaDefaultPolicy(host: object): boolean {
  const factory: unknown = Reflect.get(host, 'trustedTypes');
  if (typeof factory !== 'object' || factory === null) return false;
  const create: unknown = Reflect.get(factory, 'createPolicy');
  if (typeof create !== 'function') return false;
  const existing: unknown = Reflect.get(factory, 'defaultPolicy');
  if (existing !== undefined && existing !== null) return false;
  Reflect.apply(create, factory, [DEFAULT_POLICY_NAME, defaultPolicyRules()]);
  return true;
}
