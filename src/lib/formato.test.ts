import { describe, expect, it } from 'vitest';
import { conSigno, decimal, entero, periodo, porcentaje, redondear } from './formato';

describe('formato chileno', () => {
  it('casos de 05_construccion_y_entrega.md', () => {
    expect(entero(99779)).toBe('99.779');
    expect(decimal(8.6352)).toBe('8,64');
    expect(conSigno(-17)).toBe('−17');
    expect(conSigno(38)).toBe('+38');
  });

  it('enteros', () => {
    expect(entero(4813)).toBe('4.813');
    expect(entero(140440)).toBe('140.440');
    expect(entero(205.7)).toBe('206');
    expect(entero(-17)).toBe('−17');
    expect(entero(-0.2)).toBe('0');
  });

  it('redondea las mitades hacia afuera aunque la suma tenga ruido', () => {
    expect(redondear(205.7 + 18.8)).toBe(225);
    expect(redondear(205.7 - 18.8)).toBe(187);
    expect(redondear(-0.5)).toBe(-1);
  });

  it('otros formatos', () => {
    expect(decimal(10.3168)).toBe('10,32');
    expect(decimal(-2.5, 1)).toBe('−2,5');
    expect(conSigno(0.3)).toBe('0');
    expect(conSigno(1234)).toBe('+1.234');
    expect(porcentaje(0.33)).toBe('33 %');
    expect(periodo('2026_T1')).toBe('2026 T1');
  });
});
