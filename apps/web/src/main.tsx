// Entry: catch the install offer first, create the Trusted Types policy, then render, then register the worker.
import './install-capture';
import { createRoot } from 'react-dom/client';
import { App } from './app';
import './app.css';
import { registerWorker } from './register-worker';
import { installTrustedTypes, type ScriptUrlPolicy } from './trusted-types';
import { updateStore } from './update-ready';

/** If the policy cannot be created the app still renders; only the error code is logged. */
function safeInstall(): ScriptUrlPolicy | null {
  try {
    return installTrustedTypes(window);
  } catch {
    console.error('E-TRUSTED-TYPES');
    return null;
  }
}

const policy = safeInstall();

const rootEl = document.getElementById('root');
if (rootEl !== null) createRoot(rootEl).render(<App />);

void registerWorker(
  'serviceWorker' in navigator ? navigator.serviceWorker : undefined,
  policy,
  updateStore.markReady,
);
