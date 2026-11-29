import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Ficha de comuna (Fase 2): cada cifra visible se compara con su JSON, capturas a 390 y 1440 px
// y la vista de impresión en una sola hoja A4.

const datos = join(import.meta.dirname, '..', 'public', 'datos');
const leer = <T>(archivo: string): T => JSON.parse(readFileSync(join(datos, archivo), 'utf8')) as T;

type Indice = { codigo: string; slug: string; nombre: string; region: string; grupo: string };
type Comuna = {
  nombre: string;
  region: string;
  grupo: string;
  poblacion_femenina_2026: number;
  proximo: {
    periodo: string;
    pronostico: number;
    trimestre_anterior: number;
    mismo_trimestre_ano_anterior: number;
    alerta: boolean;
    error_tipico_grupo: number;
  };
  historia: { periodo: string; registrado: number; pronostico: number | null }[];
};
type Resumen = { grupos: { id: string; nombre: string }[] };

const comunas = leer<Indice[]>('comunas.json');
const resumen = leer<Resumen>('resumen.json');

// Formato esperado, escrito aparte de src/lib/formato.ts para no probar el código consigo mismo.
const redondo = (x: number) => Math.round(Math.round(x * 1e6) / 1e6);
const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const entero = (x: number) => (redondo(x) < 0 ? `−${miles(-redondo(x))}` : miles(redondo(x)));
const signo = (n: number) => (n > 0 ? `+${miles(n)}` : n < 0 ? `−${miles(-n)}` : '0');

const cifra = (pagina: Page, nombre: string) => pagina.locator(`[data-cifra="${nombre}"]`);

for (const slug of ['quilicura', 'alto-hospicio', 'zapallar', 'quilpue']) {
  const indice = comunas.find((c) => c.slug === slug);
  if (!indice) throw new Error(`No está ${slug} en comunas.json`);
  const comuna = leer<Comuna>(`comuna/${indice.codigo}.json`);
  const p = comuna.proximo;
  const periodo = p.periodo.replace('_', ' ');
  const ano = Number(p.periodo.slice(0, 4));

  test(`${comuna.nombre}: cifras iguales al JSON`, async ({ page }) => {
    await page.goto(`/comuna/${slug}`);
    await expect(page).toHaveTitle(`${comuna.nombre}: pronóstico de VIF registrada`);
    await expect(page.locator('h1')).toHaveText(comuna.nombre);
    await expect(cifra(page, 'pronostico')).toHaveText(entero(p.pronostico));
    const bajo = Math.max(p.pronostico - p.error_tipico_grupo, 0);
    await expect(cifra(page, 'rango')).toHaveText(`entre ${entero(bajo)} y ${entero(p.pronostico + p.error_tipico_grupo)}`);
    await expect(page.getByText(`esperadas para ${periodo}`)).toBeVisible();
    await expect(cifra(page, 'region')).toHaveText(comuna.region);
    await expect(cifra(page, 'poblacion')).toHaveText(`${entero(comuna.poblacion_femenina_2026)} en ${ano}`);
    await expect(cifra(page, 'tamano')).toHaveText(resumen.grupos.find((g) => g.id === comuna.grupo)?.nombre ?? '?');
    await expect(cifra(page, 'mismo-trimestre')).toHaveText(entero(p.mismo_trimestre_ano_anterior));
    await expect(page.getByText(`mismo trimestre de ${ano - 1}`)).toBeVisible();
    await expect(cifra(page, 'trimestre-anterior')).toHaveText(entero(p.trimestre_anterior));
    const ultimo = comuna.historia.at(-1);
    await expect(page.getByText(`trimestre anterior, ${ultimo?.periodo.replace('_', ' ')}`)).toBeVisible();
    expect(ultimo?.registrado).toBe(p.trimestre_anterior);

    const diferencia = redondo(p.pronostico) - redondo(p.mismo_trimestre_ano_anterior);
    await expect(cifra(page, 'diferencia')).toHaveText(signo(diferencia));
    if (p.alerta) {
      await expect(page.getByText('aumento alto para su tamaño')).toBeVisible();
      await expect(page.getByRole('link', { name: 'qué significa' })).toHaveAttribute('href', '/como-funciona');
      await expect(cifra(page, 'diferencia')).toHaveCSS('color', 'rgb(164, 82, 15)');
    } else {
      await expect(page.getByText(`diferencia frente a ${ano - 1} ${p.periodo.slice(5)}`)).toBeVisible();
      await expect(cifra(page, 'diferencia')).toHaveCSS('color', 'rgb(111, 58, 141)');
    }
    await expect(page.getByText(`El último punto es el pronóstico de ${periodo} con su rango.`)).toBeVisible();

    // "Ver como tabla": 24 trimestres más el próximo, con los mismos valores del JSON.
    await page.getByText('Ver como tabla').click();
    const filas = page.locator('table tbody tr');
    await expect(filas).toHaveCount(25);
    for (const [i, h] of comuna.historia.entries()) {
      const celdas = filas.nth(i).locator('th, td');
      await expect(celdas.nth(0)).toHaveText(h.periodo.replace('_', ' '));
      await expect(celdas.nth(1)).toHaveText(entero(h.registrado));
      const conocido = h.periodo.startsWith(String(ano - 1)) && h.pronostico !== null;
      await expect(celdas.nth(2)).toHaveText(conocido ? entero(h.pronostico ?? 0) : '');
    }
  });

  for (const ancho of [390, 1440]) {
    test(`${comuna.nombre}: captura a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: ancho > 640 ? 900 : 844 });
      await page.goto(`/comuna/${slug}`);
      await expect(page.locator('div[role="img"] svg')).toHaveCount(2);
      const cuerpo = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(cuerpo, 'sin scroll horizontal').toBeLessThanOrEqual(ancho);
      await page.screenshot({ path: `pruebas/capturas/ficha_${slug}_${ancho}.png`, fullPage: true });
    });
  }

  test(`${comuna.nombre}: la impresión cabe en una hoja A4`, async ({ page }) => {
    await page.goto(`/comuna/${slug}`);
    await expect(page.locator('div[role="img"] svg')).toHaveCount(2);
    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize({ width: 794, height: 1123 });
    await page.waitForTimeout(200);
    const pdf = await page.pdf({ format: 'A4', printBackground: true, path: `pruebas/capturas/ficha_${slug}.pdf` });
    const paginas = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(paginas.length).toBe(1);
  });
}

test('una comuna que no existe muestra la página no encontrada', async ({ page }) => {
  await page.goto('/comuna/no-existe');
  await expect(page.locator('h1')).toHaveText('No encontramos esa página');
});

test('si los datos no cargan, aparece el mensaje y Reintentar los vuelve a pedir', async ({ page }) => {
  let fallar = true;
  await page.route('**/datos/comuna/*.json', (ruta) => (fallar ? ruta.abort() : ruta.continue()));
  await page.goto('/comuna/quilpue');
  await expect(page.getByText('No pudimos cargar los datos de esta comuna.')).toBeVisible();
  await expect(page.getByText('Revisa tu conexión y vuelve a intentar.')).toBeVisible();
  fallar = false;
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.locator('h1')).toHaveText('Quilpué');
});
