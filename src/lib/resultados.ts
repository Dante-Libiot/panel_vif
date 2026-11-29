// Arma la página Resultados (las cifras generales del afiche de la feria) a partir de resumen.json y comunas.json.
import { rangoGrupo } from './ficha';
import type { ComunaIndice, IdGrupo, Resumen } from './datos';
import { periodo } from './formato';

export type FilaGrupo = {
  id: IdGrupo;
  nombre: string;
  rotulo: string;
  desde: number | null;
  hasta: number | null;
  comunas: number;
  mae: number;
  modelo: number;
  mismoTrimestre: number;
  trimestreAnterior: number;
  umbral: number;
};

export type FilaTotal = { periodo: string; registrado: number; pronostico: number; diferencia: number; relativa: number };

export type VistaResultados = {
  ano: number;
  datos: Resumen['datos'];
  totalRegistrado: number;
  errores: { modelo: number; mismoTrimestre: number; trimestreAnterior: number };
  mejora: number;
  grupos: FilaGrupo[];
  ganaEnTodos: boolean;
  totalPais: FilaTotal[];
  t2: FilaTotal | null;
  alertas: Resumen['alertas_2025'];
  maePorAno: { ano: number; mae: number; rotulo: string }[];
  periodoProximo: string;
};

/** "Comunas más chicas" → "Más chicas". */
export function rotuloGrupo(nombre: string): string {
  const resto = nombre.replace(/^Comunas\s+/i, '');
  return resto.charAt(0).toUpperCase() + resto.slice(1);
}

const ROTULOS_ANO: Record<string, string> = {
  '2022': 'Validación 1',
  '2023': 'Validación 2',
  '2024': 'Validación 3',
  '2025': 'Prueba final',
};

export function armarResultados(resumen: Resumen, comunas: readonly ComunaIndice[]): VistaResultados {
  const reglas = resumen.error_relativo_grupos_reglas_2025;
  const grupos = resumen.grupos.map((g) => ({
    id: g.id,
    nombre: g.nombre,
    rotulo: rotuloGrupo(g.nombre),
    ...rangoGrupo(resumen.grupos, g.id),
    comunas: comunas.filter((c) => c.grupo === g.id).length,
    mae: g.mae_2025,
    modelo: g.error_relativo_2025,
    mismoTrimestre: reglas.mismo_trimestre_ano_anterior[g.id],
    trimestreAnterior: reglas.trimestre_anterior[g.id],
    umbral: g.umbral_2026T1,
  }));
  const totalPais = resumen.total_pais_2025.map((t) => ({
    periodo: periodo(t.periodo),
    registrado: t.registrado,
    pronostico: t.pronostico,
    diferencia: t.pronostico - t.registrado,
    relativa: (t.pronostico - t.registrado) / t.registrado,
  }));
  const m = resumen.mae_prueba_2025;
  return {
    ano: resumen.datos.ultimo_ano,
    datos: resumen.datos,
    totalRegistrado: resumen.total_registrado_2025,
    errores: { modelo: m.modelo, mismoTrimestre: m.mismo_trimestre_ano_anterior, trimestreAnterior: m.trimestre_anterior },
    mejora: 1 - m.modelo / m.mismo_trimestre_ano_anterior,
    grupos,
    ganaEnTodos: grupos.every((g) => g.modelo < g.mismoTrimestre),
    totalPais,
    t2: totalPais.find((t) => t.periodo.endsWith('T2')) ?? null,
    alertas: resumen.alertas_2025,
    maePorAno: Object.entries(resumen.mae_por_ano)
      .map(([a, mae]) => ({ ano: Number(a), mae, rotulo: ROTULOS_ANO[a] ?? a }))
      .sort((a, b) => a.ano - b.ano),
    periodoProximo: periodo(resumen.trimestre_pronostico),
  };
}
