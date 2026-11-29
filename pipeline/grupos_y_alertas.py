"""Grupos de tamaño, error por grupo y alertas (02_datos_y_modelo.md §3.3 y §3.4), igual que los notebooks 03 y 07."""
import pandas as pd

from . import config as c


def cortes_tamano(base: pd.DataFrame, ano: int) -> list[float]:
    """Cuartiles de población femenina entre las 346 comunas en el año de referencia."""
    referencia = base.loc[base['ano'].eq(ano), ['codigo_comuna', 'poblacion_femenina']].drop_duplicates()
    if referencia['codigo_comuna'].nunique() != c.COMUNAS:
        raise SystemExit(f'Cortes {ano}: se esperaban {c.COMUNAS} comunas.')
    return [float(x) for x in referencia['poblacion_femenina'].quantile([0.25, 0.50, 0.75]).tolist()]


def asignar_grupo(poblacion: pd.Series, cortes: list[float]) -> pd.Series:
    limites = [-float('inf')] + cortes + [float('inf')]
    return pd.cut(poblacion, bins=limites, labels=c.GRUPOS, include_lowest=True).astype(str)


def umbrales_aumento(base: pd.DataFrame, hasta: int, cortes: list[float]) -> dict[str, float]:
    """Percentil 75 del aumento real frente al mismo trimestre del año anterior, por grupo, en 2020..hasta."""
    filas = base.loc[base['ano'].between(c.PRIMER_ANO_BASE, hasta)]
    grupo = asignar_grupo(filas['poblacion_femenina'], cortes)
    aumento = filas[c.OBJETIVO] - filas['victimas_mismo_trimestre_ano_anterior']
    return {g: float(v) for g, v in aumento.groupby(grupo).quantile(0.75).items()}


def marcar_alertas(filas: pd.DataFrame, cortes: list[float], umbrales: dict[str, float], con_real: bool) -> pd.DataFrame:
    filas = filas.copy()
    filas['grupo_tamano'] = asignar_grupo(filas['poblacion_femenina'], cortes)
    filas['umbral_aumento'] = filas['grupo_tamano'].map(umbrales)
    filas['aumento_predicho'] = filas['prediccion'] - filas['victimas_mismo_trimestre_ano_anterior']
    filas['alerta'] = filas['aumento_predicho'] > filas['umbral_aumento']
    if con_real:
        filas['aumento_real'] = filas[c.OBJETIVO] - filas['victimas_mismo_trimestre_ano_anterior']
        filas['aumento_alto_real'] = filas['aumento_real'] > filas['umbral_aumento']
    return filas


def alertas_historia(base: pd.DataFrame, historia: pd.DataFrame) -> tuple[pd.DataFrame, dict[int, dict]]:
    """Cada año evaluado usa los cortes y umbrales de su propio entrenamiento (2020..Y-1)."""
    partes, detalle = [], {}
    for ano, filas in historia.groupby('ano'):
        cortes = cortes_tamano(base, int(ano) - 1)
        umbrales = umbrales_aumento(base, int(ano) - 1, cortes)
        partes.append(marcar_alertas(filas, cortes, umbrales, con_real=True))
        detalle[int(ano)] = {'cortes': cortes, 'umbrales': umbrales}
    return pd.concat(partes, ignore_index=True), detalle


def metricas_alertas(filas: pd.DataFrame) -> dict:
    alertas = int(filas['alerta'].sum())
    aciertos = int((filas['alerta'] & filas['aumento_alto_real']).sum())
    reales = int(filas['aumento_alto_real'].sum())
    return {
        'alertas': alertas,
        'aciertos': aciertos,
        'aumentos_altos_reales': reales,
        'precision': aciertos / alertas if alertas else 0.0,
        'recall': aciertos / reales if reales else 0.0,
    }


def error_por_grupo(filas: pd.DataFrame, columna: str = 'prediccion') -> dict[str, dict]:
    """MAE y error relativo (MAE / promedio registrado) por grupo de tamaño.

    columna: 'prediccion' para el modelo, o la columna de una regla simple
    ('victimas_mismo_trimestre_ano_anterior', 'victimas_trimestre_anterior').
    """
    error = (filas[columna] - filas[c.OBJETIVO]).abs()
    salida = {}
    for grupo in c.GRUPOS:
        mascara = filas['grupo_tamano'].eq(grupo)
        mae = float(error[mascara].mean())
        promedio = float(filas.loc[mascara, c.OBJETIVO].mean())
        salida[grupo] = {'mae': mae, 'promedio': promedio, 'relativo': mae / promedio}
    return salida
