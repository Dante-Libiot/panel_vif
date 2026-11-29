"""Construcción de la base (02_datos_y_modelo.md §2.1 a §2.3), igual que los notebooks 01 y 02."""
import numpy as np
import pandas as pd

from . import config as c


def leer_registros(rutas: c.Rutas) -> pd.DataFrame:
    registros = pd.read_csv(rutas.base_modelamiento, dtype={'codigo_comuna': str})
    columnas = ['codigo_comuna', 'comuna', 'ano', 'trimestre', 'periodo', 'poblacion_femenina', 'victimas_mujeres_vif']
    return registros[columnas].sort_values(['codigo_comuna', 'ano', 'trimestre']).reset_index(drop=True)


def leer_ine(rutas: c.Rutas, anos: list[int]) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Devuelve (población femenina por rango y proporciones por comuna y año, regiones por comuna)."""
    columnas_anos = [f'Poblacion {ano}' for ano in anos]
    ine = pd.read_excel(
        rutas.poblacion_ine,
        sheet_name=c.HOJA_INE,
        usecols=['Region', 'Nombre Region', 'Comuna', c.COLUMNA_SEXO_INE, 'Edad'] + columnas_anos,
    )
    ine['codigo_comuna'] = ine['Comuna'].astype(str).str.zfill(5)

    regiones = (
        ine[['codigo_comuna', 'Region', 'Nombre Region']]
        .drop_duplicates()
        .rename(columns={'Region': 'region_numero', 'Nombre Region': 'region'})
    )
    regiones['region_codigo'] = regiones['codigo_comuna'].str[:2]

    mujeres = ine.loc[ine[c.COLUMNA_SEXO_INE].eq(2), ['codigo_comuna', 'Edad'] + columnas_anos]
    larga = mujeres.melt(id_vars=['codigo_comuna', 'Edad'], value_vars=columnas_anos, var_name='ano', value_name='poblacion')
    larga['ano'] = larga['ano'].str.replace('Poblacion ', '', regex=False).astype(int)
    columnas_rangos = [f'pob_fem_{r}' for r in c.RANGOS_EDAD]
    larga['rango_edad'] = pd.cut(larga['Edad'], bins=c.CORTES_EDAD, labels=columnas_rangos)
    por_edad = (
        larga.groupby(['codigo_comuna', 'ano', 'rango_edad'], observed=True)['poblacion']
        .sum()
        .unstack('rango_edad')
        .reset_index()
    )
    por_edad.columns.name = None
    por_edad['poblacion_femenina_ine'] = por_edad[columnas_rangos].sum(axis=1)
    for r in c.RANGOS_EDAD:
        por_edad[f'prop_fem_{r}'] = por_edad[f'pob_fem_{r}'] / por_edad['poblacion_femenina_ine']
    por_edad = por_edad.sort_values(['codigo_comuna', 'ano']).reset_index(drop=True)
    return por_edad, regiones.reset_index(drop=True)


def comprobar_proporciones(proporciones: pd.DataFrame, rutas: c.Rutas) -> float:
    """Compara 2019 a 2025 con poblacion_femenina_proporciones.csv. Devuelve la mayor diferencia."""
    control = pd.read_csv(rutas.proporciones_control, dtype={'codigo_comuna': str})
    columnas = [f'prop_fem_{r}' for r in c.RANGOS_EDAD] + ['poblacion_femenina_ine']
    propias = proporciones.loc[proporciones['ano'].between(2019, 2025)]
    unidas = propias.merge(control, on=['codigo_comuna', 'ano'], suffixes=('', '_control'), validate='one_to_one')
    if len(unidas) != len(control) or len(control) != 2422:
        raise SystemExit(f'Proporciones: se esperaban 2.422 filas de control y se cruzaron {len(unidas)} de {len(control)}.')
    return float(max(np.abs(unidas[col] - unidas[f'{col}_control']).max() for col in columnas))


def construir_base(registros: pd.DataFrame, proporciones: pd.DataFrame) -> pd.DataFrame:
    """Base de modelamiento 2020 T1 a 2025 T4 con rezagos y proporciones (8.304 filas)."""
    base = registros.merge(
        proporciones[['codigo_comuna', 'ano'] + [f'prop_fem_{r}' for r in c.RANGOS_EDAD]],
        on=['codigo_comuna', 'ano'],
        how='left',
        validate='many_to_one',
    )
    base = base.sort_values(['codigo_comuna', 'ano', 'trimestre']).reset_index(drop=True)
    por_comuna = base.groupby('codigo_comuna', sort=False)['victimas_mujeres_vif']
    base['victimas_trimestre_anterior'] = por_comuna.shift(1)
    base['victimas_mismo_trimestre_ano_anterior'] = por_comuna.shift(4)
    base = base.loc[base['ano'].ge(c.PRIMER_ANO_BASE)].copy()
    base = base.dropna(subset=['victimas_trimestre_anterior', 'victimas_mismo_trimestre_ano_anterior'])
    for col in ['victimas_trimestre_anterior', 'victimas_mismo_trimestre_ano_anterior']:
        base[col] = base[col].astype(int)
    base = base.rename(columns={'victimas_mujeres_vif': c.OBJETIVO})
    return base.reset_index(drop=True)
