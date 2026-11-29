import * as Plot from '@observablehq/plot';
import { useCallback } from 'react';
import { COLOR } from '../../lib/colores';
import type { VistaFicha } from '../../lib/ficha';
import { entero } from '../../lib/formato';
import { useMovil } from '../../lib/useAncho';
import { Grafico } from './Grafico';

type Props = { vista: VistaFicha; className?: string | undefined };

/**
 * "Registros desde 2020" (03_diseno.md §5): registrado en carbón con puntos chicos, el pronóstico
 * hecho sin conocer el último año en violeta y el próximo trimestre con su rango. Banda detrás
 * de cada segundo trimestre. Mismo aspecto que mockups/v5/figuras/historia_*.svg.
 */
export function GraficoHistoria({ vista, className }: Props) {
  const movil = useMovil();
  const dibujar = useCallback(
    (ancho: number) => {
      const { registrado, pronosticoPrueba, iProximo, pronostico, bajo, alto } = vista;
      const ejes = [...registrado, { i: iProximo, periodo: vista.periodo, valor: pronostico }];
      const valores = [...registrado.map((d) => d.valor), ...pronosticoPrueba.map((d) => d.valor), bajo, alto];
      const minimo = Math.min(...valores);
      const maximo = Math.max(...valores);
      const relleno = (maximo - minimo) * 0.05;
      const dominioX: [number, number] = [-1.15, iProximo + 1.15];

      const margenIzquierdo = movil ? 60 : 76;
      const margenDerecho = movil ? 6 : 20;
      const pxPorTrimestre = (ancho - margenIzquierdo - margenDerecho) / (dominioX[1] - dominioX[0]);
      const tapa = 6 / pxPorTrimestre;

      const ultimo = registrado.at(-1);
      // El aumento de la alerta se mide contra el mismo trimestre del año anterior (02 §3.4).
      const mismo = registrado.find((d) => d.periodo === vista.periodoMismoTrimestre);
      const segundos = ejes.filter((d) => d.periodo.endsWith('T2'));
      const primeros = ejes.filter((d) => d.periodo.endsWith('T1'));

      return Plot.plot({
        width: ancho,
        height: movil ? Math.round(ancho * (4 / 5.4)) : Math.round(ancho * (3.1 / 9.6)),
        marginTop: 10,
        marginRight: margenDerecho,
        marginBottom: movil ? 28 : 34,
        marginLeft: margenIzquierdo,
        style: {
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: movil ? '13px' : '16px',
          color: COLOR.carbon,
          background: 'transparent',
          overflow: 'visible',
        },
        x: { domain: dominioX, axis: null },
        y: { domain: [Math.max(minimo - relleno, 0), maximo + relleno], axis: null, nice: false },
        marks: [
          Plot.rect(segundos, { x1: (d: { i: number }) => d.i - 0.5, x2: (d: { i: number }) => d.i + 0.5, fill: COLOR.bandaT2 }),
          Plot.ruleX([iProximo - 0.5], { stroke: COLOR.grisClaro, strokeWidth: 1.6 }),
          Plot.axisY({
            anchor: 'left',
            ticks: movil ? 4 : 6,
            tickSize: 5,
            tickPadding: 4,
            tickFormat: (v: number) => entero(v),
            label: 'Registros por trimestre',
            labelAnchor: 'center',
            labelArrow: 'none',
            labelOffset: movil ? 52 : 64,
          }),
          Plot.axisX(
            primeros.map((d) => d.i),
            {
              anchor: 'bottom',
              label: null,
              tickSize: 5,
              tickPadding: 4,
              tickFormat: (i: number) => {
                const ano = primeros.find((d) => d.i === i)?.periodo.slice(0, 4) ?? '';
                return movil ? `’${ano.slice(2)}` : ano;
              },
            },
          ),
          Plot.frame({ anchor: 'left', stroke: COLOR.carbon, strokeWidth: 1 }),
          Plot.frame({ anchor: 'bottom', stroke: COLOR.carbon, strokeWidth: 1 }),
          // Punteada del último registrado al pronóstico: el pronóstico parte de lo registrado, no de la línea violeta.
          Plot.link([0], {
            x1: () => ultimo?.i ?? iProximo,
            y1: () => ultimo?.valor ?? pronostico,
            x2: () => iProximo,
            y2: () => pronostico,
            stroke: COLOR.gris,
            strokeWidth: 1.6,
            strokeDasharray: '2,4',
            strokeLinecap: 'round',
          }),
          // Naranja: une el pronóstico con el trimestre contra el que se mide el aumento.
          ...(mismo
            ? [
                Plot.link([0], {
                  x1: () => mismo.i,
                  y1: () => mismo.valor,
                  x2: () => iProximo,
                  y2: () => pronostico,
                  stroke: COLOR.naranja,
                  strokeWidth: 2,
                  strokeDasharray: '6,4',
                  strokeLinecap: 'round',
                }),
              ]
            : []),
          Plot.line(registrado, { x: 'i', y: 'valor', stroke: COLOR.carbon, strokeWidth: 1.8 }),
          Plot.dot(registrado, { x: 'i', y: 'valor', r: movil ? 1.8 : 2.4, fill: COLOR.carbon }),
          ...(mismo
            ? [Plot.dot([mismo], { x: 'i', y: 'valor', r: movil ? 5 : 6.5, fill: 'none', stroke: COLOR.naranja, strokeWidth: 2 })]
            : []),
          Plot.line(pronosticoPrueba, { x: 'i', y: 'valor', stroke: COLOR.violeta, strokeWidth: 2.2 }),
          Plot.dot(pronosticoPrueba, { x: 'i', y: 'valor', r: movil ? 2.2 : 3, fill: COLOR.violeta }),
          Plot.ruleX([0], { x: () => iProximo, y1: () => bajo, y2: () => alto, stroke: COLOR.violeta, strokeWidth: 2.4 }),
          Plot.link([bajo, alto], {
            x1: () => iProximo - tapa,
            x2: () => iProximo + tapa,
            y1: (v: number) => v,
            y2: (v: number) => v,
            stroke: COLOR.violeta,
            strokeWidth: 2.4,
          }),
          Plot.dot([0], { x: () => iProximo, y: () => pronostico, r: movil ? 4 : 5, fill: COLOR.violeta }),
        ],
      });
    },
    [vista, movil],
  );

  return (
    <Grafico
      className={className}
      dibujar={dibujar}
      etiqueta={`Registros de ${vista.nombre} por trimestre desde 2020, pronóstico de ${vista.anoPrueba} hecho sin conocer ese año y pronóstico de ${vista.periodo} con su rango, unido con ${vista.periodoMismoTrimestre} para compararlos`}
    />
  );
}
