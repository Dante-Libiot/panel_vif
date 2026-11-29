"""Historia fuera de muestra 2022 a 2025 (02_datos_y_modelo.md §3.1)."""
import pandas as pd

from . import config as c
from .modelo import entrenar, predecir


def historia_fuera_de_muestra(base: pd.DataFrame) -> pd.DataFrame:
    """Para cada año Y entrena desde cero con 2020..Y-1 y predice las 1.384 filas de Y."""
    partes = []
    for ano in c.ANOS_HISTORIA:
        modelo = entrenar(base, c.PRIMER_ANO_BASE, ano - 1)
        filas = base.loc[base['ano'].eq(ano)].copy()
        if len(filas) != c.COMUNAS * 4:
            raise SystemExit(f'Historia {ano}: se esperaban {c.COMUNAS * 4} filas y hay {len(filas)}.')
        filas['prediccion'] = predecir(modelo, filas)
        partes.append(filas)
    return pd.concat(partes, ignore_index=True)


def mae_por_ano(historia: pd.DataFrame) -> dict[int, float]:
    error = (historia['prediccion'] - historia[c.OBJETIVO]).abs()
    return {int(a): float(e.mean()) for a, e in error.groupby(historia['ano'])}
