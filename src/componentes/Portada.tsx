import type { ReactNode } from 'react';
import { Link, NavLink, useMatch } from 'react-router-dom';
import logoBlanco from './logo_blanco.svg';
import css from './Portada.module.css';

type Props = {
  children?: ReactNode;
};

export function Portada({ children }: Props) {
  const clase = ({ isActive }: { isActive: boolean }) => (isActive ? css.activo : undefined);
  // "Buscar comuna" queda marcado también en la ficha, como en el mockup.
  const enFicha = useMatch('/comuna/:slug') !== null;
  return (
    <header className={css.portada}>
      <div className="ancho">
        <div className={css.barra}>
          <Link to="/" className={css.marca}>
            <img src={logoBlanco} alt="" width={34} height={27} />
            Pronóstico comunal de VIF
          </Link>
          <nav className={css.nav} aria-label="Principal">
            <NavLink to="/" end className={({ isActive }) => clase({ isActive: isActive || enFicha })}>
              Buscar comuna
            </NavLink>
            <NavLink to="/resultados" className={clase}>
              Resultados
            </NavLink>
            <NavLink to="/como-funciona" className={clase}>
              Cómo funciona
            </NavLink>
          </nav>
        </div>
        {children}
      </div>
    </header>
  );
}

export const estilosPortada = css;
