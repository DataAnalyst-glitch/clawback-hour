// inclusive-ui R4.5, R4.6, R7.2 (task 5.2): the only file that names the browser share sheet and the clipboard.
// It hands the text to the device and sends nothing itself. It never rejects: every failure is 'failed'
// (E-SHARE-FAILED), and the message stays on the screen as text.

export interface ShareHost {
  readonly share?: (data: { text: string; title?: string }) => Promise<void>;
  readonly clipboard?: { readonly writeText: (text: string) => Promise<void> };
}

export type ShareResult = 'shared' | 'copied' | 'failed';

function isAbort(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
  );
}

async function copy(host: ShareHost, text: string): Promise<ShareResult> {
  if (host.clipboard === undefined) return 'failed';
  try {
    await host.clipboard.writeText(text);
    return 'copied';
  } catch {
    // E-SHARE-FAILED: the browser refused the copy. The message stays visible as text.
    return 'failed';
  }
}

export async function shareText(host: ShareHost, text: string): Promise<ShareResult> {
  if (host.share === undefined) return copy(host, text);
  try {
    await host.share({ text });
    return 'shared';
  } catch (error) {
    // E-SHARE-FAILED: the person closed the share sheet (nothing else happens), or sharing is blocked (copy instead).
    if (isAbort(error)) return 'failed';
    return copy(host, text);
  }
}

/** The share sheet and clipboard of this browser, read when the person taps. Empty on a server render. */
export function browserShareHost(): ShareHost {
  if (typeof navigator === 'undefined') return {};
  // Some browsers have no share sheet, and the clipboard is missing on some insecure pages.
  const share = 'share' in navigator ? navigator.share.bind(navigator) : undefined;
  const clipboard = 'clipboard' in navigator ? navigator.clipboard : undefined;
  return {
    ...(share === undefined ? {} : { share }),
    ...(clipboard === undefined ? {} : { clipboard }),
  };
}

/** True when the browser has a share sheet. Used to pick the Share or Copy label. */
export function hasShareSheet(): boolean {
  return browserShareHost().share !== undefined;
}
