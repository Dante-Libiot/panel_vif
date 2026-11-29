import * as Plot from '@observablehq/plot';
import { useCallback } from 'react';
import { COLOR } from '../../lib/colores';
import type { VistaFicha } from '../../lib/ficha';
import { useMovil } from '../../lib/useAncho';
import { Grafico } from './Grafico';

type Props = { vista: VistaFicha; className?: string | undefined };

/**
 * Portada de la ficha (03_diseno.md §5): la serie en blanco de 3 px sin ejes, una línea punteada
 * hacia el pronóstico, y el pronóstico como cuadrado magenta con borde blanco sobre la barra del rango.
 * Usa currentColor para que la vista de impresión la dibuje en negro.
 */
export function GraficoPortada({ vista, className }: Props) {
  const movil = useMovil();
  const dibujar = useCallback(
    (ancho: number) => {
      const { registrado, iProximo, pronostico, bajo, alto } = vista;
      const ultimo = registrado[registrado.length - 1];
      const valores = [...registrado.map((d) => d.valor), bajo, alto];
      const minimo = Math.min(...valores);
      const maximo = Math.max(...valores);
      const relleno = (maximo - minimo) * 0.05;
      const margenX = iProximo * 0.05;
      return Plot.plot({
        width: ancho,
        height: Math.round(ancho * (3.3 / 6.2)),
        marginTop: 12,
        marginRight: 14,
        marginBottom: 34,
        marginLeft: 14,
        style: { fontFamily: 'Inter, Arial, sans-serif', fontSize: movil ? '11px' : '13px', color: 'currentColor', overflow: 'visible' },
        x: { domain: [-margenX, iProximo + margenX], axis: null },
        y: { domain: [minimo - relleno, maximo + relleno], axis: null },
        marks: [
          Plot.line(registrado, {
            x: 'i',
            y: 'valor',
            stroke: 'currentColor',
            strokeWidth: 3.2,
            strokeLinejoin: 'miter',
          }),
          ultimo
            ? Plot.link([0], {
                x1: () => ultimo.i,
                y1: () => ultimo.valor,
                x2: () => iProximo,
                y2: () => pronostico,
                stroke: 'currentColor',
                strokeWidth: 2,
                strokeOpacity: 0.8,
                strokeDasharray: '2.7 3.3',
              })
            : null,
          Plot.ruleX([0], { x: () => iProximo, y1: () => bajo, y2: () => alto, stroke: COLOR.magenta, strokeWidth: 6.5 }),
          Plot.dot([0], {
            x: () => iProximo,
            y: () => pronostico,
            symbol: 'square',
            r: 8.5,
            fill: COLOR.magenta,
            stroke: COLOR.blanco,
            strokeWidth: 3,
          }),
          Plot.axisX([0, iProximo], {
            anchor: 'bottom',
            label: null,
            tickSize: 0,
            tickPadding: 12,
            tickFormat: (i: number) => (i === 0 ? String(registrado[0]?.periodo.slice(0, 4)) : vista.periodo),
            textAnchor: 'middle',
          }),
        ],
      });
    },
    [vista, movil],
  );

  return (
    <Grafico
      className={className}
      dibujar={dibujar}
      etiqueta={`Registros de ${vista.nombre} desde 2020 y pronóstico de ${vista.periodo}`}
    />
  );
}
