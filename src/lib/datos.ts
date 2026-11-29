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
