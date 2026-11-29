import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import logoBlanco from './logo_blanco.svg';
import css from './Portada.module.css';

type Props = {
  children?: ReactNode;
};

export function Portada({ children }: Props) {
  const clase = ({ isActive }: { isActive: boolean }) => (isActive ? css.activo : undefined);
  return (
    <header className={css.portada}>
      <div className="ancho">
        <div className={css.barra}>
          <Link to="/" className={css.marca}>
            <img src={logoBlanco} alt="" width={34} height={27} />
            Pronóstico comunal de VIF
          </Link>
          <nav className={css.nav} aria-label="Principal">
            <NavLink to="/" end className={clase}>
              Buscar comuna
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
