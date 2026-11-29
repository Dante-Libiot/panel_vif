import { useLayoutEffect, useState, type RefObject } from 'react';

/** Ancho real del contenedor, para dibujar cada gráfico de nuevo en vez de escalarlo (03_diseno.md §5). */
export function useAncho(ref: RefObject<HTMLElement | null>): number {
  const [ancho, setAncho] = useState(0);
  useLayoutEffect(() => {
    const elemento = ref.current;
    if (!elemento) return;
    setAncho(Math.round(elemento.getBoundingClientRect().width));
    const observador = new ResizeObserver(([entrada]) => {
      if (entrada) setAncho(Math.round(entrada.contentRect.width));
    });
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [ref]);
  return ancho;
}

const CONSULTA_MOVIL = '(max-width: 640px)';

/** Mismo punto de quiebre único del CSS (640 px). */
export function useMovil(): boolean {
  const [movil, setMovil] = useState(() => window.matchMedia(CONSULTA_MOVIL).matches);
  useLayoutEffect(() => {
    const consulta = window.matchMedia(CONSULTA_MOVIL);
    const cambiar = () => setMovil(consulta.matches);
    cambiar();
    consulta.addEventListener('change', cambiar);
    return () => consulta.removeEventListener('change', cambiar);
  }, []);
  return movil;
}
