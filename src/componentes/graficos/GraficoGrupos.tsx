import * as Plot from '@observablehq/plot';
import { useCallback } from 'react';
import { COLOR } from '../../lib/colores';
import { porcentaje } from '../../lib/formato';
import type { FilaGrupo } from '../../lib/resultados';
import { useMovil } from '../../lib/useAncho';
import { Grafico } from './Grafico';

type Props = { grupos: FilaGrupo[]; className?: string | undefined };

type Barra = { grupo: string; serie: 'regla' | 'modelo'; valor: number };

const NOMBRE: Record<Barra['serie'], string> = {
  regla: 'Repetir el mismo trimestre del año anterior',
  modelo: 'El modelo',
};

/** Error como % de lo registrado, por tamaño de comuna: gris la regla, violeta el modelo (como en el afiche). */
export function GraficoGrupos({ grupos, className }: Props) {
  const movil = useMovil();
  const dibujar = useCallback(
    (ancho: number) => {
      const barras: Barra[] = grupos.flatMap((g) => [
        { grupo: g.rotulo, serie: 'regla' as const, valor: g.mismoTrimestre },
        { grupo: g.rotulo, serie: 'modelo' as const, valor: g.modelo },
      ]);
      const maximo = Math.max(...barras.map((b) => b.valor));
      return Plot.plot({
        width: ancho,
        height: movil ? 250 : 270,
        marginTop: 22,
        marginRight: 4,
        marginBottom: movil ? 46 : 30,
        marginLeft: 36,
        style: {
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: movil ? '12px' : '13px',
          color: COLOR.carbon,
          background: 'transparent',
          overflow: 'visible',
        },
        fx: { domain: grupos.map((g) => g.rotulo), padding: movil ? 0.12 : 0.2, label: null, axis: null },
        x: { domain: ['regla', 'modelo'], axis: null, paddingInner: 0.08, paddingOuter: 0.1 },
        y: { domain: [0, Math.max(0.4, maximo * 1.12)], axis: null },
        marks: [
          Plot.gridY({ ticks: 4, stroke: COLOR.grisClaro, strokeOpacity: 1 }),
          Plot.barY(barras, {
            fx: 'grupo',
            x: 'serie',
            y: 'valor',
            fill: (b: Barra) => (b.serie === 'modelo' ? COLOR.violeta : COLOR.grisMedio),
            title: (b: Barra) => `${b.grupo}, ${NOMBRE[b.serie].toLowerCase()}: ${porcentaje(b.valor)}`,
          }),
          ...(['regla', 'modelo'] as const).map((serie) =>
            Plot.text(
              barras.filter((b) => b.serie === serie),
              {
                fx: 'grupo',
                x: 'serie',
                y: 'valor',
                text: (b: Barra) => porcentaje(b.valor),
                dy: -8,
                fill: COLOR.carbon,
                fontWeight: serie === 'modelo' ? 700 : 400,
              },
            ),
          ),
          Plot.axisY({
            ticks: 4,
            tickSize: 0,
            tickPadding: 6,
            tickFormat: (v: number) => `${Math.round(v * 100)}`,
            label: null,
          }),
          Plot.axisFx({
            anchor: 'bottom',
            tickSize: 0,
            tickPadding: 8,
            label: null,
            lineWidth: movil ? 7 : 12,
          }),
          Plot.ruleY([0], { stroke: COLOR.carbon }),
        ],
      });
    },
    [grupos, movil],
  );
  return (
    <Grafico
      className={className}
      dibujar={dibujar}
      etiqueta={grupos
        .map((g) => `${g.rotulo}: el modelo ${porcentaje(g.modelo)}, repetir el año anterior ${porcentaje(g.mismoTrimestre)}`)
        .join('. ')}
    />
  );
}
