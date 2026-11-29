import { COLOR } from '../../lib/colores';

export type Porcion = { rotulo: string; proporcion: number; color: string; titulo: string };

type Props = { porciones: Porcion[]; tamano?: number; className?: string | undefined };

/**
 * Torta en SVG simple (sin librería), desde las 12 en el sentido del reloj, con separaciones del color del fondo.
 * Es decorativa para lectores de pantalla: las cifras están escritas en la lista que la acompaña.
 */
export function Torta({ porciones, tamano = 200, className }: Props) {
  const total = porciones.reduce((s, p) => s + p.proporcion, 0) || 1;
  const radio = tamano / 2;
  const punto = (a: number) =>
    `${(radio + radio * Math.cos(a)).toFixed(2)} ${(radio + radio * Math.sin(a)).toFixed(2)}`;
  let angulo = -Math.PI / 2;
  return (
    <svg
      className={className}
      width={tamano}
      height={tamano}
      viewBox={`0 0 ${tamano} ${tamano}`}
      aria-hidden="true"
      focusable="false"
    >
      {porciones.map((p) => {
        const barrido = (p.proporcion / total) * 2 * Math.PI;
        const inicio = angulo;
        angulo += barrido;
        const d = `M ${radio} ${radio} L ${punto(inicio)} A ${radio} ${radio} 0 ${barrido > Math.PI ? 1 : 0} 1 ${punto(angulo)} Z`;
        return (
          <path key={p.rotulo} d={d} fill={p.color} stroke={COLOR.fondo} strokeWidth={2} strokeLinejoin="round">
            <title>{p.titulo}</title>
          </path>
        );
      })}
    </svg>
  );
}
