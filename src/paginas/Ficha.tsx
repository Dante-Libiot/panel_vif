import { lazy, Suspense, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Pagina } from '../componentes/Pagina';
import { Portada, estilosPortada as portada } from '../componentes/Portada';
import { cargarComuna, cargarComunas, cargarResumen } from '../lib/datos';
import { armarVista, type VistaFicha } from '../lib/ficha';
import { VIOLETAS_EDAD } from '../lib/colores';
import { conSigno, decimal, entero, porcentaje } from '../lib/formato';
import { useTitulo } from '../lib/titulo';
import { useCarga } from '../lib/useCarga';
import { Torta } from '../componentes/graficos/Torta';
import { NoEncontrada } from './NoEncontrada';
import css from './Ficha.module.css';

// Los gráficos (Observable Plot) se cargan aparte para que el inicio no descargue esa librería.
const GraficoPortada = lazy(() =>
  import('../componentes/graficos/GraficoPortada').then((m) => ({ default: m.GraficoPortada })),
);
const GraficoHistoria = lazy(() =>
  import('../componentes/graficos/GraficoHistoria').then((m) => ({ default: m.GraficoHistoria })),
);

async function cargarFicha(slug: string): Promise<VistaFicha | null> {
  const [comunas, resumen] = await Promise.all([cargarComunas(), cargarResumen()]);
  const indice = comunas.find((c) => c.slug === slug);
  if (!indice) return null;
  const comuna = await cargarComuna(indice.codigo);
  return armarVista(comuna, indice, resumen, comunas);
}

export function Ficha() {
  const { slug = '' } = useParams();
  const carga = useCarga(() => cargarFicha(slug), [slug]);
  const vista = carga.estado === 'listo' ? carga.datos : null;
  useTitulo(vista ? `${vista.nombre}: pronóstico de VIF registrada` : undefined);

  if (carga.estado === 'listo' && carga.datos === null) return <NoEncontrada />;
  if (carga.estado === 'error') return <FichaError reintentar={carga.reintentar} />;
  if (!vista) return <FichaCargando />;
  return <FichaLista vista={vista} />;
}

function FichaLista({ vista: v }: { vista: VistaFicha }) {
  const url = typeof window === 'undefined' ? '' : `${window.location.origin}${window.location.pathname}`;
  return (
    <Pagina
      portada={
        <Portada>
          <div className={`${portada.contenido} ${css.contenido}`}>
            <p className={portada.rotulo}>Comuna</p>
            <h1 className={css.nombre}>{v.nombre}</h1>
            <div className={css.pronostico}>
              <b data-cifra="pronostico">{entero(v.pronostico)}</b>
              <p>
                mujeres registradas
                <br />
                esperadas para {v.periodo}
                <br />
                <span data-cifra="rango">
                  entre {entero(v.bajo)} y {entero(v.alto)}
                </span>
                <br />
                <span data-cifra="datos-hasta">pronóstico con datos hasta {v.datosHasta}</span>
              </p>
            </div>
          </div>
          <Suspense fallback={<div className={`${css.serie} ${css.esperaSerie}`} />}>
            <GraficoPortada vista={v} className={css.serie} />
          </Suspense>
          <div className={css.piePortada}>
            <div>
              <p className={portada.rotulo}>Región</p>
              <p data-cifra="region">{v.region}</p>
            </div>
            <div>
              <p className={portada.rotulo}>Mujeres según el INE</p>
              <p data-cifra="poblacion">
                {entero(v.poblacion)} en {v.anoPoblacion}
              </p>
            </div>
            <div>
              <p className={portada.rotulo}>Tamaño</p>
              <p data-cifra="tamano">{v.tamano}</p>
            </div>
          </div>
        </Portada>
      }
    >
      <section className="seccion">
        <h2>Con qué se compara</h2>
        <div className={css.cifras}>
          <div>
            <b data-cifra="mismo-trimestre">{entero(v.mismoTrimestre)}</b>
            <span>mismo trimestre de {v.anoMismoTrimestre}</span>
          </div>
          <div>
            <b data-cifra="trimestre-anterior">{entero(v.trimestreAnterior)}</b>
            <span>trimestre anterior, {v.periodoAnterior}</span>
          </div>
          <div>
            <b data-cifra="diferencia" className={v.alerta ? css.alto : undefined}>
              {conSigno(v.diferencia)}
            </b>
            {v.alerta ? (
              <span>
                aumento alto frente a {v.periodoMismoTrimestre}, para su tamaño,{' '}
                <Link to="/como-funciona">qué significa</Link>
              </span>
            ) : (
              <span>diferencia frente a {v.periodoMismoTrimestre}</span>
            )}
          </div>
        </div>
      </section>

      <section className="seccion">
        <h2>Registros desde 2020</h2>
        <div className={css.leyenda} aria-hidden="true">
          <span style={{ '--c': 'var(--carbon)' } as CSSProperties}>Registrado</span>
          <span style={{ '--c': 'var(--violeta)' } as CSSProperties}>Pronóstico hecho sin conocer {v.anoPrueba}</span>
          <span style={{ '--c': 'var(--banda-t2)' } as CSSProperties}>Segundo trimestre</span>
          <span style={{ '--c': 'var(--naranja)' } as CSSProperties}>Comparación con {v.periodoMismoTrimestre}</span>
        </div>
        <Suspense fallback={<div className={`${css.figura} ${css.esqueletoGrafico}`} />}>
          <GraficoHistoria vista={v} className={css.figura} />
        </Suspense>
        <p className={css.nota}>
          El último punto es el pronóstico de {v.periodo} con su rango, calculado con lo registrado hasta {v.datosHasta}.
          La línea naranja lo une con {v.periodoMismoTrimestre}, el trimestre contra el que se mide el aumento.
        </p>
        <details className={css.tabla}>
          <summary>Ver como tabla</summary>
          <TablaHistoria vista={v} />
        </details>
      </section>

      <Mujeres vista={v} />

      <section className={`seccion ${css.acciones}`}>
        <button type="button" className={`${css.boton} ${css.primario}`} onClick={() => window.print()}>
          Imprimir ficha
        </button>
        <Link to="/" className={`${css.boton} ${css.secundario}`}>
          Buscar otra comuna
        </Link>
      </section>

      <p className={css.soloImpresion}>
        Datos hasta {v.datosHasta}, generados el {v.generado.split('-').reverse().join('-')}.
        <br />
        {url}
      </p>
    </Pagina>
  );
}

function textoRango({ desde, hasta }: VistaFicha['rangoTamano']): string {
  if (desde === null && hasta !== null) return `hasta ${entero(hasta)} mujeres`;
  if (hasta === null && desde !== null) return `más de ${entero(desde - 1)} mujeres`;
  if (desde !== null && hasta !== null) return `entre ${entero(desde)} y ${entero(hasta)} mujeres`;
  return '';
}

/** Para conversar sobre la comuna: edades y tamaño. No sale en la ficha impresa, que sigue cabiendo en una hoja. */
function Mujeres({ vista: v }: { vista: VistaFicha }) {
  const porciones = v.edades.map((e, i) => ({
    rotulo: e.rotulo,
    proporcion: e.proporcion,
    color: VIOLETAS_EDAD[i] ?? VIOLETAS_EDAD[0],
    titulo: `${e.rotulo}: ${porcentaje(e.proporcion)}`,
  }));
  return (
    <section className={`seccion ${css.mujeres}`} aria-labelledby="titulo-mujeres">
      <h2 id="titulo-mujeres">Las mujeres de {v.nombre}</h2>
      <div className={css.mujeresColumnas}>
        <div>
          <h3 className={css.subtitulo}>Por edad, en {v.anoPoblacion}</h3>
          <div className={css.edades}>
            <Torta porciones={porciones} className={css.torta} />
            <ul className={css.listaEdades}>
              {porciones.map((p, i) => (
                <li key={p.rotulo} style={{ '--c': p.color } as CSSProperties}>
                  <span>{p.rotulo}</span>
                  <b data-cifra={`edad-${v.edades[i]?.clave ?? i}`}>{porcentaje(p.proporcion)}</b>
                </li>
              ))}
            </ul>
          </div>
          <p className={css.notaIzquierda}>
            Parte de las {entero(v.poblacion)} mujeres que proyecta el INE para la comuna en {v.anoPoblacion}.
          </p>
        </div>
        <div>
          <h3 className={css.subtitulo}>Por tamaño</h3>
          <p className={css.grupo} data-cifra="grupo">
            {v.tamano}
          </p>
          <p className={css.grupoRango} data-cifra="grupo-rango">
            {textoRango(v.rangoTamano)}, {v.comunasEnGrupo} comunas en este grupo.
          </p>
          <p className={css.notaIzquierda}>
            Los cuatro grupos reúnen cada uno a un cuarto de las 346 comunas, según las mujeres que tenían en{' '}
            {v.anoPrueba}. Cada comuna se compara con las de su grupo.
          </p>
          <dl className={css.errores}>
            <div>
              <dt>Error del modelo en {v.anoPrueba}, en esta comuna</dt>
              <dd data-cifra="error-comuna">
                En promedio {decimal(v.errorComuna.mae, 1)} por trimestre
                {v.errorComuna.relativo === null ? '' : `, el ${porcentaje(v.errorComuna.relativo)} de lo registrado`}
              </dd>
            </div>
            <div>
              <dt>En todo su grupo</dt>
              <dd data-cifra="error-grupo">
                En promedio {decimal(v.errorGrupo.mae, 1)} por trimestre, el {porcentaje(v.errorGrupo.relativo)} de lo registrado
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

function TablaHistoria({ vista: v }: { vista: VistaFicha }) {
  const pronosticos = new Map(v.pronosticoPrueba.map((d) => [d.i, d.valor]));
  return (
    <table>
      <caption>
        Registros por trimestre de {v.nombre}, pronóstico de {v.anoPrueba} hecho sin conocer ese año y pronóstico de{' '}
        {v.periodo}
      </caption>
      <thead>
        <tr>
          <th scope="col">Trimestre</th>
          <th scope="col">Registrado</th>
          <th scope="col">Pronóstico</th>
        </tr>
      </thead>
      <tbody>
        {v.registrado.map((d) => {
          const p = pronosticos.get(d.i);
          return (
            <tr key={d.i}>
              <th scope="row">{d.periodo}</th>
              <td>{entero(d.valor)}</td>
              <td>{p === undefined ? '' : entero(p)}</td>
            </tr>
          );
        })}
        <tr>
          <th scope="row">{v.periodo}</th>
          <td>sin dato aún</td>
          <td>
            {entero(v.pronostico)}, entre {entero(v.bajo)} y {entero(v.alto)}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** Mientras carga: la portada y los textos fijos, con rectángulos del tamaño de cada cifra. Sin spinners. */
function FichaCargando() {
  return (
    <Pagina
      portada={
        <Portada>
          <div className={`${portada.contenido} ${css.contenido}`} aria-busy="true">
            <p className={portada.rotulo}>Comuna</p>
            <h1 className={css.nombre}>
              <span className={css.esqueleto} style={{ width: '5.5em' }} />
              <span className="oculto">Cargando la comuna</span>
            </h1>
            <div className={css.pronostico}>
              <b>
                <span className={css.esqueleto} style={{ width: '1.8em' }} />
              </b>
              <p>
                mujeres registradas
                <br />
                esperadas para el próximo trimestre
                <br />
                <span className={css.esqueleto} style={{ width: '9em' }} />
              </p>
            </div>
          </div>
          <div className={css.piePortada}>
            {['Región', 'Mujeres según el INE', 'Tamaño'].map((rotulo) => (
              <div key={rotulo}>
                <p className={portada.rotulo}>{rotulo}</p>
                <p>
                  <span className={css.esqueleto} style={{ width: '9em' }} />
                </p>
              </div>
            ))}
          </div>
        </Portada>
      }
    >
      <section className="seccion">
        <h2>Con qué se compara</h2>
        <div className={css.cifras}>
          {[0, 1, 2].map((i) => (
            <div key={i}>
              <b>
                <span className={css.esqueleto} style={{ width: '2.2em' }} />
              </b>
              <span>
                <span className={css.esqueleto} style={{ width: '12em' }} />
              </span>
            </div>
          ))}
        </div>
      </section>
      <section className="seccion">
        <h2>Registros desde 2020</h2>
        <div className={`${css.figura} ${css.esqueletoGrafico}`} />
      </section>
    </Pagina>
  );
}

function FichaError({ reintentar }: { reintentar: () => void }) {
  return (
    <Pagina
      portada={
        <Portada>
          <div className={`${portada.contenido} ${css.contenido}`}>
            <p className={portada.rotulo}>Comuna</p>
            <h1 className={css.mensaje}>No pudimos cargar los datos de esta comuna.</h1>
            <p className={css.mensajeDetalle}>Revisa tu conexión y vuelve a intentar.</p>
            <button type="button" className={`${css.boton} ${css.reintentar}`} onClick={reintentar}>
              Reintentar
            </button>
          </div>
        </Portada>
      }
    />
  );
}

