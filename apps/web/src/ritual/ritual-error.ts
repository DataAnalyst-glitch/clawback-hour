// A field-level validation problem. It names the field only and never holds the entered value.
export interface ValidationError {
  readonly code: 'E-VALIDATION';
  readonly field: string;
}

export function validationError(field: string): ValidationError {
  return { code: 'E-VALIDATION', field };
}
