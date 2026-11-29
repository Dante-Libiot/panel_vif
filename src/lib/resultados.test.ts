import { describe, expect, it } from 'vitest';
import { rangoGrupo } from './ficha';
import { porcentajeConSigno } from './formato';
import type { Grupo } from './datos';

describe('porcentajeConSigno', () => {
  it('un decimal, coma y signo menos real', () => {
    expect(porcentajeConSigno((24916 - 22810) / 22810)).toBe('+9,2 %');
    expect(porcentajeConSigno(-0.0177)).toBe('−1,8 %');
    expect(porcentajeConSigno(0.00001)).toBe('0 %');
  });
});

describe('rangoGrupo', () => {
  const g = (id: Grupo['id'], hasta: number | null): Grupo => ({
    id, nombre: id, poblacion_hasta: hasta, mae_2025: 0, error_relativo_2025: 0, umbral_2026T1: 0,
  });
  const grupos = [g('grupo_1', 4813.75), g('grupo_2', 10391), g('grupo_3', 28316), g('grupo_4', null)];
  it('cortes cerrados por la derecha, como pd.cut', () => {
    expect(rangoGrupo(grupos, 'grupo_1')).toEqual({ desde: null, hasta: 4813 });
    expect(rangoGrupo(grupos, 'grupo_2')).toEqual({ desde: 4814, hasta: 10391 });
    expect(rangoGrupo(grupos, 'grupo_4')).toEqual({ desde: 28317, hasta: null });
  });
});
