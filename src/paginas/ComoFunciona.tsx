import { Pagina } from '../componentes/Pagina';
import { Portada, estilosPortada as portada } from '../componentes/Portada';
import { cargarResumen, type Resumen } from '../lib/datos';
import { decimal, porcentaje } from '../lib/formato';
import { useTitulo } from '../lib/titulo';
import { useCarga } from '../lib/useCarga';
import css from './ComoFunciona.module.css';

// Cómo funciona (04_pantallas.md §3, mockups/v5/como_funciona.html). Todas las cifras salen de resumen.json.

const QUE_MIRA: [string, string][] = [
  ['Último trimestre', 'Mujeres registradas como víctimas de VIF en la comuna'],
  ['Hace un año', 'Lo registrado el mismo trimestre del año anterior'],
  ['Población', 'Mujeres de la comuna según las proyecciones del INE'],
  ['Edad', 'Cómo se reparten esas mujeres en seis rangos de edad'],
  ['Trimestre', 'Qué trimestre del año es'],
];

const ANOS = [2020, 2021, 2022, 2023, 2024, 2025];

/** Escalera de validación: cada fila entrena con los años anteriores y evalúa uno. */
const ESCALERA: { rotulo: string; evalua: number; tipo: 'val' | 'pru' }[] = [
  { rotulo: 'Validación 1', evalua: 2022, tipo: 'val' },
  { rotulo: 'Validación 2', evalua: 2023, tipo: 'val' },
  { rotulo: 'Validación 3', evalua: 2024, tipo: 'val' },
  { rotulo: 'Prueba final', evalua: 2025, tipo: 'pru' },
];

const LO_QUE_NO_HACE = [
  'No cuenta la VIF que no se registra',
  'No identifica personas',
  'No explica por qué suben o bajan los registros',
  'Pronostica un solo trimestre hacia adelante',
  'Suele quedar alto en el segundo trimestre de cada año',
];

/** "Comunas más chicas" → "Más chicas". */
function rotuloGrupo(nombre: string): string {
  const resto = nombre.replace(/^Comunas\s+/i, '');
  return resto.charAt(0).toUpperCase() + resto.slice(1);
}

export function ComoFunciona() {
  useTitulo('Cómo funciona');
  const carga = useCarga(cargarResumen, []);
  const r = carga.estado === 'listo' ? carga.datos : null;

  return (
    <Pagina
      portada={
        <Portada>
          <div className={`${portada.contenido} ${css.contenido}`}>
            <p className={portada.rotulo}>Pronóstico comunal de VIF</p>
            <h1 className={css.titulo}>Cómo funciona</h1>
          </div>
        </Portada>
      }
    >
      <section className="seccion">
        <h2>Qué mira</h2>
        <dl className={css.tablaRotulos}>
          {QUE_MIRA.map(([rotulo, texto]) => (
            <div key={rotulo}>
              <dt>{rotulo}</dt>
              <dd>{texto}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`seccion ${css.dosCol}`}>
        <div>
          <h2>Cómo se probó</h2>
          <p className={css.nota}>Siempre entrena con años anteriores. 2025 se usó una sola vez.</p>
        </div>
        <table className={css.escalera}>
          <caption className="oculto">
            Años usados para entrenar y para evaluar en cada validación y en la prueba final
          </caption>
          <thead>
            <tr>
              <td />
              {ANOS.map((a) => (
                <th key={a} scope="col">
                  {a}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ESCALERA.map((fila) => (
              <tr key={fila.rotulo}>
                <th scope="row">{fila.rotulo}</th>
                {ANOS.map((a) => {
                  const tipo = a < fila.evalua ? 'ent' : a === fila.evalua ? fila.tipo : null;
                  return (
                    <td key={a} className={tipo ? css[tipo] : undefined}>
                      <span className="oculto">
                        {tipo === 'ent' ? 'entrena' : tipo === 'val' ? 'valida' : tipo === 'pru' ? 'prueba final' : 'no se usa'}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {carga.estado === 'error' ? (
        <section className="seccion">
          <p>No pudimos cargar los datos. Revisa tu conexión y vuelve a intentar.</p>
          <button type="button" className={css.boton} onClick={carga.reintentar}>
            Reintentar
          </button>
        </section>
      ) : (
        <Cifras resumen={r} />
      )}

      <section className="seccion">
        <h2>Lo que no hace</h2>
        <ul className={css.vineta}>
          {LO_QUE_NO_HACE.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="seccion">
        <h2>Equipo</h2>
        <p>
          Dante Libiot, Felipe Maturana, Miguel Pereira, Edicson Solar y Matías Vásquez. Profesor Andrés Jiménez, Data
          Science, Universidad Diego Portales.
        </p>
      </section>

      <section className="seccion">
        <h2>Fuentes</h2>
        <ul className={css.fuentes}>
          <li>
            <a href="https://cead.minsegpublica.gob.cl/estadisticas-delictuales/">
              CEAD, estadísticas delictuales de la Subsecretaría de Prevención del Delito
            </a>
          </li>
          <li>
            <a href="https://www.ine.gob.cl/estadisticas-por-tema/demografia-y-poblacion/estimaciones-y-proyecciones-de-poblacion">
              INE, estimaciones y proyecciones de población
            </a>
          </li>
        </ul>
      </section>
    </Pagina>
  );
}

function Cifras({ resumen: r }: { resumen: Resumen | null }) {
  const anos = r ? Object.keys(r.mae_por_ano).sort() : ['2022', '2023', '2024', '2025'];
  const ultimo = anos[anos.length - 1];
  const esqueleto = <span className={css.esqueleto} />;
  return (
    <>
      <section className="seccion">
        <h2>Error medio por año</h2>
        <p className={css.nota}>Registros de error por comuna y trimestre.</p>
        <div className={css.cifras}>
          {anos.map((a) => (
            <div key={a}>
              <b data-cifra={`mae-${a}`}>{r ? decimal(r.mae_por_ano[a] ?? NaN) : esqueleto}</b>
              <span>{a === ultimo ? `${a} (prueba final)` : a}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="seccion">
        <h2>Error en 2025 según el tamaño de la comuna</h2>
        <p className={css.nota}>Las comunas se dividen en cuatro grupos según su población femenina.</p>
        <div className={css.cifras}>
          {(r ? r.grupos : [0, 1, 2, 3].map(() => null)).map((g, i) =>
            g ? (
              <div key={g.id}>
                <b data-cifra={`mae-${g.id}`}>{decimal(g.mae_2025, 1)}</b>
                <small data-cifra={`relativo-${g.id}`}>{porcentaje(g.error_relativo_2025)} de lo registrado</small>
                <span>{rotuloGrupo(g.nombre)}</span>
              </div>
            ) : (
              <div key={i}>
                <b>{esqueleto}</b>
              </div>
            ),
          )}
        </div>
      </section>
    </>
  );
}
