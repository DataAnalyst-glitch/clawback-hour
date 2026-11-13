// Entry: create the Trusted Types policy first, then render, then register the worker.
import { createRoot } from 'react-dom/client';
import { App } from './app';
import './app.css';
import { registerWorker } from './register-worker';
import { installTrustedTypes } from './trusted-types';

const policy = installTrustedTypes(window);

const rootEl = document.getElementById('root');
if (rootEl !== null) createRoot(rootEl).render(<App />);

void registerWorker('serviceWorker' in navigator ? navigator.serviceWorker : undefined, policy);
