import { useEffect, useRef } from 'react';
import { useAncho } from '../../lib/useAncho';

type Props = {
  /** Dibuja el gráfico para un ancho dado y devuelve el SVG. */
  dibujar: (ancho: number) => SVGSVGElement | HTMLElement;
  className?: string | undefined;
  etiqueta: string;
};

/** Contenedor que mide su ancho y vuelve a dibujar el gráfico cuando cambia. */
export function Grafico({ dibujar, className, etiqueta }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const ancho = useAncho(ref);

  useEffect(() => {
    const contenedor = ref.current;
    if (!contenedor || ancho === 0) return;
    const grafico = dibujar(ancho);
    grafico.setAttribute('aria-hidden', 'true');
    contenedor.replaceChildren(grafico);
    return () => grafico.remove();
  }, [ancho, dibujar]);

  return <div ref={ref} className={className} role="img" aria-label={etiqueta} />;
}
