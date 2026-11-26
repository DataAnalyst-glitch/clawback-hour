// inclusive-ui R5.2, R5.8, R3.5 (task 1.2): the colour pairs the app uses, with the least contrast each needs.
// Text pairs need 4.5, non-text pairs (borders, focus ring) need 3. Pure data; the hex values match tokens.css.
// ui-calm-polish R1.2, R1.3, R1.5 (task 3.1): two palettes (light default, night for /judge) share one list of roles.

export interface TokenPair {
  readonly foreground: string;
  readonly background: string;
  readonly minimum: number;
  readonly use: string;
}

/** The colour roles. `ink` is the page background and `moon` the text colour in both themes. `seal` is the broken-seal red (seal-crack D143). */
export interface Palette {
  readonly ink: string;
  readonly panel: string;
  readonly moon: string;
  readonly flame: string;
  readonly ember: string;
  readonly mist: string;
  readonly calm: string;
  readonly seal: string;
}

export const NIGHT_PALETTE: Palette = {
  ink: '#0E1021',
  panel: '#1A1D36',
  moon: '#E8E6F2',
  flame: '#F2B84B',
  ember: '#E07A3F',
  mist: '#8C90B3',
  calm: '#6FCF97',
  seal: '#FF9696',
};

export const LIGHT_PALETTE: Palette = {
  ink: '#F3F8FD',
  panel: '#FFFFFF',
  moon: '#14283C',
  flame: '#1A5A9E',
  ember: '#B4531A',
  mist: '#4A5D70',
  calm: '#1E6B3A',
  seal: '#A01C1C',
};

export function pairsFor(p: Palette): readonly TokenPair[] {
  return [
    { foreground: p.moon, background: p.ink, minimum: 4.5, use: 'body text' },
    { foreground: p.moon, background: p.panel, minimum: 4.5, use: 'input text' },
    {
      foreground: p.flame,
      background: p.ink,
      minimum: 4.5,
      use: 'secondary button text and links',
    },
    { foreground: p.flame, background: p.panel, minimum: 4.5, use: 'links in cards' },
    { foreground: p.ink, background: p.flame, minimum: 4.5, use: 'primary button text' },
    {
      foreground: p.mist,
      background: p.ink,
      minimum: 4.5,
      use: 'hint, progress and disabled text',
    },
    { foreground: p.mist, background: p.panel, minimum: 4.5, use: 'hint inside the input area' },
    { foreground: p.calm, background: p.ink, minimum: 4.5, use: 'confirmed text' },
    { foreground: p.calm, background: p.panel, minimum: 4.5, use: 'confirmed text in a card' },
    { foreground: p.ink, background: p.moon, minimum: 4.5, use: 'pressed chip' },
    {
      foreground: p.seal,
      background: p.panel,
      minimum: 4.5,
      use: 'broken seal stamp on the panel',
    },
    { foreground: p.moon, background: p.ink, minimum: 3, use: 'focus ring' },
    { foreground: p.moon, background: p.panel, minimum: 3, use: 'focus ring inside inputs' },
    { foreground: p.mist, background: p.ink, minimum: 3, use: 'input border' },
    { foreground: p.ember, background: p.ink, minimum: 3, use: 'notice border' },
    { foreground: p.calm, background: p.ink, minimum: 3, use: 'finale border' },
  ];
}

/** Pairs that must never carry text: each one fails its minimum. */
export function forbiddenFor(p: Palette): readonly TokenPair[] {
  return [
    {
      foreground: p.mist,
      background: p.flame,
      minimum: 4.5,
      use: 'hint text on a Flame background',
    },
  ];
}

export const TOKEN_PAIRS: readonly TokenPair[] = pairsFor(NIGHT_PALETTE);
export const FORBIDDEN_PAIRS: readonly TokenPair[] = forbiddenFor(NIGHT_PALETTE);
export const LIGHT_TOKEN_PAIRS: readonly TokenPair[] = pairsFor(LIGHT_PALETTE);
export const LIGHT_FORBIDDEN_PAIRS: readonly TokenPair[] = forbiddenFor(LIGHT_PALETTE);
