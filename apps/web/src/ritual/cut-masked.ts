// evidence-extractor R5.1 (F-043): cut text that is already masked. Mask the whole paste first, then cut,
// so a secret that straddles the cut cannot leave digits behind. Shared by runExtraction and buildRequest.
const BULLET = 0x2022;

/**
 * Cuts `masked` to at most `limit` UTF-16 units. A cut inside a run of mask bullets removes the trailing
 * bullets of the head (cut before the token); a lone high surrogate at the end is dropped.
 */
export function cutMasked(masked: string, limit: number): string {
  if (masked.length <= limit) return masked;
  let head = masked.slice(0, limit);
  if (masked.charCodeAt(limit - 1) === BULLET && masked.charCodeAt(limit) === BULLET) {
    let end = head.length;
    while (end > 0 && head.charCodeAt(end - 1) === BULLET) end -= 1;
    head = head.slice(0, end);
  }
  const last = head.charCodeAt(head.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? head.slice(0, -1) : head;
}
