import * as Plot from '@observablehq/plot';
import { useCallback } from 'react';
import { COLOR } from '../../lib/colores';
import { entero, porcentajeConSigno } from '../../lib/formato';
import type { FilaTotal } from '../../lib/resultados';
import { useMovil } from '../../lib/useAncho';
import { Grafico } from './Grafico';

type Props = { filas: FilaTotal[]; className?: string | undefined };

/** Total del país por trimestre: registrado en carbón, pronóstico en violeta, y la distancia del segundo trimestre en naranja. */
export function GraficoTotal({ filas, className }: Props) {
  const movil = useMovil();
  const dibujar = useCallback(
    (ancho: number) => {
      const valores = filas.flatMap((f) => [f.registrado, f.pronostico]);
      const minimo = Math.min(...valores);
      const maximo = Math.max(...valores);
      const relleno = (maximo - minimo) * 0.15;
      const t2 = filas.filter((f) => f.periodo.endsWith('T2'));
      const serie = (nombre: string, clave: 'registrado' | 'pronostico') =>
        filas.map((f) => ({ periodo: f.periodo, valor: f[clave], nombre }));
      const registrado = serie('Registrado', 'registrado');
      const pronostico = serie('Pronóstico', 'pronostico');
      return Plot.plot({
        width: ancho,
        height: movil ? 240 : 280,
        marginTop: 12,
        marginRight: movil ? 18 : 30,
        marginBottom: 32,
        marginLeft: movil ? 52 : 62,
        style: {
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: movil ? '12px' : '13px',
          color: COLOR.carbon,
          background: 'transparent',
          overflow: 'visible',
        },
        x: { type: 'point', domain: filas.map((f) => f.periodo), padding: 0.3, axis: null },
        y: { domain: [minimo - relleno, maximo + relleno], nice: true, axis: null },
        marks: [
          Plot.gridY({ ticks: 4, stroke: COLOR.grisClaro, strokeOpacity: 1 }),
          Plot.ruleX(t2, { x: 'periodo', y1: 'registrado', y2: 'pronostico', stroke: COLOR.naranja, strokeWidth: 2 }),
          Plot.text(t2, {
            x: 'periodo',
            y: (f: FilaTotal) => (f.registrado + f.pronostico) / 2,
            text: (f: FilaTotal) => porcentajeConSigno(f.relativa),
            dx: 8,
            textAnchor: 'start',
            fill: COLOR.naranjaTexto,
            fontWeight: 700,
          }),
          Plot.line(registrado, { x: 'periodo', y: 'valor', stroke: COLOR.carbon, strokeWidth: 2 }),
          Plot.line(pronostico, { x: 'periodo', y: 'valor', stroke: COLOR.violeta, strokeWidth: 2 }),
          Plot.dot([...registrado, ...pronostico], {
            x: 'periodo',
            y: 'valor',
            r: 4,
            fill: (d: { nombre: string }) => (d.nombre === 'Registrado' ? COLOR.carbon : COLOR.violeta),
            stroke: COLOR.fondo,
            strokeWidth: 1.5,
            title: (d: { periodo: string; valor: number; nombre: string }) => `${d.nombre}, ${d.periodo}: ${entero(d.valor)}`,
          }),
          Plot.axisY({ ticks: 4, tickSize: 0, tickPadding: 6, tickFormat: (v: number) => entero(v), label: null }),
          Plot.axisX({ anchor: 'bottom', tickSize: 0, tickPadding: 10, label: null }),
        ],
      });
    },
    [filas, movil],
  );
  return (
    <Grafico
      className={className}
      dibujar={dibujar}
      etiqueta={filas
        .map((f) => `${f.periodo}: registrado ${entero(f.registrado)}, pronóstico ${entero(f.pronostico)}`)
        .join('. ')}
    />
  );
}
