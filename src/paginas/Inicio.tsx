import { Pagina } from '../componentes/Pagina';
import { Portada, estilosPortada as css } from '../componentes/Portada';
import { useTitulo } from '../lib/titulo';

// Fase 0: solo la portada con el título. El buscador, el mosaico y las cifras llegan en la Fase 3.
export function Inicio() {
  useTitulo();
  return (
    <Pagina
      portada={
        <Portada>
          <div className={css.contenido}>
            <p className={css.rotulo}>Para municipalidades</p>
            <h1 className={css.titulo}>
              Cuántas mujeres se registrarán como víctimas de VIF en tu comuna el próximo trimestre
            </h1>
          </div>
        </Portada>
      }
    />
  );
}
