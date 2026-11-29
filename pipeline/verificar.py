"""Verificaciones obligatorias (02_datos_y_modelo.md §6). Falla con un mensaje claro si algo no cuadra."""
import json
import math
from pathlib import Path

import pandas as pd

from . import config as c

MAE_GRUPO_ESPERADO = {'grupo_1': 2.70, 'grupo_2': 4.72, 'grupo_3': 8.23, 'grupo_4': 18.80}
RELATIVO_GRUPO_ESPERADO = {'grupo_1': 0.33, 'grupo_2': 0.20, 'grupo_3': 0.17, 'grupo_4': 0.09}
MAE_REGLAS_ESPERADO = {'trimestre_anterior': 10.94, 'mismo_trimestre_ano_anterior': 9.81}


def _fmt(x) -> str:
    if isinstance(x, float):
        return f'{x:.4f}'.rstrip('0').rstrip('.') if not math.isnan(x) else 'NaN'
    return str(x)


def verificar(r: dict, salida: Path) -> list[tuple[str, object, object, bool]]:
    filas: list[tuple[str, object, object, bool]] = []

    def chequeo(nombre, calculado, esperado, ok):
        filas.append((nombre, calculado, esperado, bool(ok)))

    base: pd.DataFrame = r['base']
    chequeo('1. filas de la base', len(base), c.FILAS_BASE, len(base) == c.FILAS_BASE)
    chequeo('1. comunas únicas', base['codigo_comuna'].nunique(), c.COMUNAS, base['codigo_comuna'].nunique() == c.COMUNAS)
    chequeo('2. proporciones 2019-2025, mayor diferencia', r['diferencia_proporciones'], '< 1e-9', r['diferencia_proporciones'] < 1e-9)

    for ano, oficial in c.MAE_OFICIAL.items():
        mae = r['mae_por_ano'][ano]
        chequeo(f'3. MAE {ano}', mae, f'{oficial} ± {c.TOLERANCIA_MAE}', abs(mae - oficial) <= c.TOLERANCIA_MAE)

    for grupo, esperado in c.UMBRALES_2025.items():
        umbral = r['umbrales_2025'][grupo]
        chequeo(f'4. umbral 2025 {grupo}', umbral, esperado, umbral == esperado)

    m = r['metricas_alertas_2025']
    chequeo('5. alertas 2025', m['alertas'], f'{c.ALERTAS_2025} ± {c.TOLERANCIA_ALERTAS}', abs(m['alertas'] - c.ALERTAS_2025) <= c.TOLERANCIA_ALERTAS)
    chequeo('5. aciertos 2025', m['aciertos'], f'{c.ACIERTOS_2025} ± {c.TOLERANCIA_ALERTAS}', abs(m['aciertos'] - c.ACIERTOS_2025) <= c.TOLERANCIA_ALERTAS)
    chequeo('5. aumentos altos reales 2025', m['aumentos_altos_reales'], 208, m['aumentos_altos_reales'] == 208)

    archivos = list((salida / 'comuna').glob('*.json'))
    indice = json.loads((salida / 'comunas.json').read_text(encoding='utf-8'))
    chequeo('6. archivos comuna/{codigo}.json', len(archivos), c.COMUNAS, len(archivos) == c.COMUNAS)
    chequeo('6. entradas en comunas.json', len(indice), c.COMUNAS, len(indice) == c.COMUNAS)
    chequeo('6. slugs únicos', len({e['slug'] for e in indice}), c.COMUNAS, len({e['slug'] for e in indice}) == c.COMUNAS)

    predicciones = pd.concat([r['historia']['prediccion'], r['proximo']['prediccion']])
    malos = int(predicciones.isna().sum() + (predicciones < 0).sum())
    chequeo('7. pronósticos negativos o NaN', malos, 0, malos == 0)

    resumen = json.loads((salida / 'resumen.json').read_text(encoding='utf-8'))
    chequeo('8. total registrado 2025', resumen['total_registrado_2025'], c.TOTAL_REGISTRADO_2025, resumen['total_registrado_2025'] == c.TOTAL_REGISTRADO_2025)

    # Valores esperados de §3.3 y de la prueba oficial.
    for grupo in c.GRUPOS:
        e = r['error_grupo_2025'][grupo]
        chequeo(f'MAE 2025 {grupo}', e['mae'], f'{MAE_GRUPO_ESPERADO[grupo]} ± {c.TOLERANCIA_MAE}', abs(e['mae'] - MAE_GRUPO_ESPERADO[grupo]) <= c.TOLERANCIA_MAE)
        chequeo(f'error relativo 2025 {grupo}', round(e['relativo'], 2), RELATIVO_GRUPO_ESPERADO[grupo], round(e['relativo'], 2) == RELATIVO_GRUPO_ESPERADO[grupo])

    # Cifras de la página Resultados, contra el afiche de la feria (grupo 7).
    d = resumen['datos']
    chequeo('9. trimestres en los datos (afiche)', d['trimestres'], 28, d['trimestres'] == 28)
    chequeo('9. filas del modelo (afiche)', d['filas_modelo'], 8304, d['filas_modelo'] == 8304)
    afiche_regla = {'grupo_1': 0.39, 'grupo_2': 0.25, 'grupo_3': 0.20, 'grupo_4': 0.10}
    for grupo, esperado in afiche_regla.items():
        v = resumen['error_relativo_grupos_reglas_2025']['mismo_trimestre_ano_anterior'][grupo]
        chequeo(f'9. error relativo año anterior {grupo} (afiche)', v, esperado, abs(v - esperado) <= 0.005)
    t2 = next(t for t in resumen['total_pais_2025'] if t['periodo'] == '2025_T2')
    exceso = 100 * (t2['pronostico'] - t2['registrado']) / t2['registrado']
    chequeo('9. pronóstico país 2025 T2 sobre lo registrado, % (afiche)', round(exceso, 1), 9.2, round(exceso, 1) == 9.2)
    suma = sum(t['registrado'] for t in resumen['total_pais_2025'])
    chequeo('9. suma de los trimestres 2025', suma, resumen['total_registrado_2025'], suma == resumen['total_registrado_2025'])
    for regla, esperado in MAE_REGLAS_ESPERADO.items():
        valor = r['mae_reglas_2025'][regla]
        chequeo(f'MAE 2025 regla {regla}', valor, esperado, round(valor, 2) == esperado)
    if r.get('diferencia_predicciones_oficiales') is not None:
        d = r['diferencia_predicciones_oficiales']
        chequeo('predicciones 2025 vs predicciones_2025.csv (informativo)', d, 'cerca de 0', True)

    ancho = max(len(f[0]) for f in filas)
    print()
    print(f'{"verificación".ljust(ancho)}  {"calculado":>14}  {"esperado":>16}  estado')
    for nombre, calculado, esperado, ok in filas:
        print(f'{nombre.ljust(ancho)}  {_fmt(calculado):>14}  {_fmt(esperado):>16}  {"ok" if ok else "FALLA"}')
    fallas = [f for f in filas if not f[3]]
    print()
    if fallas:
        raise SystemExit(f'verificar.py: {len(fallas)} verificaciones fallaron: ' + ', '.join(f[0] for f in fallas))
    print(f'verificar.py: las {len(filas)} verificaciones pasaron.')
    return filas
