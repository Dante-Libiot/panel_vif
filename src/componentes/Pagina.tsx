import type { ReactNode } from 'react';
import { Pie } from './Pie';

type Props = {
  portada: ReactNode;
  children?: ReactNode;
};

/** Estructura común: portada violeta, cuerpo de 1200 px sobre --fondo y pie. */
export function Pagina({ portada, children }: Props) {
  return (
    <>
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>
      {portada}
      <main id="contenido" className="ancho">
        {children}
        <Pie />
      </main>
    </>
  );
}
