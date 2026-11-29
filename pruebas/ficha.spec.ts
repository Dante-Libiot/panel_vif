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
  proporciones_2026: Record<string, number>;
  error_comuna_2025: { mae: number; promedio_registrado: number };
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
type Resumen = {
  grupos: { id: string; nombre: string; poblacion_hasta: number | null; mae_2025: number; error_relativo_2025: number }[];
};

const comunas = leer<Indice[]>('comunas.json');
const resumen = leer<Resumen>('resumen.json');

// Formato esperado, escrito aparte de src/lib/formato.ts para no probar el código consigo mismo.
const redondo = (x: number) => Math.round(Math.round(x * 1e6) / 1e6);
const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const entero = (x: number) => (redondo(x) < 0 ? `−${miles(-redondo(x))}` : miles(redondo(x)));
const signo = (n: number) => (n > 0 ? `+${miles(n)}` : n < 0 ? `−${miles(-n)}` : '0');

const cifra = (pagina: Page, nombre: string) => pagina.locator(`[data-cifra="${nombre}"]`);
const pct = (x: number) => `${redondo(x * 100)} %`;
const coma1 = (x: number) => x.toFixed(1).replace('.', ',');

// Rótulos y cortes escritos aparte: pd.cut del pipeline con bins [-1, 13, 17, 29, 44, 64, inf].
const EDADES: [string, string][] = [
  ['menor_14', '0 a 13 años'],
  ['14_17', '14 a 17 años'],
  ['18_29', '18 a 29 años'],
  ['30_44', '30 a 44 años'],
  ['45_64', '45 a 64 años'],
  ['65_mas', '65 años o más'],
];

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
    // 02_datos_y_modelo.md §3.2: el pronóstico lleva la etiqueta con el último trimestre de datos.
    await expect(cifra(page, 'datos-hasta')).toHaveText('pronóstico con datos hasta 2025 T4');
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
      await expect(page.getByText(`aumento alto frente a ${ano - 1} ${p.periodo.slice(5)}, para su tamaño`)).toBeVisible();
      await expect(page.getByRole('link', { name: 'qué significa' })).toHaveAttribute('href', '/como-funciona');
      await expect(cifra(page, 'diferencia')).toHaveCSS('color', 'rgb(164, 82, 15)');
    } else {
      await expect(page.getByText(`diferencia frente a ${ano - 1} ${p.periodo.slice(5)}`)).toBeVisible();
      await expect(cifra(page, 'diferencia')).toHaveCSS('color', 'rgb(111, 58, 141)');
    }
    await expect(
      page.getByText(`El último punto es el pronóstico de ${periodo} con su rango, calculado con lo registrado hasta 2025 T4.`),
    ).toBeVisible();
    // La línea naranja une el pronóstico con el mismo trimestre del año anterior.
    const mismoPeriodo = `${ano - 1} ${periodo.slice(5)}`;
    await expect(page.getByText(`Comparación con ${mismoPeriodo}`)).toBeVisible();
    await expect(page.getByText(`La línea naranja lo une con ${mismoPeriodo}, el trimestre contra el que se mide el aumento.`)).toBeVisible();
    await expect(page.locator('[role="img"] svg [stroke="#E9822B"]').first()).toBeAttached();

    // Las mujeres de la comuna: torta de edades, tamaño con sus cortes y error 2025.
    const mujeres = page.locator('section[aria-labelledby="titulo-mujeres"]');
    await expect(mujeres.locator('h2')).toHaveText(`Las mujeres de ${comuna.nombre}`);
    for (const [clave, rotulo] of EDADES) {
      const fila = mujeres.locator('li', { hasText: rotulo });
      await expect(fila.locator(`[data-cifra="edad-${clave}"]`)).toHaveText(pct(comuna.proporciones_2026[clave] ?? NaN));
    }
    expect(Object.values(comuna.proporciones_2026).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 2);
    await expect(mujeres.locator('svg path')).toHaveCount(6);
    const i = resumen.grupos.findIndex((g) => g.id === comuna.grupo);
    const grupo = resumen.grupos[i];
    if (!grupo) throw new Error('grupo');
    const antes = resumen.grupos[i - 1]?.poblacion_hasta ?? null;
    const hasta = grupo.poblacion_hasta;
    const rango =
      antes === null
        ? `hasta ${entero(Math.floor(hasta ?? 0))} mujeres`
        : hasta === null
          ? `más de ${entero(Math.floor(antes))} mujeres`
          : `entre ${entero(Math.floor(antes) + 1)} y ${entero(Math.floor(hasta))} mujeres`;
    const delGrupo = comunas.filter((c) => c.grupo === comuna.grupo).length;
    await expect(cifra(page, 'grupo')).toHaveText(grupo.nombre);
    await expect(cifra(page, 'grupo-rango')).toHaveText(`${rango}, ${delGrupo} comunas en este grupo.`);
    // La población de 2026 cae dentro de los cortes de su grupo.
    expect(comuna.poblacion_femenina_2026).toBeGreaterThan(antes ?? -1);
    expect(comuna.poblacion_femenina_2026).toBeLessThanOrEqual(hasta ?? Infinity);
    const e = comuna.error_comuna_2025;
    await expect(cifra(page, 'error-comuna')).toHaveText(
      `En promedio ${coma1(e.mae)} por trimestre, el ${pct(e.mae / e.promedio_registrado)} de lo registrado`,
    );
    await expect(cifra(page, 'error-grupo')).toHaveText(
      `En promedio ${coma1(grupo.mae_2025)} por trimestre, el ${pct(grupo.error_relativo_2025)} de lo registrado`,
    );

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
    await expect(page.locator('section[aria-labelledby="titulo-mujeres"]')).toBeHidden();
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
