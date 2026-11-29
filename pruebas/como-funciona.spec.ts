import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

// Cómo funciona (Fase 4) y /versiones.

const leer = <T>(ruta: string): T => JSON.parse(readFileSync(join(import.meta.dirname, '..', 'public', ruta), 'utf8')) as T;
type Resumen = {
  mae_por_ano: Record<string, number>;
  grupos: { id: string; nombre: string; mae_2025: number; error_relativo_2025: number }[];
};
const resumen = leer<Resumen>('datos/resumen.json');
const coma = (x: number, d: number) => x.toFixed(d).replace('.', ',');

test('cada cifra de Cómo funciona coincide con resumen.json', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/como-funciona');
  await expect(page).toHaveTitle('Cómo funciona');
  await expect(page.locator('h1')).toHaveText('Cómo funciona');
  const anos = Object.keys(resumen.mae_por_ano);
  expect(anos).toEqual(['2022', '2023', '2024', '2025']);
  for (const a of anos) {
    await expect(page.locator(`[data-cifra="mae-${a}"]`)).toHaveText(coma(resumen.mae_por_ano[a] ?? NaN, 2));
  }
  await expect(page.getByText('2025 (prueba final)')).toBeVisible();
  for (const g of resumen.grupos) {
    await expect(page.locator(`[data-cifra="mae-${g.id}"]`)).toHaveText(coma(g.mae_2025, 1));
    await expect(page.locator(`[data-cifra="relativo-${g.id}"]`)).toHaveText(
      `${Math.round(g.error_relativo_2025 * 100)} % de lo registrado`,
    );
  }
  for (const texto of ['Más chicas', 'Chicas a medianas', 'Medianas a grandes', 'Más grandes']) {
    await expect(page.getByText(texto, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole('row', { name: /Prueba final/ }).locator('td').last()).toHaveCSS(
    'background-color',
    'rgb(233, 130, 43)',
  );
  await expect(page.getByRole('link', { name: /CEAD/ })).toHaveAttribute('href', 'https://cead.spd.gov.cl/estadisticas-delictuales/?r=1');
  await expect(page.getByRole('link', { name: /INE/ })).toHaveAttribute('href', /ine\.gob\.cl/);
  await page.screenshot({ path: 'pruebas/capturas/como_funciona_1440.png', fullPage: true });
});

test('Cómo funciona en celular, sin scroll horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/como-funciona');
  await expect(page.locator('[data-cifra="mae-2025"]')).toHaveText(coma(resumen.mae_por_ano['2025'] ?? NaN, 2));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'pruebas/capturas/como_funciona_390.png', fullPage: true });
});

test('"qué significa" en una ficha con aumento alto lleva a Cómo funciona', async ({ page }) => {
  await page.goto('/comuna/quilpue');
  await page.getByRole('link', { name: 'qué significa' }).click();
  await expect(page.locator('h1')).toHaveText('Cómo funciona');
});

test('/versiones lista las versiones archivadas, de la más nueva a la más antigua', async ({ page }) => {
  const versiones = leer<{ version: string; cambio: string; aprobo: string }[]>('versiones/versiones.json');
  await page.goto('/');
  await page.getByRole('link', { name: 'Versiones' }).click();
  await expect(page).toHaveURL(/\/versiones$/);
  const filas = page.locator('main ol li');
  await expect(filas).toHaveCount(versiones.length);
  const ultima = versiones.at(-1);
  await expect(filas.first()).toContainText(ultima?.cambio ?? '?');
  await expect(filas.first()).toContainText(`Aprobó: ${ultima?.aprobo}`);
  await expect(filas.first()).toContainText('Es la que abre el QR');
  await expect(page.getByText('Es la que abre el QR')).toHaveCount(1);
  await expect(filas.first().getByRole('link', { name: 'Abrir esta versión' })).toHaveAttribute('href', `/versiones/${ultima?.version}/`);
});

test('una versión archivada abre con sus propios archivos', async ({ page }) => {
  await page.goto('/versiones/v1/');
  await expect(page.locator('h1')).toContainText('Cuántas mujeres');
  const recursos = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name));
  expect(recursos.filter((r) => r.includes('/assets/')).every((r) => r.includes('/versiones/v1/'))).toBe(true);
});
