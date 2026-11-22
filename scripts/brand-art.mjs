// ui-final-polish R5, design C5: the logo, icons and share image as pure text (no I/O, no browser).
// scripts/make-brand.mjs turns these into files. Tests: scripts/brand-art.test.ts.
// Drawing rules: flat fills and plain strokes, no text, no gradient, no embedded image.
// Every stroke is at least 22 units (2 px at 48 px); the white hairline is marked `edge`.

export const COLOURS = Object.freeze({
  blue: '#1A5A9E',
  white: '#FFFFFF',
  gold: '#F2B84B',
  goldDark: '#B86E00',
  goldRing: '#D98E0B',
  violet: '#5B3FD1',
  paper: '#F3F8FD',
});

// Share-image text colours (Moon and Flame of the light theme; an asset script, not CSS).
const MOON = '#14283C';
const FLAME = '#1A5A9E';

export const PRODUCT_NAME = 'Clawback Hour';
export const STORY_LINE = 'Calm, step-by-step help for the first hour after a scam payment.';

// The Indian rupee sign (U+20B9) as ONE filled path, drawn as shapes and never as text. It sits on the coin
// (centre 256,134, gold disc r52), 52 wide and 64 tall, all parts wound the same way:
//   1. the full-width top bar, 2. a shorter second bar below it,
//   3. the bowl on the right, from the top bar down to the second bar,
//   4. the diagonal leg, from the bowl's left end down to the bottom right.
// Bars and strokes are 11 to 15 units thick so the sign stays readable when the logo is drawn at 48 px.
const RUPEE_PATH = [
  'M230 102H282V113H230Z',
  'M230 120H270V131H230Z',
  'M254 102C290 102 290 131 254 131V120C270 120 270 113 254 113Z',
  'M238 131H254L284 166H268Z',
].join(' ');

/**
 * The symbol on a 512 by 512 canvas, without the outer svg element.
 * @returns {string}
 */
export function logoInner() {
  return `<g id="stopwatch">
  <rect x="216" y="40" width="80" height="36" rx="10" fill="#1A5A9E"/>
  <rect x="244" y="76" width="24" height="36" fill="#1A5A9E"/>
  <circle id="stopwatch-edge" cx="256" cy="290" r="190" fill="#1A5A9E" stroke="#FFFFFF" stroke-width="4"/>
  <circle cx="256" cy="290" r="156" fill="#FFFFFF"/>
  <g stroke="#1A5A9E" stroke-width="22" stroke-linecap="round">
    <line x1="124" y1="290" x2="148" y2="290"/>
    <line x1="364" y1="290" x2="388" y2="290"/>
    <line x1="256" y1="400" x2="256" y2="424"/>
  </g>
  <circle cx="256" cy="290" r="14" fill="#1A5A9E"/>
</g>
<g id="return-arrow">
  <path d="M333.8 367.8 A110 110 0 0 0 311 194.7" fill="none" stroke="#5B3FD1" stroke-width="22" stroke-linecap="round"/>
  <polygon points="326,168.7 296,220.7 281.6,177.7" fill="#5B3FD1"/>
</g>
<g id="coin">
  <circle cx="256" cy="134" r="62" fill="#D98E0B"/>
  <circle cx="256" cy="134" r="52" fill="#F2B84B"/>
  <path id="rupee" fill="#B86E00" d="${RUPEE_PATH}"/>
</g>`;
}

/**
 * The full logo as an svg document.
 * @returns {string}
 */
export function logoSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
${logoInner()}
</svg>
`;
}

/**
 * Symbol at 92% scale on a transparent background.
 * @param {number} size pixels
 * @returns {string}
 */
export function anyIconSvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(size)}" height="${String(size)}" viewBox="0 0 512 512">
<g transform="translate(256 256) scale(0.92) translate(-256 -256)">
${logoInner()}
</g>
</svg>
`;
}

/**
 * Paper background and the symbol scaled 0.8 about the centre (the maskable safe zone).
 * @param {number} size pixels
 * @returns {string}
 */
export function maskableIconSvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(size)}" height="${String(size)}" viewBox="0 0 512 512">
<rect width="512" height="512" fill="${COLOURS.paper}"/>
<g transform="translate(256 256) scale(0.8) translate(-256 -256)">
${logoInner()}
</g>
</svg>
`;
}

/**
 * The 1200 by 630 share image page: logo, product name and one line.
 * @returns {string}
 */
export function shareImageHtml() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${PRODUCT_NAME}</title>
<style>
  html, body { margin: 0; width: 1200px; height: 630px; }
  body { display: flex; align-items: center; gap: 64px; padding: 0 96px; box-sizing: border-box; background: ${COLOURS.paper}; font-family: 'Noto Sans', 'Segoe UI', Arial, sans-serif; }
  svg { width: 360px; height: 360px; flex: none; }
  h1 { margin: 0 0 24px; font-size: 76px; line-height: 1.1; color: ${FLAME}; }
  p { margin: 0; font-size: 38px; line-height: 1.35; color: ${MOON}; }
</style>
</head>
<body>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="360" height="360">
${logoInner()}
</svg>
<main>
<h1>${PRODUCT_NAME}</h1>
<p>${STORY_LINE}</p>
</main>
</body>
</html>
`;
}

/**
 * Files that make-brand.mjs writes. Paths are relative to the repo root.
 * `kind` svg is written as text; png is screenshotted in Chromium.
 * @returns {Array<{ file: string, width: number | null, height: number | null, kind: 'svg' | 'png', source: string }>}
 */
export function brandPlan() {
  const icons = 'apps/web/public/icons';
  return [
    { file: `${icons}/logo.svg`, width: null, height: null, kind: 'svg', source: 'logo' },
    { file: `${icons}/favicon.svg`, width: null, height: null, kind: 'svg', source: 'logo' },
    { file: `${icons}/favicon-32.png`, width: 32, height: 32, kind: 'png', source: 'any' },
    { file: `${icons}/icon-192.png`, width: 192, height: 192, kind: 'png', source: 'any' },
    { file: `${icons}/icon-512.png`, width: 512, height: 512, kind: 'png', source: 'any' },
    {
      file: `${icons}/icon-192-maskable.png`,
      width: 192,
      height: 192,
      kind: 'png',
      source: 'maskable',
    },
    {
      file: `${icons}/icon-512-maskable.png`,
      width: 512,
      height: 512,
      kind: 'png',
      source: 'maskable',
    },
    {
      file: `${icons}/apple-touch-icon.png`,
      width: 180,
      height: 180,
      kind: 'png',
      source: 'maskable',
    },
    { file: 'apps/web/public/share.png', width: 1200, height: 630, kind: 'png', source: 'share' },
  ];
}
