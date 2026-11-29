// Formato chileno para todas las cifras visibles (03_diseno.md §3).
// Intl.NumberFormat('es-CL') y el signo menos real (U+2212) en vez del guion.

const MENOS = '−';

const enteros = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });
const conDecimales = new Map<number, Intl.NumberFormat>();

function formateador(decimales: number): Intl.NumberFormat {
  let f = conDecimales.get(decimales);
  if (!f) {
    f = new Intl.NumberFormat('es-CL', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
    conDecimales.set(decimales, f);
  }
  return f;
}

/** Quita el ruido de punto flotante (205,7 + 18,8 = 224,49999...) antes de redondear. */
function limpio(x: number): number {
  return Math.round(x * 1e6) / 1e6;
}

function conMenos(texto: string): string {
  return texto.replace('-', MENOS);
}

/** Entero redondeado: 99779 → "99.779", -17 → "−17". */
export function entero(x: number): string {
  const r = redondear(x);
  return conMenos(enteros.format(r === 0 ? 0 : r));
}

/** Con decimales fijos: 8.6352 → "8,64". */
export function decimal(x: number, decimales = 2): string {
  return conMenos(formateador(decimales).format(limpio(x)));
}

/** Entero con signo siempre visible: 38 → "+38", -17 → "−17", 0 → "0". */
export function conSigno(x: number): string {
  const r = redondear(x);
  if (r === 0) return '0';
  return r > 0 ? `+${enteros.format(r)}` : `${MENOS}${enteros.format(-r)}`;
}

/** Porcentaje entero a partir de una proporción: 0.33 → "33 %". */
export function porcentaje(proporcion: number): string {
  return `${entero(proporcion * 100)} %`;
}

/** Variación con signo y un decimal: 0,0923 → "+9,2 %", −0,05 → "−5,0 %". */
export function porcentajeConSigno(proporcion: number, decimales = 1): string {
  const texto = formateador(decimales).format(limpio(Math.abs(proporcion) * 100));
  if (Number(texto.replace(/\./g, '').replace(',', '.')) === 0) return `0 %`;
  return `${proporcion > 0 ? '+' : MENOS}${texto} %`;
}

/** Redondeo al entero más cercano, con las mitades hacia afuera como Intl. */
export function redondear(x: number): number {
  const y = limpio(x);
  const r = Math.sign(y) * Math.round(Math.abs(y));
  return r === 0 ? 0 : r;
}

/** "2026_T1" → "2026 T1". */
export function periodo(clave: string): string {
  return clave.replace('_', ' ');
}

/** Año de un período: "2026_T1" → 2026. */
export function anoDe(clave: string): number {
  return Number(clave.slice(0, 4));
}
