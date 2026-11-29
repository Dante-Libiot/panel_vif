// Los mismos valores de tokens.css, para los gráficos: los atributos SVG no leen variables CSS.
export const COLOR = {
  violeta: '#6F3A8D',
  magenta: '#B51E82',
  carbon: '#2D2930',
  gris: '#77717B',
  grisMedio: '#AAA4AC',
  grisClaro: '#DED9E0',
  bandaT2: '#E6E1E8',
  blanco: '#FFFFFF',
  fondo: '#F8F6F8',
  naranja: '#E9822B',
  naranjaTexto: '#A4520F',
} as const;

/**
 * Seis tonos del mismo violeta, de claro a oscuro con pasos parejos de luminosidad (OKLCH, L de 0,84 a 0,34),
 * para los rangos de edad de menor a mayor. Cada tono va con su rótulo y su porcentaje escritos al lado.
 */
export const VIOLETAS_EDAD = ['#DABEEC', '#C099D9', '#A476C1', '#8756A5', '#6A3986', '#4A2360'] as const;
