// evidence-extractor R9.2, R7.3, R7.5: the ExtractionPort the ritual uses, backed by the pipeline.
// Success returns the plain object of kept fields. Nothing kept rejects with E-AI-INVALID. Model errors
// pass through untouched. The report (counts only) goes to the optional callback; nothing is logged.
import type { ExtractionPort } from '../ritual/extraction-port';
import { ModelError, type ModelPort } from './model-port';
import { runPipeline, type Report } from './pipeline';

export function createPipelinePort(
  model: ModelPort,
  deps?: { readonly onReport?: (report: Report) => void },
): ExtractionPort {
  return {
    async extract(request, signal) {
      const result = await runPipeline(model, request.text, request.locale, signal);
      deps?.onReport?.(result.report);
      if (result.kind === 'invalid') throw new ModelError('E-AI-INVALID');
      return result.fields;
    },
  };
}
