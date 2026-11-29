import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Buscador } from '../componentes/Buscador';
import type { FilaError } from '../componentes/graficos/GraficoError';
import { Mosaico } from '../componentes/Mosaico';
import { Pagina } from '../componentes/Pagina';
import { Portada, estilosPortada as portada } from '../componentes/Portada';
import { cargarComunas, cargarResumen } from '../lib/datos';
import { conSigno, decimal, entero } from '../lib/formato';
import { armarInicio, type VistaInicio } from '../lib/inicio';
import { useTitulo } from '../lib/titulo';
import { useCarga } from '../lib/useCarga';
import css from './Inicio.module.css';

const GraficoError = lazy(() =>
  import('../componentes/graficos/GraficoError').then((m) => ({ default: m.GraficoError })),
);

/** Ejemplos bajo el buscador: Quilpué reemplaza a Quilicura (DECISIONES.md, 2026-11-28). */
const EJEMPLOS = ['quilpue', 'alto-hospicio', 'zapallar'];

async function cargarInicio(): Promise<VistaInicio> {
  const [comunas, resumen] = await Promise.all([cargarComunas(), cargarResumen()]);
  return armarInicio(comunas, resumen);
}

export function Inicio() {
  useTitulo();
  const carga = useCarga(cargarInicio, []);
  const v = carga.estado === 'listo' ? carga.datos : null;
  const ejemplos = v ? EJEMPLOS.flatMap((slug) => v.mosaico.filter((c) => c.slug === slug)) : [];

  return (
    <Pagina
      portada={
        <Portada>
          <div className={`${portada.contenido} ${css.contenido}`}>
            <p className={portada.rotulo}>Para municipalidades</p>
            <h1 className={portada.titulo}>
              Cuántas mujeres se registrarán como víctimas de VIF en tu comuna el próximo trimestre
            </h1>
            <Buscador comunas={v ? v.mosaico : null} />
            <p className={css.ejemplos}>
              {ejemplos.map((c) => (
                <Link key={c.codigo} to={`/comuna/${c.slug}`}>
                  {c.nombre}
                </Link>
              ))}
            </p>
          </div>
          <Mosaico comunas={v ? v.mosaico : null} conAlerta={v ? v.comunasConAlerta : null} />
          <div className={css.piePortada}>
            <div>
              <p className={portada.rotulo}>{v ? `Todo Chile en ${v.periodo}` : 'Todo Chile'}</p>
              <b data-cifra="total-pais">{v ? entero(v.totalPais) : <span className={css.esqueleto} />}</b>
              <p>mujeres registradas esperadas</p>
            </div>
            <div>
              <p className={portada.rotulo}>Aumento alto esperado</p>
              <b data-cifra="comunas-con-alerta">{v ? entero(v.comunasConAlerta) : <span className={css.esqueleto} />}</b>
              <p>comunas</p>
            </div>
            <div>
              <p className={portada.rotulo}>Error medio en 2025</p>
              <b data-cifra="error-medio">{v ? decimal(v.errorMedio) : <span className={css.esqueleto} />}</b>
              <p>registros por comuna</p>
            </div>
          </div>
        </Portada>
      }
    >
      {carga.estado === 'error' ? (
        <section className="seccion">
          <p>No pudimos cargar los datos. Revisa tu conexión y vuelve a intentar.</p>
          <button type="button" className={css.boton} onClick={carga.reintentar}>
            Reintentar
          </button>
        </section>
      ) : (
        <>
          <section className="seccion">
            <h2>Comunas con aumento alto esperado en {v ? v.periodo : '2026 T1'}</h2>
            <p className={css.nota} data-cifra="nota-alertas">
              Pronóstico con datos hasta {v ? v.datosHasta : '2025 T4'}. Aumento frente al mismo trimestre de{' '}
              {v ? v.anoAnterior : '2025'}.
            </p>
            <ul className={css.listaAlertas}>
              {v
                ? v.alertas.map(({ comuna, aumento }) => (
                    <li key={comuna.codigo}>
                      <Link to={`/comuna/${comuna.slug}`}>
                        <span>
                          {comuna.nombre}
                          <small>{comuna.region}</small>
                        </span>
                        <b>{conSigno(aumento)}</b>
                      </Link>
                    </li>
                  ))
                : Array.from({ length: 18 }, (_, i) => (
                    <li key={i}>
                      <span className={css.filaEsqueleto}>
                        <span className={css.esqueleto} />
                      </span>
                    </li>
                  ))}
            </ul>
          </section>
          <section className={`seccion ${css.dosCol}`}>
            <div>
              <h2>Error en 2025</h2>
              <p className={css.nota}>Pronosticado sin conocer ese año.</p>
            </div>
            <div>{v ? <BarrasError vista={v} /> : <div className={css.esperaBarras} />}</div>
          </section>
        </>
      )}
    </Pagina>
  );
}

function BarrasError({ vista: v }: { vista: VistaInicio }) {
  const filas: FilaError[] = [
    { rotulo: 'Este pronóstico', valor: v.errores.modelo, modelo: true },
    { rotulo: 'Repetir el mismo trimestre\ndel año anterior', valor: v.errores.mismoTrimestre, modelo: false },
    { rotulo: 'Repetir el trimestre anterior', valor: v.errores.trimestreAnterior, modelo: false },
  ];
  return (
    <>
      <Suspense fallback={<div className={css.esperaBarras} />}>
        <GraficoError filas={filas} ano={2025} className={css.figura} />
      </Suspense>
      <details className={css.tabla}>
        <summary>Ver como tabla</summary>
        <table>
          <caption>Error medio por comuna y trimestre en 2025, pronosticado sin conocer ese año</caption>
          <thead>
            <tr>
              <th scope="col">Método</th>
              <th scope="col">Error medio</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.rotulo}>
                <th scope="row">{f.rotulo.replace('\n', ' ')}</th>
                <td data-cifra={f.modelo ? 'error-modelo' : undefined}>{decimal(f.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
