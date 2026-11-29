// Búsqueda de comunas por nombre, sin importar tildes, mayúsculas ni signos ("conchali" encuentra "Conchalí").

export type Buscable = { nombre: string };

/** Minúsculas, sin tildes ni eñes, y solo letras, números y espacios simples. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Comunas cuyo nombre calza con la consulta, ordenadas: primero las que empiezan con ella,
 * después las que tienen una palabra que empieza con ella y al final las que la contienen.
 */
export function buscarComunas<T extends Buscable>(comunas: readonly T[], consulta: string, maximo = 8): T[] {
  const q = normalizar(consulta);
  if (!q) return [];
  const conRango: { comuna: T; rango: number }[] = [];
  for (const comuna of comunas) {
    const n = normalizar(comuna.nombre);
    const rango = n.startsWith(q) ? 0 : ` ${n}`.includes(` ${q}`) ? 1 : n.includes(q) ? 2 : -1;
    if (rango >= 0) conRango.push({ comuna, rango });
  }
  conRango.sort((a, b) => a.rango - b.rango || a.comuna.nombre.localeCompare(b.comuna.nombre, 'es'));
  return conRango.slice(0, maximo).map((c) => c.comuna);
}

/** Distancia de edición (Levenshtein). */
export function distancia(a: string, b: string): number {
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const actual = [i];
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      actual[j] = Math.min((anterior[j] ?? 0) + 1, (actual[j - 1] ?? 0) + 1, (anterior[j - 1] ?? 0) + costo);
    }
    anterior = actual;
  }
  return anterior[b.length] ?? 0;
}

/** Sugerencia para una búsqueda sin resultados: la comuna más cercana, solo si está a 2 ediciones o menos. */
export function sugerencia<T extends Buscable>(comunas: readonly T[], consulta: string): T | null {
  const q = normalizar(consulta);
  if (!q) return null;
  let mejor: T | null = null;
  let menor = 3;
  for (const comuna of comunas) {
    const d = distancia(q, normalizar(comuna.nombre));
    if (d < menor) {
      menor = d;
      mejor = comuna;
    }
  }
  return mejor;
}
