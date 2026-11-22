// ui-calm-polish R4.1 (task 3.4): turns a measured bar height into a safe CSS pixel length, or null.
// Rounds up, so the bar never hides the last line of content. Unusable values give null (the CSS fallback applies).
export function barHeightValue(px: number): string | null {
  if (!Number.isFinite(px) || px <= 0) return null;
  return `${String(Math.ceil(px))}px`;
}
