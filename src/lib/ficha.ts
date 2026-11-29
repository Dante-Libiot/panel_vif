// Arma lo que muestra la ficha a partir de los JSON (04_pantallas.md §2).
// Todas las cifras salen de comuna/{codigo}.json, comunas.json y resumen.json; aquí solo se ordenan.
import { RANGOS_EDAD, type Comuna, type ComunaIndice, type Grupo, type Resumen } from './datos';
import { anoDe, periodo, redondear } from './formato';

export type PuntoSerie = { i: number; periodo: string; valor: number };

export type TramoEdad = { clave: string; rotulo: string; proporcion: number };

const ROTULOS_EDAD: Record<string, string> = {
  menor_14: '0 a 13 años',
  '14_17': '14 a 17 años',
  '18_29': '18 a 29 años',
  '30_44': '30 a 44 años',
  '45_64': '45 a 64 años',
  '65_mas': '65 años o más',
};

/** Mujeres que abarca cada grupo de tamaño, con los cortes de 2025 (pd.cut cierra por la derecha). */
export function rangoGrupo(grupos: Grupo[], id: string): { desde: number | null; hasta: number | null } {
  const i = grupos.findIndex((g) => g.id === id);
  const anterior = i > 0 ? grupos[i - 1]?.poblacion_hasta ?? null : null;
  const propio = grupos[i]?.poblacion_hasta ?? null;
  return {
    desde: anterior === null ? null : Math.floor(anterior) + 1,
    hasta: propio === null ? null : Math.floor(propio),
  };
}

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
  edades: TramoEdad[];
  rangoTamano: { desde: number | null; hasta: number | null };
  errorComuna: { mae: number; relativo: number | null };
  errorGrupo: { mae: number; relativo: number };
  comunasEnGrupo: number;
};

export function armarVista(
  comuna: Comuna,
  indice: ComunaIndice,
  resumen: Resumen,
  comunas: ComunaIndice[] = [],
): VistaFicha {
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
    edades: RANGOS_EDAD.map((k) => ({ clave: k, rotulo: ROTULOS_EDAD[k] ?? k, proporcion: comuna.proporciones_2026[k] })),
    rangoTamano: rangoGrupo(resumen.grupos, comuna.grupo),
    errorComuna: {
      mae: comuna.error_comuna_2025.mae,
      relativo:
        comuna.error_comuna_2025.promedio_registrado > 0
          ? comuna.error_comuna_2025.mae / comuna.error_comuna_2025.promedio_registrado
          : null,
    },
    errorGrupo: { mae: grupo.mae_2025, relativo: grupo.error_relativo_2025 },
    comunasEnGrupo: comunas.filter((c) => c.grupo === comuna.grupo).length,
  };
}
