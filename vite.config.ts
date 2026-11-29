/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Al congelar una versión en public/versiones/vN (ver 06_versiones.md) se construye con
// `vite build --mode archivar`: esa construcción no copia public/ dentro de sí misma.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  build: {
    copyPublicDir: mode !== 'archivar',
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
}));
