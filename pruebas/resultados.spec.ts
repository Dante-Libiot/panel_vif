import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Resultados: cada cifra del afiche se compara con resumen.json y comunas.json, calculada aquí por separado.

const leer = <T>(ruta: string): T => JSON.parse(readFileSync(join(import.meta.dirname, '..', 'public', 'datos', ruta), 'utf8')) as T;
type Resumen = {
  total_registrado_2025: number;
  mae_prueba_2025: { modelo: number; trimestre_anterior: number; mismo_trimestre_ano_anterior: number };
  alertas_2025: { alertas: number; aciertos: number; aumentos_altos_reales: number };
  mae_por_ano: Record<string, number>;
  grupos: { id: string; error_relativo_2025: number }[];
  datos: { comunas: number; trimestres: number; primer_ano: number; ultimo_ano: number; filas_modelo: number };
  error_relativo_grupos_reglas_2025: { mismo_trimestre_ano_anterior: Record<string, number> };
  total_pais_2025: { periodo: string; registrado: number; pronostico: number }[];
};
const r = leer<Resumen>('resumen.json');

const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const coma = (x: number, d: number) => x.toFixed(d).replace('.', ',');
const pct = (x: number) => `${Math.round(x * 100)} %`;
const cifra = (pagina: Page, nombre: string) => pagina.locator(`[data-cifra="${nombre}"]`);

test('las cifras de Resultados coinciden con resumen.json y con el afiche', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/resultados');
  await expect(page).toHaveTitle('Resultados');
  await expect(page.locator('h1')).toHaveText('Resultados');
  await expect(page.getByRole('link', { name: 'Resultados' })).toHaveClass(/activo/);

  // Los datos (afiche: 99.779, 346, 28, 8.304).
  const suma = r.total_pais_2025.reduce((s, t) => s + t.registrado, 0);
  expect(suma).toBe(r.total_registrado_2025);
  await expect(cifra(page, 'total-registrado')).toHaveText(miles(r.total_registrado_2025));
  await expect(cifra(page, 'comunas')).toHaveText(String(r.datos.comunas));
  await expect(cifra(page, 'trimestres')).toHaveText(String(r.datos.trimestres));
  expect(r.datos.trimestres).toBe((r.datos.ultimo_ano - r.datos.primer_ano + 1) * 4);
  await expect(cifra(page, 'filas')).toHaveText(miles(r.datos.filas_modelo));
  expect(r.datos.filas_modelo).toBe(r.datos.comunas * (r.datos.trimestres - 4));

  // Titular del error.
  const m = r.mae_prueba_2025;
  const gana = r.grupos.every((g) => g.error_relativo_2025 < (r.error_relativo_grupos_reglas_2025.mismo_trimestre_ano_anterior[g.id] ?? 0));
  await expect(cifra(page, 'titular')).toHaveText(
    `El modelo se equivoca en ${coma(m.modelo, 2)} registros por comuna y trimestre: ${pct(1 - m.modelo / m.mismo_trimestre_ano_anterior)} menos que repetir el año anterior${gana ? ', y gana en los cuatro tamaños de comuna.' : '.'}`,
  );

  // Error por tamaño (tabla del gráfico).
  for (const g of r.grupos) {
    await expect(cifra(page, `modelo-${g.id}`)).toHaveText(pct(g.error_relativo_2025));
    await expect(cifra(page, `regla-${g.id}`)).toHaveText(pct(r.error_relativo_grupos_reglas_2025.mismo_trimestre_ano_anterior[g.id] ?? NaN));
  }

  // Total del país: el segundo trimestre queda +9,2 % sobre lo registrado.
  const t2 = r.total_pais_2025.find((t) => t.periodo.endsWith('T2'));
  if (!t2) throw new Error('falta T2');
  const relativa = (t2.pronostico - t2.registrado) / t2.registrado;
  await expect(cifra(page, 't2')).toHaveText(`+${coma(relativa * 100, 1)} %`);
  for (const t of r.total_pais_2025) {
    const d = (t.pronostico - t.registrado) / t.registrado;
    await expect(cifra(page, `diferencia-${t.periodo}`)).toHaveText(`${d > 0 ? '+' : '−'}${coma(Math.abs(d) * 100, 1)} %`);
  }

  // Alertas (afiche: 58 de 149).
  const a = r.alertas_2025;
  await expect(cifra(page, 'alertas')).toHaveText(String(a.aciertos));
  await expect(page.getByText(`de las ${a.alertas} alertas acertaron`)).toBeVisible();
  await expect(page.getByText(`de los ${a.aumentos_altos_reales} aumentos altos que hubo tuvieron alerta`)).toBeVisible();

  // Error por año.
  for (const [ano, mae] of Object.entries(r.mae_por_ano)) {
    await expect(cifra(page, `mae-${ano}`)).toHaveText(coma(mae, 2));
  }

  // Tres gráficos dibujados.
  await expect(page.locator('div[role="img"] svg')).toHaveCount(3);
  await page.screenshot({ path: 'pruebas/capturas/resultados_1440.png', fullPage: true });
});

test('Resultados en celular: sin scroll horizontal y menú en una línea', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/resultados');
  await expect(page.locator('div[role="img"] svg')).toHaveCount(3);
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho).toBeLessThanOrEqual(390);
  const enlaces = page.getByRole('navigation', { name: 'Principal' }).getByRole('link');
  await expect(enlaces).toHaveCount(3);
  const alturas = await enlaces.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(alturas).size).toBe(1);
  await page.screenshot({ path: 'pruebas/capturas/resultados_390.png', fullPage: true });
});

test('el menú lleva a Resultados desde una ficha', async ({ page }) => {
  await page.goto('/comuna/quilpue');
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Resultados' }).click();
  await expect(page).toHaveURL(/\/resultados$/);
  await expect(page.locator('h1')).toHaveText('Resultados');
});
