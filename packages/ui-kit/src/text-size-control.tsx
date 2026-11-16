// inclusive-ui R1.1, R1.2, R3.2, R3.7 (task 2.3): three buttons A, A+ and A++ for the text size. Presentational.
// The letters are not translated (like language names). The chosen size also shows a tick, so the state is not colour
// alone.
import { CheckIcon } from './icons/check-icon';

type Size = 'normal' | 'large' | 'largest';

const SIZES: readonly Size[] = ['normal', 'large', 'largest'];
const LETTERS: Readonly<Record<Size, string>> = { normal: 'A', large: 'A+', largest: 'A++' };

export function TextSizeControl({
  groupLabel,
  names,
  value,
  onChange,
}: {
  readonly groupLabel: string;
  readonly names: Readonly<Record<Size, string>>;
  readonly value: Size;
  readonly onChange: (size: Size) => void;
}) {
  return (
    <div className="lang text-size" role="group" aria-label={groupLabel}>
      {SIZES.map((size) => (
        <button
          key={size}
          type="button"
          className="button button-secondary"
          aria-label={names[size]}
          aria-pressed={size === value}
          onClick={() => {
            onChange(size);
          }}
        >
          {size === value && <CheckIcon size={16} />}
          {LETTERS[size]}
        </button>
      ))}
    </div>
  );
}
