// ui-calm-polish R4.3, R4.4, R4.5 (task 3.4): sets `data-input-focus` on `html` while a text input or textarea
// has focus, so the CSS can make room for the keyboard. Moving between two fields keeps the flag.
import { useLayoutEffect } from 'react';

const FLAG = 'data-input-focus';
const NON_TEXT_TYPES = [
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'file',
  'image',
  'range',
  'color',
  'hidden',
];
const NOT_TEXT = NON_TEXT_TYPES.map((type) => `:not([type=${type}])`).join('');
const TEXT_FIELD = `input${NOT_TEXT}, textarea`;

function isTextField(target: unknown): boolean {
  if (typeof target !== 'object' || target === null) return false;
  const matches = (target as { matches?: unknown }).matches;
  return (
    typeof matches === 'function' && (matches as (s: string) => boolean).call(target, TEXT_FIELD)
  );
}

export function useInputFocusFlag(): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const onIn = (event: FocusEvent): void => {
      if (isTextField(event.target)) root.setAttribute(FLAG, '');
    };
    const onOut = (event: FocusEvent): void => {
      if (!isTextField(event.target)) return;
      if (isTextField(event.relatedTarget)) return;
      root.removeAttribute(FLAG);
    };
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => {
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
      root.removeAttribute(FLAG);
    };
  }, []);
}
