import { useCallback, useEffect, useState } from 'react';

export type Carga<T> =
  | { estado: 'cargando' }
  | { estado: 'error'; reintentar: () => void }
  | { estado: 'listo'; datos: T };

/** Ejecuta una carga asíncrona y expone sus tres estados (04_pantallas.md §4). */
export function useCarga<T>(cargar: () => Promise<T>, dependencias: readonly unknown[]): Carga<T> {
  const [intento, setIntento] = useState(0);
  const [carga, setCarga] = useState<Carga<T>>({ estado: 'cargando' });
  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  useEffect(() => {
    let vigente = true;
    setCarga({ estado: 'cargando' });
    cargar().then(
      (datos) => vigente && setCarga({ estado: 'listo', datos }),
      (error: unknown) => {
        console.error(error);
        if (vigente) setCarga({ estado: 'error', reintentar });
      },
    );
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, intento]);

  return carga;
}
