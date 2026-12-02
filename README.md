# Panel comunal de VIF

Sitio estático donde una municipalidad busca su comuna y ve cuántas mujeres se espera que queden registradas como víctimas de VIF el próximo trimestre, con el error típico del modelo para comunas de su tamaño. Sale del Proyecto Semestral de Data Science del grupo 7 (UDP, 2026-2).

## Regenerar los datos

Requiere Python 3.10 o superior. Desde la raíz del repo:

```bash
python -m venv .venv
.venv\Scripts\activate            # en Windows (en macOS o Linux: source .venv/bin/activate)
pip install -r pipeline/requirements.txt
python -m pipeline.main --datos "<carpeta que contiene ENTREGA_3>"
```

Escribe los JSON en `public/datos/` y termina con la tabla de `pipeline/verificar.py`; si alguna verificación falla, se detiene con error. Las versiones están fijadas: con scikit-learn 1.6.1 las predicciones de 2025 son idénticas a `ENTREGA_3/resultados/predicciones_2025.csv`.

## Correr el sitio

Requiere Node 22.12 o superior.

```bash
npm install
npm run dev        # desarrollo en http://localhost:5173
npm run build      # construye dist/
npm run preview    # sirve dist/ en http://localhost:4173 (respaldo sin internet)
npm test           # pruebas del formato de cifras (Vitest)
npm run pruebas    # pruebas de las pantallas con Playwright, después de npm run build
```

La primera vez que se corren las pruebas de pantallas hay que instalar el navegador: `npx playwright install chromium`.

## Publicar

- Producción (la URL del QR) solo recibe versiones aprobadas por el grupo.
- Desde esta carpeta: `npx vercel` crea una vista previa y `npx vercel --prod` publica en producción.
- Cada versión aprobada se archiva en `public/versiones/vN/` y se abre en `/versiones/vN/`. Desde el 2026-11-30 el sitio no muestra la página `/versiones` (ver DECISIONES.md); el registro está en `VERSIONES.md`.
- Para archivar, con el árbol de git limpio en `main`: `npm run archivar -- v3 "Qué cambió" "Quién aprobó"`. Construye la versión con `vite build --base=/versiones/vN/ --mode archivar` (ese modo no copia `public/`), copia datos, fuentes y los `logo_vif*`, toma las capturas, actualiza `versiones.json` y `VERSIONES.md`, hace el commit "Archiva vN" y crea el tag `vN`.

## De dónde salen los datos

Registros de víctimas de VIF por comuna y trimestre del CEAD (Subsecretaría de Prevención del Delito) y proyecciones de población del INE. El modelo es un random forest (conjunto B) entrenado con 2020 a 2025; el sitio no calcula nada, solo muestra los JSON del pipeline.

- https://cead.minsegpublica.gob.cl/estadisticas-delictuales/
- https://www.ine.gob.cl/estadisticas-por-tema/demografia-y-poblacion/estimaciones-y-proyecciones-de-poblacion
