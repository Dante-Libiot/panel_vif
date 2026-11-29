import { describe, expect, it } from 'vitest';
import { buscarComunas, distancia, normalizar, sugerencia } from './buscar';

const comunas = [
  'Conchalí', 'Quilpué', 'Quilicura', 'Puente Alto', 'Alto Hospicio', 'Alto del Carmen', 'Ñuñoa',
  'Santiago', 'San Pedro de la Paz', 'Pedro Aguirre Cerda', "O'higgins", 'Los Ángeles',
].map((nombre) => ({ nombre }));
const nombres = (q: string) => buscarComunas(comunas, q).map((c) => c.nombre);

describe('buscador', () => {
  it('ignora tildes, eñes, mayúsculas y signos', () => {
    expect(normalizar("  O'Higgins ")).toBe('o higgins');
    expect(nombres('conchali')).toEqual(['Conchalí']);
    expect(nombres('CONCHALÍ')).toEqual(['Conchalí']);
    expect(nombres('nunoa')).toEqual(['Ñuñoa']);
    expect(nombres('los angeles')).toEqual(['Los Ángeles']);
  });

  it('primero las que empiezan con la consulta, después por palabra y después por contenido', () => {
    expect(nombres('quil')).toEqual(['Quilicura', 'Quilpué']);
    expect(nombres('alto')).toEqual(['Alto del Carmen', 'Alto Hospicio', 'Puente Alto']);
    expect(nombres('pedro')).toEqual(['Pedro Aguirre Cerda', 'San Pedro de la Paz']);
    expect(nombres('')).toEqual([]);
  });

  it('sugiere la comuna más cercana solo a 2 ediciones o menos', () => {
    expect(distancia('kitten', 'sitting')).toBe(3);
    expect(sugerencia(comunas, 'Quilpe')?.nombre).toBe('Quilpué');
    expect(sugerencia(comunas, 'santigo')?.nombre).toBe('Santiago');
    expect(sugerencia(comunas, 'valparaiso')).toBeNull();
  });
});
