// Vite config for the Web Shell (foundation R12.7, R13.7, R13.9).
// Security headers come from security-headers.mjs only: written to dist/_headers for Netlify and
// applied to every `vite preview` response. The dev server runs without CSP (HMR needs inline code);
// that relaxation never ships.
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { previewHeaders, toNetlifyHeaders } from './security-headers.mjs';

const INK = '#F3F8FD';

function securityHeadersPlugin(): Plugin {
  return {
    name: 'clawback-security-headers',
    configurePreviewServer(server) {
      server.middlewares.use((_req, res, next) => {
        // Same headers as production, except COOP when CLAWBACK_LHCI=1 (Lighthouse run only).
        for (const [name, value] of Object.entries(previewHeaders(process.env)))
          res.setHeader(name, value);
        next();
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '_headers', source: toNetlifyHeaders() });
    },
  };
}

// T-074, F26: the App Check debug token may be read only by the development server. In every build its name is
// replaced with undefined, so a token in apps/web/.env.local can never be compiled into a bundle.
function noDebugTokenInBuild(): Plugin {
  return {
    name: 'clawback-no-debug-token-in-build',
    apply: 'build',
    config: () => ({ define: { 'import.meta.env.VITE_APPCHECK_DEBUG_TOKEN': 'undefined' } }),
  };
}

export default defineConfig({
  build: { target: 'es2022', manifest: true },
  preview: { port: 4173, strictPort: true },
  plugins: [
    securityHeadersPlugin(),
    noDebugTokenInBuild(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      strategies: 'generateSW',
      filename: 'sw.js',
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Clawback Hour',
        short_name: 'Clawback',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: INK,
        background_color: INK,
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // The default sw.js loads workbox with importScripts(string). Under our Trusted Types
        // header that throws inside the worker, so no fetch handler is ever registered.
        // Inline the runtime so sw.js is one file with no importScripts.
        inlineWorkboxRuntime: true,
        clientsClaim: false,
        skipWaiting: false,
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,png,webmanifest}'],
      },
    }),
  ],
});
