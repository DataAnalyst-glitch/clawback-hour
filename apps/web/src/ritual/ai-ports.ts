// golden-hour-ritual R2.3, R1.3 (tasks 3.3, 4.3): which extraction port the app uses until the real adapter exists.
// No AI call is made here and no network is used (D100b: the real adapter lives in apps/web/src/ai/, 19 Nov).
// - The default port is "unavailable": it refuses with the kill-switch code, so the manual entry path is always
//   offered (E-KILL-SWITCH, reliability steering).
// - `?drill=ai-down` and `?drill=slow` pick a fake port for the Failure Drill (judge mode, task 4.3). This is a
//   visible reliability switch, not a hidden one.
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

export function portFor(search: string): ExtractionPort {
  const drill = parseDrill(search);
  return drill === null ? createUnavailablePort() : createDrillPort(drill);
}
