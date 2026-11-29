import { lazy, Suspense, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { FilaError } from '../componentes/graficos/GraficoError';
import { Pagina } from '../componentes/Pagina';
import { Portada, estilosPortada as portada } from '../componentes/Portada';
import { cargarComunas, cargarResumen } from '../lib/datos';
import { decimal, entero, porcentaje, porcentajeConSigno } from '../lib/formato';
import { armarResultados, type VistaResultados } from '../lib/resultados';
import { useTitulo } from '../lib/titulo';
import { useCarga } from '../lib/useCarga';
import css from './Resultados.module.css';

// Resultados: las cifras y gráficos generales del afiche de la feria, todos calculados desde resumen.json.

const GraficoError = lazy(() =>
  import('../componentes/graficos/GraficoError').then((m) => ({ default: m.GraficoError })),
);
const GraficoGrupos = lazy(() =>
  import('../componentes/graficos/GraficoGrupos').then((m) => ({ default: m.GraficoGrupos })),
);
const GraficoTotal = lazy(() =>
  import('../componentes/graficos/GraficoTotal').then((m) => ({ default: m.GraficoTotal })),
);

async function cargar(): Promise<VistaResultados> {
  const [resumen, comunas] = await Promise.all([cargarResumen(), cargarComunas()]);
  return armarResultados(resumen, comunas);
}

export function Resultados() {
  useTitulo('Resultados');
  const carga = useCarga(cargar, []);
  return (
    <Pagina
      portada={
        <Portada>
          <div className={`${portada.contenido} ${css.contenido}`}>
            <p className={portada.rotulo}>Pronóstico comunal de VIF</p>
            <h1 className={css.titulo}>Resultados</h1>
            <p className={css.bajada}>
              Cómo le fue al modelo con el último año de datos, que no conoció mientras se entrenaba.
            </p>
          </div>
        </Portada>
      }
    >
      {carga.estado === 'error' ? (
        <section className="seccion">
          <h2>No pudimos cargar los resultados.</h2>
          <p>Revisa tu conexión y vuelve a intentar.</p>
          <button type="button" className={css.boton} onClick={carga.reintentar}>
            Reintentar
          </button>
        </section>
      ) : carga.estado === 'cargando' ? (
        <section className={`seccion ${css.cargando}`} aria-busy="true">
          <h2>Los datos</h2>
          <div className={css.esperaGrafico} />
        </section>
      ) : (
        <Contenido v={carga.datos} />
      )}
    </Pagina>
  );
}

function Contenido({ v }: { v: VistaResultados }) {
  const filasError: FilaError[] = [
    { rotulo: 'El modelo', valor: v.errores.modelo, modelo: true },
    { rotulo: 'Repetir el mismo trimestre\ndel año anterior', valor: v.errores.mismoTrimestre, modelo: false },
    { rotulo: 'Repetir el trimestre anterior', valor: v.errores.trimestreAnterior, modelo: false },
  ];
  const a = v.alertas;
  return (
    <>
      <section className="seccion">
        <h2>Los datos</h2>
        <div className={css.datos}>
          <div className={css.destacada}>
            <b data-cifra="total-registrado">{entero(v.totalRegistrado)}</b>
            <span>mujeres registradas como víctimas de VIF en Chile durante {v.ano}, según el CEAD</span>
          </div>
          <div className={css.cifras}>
            <div>
              <b data-cifra="comunas">{entero(v.datos.comunas)}</b>
              <span>comunas</span>
            </div>
            <div>
              <b data-cifra="trimestres">{entero(v.datos.trimestres)}</b>
              <span>
                trimestres, de {v.datos.primer_ano} a {v.datos.ultimo_ano}
              </span>
            </div>
            <div>
              <b data-cifra="filas">{entero(v.datos.filas_modelo)}</b>
              <span>filas, una por comuna y trimestre</span>
            </div>
          </div>
        </div>
        <p className={css.nota}>
          Mujeres registradas como víctimas de VIF por comuna y trimestre del CEAD, y mujeres por edad de las
          proyecciones del INE. Las filas parten en {v.datos.primer_ano + 1} porque cada una usa lo registrado un año
          antes. Cómo se separaron los años para entrenar y probar está en <Link to="/como-funciona">Cómo funciona</Link>.
        </p>
      </section>

      <section className="seccion">
        <h2>Error en {v.ano}</h2>
        <p className={css.titular} data-cifra="titular">
          El modelo se equivoca en <b>{decimal(v.errores.modelo)}</b> registros por comuna y trimestre:{' '}
          <b>{porcentaje(v.mejora)} menos</b> que repetir el año anterior
          {v.ganaEnTodos ? ', y gana en los cuatro tamaños de comuna.' : '.'}
        </p>
        <div className={css.dosCol}>
          <div>
            <h3 className={css.subtitulo}>Error medio por comuna y trimestre</h3>
            <Suspense fallback={<div className={css.esperaGrafico} />}>
              <GraficoError filas={filasError} ano={v.ano} className={css.figura} />
            </Suspense>
            <details className={css.tabla}>
              <summary>Ver como tabla</summary>
              <table>
                <caption>Error medio por comuna y trimestre en {v.ano}, en registros</caption>
                <thead>
                  <tr>
                    <th scope="col">Forma de pronosticar</th>
                    <th scope="col">Error medio</th>
                  </tr>
                </thead>
                <tbody>
                  {filasError.map((f) => (
                    <tr key={f.rotulo}>
                      <th scope="row">{f.rotulo.replace('\n', ' ')}</th>
                      <td>{decimal(f.valor)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </div>
          <div>
            <h3 className={css.subtitulo}>Error según tamaño de comuna</h3>
            <div className={css.leyenda} aria-hidden="true">
              <span style={{ '--c': 'var(--gris-medio)' } as CSSProperties}>Mismo trimestre del año anterior</span>
              <span style={{ '--c': 'var(--violeta)' } as CSSProperties}>El modelo</span>
            </div>
            <Suspense fallback={<div className={css.esperaGrafico} />}>
              <GraficoGrupos grupos={v.grupos} className={css.figura} />
            </Suspense>
            <p className={css.notaCentro}>Error como porcentaje de lo registrado</p>
            <details className={css.tabla}>
              <summary>Ver como tabla</summary>
              <table>
                <caption>Error en {v.ano} como porcentaje de lo registrado, según tamaño de comuna</caption>
                <thead>
                  <tr>
                    <th scope="col">Tamaño</th>
                    <th scope="col">Repetir el año anterior</th>
                    <th scope="col">El modelo</th>
                  </tr>
                </thead>
                <tbody>
                  {v.grupos.map((g) => (
                    <tr key={g.id}>
                      <th scope="row">{g.rotulo}</th>
                      <td data-cifra={`regla-${g.id}`}>{porcentaje(g.mismoTrimestre)}</td>
                      <td data-cifra={`modelo-${g.id}`}>{porcentaje(g.modelo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </div>
        </div>
      </section>

      <section className="seccion">
        <h2>Total del país en {v.ano}</h2>
        <div className={css.dosColTexto}>
          <div>
            <div className={css.leyenda} aria-hidden="true">
              <span style={{ '--c': 'var(--carbon)' } as CSSProperties}>Registrado</span>
              <span style={{ '--c': 'var(--violeta)' } as CSSProperties}>Pronóstico hecho sin conocer {v.ano}</span>
            </div>
            <Suspense fallback={<div className={css.esperaGrafico} />}>
              <GraficoTotal filas={v.totalPais} className={css.figura} />
            </Suspense>
            <p className={css.notaCentro}>Suma de las {entero(v.datos.comunas)} comunas, mujeres registradas por trimestre</p>
            <details className={css.tabla}>
              <summary>Ver como tabla</summary>
              <table>
                <caption>Total del país por trimestre de {v.ano}</caption>
                <thead>
                  <tr>
                    <th scope="col">Trimestre</th>
                    <th scope="col">Registrado</th>
                    <th scope="col">Pronóstico</th>
                    <th scope="col">Diferencia</th>
                  </tr>
                </thead>
                <tbody>
                  {v.totalPais.map((t) => (
                    <tr key={t.periodo}>
                      <th scope="row">{t.periodo}</th>
                      <td>{entero(t.registrado)}</td>
                      <td>{entero(t.pronostico)}</td>
                      <td data-cifra={`diferencia-${t.periodo.replace(' ', '_')}`}>{porcentajeConSigno(t.relativa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </div>
          {v.t2 ? (
            <div className={css.texto}>
              <p>
                Sumando todas las comunas, el pronóstico sigue de cerca lo registrado, salvo en el segundo trimestre.
              </p>
              <p>
                En {v.t2.periodo} el modelo esperaba <b>{entero(v.t2.pronostico)}</b> y se registraron{' '}
                <b>{entero(v.t2.registrado)}</b>: quedó <b data-cifra="t2">{porcentajeConSigno(v.t2.relativa)}</b> por
                encima.
              </p>
              <p>Lo registrado suele bajar en el segundo trimestre de cada año y el modelo no lo anticipa bien.</p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="seccion">
        <h2>Alertas de aumento alto en {v.ano}</h2>
        <p className={css.nota}>
          Una alerta marca una comuna cuyo pronóstico sube más de lo habitual para su tamaño. Así les fue a las alertas
          que el modelo habría dado en {v.ano}, sin conocer ese año.
        </p>
        <div className={css.medidores}>
          <Medidor
            parte={a.aciertos}
            total={a.alertas}
            cifra="alertas"
            texto={`de las ${entero(a.alertas)} alertas acertaron`}
          />
          <Medidor
            parte={a.aciertos}
            total={a.aumentos_altos_reales}
            cifra="aumentos"
            texto={`de los ${entero(a.aumentos_altos_reales)} aumentos altos que hubo tuvieron alerta`}
          />
        </div>
      </section>

      <section className="seccion">
        <h2>Tablas generales</h2>
        <h3 className={css.subtitulo}>Por tamaño de comuna, {v.ano}</h3>
        <div className={css.desplazable} role="region" aria-label="Tabla por tamaño de comuna" tabIndex={0}>
          <table className={css.general}>
            <thead>
              <tr>
                <th scope="col">Tamaño</th>
                <th scope="col">Mujeres en la comuna</th>
                <th scope="col">Comunas</th>
                <th scope="col">Error medio del modelo</th>
                <th scope="col">Error del modelo</th>
                <th scope="col">Repetir el mismo trimestre del año anterior</th>
                <th scope="col">Repetir el trimestre anterior</th>
                <th scope="col">Aumento alto en {v.periodoProximo}</th>
              </tr>
            </thead>
            <tbody>
              {v.grupos.map((g) => (
                <tr key={g.id}>
                  <th scope="row">{g.rotulo}</th>
                  <td>
                    {g.desde === null
                      ? `hasta ${entero(g.hasta ?? 0)}`
                      : g.hasta === null
                        ? `más de ${entero(g.desde - 1)}`
                        : `${entero(g.desde)} a ${entero(g.hasta)}`}
                  </td>
                  <td>{g.comunas}</td>
                  <td>{decimal(g.mae, 1)}</td>
                  <td>{porcentaje(g.modelo)}</td>
                  <td>{porcentaje(g.mismoTrimestre)}</td>
                  <td>{porcentaje(g.trimestreAnterior)}</td>
                  <td>más de {entero(g.umbral)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.nota}>
          El error medio está en registros por comuna y trimestre; los porcentajes son el error como parte de lo
          registrado. El aumento alto se mide frente al mismo trimestre del año anterior.
        </p>

        <h3 className={`${css.subtitulo} ${css.separado}`}>Error medio por año</h3>
        <div className={css.desplazable}>
          <table className={`${css.general} ${css.angosta}`}>
            <thead>
              <tr>
                <th scope="col">Año evaluado</th>
                <th scope="col">Etapa</th>
                <th scope="col">Error medio</th>
              </tr>
            </thead>
            <tbody>
              {v.maePorAno.map((f) => (
                <tr key={f.ano}>
                  <th scope="row">{f.ano}</th>
                  <td>{f.rotulo}</td>
                  <td data-cifra={`mae-${f.ano}`}>{decimal(f.mae)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.nota}>Cada año se pronosticó con un modelo entrenado solo con los años anteriores.</p>
      </section>
    </>
  );
}

function Medidor({ parte, total, texto, cifra }: { parte: number; total: number; texto: string; cifra: string }) {
  const proporcion = total > 0 ? parte / total : 0;
  return (
    <div className={css.medidor}>
      <p>
        <b data-cifra={cifra}>{entero(parte)}</b> {texto} <span>({porcentaje(proporcion)})</span>
      </p>
      <div className={css.pista} aria-hidden="true">
        <div style={{ width: `${proporcion * 100}%` }} />
      </div>
    </div>
  );
}
