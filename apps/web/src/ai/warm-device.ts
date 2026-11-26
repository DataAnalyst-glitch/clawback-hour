// smoke-fixes R1.1 to R1.6 (D144 a, owner decision 26 Nov 2026): warm the on-device model in the background.
// Only the browser on-device API is used (LanguageModel.availability and create). No network, no Remote Config, no
// App Check, no Firebase import, no user text, no download: create is called only when availability is "available".
// The kill switch and App Check stay checked at the first tap, in firebase-port.ts, as today.
// The Firebase SDK makes its own session for each request, so this session is not reused by it; it keeps the model
// loaded, so the SDK's own create is fast (F-071: 87 ms warm, 12.6 s cold). Nothing here is shown on screen.
import type { ManualCode } from '../ritual/extraction-port';

/** Same values as DEVICE_LANGUAGES in firebase-runtime.ts (a test checks this); that file cannot be imported here. */
export const WARM_LANGUAGES = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
} as const;

export type WarmResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly code: Extract<ManualCode, 'E-AI-NO-DEVICE' | 'E-AI-INVALID'> };

export interface DeviceWarmer {
  /** Resolves when the session exists or the warm-up gave up. Never rejects. Two calls give one create. */
  warm(): Promise<WarmResult>;
  /** Destroys the held session once; a session that is still being made is destroyed when it arrives. */
  release(): void;
}

const NO_DEVICE: WarmResult = { ok: false, code: 'E-AI-NO-DEVICE' };
const INVALID: WarmResult = { ok: false, code: 'E-AI-INVALID' };

function languageModelApi(host: object): object | null {
  let api: unknown;
  try {
    api = Reflect.get(host, 'LanguageModel');
  } catch {
    // A getter threw: treated like a browser without the API (E-AI-NO-DEVICE).
    return null;
  }
  return (typeof api === 'object' || typeof api === 'function') && api !== null ? api : null;
}

function destroy(session: unknown): void {
  try {
    if (typeof session !== 'object' || session === null) return;
    const fn: unknown = Reflect.get(session, 'destroy');
    if (typeof fn === 'function') Reflect.apply(fn, session, []);
  } catch {
    // A session that cannot be destroyed is dropped; the browser frees it when the page closes.
  }
}

export function createDeviceWarmer(host: object = globalThis): DeviceWarmer {
  let started: Promise<WarmResult> | null = null;
  let released = false;
  let session: unknown = null;
  // release() can run while run() waits on an await; a function call keeps TypeScript from fixing the value at false.
  const wasReleased = (): boolean => released;

  const run = async (): Promise<WarmResult> => {
    const api = languageModelApi(host);
    if (api === null) return NO_DEVICE;
    try {
      const availability: unknown = Reflect.get(api, 'availability');
      const create: unknown = Reflect.get(api, 'create');
      if (typeof availability !== 'function' || typeof create !== 'function') return NO_DEVICE;
      const state: unknown = await Reflect.apply(availability, api, [WARM_LANGUAGES]);
      if (state !== 'available' || wasReleased()) return NO_DEVICE;
      const made: unknown = await Reflect.apply(create, api, [{ ...WARM_LANGUAGES }]);
      if (wasReleased()) {
        destroy(made);
        return NO_DEVICE;
      }
      session = made;
      return { ok: true };
    } catch {
      // The API refused or failed: the person is not told; the first tap goes the usual way (E-AI-INVALID).
      return INVALID;
    }
  };

  return {
    warm() {
      started ??= run();
      return started;
    },
    release() {
      released = true;
      const held = session;
      session = null;
      if (held !== null) destroy(held);
    },
  };
}
