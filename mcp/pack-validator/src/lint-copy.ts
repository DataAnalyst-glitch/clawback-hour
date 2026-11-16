import { BANNED_PHRASES } from './banned-phrases';

export interface BannedHit {
  readonly phrase: string;
  /** UTF-16 offset in the scanned text. */
  readonly index: number;
}

const REGEX_SPECIALS = /[.*+?^${}()|[\]\\]/g;

/** Case-insensitive, whole-word pattern. A "word" character is a letter, digit or underscore. */
function patternFor(phrase: string): RegExp {
  const body = phrase.replace(REGEX_SPECIALS, '\\$&').replaceAll(' ', '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}_])${body}(?![\\p{L}\\p{N}_])`, 'giu');
}

const PATTERNS: readonly (readonly [string, RegExp])[] = BANNED_PHRASES.map(
  (phrase) => [phrase, patternFor(phrase)] as const,
);

/** Every banned phrase found in `text`, in index order. Reports phrases from the list, never raw text. */
export function findBannedPhrases(text: string): readonly BannedHit[] {
  const hits: BannedHit[] = [];
  for (const [phrase, pattern] of PATTERNS) {
    for (const match of text.matchAll(pattern)) {
      hits.push({ phrase, index: match.index });
    }
  }
  return hits.sort((a, b) => a.index - b.index || a.phrase.localeCompare(b.phrase));
}
