import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build also works from a subfolder of the site
  base: './',
  plugins: [react()],
  server: {
    port: 5178,
    strictPort: true,
    // The contracts (shared/), the content (content/) and the texts (locales/) are one level up
    fs: { allow: ['..'] },
    // The backend (backend/, npm run dev there)
    proxy: { '/api': 'http://localhost:8787' },
  },
  test: {
    setupFiles: ['src/test-setup.ts'],
  },
});
