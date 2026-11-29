import { Link } from 'react-router-dom';
import { Buscador } from '../componentes/Buscador';
import { Pagina } from '../componentes/Pagina';
import { Portada, estilosPortada as css } from '../componentes/Portada';
import { cargarComunas } from '../lib/datos';
import { useTitulo } from '../lib/titulo';
import { useCarga } from '../lib/useCarga';

/** Portada corta con "No encontramos esa página" y el buscador (04_pantallas.md, Rutas). */
export function NoEncontrada() {
  useTitulo('Página no encontrada');
  const carga = useCarga(cargarComunas, []);
  return (
    <Pagina
      portada={
        <Portada>
          <div className={`${css.contenido} ${css.contenidoCorto}`}>
            <h1 className={css.titulo}>No encontramos esa página</h1>
            <Buscador comunas={carga.estado === 'listo' ? carga.datos : null} />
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
