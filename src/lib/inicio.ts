// Arma lo que muestra el inicio (04_pantallas.md §1) a partir de comunas.json y resumen.json.
import type { ComunaIndice, Resumen } from './datos';
import { anoDe, periodo, redondear } from './formato';

/** Norte a sur (03_diseno.md §5): regiones 15, 01, 02, 03, 04, 05, 13, 06, 07, 16, 08, 09, 14, 10, 11, 12. */
const ORDEN_REGIONES = ['15', '01', '02', '03', '04', '05', '13', '06', '07', '16', '08', '09', '14', '10', '11', '12'];

export type Alerta = { comuna: ComunaIndice; aumento: number };

export type VistaInicio = {
  periodo: string;
  datosHasta: string;
  anoAnterior: number;
  totalPais: number;
  comunasConAlerta: number;
  errorMedio: number;
  errores: { modelo: number; mismoTrimestre: number; trimestreAnterior: number };
  mosaico: ComunaIndice[];
  alertas: Alerta[];
};

/** Aumento que se muestra: el pronóstico entero menos lo registrado, igual que en la ficha. */
export function aumentoMostrado(c: ComunaIndice): number {
  return redondear(c.pronostico) - redondear(c.mismo_trimestre_ano_anterior);
}

export function ordenarNorteASur(comunas: readonly ComunaIndice[]): ComunaIndice[] {
  const posicion = (c: ComunaIndice) => {
    const i = ORDEN_REGIONES.indexOf(c.region_codigo);
    return i < 0 ? ORDEN_REGIONES.length : i;
  };
  return [...comunas].sort((a, b) => posicion(a) - posicion(b) || a.codigo.localeCompare(b.codigo));
}

export function armarInicio(comunas: readonly ComunaIndice[], resumen: Resumen): VistaInicio {
  const alertas = comunas
    .filter((c) => c.alerta)
    .map((comuna) => ({ comuna, aumento: aumentoMostrado(comuna) }))
    .sort((a, b) => b.aumento - a.aumento || a.comuna.nombre.localeCompare(b.comuna.nombre, 'es'));
  return {
    periodo: periodo(resumen.trimestre_pronostico),
    datosHasta: periodo(resumen.datos_hasta),
    anoAnterior: anoDe(resumen.trimestre_pronostico) - 1,
    totalPais: resumen.total_pronosticado_2026T1,
    comunasConAlerta: resumen.comunas_con_alerta_2026T1,
    errorMedio: resumen.mae_prueba_2025.modelo,
    errores: {
      modelo: resumen.mae_prueba_2025.modelo,
      mismoTrimestre: resumen.mae_prueba_2025.mismo_trimestre_ano_anterior,
      trimestreAnterior: resumen.mae_prueba_2025.trimestre_anterior,
    },
    mosaico: ordenarNorteASur(comunas),
    alertas,
  };
}
