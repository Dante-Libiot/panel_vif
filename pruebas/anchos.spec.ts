import { expect, test } from '@playwright/test';

// Anchos intermedios (tablet, notebook con zoom): en la portada ningún texto ni el buscador
// se monta sobre el mosaico o el gráfico, y ninguna página tiene scroll horizontal.

const RUTAS = ['/', '/comuna/quilpue', '/comuna/san-pedro-de-atacama', '/comuna/pedro-aguirre-cerda', '/resultados', '/como-funciona'];
const ANCHOS = [700, 820, 959, 960, 1024, 1100, 1152, 1219, 1220, 1366];

for (const ancho of ANCHOS) {
  test(`a ${ancho} px nada se monta en la portada`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    for (const ruta of RUTAS) {
      await page.goto(ruta);
      await page.waitForLoadState('networkidle');
      const resultado = await page.evaluate(() => {
        const choca = (a: DOMRect, b: DOMRect) =>
          a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const header = document.querySelector('header');
        if (!header) return { choques: ['sin portada'], scroll: 0 };
        const capas = [...header.querySelectorAll('[class*="celdas"], div[role="img"]')].filter(
          (e) => e.getBoundingClientRect().width > 0,
        );
        const cajas = capas.map((c) => (c.querySelector('svg') ?? c).getBoundingClientRect());
        const choques = new Set<string>();
        const recorrido = document.createTreeWalker(header, NodeFilter.SHOW_TEXT);
        let nodo: Node | null;
        while ((nodo = recorrido.nextNode())) {
          const texto = nodo.textContent?.trim() ?? '';
          if (!texto || capas.some((c) => c.contains(nodo))) continue;
          const rango = document.createRange();
          rango.selectNodeContents(nodo);
          for (const r of rango.getClientRects()) for (const c of cajas) if (choca(r, c)) choques.add(texto.slice(0, 30));
        }
        for (const i of header.querySelectorAll('input'))
          for (const c of cajas) if (choca(i.getBoundingClientRect(), c)) choques.add('buscador');
        return { choques: [...choques], scroll: document.documentElement.scrollWidth };
      });
      expect(resultado.choques, `${ruta} a ${ancho} px`).toEqual([]);
      expect(resultado.scroll, `${ruta} a ${ancho} px sin scroll horizontal`).toBeLessThanOrEqual(ancho);
    }
  });
}
