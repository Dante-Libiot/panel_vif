import { Link } from 'react-router-dom';
import { Pagina } from '../componentes/Pagina';
import { Portada, estilosPortada as css } from '../componentes/Portada';
import { useTitulo } from '../lib/titulo';

export function NoEncontrada() {
  useTitulo('Página no encontrada');
  return (
    <Pagina
      portada={
        <Portada>
          <div className={`${css.contenido} ${css.contenidoCorto}`}>
            <h1 className={css.titulo}>No encontramos esa página</h1>
          </div>
        </Portada>
      }
    >
      <section className="seccion">
        <p>
          <Link to="/">Volver al inicio</Link>
        </p>
      </section>
    </Pagina>
  );
}
