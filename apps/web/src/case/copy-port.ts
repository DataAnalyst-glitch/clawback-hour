// hero-path R4.3 (task 7.1): copy one value with the clipboard of the existing share adapter. The clipboard is an
// argument: only help/share-adapter.ts may touch the browser. It never throws and never rejects. The failure result
// carries a code and no text (E-COPY-FAILED).
import { browserShareHost } from '../help/share-adapter';

export type CopyResult = { ok: true } | { ok: false; code: 'E-COPY-FAILED' };

export async function copyText(
  text: string,
  clipboard: { writeText: (text: string) => Promise<void> } | undefined,
): Promise<CopyResult> {
  if (clipboard === undefined) return { ok: false, code: 'E-COPY-FAILED' };
  try {
    await clipboard.writeText(text);
    return { ok: true };
  } catch {
    // E-COPY-FAILED: the clipboard is missing, blocked or refused. The value stays on the screen as text.
    return { ok: false, code: 'E-COPY-FAILED' };
  }
}

/** Copies with the clipboard of this browser, read when the person taps (through the share adapter). */
export function copyToBrowserClipboard(text: string): Promise<CopyResult> {
  return copyText(text, browserShareHost().clipboard);
}
