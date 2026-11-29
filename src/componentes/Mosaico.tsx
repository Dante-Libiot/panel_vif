import { Link } from 'react-router-dom';
import type { ComunaIndice } from '../lib/datos';
import css from './Mosaico.module.css';

type Props = { comunas: ComunaIndice[] | null; conAlerta: number | null };

/**
 * 346 cuadrados, uno por comuna, de norte a sur (03_diseno.md §5). Magenta si tiene aumento alto.
 * Es una figura: se oculta a lectores de pantalla y queda fuera del orden de tabulación,
 * porque el buscador y la lista de aumentos altos ya llevan a las mismas fichas.
 */
export function Mosaico({ comunas, conAlerta }: Props) {
  return (
    <div className={css.mosaico}>
      <div className={css.celdas} aria-hidden="true">
        {comunas
          ? comunas.map((c) => (
              <Link
                key={c.codigo}
                to={`/comuna/${c.slug}`}
                title={c.nombre}
                tabIndex={-1}
                className={c.alerta ? css.alta : undefined}
              />
            ))
          : Array.from({ length: 346 }, (_, i) => <i key={i} />)}
      </div>
      <p>{conAlerta === null ? '346 comunas' : `346 comunas, en magenta las ${conAlerta} con aumento alto`}</p>
    </div>
  );
}
