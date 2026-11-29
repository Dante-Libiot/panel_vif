"""Pronóstico del próximo trimestre, 2026 T1 con datos hasta 2025 T4 (02_datos_y_modelo.md §3.2)."""
import pandas as pd

from . import config as c
from .modelo import entrenar, predecir


def filas_proximo_trimestre(base: pd.DataFrame, poblacion: pd.DataFrame) -> pd.DataFrame:
    ultimo = base.loc[base['ano'].eq(c.ULTIMO_ANO_DATOS) & base['trimestre'].eq(4), ['codigo_comuna', 'comuna', c.OBJETIVO]]
    mismo = base.loc[base['ano'].eq(c.ULTIMO_ANO_DATOS) & base['trimestre'].eq(c.TRIMESTRE_PRONOSTICO), ['codigo_comuna', c.OBJETIVO]]
    pob = poblacion.loc[poblacion['ano'].eq(c.ANO_PRONOSTICO)]
    columnas_prop = [f'prop_fem_{r}' for r in c.RANGOS_EDAD]

    filas = (
        ultimo.rename(columns={c.OBJETIVO: 'victimas_trimestre_anterior'})
        .merge(mismo.rename(columns={c.OBJETIVO: 'victimas_mismo_trimestre_ano_anterior'}), on='codigo_comuna', validate='one_to_one')
        .merge(
            pob[['codigo_comuna', 'poblacion_femenina_ine'] + columnas_prop].rename(columns={'poblacion_femenina_ine': 'poblacion_femenina'}),
            on='codigo_comuna',
            how='left',
            validate='one_to_one',
        )
    )
    filas['ano'] = c.ANO_PRONOSTICO
    filas['trimestre'] = c.TRIMESTRE_PRONOSTICO
    filas['periodo'] = c.PERIODO_PRONOSTICO
    if len(filas) != c.COMUNAS or filas[c.VARIABLES].isna().any().any():
        raise SystemExit('Pronóstico 2026 T1: faltan comunas o datos de población 2026 del INE.')
    return filas.sort_values('codigo_comuna').reset_index(drop=True)


def pronosticar(base: pd.DataFrame, filas: pd.DataFrame) -> pd.DataFrame:
    if len(base) != c.FILAS_BASE:
        raise SystemExit(f'El modelo final se entrena con {c.FILAS_BASE} filas y la base tiene {len(base)}.')
    modelo = entrenar(base, c.PRIMER_ANO_BASE, c.ULTIMO_ANO_DATOS)
    filas = filas.copy()
    filas['prediccion'] = predecir(modelo, filas)
    return filas
