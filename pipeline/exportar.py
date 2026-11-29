"""Escribe los JSON de public/datos/ según el contrato de 02_datos_y_modelo.md §4."""
import json
import re
import unicodedata
from pathlib import Path

import pandas as pd

from . import config as c


def r1(x) -> float:
    return round(float(x), 1)


def r2(x) -> float:
    return round(float(x), 2)


def slug(nombre: str) -> str:
    sin_tildes = unicodedata.normalize('NFKD', nombre).encode('ascii', 'ignore').decode('ascii')
    sin_tildes = sin_tildes.replace("'", '')
    return re.sub(r'[^a-z0-9]+', '-', sin_tildes.lower()).strip('-')


def _escribir(ruta: Path, datos, compacto: bool = False) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    if compacto:
        texto = json.dumps(datos, ensure_ascii=False, separators=(',', ':'))
    else:
        texto = json.dumps(datos, ensure_ascii=False, indent=2)
    ruta.write_text(texto + '\n', encoding='utf-8')


def exportar(r: dict, salida: Path) -> dict:
    """r reúne todo lo calculado en main.py. Devuelve lo escrito para que verificar.py lo revise."""
    base: pd.DataFrame = r['base']
    historia: pd.DataFrame = r['historia']
    proximo: pd.DataFrame = r['proximo']
    regiones: pd.DataFrame = r['regiones'].set_index('codigo_comuna')
    poblacion_2026 = r['poblacion'].loc[r['poblacion']['ano'].eq(c.ANO_PRONOSTICO)].set_index('codigo_comuna')
    error_grupo = r['error_grupo_2025']
    h2025 = historia.loc[historia['ano'].eq(2025)]

    # Slugs únicos.
    nombres = proximo.set_index('codigo_comuna')['comuna']
    slugs = {cod: slug(nom) for cod, nom in nombres.items()}
    repetidos = {s for s in slugs.values() if list(slugs.values()).count(s) > 1}
    slugs = {cod: (f'{s}-{cod}' if s in repetidos else s) for cod, s in slugs.items()}

    # resumen.json
    mae_reglas = r['mae_reglas_2025']
    m = r['metricas_alertas_2025']
    resumen = {
        'generado': r['generado'],
        'trimestre_pronostico': c.PERIODO_PRONOSTICO,
        'datos_hasta': c.DATOS_HASTA,
        'total_registrado_2025': int(base.loc[base['ano'].eq(2025), c.OBJETIVO].sum()),
        'mae_prueba_2025': {
            'modelo': r2(r['mae_por_ano'][2025]),
            'trimestre_anterior': r2(mae_reglas['trimestre_anterior']),
            'mismo_trimestre_ano_anterior': r2(mae_reglas['mismo_trimestre_ano_anterior']),
        },
        'mejora_vs_ano_anterior_pct': r1(
            100 * (mae_reglas['mismo_trimestre_ano_anterior'] - r['mae_por_ano'][2025]) / mae_reglas['mismo_trimestre_ano_anterior']
        ),
        'alertas_2025': {
            'alertas': m['alertas'],
            'aciertos': m['aciertos'],
            'aumentos_altos_reales': m['aumentos_altos_reales'],
            'precision': r2(m['precision']),
            'recall': r2(m['recall']),
        },
        'mae_por_ano': {str(a): r2(v) for a, v in sorted(r['mae_por_ano'].items())},
        'grupos': [
            {
                'id': g,
                'nombre': c.NOMBRES_GRUPOS[g],
                'poblacion_hasta': r2(r['cortes_2025'][i]) if i < 3 else None,
                'mae_2025': r2(error_grupo[g]['mae']),
                'error_relativo_2025': r2(error_grupo[g]['relativo']),
                'umbral_2026T1': r2(r['umbrales_2026'][g]),
            }
            for i, g in enumerate(c.GRUPOS)
        ],
        'total_pronosticado_2026T1': r1(proximo['prediccion'].sum()),
        'comunas_con_alerta_2026T1': int(proximo['alerta'].sum()),
        # Página Resultados: lo mismo que muestra el afiche, calculado aquí.
        'datos': {
            'comunas': int(base['codigo_comuna'].nunique()),
            'trimestres': int(r['registros'][['ano', 'trimestre']].drop_duplicates().shape[0]),
            'primer_ano': int(r['registros']['ano'].min()),
            'ultimo_ano': int(r['registros']['ano'].max()),
            'filas_modelo': int(len(base)),
        },
        'error_relativo_grupos_reglas_2025': {
            regla: {g: r2(v[g]['relativo']) for g in c.GRUPOS}
            for regla, v in r['error_grupo_reglas_2025'].items()
        },
        'total_pais_2025': [
            {
                'periodo': f'2025_T{int(t)}',
                'registrado': int(filas[c.OBJETIVO].sum()),
                'pronostico': r1(filas['prediccion'].sum()),
            }
            for t, filas in h2025.groupby('trimestre')
        ],
    }
    _escribir(salida / 'resumen.json', resumen)

    # comunas.json
    indice = []
    for fila in proximo.itertuples(index=False):
        cod = fila.codigo_comuna
        anterior = int(fila.victimas_mismo_trimestre_ano_anterior)
        variacion = float(fila.prediccion) - anterior
        indice.append(
            {
                'codigo': cod,
                'nombre': fila.comuna,
                'region_codigo': regiones.loc[cod, 'region_codigo'],
                'region': regiones.loc[cod, 'region'],
                'slug': slugs[cod],
                'grupo': fila.grupo_tamano,
                'pronostico': r1(fila.prediccion),
                'mismo_trimestre_ano_anterior': anterior,
                'variacion': r1(variacion),
                'variacion_pct': round(variacion / anterior, 3) if anterior else None,
                'alerta': bool(fila.alerta),
            }
        )
    texto = '[\n' + ',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in indice) + '\n]\n'
    (salida / 'comunas.json').write_text(texto, encoding='utf-8')

    # comuna/{codigo}.json
    registros = base.set_index(['codigo_comuna', 'periodo'])[c.OBJETIVO]
    hist = historia.set_index(['codigo_comuna', 'periodo'])
    periodos = sorted(base['periodo'].unique())
    for fila in proximo.itertuples(index=False):
        cod = fila.codigo_comuna
        serie = []
        for periodo in periodos:
            punto = {'periodo': periodo, 'registrado': int(registros.loc[(cod, periodo)])}
            if (cod, periodo) in hist.index:
                h = hist.loc[(cod, periodo)]
                punto['pronostico'] = r1(h['prediccion'])
                punto['alerta'] = bool(h['alerta'])
                punto['aumento_alto_real'] = bool(h['aumento_alto_real'])
            else:
                punto['pronostico'] = None
            serie.append(punto)
        comuna_2025 = h2025.loc[h2025['codigo_comuna'].eq(cod)]
        pob = poblacion_2026.loc[cod]
        ficha = {
            'codigo': cod,
            'nombre': fila.comuna,
            'region': regiones.loc[cod, 'region'],
            'grupo': fila.grupo_tamano,
            'poblacion_femenina_2026': int(pob['poblacion_femenina_ine']),
            'proporciones_2026': {rango: round(float(pob[f'prop_fem_{rango}']), 4) for rango in c.RANGOS_EDAD},
            'proximo': {
                'periodo': c.PERIODO_PRONOSTICO,
                'pronostico': r1(fila.prediccion),
                'trimestre_anterior': int(fila.victimas_trimestre_anterior),
                'mismo_trimestre_ano_anterior': int(fila.victimas_mismo_trimestre_ano_anterior),
                'umbral_aumento': r2(fila.umbral_aumento),
                'aumento_predicho': r1(fila.aumento_predicho),
                'alerta': bool(fila.alerta),
                'error_tipico_grupo': r2(error_grupo[fila.grupo_tamano]['mae']),
            },
            'historia': serie,
            'error_comuna_2025': {
                'mae': r2((comuna_2025['prediccion'] - comuna_2025[c.OBJETIVO]).abs().mean()),
                'promedio_registrado': r1(comuna_2025[c.OBJETIVO].mean()),
            },
        }
        _escribir(salida / 'comuna' / f'{cod}.json', ficha, compacto=True)

    return {'resumen': resumen, 'indice': indice}
