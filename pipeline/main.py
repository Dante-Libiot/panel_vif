"""Corre el pipeline completo: python -m pipeline.main --datos <carpeta que contiene ENTREGA_3>."""
import argparse
from datetime import date, datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import numpy as np
import pandas as pd

from . import config as c
from .base import comprobar_proporciones, construir_base, leer_ine, leer_registros
from .exportar import exportar
from .grupos_y_alertas import (
    alertas_historia,
    cortes_tamano,
    error_por_grupo,
    marcar_alertas,
    metricas_alertas,
    umbrales_aumento,
)
from .historia import historia_fuera_de_muestra, mae_por_ano
from .pronostico import filas_proximo_trimestre, pronosticar
from .verificar import verificar


def fecha_chile() -> str:
    try:
        return datetime.now(ZoneInfo('America/Santiago')).date().isoformat()
    except ZoneInfoNotFoundError:  # Windows sin el paquete tzdata: se usa la fecha local del equipo.
        return date.today().isoformat()


def main() -> None:
    parser = argparse.ArgumentParser(description='Genera los JSON del panel comunal de VIF.')
    parser.add_argument('--datos', required=True, help='Carpeta que contiene ENTREGA_3 (o la propia ENTREGA_3).')
    parser.add_argument('--salida', default='public/datos', help='Carpeta de salida de los JSON (por defecto public/datos).')
    args = parser.parse_args()
    rutas = c.resolver_rutas(args.datos, args.salida)

    print('1/6 Leyendo registros y población del INE...')
    registros = leer_registros(rutas)
    anos_ine = list(range(c.PRIMER_ANO_REGISTROS, c.ANO_PRONOSTICO + 1))
    poblacion, regiones = leer_ine(rutas, anos_ine)
    diferencia_proporciones = comprobar_proporciones(poblacion, rutas)
    base = construir_base(registros, poblacion)

    print('2/6 Historia fuera de muestra 2022 a 2025 (un modelo por año)...')
    historia = historia_fuera_de_muestra(base)
    historia, detalle = alertas_historia(base, historia)
    maes = mae_por_ano(historia)

    print('3/6 Error por tamaño y alertas de 2025...')
    h2025 = historia.loc[historia['ano'].eq(2025)]
    error_grupo_2025 = error_por_grupo(h2025)
    error_grupo_reglas_2025 = {
        'mismo_trimestre_ano_anterior': error_por_grupo(h2025, 'victimas_mismo_trimestre_ano_anterior'),
        'trimestre_anterior': error_por_grupo(h2025, 'victimas_trimestre_anterior'),
    }
    metricas_2025 = metricas_alertas(h2025)
    mae_reglas = {
        'trimestre_anterior': float((h2025['victimas_trimestre_anterior'] - h2025[c.OBJETIVO]).abs().mean()),
        'mismo_trimestre_ano_anterior': float((h2025['victimas_mismo_trimestre_ano_anterior'] - h2025[c.OBJETIVO]).abs().mean()),
    }
    diferencia_oficial = None
    if rutas.predicciones_2025.is_file():
        oficial = pd.read_csv(rutas.predicciones_2025, dtype={'codigo_comuna': str})
        unidas = h2025.merge(oficial[['codigo_comuna', 'periodo', 'prediccion']], on=['codigo_comuna', 'periodo'], suffixes=('', '_oficial'))
        diferencia_oficial = float(np.abs(unidas['prediccion'] - unidas['prediccion_oficial']).max())

    print('4/6 Pronóstico 2026 T1 (modelo entrenado con 2020 a 2025)...')
    cortes_2025 = cortes_tamano(base, c.ULTIMO_ANO_DATOS)
    umbrales_2026 = umbrales_aumento(base, c.ULTIMO_ANO_DATOS, cortes_2025)
    proximo = pronosticar(base, filas_proximo_trimestre(base, poblacion))
    proximo = marcar_alertas(proximo, cortes_2025, umbrales_2026, con_real=False)

    print('5/6 Escribiendo JSON en', rutas.salida)
    resultados = {
        'generado': fecha_chile(),
        'base': base,
        'poblacion': poblacion,
        'regiones': regiones,
        'historia': historia,
        'proximo': proximo,
        'mae_por_ano': maes,
        'mae_reglas_2025': mae_reglas,
        'error_grupo_2025': error_grupo_2025,
        'error_grupo_reglas_2025': error_grupo_reglas_2025,
        'registros': registros,
        'metricas_alertas_2025': metricas_2025,
        'umbrales_2025': detalle[2025]['umbrales'],
        'cortes_2025': cortes_2025,
        'umbrales_2026': umbrales_2026,
        'diferencia_proporciones': diferencia_proporciones,
        'diferencia_predicciones_oficiales': diferencia_oficial,
    }
    exportar(resultados, rutas.salida)

    print('6/6 Verificando...')
    verificar(resultados, rutas.salida)


if __name__ == '__main__':
    main()
