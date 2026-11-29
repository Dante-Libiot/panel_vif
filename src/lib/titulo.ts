import { useEffect } from 'react';

const SITIO = 'Pronóstico comunal de VIF';

export function useTitulo(titulo?: string): void {
  useEffect(() => {
    document.title = titulo ? titulo : SITIO;
  }, [titulo]);
}
