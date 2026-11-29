import * as Plot from '@observablehq/plot';
import { useCallback } from 'react';
import { COLOR } from '../../lib/colores';
import { decimal } from '../../lib/formato';
import { useMovil } from '../../lib/useAncho';
import { Grafico } from './Grafico';

export type FilaError = { rotulo: string; valor: number; modelo: boolean };

type Props = { filas: FilaError[]; ano: number; className?: string | undefined };

/** Barras horizontales del error (03_diseno.md §5): violeta el pronóstico, --gris-medio las reglas. */
export function GraficoError({ filas, ano, className }: Props) {
  const movil = useMovil();
  const dibujar = useCallback(
    (ancho: number) => {
      const maximo = Math.max(...filas.map((f) => f.valor));
      // Como el mockup: eje hasta 12,5 con marcas cada 2, y más largo solo si algún error lo pide.
      const tope = Math.max(12.5, maximo * 1.15);
      return Plot.plot({
        width: ancho,
        height: movil ? Math.round(ancho * (3.4 / 4.8)) : Math.round(ancho * (2.6 / 7.2)),
        marginLeft: movil ? 168 : 178,
        marginRight: 44,
        marginTop: 6,
        marginBottom: 40,
        style: {
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: movil ? '13px' : '12px',
          color: COLOR.carbon,
          background: 'transparent',
          overflow: 'visible',
        },
        x: { domain: [0, tope], axis: null },
        y: { domain: filas.map((f) => f.rotulo), axis: null, paddingInner: 0.45, paddingOuter: 0.2 },
        marks: [
          Plot.barX(filas, {
            x: 'valor',
            y: 'rotulo',
            fill: (f: FilaError) => (f.modelo ? COLOR.violeta : COLOR.grisMedio),
          }),
          Plot.text(filas, {
            x: 'valor',
            y: 'rotulo',
            text: (f: FilaError) => decimal(f.valor),
            textAnchor: 'start',
            dx: 4,
            fill: COLOR.carbon,
          }),
          Plot.axisY({ anchor: 'left', tickSize: 0, tickPadding: 4, label: null, lineWidth: 16 }),
          Plot.axisX({
            anchor: 'bottom',
            ticks: movil ? [0, 5, 10] : Array.from({ length: Math.floor(tope / 2) + 1 }, (_, i) => i * 2),
            tickSize: 4,
            tickFormat: (v: number) => decimal(v, 0),
            label: movil ? 'Error por comuna y trimestre' : `Registros de error por comuna y trimestre en ${ano}`,
            labelAnchor: 'center',
            labelArrow: 'none',
            labelOffset: 34,
          }),
          Plot.frame({ anchor: 'bottom', stroke: COLOR.carbon, strokeWidth: 1 }),
        ],
      });
    },
    [filas, ano, movil],
  );
  return (
    <Grafico
      className={className}
      dibujar={dibujar}
      etiqueta={filas.map((f) => `${f.rotulo.replace('\n', ' ')}: ${decimal(f.valor)}`).join('. ')}
    />
  );
}
