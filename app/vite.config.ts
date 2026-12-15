import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build also works from a subfolder of the site
  base: './',
  plugins: [react()],
  server: {
    port: 5178,
    strictPort: true,
    // The texts and the content stay in the existing files: locales/ and js/content/ one level up
    fs: { allow: ['..'] },
  },
  test: {
    setupFiles: ['src/test-setup.ts'],
  },
});
