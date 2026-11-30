import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

// Inicio y buscador (Fase 3, 05_construccion_y_entrega.md §3).

const datos = join(import.meta.dirname, '..', 'public', 'datos');
const leer = <T>(archivo: string): T => JSON.parse(readFileSync(join(datos, archivo), 'utf8')) as T;
type Indice = { slug: string; nombre: string; region: string; pronostico: number; mismo_trimestre_ano_anterior: number; alerta: boolean };
type Resumen = {
  trimestre_pronostico: string;
  total_pronosticado_2026T1: number;
  comunas_con_alerta_2026T1: number;
  mae_prueba_2025: { modelo: number; trimestre_anterior: number; mismo_trimestre_ano_anterior: number };
};
const comunas = leer<Indice[]>('comunas.json');
const resumen = leer<Resumen>('resumen.json');
const periodo = resumen.trimestre_pronostico.replace('_', ' ');
const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const dosDecimales = (x: number) => x.toFixed(2).replace('.', ',');

test('escribir y apretar Enter lleva a la ficha', async ({ page }) => {
  await page.goto('/');
  const campo = page.getByRole('combobox', { name: 'Busca tu comuna' });
  await campo.fill('quilpue');
  await expect(page.getByRole('option', { name: /Quilpué/ })).toBeVisible();
  await campo.press('Enter');
  await expect(page).toHaveURL(/\/comuna\/quilpue$/);
  await expect(page.locator('h1')).toHaveText('Quilpué');
});

test('"conchali" encuentra "Conchalí"', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').fill('conchali');
  await expect(page.getByRole('option').first()).toContainText('Conchalí');
  await page.getByRole('combobox').press('Enter');
  await expect(page.locator('h1')).toHaveText('Conchalí');
});

test('con las flechas se elige otra opción', async ({ page }) => {
  await page.goto('/');
  const campo = page.getByRole('combobox');
  await campo.fill('alto');
  await campo.press('ArrowDown');
  await campo.press('ArrowDown');
  const segunda = await page.getByRole('option').nth(1).textContent();
  await campo.press('Enter');
  const nombre = comunas.find((c) => segunda?.startsWith(c.nombre) && segunda === `${c.nombre}${c.region}`);
  await expect(page.locator('h1')).toHaveText(nombre?.nombre ?? '?');
});

test('búsqueda sin resultados muestra el mensaje y la sugerencia cercana', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').fill('Quilp');
  await expect(page.getByText('No hay comunas con ese nombre.')).toHaveCount(0);
  await page.getByRole('combobox').fill('Quilpe');
  await expect(page.getByText('No hay comunas con ese nombre.')).toBeVisible();
  const sugerida = page.locator('[aria-live="polite"] a');
  await expect(sugerida).toHaveText('Quilpué');
  await sugerida.click();
  await expect(page.locator('h1')).toHaveText('Quilpué');
  await page.goto('/');
  await page.getByRole('combobox').fill('xyzxyz');
  await expect(page.getByText('No hay comunas con ese nombre.')).toBeVisible();
  await expect(page.getByText('¿Buscabas')).toHaveCount(0);
});

test('en 390 × 844 el buscador se ve sin scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const caja = await page.getByRole('combobox').boundingBox();
  expect(caja).not.toBeNull();
  expect((caja?.y ?? 9999) + (caja?.height ?? 0)).toBeLessThanOrEqual(844);
  await expect(page.locator('div[role="img"] svg')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'pruebas/capturas/inicio_390.png', fullPage: true });
});

test('cifras del inicio iguales a resumen.json y comunas.json', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByText(`Todo Chile en ${periodo}`)).toBeVisible();
  await expect(page.locator('[data-cifra="total-pais"]')).toHaveText(miles(resumen.total_pronosticado_2026T1));
  await expect(page.locator('[data-cifra="comunas-con-alerta"]')).toHaveText(String(resumen.comunas_con_alerta_2026T1));
  await expect(page.locator('[data-cifra="error-medio"]')).toHaveText(dosDecimales(resumen.mae_prueba_2025.modelo));
  await expect(page.getByText(`346 comunas, en magenta las ${resumen.comunas_con_alerta_2026T1} con aumento alto`)).toBeVisible();

  // Mosaico: 346 cuadrados, los magenta son las comunas con alerta.
  const celdas = page.locator('[aria-hidden="true"] > a[title]');
  await expect(celdas).toHaveCount(346);
  const conAlerta = comunas.filter((c) => c.alerta);
  expect(conAlerta.length).toBe(resumen.comunas_con_alerta_2026T1);
  for (const c of conAlerta) {
    await expect(page.locator(`a[title="${c.nombre}"]`)).toHaveCSS('background-color', 'rgb(181, 30, 130)');
  }

  // Lista: misma cantidad, ordenada de mayor a menor aumento, con el aumento que muestra la ficha.
  await expect(page.getByRole('heading', { name: `Comunas con aumento alto esperado en ${periodo}` })).toBeVisible();
  // 02_datos_y_modelo.md §3.2: etiqueta con el último trimestre de datos.
  await expect(page.locator('[data-cifra="nota-alertas"]')).toContainText('Pronóstico con datos hasta 2025 T4.');
  const filas = page.locator('main ul li a');
  await expect(filas).toHaveCount(conAlerta.length);
  const esperadas = conAlerta
    .map((c) => ({ c, aumento: Math.round(c.pronostico) - c.mismo_trimestre_ano_anterior }))
    .sort((a, b) => b.aumento - a.aumento || a.c.nombre.localeCompare(b.c.nombre, 'es'));
  for (const [i, { c, aumento }] of esperadas.entries()) {
    await expect(filas.nth(i)).toHaveAttribute('href', `/comuna/${c.slug}`);
    await expect(filas.nth(i)).toContainText(c.nombre);
    await expect(filas.nth(i).locator('b')).toHaveText(`+${aumento}`);
  }

  // Barras de error y su tabla.
  await page.getByText('Ver como tabla').click();
  await expect(page.locator('[data-cifra="error-modelo"]')).toHaveText(dosDecimales(resumen.mae_prueba_2025.modelo));
  await expect(page.getByRole('row', { name: /Repetir el trimestre anterior/ })).toContainText(
    dosDecimales(resumen.mae_prueba_2025.trimestre_anterior),
  );
  await page.screenshot({ path: 'pruebas/capturas/inicio_1440.png', fullPage: true });
});

test('los ejemplos llevan a sus fichas', async ({ page }) => {
  await page.goto('/');
  for (const [nombre, slug] of [['Quilpué', 'quilpue'], ['Alto Hospicio', 'alto-hospicio'], ['Zapallar', 'zapallar']]) {
    await expect(page.locator('header').getByRole('link', { name: nombre, exact: true })).toHaveAttribute('href', `/comuna/${slug}`);
  }
});

test('la página no encontrada tiene el buscador', async ({ page }) => {
  await page.goto('/esto-no-existe');
  await expect(page.locator('h1')).toHaveText('No encontramos esa página');
  await page.getByRole('combobox').fill('zapallar');
  await page.getByRole('combobox').press('Enter');
  await expect(page.locator('h1')).toHaveText('Zapallar');
});

test('el logo nuevo está en el encabezado, el pie y el favicon, y el viejo ya no', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('header a').first().locator('img').first()).toHaveAttribute('src', '/logo_vif_fondo_violeta.svg');
  await expect(page.locator('footer img')).toHaveAttribute('src', '/logo_vif.svg');
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/logo_vif.svg');
  for (const archivo of ['logo_vif.svg', 'logo_vif.png', 'logo_vif_fondo_violeta.svg', 'logo_vif_2a1.png']) {
    expect((await request.get(`/${archivo}`)).status()).toBe(200);
  }
  expect(await page.locator('img[src*="logo_blanco"], img[src$="/logo.svg"]').count()).toBe(0);
});
