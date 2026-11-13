// Entry point resilience (review finding F6; reliability non-negotiable 1).
// If Trusted Types setup fails, the app must still render and report only an error code.
// The web project runs in node (no DOM), so window, document and navigator are small stand-ins
// and react-dom/client is replaced to capture what main.tsx renders. App, trusted-types and
// register-worker are the real modules.
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const RAW_MESSAGE = 'RAW-POLICY-FAILURE-text-that-must-not-reach-logs';

let rendered: unknown[] = [];

vi.mock('react-dom/client', () => ({
  createRoot: () => ({
    render: (element: unknown) => {
      rendered.push(element);
    },
  }),
}));

type Sink = 'error' | 'warn' | 'log' | 'info';
const SINKS: Sink[] = ['error', 'warn', 'log', 'info'];

function stubBrowser(trustedTypes: unknown): void {
  vi.stubGlobal('window', {
    location: { origin: 'https://app.example.org' },
    trustedTypes,
  });
  vi.stubGlobal('document', { getElementById: () => ({}) });
  vi.stubGlobal('navigator', {}); // no serviceWorker: registerWorker reports 'unsupported'
}

function loggedText(spies: Record<Sink, ReturnType<typeof vi.spyOn>>): string {
  return SINKS.flatMap((s) => spies[s].mock.calls.map((c: unknown[]) => c.map(String).join(' '))).join(
    '\n',
  );
}

describe('web entry: Trusted Types failure (F6)', () => {
  let spies: Record<Sink, ReturnType<typeof vi.spyOn>>;

  beforeEach(() => {
    rendered = [];
    vi.resetModules();
    spies = {
      error: vi.spyOn(console, 'error').mockImplementation(() => undefined),
      warn: vi.spyOn(console, 'warn').mockImplementation(() => undefined),
      log: vi.spyOn(console, 'log').mockImplementation(() => undefined),
      info: vi.spyOn(console, 'info').mockImplementation(() => undefined),
    };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test('foundation R13.1 R12.4: without window.trustedTypes the app still renders its h1', async () => {
    stubBrowser(undefined);
    await import('./main');
    expect(rendered).toHaveLength(1);
    expect(renderToStaticMarkup(rendered[0] as never)).toContain('<h1>');
  });

  test('foundation R12.4 reliability 1: when createPolicy throws, the app still renders its h1', async () => {
    stubBrowser({
      createPolicy: () => {
        throw new TypeError(RAW_MESSAGE);
      },
    });
    // The import must not reject: an unguarded installTrustedTypes lets the throw escape main.tsx.
    await expect(import('./main')).resolves.toBeDefined();
    expect(rendered).toHaveLength(1);
    // NOTE: app.tsx has no 1930 call button yet, so this asserts the app content (h1). When the
    // button exists, extend this with a check for the 1930 link (reliability non-negotiable 1).
    expect(renderToStaticMarkup(rendered[0] as never)).toContain('<h1>');
  });

  test('foundation R12.4 reliability 3 6: a createPolicy failure is reported as an error code, not raw text', async () => {
    stubBrowser({
      createPolicy: () => {
        throw new TypeError(RAW_MESSAGE);
      },
    });
    await import('./main').catch(() => undefined);
    const text = loggedText(spies);
    expect(text).toMatch(/E-[A-Z0-9]+(?:-[A-Z0-9]+)*/);
    expect(text).not.toContain(RAW_MESSAGE);
  });
});
