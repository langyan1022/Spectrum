import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => ({
  root: resolve('src'),
  publicDir: false,
  plugins: [viteSingleFile()],
  build: {
    outDir: resolve('web'),
    emptyOutDir: false,
    target: 'es2020',
    rollupOptions: { input: resolve('src', mode === 'aura' ? 'aura.html' : 'beam.html') }
  }
}));
