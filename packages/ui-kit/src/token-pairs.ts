// inclusive-ui R5.2, R5.8, R3.5 (task 1.2): the colour pairs the app uses, with the least contrast each needs.
// Text pairs need 4.5, non-text pairs (borders, focus ring) need 3. Pure data; the hex values match tokens.css.

export interface TokenPair {
  readonly foreground: string;
  readonly background: string;
  readonly minimum: number;
  readonly use: string;
}

const INK = '#0E1021';
const PANEL = '#1A1D36';
const MOON = '#E8E6F2';
const FLAME = '#F2B84B';
const EMBER = '#E07A3F';
const MIST = '#8C90B3';
const CALM = '#6FCF97';

export const TOKEN_PAIRS: readonly TokenPair[] = [
  { foreground: MOON, background: INK, minimum: 4.5, use: 'body text' },
  { foreground: MOON, background: PANEL, minimum: 4.5, use: 'input text' },
  { foreground: FLAME, background: INK, minimum: 4.5, use: 'secondary button text and links' },
  { foreground: FLAME, background: PANEL, minimum: 4.5, use: 'links in cards' },
  { foreground: INK, background: FLAME, minimum: 4.5, use: 'primary button text' },
  { foreground: MIST, background: INK, minimum: 4.5, use: 'hint, progress and disabled text' },
  { foreground: MIST, background: PANEL, minimum: 4.5, use: 'hint inside the input area' },
  { foreground: CALM, background: INK, minimum: 4.5, use: 'confirmed text' },
  { foreground: CALM, background: PANEL, minimum: 4.5, use: 'confirmed text in a card' },
  { foreground: INK, background: MOON, minimum: 4.5, use: 'pressed chip' },
  { foreground: MOON, background: INK, minimum: 3, use: 'focus ring' },
  { foreground: MOON, background: PANEL, minimum: 3, use: 'focus ring inside inputs' },
  { foreground: MIST, background: INK, minimum: 3, use: 'input border' },
  { foreground: EMBER, background: INK, minimum: 3, use: 'notice border' },
  { foreground: CALM, background: INK, minimum: 3, use: 'finale border' },
];

/** Pairs that must never carry text: each one fails its minimum. */
export const FORBIDDEN_PAIRS: readonly TokenPair[] = [
  { foreground: MIST, background: FLAME, minimum: 4.5, use: 'hint text on a Flame background' },
];
