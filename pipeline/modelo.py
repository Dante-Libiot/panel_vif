"""Random forest del conjunto B (02_datos_y_modelo.md §1). No se cambia."""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor

from . import config as c


def entrenar(base: pd.DataFrame, desde: int, hasta: int) -> RandomForestRegressor:
    filas = base.loc[base['ano'].between(desde, hasta)]
    modelo = RandomForestRegressor(**c.HIPERPARAMETROS)
    modelo.fit(filas[c.VARIABLES], filas[c.OBJETIVO])
    return modelo


def predecir(modelo: RandomForestRegressor, filas: pd.DataFrame) -> np.ndarray:
    return np.maximum(0.0, modelo.predict(filas[c.VARIABLES]))
