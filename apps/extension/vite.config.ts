import { defineConfig, loadEnv } from 'vite';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig(({ mode }) => {
  const raw = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_BASE ?? 'http://localhost:3001';
  const base = new URL(raw);
  if (base.origin !== raw.replace(/\/$/, '') ||
      (base.protocol !== 'https:' && !(base.protocol === 'http:' && base.hostname === 'localhost'))) {
    throw new Error('VITE_API_BASE must be a single HTTPS origin, or HTTP localhost for development.');
  }
  const manifest = JSON.parse(readFileSync(resolve(__dirname, 'public/manifest.json'), 'utf8'));
  manifest.host_permissions = [`${base.origin}/*`];
  return {
  plugins: [react(), {
    name: 'rateit-build-manifest',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.json', source: JSON.stringify(manifest, null, 2) });
    },
  }],
  base: './',
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'popup.html'),
        background: resolve(__dirname, 'src/background.ts'),
      },
      output: {
        entryFileNames: '[name].js',
      },
    },
  },
  };
});
