// evidence-extractor R9.1, R9.2: the port a model adapter implements, and the error it uses to say which
// manual-path code applies. runExtraction already maps a `code` on any error to the manual path.
import type { Locale } from '@clawback/packs';
import type { ManualCode } from '../ritual/extraction-port';
import type { RESPONSE_SCHEMA } from './schema';

export interface ModelRequest {
  /** Always SYSTEM_INSTRUCTION; never holds paste text. */
  readonly systemInstruction: string;
  /** The data label plus the masked paste as one JSON string. */
  readonly userContent: string;
  readonly locale: Locale;
  readonly responseSchema: typeof RESPONSE_SCHEMA;
}

export interface ModelPort {
  generate(request: ModelRequest, signal: AbortSignal): Promise<string>;
}

export class ModelError extends Error {
  readonly code: ManualCode;

  constructor(code: ManualCode) {
    super(code);
    this.name = 'ModelError';
    this.code = code;
  }
}
