// evidence-extractor R7.1 (P4): cite-or-drop. A value is cited when its normalised form is a non-empty part
// of the normalised masked paste (D48).
import { normalise } from './normalise';

export function isCited(value: string, maskedPaste: string): boolean {
  const wanted = normalise(value);
  return wanted !== '' && normalise(maskedPaste).includes(wanted);
}
