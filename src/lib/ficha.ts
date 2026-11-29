// Arma lo que muestra la ficha a partir de los JSON (04_pantallas.md §2).
// Todas las cifras salen de comuna/{codigo}.json, comunas.json y resumen.json; aquí solo se ordenan.
import type { Comuna, ComunaIndice, Resumen } from './datos';
import { anoDe, periodo, redondear } from './formato';

export type PuntoSerie = { i: number; periodo: string; valor: number };

export type VistaFicha = {
  codigo: string;
  slug: string;
  nombre: string;
  region: string;
  tamano: string;
  poblacion: number;
  anoPoblacion: number;
  /** "2026 T1" */
  periodo: string;
  pronostico: number;
  /** Rango: pronóstico ± error típico del grupo, sin bajar de 0 (sin redondear, para el gráfico). */
  bajo: number;
  alto: number;
  mismoTrimestre: number;
  /** "2025 T1" */
  periodoMismoTrimestre: string;
  anoMismoTrimestre: number;
  trimestreAnterior: number;
  /** "2025 T4" */
  periodoAnterior: string;
  /** Entero mostrado menos lo registrado el mismo trimestre del año anterior: cuadra con las cifras de la pantalla. */
  diferencia: number;
  alerta: boolean;
  /** Año evaluado sin conocerlo: el último de la historia (2025). */
  anoPrueba: number;
  registrado: PuntoSerie[];
  pronosticoPrueba: PuntoSerie[];
  /** Índice en el eje del próximo trimestre (24 = 2026 T1). */
  iProximo: number;
  datosHasta: string;
  generado: string;
};

export function armarVista(comuna: Comuna, indice: ComunaIndice, resumen: Resumen): VistaFicha {
  const p = comuna.proximo;
  const grupo = resumen.grupos.find((g) => g.id === comuna.grupo);
  if (!grupo) throw new Error(`Grupo desconocido: ${comuna.grupo}`);

  const historia = comuna.historia;
  const ultimo = historia[historia.length - 1];
  if (!ultimo) throw new Error('Historia vacía');
  const anoPrueba = anoDe(ultimo.periodo);
  const anoProximo = anoDe(p.periodo);
  const claveMismo = `${anoProximo - 1}${p.periodo.slice(4)}`;

  const registrado = historia.map((h, i) => ({ i, periodo: periodo(h.periodo), valor: h.registrado }));
  const pronosticoPrueba = historia.flatMap((h, i) =>
    anoDe(h.periodo) === anoPrueba && h.pronostico !== null
      ? [{ i, periodo: periodo(h.periodo), valor: h.pronostico }]
      : [],
  );

  return {
    codigo: comuna.codigo,
    slug: indice.slug,
    nombre: comuna.nombre,
    region: comuna.region,
    tamano: grupo.nombre,
    poblacion: comuna.poblacion_femenina_2026,
    anoPoblacion: anoProximo,
    periodo: periodo(p.periodo),
    pronostico: p.pronostico,
    bajo: Math.max(p.pronostico - p.error_tipico_grupo, 0),
    alto: p.pronostico + p.error_tipico_grupo,
    mismoTrimestre: p.mismo_trimestre_ano_anterior,
    periodoMismoTrimestre: periodo(claveMismo),
    anoMismoTrimestre: anoProximo - 1,
    trimestreAnterior: p.trimestre_anterior,
    periodoAnterior: periodo(ultimo.periodo),
    diferencia: redondear(p.pronostico) - redondear(p.mismo_trimestre_ano_anterior),
    alerta: p.alerta,
    anoPrueba,
    registrado,
    pronosticoPrueba,
    iProximo: historia.length,
    datosHasta: periodo(resumen.datos_hasta),
    generado: resumen.generado,
  };
}
