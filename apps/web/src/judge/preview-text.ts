// judge-board R2.5 (task 2.1): the first `max` code points of a text and the code point count of the whole text.
// A max that is not a number above zero keeps nothing; a fractional max is floored. Pure.
export interface TextPreview {
  readonly text: string;
  readonly length: number;
  readonly truncated: boolean;
}

export function previewText(text: string, max: number): TextPreview {
  const points = Array.from(text);
  const keep = Number.isNaN(max) || max <= 0 ? 0 : Math.floor(Math.min(max, points.length));
  return {
    text: points.slice(0, keep).join(''),
    length: points.length,
    truncated: keep < points.length,
  };
}
