// evidence-extractor R9.1 (T-218, T-220): attack inputs for details-body.consent.test.tsx.
// They live in a .ts file because the repo-wide screen guards (catalogs.test.ts, screens-hygiene.test.ts) scan every
// .tsx file in this folder for typed text, inline HTML and innerHTML, and these strings are test data, not screen code.

// Proves: markup in the pasted text is cut and masked like any text, and the 13-digit number after it is still masked.
export const BOLD_TAG_WITH_NUMBER = '<b>bold</b> 1234567890123';

// Proves: the preview shows an image tag, a script tag, an entity and quotes as plain text, never as HTML.
export const HTML_ATTACK_TEXT =
  '<img src=x onerror=alert(1)> <script>alert(1)</script> &amp; "quoted"';

// Proves: the rendered preview holds no real image element (the tag start must be escaped).
export const IMG_TAG_START = '<img';

// Proves: the rendered preview holds no real script element (the tag start must be escaped).
export const SCRIPT_TAG_START = '<script';

// Proves: neither the preview nor any element in the screen sets raw HTML through React's escape hatch.
export const RAW_HTML_PROP = 'dangerouslySetInnerHTML';
