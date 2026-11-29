"""Rutas, años, variables e hiperparámetros. Nada de esto se cambia sin acuerdo del grupo."""
from dataclasses import dataclass
from pathlib import Path

OBJETIVO = 'objetivo_victimas_mujeres_vif'

# Conjunto B, en este orden (diccionario_variables.csv, iteración B).
VARIABLES = [
    'poblacion_femenina',
    'trimestre',
    'victimas_trimestre_anterior',
    'victimas_mismo_trimestre_ano_anterior',
    'prop_fem_menor_14',
    'prop_fem_14_17',
    'prop_fem_18_29',
    'prop_fem_30_44',
    'prop_fem_45_64',
    'prop_fem_65_mas',
]

HIPERPARAMETROS = dict(
    n_estimators=100,
    max_depth=20,
    min_samples_leaf=5,
    max_features=0.33,
    random_state=42,
    n_jobs=-1,
)

RANGOS_EDAD = ['menor_14', '14_17', '18_29', '30_44', '45_64', '65_mas']
CORTES_EDAD = [-1, 13, 17, 29, 44, 64, float('inf')]

PRIMER_ANO_REGISTROS = 2019
PRIMER_ANO_BASE = 2020
ULTIMO_ANO_DATOS = 2025
ANOS_HISTORIA = [2022, 2023, 2024, 2025]
ANO_PRONOSTICO = 2026
TRIMESTRE_PRONOSTICO = 1
PERIODO_PRONOSTICO = '2026_T1'
DATOS_HASTA = '2025_T4'

GRUPOS = ['grupo_1', 'grupo_2', 'grupo_3', 'grupo_4']
NOMBRES_GRUPOS = {
    'grupo_1': 'Comunas más chicas',
    'grupo_2': 'Comunas chicas a medianas',
    'grupo_3': 'Comunas medianas a grandes',
    'grupo_4': 'Comunas más grandes',
}

# Valores oficiales de ENTREGA_3 que el pipeline debe reproducir (02_datos_y_modelo.md §6).
MAE_OFICIAL = {2022: 10.32, 2023: 9.23, 2024: 9.54, 2025: 8.64}
TOLERANCIA_MAE = 0.03
UMBRALES_2025 = {'grupo_1': 3, 'grupo_2': 6, 'grupo_3': 9, 'grupo_4': 23}
ALERTAS_2025 = 149
ACIERTOS_2025 = 58
TOLERANCIA_ALERTAS = 3
FILAS_BASE = 8304
COMUNAS = 346
TOTAL_REGISTRADO_2025 = 99779

HOJA_INE = 'Est. y Proy. de Pob. Comunal'
COLUMNA_SEXO_INE = 'Sexo\n1=Hombre\n2=Mujer'


@dataclass(frozen=True)
class Rutas:
    base_modelamiento: Path
    poblacion_ine: Path
    proporciones_control: Path
    predicciones_2025: Path
    salida: Path


def resolver_rutas(datos: str, salida: str) -> Rutas:
    """Acepta la carpeta que contiene ENTREGA_3 o la propia ENTREGA_3."""
    raiz = Path(datos).expanduser().resolve()
    entrega = raiz / 'ENTREGA_3' if (raiz / 'ENTREGA_3').is_dir() else raiz
    rutas = Rutas(
        base_modelamiento=entrega / 'datos' / 'entrada' / 'base_modelamiento.csv',
        poblacion_ine=entrega / 'datos' / 'entrada' / 'poblacion_ine_comunas.xlsx',
        proporciones_control=entrega / 'datos' / 'procesados' / 'poblacion_femenina_proporciones.csv',
        predicciones_2025=entrega / 'resultados' / 'predicciones_2025.csv',
        salida=Path(salida).expanduser().resolve(),
    )
    for nombre in ('base_modelamiento', 'poblacion_ine', 'proporciones_control'):
        ruta = getattr(rutas, nombre)
        if not ruta.is_file():
            raise SystemExit(f'No encontré {ruta}. Pasa en --datos la carpeta que contiene ENTREGA_3.')
    return rutas
