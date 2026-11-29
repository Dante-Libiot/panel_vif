// Carga y validación de los JSON de public/datos (02_datos_y_modelo.md §4).
// Toda ruta a datos o recursos se arma con BASE_URL, nunca con "/datos/..." fijo,
// para que las versiones archivadas en /versiones/vN/ lean sus propios archivos (06_versiones.md §3).
const BASE = import.meta.env.BASE_URL;

export function urlRecurso(ruta: string): string {
  return `${BASE}${ruta.replace(/^\//, '')}`;
}

export function urlDatos(archivo: string): string {
  return urlRecurso(`datos/${archivo}`);
}

/** basename para React Router: "/" o "/versiones/vN" (sin la barra final). */
export const basenameRutas: string = BASE === '/' ? '/' : BASE.replace(/\/$/, '');

export type IdGrupo = 'grupo_1' | 'grupo_2' | 'grupo_3' | 'grupo_4';

export type Grupo = {
  id: IdGrupo;
  nombre: string;
  poblacion_hasta: number | null;
  mae_2025: number;
  error_relativo_2025: number;
  umbral_2026T1: number;
};

export type Resumen = {
  generado: string;
  trimestre_pronostico: string;
  datos_hasta: string;
  total_registrado_2025: number;
  mae_prueba_2025: { modelo: number; trimestre_anterior: number; mismo_trimestre_ano_anterior: number };
  mejora_vs_ano_anterior_pct: number;
  alertas_2025: {
    alertas: number;
    aciertos: number;
    aumentos_altos_reales: number;
    precision: number;
    recall: number;
  };
  mae_por_ano: Record<string, number>;
  grupos: Grupo[];
  total_pronosticado_2026T1: number;
  comunas_con_alerta_2026T1: number;
  datos: { comunas: number; trimestres: number; primer_ano: number; ultimo_ano: number; filas_modelo: number };
  error_relativo_grupos_reglas_2025: {
    mismo_trimestre_ano_anterior: Record<IdGrupo, number>;
    trimestre_anterior: Record<IdGrupo, number>;
  };
  total_pais_2025: { periodo: string; registrado: number; pronostico: number }[];
};

export type RangoEdad = 'menor_14' | '14_17' | '18_29' | '30_44' | '45_64' | '65_mas';

export type ComunaIndice = {
  codigo: string;
  nombre: string;
  region_codigo: string;
  region: string;
  slug: string;
  grupo: IdGrupo;
  pronostico: number;
  mismo_trimestre_ano_anterior: number;
  variacion: number;
  variacion_pct: number;
  alerta: boolean;
};

export type PuntoHistoria = {
  periodo: string;
  registrado: number;
  pronostico: number | null;
  alerta?: boolean;
  aumento_alto_real?: boolean;
};

export type Comuna = {
  codigo: string;
  nombre: string;
  region: string;
  grupo: IdGrupo;
  poblacion_femenina_2026: number;
  proporciones_2026: Record<RangoEdad, number>;
  proximo: {
    periodo: string;
    pronostico: number;
    trimestre_anterior: number;
    mismo_trimestre_ano_anterior: number;
    umbral_aumento: number;
    aumento_predicho: number;
    alerta: boolean;
    error_tipico_grupo: number;
  };
  historia: PuntoHistoria[];
  error_comuna_2025: { mae: number; promedio_registrado: number };
};

/** El JSON no tiene la forma esperada. Se trata igual que un error de red: no se muestran cifras inventadas. */
export class DatosInvalidos extends Error {}

function exigir(condicion: unknown, que: string): asserts condicion {
  if (!condicion) throw new DatosInvalidos(`Datos inválidos: ${que}`);
}

const esNumero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const esTexto = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const GRUPOS: readonly string[] = ['grupo_1', 'grupo_2', 'grupo_3', 'grupo_4'];
export const RANGOS_EDAD: readonly RangoEdad[] = ['menor_14', '14_17', '18_29', '30_44', '45_64', '65_mas'];

function validarResumen(d: unknown): Resumen {
  const r = d as Resumen;
  exigir(r && esTexto(r.trimestre_pronostico) && esTexto(r.datos_hasta), 'resumen: períodos');
  exigir(esNumero(r.total_registrado_2025) && esNumero(r.total_pronosticado_2026T1), 'resumen: totales');
  exigir(esNumero(r.comunas_con_alerta_2026T1), 'resumen: comunas con alerta');
  exigir(Array.isArray(r.grupos) && r.grupos.length === 4, 'resumen: grupos');
  for (const g of r.grupos) exigir(GRUPOS.includes(g.id) && esTexto(g.nombre) && esNumero(g.mae_2025), `resumen: ${g.id}`);
  exigir(r.datos && esNumero(r.datos.comunas) && esNumero(r.datos.trimestres) && esNumero(r.datos.filas_modelo), 'resumen: datos');
  const reglas = r.error_relativo_grupos_reglas_2025;
  exigir(reglas && GRUPOS.every((g) => esNumero(reglas.mismo_trimestre_ano_anterior?.[g as IdGrupo])), 'resumen: error de las reglas');
  exigir(
    Array.isArray(r.total_pais_2025) &&
      r.total_pais_2025.length === 4 &&
      r.total_pais_2025.every((t) => esTexto(t.periodo) && esNumero(t.registrado) && esNumero(t.pronostico)),
    'resumen: total del país 2025',
  );
  return r;
}

function validarComunas(d: unknown): ComunaIndice[] {
  exigir(Array.isArray(d) && d.length === 346, 'comunas: se esperaban 346');
  for (const c of d as ComunaIndice[]) {
    exigir(esTexto(c.codigo) && esTexto(c.nombre) && esTexto(c.slug) && esTexto(c.region), 'comunas: nombre o slug');
    exigir(GRUPOS.includes(c.grupo) && esNumero(c.pronostico) && typeof c.alerta === 'boolean', `comunas: ${c.codigo}`);
  }
  return d as ComunaIndice[];
}

function validarComuna(d: unknown, codigo: string): Comuna {
  const c = d as Comuna;
  exigir(c && c.codigo === codigo && esTexto(c.nombre) && GRUPOS.includes(c.grupo), `comuna ${codigo}`);
  exigir(esNumero(c.poblacion_femenina_2026), `comuna ${codigo}: población`);
  exigir(
    c.proporciones_2026 && RANGOS_EDAD.every((k) => esNumero(c.proporciones_2026[k])),
    `comuna ${codigo}: proporciones por edad`,
  );
  exigir(c.error_comuna_2025 && esNumero(c.error_comuna_2025.mae), `comuna ${codigo}: error 2025`);
  const p = c.proximo;
  exigir(
    p &&
      esTexto(p.periodo) &&
      esNumero(p.pronostico) &&
      esNumero(p.trimestre_anterior) &&
      esNumero(p.mismo_trimestre_ano_anterior) &&
      esNumero(p.aumento_predicho) &&
      esNumero(p.error_tipico_grupo) &&
      typeof p.alerta === 'boolean',
    `comuna ${codigo}: próximo trimestre`,
  );
  exigir(Array.isArray(c.historia) && c.historia.length === 24, `comuna ${codigo}: historia de 24 trimestres`);
  for (const h of c.historia) {
    exigir(esTexto(h.periodo) && esNumero(h.registrado), `comuna ${codigo}: ${h.periodo}`);
    exigir(h.pronostico === null || esNumero(h.pronostico), `comuna ${codigo}: pronóstico ${h.periodo}`);
  }
  return c;
}

const cache = new Map<string, Promise<unknown>>();

async function pedir(archivo: string): Promise<unknown> {
  const respuesta = await fetch(urlDatos(archivo));
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} en ${archivo}`);
  return respuesta.json();
}

function cargar<T>(archivo: string, validar: (d: unknown) => T): Promise<T> {
  let promesa = cache.get(archivo) as Promise<T> | undefined;
  if (!promesa) {
    promesa = pedir(archivo).then(validar);
    // Si falla, se olvida para que "Reintentar" vuelva a pedirlo.
    promesa.catch(() => cache.delete(archivo));
    cache.set(archivo, promesa);
  }
  return promesa;
}

export const cargarResumen = () => cargar('resumen.json', validarResumen);
export const cargarComunas = () => cargar('comunas.json', validarComunas);
export const cargarComuna = (codigo: string) =>
  cargar(`comuna/${codigo}.json`, (d) => validarComuna(d, codigo));
