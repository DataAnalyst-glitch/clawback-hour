// The `clawback` Trusted Types policy (foundation R12.4). Created before render.
// HTML and script from strings are always refused; script URLs must be same-origin.

export const POLICY_NAME = 'clawback';

export interface PolicyRules {
  createHTML(input: string): string;
  createScript(input: string): string;
  createScriptURL(input: string): string;
}

/** The part of a created policy the app uses. */
export interface ScriptUrlPolicy {
  createScriptURL(input: string): unknown;
}

interface TrustedTypesFactory {
  createPolicy(name: string, rules: PolicyRules): ScriptUrlPolicy;
}

export interface PolicyHost {
  readonly location: { readonly origin: string };
  readonly trustedTypes?: TrustedTypesFactory;
}

export function policyRules(origin: string): PolicyRules {
  return {
    createHTML: () => {
      throw new TypeError('clawback policy: HTML from strings is not allowed');
    },
    createScript: () => {
      throw new TypeError('clawback policy: script from strings is not allowed');
    },
    createScriptURL: (input) => {
      const url = new URL(input, origin);
      // blob: URLs inherit the page origin but can hold script built from strings, so only
      // http(s) URLs on this exact origin pass.
      if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.origin !== origin) {
        throw new TypeError('clawback policy: only same-origin script URLs are allowed');
      }
      return url.href;
    },
  };
}

/** Creates the policy if the browser supports Trusted Types; otherwise returns null. */
export function installTrustedTypes(host: PolicyHost): ScriptUrlPolicy | null {
  const factory = host.trustedTypes;
  if (factory === undefined) return null;
  return factory.createPolicy(POLICY_NAME, policyRules(host.location.origin));
}
