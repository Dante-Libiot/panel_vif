import { Pagina } from '../componentes/Pagina';
import { Portada, estilosPortada as portada } from '../componentes/Portada';
import { useTitulo } from '../lib/titulo';
import { useCarga } from '../lib/useCarga';
import css from './Versiones.module.css';

// Historial de versiones aprobadas (06_versiones.md §5). Se llega desde el pie, no desde el menú.
// El índice vive siempre en la raíz del sitio: las versiones archivadas leen el mismo, así muestran la lista completa.

type Version = { version: string; fecha: string; cambio: string; aprobo: string; commit: string };

async function cargarVersiones(): Promise<Version[]> {
  const respuesta = await fetch('/versiones/versiones.json');
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} en versiones.json`);
  const lista = (await respuesta.json()) as Version[];
  if (!Array.isArray(lista)) throw new Error('versiones.json no es una lista');
  const numero = (v: Version) => Number(v.version.slice(1));
  return [...lista].sort((a, b) => numero(b) - numero(a));
}

const fechaChilena = (iso: string) => iso.split('-').reverse().join('-');

export function Versiones() {
  useTitulo('Versiones del panel');
  const carga = useCarga(cargarVersiones, []);

  return (
    <Pagina
      portada={
        <Portada>
          <div className={`${portada.contenido} ${css.contenido}`}>
            <p className={portada.rotulo}>Pronóstico comunal de VIF</p>
            <h1 className={css.titulo}>Versiones</h1>
          </div>
        </Portada>
      }
    >
      <section className="seccion">
        {carga.estado === 'error' ? (
          <>
            <p>No pudimos cargar las versiones. Revisa tu conexión y vuelve a intentar.</p>
            <button type="button" className={css.boton} onClick={carga.reintentar}>
              Reintentar
            </button>
          </>
        ) : carga.estado === 'cargando' ? (
          <div className={css.esqueleto} />
        ) : (
          <ol className={css.lista}>
            {carga.datos.map((v, i) => (
              <li key={v.version}>
                <img src={`/versiones/${v.version}/captura-ficha.png`} alt="" width={240} height={150} loading="lazy" />
                <div>
                  <h2>
                    {v.version} <span>{fechaChilena(v.fecha)}</span>
                  </h2>
                  <p>{v.cambio}</p>
                  <p className={css.aprobo}>Aprobó: {v.aprobo}</p>
                  {i === 0 ? <p className={css.qr}>Es la que abre el QR</p> : null}
                  <a href={`/versiones/${v.version}/`}>Abrir esta versión</a>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </Pagina>
  );
}
