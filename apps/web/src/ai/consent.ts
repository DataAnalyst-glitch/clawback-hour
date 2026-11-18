// D124 (b), D100 (c, k): cloud use needs the person's consent. Until consent, inference runs on the device only;
// after consent the device is still tried first and the cloud is the fallback. The consent screen UI comes in a
// later run (T-218). Consent is kept in memory for this page only and is never stored or sent.
// The two mode strings equal the SDK's InferenceMode values (firebase/ai 13.4.0: ONLY_ON_DEVICE is
// 'only_on_device', PREFER_ON_DEVICE is 'prefer_on_device'); this file does not import the SDK, so it stays out
// of every chunk that the SDK is not in.
export const MODE_ONLY_ON_DEVICE = 'only_on_device';
export const MODE_PREFER_ON_DEVICE = 'prefer_on_device';

export type HybridMode = typeof MODE_ONLY_ON_DEVICE | typeof MODE_PREFER_ON_DEVICE;

let consented = false;

/** Records that the person agreed to cloud use for this page. */
export function recordCloudConsent(): void {
  consented = true;
}

/** Withdraws cloud consent for this page (the next request runs on the device only). */
export function withdrawCloudConsent(): void {
  consented = false;
}

export function hasCloudConsent(): boolean {
  return consented;
}

export function inferenceModeFor(cloudConsent: boolean): HybridMode {
  return cloudConsent ? MODE_PREFER_ON_DEVICE : MODE_ONLY_ON_DEVICE;
}
