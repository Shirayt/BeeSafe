/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/* Where the dev server sends /api. The browser calls the dev server's own origin, so it needs no CORS */
const API_PROXY_TARGET = process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:3000';

export default defineConfig(({ mode }) => ({
  // Tailwind for the regular screens (src/styles/tailwind.css)
  plugins: [
    react(),
    tailwindcss(),
    ...(process.env.BEESAFE_E2E === '1'
      ? [
          {
            name: 'beesafe-e2e-game-driver',
            transformIndexHtml: {
              order: 'pre' as const,
              handler: () => [
                {
                  tag: 'script',
                  attrs: { type: 'module', src: '/src/test/e2e/kingdom-driver.ts' },
                  injectTo: 'head' as const,
                },
              ],
            },
          },
        ]
      : []),
  ],
  server: {
    port: 5173,
    // Another app on 5173 is an error, not a quiet move to 5174, which the server's CLIENT_ORIGIN would not allow
    strictPort: true,
    proxy: {
      '/api': { target: API_PROXY_TARGET, changeOrigin: true },
      ...(process.env.BEESAFE_E2E === '1' && { '/__test': { target: API_PROXY_TARGET, changeOrigin: true } }),
    },
  },
  build: { sourcemap: true },
  /* The version 5 demo (vite build --mode v5demo, npm run dev:v5): src/api/units-mode.ts reads it */
  ...(mode === 'v5demo' && { define: { 'import.meta.env.VITE_UNITS_V5_DEMO': '"1"' } }),
  test: {
    restoreMocks: true,
    unstubGlobals: true,
    projects: [
      {
        // The app's tests, in a fake browser (jsdom), with a fake API (MSW)
        extends: true,
        test: {
          name: 'app',
          environment: 'jsdom',
          setupFiles: ['./src/test/setup.ts'],
          include: ['src/**/*.test.{ts,tsx}'],
          // A test can wait for several things, each up to 10 s (asyncUtilTimeout in setup.ts), and a stage's own
          // delays (its end, the unlock dialog) add to them under the full parallel run
          testTimeout: 20_000,
        },
      },
      {
        // The tests that read files, in Node
        extends: true,
        test: { name: 'node', environment: 'node', include: ['test/**/*.test.{ts,tsx}'] },
      },
    ],
  },
}));
