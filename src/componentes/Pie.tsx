import css from './Pie.module.css';

export function Pie() {
  return (
    <footer className={css.pie}>
      <span>Fuente: CEAD e INE. Cuenta registros administrativos, no toda la VIF que ocurre.</span>
      <span className={css.firma}>
        <img src={`${import.meta.env.BASE_URL}logo_vif.svg`} alt="" width={28} height={28} />
        Grupo 7, Data Science UDP 2026
      </span>
    </footer>
  );
}
