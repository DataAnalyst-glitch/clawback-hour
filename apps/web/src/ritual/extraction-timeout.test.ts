// evidence-extractor, D143 (a), 25 Nov 2026: the on-device path has its own 20 s limit, and the cloud path keeps 8 s.
// The screen passes `agreed ? EXTRACTION_TIMEOUT_MS : ON_DEVICE_EXTRACTION_TIMEOUT_MS` (details-body.tsx). These tests
// check the limits through runExtraction with a recording scheduler, and the waiting line in en and te.
import { describe, expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import {
  createFakePort,
  EXTRACTION_TIMEOUT_MS,
  ON_DEVICE_EXTRACTION_TIMEOUT_MS,
  runExtraction,
  type Scheduler,
} from './extraction-port';

function recordingScheduler(): { scheduler: Scheduler; delays: number[]; fire: () => void } {
  const delays: number[] = [];
  let pending: (() => void) | null = null;
  const scheduler: Scheduler = {
    after(ms, fn) {
      delays.push(ms);
      pending = fn;
      return () => {
        pending = null;
      };
    },
  };
  return {
    scheduler,
    delays,
    fire: () => {
      pending?.();
    },
  };
}

describe('evidence-extractor D143 (a): the limits', () => {
  test('evidence-extractor R23.1: the constants are 20 s on device and 8 s in the cloud', () => {
    expect(ON_DEVICE_EXTRACTION_TIMEOUT_MS).toBe(20000);
    expect(EXTRACTION_TIMEOUT_MS).toBe(8000);
  });

  test('evidence-extractor R23.1: before consent the scheduled limit is 20 s', () => {
    const { scheduler, delays } = recordingScheduler();
    void runExtraction(createFakePort([{ kind: 'hold' }]), 'text', 'en', {
      scheduler,
      timeoutMs: ON_DEVICE_EXTRACTION_TIMEOUT_MS,
    });
    expect(delays).toEqual([20000]);
  });

  test('evidence-extractor R23.2: after consent the scheduled limit is 8 s', () => {
    const { scheduler, delays } = recordingScheduler();
    void runExtraction(createFakePort([{ kind: 'hold' }]), 'text', 'en', {
      scheduler,
      timeoutMs: EXTRACTION_TIMEOUT_MS,
    });
    expect(delays).toEqual([8000]);
  });

  test('evidence-extractor R23.2: with no limit given, the cloud default of 8 s applies', () => {
    const { scheduler, delays } = recordingScheduler();
    void runExtraction(createFakePort([{ kind: 'hold' }]), 'text', 'en', { scheduler });
    expect(delays).toEqual([8000]);
  });

  test('evidence-extractor R23.3: an on-device answer that arrives before the 20 s limit is kept', async () => {
    const { scheduler, fire } = recordingScheduler();
    const outcome = runExtraction(
      createFakePort([{ kind: 'answer', value: { bankOrApp: 'Sample Bank' } }]),
      'text',
      'en',
      { scheduler, timeoutMs: ON_DEVICE_EXTRACTION_TIMEOUT_MS },
    );
    // Let the answer settle first; the cancelled limit then has nothing to fire.
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
    fire();
    const result = await outcome;
    expect(result.kind).toBe('proposed');
  });

  test('evidence-extractor R23.4: with no answer, the 20 s on-device limit ends the wait as E-AI-TIMEOUT', async () => {
    const { scheduler, fire } = recordingScheduler();
    const outcome = runExtraction(createFakePort([{ kind: 'hold' }]), 'text', 'en', {
      scheduler,
      timeoutMs: ON_DEVICE_EXTRACTION_TIMEOUT_MS,
    });
    fire();
    expect(await outcome).toEqual({ kind: 'manual', code: 'E-AI-TIMEOUT' });
  });
});

describe('evidence-extractor D143 (a): the waiting line', () => {
  test('evidence-extractor R23.5: the on-device line exists in en and te, and differs', () => {
    const en = CATALOGS.en['ritual.details.extracting.device'];
    const te = CATALOGS.te['ritual.details.extracting.device'];
    expect(en).toBe('Reading your message on this device.');
    expect(te).toBe('మీ సందేశాన్ని ఈ పరికరంలోనే చదువుతున్నాం.');
    expect(te).not.toBe(en);
  });

  test('evidence-extractor R23.6: the wait line says up to 20 seconds in en, and te has a different line', () => {
    const en = CATALOGS.en['ritual.details.extracting.wait'];
    const te = CATALOGS.te['ritual.details.extracting.wait'];
    expect(en).toBe('This can take up to 20 seconds. The 1930 button stays ready.');
    expect(te).toBeDefined();
    expect(te).not.toBe('');
    expect(te).not.toBe(en);
  });
});
