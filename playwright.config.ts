import { defineConfig, devices } from '@playwright/test';

// Pruebas de las pantallas contra el sitio construido (05_construccion_y_entrega.md §3).
// Antes: npm run build. Las capturas quedan en pruebas/capturas/ (no se versionan).
export default defineConfig({
  testDir: 'pruebas',
  outputDir: 'pruebas/resultados',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4174', ...devices['Desktop Chrome'] },
  webServer: {
    command: 'npx vite preview --port 4174 --strictPort',
    url: 'http://localhost:4174',
    reuseExistingServer: true,
  },
});
