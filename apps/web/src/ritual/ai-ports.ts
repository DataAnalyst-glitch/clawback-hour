// golden-hour-ritual R2.3, R1.3 and evidence-extractor R9.3 (tasks 3.3, 4.3, 3.1): which extraction port the app
// uses until the real adapter exists. No AI call is made here and no network is used (D100b: the model ports
// live in apps/web/src/ai/; the real one is wired on 19 Nov). This is the only file outside that folder that
// imports from it, and it does so only with `import type` and import(), so the AI code is a lazy chunk (F-046).
// - portFor builds the pipeline port over a model. The default model is the Firebase model (T-074, 19 Nov 2026),
//   which is the "unavailable" model when its config is missing; it refuses with the kill-switch code, so the
//   manual entry path is always offered (E-KILL-SWITCH, reliability steering).
// - `?drill=ai-down` and `?drill=slow` pick a drill model for the Failure Drill (judge mode, task 4.3). This is a
//   visible reliability switch, not a hidden one.
import type { AnswerMeta, createFirebaseModel } from '../ai/firebase-port';
import type { ModelPort } from '../ai/model-port';
import type { createDrillModel, createUnavailableModel } from '../ai/model-ports';
import type { createPipelinePort } from '../ai/pipeline-port';
import type { ExtractionPort, ManualCode } from './extraction-port';

export type Drill = 'ai-down' | 'slow';

/** An error that carries only a manual-path code. Its message is the code, never user text. */
export class PortError extends Error {
  readonly code: ManualCode;

  constructor(code: ManualCode) {
    super(code);
    this.name = 'PortError';
    this.code = code;
  }
}

export function parseDrill(search: string): Drill | null {
  const value = new URLSearchParams(search).get('drill');
  return value === 'ai-down' || value === 'slow' ? value : null;
}

export function createUnavailablePort(): ExtractionPort {
  return {
    extract: () => Promise.reject(new PortError('E-KILL-SWITCH')),
  };
}

export function createDrillPort(drill: Drill): ExtractionPort {
  if (drill === 'ai-down') {
    return { extract: () => Promise.reject(new PortError('E-AI-INVALID')) };
  }
  // 'slow': never answers, so the 8 second limit in runExtraction ends the wait.
  return { extract: () => new Promise<unknown>(() => undefined) };
}

/** The AI code, loaded with import() on first use so it stays out of the initial JS (F-046). */
export interface AiModules {
  readonly createPipelinePort: typeof createPipelinePort;
  readonly createDrillModel: typeof createDrillModel;
  readonly createUnavailableModel: typeof createUnavailableModel;
  /** Optional so an injected loader may leave it out; then the unavailable model is used. */
  readonly createFirebaseModel?: typeof createFirebaseModel;
}

export type AiLoader = () => Promise<AiModules>;

async function loadAiModules(): Promise<AiModules> {
  const [pipeline, models, firebase] = await Promise.all([
    import('../ai/pipeline-port'),
    import('../ai/model-ports'),
    import('../ai/firebase-port'),
  ]);
  return {
    createPipelinePort: pipeline.createPipelinePort,
    createDrillModel: models.createDrillModel,
    createUnavailableModel: models.createUnavailableModel,
    createFirebaseModel: firebase.createFirebaseModel,
  };
}

/** Where an answer was made and how long it took, as the screen sees it (D124, T-220 source badge). */
export type HelperAnswer = AnswerMeta;

/** What the screen hears about an answer: where it ran and how long it took (D124, T-220 source badge). */
export interface PortHooks {
  readonly onAnswer?: (meta: AnswerMeta) => void;
}

// T-074 (19 Nov 2026): one Firebase model per page. A second port (the next tap, or the retry after consent)
// reuses it, so the Firebase app, App Check and the Remote Config read are started only once.
let sharedFirebaseModel: ModelPort | null = null;
let answerListener: PortHooks['onAnswer'];

// T-074: with no drill, the Firebase model is used. It is itself the unavailable model when the config is
// missing, there is no browser document, or the Remote Config kill switch is on (manual path).
function modelFor(ai: AiModules, drill: Drill | null): ModelPort {
  if (drill !== null) return ai.createDrillModel(drill);
  if (ai.createFirebaseModel === undefined) return ai.createUnavailableModel();
  sharedFirebaseModel ??= ai.createFirebaseModel({
    onAnswer: (meta) => {
      answerListener?.(meta);
    },
  });
  return sharedFirebaseModel;
}

type WarmerModule = Pick<typeof import('../ai/warm-device'), 'createDeviceWarmer'>;

/**
 * smoke-fixes R1.1 to R1.6 (D144 a): warms the on-device model while the evidence step is open. It uses only the
 * browser on-device API (no network, no Remote Config, no App Check). Nothing is awaited by the caller and nothing is
 * shown; a failure only leaves the first tap on the usual path. With `?drill=` it does nothing. `release` destroys the
 * session, also when the chunk or the session arrives after the person left.
 */
export function warmHelper(
  search: string,
  load: () => Promise<WarmerModule> = () => import('../ai/warm-device'),
): { release(): void } {
  if (parseDrill(search) !== null) return { release: () => undefined };
  let released = false;
  let release: () => void = () => undefined;
  void load().then(
    (module) => {
      const warmer = module.createDeviceWarmer();
      release = () => {
        warmer.release();
      };
      if (released) {
        warmer.release();
        return;
      }
      void warmer.warm();
    },
    () => {
      // The chunk did not load (for example offline before it was cached): no warm-up; the first tap is unchanged.
    },
  );
  return {
    release() {
      released = true;
      release();
    },
  };
}

/** Records the person's consent to cloud help for this page (D124, T-218). Loads the tiny consent module. */
export async function grantCloudConsent(
  load: () => Promise<{ readonly recordCloudConsent: () => void }> = () => import('../ai/consent'),
): Promise<void> {
  const consent = await load();
  consent.recordCloudConsent();
}

/**
 * The pipeline port over the active model. The AI code loads on the first extract call. If loading fails
 * (for example offline before the chunk was cached), extract rejects with E-KILL-SWITCH so the manual path
 * shows; the next call tries to load again. `hooks.onAnswer` hears where each answer ran and how long it took.
 */
export function portFor(
  search: string,
  load: AiLoader = loadAiModules,
  hooks: PortHooks = {},
): ExtractionPort {
  const drill = parseDrill(search);
  let port: ExtractionPort | null = null;
  return {
    async extract(request, signal) {
      answerListener = hooks.onAnswer;
      if (port === null) {
        let ai: AiModules;
        try {
          ai = await load();
        } catch {
          throw new PortError('E-KILL-SWITCH');
        }
        port = ai.createPipelinePort(modelFor(ai, drill));
      }
      return port.extract(request, signal);
    },
  };
}
