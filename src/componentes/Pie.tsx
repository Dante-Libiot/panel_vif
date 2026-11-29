import { Link } from 'react-router-dom';
import css from './Pie.module.css';

export function Pie() {
  return (
    <footer className={css.pie}>
      <span>Fuente: CEAD e INE. Cuenta registros administrativos, no toda la VIF que ocurre.</span>
      <span className={css.derecha}>
        <Link to="/versiones">Versiones</Link>
        <span>Grupo 7, Data Science UDP 2026</span>
      </span>
    </footer>
  );
}
