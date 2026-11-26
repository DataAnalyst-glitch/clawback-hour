// smoke-fixes R2.1, R2.2 (D144 b): one place that turns a typed amount into rupees (for example ₹4,500). The amount hint
// on the evidence step and the call script both use it, so they cannot differ.

/** The typed amount as rupees (for example ₹4,500), or null when the text is not a plain number. */
export function formatRupees(value: string | undefined, locale: string): string | null {
  const digits = (value ?? '').replaceAll(',', '').replaceAll(' ', '');
  if (!/^\d{1,15}(\.\d{1,2})?$/.test(digits)) return null;
  return new Intl.NumberFormat(`${locale}-IN`, {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: digits.includes('.') ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(Number(digits));
}
