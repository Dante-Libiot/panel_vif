import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { buscarComunas, sugerencia } from '../lib/buscar';
import type { ComunaIndice } from '../lib/datos';
import css from './Buscador.module.css';

type Props = {
  /** null mientras carga comunas.json: se puede escribir, pero todavía no hay resultados. */
  comunas: ComunaIndice[] | null;
};

/** Buscador del inicio (04_pantallas.md §1 y §4): escribir y apretar Enter lleva a la ficha. */
export function Buscador({ comunas }: Props) {
  const id = useId();
  const navegar = useNavigate();
  const [consulta, setConsulta] = useState('');
  const [activa, setActiva] = useState(-1);
  const [abierta, setAbierta] = useState(false);

  const resultados = useMemo(() => (comunas ? buscarComunas(comunas, consulta) : []), [comunas, consulta]);
  const sinResultados = comunas !== null && consulta.trim() !== '' && resultados.length === 0;
  const cercana = useMemo(
    () => (sinResultados && comunas ? sugerencia(comunas, consulta) : null),
    [sinResultados, comunas, consulta],
  );
  const mostrarLista = abierta && resultados.length > 0;

  const ir = (comuna: ComunaIndice) => navegar(`/comuna/${comuna.slug}`);

  const alTeclear = (evento: KeyboardEvent<HTMLInputElement>) => {
    if (evento.key === 'ArrowDown' && resultados.length > 0) {
      evento.preventDefault();
      setAbierta(true);
      setActiva((i) => (i + 1) % resultados.length);
    } else if (evento.key === 'ArrowUp' && resultados.length > 0) {
      evento.preventDefault();
      setAbierta(true);
      setActiva((i) => (i <= 0 ? resultados.length - 1 : i - 1));
    } else if (evento.key === 'Enter') {
      evento.preventDefault();
      const elegida = resultados[activa] ?? resultados[0];
      if (elegida) ir(elegida);
    } else if (evento.key === 'Escape') {
      setAbierta(false);
      setActiva(-1);
    }
  };

  return (
    <div className={css.buscar}>
      <label htmlFor={`${id}-campo`} className={css.etiqueta}>
        Busca tu comuna
      </label>
      <div className={css.caja}>
        <input
          id={`${id}-campo`}
          className={css.campo}
          type="text"
          role="combobox"
          aria-expanded={mostrarLista}
          aria-controls={`${id}-lista`}
          aria-autocomplete="list"
          aria-activedescendant={mostrarLista && activa >= 0 ? `${id}-opcion-${activa}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder="Ej.: Puente Alto"
          value={consulta}
          onChange={(e) => {
            setConsulta(e.target.value);
            setActiva(-1);
            setAbierta(true);
          }}
          onFocus={() => setAbierta(true)}
          onBlur={() => setAbierta(false)}
          onKeyDown={alTeclear}
        />
        <ul id={`${id}-lista`} role="listbox" aria-label="Comunas" className={css.lista} hidden={!mostrarLista}>
          {resultados.map((c, i) => (
            <li
              key={c.codigo}
              id={`${id}-opcion-${i}`}
              role="option"
              aria-selected={i === activa}
              className={i === activa ? css.activa : undefined}
              // mousedown en vez de click para que el blur del campo no cierre la lista antes.
              onMouseDown={(e) => {
                e.preventDefault();
                ir(c);
              }}
              onMouseEnter={() => setActiva(i)}
            >
              {c.nombre}
              <span>{c.region}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={css.mensaje} aria-live="polite">
        {sinResultados ? (
          <p>
            No hay comunas con ese nombre.
            {cercana ? (
              <>
                {' '}
                ¿Buscabas <Link to={`/comuna/${cercana.slug}`}>{cercana.nombre}</Link>?
              </>
            ) : null}
          </p>
        ) : null}
      </div>
    </div>
  );
}
